import SwiftUI
import UIKit
import WebKit
import Capacitor

public struct CapacitorView: UIViewControllerRepresentable {
    public func makeUIViewController(context: Context) -> CAPBridgeViewController {
        FoundBridgeViewController()
    }

    public func updateUIViewController(_ vc: CAPBridgeViewController, context: Context) {}
}

/// Registers FoundCo's own native plugins (they live in the app, not in npm packages)
/// and shows the animated opening screen until the first page has loaded.
final class FoundBridgeViewController: CAPBridgeViewController {
    private var openingScreen: FoundOpeningView?
    private var loadingObservation: NSKeyValueObservation?
    private var sawLoading = false
    private var gridLoadingObservation: NSKeyValueObservation?

    private let photoGrid = FoundPhotoGridPlugin()

    override func webView(with frame: CGRect, configuration: WKWebViewConfiguration) -> WKWebView {
        FoundWebView(frame: frame, configuration: configuration)
    }

    override func capacitorDidLoad() {
        bridge?.registerPluginInstance(FoundCameraPlugin())
        bridge?.registerPluginInstance(photoGrid)
        bridge?.registerPluginInstance(FoundPushPlugin())
        bridge?.registerPluginInstance(FoundPurchasePlugin())
    }


    override func viewDidLoad() {
        super.viewDidLoad()

        // Opening screen (approved Dec 12): Found Black, drifting Signal Green light,
        // white FOUND wordmark. It continues the still launch screen and fades away
        // as soon as the first page has finished loading. It never adds waiting time.
        let opening = FoundOpeningView(frame: view.bounds)
        opening.autoresizingMask = [.flexibleWidth, .flexibleHeight]
        view.addSubview(opening)
        openingScreen = opening

        // No bright scroll bar on Found's dark screens (approved Dec 13).
        // Scrolling itself is unchanged.
        webView?.scrollView.showsVerticalScrollIndicator = false
        webView?.scrollView.showsHorizontalScrollIndicator = false

        if let webView = webView {
            // A page load never leaves the photo grid showing behind another page.
            gridLoadingObservation = webView.observe(\.isLoading, options: [.new]) { [weak self] webView, _ in
                guard webView.isLoading else { return }
                DispatchQueue.main.async { self?.photoGrid.hideGrid() }
            }
            loadingObservation = webView.observe(\.isLoading, options: [.initial, .new]) { [weak self] webView, _ in
                let loading = webView.isLoading
                DispatchQueue.main.async { self?.loadingChanged(loading) }
            }
        }

        // Safety net: never hold the screen longer than 8 seconds (no signal, slow
        // network). The offline "Try again" page then shows as before.
        DispatchQueue.main.asyncAfter(deadline: .now() + 8) { [weak self] in
            self?.hideOpeningScreen()
        }
    }

    private func loadingChanged(_ loading: Bool) {
        if loading {
            sawLoading = true
        } else if sawLoading {
            hideOpeningScreen()
        }
    }

    private func hideOpeningScreen() {
        loadingObservation?.invalidate()
        loadingObservation = nil
        guard let opening = openingScreen else { return }
        openingScreen = nil
        opening.isUserInteractionEnabled = false
        UIView.animate(withDuration: 0.45, delay: 0, options: [.curveEaseOut], animations: {
            opening.alpha = 0
        }, completion: { _ in
            opening.removeFromSuperview()
        })
    }
}

/// The animated opening screen. The wordmark matches LaunchScreen.storyboard exactly
/// (42% of the width, at most 184pt, centred) so the hand-off from the still launch
/// screen is seamless; the green light then fades in and drifts.
final class FoundOpeningView: UIView {
    private let wordmark = UIImageView(image: UIImage(named: "LaunchWordmark"))
    private var glows: [CAGradientLayer] = []
    private var started = false

    override init(frame: CGRect) {
        super.init(frame: frame)
        backgroundColor = UIColor(red: 0.031, green: 0.039, blue: 0.035, alpha: 1)

        // (diameter in screen-heights, centre x, centre y, green, alpha)
        let specs: [(CGFloat, CGFloat, CGFloat, UIColor, CGFloat)] = [
            (1.05, 0.05, 0.12, UIColor(red: 0.196, green: 0.816, blue: 0.455, alpha: 1), 0.55),
            (0.95, 1.0, 0.95, UIColor(red: 0.118, green: 0.667, blue: 0.431, alpha: 1), 0.45),
            (0.65, 0.75, 0.62, UIColor(red: 0.47, green: 0.94, blue: 0.67, alpha: 1), 0.22),
        ]
        for spec in specs {
            let glow = CAGradientLayer()
            glow.type = .radial
            glow.colors = [spec.3.withAlphaComponent(spec.4).cgColor, spec.3.withAlphaComponent(0).cgColor]
            glow.locations = [0, 1]
            glow.startPoint = CGPoint(x: 0.5, y: 0.5)
            glow.endPoint = CGPoint(x: 1, y: 1)
            glow.opacity = 0
            glow.setValue(spec.0, forKey: "foundSize")
            glow.setValue(spec.1, forKey: "foundX")
            glow.setValue(spec.2, forKey: "foundY")
            layer.addSublayer(glow)
            glows.append(glow)
        }

        wordmark.contentMode = .scaleAspectFit
        addSubview(wordmark)
    }

    required init?(coder: NSCoder) { fatalError("init(coder:) has not been implemented") }

    override func layoutSubviews() {
        super.layoutSubviews()
        let width = min(bounds.width * 0.42, 184)
        let height = width * 617 / 2989
        wordmark.frame = CGRect(x: (bounds.width - width) / 2, y: (bounds.height - height) / 2, width: width, height: height)

        CATransaction.begin()
        CATransaction.setDisableActions(true)
        for glow in glows {
            let size = (glow.value(forKey: "foundSize") as? CGFloat ?? 1) * bounds.height
            let x = (glow.value(forKey: "foundX") as? CGFloat ?? 0.5) * bounds.width
            let y = (glow.value(forKey: "foundY") as? CGFloat ?? 0.5) * bounds.height
            glow.bounds = CGRect(x: 0, y: 0, width: size, height: size)
            glow.position = CGPoint(x: x, y: y)
        }
        CATransaction.commit()

        if !started && bounds.width > 0 {
            started = true
            startAnimating()
        }
    }

    private func startAnimating() {
        let reduceMotion = UIAccessibility.isReduceMotionEnabled
        let drifts: [(CGFloat, CGFloat, CGFloat, CFTimeInterval)] = [
            (0.18, 0.14, 1.12, 9), (-0.16, -0.20, 0.95, 11), (-0.22, -0.12, 1.0, 13),
        ]
        for (index, glow) in glows.enumerated() {
            let fade = CABasicAnimation(keyPath: "opacity")
            fade.fromValue = 0
            fade.toValue = 1
            fade.duration = 1.2 + Double(index) * 0.4
            fade.timingFunction = CAMediaTimingFunction(name: .easeOut)
            glow.opacity = 1
            glow.add(fade, forKey: "fadeIn")

            guard !reduceMotion else { continue }
            let drift = drifts[index]
            let move = CABasicAnimation(keyPath: "position")
            move.fromValue = NSValue(cgPoint: glow.position)
            move.toValue = NSValue(cgPoint: CGPoint(x: glow.position.x + drift.0 * bounds.height,
                                                    y: glow.position.y + drift.1 * bounds.height))
            let scale = CABasicAnimation(keyPath: "transform.scale")
            scale.fromValue = 1
            scale.toValue = drift.2
            let group = CAAnimationGroup()
            group.animations = [move, scale]
            group.duration = drift.3
            group.autoreverses = true
            group.repeatCount = .infinity
            group.timingFunction = CAMediaTimingFunction(name: .easeInEaseOut)
            glow.add(group, forKey: "drift")
        }

        guard !reduceMotion else { return }
        let breathe = CABasicAnimation(keyPath: "opacity")
        breathe.fromValue = 1
        breathe.toValue = 0.92
        breathe.duration = 2
        breathe.autoreverses = true
        breathe.repeatCount = .infinity
        breathe.timingFunction = CAMediaTimingFunction(name: .easeInEaseOut)
        wordmark.layer.add(breathe, forKey: "breathe")
    }
}

/// The web view that hosts the page. An open native photo gets every touch on it first:
/// the web view adds its own views along the top edge, which could otherwise sit above the
/// photo's back arrow and swallow the tap.
final class FoundWebView: WKWebView {
    override func hitTest(_ point: CGPoint, with event: UIEvent?) -> UIView? {
        for case let viewer as FoundPhotoViewerView in subviews.reversed()
        where !viewer.isHidden && viewer.alpha > 0.01 && viewer.isUserInteractionEnabled {
            let local = convert(point, to: viewer)
            if viewer.point(inside: local, with: event), let hit = viewer.hitTest(local, with: event) {
                return hit
            }
        }
        return super.hitTest(point, with: event)
    }
}
