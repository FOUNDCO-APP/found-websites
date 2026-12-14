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
            // A heart or note refreshes the grid while a photo is open: the photo stays on top.
            if let viewer = self.viewer, viewer.superview === web {
                web.bringSubviewToFront(viewer)
            }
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

/// One copy of the grid at one size. The grid view keeps three of these: the size on screen,
/// and the sizes a pinch is heading to, prepared before they're needed.
final class ZoomCollectionView: UICollectionView {
    let zoomLayout: ZoomGridLayout
    var columns: Int { zoomLayout.columns }
    /// The opacity this copy is heading to (it may still be fading there).
    var targetAlpha: CGFloat = 1
    /// Counts fades, so a finished old fade never hides a copy prepared since.
    var fadeGeneration = 0
    /// The opacity on screen right now, mid-fade included.
    var visibleAlpha: CGFloat { isHidden ? 0 : CGFloat(layer.presentation()?.opacity ?? layer.opacity) }

    init(columns: Int) {
        zoomLayout = ZoomGridLayout(columns: columns)
        super.init(frame: .zero, collectionViewLayout: zoomLayout)
    }

    required init?(coder: NSCoder) { fatalError("init(coder:) is not used") }
}

final class FoundPhotoGridView: UIView, UICollectionViewDataSource, UICollectionViewDelegate, UIGestureRecognizerDelegate {
    /// The sizes, like the iPhone Photos app: pinch out for bigger squares, in for smaller.
    static let options: [Int] = [1, 2, 3, 4, 5, 7, 9, 13]
    private static let columnsKey = "found.photoGridColumns"
    /// How many small previews load as soon as Photos opens, so pinching never shows empty squares.
    private static let prefetchLimit = 150
    /// How long one size takes to blend into the next during a pinch (fixed, so a pause never
    /// holds two grids on screen at once).
    private static let fadeDuration: TimeInterval = 0.2

    var onTap: ((String, CGRect) -> Void)?
    var onLongPress: ((String) -> Void)?
    var bottomInset: CGFloat = 0 {
        didSet {
            for grid in grids {
                grid.contentInset.bottom = bottomInset
                grid.verticalScrollIndicatorInsets.bottom = bottomInset
            }
        }
    }
    var hiddenId: String? {
        didSet {
            for grid in grids {
                for case let cell as GridCell in grid.visibleCells {
                    cell.contentView.alpha = cell.itemId != nil && cell.itemId == hiddenId ? 0 : 1
                }
            }
        }
    }

    private let grids: [ZoomCollectionView]
    /// The copy on screen when no pinch is happening; the only one that scrolls and takes taps.
    private var front: ZoomCollectionView
    private var sections: [GridSection] = []

    // Pinch, like the iPhone Photos app: the whole grid zooms as one picture under the fingers,
    // and when the squares reach the next size, that size (already laid out underneath or on
    // top) blends in over 0.2 seconds with its squares the same size at that moment.
    private var pinchActive = false
    /// How many columns the grid looked like when the fingers came down.
    private var pinchBase: Double = 3
    /// How many columns the fingers ask for right now (fractional).
    private var pinchValue: Double = 3
    private var pinchScale: CGFloat = 1
    private var pinchVelocity: CGFloat = 0
    /// The photo under the fingers (and where in it), kept under them in every copy.
    private var anchor: (indexPath: IndexPath, fx: CGFloat, fy: CGFloat)?
    /// Where the fingers are, in this view.
    private var finger: CGPoint = .zero
    /// The size the pinch shows right now.
    private var shown: ZoomCollectionView
    private var settleAnimator: UIViewPropertyAnimator?
    /// New photos that arrived mid-pinch, shown once the pinch is done.
    private var pendingSections: [GridSection]?

    private var isZooming: Bool { pinchActive || settleAnimator != nil }

    init(frame: CGRect, columns: Int?) {
        let saved = UserDefaults.standard.integer(forKey: FoundPhotoGridView.columnsKey)
        let start = [saved, columns ?? 0].first { FoundPhotoGridView.options.contains($0) } ?? 3
        grids = (0..<3).map { _ in ZoomCollectionView(columns: start) }
        front = grids[0]
        shown = grids[0]
        super.init(frame: frame)
        backgroundColor = UIColor(red: 8.0 / 255, green: 10.0 / 255, blue: 9.0 / 255, alpha: 1)
        clipsToBounds = true

        for grid in grids {
            grid.backgroundColor = .clear
            grid.contentInsetAdjustmentBehavior = .never
            grid.alwaysBounceVertical = true
            grid.indicatorStyle = .white
            grid.dataSource = self
            grid.delegate = self
            grid.register(GridCell.self, forCellWithReuseIdentifier: GridCell.reuseId)
            grid.register(GridHeader.self, forSupplementaryViewOfKind: UICollectionView.elementKindSectionHeader, withReuseIdentifier: GridHeader.reuseId)
            // Two fingers pinch; only one finger scrolls.
            grid.panGestureRecognizer.maximumNumberOfTouches = 1
            addSubview(grid)
        }
        for spare in grids where spare !== front {
            spare.alpha = 0
            spare.targetAlpha = 0
            spare.isHidden = true
        }
        makeFront(front)
        layoutGrids()

        let pinch = UIPinchGestureRecognizer(target: self, action: #selector(handlePinch(_:)))
        pinch.delegate = self
        addGestureRecognizer(pinch)
        let press = UILongPressGestureRecognizer(target: self, action: #selector(handleLongPress(_:)))
        press.minimumPressDuration = 0.5
        addGestureRecognizer(press)
    }

    required init?(coder: NSCoder) { fatalError("init(coder:) is not used") }

    override func layoutSubviews() {
        super.layoutSubviews()
        layoutGrids()
    }

    /// Every copy fills this view. Set with bounds and center (not frame), since a copy can be
    /// mid-zoom with a transform.
    private func layoutGrids() {
        let center = CGPoint(x: bounds.midX, y: bounds.midY)
        for grid in grids {
            if grid.bounds.size != bounds.size { grid.bounds.size = bounds.size }
            if grid.center != center { grid.center = center }
        }
    }

    private func makeFront(_ grid: ZoomCollectionView) {
        front = grid
        for g in grids {
            let isFront = g === grid
            g.isUserInteractionEnabled = isFront
            // Tapping the clock scrolls the grid to the top, like Photos (one copy only).
            g.scrollsToTop = isFront
            g.showsVerticalScrollIndicator = isFront
        }
    }

    func update(sections newSections: [GridSection]) {
        // Never reload under a pinch: hold the new photos until it's done.
        if isZooming {
            pendingSections = newSections
            return
        }
        guard newSections != sections else { return }
        let sameShape = newSections.map { $0.items.map(\.id) } == sections.map { $0.items.map(\.id) }
            && newSections.map(\.title) == sections.map(\.title)
        sections = newSections
        let shape = newSections.map { (hasHeader: !$0.title.isEmpty, count: $0.items.count) }
        for grid in grids {
            grid.zoomLayout.sections = shape
            if sameShape {
                // Only hearts or pictures changed: refresh what's on screen without jumping.
                for indexPath in grid.indexPathsForVisibleItems {
                    if let cell = grid.cellForItem(at: indexPath) as? GridCell {
                        configure(cell, at: indexPath, in: grid)
                    }
                }
            } else {
                grid.reloadData()
            }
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
        for case let cell as GridCell in front.visibleCells where cell.itemId == id {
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
        front.layoutIfNeeded()
        guard let attributes = front.zoomLayout.layoutAttributesForItem(at: indexPath) else { return nil }
        let visible = CGRect(x: 0, y: front.contentOffset.y, width: front.bounds.width,
                             height: front.bounds.height - bottomInset)
        if !visible.contains(attributes.frame) {
            let maxY = max(0, front.contentSize.height + bottomInset - front.bounds.height)
            let target = min(max(0, attributes.frame.midY - visible.height / 2), maxY)
            front.setContentOffset(CGPoint(x: 0, y: target), animated: false)
            front.layoutIfNeeded()
        }
        return front.convert(attributes.frame, to: self)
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
        if let grid = collectionView as? ZoomCollectionView {
            configure(cell, at: indexPath, in: grid)
        }
        return cell
    }

    func collectionView(_ collectionView: UICollectionView, viewForSupplementaryElementOfKind kind: String, at indexPath: IndexPath) -> UICollectionReusableView {
        let header = collectionView.dequeueReusableSupplementaryView(ofKind: kind, withReuseIdentifier: GridHeader.reuseId, for: indexPath) as! GridHeader
        header.setTitle(sections[indexPath.section].title)
        return header
    }

    private func configure(_ cell: GridCell, at indexPath: IndexPath, in grid: ZoomCollectionView) {
        let item = sections[indexPath.section].items[indexPath.item]
        // Big squares (1 or 2 across) get a sharper picture once the grid is at rest.
        cell.configure(item, fullPixels: isZooming ? nil : ImageLoader.fullPixels(forColumns: grid.columns))
        cell.contentView.alpha = item.id == hiddenId ? 0 : 1
    }

    // MARK: Taps

    func collectionView(_ collectionView: UICollectionView, didSelectItemAt indexPath: IndexPath) {
        collectionView.deselectItem(at: indexPath, animated: false)
        guard collectionView === front, !isZooming else { return }
        let item = sections[indexPath.section].items[indexPath.item]
        guard !item.isPending, let attributes = front.zoomLayout.layoutAttributesForItem(at: indexPath) else { return }
        onTap?(item.id, front.convert(attributes.frame, to: self))
    }

    @objc private func handleLongPress(_ press: UILongPressGestureRecognizer) {
        guard press.state == .began, !isZooming,
              let indexPath = front.indexPathForItem(at: press.location(in: front)) else { return }
        let item = sections[indexPath.section].items[indexPath.item]
        guard !item.isPending else { return }
        UIImpactFeedbackGenerator(style: .medium).impactOccurred()
        onLongPress?(item.id)
    }

    // MARK: Pinch, like the iPhone Photos app

    @objc private func handlePinch(_ pinch: UIPinchGestureRecognizer) {
        switch pinch.state {
        case .began:
            beginPinch(at: pinch.location(in: self))
        case .changed:
            guard pinchActive else { return }
            finger = pinch.location(in: self)
            pinchScale = pinch.scale
            pinchVelocity = pinch.velocity
            pinchValue = Self.rubberBand(pinchBase / Double(max(pinch.scale, 0.01)))
            followFingers()
        case .ended, .cancelled, .failed:
            guard pinchActive else { return }
            pinchVelocity = pinch.velocity
            pinchActive = false
            settle()
        default:
            break
        }
    }

    private func beginPinch(at point: CGPoint) {
        // Pinching again while the last one settles picks up the grid exactly where it is.
        if let animator = settleAnimator {
            animator.stopAnimation(true)
            settleAnimator = nil
        }
        // Stop any scroll in progress so only the pinch moves the grid.
        front.panGestureRecognizer.isEnabled = false
        front.panGestureRecognizer.isEnabled = true
        front.setContentOffset(front.contentOffset, animated: false)
        shown = front
        finger = point
        anchor = anchorAt(front.convert(point, from: self), in: front)
        guard anchor != nil else {
            // Nothing to pinch (no photos): put everything back at rest.
            settled(on: front)
            return
        }
        pinchActive = true
        pinchScale = 1
        pinchVelocity = 0
        pinchBase = Double(front.columns) / Double(max(front.transform.a, 0.01))
        pinchValue = pinchBase
        GridCell.animatesArrivals = false
    }

    /// Zooms every copy under the fingers and blends to the size closest to what they ask for.
    private func followFingers() {
        guard anchor != nil else { return }
        let target = targetColumns(for: pinchValue, current: shown.columns)
        if target != shown.columns, let next = grid(withColumns: target) {
            shown = next
            UISelectionFeedbackGenerator().selectionChanged()
        }
        var keep: [ZoomCollectionView] = [shown]
        var covered = Double(shown.columns) >= pinchValue
        if Double(shown.columns) < pinchValue,
           let bigger = Self.options.first(where: { $0 > shown.columns }),
           let cover = grid(withColumns: bigger) {
            // The shown size has shrunk below the screen: the next size covers the edges underneath.
            keep.append(cover)
            covered = true
        } else if pinchValue < Double(shown.columns),
                  let smaller = Self.options.last(where: { $0 < shown.columns }) {
            // Pinching out: lay the next bigger squares out before they're needed.
            _ = grid(withColumns: smaller)
        }
        // The bottom copy never shrinks below the screen (no copy under it to cover the edges).
        let bottom: ZoomCollectionView = covered ? (keep.max { $0.columns < $1.columns } ?? shown) : shown
        for grid in grids where !grid.isHidden { place(grid, minScale: grid === bottom ? 1 : nil) }
        for grid in grids {
            setAlpha(keep.contains { $0 === grid } ? 1 : 0, of: grid)
        }
        stack()
    }

    /// The copy at this size, laid out for the current pinch (reusing a spare when needed).
    private func grid(withColumns columns: Int) -> ZoomCollectionView? {
        let matches = grids.filter { $0.columns == columns }
        if let ready = matches.first(where: { $0 === shown }) ?? matches.first(where: { !$0.isHidden }) ?? matches.first {
            if ready.isHidden {
                ready.alpha = 0
                ready.targetAlpha = 0
                ready.isHidden = false
                place(ready)
                ready.layoutIfNeeded()
            }
            return ready
        }
        guard let free = grids.first(where: { $0 !== shown && $0.targetAlpha == 0 && $0.visibleAlpha < 0.01 }) else {
            return nil
        }
        free.layer.removeAllAnimations()
        free.fadeGeneration += 1
        free.alpha = 0
        free.isHidden = false
        free.zoomLayout.columns = columns
        place(free)
        free.layoutIfNeeded()
        return free
    }

    /// Fades a copy in or out over 0.2 seconds. A copy appearing at the bottom of the stack
    /// (under the others) shows at once, since the copy on top still covers it.
    private func setAlpha(_ alpha: CGFloat, of grid: ZoomCollectionView) {
        guard grid.targetAlpha != alpha else { return }
        if alpha == 0 && grid !== shown && grid.columns > shown.columns {
            // Under the shown copy: it stays until the shown copy fully covers it, then goes
            // at once (fading it would let the dark background show through both).
            guard shown.visibleAlpha >= 0.99, shown.transform.a >= 0.999 else { return }
            grid.layer.removeAnimation(forKey: "opacity")
            grid.fadeGeneration += 1
            grid.targetAlpha = 0
            grid.alpha = 0
            grid.isHidden = true
            return
        }
        grid.targetAlpha = alpha
        grid.fadeGeneration += 1
        let generation = grid.fadeGeneration
        if alpha > 0 { grid.isHidden = false }
        let atBottom = grids.allSatisfy { $0 === grid || $0.visibleAlpha < 0.01 || $0.columns < grid.columns }
        if alpha == 1 && atBottom {
            grid.layer.removeAnimation(forKey: "opacity")
            grid.alpha = 1
            return
        }
        UIView.animate(withDuration: Self.fadeDuration, delay: 0,
                       options: [.beginFromCurrentState, .allowUserInteraction, .curveEaseOut],
                       animations: { grid.alpha = alpha },
                       completion: { [weak grid] _ in
                           guard let grid = grid, grid.fadeGeneration == generation, grid.targetAlpha == 0 else { return }
                           grid.isHidden = true
                       })
    }

    /// Smaller squares sit underneath, bigger squares on top (so the bottom copy always covers).
    private func stack() {
        let order = grids.sorted { $0.columns > $1.columns }
        let current = subviews.compactMap { $0 as? ZoomCollectionView }
        guard current.map({ ObjectIdentifier($0) }) != order.map({ ObjectIdentifier($0) }) else { return }
        for grid in order { bringSubviewToFront(grid) }
    }

    /// Scales one copy so its squares are the size the fingers ask for, with the photo that
    /// was under the fingers still under them. A copy bigger than the screen never shows an
    /// edge; the top of the grid never pulls away from the top of the screen.
    private func place(_ grid: ZoomCollectionView, minScale: CGFloat? = nil) {
        guard let anchor = anchor,
              let frame = grid.zoomLayout.itemFrame(at: anchor.indexPath, width: bounds.width) else { return }
        let size = bounds.size
        let s = max(CGFloat(Double(grid.columns) / pinchValue), minScale ?? 0)
        let ax = frame.minX + anchor.fx * frame.width
        let ay = frame.minY + anchor.fy * frame.height
        let cx = size.width / 2, cy = size.height / 2
        let maxY = max(0, grid.zoomLayout.contentHeight(width: size.width) + bottomInset - size.height)
        let offsetY = min(max(0, ay - cy - (finger.y - cy) / s), maxY)
        var tx = finger.x - cx - s * (ax - cx)
        var ty = finger.y - cy - s * (ay - offsetY - cy)
        let slackX = abs(s - 1) * size.width / 2, slackY = (s - 1) * size.height / 2
        // Sideways: the same limit on both sides of full size, so passing a size never
        // snaps the grid sideways in one frame (a smaller grid stays inside the screen).
        tx = min(max(tx, -slackX), slackX)
        if offsetY <= 0.5 { ty = min(ty, slackY) }
        if s >= 1 {
            ty = min(max(ty, -slackY), slackY)
        }
        if abs(grid.contentOffset.y - offsetY) > 0.25 || grid.contentOffset.x != 0 {
            grid.contentOffset = CGPoint(x: 0, y: offsetY)
        }
        grid.transform = CGAffineTransform(translationX: tx, y: ty).scaledBy(x: s, y: s)
    }

    /// Letting go: springs to the nearest size (a quick flick carries on to the next one),
    /// with the photo under the fingers landing in its place in the grid.
    private func settle() {
        let projectedScale = max(pinchScale + pinchVelocity * 0.15, 0.05)
        let lo = Double(Self.options.first!), hi = Double(Self.options.last!)
        let projected = min(max(pinchBase / Double(projectedScale), lo), hi)
        let landing = grid(withColumns: nearestOption(to: projected)) ?? shown
        shown = landing
        if landing.isHidden { landing.isHidden = false }
        let hasCover = grids.contains { $0 !== landing && !$0.isHidden && $0.targetAlpha > 0 && $0.columns > landing.columns }
        place(landing, minScale: hasCover ? nil : 1)
        let scale = landing.transform.a
        // A copy covering the edges stays until the landing size fills the screen; the rest fade.
        for grid in grids where grid !== landing {
            let covers = scale < 0.999 && grid.columns > landing.columns && grid.targetAlpha > 0
            if !covers { setAlpha(0, of: grid) }
        }
        setAlpha(1, of: landing)
        stack()

        // Scroll to where the landing size rests now and fold the difference into the zoom,
        // so nothing jumps; then let the zoom spring back to normal.
        if let anchor = anchor, let frame = landing.zoomLayout.itemFrame(at: anchor.indexPath, width: bounds.width) {
            let ay = frame.minY + anchor.fy * frame.height
            let onScreen = landing.convert(CGPoint(x: 0, y: ay), to: self).y
            let maxY = max(0, landing.zoomLayout.contentHeight(width: bounds.width) + bottomInset - bounds.height)
            let rest = min(max(0, ay - onScreen), maxY)
            let shift = rest - landing.contentOffset.y
            var transform = landing.transform
            transform.ty += transform.d * shift
            landing.contentOffset = CGPoint(x: 0, y: rest)
            landing.transform = transform
        }
        makeFront(landing)
        let animator = UIViewPropertyAnimator(duration: 0.35, dampingRatio: 0.9) {
            landing.transform = .identity
        }
        animator.addCompletion { [weak self, weak animator] position in
            guard let self = self, position == .end, let animator = animator, self.settleAnimator === animator else { return }
            self.settleAnimator = nil
            self.settled(on: landing)
        }
        settleAnimator = animator
        animator.startAnimation()
    }

    /// The pinch is over: one copy on screen at rest, the others put away.
    private func settled(on landing: ZoomCollectionView) {
        for grid in grids where grid !== landing {
            grid.layer.removeAllAnimations()
            grid.alpha = 0
            grid.targetAlpha = 0
            grid.isHidden = true
            grid.transform = .identity
        }
        landing.isHidden = false
        landing.alpha = 1
        landing.targetAlpha = 1
        landing.transform = .identity
        shown = landing
        makeFront(landing)
        pinchActive = false
        anchor = nil
        GridCell.animatesArrivals = true
        UserDefaults.standard.set(landing.columns, forKey: Self.columnsKey)
        if let pending = pendingSections {
            pendingSections = nil
            update(sections: pending)
            // Let the reload replace the old squares before they're touched again.
            landing.layoutIfNeeded()
        }
        // Sharper pictures when the squares are big.
        for indexPath in landing.indexPathsForVisibleItems {
            if let cell = landing.cellForItem(at: indexPath) as? GridCell { configure(cell, at: indexPath, in: landing) }
        }
    }

    /// The size to show for how many columns the fingers ask for: the closest by square size,
    /// with a little give so it doesn't flicker between two sizes.
    private func targetColumns(for value: Double, current: Int) -> Int {
        let options = Self.options
        if value <= Double(options.first!) { return options.first! }
        if value >= Double(options.last!) { return options.last! }
        guard let upper = options.firstIndex(where: { Double($0) >= value }) else { return current }
        let b = options[upper], a = options[max(upper - 1, 0)]
        if a == b { return a }
        let t = (1 / Double(a) - 1 / value) / (1 / Double(a) - 1 / Double(b))
        if current == a { return t > 0.58 ? b : a }
        if current == b { return t < 0.42 ? a : b }
        return t > 0.5 ? b : a
    }

    private func nearestOption(to value: Double) -> Int {
        Self.options.min { abs(1 / Double($0) - 1 / value) < abs(1 / Double($1) - 1 / value) } ?? 3
    }

    /// Past the biggest or smallest size the grid gives a little, then pulls back.
    private static func rubberBand(_ value: Double) -> Double {
        let lo = Double(options.first!), hi = Double(options.last!)
        if value > hi { return hi * pow(value / hi, 0.15) }
        if value < lo { return lo * pow(value / lo, 0.15) }
        return value
    }

    // A pinch can start while one finger is already scrolling; scrolling then stops.
    func gestureRecognizer(_ gestureRecognizer: UIGestureRecognizer, shouldRecognizeSimultaneouslyWith other: UIGestureRecognizer) -> Bool {
        grids.contains { $0.panGestureRecognizer === other }
    }

    private func anchorAt(_ point: CGPoint, in grid: ZoomCollectionView) -> (indexPath: IndexPath, fx: CGFloat, fy: CGFloat)? {
        let candidates = grid.zoomLayout.layoutAttributesForElements(in: CGRect(x: 0, y: point.y - 400, width: grid.bounds.width, height: 800)) ?? []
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
}

// MARK: - Layout

/// A plain square grid: `columns` across, 2pt gaps, a header line per section.
final class ZoomGridLayout: UICollectionViewLayout {
    var sections: [(hasHeader: Bool, count: Int)] = [] { didSet { invalidateLayout() } }
    var columns: Int { didSet { if columns != oldValue { invalidateLayout() } } }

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

    private func side(width: CGFloat) -> CGFloat {
        let c = CGFloat(columns)
        return (width - gap * (c - 1)) / c
    }

    /// Where a photo's square sits at this size, worked out directly (no layout pass needed),
    /// so a pinch can line a copy up before it's drawn.
    func itemFrame(at indexPath: IndexPath, width: CGFloat) -> CGRect? {
        guard indexPath.section < sections.count, indexPath.item < sections[indexPath.section].count else { return nil }
        let side = side(width: width)
        var y: CGFloat = 0
        for (index, section) in sections.enumerated() {
            if section.hasHeader {
                if index > 0 { y += sectionGap }
                y += headerHeight
            }
            if index == indexPath.section {
                let col = indexPath.item % columns, line = indexPath.item / columns
                return CGRect(x: CGFloat(col) * (side + gap), y: y + CGFloat(line) * (side + gap), width: side, height: side)
            }
            let lines = (section.count + columns - 1) / columns
            y += CGFloat(lines) * (side + gap)
        }
        return nil
    }

    /// The grid's full height at this size.
    func contentHeight(width: CGFloat) -> CGFloat {
        let side = side(width: width)
        var y: CGFloat = 0
        for (index, section) in sections.enumerated() {
            if section.hasHeader {
                if index > 0 { y += sectionGap }
                y += headerHeight
            }
            let lines = (section.count + columns - 1) / columns
            y += CGFloat(lines) * (side + gap)
        }
        return y
    }

    override func prepare() {
        super.prepare()
        guard let collectionView = collectionView else { return }
        let width = collectionView.bounds.width
        cachedWidth = width
        let side = side(width: width)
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
            y += CGFloat(lines) * (side + gap)
        }
        cellFrames = cells
        headerFrames = headers
        height = y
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
            guard let first = frames.first, let last = frames.last,
                  first.minY <= rect.maxY, last.maxY >= rect.minY else { continue }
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
    /// Full-size pictures to load for big squares (nil: the small preview is enough).
    private var fullPixels: CGFloat?
    /// Off during a pinch, so pictures arriving mid-zoom appear at once instead of fading.
    static var animatesArrivals = true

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

    func configure(_ item: GridItem, fullPixels: CGFloat?) {
        let changedItem = item.id != itemId
        self.item = item
        itemId = item.id
        self.fullPixels = fullPixels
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
        if let fullPixels = fullPixels, item.localPath == nil, !item.isVideo, let full = item.full {
            // Big squares (1 or 2 across) show a sharper picture.
            source = .remote(full)
            pixels = fullPixels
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
            if first && Self.animatesArrivals {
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

    /// How sharp a picture big grid squares need: the full width at 1 across, half at 2 across.
    static func fullPixels(forColumns columns: Int) -> CGFloat? {
        switch columns {
        case 1: return fullPixels
        case 2: return 1200
        default: return nil
        }
    }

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
