import Foundation
import AVFoundation
import Capacitor
import UIKit

/// Native FoundCo camera, exposed to the dashboard as the `FoundCamera` plugin.
///
/// open({ destinationLabel, videoCodec })  presents the full-screen camera (photo
///   and video). Every capture is written to a private temporary folder and
///   announced with a `photoCaptured` or `videoCaptured` event so the dashboard
///   can start saving it right away. `cameraOpened` fires once the camera is on
///   screen. Resolves on close with { count }. videoCodec "h264" turns off HEVC.
/// readFile({ path })  returns a captured file as base64 (fallback transport).
/// readFileChunk({ path, offset, length })  returns part of a capture as base64,
///   so large videos can cross the bridge in pieces.
/// deleteFile({ path })  removes a captured file once the dashboard has it.
@objc(FoundCameraPlugin)
public class FoundCameraPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "FoundCameraPlugin"
    public let jsName = "FoundCamera"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "open", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "readFile", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "readFileChunk", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "deleteFile", returnType: CAPPluginReturnPromise)
    ]

    private weak var presentedCamera: FoundCameraViewController?

    @objc func open(_ call: CAPPluginCall) {
        let label = call.getString("destinationLabel")
        let preferHEVC = call.getString("videoCodec") != "h264"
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
                let camera = FoundCameraViewController(destinationLabel: label, preferHEVC: preferHEVC)
                camera.onCapture = { [weak self] file in
                    self?.announce("photoCaptured", file)
                }
                camera.onVideoCapture = { [weak self] file in
                    self?.announce("videoCaptured", file)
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
                top.present(camera, animated: true) { [weak self] in
                    self?.notifyListeners("cameraOpened", data: [:])
                }
                if camera.presentingViewController == nil {
                    self.presentedCamera = nil
                    call.reject("The camera couldn't open right now. Try again.", "UNAVAILABLE")
                }
            }
        }
    }

    /// Sends a capture to the dashboard, with a web URL for it when the bridge can make one.
    private func announce(_ event: String, _ file: [String: Any]) {
        var data = file
        if let path = file["path"] as? String,
           let web = bridge?.portablePath(fromLocalURL: URL(fileURLWithPath: path)) {
            data["webPath"] = web.absoluteString
        }
        notifyListeners(event, data: data)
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
            call.resolve(["data": data.base64EncodedString(), "mimeType": Self.mimeType(for: url)])
        }
    }

    @objc func readFileChunk(_ call: CAPPluginCall) {
        guard let url = Self.capturedFileURL(call.getString("path")) else {
            call.reject("That file isn't a FoundCo capture.", "NOT_FOUND")
            return
        }
        let offset = max(0, call.getInt("offset") ?? 0)
        let length = max(1, min(call.getInt("length") ?? 2_097_152, 4_194_304))
        DispatchQueue.global(qos: .userInitiated).async {
            do {
                let attributes = try FileManager.default.attributesOfItem(atPath: url.path)
                let total = (attributes[.size] as? NSNumber)?.intValue ?? 0
                let handle = try FileHandle(forReadingFrom: url)
                defer { try? handle.close() }
                try handle.seek(toOffset: UInt64(offset))
                let data = try handle.read(upToCount: length) ?? Data()
                call.resolve([
                    "data": data.base64EncodedString(),
                    "offset": offset,
                    "size": total,
                    "mimeType": Self.mimeType(for: url)
                ])
            } catch {
                call.reject("That capture could not be read.", "NOT_FOUND")
            }
        }
    }

    private static func mimeType(for url: URL) -> String {
        switch url.pathExtension.lowercased() {
        case "mov": return "video/quicktime"
        case "mp4": return "video/mp4"
        default: return "image/jpeg"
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
