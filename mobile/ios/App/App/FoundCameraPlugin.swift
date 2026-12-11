import Foundation
import AVFoundation
import Capacitor
import UIKit

/// Native FoundCo camera, exposed to the dashboard as the `FoundCamera` plugin.
///
/// open({ destinationLabel })  presents the full-screen camera. Every photo is
///   written to a private temporary folder and announced with a `photoCaptured`
///   event so the dashboard can start saving it right away. Resolves on close
///   with { count, switchTo? } ("video" when the owner chose Video).
/// readFile({ path })  returns a captured file as base64 (fallback transport).
/// deleteFile({ path })  removes a captured file once the dashboard has it.
@objc(FoundCameraPlugin)
public class FoundCameraPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "FoundCameraPlugin"
    public let jsName = "FoundCamera"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "open", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "readFile", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "deleteFile", returnType: CAPPluginReturnPromise)
    ]

    private weak var presentedCamera: FoundCameraViewController?

    @objc func open(_ call: CAPPluginCall) {
        let label = call.getString("destinationLabel")
        DispatchQueue.main.async { [weak self] in
            guard let self = self, let host = self.bridge?.viewController else {
                call.reject("The camera isn't available right now.", "UNAVAILABLE")
                return
            }
            if self.presentedCamera != nil {
                call.reject("The camera is already open.", "BUSY")
                return
            }
            FoundCameraViewController.requestAccess { granted in
                guard granted else {
                    call.reject("Camera access is off. Turn it on in Settings > FoundCo > Camera.", "PERMISSION_DENIED")
                    return
                }
                let camera = FoundCameraViewController(destinationLabel: label)
                camera.onCapture = { [weak self] file in
                    guard let self = self else { return }
                    var data = file
                    if let path = file["path"] as? String,
                       let web = self.bridge?.portablePath(fromLocalURL: URL(fileURLWithPath: path)) {
                        data["webPath"] = web.absoluteString
                    }
                    self.notifyListeners("photoCaptured", data: data)
                }
                camera.onFinish = { [weak self] result in
                    self?.presentedCamera = nil
                    call.resolve(result)
                }
                camera.modalPresentationStyle = .fullScreen
                // Present from whatever is on top (a web file picker or sheet may be showing).
                var top = host
                while let next = top.presentedViewController, !next.isBeingDismissed { top = next }
                self.presentedCamera = camera
                top.present(camera, animated: true)
                if camera.presentingViewController == nil {
                    self.presentedCamera = nil
                    call.reject("The camera couldn't open right now. Try again.", "UNAVAILABLE")
                }
            }
        }
    }

    @objc func readFile(_ call: CAPPluginCall) {
        guard let url = Self.capturedFileURL(call.getString("path")) else {
            call.reject("That file isn't a FoundCo capture.", "NOT_FOUND")
            return
        }
        DispatchQueue.global(qos: .userInitiated).async {
            guard let data = try? Data(contentsOf: url) else {
                call.reject("That capture could not be read.", "NOT_FOUND")
                return
            }
            call.resolve(["data": data.base64EncodedString(), "mimeType": "image/jpeg"])
        }
    }

    @objc func deleteFile(_ call: CAPPluginCall) {
        if let url = Self.capturedFileURL(call.getString("path")) {
            try? FileManager.default.removeItem(at: url)
        }
        call.resolve()
    }

    /// Only files inside the camera's own folder can be read or deleted.
    private static func capturedFileURL(_ path: String?) -> URL? {
        guard let path = path else { return nil }
        let url = URL(fileURLWithPath: path).standardizedFileURL
        let folder = FoundCameraViewController.captureDirectory.standardizedFileURL.path
        guard url.path.hasPrefix(folder + "/"), FileManager.default.fileExists(atPath: url.path) else { return nil }
        return url
    }
}
