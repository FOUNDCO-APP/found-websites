import AVFoundation
import Foundation
import Capacitor
import ImageIO
import UIKit
import WebKit

// Apple's own photo grid (UICollectionView) for the Photos screen in the FoundCo app,
// approved by Shawn on Dec 14. The page keeps its header, tabs and bottom bar; this grid
// sits right under the page, inside the space the page leaves open, so pinch, scroll and
// the photo squares are all native. Tapping a photo hands it back to the page, which opens
// the full-screen viewer on top. The website and PWA keep their own grid.

// MARK: - Web view that lets touches through to the grid

/// The app's web view. Where the page leaves the grid's space open (and nothing of the page,
/// such as a sheet or the full-screen viewer, covers it), touches go to the native grid.
final class FoundWebView: WKWebView {
    weak var passthroughView: UIView?
    var passthroughRect: CGRect = .zero
    var passthroughEnabled = false

    override func hitTest(_ point: CGPoint, with event: UIEvent?) -> UIView? {
        if passthroughEnabled, let grid = passthroughView, !grid.isHidden, grid.superview === self,
           passthroughRect.contains(point) {
            return grid.hitTest(convert(point, to: grid), with: event) ?? grid
        }
        return super.hitTest(point, with: event)
    }
}

// MARK: - Plugin

/// show({ frame, sections, columns })  shows (or updates) the grid in frame (page points).
///   sections: [{ title, items: [{ id, thumb, full, video, favorite, localPath, pending }] }]
/// setInteractive({ enabled })  whether touches inside the frame go to the grid.
/// hide()  removes the grid and gives the page back its normal look.
/// reveal({ id })  scrolls the photo into view if needed; resolves { x, y, width, height }.
/// setHidden({ id })  hides one square (while the viewer flies the photo out of it); null shows all.
/// Events: photoTapped { id, x, y, width, height }, photoLongPressed { id }.
@objc(FoundPhotoGridPlugin)
public class FoundPhotoGridPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "FoundPhotoGridPlugin"
    public let jsName = "FoundPhotoGrid"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "show", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "setInteractive", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "hide", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "reveal", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "setHidden", returnType: CAPPluginReturnPromise)
    ]

    private var grid: FoundPhotoGridView?
    private var savedWebLook: (opaque: Bool, background: UIColor?, scrollBackground: UIColor?, underPage: UIColor?, scrollsToTop: Bool)?

    private var foundWebView: FoundWebView? { bridge?.webView as? FoundWebView }

    @objc func show(_ call: CAPPluginCall) {
        let frame = Self.rect(from: call.options["frame"] as? [String: Any])
        let sections = (call.options["sections"] as? [[String: Any]] ?? []).map(GridSection.init(json:))
        let columns = call.getInt("columns")
        DispatchQueue.main.async { [weak self] in
            guard let self = self, let web = self.foundWebView else {
                call.reject("The photo grid isn't available.", "UNAVAILABLE")
                return
            }
            let grid = self.grid ?? self.makeGrid(in: web, columns: columns)
            self.applyTransparentLook(to: web)
            grid.isHidden = false
            let bottom = web.bounds.height
            grid.frame = CGRect(x: frame.minX, y: frame.minY, width: frame.width, height: max(0, bottom - frame.minY))
            grid.bottomInset = max(0, bottom - frame.maxY) + 8
            grid.update(sections: sections)
            web.passthroughView = grid
            web.passthroughRect = frame
            web.passthroughEnabled = true
            call.resolve()
        }
    }

    @objc func setInteractive(_ call: CAPPluginCall) {
        let enabled = call.getBool("enabled") ?? true
        DispatchQueue.main.async { [weak self] in
            self?.foundWebView?.passthroughEnabled = enabled && self?.grid?.isHidden == false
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
            guard let self = self, let grid = self.grid, let web = self.foundWebView, !grid.isHidden,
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

    /// Called when the page reloads or navigates, so the grid never stays behind another page.
    func hideGrid() {
        guard let grid = grid, !grid.isHidden else { return }
        grid.isHidden = true
        if let web = foundWebView {
            web.passthroughEnabled = false
            restoreLook(of: web)
        }
    }

    private func makeGrid(in web: FoundWebView, columns: Int?) -> FoundPhotoGridView {
        let grid = FoundPhotoGridView(frame: .zero, columns: columns)
        grid.onTap = { [weak self, weak web] id, rect in
            guard let self = self, let web = web, let grid = self.grid else { return }
            var data: [String: Any] = Self.json(grid.convert(rect, to: web))
            data["id"] = id
            self.notifyListeners("photoTapped", data: data)
        }
        grid.onLongPress = { [weak self] id in
            self?.notifyListeners("photoLongPressed", data: ["id": id])
        }
        // Under the page: the page draws on top (header, tabs, bottom bar, the viewer).
        web.insertSubview(grid, at: 0)
        self.grid = grid
        return grid
    }

    private func applyTransparentLook(to web: FoundWebView) {
        if savedWebLook == nil {
            var underPage: UIColor?
            if #available(iOS 15.0, *) { underPage = web.underPageBackgroundColor }
            savedWebLook = (web.isOpaque, web.backgroundColor, web.scrollView.backgroundColor, underPage, web.scrollView.scrollsToTop)
        }
        web.isOpaque = false
        web.backgroundColor = UIColor(red: 8.0 / 255, green: 10.0 / 255, blue: 9.0 / 255, alpha: 1)
        web.scrollView.backgroundColor = .clear
        if #available(iOS 15.0, *) { web.underPageBackgroundColor = .clear }
        // Tapping the clock scrolls the grid to the top, like Photos.
        web.scrollView.scrollsToTop = false
    }

    private func restoreLook(of web: FoundWebView) {
        guard let saved = savedWebLook else { return }
        savedWebLook = nil
        web.isOpaque = saved.opaque
        web.backgroundColor = saved.background
        web.scrollView.backgroundColor = saved.scrollBackground
        if #available(iOS 15.0, *), let underPage = saved.underPage { web.underPageBackgroundColor = underPage }
        web.scrollView.scrollsToTop = saved.scrollsToTop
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

    // Pinch state.
    private var pinchStartColumns: Double = 3
    private var effectiveColumns: Double = 3
    private var anchor: (indexPath: IndexPath, fx: CGFloat, fy: CGFloat)?
    private var fingerY: CGFloat = 0
    private var settleLink: CADisplayLink?
    private var settleFrom: Double = 0
    private var settleTo: Double = 0
    private var settleStart: CFTimeInterval = 0
    private let settleDuration: CFTimeInterval = 0.34

    init(frame: CGRect, columns: Int?) {
        let saved = UserDefaults.standard.integer(forKey: FoundPhotoGridView.columnsKey)
        let start = [saved, columns ?? 0].first { FoundPhotoGridView.options.contains($0) } ?? 3
        let zoom = ZoomGridLayout(columns: Double(start))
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
        let side = layout.layoutAttributesForItem(at: indexPath)?.frame.width ?? 120
        cell.configure(item, wantsFull: layout.settledColumns <= 2, side: side)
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
            stopSettle()
            // Stop any scroll in progress so only the pinch moves the grid.
            collectionView.panGestureRecognizer.isEnabled = false
            collectionView.panGestureRecognizer.isEnabled = true
            collectionView.setContentOffset(collectionView.contentOffset, animated: false)
            pinchStartColumns = layout.effectiveColumns
            effectiveColumns = pinchStartColumns
            let point = pinch.location(in: collectionView)
            fingerY = point.y - collectionView.contentOffset.y
            anchor = anchorAt(point)
        case .changed:
            let point = pinch.location(in: collectionView)
            fingerY = point.y - collectionView.contentOffset.y
            let lo = Double(Self.options.first!), hi = Double(Self.options.last!)
            var value = pinchStartColumns / max(Double(pinch.scale), 0.01)
            // A soft stop past the biggest and smallest sizes.
            if value < lo { value = lo - (lo - value) * 0.15 }
            if value > hi { value = hi + (value - hi) * 0.15 }
            effectiveColumns = value
            apply(columns: min(max(value, lo), hi))
        case .ended, .cancelled, .failed:
            settle()
        default:
            break
        }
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

    /// Lays the grid out at a fractional size (every square glides between the two nearest
    /// sizes) and keeps the photo under the fingers in the same place.
    private func apply(columns: Double) {
        UIView.performWithoutAnimation {
            layout.effectiveColumns = columns
            layout.invalidateLayout()
            collectionView.layoutIfNeeded()
            if let anchor = anchor, let frame = layout.layoutAttributesForItem(at: anchor.indexPath)?.frame {
                let pointY = frame.minY + anchor.fy * frame.height
                let maxY = max(0, collectionView.contentSize.height + bottomInset - collectionView.bounds.height)
                let target = min(max(0, pointY - fingerY), maxY)
                collectionView.contentOffset = CGPoint(x: 0, y: target)
            }
            // Cells keep their size up to date as they grow and shrink.
            for indexPath in collectionView.indexPathsForVisibleItems {
                (collectionView.cellForItem(at: indexPath) as? GridCell)?.updateSide(layout.layoutAttributesForItem(at: indexPath)?.frame.width ?? 0)
            }
        }
    }

    private func settle() {
        // Settle on whichever size is closest, by square size (what the eye sees).
        let current = min(max(effectiveColumns, Double(Self.options.first!)), Double(Self.options.last!))
        let target = Self.options.min { abs(1 / Double($0) - 1 / current) < abs(1 / Double($1) - 1 / current) } ?? 3
        settleFrom = layout.effectiveColumns
        settleTo = Double(target)
        settleStart = CACurrentMediaTime()
        let link = CADisplayLink(target: self, selector: #selector(settleStep))
        if #available(iOS 15.0, *) {
            link.preferredFrameRateRange = CAFrameRateRange(minimum: 60, maximum: 120, preferred: 120)
        }
        link.add(to: .main, forMode: .common)
        settleLink = link
    }

    @objc private func settleStep() {
        let t = min(1, (CACurrentMediaTime() - settleStart) / settleDuration)
        // Ease out like a spring with no overshoot.
        let eased = 1 - pow(1 - t, 3)
        // Interpolate in square size, so it eases evenly.
        let inverse = (1 / settleFrom) + ((1 / settleTo) - (1 / settleFrom)) * eased
        apply(columns: 1 / inverse)
        if t >= 1 {
            stopSettle()
            layout.settledColumns = Int(settleTo.rounded())
            UserDefaults.standard.set(layout.settledColumns, forKey: Self.columnsKey)
            anchor = nil
            // Sharper pictures when the squares are big.
            for indexPath in collectionView.indexPathsForVisibleItems {
                if let cell = collectionView.cellForItem(at: indexPath) as? GridCell { configure(cell, at: indexPath) }
            }
        }
    }

    private func stopSettle() {
        settleLink?.invalidate()
        settleLink = nil
    }
}

// MARK: - Layout

/// A grid whose size can sit between two sizes: each square's position and size is blended
/// between the two nearest sizes, so a pinch glides every square to its new spot.
final class ZoomGridLayout: UICollectionViewLayout {
    var sections: [(hasHeader: Bool, count: Int)] = [] { didSet { invalidateLayout() } }
    var effectiveColumns: Double
    var settledColumns: Int

    private let gap: CGFloat = 2
    private let headerHeight: CGFloat = 34
    private let sectionGap: CGFloat = 14

    private var cellFrames: [[CGRect]] = []
    private var headerFrames: [CGRect?] = []
    private var height: CGFloat = 0
    private var cachedWidth: CGFloat = 0

    init(columns: Double) {
        effectiveColumns = columns
        settledColumns = Int(columns)
        super.init()
    }

    required init?(coder: NSCoder) { fatalError("init(coder:) is not used") }

    private func frames(columns: Int, width: CGFloat) -> (cells: [[CGRect]], headers: [CGRect?], height: CGFloat) {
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
        return (cells, headers, y)
    }

    override func prepare() {
        super.prepare()
        guard let collectionView = collectionView else { return }
        let width = collectionView.bounds.width
        cachedWidth = width
        let options = FoundPhotoGridView.options
        let value = effectiveColumns
        // The two sizes on either side, and how far between them (by square size).
        var lower = options.first!, upper = options.first!
        for option in options where Double(option) <= value { lower = option }
        upper = options.first { Double($0) >= value } ?? options.last!
        let a = frames(columns: lower, width: width)
        if lower == upper {
            cellFrames = a.cells; headerFrames = a.headers; height = a.height
            return
        }
        let b = frames(columns: upper, width: width)
        let t = CGFloat((1 / Double(lower) - 1 / value) / (1 / Double(lower) - 1 / Double(upper)))
        func mix(_ p: CGRect, _ q: CGRect) -> CGRect {
            CGRect(x: p.minX + (q.minX - p.minX) * t, y: p.minY + (q.minY - p.minY) * t,
                   width: p.width + (q.width - p.width) * t, height: p.height + (q.height - p.height) * t)
        }
        cellFrames = zip(a.cells, b.cells).map { pair in zip(pair.0, pair.1).map { mix($0.0, $0.1) } }
        headerFrames = zip(a.headers, b.headers).map { (p, q) -> CGRect? in
            guard let p = p, let q = q else { return nil }
            return mix(p, q)
        }
        height = a.height + (b.height - a.height) * t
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
    private var side: CGFloat = 0
    private var wantsFull = false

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
        loadedKey = nil
        itemId = nil
        item = nil
        contentView.alpha = 1
    }

    func configure(_ item: GridItem, wantsFull: Bool, side: CGFloat) {
        let changedItem = item.id != itemId
        self.item = item
        itemId = item.id
        self.wantsFull = wantsFull
        self.side = side
        if changedItem { imageView.image = nil; loadedKey = nil }
        setNeedsLayout()
        load()
    }

    func updateSide(_ newSide: CGFloat) {
        side = newSide
        setNeedsLayout()
    }

    private func load() {
        guard let item = item else { return }
        let source: ImageLoader.Source?
        if let path = item.localPath {
            source = .file(URL(fileURLWithPath: path), isVideo: item.isVideo)
        } else if wantsFull, !item.isVideo, let full = item.full {
            source = .remote(full)
        } else if let thumb = item.thumb {
            source = .remote(thumb)
        } else {
            source = nil
        }
        guard let source = source else { return }
        let pixels = max(side, 120) * max(traitCollection.displayScale, 2)
        // Load at the size it shows, rounded up, so pinching doesn't reload every frame.
        let bucket: CGFloat = pixels <= 360 ? 360 : pixels <= 720 ? 720 : 1600
        let key = "\(source.key)#\(Int(bucket))"
        guard key != loadedKey else { return }
        task?.cancel()
        let id = item.id
        // Keep the smaller picture on screen while the sharper one arrives.
        if let cached = ImageLoader.shared.cached(key) {
            imageView.image = cached
            loadedKey = key
            return
        }
        task = ImageLoader.shared.load(source, maxPixels: bucket, key: key) { [weak self] image in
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

    private let cache = NSCache<NSString, UIImage>()
    private let session: URLSession
    private let decodeQueue = DispatchQueue(label: "app.foundco.grid-decode", qos: .userInitiated, attributes: .concurrent)

    private init() {
        cache.totalCostLimit = 160 * 1024 * 1024
        let config = URLSessionConfiguration.default
        config.urlCache = URLCache(memoryCapacity: 32 * 1024 * 1024, diskCapacity: 400 * 1024 * 1024, directory: nil)
        config.requestCachePolicy = .returnCacheDataElseLoad
        config.httpMaximumConnectionsPerHost = 8
        session = URLSession(configuration: config)
    }

    func cached(_ key: String) -> UIImage? { cache.object(forKey: key as NSString) }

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
