import AVFoundation
import Foundation
import Capacitor
import ImageIO
import UIKit
import WebKit

// Apple's own photo grid (UICollectionView) for the Photos screen in the FoundCo app,
// approved by Shawn on Dec 14. The page keeps its header, tabs and bottom bar; this grid
// sits on top of the page, exactly in the space the page leaves open under the tabs, so
// pinch, scroll and the photo squares are all native. When the page opens something over
// that space (the full-screen viewer, a sheet, a menu) the grid steps aside. Tapping a photo
// hands it back to the page, which opens the viewer. The website and PWA keep their own grid.

// MARK: - Plugin

/// show({ frame, sections, columns })  shows (or updates) the grid in frame (page points).
///   sections: [{ title, items: [{ id, thumb, full, video, favorite, localPath, pending }] }]
/// setInteractive({ enabled })  false hides the grid while the page covers its space.
/// hide()  removes the grid and gives the page back its normal look.
/// reveal({ id })  scrolls the photo into view if needed; resolves { x, y, width, height }.
/// setHidden({ id })  hides one square (while the viewer flies the photo out of it); null shows all.
/// openViewer({ items, index, actions, menu })  the native full-screen photo (FoundPhotoViewer.swift),
///   growing out of the photo's square. items: [{ id, thumb, full, video, day, time, favorite,
///   gallery, placeLabel, note }]; actions: bottom buttons; menu: [{ id, label, icon }] for •••.
/// updateViewer({ items })  new hearts, notes or a deleted photo.
/// suspendViewer({ suspended })  the page shows one of its own full-screen pages over it.
/// closeViewer()  closes it right away.
/// Events: photoTapped { id, x, y, width, height }, photoLongPressed { id },
///   viewerAction { action, id }, viewerChanged { id }, viewerClosed { id }.
@objc(FoundPhotoGridPlugin)
public class FoundPhotoGridPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "FoundPhotoGridPlugin"
    public let jsName = "FoundPhotoGrid"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "show", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "setInteractive", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "hide", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "reveal", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "setHidden", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "openViewer", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "updateViewer", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "suspendViewer", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "closeViewer", returnType: CAPPluginReturnPromise)
    ]

    private var grid: FoundPhotoGridView?
    private var viewer: FoundPhotoViewerView?
    /// Shown by the page (Photos screen open).
    private var active = false
    /// Something of the page (the viewer, a sheet, a menu) sits over the grid's space.
    private var covered = false
    private var savedScrollsToTop = true

    private var hostWebView: WKWebView? { bridge?.webView }

    @objc func show(_ call: CAPPluginCall) {
        let frame = Self.rect(from: call.options["frame"] as? [String: Any])
        let sections = (call.options["sections"] as? [[String: Any]] ?? []).map(GridSection.init(json:))
        let columns = call.getInt("columns")
        DispatchQueue.main.async { [weak self] in
            guard let self = self, let web = self.hostWebView else {
                call.reject("The photo grid isn't available.", "UNAVAILABLE")
                return
            }
            let grid = self.grid ?? self.makeGrid(in: web, columns: columns)
            if grid.superview !== web { web.addSubview(grid) }
            // On top of the page, exactly in the space the page leaves open under the tabs.
            web.bringSubviewToFront(grid)
            grid.frame = frame
            grid.bottomInset = 8
            grid.update(sections: sections)
            if !self.active {
                self.active = true
                self.covered = false
                // Tapping the clock scrolls the grid to the top, like Photos.
                self.savedScrollsToTop = web.scrollView.scrollsToTop
                web.scrollView.scrollsToTop = false
            }
            grid.isHidden = self.covered
            // Tells the page how many photos arrived, so it can fall back if none did.
            call.resolve(["items": sections.reduce(0) { $0 + $1.items.count }])
        }
    }

    /// enabled false: the page opened something over the grid's space, so the grid steps aside.
    @objc func setInteractive(_ call: CAPPluginCall) {
        let enabled = call.getBool("enabled") ?? true
        DispatchQueue.main.async { [weak self] in
            guard let self = self else { return }
            self.covered = !enabled
            if let grid = self.grid, self.active {
                if enabled, grid.isHidden {
                    grid.alpha = 0
                    grid.isHidden = false
                    UIView.animate(withDuration: 0.18) { grid.alpha = 1 }
                } else if !enabled {
                    grid.isHidden = true
                    grid.alpha = 1
                }
            }
            call.resolve()
        }
    }

    @objc func hide(_ call: CAPPluginCall) {
        DispatchQueue.main.async { [weak self] in
            self?.hideGrid()
            call.resolve()
        }
    }

    @objc func reveal(_ call: CAPPluginCall) {
        let id = call.getString("id") ?? ""
        DispatchQueue.main.async { [weak self] in
            guard let self = self, let grid = self.grid, let web = self.hostWebView, self.active,
                  let rect = grid.reveal(id: id) else {
                call.resolve([:])
                return
            }
            call.resolve(Self.json(grid.convert(rect, to: web)))
        }
    }

    @objc func setHidden(_ call: CAPPluginCall) {
        let id = call.getString("id")
        DispatchQueue.main.async { [weak self] in
            self?.grid?.hiddenId = id
            call.resolve()
        }
    }

    @objc func openViewer(_ call: CAPPluginCall) {
        let items = (call.options["items"] as? [[String: Any]] ?? []).map(ViewerItem.init(json:))
        let index = call.getInt("index") ?? 0
        let actions = call.options["actions"] as? [String] ?? []
        let menu = (call.options["menu"] as? [[String: Any]] ?? []).compactMap(ViewerMenuEntry.init(json:))
        DispatchQueue.main.async { [weak self] in
            guard let self = self, let web = self.hostWebView, !items.isEmpty else {
                call.reject("The photo viewer isn't available.", "UNAVAILABLE")
                return
            }
            self.viewer?.dismissImmediately()
            let viewer = FoundPhotoViewerView(frame: web.bounds, items: items, index: index, actions: actions, menu: menu)
            viewer.autoresizingMask = [.flexibleWidth, .flexibleHeight]
            viewer.sourceRect = { [weak self, weak viewer] id in
                guard let self = self, let viewer = viewer, let grid = self.grid, self.active, !grid.isHidden,
                      let rect = grid.reveal(id: id) else { return nil }
                return grid.convert(rect, to: viewer)
            }
            viewer.sourceImage = { [weak self] id in self?.grid?.image(for: id) }
            viewer.setSourceHidden = { [weak self] id in self?.grid?.hiddenId = id }
            viewer.onAction = { [weak self] action, id in
                self?.notifyListeners("viewerAction", data: ["action": action, "id": id])
            }
            viewer.onChange = { [weak self] id in
                self?.notifyListeners("viewerChanged", data: ["id": id])
            }
            viewer.onClose = { [weak self, weak viewer] id in
                guard let self = self else { return }
                if self.viewer === viewer { self.viewer = nil }
                self.notifyListeners("viewerClosed", data: ["id": id])
            }
            web.addSubview(viewer)
            self.viewer = viewer
            viewer.present()
            call.resolve()
        }
    }

    @objc func updateViewer(_ call: CAPPluginCall) {
        let items = (call.options["items"] as? [[String: Any]] ?? []).map(ViewerItem.init(json:))
        DispatchQueue.main.async { [weak self] in
            self?.viewer?.update(items: items)
            call.resolve()
        }
    }

    @objc func suspendViewer(_ call: CAPPluginCall) {
        let suspended = call.getBool("suspended") ?? false
        DispatchQueue.main.async { [weak self] in
            self?.viewer?.setSuspended(suspended)
            call.resolve()
        }
    }

    @objc func closeViewer(_ call: CAPPluginCall) {
        DispatchQueue.main.async { [weak self] in
            self?.viewer?.dismissImmediately()
            call.resolve()
        }
    }

    /// Called when the page leaves Photos, reloads or navigates.
    func hideGrid() {
        viewer?.dismissImmediately()
        viewer = nil
        guard active else { return }
        active = false
        covered = false
        grid?.isHidden = true
        hostWebView?.scrollView.scrollsToTop = savedScrollsToTop
    }

    private func makeGrid(in web: WKWebView, columns: Int?) -> FoundPhotoGridView {
        let grid = FoundPhotoGridView(frame: .zero, columns: columns)
        grid.onTap = { [weak self] id, rect in
            guard let self = self, let web = self.hostWebView, let grid = self.grid else { return }
            var data: [String: Any] = Self.json(grid.convert(rect, to: web))
            data["id"] = id
            self.notifyListeners("photoTapped", data: data)
        }
        grid.onLongPress = { [weak self] id in
            self?.notifyListeners("photoLongPressed", data: ["id": id])
        }
        web.addSubview(grid)
        self.grid = grid
        return grid
    }

    private static func rect(from json: [String: Any]?) -> CGRect {
        func number(_ key: String) -> CGFloat {
            if let value = json?[key] as? NSNumber { return CGFloat(truncating: value) }
            return 0
        }
        return CGRect(x: number("x"), y: number("y"), width: number("width"), height: number("height"))
    }

    private static func json(_ rect: CGRect) -> [String: Any] {
        ["x": Double(rect.minX), "y": Double(rect.minY), "width": Double(rect.width), "height": Double(rect.height)]
    }
}

// MARK: - Data

struct GridItem: Equatable {
    let id: String
    let thumb: URL?
    let full: URL?
    let localPath: String?
    let isVideo: Bool
    let isFavorite: Bool
    let isPending: Bool

    init(json: [String: Any]) {
        id = json["id"] as? String ?? UUID().uuidString
        thumb = (json["thumb"] as? String).flatMap(URL.init(string:))
        full = (json["full"] as? String).flatMap(URL.init(string:))
        localPath = json["localPath"] as? String
        isVideo = json["video"] as? Bool ?? false
        isFavorite = json["favorite"] as? Bool ?? false
        isPending = json["pending"] as? Bool ?? false
    }
}

struct GridSection: Equatable {
    let title: String
    let items: [GridItem]

    init(json: [String: Any]) {
        title = json["title"] as? String ?? ""
        items = (json["items"] as? [[String: Any]] ?? []).map(GridItem.init(json:))
    }
}

// MARK: - Grid view

final class FoundPhotoGridView: UIView, UICollectionViewDataSource, UICollectionViewDelegate, UIGestureRecognizerDelegate {
    /// The sizes, like the iPhone Photos app: pinch out for bigger squares, in for smaller.
    static let options: [Int] = [1, 2, 3, 4, 5, 7, 9, 13]
    private static let columnsKey = "found.photoGridColumns"
    /// How many small previews load as soon as Photos opens, so pinching never shows empty squares.
    private static let prefetchLimit = 150

    var onTap: ((String, CGRect) -> Void)?
    var onLongPress: ((String) -> Void)?
    var bottomInset: CGFloat = 0 {
        didSet {
            collectionView.contentInset.bottom = bottomInset
            collectionView.verticalScrollIndicatorInsets.bottom = bottomInset
        }
    }
    var hiddenId: String? {
        didSet {
            for case let cell as GridCell in collectionView.visibleCells {
                cell.contentView.alpha = cell.itemId != nil && cell.itemId == hiddenId ? 0 : 1
            }
        }
    }

    private let layout: ZoomGridLayout
    private let collectionView: UICollectionView
    private var sections: [GridSection] = []

    // Pinch, like the iPhone Photos app: the grid zooms as one picture under the fingers, and
    // when a size is passed every square glides from where it is on screen to its place in
    // the new size. It only ever zooms in past the screen edges, so the screen stays full.
    private var pinchStart: Double = 3
    /// How many columns the fingers ask for right now (fractional).
    private var pinchValue: Double = 3
    private var anchor: (indexPath: IndexPath, fx: CGFloat, fy: CGFloat)?
    /// Where the fingers are, in this view.
    private var finger: CGPoint = .zero
    /// Squares gliding to their places in a new size.
    private var morphLink: CADisplayLink?
    private var morphStart: CFTimeInterval = 0
    private let morphDuration: CFTimeInterval = 0.28
    private let settleDuration: TimeInterval = 0.32

    init(frame: CGRect, columns: Int?) {
        let saved = UserDefaults.standard.integer(forKey: FoundPhotoGridView.columnsKey)
        let start = [saved, columns ?? 0].first { FoundPhotoGridView.options.contains($0) } ?? 3
        let zoom = ZoomGridLayout(columns: start)
        layout = zoom
        collectionView = UICollectionView(frame: .zero, collectionViewLayout: zoom)
        super.init(frame: frame)
        backgroundColor = UIColor(red: 8.0 / 255, green: 10.0 / 255, blue: 9.0 / 255, alpha: 1)
        clipsToBounds = true

        collectionView.frame = bounds
        collectionView.autoresizingMask = [.flexibleWidth, .flexibleHeight]
        collectionView.backgroundColor = .clear
        collectionView.contentInsetAdjustmentBehavior = .never
        collectionView.alwaysBounceVertical = true
        collectionView.showsVerticalScrollIndicator = true
        collectionView.indicatorStyle = .white
        collectionView.scrollsToTop = true
        collectionView.dataSource = self
        collectionView.delegate = self
        collectionView.register(GridCell.self, forCellWithReuseIdentifier: GridCell.reuseId)
        collectionView.register(GridHeader.self, forSupplementaryViewOfKind: UICollectionView.elementKindSectionHeader, withReuseIdentifier: GridHeader.reuseId)
        addSubview(collectionView)

        let pinch = UIPinchGestureRecognizer(target: self, action: #selector(handlePinch(_:)))
        pinch.delegate = self
        collectionView.addGestureRecognizer(pinch)
        // Two fingers pinch; only one finger scrolls.
        collectionView.panGestureRecognizer.maximumNumberOfTouches = 1
        let press = UILongPressGestureRecognizer(target: self, action: #selector(handleLongPress(_:)))
        press.minimumPressDuration = 0.5
        collectionView.addGestureRecognizer(press)
    }

    required init?(coder: NSCoder) { fatalError("init(coder:) is not used") }

    func update(sections newSections: [GridSection]) {
        guard newSections != sections else { return }
        let sameShape = newSections.map { $0.items.map(\.id) } == sections.map { $0.items.map(\.id) }
            && newSections.map(\.title) == sections.map(\.title)
        sections = newSections
        finishMorph()
        layout.sections = newSections.map { (hasHeader: !$0.title.isEmpty, count: $0.items.count) }
        if sameShape {
            // Only hearts or pictures changed: refresh what's on screen without jumping.
            for indexPath in collectionView.indexPathsForVisibleItems {
                if let cell = collectionView.cellForItem(at: indexPath) as? GridCell {
                    configure(cell, at: indexPath)
                }
            }
        } else {
            collectionView.reloadData()
        }
        prefetch()
    }

    /// Loads the small previews ahead of time, so every square has its picture the moment
    /// a pinch or a scroll shows it.
    private func prefetch() {
        var count = 0
        for section in sections {
            for item in section.items {
                guard count < Self.prefetchLimit else { return }
                count += 1
                if let thumb = GridCell.thumbSource(item) {
                    ImageLoader.shared.prefetch(thumb, maxPixels: ImageLoader.thumbPixels)
                }
            }
        }
    }

    /// The picture currently showing for a photo (for the viewer to grow out of).
    func image(for id: String) -> UIImage? {
        for case let cell as GridCell in collectionView.visibleCells where cell.itemId == id {
            if let image = cell.currentImage { return image }
        }
        guard let indexPath = indexPath(for: id) else { return nil }
        let item = sections[indexPath.section].items[indexPath.item]
        guard let thumb = GridCell.thumbSource(item) else { return nil }
        return ImageLoader.shared.cached(ImageLoader.key(thumb, pixels: ImageLoader.thumbPixels))
    }

    /// Scrolls the photo into view when needed and returns its square (in this view).
    func reveal(id: String) -> CGRect? {
        guard let indexPath = indexPath(for: id) else { return nil }
        layoutIfNeeded()
        collectionView.layoutIfNeeded()
        guard let attributes = layout.layoutAttributesForItem(at: indexPath) else { return nil }
        let visible = CGRect(x: 0, y: collectionView.contentOffset.y, width: collectionView.bounds.width,
                             height: collectionView.bounds.height - bottomInset)
        if !visible.contains(attributes.frame) {
            let maxY = max(0, collectionView.contentSize.height + bottomInset - collectionView.bounds.height)
            let target = min(max(0, attributes.frame.midY - visible.height / 2), maxY)
            collectionView.setContentOffset(CGPoint(x: 0, y: target), animated: false)
            collectionView.layoutIfNeeded()
        }
        return collectionView.convert(attributes.frame, to: self)
    }

    private func indexPath(for id: String) -> IndexPath? {
        for (s, section) in sections.enumerated() {
            if let i = section.items.firstIndex(where: { $0.id == id }) { return IndexPath(item: i, section: s) }
        }
        return nil
    }

    // MARK: Data source

    func numberOfSections(in collectionView: UICollectionView) -> Int { sections.count }

    func collectionView(_ collectionView: UICollectionView, numberOfItemsInSection section: Int) -> Int {
        sections[section].items.count
    }

    func collectionView(_ collectionView: UICollectionView, cellForItemAt indexPath: IndexPath) -> UICollectionViewCell {
        let cell = collectionView.dequeueReusableCell(withReuseIdentifier: GridCell.reuseId, for: indexPath) as! GridCell
        configure(cell, at: indexPath)
        return cell
    }

    func collectionView(_ collectionView: UICollectionView, viewForSupplementaryElementOfKind kind: String, at indexPath: IndexPath) -> UICollectionReusableView {
        let header = collectionView.dequeueReusableSupplementaryView(ofKind: kind, withReuseIdentifier: GridHeader.reuseId, for: indexPath) as! GridHeader
        header.setTitle(sections[indexPath.section].title)
        return header
    }

    private func configure(_ cell: GridCell, at indexPath: IndexPath) {
        let item = sections[indexPath.section].items[indexPath.item]
        cell.configure(item, wantsFull: layout.columns <= 2)
        cell.contentView.alpha = item.id == hiddenId ? 0 : 1
    }

    // MARK: Taps

    func collectionView(_ collectionView: UICollectionView, didSelectItemAt indexPath: IndexPath) {
        collectionView.deselectItem(at: indexPath, animated: false)
        let item = sections[indexPath.section].items[indexPath.item]
        guard !item.isPending, let attributes = layout.layoutAttributesForItem(at: indexPath) else { return }
        onTap?(item.id, collectionView.convert(attributes.frame, to: self))
    }

    @objc private func handleLongPress(_ press: UILongPressGestureRecognizer) {
        guard press.state == .began,
              let indexPath = collectionView.indexPathForItem(at: press.location(in: collectionView)) else { return }
        let item = sections[indexPath.section].items[indexPath.item]
        guard !item.isPending else { return }
        UIImpactFeedbackGenerator(style: .medium).impactOccurred()
        onLongPress?(item.id)
    }

    // MARK: Pinch, like the iPhone Photos app

    @objc private func handlePinch(_ pinch: UIPinchGestureRecognizer) {
        switch pinch.state {
        case .began:
            // Any settle still running ends where it is.
            collectionView.layer.removeAllAnimations()
            collectionView.transform = .identity
            finishMorph()
            // Stop any scroll in progress so only the pinch moves the grid.
            collectionView.panGestureRecognizer.isEnabled = false
            collectionView.panGestureRecognizer.isEnabled = true
            collectionView.setContentOffset(collectionView.contentOffset, animated: false)
            pinchStart = Double(layout.columns)
            pinchValue = pinchStart
            finger = pinch.location(in: self)
            anchor = anchorAt(pinch.location(in: collectionView))
        case .changed:
            guard anchor != nil else { return }
            finger = pinch.location(in: self)
            let lo = Double(Self.options.first!), hi = Double(Self.options.last!)
            var value = pinchStart / max(Double(pinch.scale), 0.01)
            // A soft stop past the biggest and smallest sizes.
            if value < lo { value = lo - (lo - value) * 0.15 }
            if value > hi { value = hi + (value - hi) * 0.15 }
            pinchValue = value
            let shown = Self.columnsToShow(for: value, current: layout.columns)
            if shown != layout.columns {
                switchLayout(to: shown)
            } else {
                applyZoom()
            }
        case .ended, .cancelled, .failed:
            guard anchor != nil else { return }
            settle()
        default:
            break
        }
    }

    /// The size to lay out while the fingers ask for `value` columns: the one with at least
    /// that many columns (so it only ever zooms in and fills the screen). A small margin
    /// stops it flicking back and forth on the line between two sizes.
    private static func columnsToShow(for value: Double, current: Int) -> Int {
        var columns = current
        while value > Double(columns), let next = options.first(where: { $0 > columns }) { columns = next }
        while let previous = options.last(where: { $0 < columns }), value < Double(previous) * 0.97 { columns = previous }
        return columns
    }

    // A pinch can start while one finger is already scrolling; scrolling then stops.
    func gestureRecognizer(_ gestureRecognizer: UIGestureRecognizer, shouldRecognizeSimultaneouslyWith other: UIGestureRecognizer) -> Bool {
        other === collectionView.panGestureRecognizer
    }

    private func anchorAt(_ point: CGPoint) -> (indexPath: IndexPath, fx: CGFloat, fy: CGFloat)? {
        let candidates = layout.layoutAttributesForElements(in: CGRect(x: 0, y: point.y - 400, width: collectionView.bounds.width, height: 800)) ?? []
        let items = candidates.filter { $0.representedElementCategory == .cell }
        guard let best = items.min(by: { distance($0.frame, point) < distance($1.frame, point) }) else { return nil }
        let fx = (point.x - best.frame.minX) / max(best.frame.width, 1)
        let fy = (point.y - best.frame.minY) / max(best.frame.height, 1)
        return (indexPath: best.indexPath, fx: min(max(fx, 0), 1), fy: min(max(fy, 0), 1))
    }

    private func distance(_ rect: CGRect, _ point: CGPoint) -> CGFloat {
        let dx = max(rect.minX - point.x, 0, point.x - rect.maxX)
        let dy = max(rect.minY - point.y, 0, point.y - rect.maxY)
        return dx * dx + dy * dy
    }

    /// The anchor photo's point under the fingers, in the grid's own (unzoomed) coordinates.
    private func anchorContentPoint() -> CGPoint? {
        // Where it ends up in this size (not where it is while gliding there).
        guard let anchor = anchor, let frame = layout.finalFrame(at: anchor.indexPath) else { return nil }
        return CGPoint(x: frame.minX + anchor.fx * frame.width, y: frame.minY + anchor.fy * frame.height)
    }

    /// A zoom (about the grid's center) that puts `point` under `target` at `scale`.
    /// With clamp, it never lets an edge of the grid come into view.
    private func zoomTransform(mapping point: CGPoint, to target: CGPoint, scale: CGFloat, clamp: Bool) -> CGAffineTransform {
        let size = collectionView.bounds.size
        let center = CGPoint(x: size.width / 2, y: size.height / 2)
        var tx = target.x - center.x - scale * (point.x - center.x)
        var ty = target.y - center.y - scale * (point.y - center.y)
        if clamp {
            let mx = max(0, (scale - 1) * size.width / 2), my = max(0, (scale - 1) * size.height / 2)
            tx = min(max(tx, -mx), mx)
            ty = min(max(ty, -my), my)
        }
        return CGAffineTransform(translationX: tx, y: ty).scaledBy(x: scale, y: scale)
    }

    /// Zooms the grid to what the fingers ask for, keeping the photo under them in place.
    private func applyZoom() {
        guard let q = anchorContentPoint() else { return }
        let size = collectionView.bounds.size
        let center = CGPoint(x: size.width / 2, y: size.height / 2)
        let scale = CGFloat(Double(layout.columns) / pinchValue)
        UIView.performWithoutAnimation {
            // Scroll so the photo needs as little sliding as possible, then zoom on the fingers.
            let wantY = center.y + (finger.y - center.y) / scale
            let maxY = max(0, collectionView.contentSize.height + bottomInset - size.height)
            let offset = min(max(0, q.y - wantY), maxY)
            collectionView.contentOffset = CGPoint(x: 0, y: offset)
            collectionView.layoutIfNeeded()
            collectionView.transform = zoomTransform(mapping: CGPoint(x: q.x, y: q.y - offset), to: finger, scale: scale, clamp: true)
        }
    }

    /// Passing a size: lay out the new size under the fingers, then let every square glide
    /// from exactly where it is on screen now to its place in the new size.
    private func switchLayout(to columns: Int) {
        let size = collectionView.bounds.size
        let center = CGPoint(x: size.width / 2, y: size.height / 2)
        let oldTransform = collectionView.transform
        let oldOffset = collectionView.contentOffset.y
        let oldCells = layout.presentedCells
        let oldHeaders = layout.presentedHeaders
        UIView.performWithoutAnimation {
            layout.morph = nil
            layout.columns = columns
            collectionView.layoutIfNeeded()
        }
        applyZoom()
        let newTransform = collectionView.transform
        let newOffset = collectionView.contentOffset.y
        let a0 = max(oldTransform.a, 0.0001), a1 = max(newTransform.a, 0.0001)
        // Old grid position -> on screen -> the same spot in the new grid.
        func carry(_ r: CGRect) -> CGRect {
            let sx = center.x + a0 * (r.minX - center.x) + oldTransform.tx
            let sy = center.y + a0 * (r.minY - oldOffset - center.y) + oldTransform.ty
            let x = center.x + (sx - center.x - newTransform.tx) / a1
            let y = center.y + (sy - center.y - newTransform.ty) / a1 + newOffset
            return CGRect(x: x, y: y, width: r.width * a0 / a1, height: r.height * a0 / a1)
        }
        UIView.performWithoutAnimation {
            layout.morph = ZoomGridLayout.Morph(cells: oldCells.map { $0.map(carry) },
                                                headers: oldHeaders.map { $0.map(carry) },
                                                progress: 0)
            collectionView.layoutIfNeeded()
        }
        morphStart = CACurrentMediaTime()
        if morphLink == nil {
            let link = CADisplayLink(target: self, selector: #selector(morphStep))
            if #available(iOS 15.0, *) {
                link.preferredFrameRateRange = CAFrameRateRange(minimum: 60, maximum: 120, preferred: 120)
            }
            link.add(to: .main, forMode: .common)
            morphLink = link
        }
    }

    @objc private func morphStep() {
        let t = min(1, (CACurrentMediaTime() - morphStart) / morphDuration)
        // Ease out, like the Photos app: quick to start, gentle to land.
        let eased = CGFloat(1 - pow(1 - t, 3))
        if t >= 1 {
            finishMorph()
            return
        }
        UIView.performWithoutAnimation {
            layout.morph?.progress = eased
            collectionView.layoutIfNeeded()
        }
    }

    private func finishMorph() {
        morphLink?.invalidate()
        morphLink = nil
        guard layout.morph != nil else { return }
        UIView.performWithoutAnimation {
            layout.morph = nil
            collectionView.layoutIfNeeded()
        }
    }

    /// Letting go: settle on whichever size is closest (by square size, what the eye sees).
    private func settle() {
        let value = min(max(pinchValue, Double(Self.options.first!)), Double(Self.options.last!))
        let target = Self.options.min { abs(1 / Double($0) - 1 / value) < abs(1 / Double($1) - 1 / value) } ?? 3
        if target != layout.columns {
            switchLayout(to: target)
        }
        guard let q = anchorContentPoint() else {
            collectionView.transform = .identity
            finishSettle()
            return
        }
        // Where the photo ends up with the grid back at its normal size.
        let size = collectionView.bounds.size
        let maxY = max(0, collectionView.contentSize.height + bottomInset - size.height)
        let current = collectionView.contentOffset.y
        let final = min(max(0, q.y - finger.y), maxY)
        // Scroll there now, and move the zoom by the same amount so nothing jumps.
        let transform = collectionView.transform
        let scale = transform.a
        UIView.performWithoutAnimation {
            collectionView.contentOffset = CGPoint(x: 0, y: final)
            collectionView.layoutIfNeeded()
            collectionView.transform = CGAffineTransform(translationX: transform.tx, y: transform.ty + scale * (final - current)).scaledBy(x: scale, y: scale)
        }
        UIView.animate(withDuration: settleDuration, delay: 0, usingSpringWithDamping: 1, initialSpringVelocity: 0, options: [.allowUserInteraction, .beginFromCurrentState]) {
            self.collectionView.transform = .identity
        } completion: { [weak self] _ in
            self?.finishSettle()
        }
        UIImpactFeedbackGenerator(style: .light).impactOccurred(intensity: 0.5)
    }

    private func finishSettle() {
        anchor = nil
        UserDefaults.standard.set(layout.columns, forKey: Self.columnsKey)
        // Sharper pictures when the squares are big.
        for indexPath in collectionView.indexPathsForVisibleItems {
            if let cell = collectionView.cellForItem(at: indexPath) as? GridCell { configure(cell, at: indexPath) }
        }
    }
}

// MARK: - Layout

/// A plain square grid: `columns` across, 2pt gaps, a header line per section. While a
/// pinch passes a size, `morph` glides every square from where it was to its new place.
final class ZoomGridLayout: UICollectionViewLayout {
    struct Morph {
        var cells: [[CGRect]]
        var headers: [CGRect?]
        var progress: CGFloat
    }

    var sections: [(hasHeader: Bool, count: Int)] = [] { didSet { invalidateLayout() } }
    var columns: Int { didSet { if columns != oldValue { invalidateLayout() } } }
    var morph: Morph? { didSet { invalidateLayout() } }

    private var finalCells: [[CGRect]] = []
    private var finalHeaders: [CGRect?] = []
    /// Where everything is on screen right now (mid-glide included).
    var presentedCells: [[CGRect]] { cellFrames }
    var presentedHeaders: [CGRect?] { headerFrames }

    func finalFrame(at indexPath: IndexPath) -> CGRect? {
        guard indexPath.section < finalCells.count, indexPath.item < finalCells[indexPath.section].count else { return nil }
        return finalCells[indexPath.section][indexPath.item]
    }

    private let gap: CGFloat = 2
    private let headerHeight: CGFloat = 34
    private let sectionGap: CGFloat = 14

    private var cellFrames: [[CGRect]] = []
    private var headerFrames: [CGRect?] = []
    private var height: CGFloat = 0
    private var cachedWidth: CGFloat = 0

    init(columns: Int) {
        self.columns = columns
        super.init()
    }

    required init?(coder: NSCoder) { fatalError("init(coder:) is not used") }

    override func prepare() {
        super.prepare()
        guard let collectionView = collectionView else { return }
        let width = collectionView.bounds.width
        cachedWidth = width
        let c = CGFloat(columns)
        let side = (width - gap * (c - 1)) / c
        var y: CGFloat = 0
        var cells: [[CGRect]] = []
        var headers: [CGRect?] = []
        for (index, section) in sections.enumerated() {
            if section.hasHeader {
                if index > 0 { y += sectionGap }
                headers.append(CGRect(x: 0, y: y, width: width, height: headerHeight))
                y += headerHeight
            } else {
                headers.append(nil)
            }
            var row: [CGRect] = []
            row.reserveCapacity(section.count)
            for i in 0..<section.count {
                let col = i % columns, line = i / columns
                row.append(CGRect(x: CGFloat(col) * (side + gap), y: y + CGFloat(line) * (side + gap), width: side, height: side))
            }
            cells.append(row)
            let lines = (section.count + columns - 1) / columns
            y += lines > 0 ? CGFloat(lines) * (side + gap) : 0
        }
        finalCells = cells
        finalHeaders = headers
        height = y
        // Mid-glide: each square between where it was and where it's going.
        if let morph = morph, morph.progress < 1,
           morph.cells.count == cells.count, morph.headers.count == headers.count,
           zip(morph.cells, cells).allSatisfy({ $0.0.count == $0.1.count }) {
            let t = morph.progress
            func mix(_ p: CGRect, _ q: CGRect) -> CGRect {
                CGRect(x: p.minX + (q.minX - p.minX) * t, y: p.minY + (q.minY - p.minY) * t,
                       width: p.width + (q.width - p.width) * t, height: p.height + (q.height - p.height) * t)
            }
            cellFrames = zip(morph.cells, cells).map { pair in zip(pair.0, pair.1).map { mix($0.0, $0.1) } }
            headerFrames = zip(morph.headers, headers).map { (p, q) -> CGRect? in
                guard let p = p, let q = q else { return q }
                return mix(p, q)
            }
        } else {
            cellFrames = cells
            headerFrames = headers
        }
    }

    override var collectionViewContentSize: CGSize {
        CGSize(width: collectionView?.bounds.width ?? 0, height: height)
    }

    override func layoutAttributesForElements(in rect: CGRect) -> [UICollectionViewLayoutAttributes]? {
        var result: [UICollectionViewLayoutAttributes] = []
        for (s, frames) in cellFrames.enumerated() {
            if let header = headerFrames[s], header.intersects(rect) {
                let attributes = UICollectionViewLayoutAttributes(forSupplementaryViewOfKind: UICollectionView.elementKindSectionHeader, with: IndexPath(item: 0, section: s))
                attributes.frame = header
                result.append(attributes)
            }
            // Quick skip of sections far off screen (not mid-glide, when squares can be anywhere).
            if morph == nil {
                guard let first = frames.first, let last = frames.last,
                      first.minY <= rect.maxY, last.maxY >= rect.minY else { continue }
            }
            for (i, frame) in frames.enumerated() where frame.intersects(rect) {
                let attributes = UICollectionViewLayoutAttributes(forCellWith: IndexPath(item: i, section: s))
                attributes.frame = frame
                result.append(attributes)
            }
        }
        return result
    }

    override func layoutAttributesForItem(at indexPath: IndexPath) -> UICollectionViewLayoutAttributes? {
        guard indexPath.section < cellFrames.count, indexPath.item < cellFrames[indexPath.section].count else { return nil }
        let attributes = UICollectionViewLayoutAttributes(forCellWith: indexPath)
        attributes.frame = cellFrames[indexPath.section][indexPath.item]
        return attributes
    }

    override func layoutAttributesForSupplementaryView(ofKind elementKind: String, at indexPath: IndexPath) -> UICollectionViewLayoutAttributes? {
        guard indexPath.section < headerFrames.count, let frame = headerFrames[indexPath.section] else { return nil }
        let attributes = UICollectionViewLayoutAttributes(forSupplementaryViewOfKind: elementKind, with: indexPath)
        attributes.frame = frame
        return attributes
    }

    override func shouldInvalidateLayout(forBoundsChange newBounds: CGRect) -> Bool {
        newBounds.width != cachedWidth
    }
}

// MARK: - Cells

final class GridHeader: UICollectionReusableView {
    static let reuseId = "FoundGridHeader"
    let label = UILabel()

    override init(frame: CGRect) {
        super.init(frame: frame)
        label.font = .systemFont(ofSize: 11, weight: .semibold)
        label.textColor = UIColor(white: 1, alpha: 0.42)
        label.translatesAutoresizingMaskIntoConstraints = false
        addSubview(label)
        NSLayoutConstraint.activate([
            label.leadingAnchor.constraint(equalTo: leadingAnchor, constant: 2),
            label.bottomAnchor.constraint(equalTo: bottomAnchor, constant: -9)
        ])
    }

    required init?(coder: NSCoder) { fatalError("init(coder:) is not used") }

    func setTitle(_ title: String) {
        label.attributedText = NSAttributedString(string: title.uppercased(), attributes: [.kern: 1.1])
    }
}

final class GridCell: UICollectionViewCell {
    static let reuseId = "FoundGridCell"
    private let imageView = UIImageView()
    private let playMark = UIImageView(image: UIImage(systemName: "play.fill"))
    private let heartMark = UIImageView(image: UIImage(systemName: "heart.fill"))
    private(set) var itemId: String?
    private var item: GridItem?
    private var loadedKey: String?
    private var task: ImageLoader.LoadTask?
    private var wantsFull = false

    var currentImage: UIImage? { imageView.image }

    /// The small preview every square shows first (also what the viewer grows out of).
    static func thumbSource(_ item: GridItem) -> ImageLoader.Source? {
        if let path = item.localPath { return .file(URL(fileURLWithPath: path), isVideo: item.isVideo) }
        if let thumb = item.thumb { return .remote(thumb) }
        return nil
    }

    override init(frame: CGRect) {
        super.init(frame: frame)
        contentView.backgroundColor = UIColor(red: 32.0 / 255, green: 35.0 / 255, blue: 34.0 / 255, alpha: 1)
        contentView.clipsToBounds = true
        imageView.contentMode = .scaleAspectFill
        imageView.clipsToBounds = true
        imageView.frame = contentView.bounds
        imageView.autoresizingMask = [.flexibleWidth, .flexibleHeight]
        contentView.addSubview(imageView)
        for mark in [playMark, heartMark] {
            mark.tintColor = .white
            mark.contentMode = .scaleAspectFit
            mark.layer.shadowColor = UIColor.black.cgColor
            mark.layer.shadowOpacity = 0.6
            mark.layer.shadowRadius = 2
            mark.layer.shadowOffset = CGSize(width: 0, height: 1)
            contentView.addSubview(mark)
        }
    }

    required init?(coder: NSCoder) { fatalError("init(coder:) is not used") }

    override func layoutSubviews() {
        super.layoutSubviews()
        let b = contentView.bounds
        let size: CGFloat = b.width < 60 ? 0 : 13
        playMark.isHidden = !(item?.isVideo ?? false) || size == 0
        heartMark.isHidden = !(item?.isFavorite ?? false) || size == 0
        playMark.frame = CGRect(x: b.maxX - size - 6, y: b.maxY - size - 6, width: size, height: size)
        heartMark.frame = CGRect(x: 6, y: b.maxY - size - 6, width: size, height: size)
    }

    override func prepareForReuse() {
        super.prepareForReuse()
        task?.cancel()
        task = nil
        imageView.image = nil
        imageView.alpha = 1
        loadedKey = nil
        itemId = nil
        item = nil
        contentView.alpha = 1
    }

    func configure(_ item: GridItem, wantsFull: Bool) {
        let changedItem = item.id != itemId
        self.item = item
        itemId = item.id
        self.wantsFull = wantsFull
        if changedItem {
            task?.cancel()
            imageView.image = nil
            imageView.alpha = 1
            loadedKey = nil
        }
        setNeedsLayout()
        load()
    }

    private func load() {
        guard let item = item else { return }
        let thumb = Self.thumbSource(item)
        let source: ImageLoader.Source?
        let pixels: CGFloat
        if wantsFull, item.localPath == nil, !item.isVideo, let full = item.full {
            // Big squares (1 or 2 across) show the full picture.
            source = .remote(full)
            pixels = ImageLoader.fullPixels
        } else {
            source = thumb
            pixels = ImageLoader.thumbPixels
        }
        guard let source = source else { return }
        let key = ImageLoader.key(source, pixels: pixels)
        guard key != loadedKey else { return }
        task?.cancel()
        if let cached = ImageLoader.shared.cached(key) {
            imageView.image = cached
            loadedKey = key
            return
        }
        // Show the small preview right away (it's usually loaded already) while the right
        // picture arrives, so a square is never empty.
        if imageView.image == nil, let thumb = thumb,
           let preview = ImageLoader.shared.cached(ImageLoader.key(thumb, pixels: ImageLoader.thumbPixels)) {
            imageView.image = preview
        }
        let id = item.id
        task = ImageLoader.shared.load(source, maxPixels: pixels, key: key) { [weak self] image in
            guard let self = self, self.itemId == id, let image = image else { return }
            let first = self.imageView.image == nil
            self.imageView.image = image
            self.loadedKey = key
            if first {
                self.imageView.alpha = 0
                UIView.animate(withDuration: 0.15) { self.imageView.alpha = 1 }
            }
        }
    }
}

// MARK: - Images

/// Loads pictures at the size they're shown (decoded off the main thread) and keeps them in
/// memory, so scrolling and pinching never wait on the network twice.
final class ImageLoader {
    static let shared = ImageLoader()

    enum Source {
        case remote(URL)
        case file(URL, isVideo: Bool)
        var key: String {
            switch self {
            case .remote(let url): return url.absoluteString
            case .file(let url, _): return url.path
            }
        }
    }

    final class LoadTask {
        fileprivate var dataTask: URLSessionDataTask?
        fileprivate var cancelled = false
        func cancel() { cancelled = true; dataTask?.cancel() }
    }

    /// Small previews (the server makes them 480px wide) and full pictures.
    static let thumbPixels: CGFloat = 400
    static let fullPixels: CGFloat = 2400

    static func key(_ source: Source, pixels: CGFloat) -> String { "\(source.key)#\(Int(pixels))" }

    private let cache = NSCache<NSString, UIImage>()
    private var prefetching = Set<String>()
    private let session: URLSession
    private let decodeQueue = DispatchQueue(label: "app.foundco.grid-decode", qos: .userInitiated, attributes: .concurrent)

    private init() {
        cache.totalCostLimit = 200 * 1024 * 1024
        let config = URLSessionConfiguration.default
        config.urlCache = URLCache(memoryCapacity: 32 * 1024 * 1024, diskCapacity: 400 * 1024 * 1024, directory: nil)
        config.requestCachePolicy = .returnCacheDataElseLoad
        config.httpMaximumConnectionsPerHost = 8
        session = URLSession(configuration: config)
    }

    func cached(_ key: String) -> UIImage? { cache.object(forKey: key as NSString) }

    /// Loads a picture into memory ahead of time (main thread).
    func prefetch(_ source: Source, maxPixels: CGFloat) {
        let key = Self.key(source, pixels: maxPixels)
        guard cached(key) == nil, !prefetching.contains(key) else { return }
        prefetching.insert(key)
        _ = load(source, maxPixels: maxPixels, key: key) { [weak self] _ in
            self?.prefetching.remove(key)
        }
    }

    func load(_ source: Source, maxPixels: CGFloat, key: String, completion: @escaping (UIImage?) -> Void) -> LoadTask {
        let task = LoadTask()
        let finish: (UIImage?) -> Void = { [weak self] image in
            if let image = image {
                let cost = Int(image.size.width * image.size.height * image.scale * image.scale * 4)
                self?.cache.setObject(image, forKey: key as NSString, cost: cost)
            }
            DispatchQueue.main.async { if !task.cancelled { completion(image) } }
        }
        switch source {
        case .remote(let url):
            let dataTask = session.dataTask(with: url) { [weak self] data, _, _ in
                guard let self = self, let data = data, !task.cancelled else { finish(nil); return }
                self.decodeQueue.async { finish(Self.downsample(data: data, maxPixels: maxPixels)) }
            }
            task.dataTask = dataTask
            dataTask.resume()
        case .file(let url, let isVideo):
            decodeQueue.async {
                if isVideo {
                    finish(Self.videoFrame(url: url, maxPixels: maxPixels))
                } else if let data = try? Data(contentsOf: url) {
                    finish(Self.downsample(data: data, maxPixels: maxPixels))
                } else {
                    finish(nil)
                }
            }
        }
        return task
    }

    private static func downsample(data: Data, maxPixels: CGFloat) -> UIImage? {
        let options = [kCGImageSourceShouldCache: false] as CFDictionary
        guard let source = CGImageSourceCreateWithData(data as CFData, options) else { return nil }
        let thumbOptions = [
            kCGImageSourceCreateThumbnailFromImageAlways: true,
            kCGImageSourceShouldCacheImmediately: true,
            kCGImageSourceCreateThumbnailWithTransform: true,
            kCGImageSourceThumbnailMaxPixelSize: maxPixels
        ] as CFDictionary
        guard let image = CGImageSourceCreateThumbnailAtIndex(source, 0, thumbOptions) else { return nil }
        return UIImage(cgImage: image)
    }

    private static func videoFrame(url: URL, maxPixels: CGFloat) -> UIImage? {
        let generator = AVAssetImageGenerator(asset: AVURLAsset(url: url))
        generator.appliesPreferredTrackTransform = true
        generator.maximumSize = CGSize(width: maxPixels, height: maxPixels)
        guard let image = try? generator.copyCGImage(at: .zero, actualTime: nil) else { return nil }
        return UIImage(cgImage: image)
    }
}
