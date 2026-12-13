import Foundation
import AVFoundation
import Capacitor
import UIKit

/// Native FoundCo camera, exposed to the dashboard as the `FoundCamera` plugin.
///
/// open({ destinationLabel, videoCodec, companyId, accountId, albumId })  presents the
///   full-screen camera (photo and video). Every capture is written to the app's own
///   folder (kept until the dashboard confirms the cloud has it) and
///   announced with a `photoCaptured` or `videoCaptured` event so the dashboard
///   can start saving it right away. `cameraOpened` fires once the camera is on
///   screen. Resolves on close with { count }. videoCodec "h264" turns off HEVC.
/// readFile({ path })  returns a captured file as base64 (fallback transport).
/// readFileChunk({ path, offset, length })  returns part of a capture as base64,
///   so large videos can cross the bridge in pieces.
/// deleteFile({ path })  removes a captured file once the cloud has it.
/// listCaptures()  lists captures still in the app's folder, with their business.
/// uploadFile({ path, url, contentType })  sends a capture with iPhone's background upload.
@objc(FoundCameraPlugin)
public class FoundCameraPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "FoundCameraPlugin"
    public let jsName = "FoundCamera"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "open", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "readFile", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "readFileChunk", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "deleteFile", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "listCaptures", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "uploadFile", returnType: CAPPluginReturnPromise)
    ]

    private weak var presentedCamera: FoundCameraViewController?
    /// Which business (and job) the open camera saves to. Written beside each capture so a
    /// capture taken with no signal still goes to the right place after the app restarts.
    private var captureScope: [String: Any] = [:]

    @objc func open(_ call: CAPPluginCall) {
        let label = call.getString("destinationLabel")
        let preferHEVC = call.getString("videoCodec") != "h264"
        var scope: [String: Any] = [:]
        if let company = call.getString("companyId") { scope["companyId"] = company }
        if let account = call.getString("accountId") { scope["accountId"] = account }
        if let album = call.getString("albumId") { scope["albumId"] = album }
        captureScope = scope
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
        data["durable"] = true
        data["createdAt"] = Int(Date().timeIntervalSince1970 * 1000)
        for (key, value) in captureScope { data[key] = value }
        if let path = file["path"] as? String {
            var sidecar = captureScope
            sidecar["createdAt"] = data["createdAt"]
            sidecar["fileName"] = file["fileName"]
            sidecar["mimeType"] = file["mimeType"]
            if let json = try? JSONSerialization.data(withJSONObject: sidecar) {
                try? json.write(to: URL(fileURLWithPath: path + ".json"), options: .atomic)
            }
        }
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
            try? FileManager.default.removeItem(at: URL(fileURLWithPath: url.path + ".json"))
        }
        call.resolve()
    }

    /// Captures still waiting in the app's folder, with the business each belongs to.
    @objc func listCaptures(_ call: CAPPluginCall) {
        DispatchQueue.global(qos: .utility).async { [weak self] in
            let folder = FoundCameraViewController.captureDirectory
            let names = (try? FileManager.default.contentsOfDirectory(atPath: folder.path)) ?? []
            var files: [[String: Any]] = []
            for name in names where !name.hasSuffix(".json") && !name.hasPrefix(".") {
                let url = folder.appendingPathComponent(name)
                let attributes = try? FileManager.default.attributesOfItem(atPath: url.path)
                let size = (attributes?[.size] as? NSNumber)?.intValue ?? 0
                guard size > 0 else { continue }
                // Only finished captures have a note beside them (a video still recording does not).
                guard let json = try? Data(contentsOf: URL(fileURLWithPath: url.path + ".json")),
                      let sidecar = try? JSONSerialization.jsonObject(with: json) as? [String: Any] else { continue }
                var info: [String: Any] = ["path": url.path, "fileName": name, "mimeType": Self.mimeType(for: url), "size": size, "durable": true]
                if let created = attributes?[.creationDate] as? Date { info["createdAt"] = Int(created.timeIntervalSince1970 * 1000) }
                for (key, value) in sidecar { info[key] = value }
                if let web = self?.bridge?.portablePath(fromLocalURL: url) { info["webPath"] = web.absoluteString }
                files.append(info)
            }
            call.resolve(["files": files])
        }
    }

    /// Sends a capture to a signed storage address with iPhone's background upload, so it
    /// keeps going when the app is in the background or closed. Resolves with the HTTP status
    /// (0 when there was no connection); if the app closes first, the dashboard checks storage next time.
    @objc func uploadFile(_ call: CAPPluginCall) {
        guard let file = Self.capturedFileURL(call.getString("path")) else {
            call.reject("That file isn't a FoundCo capture.", "NOT_FOUND")
            return
        }
        guard let address = call.getString("url"), let url = URL(string: address),
              url.scheme == "https", let host = url.host, host.hasSuffix(".supabase.co") else {
            call.reject("That upload address isn't allowed.", "INVALID")
            return
        }
        let contentType = call.getString("contentType") ?? Self.mimeType(for: file)
        FoundBackgroundUploader.shared.upload(file: file, to: url, contentType: contentType, key: file.lastPathComponent) { status in
            call.resolve(["status": status])
        }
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


/// iPhone's background upload for captures. Uploads continue while FoundCo is in the
/// background or closed; iPhone relaunches the app in the background to report when done.
final class FoundBackgroundUploader: NSObject, URLSessionDataDelegate {
    static let shared = FoundBackgroundUploader()
    static let identifier = "app.foundco.capture-uploads"

    /// Set by the app delegate when iPhone wakes FoundCo to finish background uploads.
    var backgroundCompletion: (() -> Void)?
    private let lock = NSLock()
    private var waiting: [String: [(Int) -> Void]] = [:]

    lazy var session: URLSession = {
        let config = URLSessionConfiguration.background(withIdentifier: Self.identifier)
        config.sessionSendsLaunchEvents = true
        config.isDiscretionary = false
        config.allowsCellularAccess = true
        config.allowsExpensiveNetworkAccess = true
        config.allowsConstrainedNetworkAccess = true
        config.timeoutIntervalForResource = 7 * 24 * 60 * 60
        return URLSession(configuration: config, delegate: self, delegateQueue: nil)
    }()

    func upload(file: URL, to url: URL, contentType: String, key: String, completion: @escaping (Int) -> Void) {
        lock.lock()
        let alreadyWaiting = waiting[key] != nil
        waiting[key, default: []].append(completion)
        lock.unlock()
        if alreadyWaiting { return }
        session.getAllTasks { [weak self] tasks in
            guard let self = self else { return }
            // Still sending from an earlier try (maybe before the app was closed): wait for that one.
            if let earlier = tasks.first(where: { $0.taskDescription == key && ($0.state == .running || $0.state == .suspended) }) {
                if earlier.state == .suspended { earlier.resume() }
                return
            }
            var request = URLRequest(url: url)
            request.httpMethod = "PUT"
            request.setValue(contentType, forHTTPHeaderField: "Content-Type")
            request.setValue("false", forHTTPHeaderField: "x-upsert")
            request.setValue("3600", forHTTPHeaderField: "cache-control")
            let task = self.session.uploadTask(with: request, fromFile: file)
            task.taskDescription = key
            task.resume()
        }
    }

    func urlSession(_ session: URLSession, task: URLSessionTask, didCompleteWithError error: Error?) {
        let status = error == nil ? ((task.response as? HTTPURLResponse)?.statusCode ?? 0) : 0
        let key = task.taskDescription ?? ""
        lock.lock()
        let callbacks = waiting.removeValue(forKey: key) ?? []
        lock.unlock()
        callbacks.forEach { $0(status) }
    }

    func urlSessionDidFinishEvents(forBackgroundURLSession session: URLSession) {
        DispatchQueue.main.async { [weak self] in
            self?.backgroundCompletion?()
            self?.backgroundCompletion = nil
        }
    }
}
