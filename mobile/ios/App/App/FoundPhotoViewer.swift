import AVFoundation
import UIKit

// Apple-style full-screen photo for the Photos screen in the FoundCo app (approved by Shawn,
// Dec 14). It grows out of its square in the native grid, swipes between photos, pinches and
// double-taps to zoom, and swipe down shrinks it over the grid and flies it back into its
// square. Videos play natively. The buttons hand the action to the page, which does the work
// (and shows its own full-screen pages while the viewer steps aside).

// MARK: - Data

struct ViewerItem: Equatable {
    let id: String
    let thumb: URL?
    let full: URL?
    let video: URL?
    let day: String
    let time: String
    var favorite: Bool
    var gallery: Bool
    let placeLabel: String?
    let note: String?

    init(json: [String: Any]) {
        id = json["id"] as? String ?? UUID().uuidString
        thumb = (json["thumb"] as? String).flatMap(URL.init(string:))
        full = (json["full"] as? String).flatMap(URL.init(string:))
        video = (json["video"] as? String).flatMap(URL.init(string:))
        day = json["day"] as? String ?? ""
        time = json["time"] as? String ?? ""
        favorite = json["favorite"] as? Bool ?? false
        gallery = json["gallery"] as? Bool ?? false
        let place = json["placeLabel"] as? String
        placeLabel = place?.isEmpty == false ? place : nil
        let text = (json["note"] as? String)?.trimmingCharacters(in: .whitespacesAndNewlines)
        note = text?.isEmpty == false ? text : nil
    }

    var thumbSource: ImageLoader.Source? { thumb.map { ImageLoader.Source.remote($0) } }
    var fullSource: ImageLoader.Source? { full.map { ImageLoader.Source.remote($0) } }
}

struct ViewerMenuEntry: Equatable {
    let id: String
    let label: String
    let icon: String

    init?(json: [String: Any]) {
        guard let id = json["id"] as? String, let label = json["label"] as? String else { return nil }
        self.id = id
        self.label = label
        icon = json["icon"] as? String ?? "circle"
    }
}

private let signalGreen = UIColor(red: 50.0 / 255, green: 208.0 / 255, blue: 116.0 / 255, alpha: 1)
private let favoritePink = UIColor(red: 1, green: 75.0 / 255, blue: 139.0 / 255, alpha: 1)
private let deleteRed = UIColor(red: 1, green: 70.0 / 255, blue: 70.0 / 255, alpha: 1)

// MARK: - Viewer

final class FoundPhotoViewerView: UIView, UICollectionViewDataSource, UICollectionViewDelegateFlowLayout, UIGestureRecognizerDelegate {
    /// The photo's square in the grid, in this view (scrolls the grid to it if needed).
    var sourceRect: ((String) -> CGRect?)?
    /// The picture the square is showing right now.
    var sourceImage: ((String) -> UIImage?)?
    /// Hides one square in the grid (nil shows all) while the photo flies in or out of it.
    var setSourceHidden: ((String?) -> Void)?
    var onAction: ((String, String) -> Void)?
    var onChange: ((String) -> Void)?
    var onClose: ((String) -> Void)?

    private var items: [ViewerItem]
    private var index: Int
    private let actions: [String]
    private let menuEntries: [ViewerMenuEntry]
    private static let gap: CGFloat = 24

    private let backdrop = UIView()
    private let pagerLayout = UICollectionViewFlowLayout()
    private let pager: UICollectionView
    private let chrome = PassThroughView()
    private let backButton = GlassButton(symbol: "chevron.left")
    private let moreButton = GlassButton(symbol: "ellipsis")
    private let datePill = UIVisualEffectView(effect: UIBlurEffect(style: .systemUltraThinMaterialDark))
    private let dayLabel = UILabel()
    private let timeLabel = UILabel()
    private let bottomShade = GradientView()
    private let actionStack = UIStackView()
    private var actionButtons: [String: ViewerActionButton] = [:]
    private let noteButton = UIButton(type: .custom)
    private let videoBar = ViewerVideoBar()

    private let dismissPan = UIPanGestureRecognizer()
    private var chromeVisible = true
    private var transitioning = false
    private var suspended = false
    private var closed = false
    private var dragView: UIImageView?
    private var dragStart: CGRect = .zero
    private var wasPlaying = false

    private var player: AVPlayer?
    private var playerItemId: String?
    private var timeObserver: Any?
    private var endObserver: NSObjectProtocol?
    private var scrubbing = false

    private var pageWidth: CGFloat { bounds.width + Self.gap }
    private var current: ViewerItem? { items.indices.contains(index) ? items[index] : nil }

    init(frame: CGRect, items: [ViewerItem], index: Int, actions: [String], menu: [ViewerMenuEntry]) {
        self.items = items
        self.index = min(max(index, 0), max(items.count - 1, 0))
        self.actions = actions
        self.menuEntries = menu
        pagerLayout.scrollDirection = .horizontal
        pagerLayout.minimumLineSpacing = FoundPhotoViewerView.gap
        pagerLayout.minimumInteritemSpacing = 0
        // The extra gap after the last photo lets paging land exactly on it.
        pagerLayout.sectionInset = UIEdgeInsets(top: 0, left: 0, bottom: 0, right: FoundPhotoViewerView.gap)
        pager = UICollectionView(frame: .zero, collectionViewLayout: pagerLayout)
        super.init(frame: frame)
        backgroundColor = .clear

        backdrop.backgroundColor = .black
        addSubview(backdrop)

        pager.backgroundColor = .clear
        pager.isPagingEnabled = true
        pager.showsHorizontalScrollIndicator = false
        pager.contentInsetAdjustmentBehavior = .never
        pager.decelerationRate = .fast
        pager.dataSource = self
        pager.delegate = self
        pager.register(ViewerPageCell.self, forCellWithReuseIdentifier: ViewerPageCell.reuseId)
        addSubview(pager)

        buildChrome()
        addSubview(chrome)

        let doubleTap = UITapGestureRecognizer(target: self, action: #selector(handleDoubleTap(_:)))
        doubleTap.numberOfTapsRequired = 2
        pager.addGestureRecognizer(doubleTap)
        let singleTap = UITapGestureRecognizer(target: self, action: #selector(handleSingleTap(_:)))
        singleTap.require(toFail: doubleTap)
        pager.addGestureRecognizer(singleTap)

        dismissPan.addTarget(self, action: #selector(handleDismissPan(_:)))
        dismissPan.delegate = self
        dismissPan.maximumNumberOfTouches = 1
        addGestureRecognizer(dismissPan)
        // Sideways swipes wait a moment to be sure it isn't a swipe down.
        pager.panGestureRecognizer.require(toFail: dismissPan)
    }

    required init?(coder: NSCoder) { fatalError("init(coder:) is not used") }

    deinit {
        stopVideo()
    }

    // MARK: Chrome

    private func buildChrome() {
        backButton.addTarget(self, action: #selector(handleBack), for: .touchUpInside)
        backButton.accessibilityLabel = "Back to photos"
        chrome.addSubview(backButton)

        moreButton.accessibilityLabel = "More"
        moreButton.showsMenuAsPrimaryAction = true
        moreButton.isHidden = menuEntries.isEmpty
        chrome.addSubview(moreButton)

        datePill.clipsToBounds = true
        datePill.layer.cornerRadius = 26
        datePill.layer.borderWidth = 1
        datePill.layer.borderColor = UIColor(white: 1, alpha: 0.12).cgColor
        dayLabel.font = .systemFont(ofSize: 17, weight: .bold)
        dayLabel.textColor = .white
        dayLabel.textAlignment = .center
        timeLabel.font = .systemFont(ofSize: 14, weight: .medium)
        timeLabel.textColor = UIColor(white: 1, alpha: 0.78)
        timeLabel.textAlignment = .center
        datePill.contentView.addSubview(dayLabel)
        datePill.contentView.addSubview(timeLabel)
        datePill.isUserInteractionEnabled = false
        chrome.addSubview(datePill)

        bottomShade.isUserInteractionEnabled = false
        chrome.addSubview(bottomShade)

        actionStack.axis = .horizontal
        actionStack.distribution = .equalSpacing
        actionStack.alignment = .top
        for action in actions {
            let button = ViewerActionButton()
            button.addAction(UIAction { [weak self] _ in self?.fire(action) }, for: .touchUpInside)
            actionButtons[action] = button
            actionStack.addArrangedSubview(button)
        }
        chrome.addSubview(actionStack)

        noteButton.contentHorizontalAlignment = .left
        noteButton.titleLabel?.font = .systemFont(ofSize: 15, weight: .medium)
        noteButton.titleLabel?.lineBreakMode = .byTruncatingTail
        noteButton.setTitleColor(UIColor(white: 1, alpha: 0.82), for: .normal)
        noteButton.setImage(UIImage(systemName: "square.and.pencil", withConfiguration: UIImage.SymbolConfiguration(pointSize: 13, weight: .semibold)), for: .normal)
        noteButton.tintColor = UIColor(white: 1, alpha: 0.55)
        noteButton.imageEdgeInsets = UIEdgeInsets(top: 0, left: 0, bottom: 0, right: 8)
        noteButton.titleEdgeInsets = UIEdgeInsets(top: 0, left: 8, bottom: 0, right: 0)
        noteButton.addAction(UIAction { [weak self] _ in self?.fire("note") }, for: .touchUpInside)
        chrome.addSubview(noteButton)

        videoBar.isHidden = true
        videoBar.onPlayPause = { [weak self] in self?.togglePlay() }
        videoBar.onMute = { [weak self] in self?.toggleMute() }
        videoBar.onScrub = { [weak self] fraction, ended in self?.scrub(to: fraction, ended: ended) }
        chrome.addSubview(videoBar)
    }

    private func updateChrome() {
        guard let item = current else { return }
        dayLabel.text = item.day
        timeLabel.text = item.time
        datePill.isHidden = item.day.isEmpty
        for (action, button) in actionButtons {
            switch action {
            case "gallery":
                button.set(symbol: "square.grid.2x2", title: item.gallery ? "In Gallery" : "Gallery",
                           tint: item.gallery ? signalGreen : UIColor(white: 1, alpha: 0.75),
                           labelColor: item.gallery ? signalGreen : UIColor(white: 1, alpha: 0.5),
                           fill: item.gallery ? signalGreen.withAlphaComponent(0.2) : UIColor(white: 1, alpha: 0.1),
                           border: item.gallery ? signalGreen.withAlphaComponent(0.5) : UIColor(white: 1, alpha: 0.14))
            case "favorite":
                button.set(symbol: item.favorite ? "heart.fill" : "heart", title: "Favorite",
                           tint: item.favorite ? favoritePink : UIColor(white: 1, alpha: 0.75),
                           labelColor: item.favorite ? favoritePink : UIColor(white: 1, alpha: 0.5),
                           fill: item.favorite ? favoritePink.withAlphaComponent(0.28) : UIColor(white: 1, alpha: 0.1),
                           border: item.favorite ? favoritePink.withAlphaComponent(0.55) : UIColor(white: 1, alpha: 0.14))
            case "place":
                let on = item.placeLabel != nil
                button.set(symbol: "rectangle.inset.filled", title: item.placeLabel ?? "Use on Page",
                           tint: UIColor(white: 1, alpha: on ? 0.9 : 0.75),
                           labelColor: UIColor(white: 1, alpha: on ? 0.82 : 0.5),
                           fill: on ? UIColor(white: 0, alpha: 0.48) : UIColor(white: 1, alpha: 0.1),
                           border: on ? signalGreen.withAlphaComponent(0.5) : UIColor(white: 1, alpha: 0.14))
            case "share":
                button.set(symbol: "square.and.arrow.up", title: "Share", tint: UIColor(white: 1, alpha: 0.75),
                           labelColor: UIColor(white: 1, alpha: 0.5), fill: UIColor(white: 1, alpha: 0.1), border: UIColor(white: 1, alpha: 0.14))
            case "delete":
                button.set(symbol: "trash", title: "Delete", tint: deleteRed, labelColor: deleteRed.withAlphaComponent(0.85),
                           fill: deleteRed.withAlphaComponent(0.1), border: deleteRed.withAlphaComponent(0.22))
            default:
                break
            }
        }
        noteButton.setTitle(item.note, for: .normal)
        noteButton.isHidden = item.note == nil
        moreButton.menu = UIMenu(children: menuEntries.map { entry -> UIMenuElement in
            let title = entry.id == "note" ? (item.note == nil ? "Add a note" : "Edit note") : entry.label
            return UIAction(title: title, image: UIImage(systemName: entry.icon)) { [weak self] _ in self?.fire(entry.id) }
        })
        setNeedsLayout()
    }

    private func fire(_ action: String) {
        guard let item = current, !transitioning else { return }
        // Hearts and the gallery change right away; the page confirms a moment later.
        if action == "gallery" {
            items[index].gallery.toggle()
            UIImpactFeedbackGenerator(style: .light).impactOccurred()
            updateChrome()
        } else if action == "favorite" {
            items[index].favorite.toggle()
            UIImpactFeedbackGenerator(style: .light).impactOccurred()
            updateChrome()
        }
        onAction?(action, item.id)
    }

    private func setChrome(visible: Bool, animated: Bool = true) {
        chromeVisible = visible
        let apply = { self.chrome.alpha = visible ? 1 : 0 }
        if animated { UIView.animate(withDuration: 0.2, delay: 0, options: [.beginFromCurrentState, .allowUserInteraction], animations: apply) } else { apply() }
    }

    // MARK: Layout

    override func layoutSubviews() {
        super.layoutSubviews()
        backdrop.frame = bounds
        let pagerSize = CGSize(width: pageWidth, height: bounds.height)
        if pager.frame.size != pagerSize {
            pager.frame = CGRect(origin: .zero, size: pagerSize)
            pagerLayout.itemSize = bounds.size
            pagerLayout.invalidateLayout()
            pager.layoutIfNeeded()
            pager.contentOffset = CGPoint(x: CGFloat(index) * pageWidth, y: 0)
        }
        chrome.frame = bounds
        let width = bounds.width, height = bounds.height
        let safe = safeAreaInsets
        let top = max(safe.top, 16)
        backButton.frame = CGRect(x: 16, y: top, width: 52, height: 52)
        moreButton.frame = CGRect(x: width - 68, y: top, width: 52, height: 52)
        let pillWidth = min(width - 180, max(dayLabel.intrinsicContentSize.width, timeLabel.intrinsicContentSize.width) + 40)
        datePill.frame = CGRect(x: (width - pillWidth) / 2, y: top, width: pillWidth, height: 52)
        dayLabel.frame = CGRect(x: 8, y: 7, width: pillWidth - 16, height: 21)
        timeLabel.frame = CGRect(x: 8, y: 27, width: pillWidth - 16, height: 18)

        var y = height - max(safe.bottom, 16) - 6
        if !actions.isEmpty {
            let stackHeight: CGFloat = 86
            actionStack.frame = CGRect(x: 18, y: y - stackHeight, width: width - 36, height: stackHeight)
            y = actionStack.frame.minY - 6
        }
        if !videoBar.isHidden {
            videoBar.frame = CGRect(x: 16, y: y - 48, width: width - 32, height: 48)
            y = videoBar.frame.minY - 10
        }
        if !noteButton.isHidden {
            noteButton.frame = CGRect(x: 22, y: y - 32, width: width - 44, height: 32)
            y = noteButton.frame.minY - 4
        }
        let shadeTop = max(0, y - 60)
        bottomShade.frame = CGRect(x: 0, y: shadeTop, width: width, height: height - shadeTop)
    }

    // MARK: Pager

    func collectionView(_ collectionView: UICollectionView, numberOfItemsInSection section: Int) -> Int { items.count }

    func collectionView(_ collectionView: UICollectionView, cellForItemAt indexPath: IndexPath) -> UICollectionViewCell {
        let cell = collectionView.dequeueReusableCell(withReuseIdentifier: ViewerPageCell.reuseId, for: indexPath) as! ViewerPageCell
        let item = items[indexPath.item]
        cell.configure(item)
        if item.id == playerItemId, let player = player { cell.attach(player) }
        return cell
    }

    func scrollViewDidEndDecelerating(_ scrollView: UIScrollView) {
        guard scrollView === pager else { return }
        pageSettled()
    }

    func scrollViewDidEndScrollingAnimation(_ scrollView: UIScrollView) {
        guard scrollView === pager else { return }
        pageSettled()
    }

    private func pageSettled() {
        let settled = Int((pager.contentOffset.x / max(pageWidth, 1)).rounded())
        let clamped = min(max(settled, 0), items.count - 1)
        guard clamped != index else { return }
        index = clamped
        currentChanged()
    }

    private var currentCell: ViewerPageCell? {
        pager.cellForItem(at: IndexPath(item: index, section: 0)) as? ViewerPageCell
    }

    private func currentChanged() {
        guard let item = current else { return }
        updateChrome()
        startVideoIfNeeded()
        // Keep this photo's square in view behind, so closing flies it home.
        _ = sourceRect?(item.id)
        onChange?(item.id)
    }

    // MARK: Opening and closing

    /// Grows the photo out of its square in the grid.
    func present() {
        layoutIfNeeded()
        pager.reloadData()
        pager.layoutIfNeeded()
        pager.contentOffset = CGPoint(x: CGFloat(index) * pageWidth, y: 0)
        updateChrome()
        guard let item = current else { return }
        let image = sourceImage?(item.id) ?? item.thumbSource.flatMap { ImageLoader.shared.cached(ImageLoader.key($0, pixels: ImageLoader.thumbPixels)) }
        let from = sourceRect?(item.id)
        chrome.alpha = 0
        guard let image = image, let from = from, image.size.width > 0, image.size.height > 0 else {
            backdrop.alpha = 0
            pager.alpha = 0
            UIView.animate(withDuration: 0.22) {
                self.backdrop.alpha = 1
                self.pager.alpha = 1
                self.chrome.alpha = 1
            }
            currentChanged()
            return
        }
        transitioning = true
        backdrop.alpha = 0
        pager.isHidden = true
        let fly = makeFlyView(image)
        fly.frame = from
        insertSubview(fly, belowSubview: chrome)
        setSourceHidden?(item.id)
        let to = AVMakeRect(aspectRatio: image.size, insideRect: bounds)
        UIView.animate(withDuration: 0.42, delay: 0, usingSpringWithDamping: 0.88, initialSpringVelocity: 0, options: [.allowUserInteraction]) {
            fly.frame = to
            self.backdrop.alpha = 1
        } completion: { _ in
            self.pager.isHidden = false
            fly.removeFromSuperview()
            self.setSourceHidden?(nil)
            self.transitioning = false
            self.currentChanged()
        }
        UIView.animate(withDuration: 0.24, delay: 0.14, options: [.allowUserInteraction]) { self.chrome.alpha = 1 }
    }

    @objc private func handleBack() {
        close(fly: nil)
    }

    /// Flies the photo back into its square (or drops it away if its square isn't on screen).
    private func close(fly existing: UIImageView?) {
        guard !closed, let item = current else { return }
        if existing == nil && transitioning { return }
        transitioning = true
        stopVideo()
        let fly: UIImageView
        if let existing = existing {
            fly = existing
        } else if let cell = currentCell, let image = cell.image, let rect = cell.displayedRect(in: self) {
            fly = makeFlyView(image)
            fly.frame = rect
            insertSubview(fly, belowSubview: chrome)
            cell.contentView.isHidden = true
        } else {
            finishClose(id: item.id, animated: true)
            return
        }
        // Freeze where it is on screen, then fly.
        let visible = fly.frame
        fly.transform = .identity
        fly.frame = visible
        let target = sourceRect?(item.id)
        setSourceHidden?(item.id)
        UIView.animate(withDuration: 0.38, delay: 0, usingSpringWithDamping: 0.9, initialSpringVelocity: 0, options: [.allowUserInteraction]) {
            if let target = target {
                fly.frame = target
            } else {
                fly.center.y += self.bounds.height * 0.6
                fly.alpha = 0
            }
            self.backdrop.alpha = 0
            self.chrome.alpha = 0
        } completion: { _ in
            self.setSourceHidden?(nil)
            self.finishClose(id: item.id, animated: false)
        }
    }

    private func finishClose(id: String, animated: Bool) {
        guard !closed else { return }
        closed = true
        stopVideo()
        let done = {
            self.removeFromSuperview()
            self.onClose?(id)
        }
        if animated {
            UIView.animate(withDuration: 0.2, animations: { self.alpha = 0 }, completion: { _ in done() })
        } else {
            done()
        }
    }

    /// The page left Photos (or reloaded): go away without a fuss.
    func dismissImmediately() {
        setSourceHidden?(nil)
        finishClose(id: current?.id ?? "", animated: false)
    }

    private func makeFlyView(_ image: UIImage) -> UIImageView {
        let fly = UIImageView(image: image)
        fly.contentMode = .scaleAspectFill
        fly.clipsToBounds = true
        fly.isUserInteractionEnabled = false
        return fly
    }

    // MARK: Updates from the page

    func update(items newItems: [ViewerItem]) {
        guard !closed else { return }
        guard !newItems.isEmpty else { dismissImmediately(); return }
        let currentId = current?.id
        let sameIds = newItems.map(\.id) == items.map(\.id)
        items = newItems
        if sameIds {
            updateChrome()
            return
        }
        // A photo was deleted or moved: stay on the same photo, or the one that took its place.
        index = currentId.flatMap { id in newItems.firstIndex { $0.id == id } } ?? min(index, newItems.count - 1)
        pager.reloadData()
        pager.layoutIfNeeded()
        pager.contentOffset = CGPoint(x: CGFloat(index) * pageWidth, y: 0)
        currentChanged()
    }

    /// The page shows one of its own full-screen pages (Use on Page, a note, delete): step aside.
    func setSuspended(_ value: Bool) {
        guard value != suspended, !closed else { return }
        suspended = value
        isUserInteractionEnabled = !value
        if value, let player = player, player.rate > 0 {
            player.pause()
            videoBar.setPlaying(false)
        }
        UIView.animate(withDuration: 0.18, delay: 0, options: [.beginFromCurrentState]) {
            self.alpha = value ? 0 : 1
        }
    }

    // MARK: Gestures

    @objc private func handleSingleTap(_ tap: UITapGestureRecognizer) {
        guard !transitioning else { return }
        setChrome(visible: !chromeVisible)
    }

    @objc private func handleDoubleTap(_ tap: UITapGestureRecognizer) {
        guard !transitioning, let cell = currentCell else { return }
        cell.toggleZoom(at: tap.location(in: cell))
    }

    // A touch that starts on a button belongs to the button, never to swipe-down.
    func gestureRecognizer(_ gestureRecognizer: UIGestureRecognizer, shouldReceive touch: UITouch) -> Bool {
        guard gestureRecognizer === dismissPan else { return true }
        var view = touch.view
        while let current = view, current !== self {
            if current is UIControl { return false }
            view = current.superview
        }
        return true
    }

    override func gestureRecognizerShouldBegin(_ gestureRecognizer: UIGestureRecognizer) -> Bool {
        guard gestureRecognizer === dismissPan else { return true }
        guard !transitioning, !suspended, let cell = currentCell, !cell.isZoomed, cell.image != nil else { return false }
        let velocity = dismissPan.velocity(in: self)
        return velocity.y > 0 && velocity.y > abs(velocity.x)
    }

    @objc private func handleDismissPan(_ pan: UIPanGestureRecognizer) {
        switch pan.state {
        case .began:
            guard let cell = currentCell, let image = cell.image, let rect = cell.displayedRect(in: self), let item = current else { return }
            let fly = makeFlyView(image)
            fly.frame = rect
            insertSubview(fly, belowSubview: chrome)
            dragView = fly
            dragStart = rect
            cell.contentView.isHidden = true
            pager.isScrollEnabled = false
            wasPlaying = (player?.rate ?? 0) > 0
            player?.pause()
            setSourceHidden?(item.id)
            UIView.animate(withDuration: 0.15) { self.chrome.alpha = 0 }
        case .changed:
            guard let fly = dragView else { return }
            let t = pan.translation(in: self)
            let down = max(0, t.y)
            let scale = max(0.5, 1 - down / 800)
            fly.center = CGPoint(x: dragStart.midX + t.x, y: dragStart.midY + (t.y > 0 ? t.y : t.y * 0.3))
            fly.transform = CGAffineTransform(scaleX: scale, y: scale)
            backdrop.alpha = max(0, 1 - down / 300)
        case .ended, .cancelled, .failed:
            guard let fly = dragView else { return }
            dragView = nil
            let t = pan.translation(in: self)
            let v = pan.velocity(in: self)
            if pan.state == .ended && (t.y > 90 || v.y > 600) {
                close(fly: fly)
                return
            }
            // Not far enough: spring back.
            transitioning = true
            UIView.animate(withDuration: 0.34, delay: 0, usingSpringWithDamping: 0.85, initialSpringVelocity: 0, options: [.allowUserInteraction]) {
                fly.transform = .identity
                fly.center = CGPoint(x: self.dragStart.midX, y: self.dragStart.midY)
                self.backdrop.alpha = 1
                if self.chromeVisible { self.chrome.alpha = 1 }
            } completion: { _ in
                fly.removeFromSuperview()
                self.currentCell?.contentView.isHidden = false
                self.setSourceHidden?(nil)
                self.pager.isScrollEnabled = true
                self.transitioning = false
                if self.wasPlaying { self.player?.play() }
            }
        default:
            break
        }
    }

    // MARK: Video

    private func startVideoIfNeeded() {
        guard let item = current, let url = item.video else {
            stopVideo()
            return
        }
        guard playerItemId != item.id else { return }
        stopVideo()
        let player = AVPlayer(url: url)
        player.isMuted = true
        self.player = player
        playerItemId = item.id
        currentCell?.attach(player)
        videoBar.isHidden = false
        videoBar.setMuted(true)
        videoBar.setPlaying(true)
        videoBar.setTime(current: 0, duration: 0)
        timeObserver = player.addPeriodicTimeObserver(forInterval: CMTime(seconds: 0.1, preferredTimescale: 600), queue: .main) { [weak self] time in
            guard let self = self, !self.scrubbing else { return }
            let duration = player.currentItem?.duration.seconds ?? 0
            self.videoBar.setTime(current: time.seconds, duration: duration.isFinite ? duration : 0)
        }
        endObserver = NotificationCenter.default.addObserver(forName: .AVPlayerItemDidPlayToEndTime, object: player.currentItem, queue: .main) { [weak self] _ in
            self?.videoBar.setPlaying(false)
        }
        player.play()
        setNeedsLayout()
    }

    private func stopVideo() {
        if let observer = timeObserver { player?.removeTimeObserver(observer) }
        timeObserver = nil
        if let observer = endObserver { NotificationCenter.default.removeObserver(observer) }
        endObserver = nil
        player?.pause()
        for case let cell as ViewerPageCell in pager.visibleCells { cell.detachPlayer() }
        player = nil
        playerItemId = nil
        if !videoBar.isHidden {
            videoBar.isHidden = true
            setNeedsLayout()
        }
    }

    private func togglePlay() {
        guard let player = player else { return }
        if player.rate > 0 {
            player.pause()
            videoBar.setPlaying(false)
        } else {
            if let item = player.currentItem, item.currentTime() >= item.duration, item.duration.isNumeric {
                player.seek(to: .zero)
            }
            player.play()
            videoBar.setPlaying(true)
        }
    }

    private func toggleMute() {
        guard let player = player else { return }
        player.isMuted.toggle()
        if !player.isMuted {
            // Play out loud even with the ring switch on silent, like the Photos app.
            try? AVAudioSession.sharedInstance().setCategory(.playback, mode: .moviePlayback)
            try? AVAudioSession.sharedInstance().setActive(true)
        }
        videoBar.setMuted(player.isMuted)
    }

    private func scrub(to fraction: Float, ended: Bool) {
        guard let player = player, let item = player.currentItem else { return }
        let duration = item.duration.seconds
        guard duration.isFinite, duration > 0 else { return }
        scrubbing = !ended
        let time = CMTime(seconds: duration * Double(fraction), preferredTimescale: 600)
        player.seek(to: time, toleranceBefore: .zero, toleranceAfter: .zero)
        videoBar.setTime(current: time.seconds, duration: duration)
    }
}

// MARK: - Page

final class ViewerPageCell: UICollectionViewCell, UIScrollViewDelegate {
    static let reuseId = "FoundViewerPage"
    private let zoom = UIScrollView()
    private let imageView = UIImageView()
    private let playerView = PlayerView()
    private(set) var itemId: String?
    private var task: ImageLoader.LoadTask?
    private var loadedKey: String?
    private var laidOutSize: CGSize = .zero

    var image: UIImage? { imageView.image }
    var isZoomed: Bool { zoom.zoomScale > zoom.minimumZoomScale + 0.01 }

    override init(frame: CGRect) {
        super.init(frame: frame)
        zoom.frame = contentView.bounds
        zoom.autoresizingMask = [.flexibleWidth, .flexibleHeight]
        zoom.delegate = self
        zoom.minimumZoomScale = 1
        zoom.maximumZoomScale = 4
        zoom.showsVerticalScrollIndicator = false
        zoom.showsHorizontalScrollIndicator = false
        zoom.contentInsetAdjustmentBehavior = .never
        zoom.decelerationRate = .fast
        zoom.bouncesZoom = true
        imageView.contentMode = .scaleAspectFill
        imageView.clipsToBounds = true
        zoom.addSubview(imageView)
        contentView.addSubview(zoom)
        playerView.frame = contentView.bounds
        playerView.autoresizingMask = [.flexibleWidth, .flexibleHeight]
        playerView.isUserInteractionEnabled = false
        playerView.isHidden = true
        contentView.addSubview(playerView)
    }

    required init?(coder: NSCoder) { fatalError("init(coder:) is not used") }

    override func prepareForReuse() {
        super.prepareForReuse()
        task?.cancel()
        task = nil
        loadedKey = nil
        imageView.image = nil
        itemId = nil
        zoom.zoomScale = 1
        contentView.isHidden = false
        detachPlayer()
    }

    override func layoutSubviews() {
        super.layoutSubviews()
        if laidOutSize != contentView.bounds.size {
            laidOutSize = contentView.bounds.size
            zoom.zoomScale = 1
            layoutImage()
        }
    }

    func configure(_ item: ViewerItem) {
        if item.id != itemId {
            task?.cancel()
            loadedKey = nil
            imageView.image = nil
            zoom.zoomScale = 1
            contentView.isHidden = false
        }
        itemId = item.id
        zoom.isScrollEnabled = item.video == nil
        zoom.maximumZoomScale = item.video == nil ? 4 : 1
        // The small preview first (usually already loaded by the grid), then the full picture.
        if imageView.image == nil, let thumb = item.thumbSource,
           let preview = ImageLoader.shared.cached(ImageLoader.key(thumb, pixels: ImageLoader.thumbPixels)) {
            setImage(preview)
        }
        let wanted: (ImageLoader.Source, CGFloat)?
        if item.video == nil, let full = item.fullSource {
            wanted = (full, ImageLoader.fullPixels)
        } else if let thumb = item.thumbSource {
            wanted = (thumb, ImageLoader.thumbPixels)
        } else {
            wanted = nil
        }
        guard let wanted = wanted else { return }
        let (source, pixels) = wanted
        let key = ImageLoader.key(source, pixels: pixels)
        guard key != loadedKey else { return }
        if let cached = ImageLoader.shared.cached(key) {
            setImage(cached)
            loadedKey = key
            return
        }
        task?.cancel()
        let id = item.id
        task = ImageLoader.shared.load(source, maxPixels: pixels, key: key) { [weak self] image in
            guard let self = self, self.itemId == id, let image = image else { return }
            self.setImage(image)
            self.loadedKey = key
        }
    }

    private func setImage(_ image: UIImage) {
        let sameShape = imageView.image.map { abs($0.size.width / max($0.size.height, 1) - image.size.width / max(image.size.height, 1)) < 0.01 } ?? false
        imageView.image = image
        // A sharper copy of the same picture swaps in place, even while zoomed.
        if !sameShape || !isZoomed { layoutImage() }
    }

    private func layoutImage() {
        guard let image = imageView.image, image.size.width > 0, image.size.height > 0, contentView.bounds.width > 0 else { return }
        let fitted = AVMakeRect(aspectRatio: image.size, insideRect: CGRect(origin: .zero, size: contentView.bounds.size)).size
        zoom.zoomScale = 1
        imageView.frame = CGRect(origin: .zero, size: fitted)
        zoom.contentSize = fitted
        centerImage()
    }

    private func centerImage() {
        let insetX = max(0, (zoom.bounds.width - imageView.frame.width) / 2)
        let insetY = max(0, (zoom.bounds.height - imageView.frame.height) / 2)
        zoom.contentInset = UIEdgeInsets(top: insetY, left: insetX, bottom: insetY, right: insetX)
    }

    func viewForZooming(in scrollView: UIScrollView) -> UIView? { imageView }

    func scrollViewDidZoom(_ scrollView: UIScrollView) { centerImage() }

    /// Where the picture is on screen right now, in `view`.
    func displayedRect(in view: UIView) -> CGRect? {
        guard imageView.image != nil else { return nil }
        return imageView.convert(imageView.bounds, to: view)
    }

    func toggleZoom(at point: CGPoint) {
        guard zoom.maximumZoomScale > 1 else { return }
        if isZoomed {
            zoom.setZoomScale(1, animated: true)
            return
        }
        let p = contentView.convert(point, to: imageView)
        let scale: CGFloat = 2.5
        let size = CGSize(width: zoom.bounds.width / scale, height: zoom.bounds.height / scale)
        zoom.zoom(to: CGRect(x: p.x - size.width / 2, y: p.y - size.height / 2, width: size.width, height: size.height), animated: true)
    }

    func attach(_ player: AVPlayer) {
        playerView.player = player
        playerView.isHidden = false
    }

    func detachPlayer() {
        playerView.player = nil
        playerView.isHidden = true
    }
}

final class PlayerView: UIView {
    override class var layerClass: AnyClass { AVPlayerLayer.self }
    private var playerLayer: AVPlayerLayer { layer as! AVPlayerLayer }

    override init(frame: CGRect) {
        super.init(frame: frame)
        backgroundColor = .clear
        playerLayer.videoGravity = .resizeAspect
    }

    required init?(coder: NSCoder) { fatalError("init(coder:) is not used") }

    var player: AVPlayer? {
        get { playerLayer.player }
        set { playerLayer.player = newValue }
    }
}

// MARK: - Controls

/// Lets touches through everywhere except its buttons.
final class PassThroughView: UIView {
    override func hitTest(_ point: CGPoint, with event: UIEvent?) -> UIView? {
        let hit = super.hitTest(point, with: event)
        return hit === self ? nil : hit
    }
}

final class GradientView: UIView {
    override class var layerClass: AnyClass { CAGradientLayer.self }

    override init(frame: CGRect) {
        super.init(frame: frame)
        let gradient = layer as! CAGradientLayer
        gradient.colors = [UIColor(white: 0, alpha: 0).cgColor, UIColor(white: 0, alpha: 0.55).cgColor, UIColor(white: 0, alpha: 0.88).cgColor]
        gradient.locations = [0, 0.45, 1]
    }

    required init?(coder: NSCoder) { fatalError("init(coder:) is not used") }
}

/// A 52pt glass circle with a symbol (back, more), like the iPhone Photos app.
final class GlassButton: UIButton {
    private let blur = UIVisualEffectView(effect: UIBlurEffect(style: .systemUltraThinMaterialDark))

    init(symbol: String) {
        super.init(frame: .zero)
        blur.isUserInteractionEnabled = false
        insertSubview(blur, at: 0)
        clipsToBounds = true
        layer.borderWidth = 1
        layer.borderColor = UIColor(white: 1, alpha: 0.12).cgColor
        setImage(UIImage(systemName: symbol, withConfiguration: UIImage.SymbolConfiguration(pointSize: 21, weight: .bold)), for: .normal)
        tintColor = .white
    }

    required init?(coder: NSCoder) { fatalError("init(coder:) is not used") }

    // A slightly larger tap area than the 52pt circle, like Apple's own glass buttons.
    override func point(inside point: CGPoint, with event: UIEvent?) -> Bool {
        bounds.insetBy(dx: -10, dy: -10).contains(point)
    }

    override func layoutSubviews() {
        super.layoutSubviews()
        blur.frame = bounds
        layer.cornerRadius = bounds.height / 2
        if let imageView = imageView { bringSubviewToFront(imageView) }
    }
}

/// One of the round buttons along the bottom (Gallery, Favorite, Use on Page, Share, Delete).
final class ViewerActionButton: UIControl {
    private let circle = UIView()
    private let icon = UIImageView()
    private let label = UILabel()

    override init(frame: CGRect) {
        super.init(frame: frame)
        circle.isUserInteractionEnabled = false
        circle.layer.cornerRadius = 30
        circle.layer.borderWidth = 2
        icon.contentMode = .center
        label.font = .systemFont(ofSize: 11, weight: .semibold)
        label.textAlignment = .center
        label.lineBreakMode = .byTruncatingTail
        addSubview(circle)
        circle.addSubview(icon)
        addSubview(label)
    }

    required init?(coder: NSCoder) { fatalError("init(coder:) is not used") }

    override var intrinsicContentSize: CGSize { CGSize(width: 64, height: 86) }

    override func layoutSubviews() {
        super.layoutSubviews()
        circle.frame = CGRect(x: (bounds.width - 60) / 2, y: 0, width: 60, height: 60)
        icon.frame = circle.bounds
        label.frame = CGRect(x: -6, y: 68, width: bounds.width + 12, height: 16)
    }

    override var isHighlighted: Bool {
        didSet { circle.alpha = isHighlighted ? 0.6 : 1 }
    }

    func set(symbol: String, title: String, tint: UIColor, labelColor: UIColor, fill: UIColor, border: UIColor) {
        icon.image = UIImage(systemName: symbol, withConfiguration: UIImage.SymbolConfiguration(pointSize: 22, weight: .medium))
        icon.tintColor = tint
        label.text = title
        label.textColor = labelColor
        circle.backgroundColor = fill
        circle.layer.borderColor = border.cgColor
        accessibilityLabel = title
    }
}

/// Play/pause, timeline, time and sound for videos (glass bar above the buttons).
final class ViewerVideoBar: UIView {
    var onPlayPause: (() -> Void)?
    var onMute: (() -> Void)?
    var onScrub: ((Float, Bool) -> Void)?

    private let blur = UIVisualEffectView(effect: UIBlurEffect(style: .systemUltraThinMaterialDark))
    private let playButton = UIButton(type: .system)
    private let muteButton = UIButton(type: .system)
    private let slider = UISlider()
    private let timeLabel = UILabel()

    override init(frame: CGRect) {
        super.init(frame: frame)
        blur.clipsToBounds = true
        blur.layer.borderWidth = 1
        blur.layer.borderColor = UIColor(white: 1, alpha: 0.12).cgColor
        addSubview(blur)
        playButton.tintColor = .white
        muteButton.tintColor = .white
        playButton.addAction(UIAction { [weak self] _ in self?.onPlayPause?() }, for: .touchUpInside)
        muteButton.addAction(UIAction { [weak self] _ in self?.onMute?() }, for: .touchUpInside)
        slider.minimumTrackTintColor = signalGreen
        slider.maximumTrackTintColor = UIColor(white: 1, alpha: 0.25)
        slider.setThumbImage(Self.thumb(), for: .normal)
        slider.addAction(UIAction { [weak self] _ in
            guard let self = self else { return }
            self.onScrub?(self.slider.value, false)
        }, for: .valueChanged)
        slider.addAction(UIAction { [weak self] _ in
            guard let self = self else { return }
            self.onScrub?(self.slider.value, true)
        }, for: [.touchUpInside, .touchUpOutside, .touchCancel])
        timeLabel.font = .monospacedDigitSystemFont(ofSize: 13, weight: .semibold)
        timeLabel.textColor = UIColor(white: 1, alpha: 0.85)
        timeLabel.textAlignment = .right
        for view in [playButton, slider, timeLabel, muteButton] as [UIView] { blur.contentView.addSubview(view) }
    }

    required init?(coder: NSCoder) { fatalError("init(coder:) is not used") }

    private static func thumb() -> UIImage {
        UIGraphicsImageRenderer(size: CGSize(width: 14, height: 14)).image { context in
            UIColor.white.setFill()
            context.cgContext.fillEllipse(in: CGRect(x: 0, y: 0, width: 14, height: 14))
        }
    }

    override func layoutSubviews() {
        super.layoutSubviews()
        blur.frame = bounds
        blur.layer.cornerRadius = bounds.height / 2
        let h = bounds.height
        playButton.frame = CGRect(x: 6, y: 0, width: 44, height: h)
        muteButton.frame = CGRect(x: bounds.width - 50, y: 0, width: 44, height: h)
        timeLabel.frame = CGRect(x: muteButton.frame.minX - 92, y: 0, width: 88, height: h)
        slider.frame = CGRect(x: playButton.frame.maxX + 4, y: 0, width: max(40, timeLabel.frame.minX - playButton.frame.maxX - 12), height: h)
    }

    func setPlaying(_ playing: Bool) {
        playButton.setImage(UIImage(systemName: playing ? "pause.fill" : "play.fill", withConfiguration: UIImage.SymbolConfiguration(pointSize: 17, weight: .bold)), for: .normal)
    }

    func setMuted(_ muted: Bool) {
        muteButton.setImage(UIImage(systemName: muted ? "speaker.slash.fill" : "speaker.wave.2.fill", withConfiguration: UIImage.SymbolConfiguration(pointSize: 15, weight: .bold)), for: .normal)
    }

    func setTime(current: Double, duration: Double) {
        let safeCurrent = current.isFinite ? max(0, current) : 0
        timeLabel.text = duration > 0 ? "\(Self.format(safeCurrent)) / \(Self.format(duration))" : Self.format(safeCurrent)
        if duration > 0, !slider.isTracking { slider.value = Float(min(1, safeCurrent / duration)) }
    }

    private static func format(_ seconds: Double) -> String {
        let total = Int(seconds.rounded(.down))
        return String(format: "%d:%02d", total / 60, total % 60)
    }
}
