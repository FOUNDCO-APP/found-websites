import Foundation
import UIKit
import UserNotifications
import Capacitor

/// New-lead push notifications (approved Dec 14).
/// The dashboard asks for permission, receives this iPhone's push token and sends
/// it to Found's server. Tapping an alert opens the matching dashboard page.
///
/// status()          { permission: "granted" | "denied" | "prompt" }
/// register()        asks once if needed, then { token } (hex) or rejects
/// takeOpenedPath()  { path } of an alert the owner tapped to open the app, once
/// event "opened"    { path } when an alert is tapped while the app is running
@objc(FoundPushPlugin)
public class FoundPushPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "FoundPushPlugin"
    public let jsName = "FoundPush"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "status", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "register", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "takeOpenedPath", returnType: CAPPluginReturnPromise)
    ]

    private var openedObserver: NSObjectProtocol?

    public override func load() {
        openedObserver = NotificationCenter.default.addObserver(
            forName: FoundPushCenter.openedNotification, object: nil, queue: .main
        ) { [weak self] note in
            guard let path = note.userInfo?["path"] as? String else { return }
            self?.notifyListeners("opened", data: ["path": path])
        }
    }

    deinit {
        if let openedObserver { NotificationCenter.default.removeObserver(openedObserver) }
    }

    @objc func status(_ call: CAPPluginCall) {
        UNUserNotificationCenter.current().getNotificationSettings { settings in
            call.resolve(["permission": Self.permissionName(settings.authorizationStatus)])
        }
    }

    @objc func register(_ call: CAPPluginCall) {
        let center = UNUserNotificationCenter.current()
        center.getNotificationSettings { settings in
            switch settings.authorizationStatus {
            case .denied:
                call.reject("Notifications are turned off for FoundCo in iPhone Settings.", "DENIED")
            case .notDetermined:
                center.requestAuthorization(options: [.alert, .sound, .badge]) { granted, _ in
                    if granted {
                        FoundPushCenter.shared.requestToken(call)
                    } else {
                        call.reject("Notifications were not allowed.", "DENIED")
                    }
                }
            default:
                FoundPushCenter.shared.requestToken(call)
            }
        }
    }

    @objc func takeOpenedPath(_ call: CAPPluginCall) {
        if let path = FoundPushCenter.shared.takePendingPath() {
            call.resolve(["path": path])
        } else {
            call.resolve([:])
        }
    }

    private static func permissionName(_ status: UNAuthorizationStatus) -> String {
        switch status {
        case .authorized, .provisional, .ephemeral: return "granted"
        case .denied: return "denied"
        default: return "prompt"
        }
    }
}

/// Receives the push token from the app delegate and alert taps from iOS.
final class FoundPushCenter: NSObject, UNUserNotificationCenterDelegate {
    static let shared = FoundPushCenter()
    static let openedNotification = Notification.Name("FoundPushOpened")

    private let lock = NSLock()
    private var waitingCalls: [CAPPluginCall] = []
    private var pendingPath: String?

    /// Called at launch so a tap that opened the app is not missed.
    func install() {
        UNUserNotificationCenter.current().delegate = self
    }

    func requestToken(_ call: CAPPluginCall) {
        lock.lock()
        waitingCalls.append(call)
        lock.unlock()
        DispatchQueue.main.async {
            UIApplication.shared.registerForRemoteNotifications()
        }
        // Never leave the page waiting forever (no signal, simulator).
        DispatchQueue.main.asyncAfter(deadline: .now() + 20) { [weak self] in
            self?.finish { $0.reject("No answer from Apple. Try again with signal.", "TIMEOUT") }
        }
    }

    func didRegister(deviceToken: Data) {
        let token = deviceToken.map { String(format: "%02x", $0) }.joined()
        finish { $0.resolve(["token": token]) }
    }

    func didFailToRegister(_ error: Error) {
        finish { $0.reject(error.localizedDescription, "REGISTER_FAILED") }
    }

    func takePendingPath() -> String? {
        lock.lock()
        defer { lock.unlock() }
        let path = pendingPath
        pendingPath = nil
        return path
    }

    private func finish(_ action: (CAPPluginCall) -> Void) {
        lock.lock()
        let calls = waitingCalls
        waitingCalls.removeAll()
        lock.unlock()
        calls.forEach(action)
    }

    // Show the alert even while FoundCo is open on screen.
    func userNotificationCenter(
        _ center: UNUserNotificationCenter,
        willPresent notification: UNNotification,
        withCompletionHandler completionHandler: @escaping (UNNotificationPresentationOptions) -> Void
    ) {
        completionHandler([.banner, .list, .sound])
    }

    // The owner tapped an alert: open the matching dashboard page.
    func userNotificationCenter(
        _ center: UNUserNotificationCenter,
        didReceive response: UNNotificationResponse,
        withCompletionHandler completionHandler: @escaping () -> Void
    ) {
        let info = response.notification.request.content.userInfo
        if let path = info["foundPath"] as? String, path.hasPrefix("/") {
            lock.lock()
            pendingPath = path
            lock.unlock()
            NotificationCenter.default.post(name: Self.openedNotification, object: nil, userInfo: ["path": path])
        }
        completionHandler()
    }
}
