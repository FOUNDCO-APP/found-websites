import UIKit
import AVFoundation
import AVKit
import CoreMedia
import CoreMotion
import ImageIO

/// Full-screen camera laid out like the iPhone Camera app: flash and the job
/// name at the top, the viewfinder, zoom stops, PHOTO / VIDEO, then thumbnail,
/// shutter and flip. Photos are full-quality JPEGs (up to ~12 MP, the iPhone
/// Camera default). Videos are 1080p30 (4K30 when chosen and supported) .mov
/// files with sound when the microphone is allowed.
final class FoundCameraViewController: UIViewController {
    var onCapture: (([String: Any]) -> Void)?
    var onVideoCapture: (([String: Any]) -> Void)?
    var onFinish: (([String: Any]) -> Void)?

    /// Videos stop just under the upload limit (Found storage takes 50 MB per file).
    static let maxVideoBytes: Int64 = 48 * 1024 * 1024

    /// Captures live in the app's own folder (not temporary storage iPhone may clear) until
    /// the dashboard confirms the cloud has them. Not backed up to iCloud: the cloud copy is the backup.
    static var captureDirectory: URL {
        let base = FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask).first
            ?? FileManager.default.temporaryDirectory
        var folder = base.appendingPathComponent("FoundCaptures", isDirectory: true)
        if !FileManager.default.fileExists(atPath: folder.path) {
            try? FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true)
            var values = URLResourceValues()
            values.isExcludedFromBackup = true
            try? folder.setResourceValues(values)
        }
        return folder
    }

    static func requestAccess(_ completion: @escaping (Bool) -> Void) {
        switch AVCaptureDevice.authorizationStatus(for: .video) {
        case .authorized:
            completion(true)
        case .notDetermined:
            AVCaptureDevice.requestAccess(for: .video) { granted in
                DispatchQueue.main.async { completion(granted) }
            }
        default:
            completion(false)
        }
    }

    static func requestMicrophone(_ completion: @escaping (Bool) -> Void) {
        switch AVCaptureDevice.authorizationStatus(for: .audio) {
        case .authorized:
            completion(true)
        case .notDetermined:
            AVCaptureDevice.requestAccess(for: .audio) { granted in
                DispatchQueue.main.async { completion(granted) }
            }
        default:
            completion(false)
        }
    }

    // MARK: State

    private let destinationLabel: String?
    private let session = AVCaptureSession()
    private let sessionQueue = DispatchQueue(label: "app.foundco.camera.session")
    private let photoOutput = AVCapturePhotoOutput()
    private let movieOutput = AVCaptureMovieFileOutput()
    private var videoInput: AVCaptureDeviceInput?   // sessionQueue only
    private var audioInput: AVCaptureDeviceInput?   // sessionQueue only
    private var movieRecorder: MovieRecorder?        // sessionQueue only
    private let preferHEVC: Bool
    private var activeDevice: AVCaptureDevice?        // main-thread copy for gestures
    private let fileQueue = DispatchQueue(label: "app.foundco.camera.files", qos: .userInitiated)
    private var position: AVCaptureDevice.Position = .back
    private var flashMode: AVCaptureDevice.FlashMode = .auto
    /// Device zoom factor that the owner sees as "1x" (the main wide lens).
    private var wideZoomFactor: CGFloat = 1
    private var zoomStops: [CGFloat] = [1]
    private var pinchStartFactor: CGFloat = 1
    private var captureCount = 0
    private var processors: [Int64: PhotoProcessor] = [:]
    private var finished = false
    private let motion = CMMotionManager()
    private var deviceOrientation: UIDeviceOrientation = .portrait
    private var iconAngle: CGFloat = 0
    /// Where the recording timer sits: top center when upright, or centered on
    /// the edge that is "up" when the phone is sideways (like Apple Camera).
    private var timerTopConstraints: [NSLayoutConstraint] = []
    private var timerRightConstraints: [NSLayoutConstraint] = []
    private var timerLeftConstraints: [NSLayoutConstraint] = []
    /// Photo shape, long side : short side. Opens at 16:9 every time (Shawn's default).
    private var aspect: CameraAspect = .wide
    /// The viewfinder takes the saved shape, centered above the dock, like the iPhone Camera.
    private var previewShapeConstraints: [NSLayoutConstraint] = []
    private let haptic = UIImpactFeedbackGenerator(style: .light)
    // Video state (main thread).
    private var mode: CaptureMode = .photo
    private var want4K = false
    private var supports4K = false
    private var torchOn = false
    private var isRecording = false
    private var recordingBusy = false
    private var recordingStart: Date?
    private var recordingTimer: Timer?
    private var pendingVideos = 0
    private var micMessageShown = false
    private let selectionHaptic = UISelectionFeedbackGenerator()

    // MARK: Views

    private let previewView = PreviewView()
    private let topBar = PassthroughView()
    private let bottomBar = UIView()
    private let flashButton = UIButton(type: .system)
    private let aspectButton = UIButton(type: .system)
    private let doneButton = UIButton(type: .system)
    private let destinationPill = PaddedLabel()
    private let zoomStack = UIStackView()
    private var zoomButtons: [UIButton] = []
    private let photoModeButton = UIButton(type: .system)
    private let videoModeButton = UIButton(type: .system)
    private let modePill = UIStackView()
    private let shutterButton = ShutterButton()
    private let thumbnailButton = UIButton(type: .custom)
    private let flipButton = UIButton(type: .system)
    private let focusSquare = UIView()
    private let lockBadge = PaddedLabel()
    private let blackout = UIView()
    private let messageLabel = UILabel()
    private let timerLabel = PaddedLabel()

    private static let accent = UIColor(red: 0x32 / 255, green: 0xD0 / 255, blue: 0x74 / 255, alpha: 1)
    // Apple Camera's yellow (#FFD60A), brighter and less orange than #FFCC00.
    private static let cameraYellow = UIColor(red: 1, green: 0.839, blue: 0.039, alpha: 1)
    private static let selectedSegment = UIColor(white: 1, alpha: 0.16)

    init(destinationLabel: String?, preferHEVC: Bool = true) {
        let trimmed = destinationLabel?.trimmingCharacters(in: .whitespacesAndNewlines)
        self.destinationLabel = (trimmed?.isEmpty ?? true) ? nil : trimmed
        self.preferHEVC = preferHEVC
        super.init(nibName: nil, bundle: nil)
    }

    required init?(coder: NSCoder) { fatalError("init(coder:) is not supported") }

    override var prefersStatusBarHidden: Bool { true }
    override var supportedInterfaceOrientations: UIInterfaceOrientationMask { .portrait }

    // MARK: Lifecycle

    override func viewDidLoad() {
        super.viewDidLoad()
        view.backgroundColor = .black
        buildInterface()
        try? FileManager.default.createDirectory(at: Self.captureDirectory, withIntermediateDirectories: true)
        previewView.previewLayer.session = session
        previewView.previewLayer.videoGravity = .resizeAspectFill
        sessionQueue.async { [weak self] in self?.configureSession(position: .back, mode: .photo, want4K: false) }
        addVolumeShutter()
    }

    override func viewWillAppear(_ animated: Bool) {
        super.viewWillAppear(animated)
        startOrientationUpdates()
        sessionQueue.async { [weak self] in
            guard let self = self, !self.session.isRunning else { return }
            self.session.startRunning()
        }
    }

    override func viewDidDisappear(_ animated: Bool) {
        super.viewDidDisappear(animated)
        motion.stopDeviceMotionUpdates()
        stopTimer()
        sessionQueue.async { [weak self] in
            guard let self = self, self.session.isRunning else { return }
            self.session.stopRunning()
        }
    }

    // MARK: Session

    private func bestDevice(for position: AVCaptureDevice.Position) -> AVCaptureDevice? {
        let types: [AVCaptureDevice.DeviceType] = position == .back
            ? [.builtInTripleCamera, .builtInDualWideCamera, .builtInDualCamera, .builtInWideAngleCamera]
            : [.builtInTrueDepthCamera, .builtInWideAngleCamera]
        let discovery = AVCaptureDevice.DiscoverySession(deviceTypes: types, mediaType: .video, position: position)
        for type in types {
            if let device = discovery.devices.first(where: { $0.deviceType == type }) { return device }
        }
        return nil
    }

    /// Runs on sessionQueue. Sets up the camera for photos or for video
    /// (movie output, 1080p or 4K, microphone when allowed).
    private func configureSession(position: AVCaptureDevice.Position, mode: CaptureMode, want4K: Bool) {
        let device: AVCaptureDevice
        if let current = videoInput?.device, current.position == position {
            device = current
        } else if let found = bestDevice(for: position) {
            device = found
        } else {
            configurationFailed()
            return
        }

        session.beginConfiguration()
        if videoInput?.device != device {
            guard let input = try? AVCaptureDeviceInput(device: device) else {
                session.commitConfiguration()
                configurationFailed()
                return
            }
            let previous = videoInput
            if let current = previous { session.removeInput(current) }
            if session.canAddInput(input) {
                session.addInput(input)
                videoInput = input
            } else {
                // Keep the camera that was working rather than leaving none.
                if let current = previous, session.canAddInput(current) { session.addInput(current) }
                session.commitConfiguration()
                configurationFailed()
                return
            }
        }

        let has4K = device.formats.contains { format in
            let size = CMVideoFormatDescriptionGetDimensions(format.formatDescription)
            return size.width == 3840 && size.height == 2160
                && format.videoSupportedFrameRateRanges.contains { $0.maxFrameRate >= 29.9 }
        }
        var using4K = false
        if mode == .video {
            // A photo still being processed keeps its output until it lands.
            if processors.isEmpty, session.outputs.contains(photoOutput) { session.removeOutput(photoOutput) }
            if !session.outputs.contains(movieOutput), session.canAddOutput(movieOutput) {
                session.addOutput(movieOutput)
            }
            if audioInput == nil,
               AVCaptureDevice.authorizationStatus(for: .audio) == .authorized,
               let microphone = AVCaptureDevice.default(for: .audio),
               let input = try? AVCaptureDeviceInput(device: microphone),
               session.canAddInput(input) {
                session.addInput(input)
                audioInput = input
            }
            if want4K && has4K && session.canSetSessionPreset(.hd4K3840x2160) {
                session.sessionPreset = .hd4K3840x2160
                using4K = true
            } else if session.canSetSessionPreset(.hd1920x1080) {
                session.sessionPreset = .hd1920x1080
            } else if session.canSetSessionPreset(.high) {
                session.sessionPreset = .high
            }
        } else {
            if session.outputs.contains(movieOutput) { session.removeOutput(movieOutput) }
            if let microphone = audioInput {
                session.removeInput(microphone)
                audioInput = nil
            }
            if !session.outputs.contains(photoOutput), session.canAddOutput(photoOutput) {
                session.addOutput(photoOutput)
            }
            if session.canSetSessionPreset(.photo) { session.sessionPreset = .photo }
        }
        session.commitConfiguration()

        if mode == .photo, session.outputs.contains(photoOutput) {
            // Set after commit so the new camera's format is final (important after a flip).
            photoOutput.maxPhotoQualityPrioritization = .quality
            let sizes = device.activeFormat.supportedMaxPhotoDimensions
            let twelveMegapixel = sizes
                .filter { Int($0.width) * Int($0.height) <= 12_600_000 }
                .max { Int($0.width) * Int($0.height) < Int($1.width) * Int($1.height) }
            if let size = twelveMegapixel ?? sizes.first { photoOutput.maxPhotoDimensions = size }
        } else if mode == .video {
            configureMovieOutput(using4K: using4K)
        }

        // Zoom stops the way the iPhone Camera shows them.
        let switchOvers = device.virtualDeviceSwitchOverVideoZoomFactors.map { CGFloat(truncating: $0) }
        let hasUltraWide = device.deviceType == .builtInTripleCamera || device.deviceType == .builtInDualWideCamera
        let wide: CGFloat = hasUltraWide ? (switchOvers.first ?? 1) : 1
        var stops: [CGFloat] = []
        if hasUltraWide { stops.append((1 / wide * 10).rounded() / 10) } // 0.5x
        stops.append(1)
        let maxDisplay = min(device.maxAvailableVideoZoomFactor, device.activeFormat.videoMaxZoomFactor) / wide
        if position == .back && maxDisplay >= 2 { stops.append(2) }
        let hasTelephoto = device.deviceType == .builtInTripleCamera || device.deviceType == .builtInDualCamera
        if hasTelephoto, let tele = switchOvers.last {
            let display = (tele / wide * 10).rounded() / 10
            if display > 2.05 && display <= maxDisplay { stops.append(display) }
        }

        let torchAvailable = device.hasTorch && device.isTorchModeSupported(.on)
        // A camera without a light (the front one) clears the choice, so flipping back doesn't relight it.
        if !torchAvailable { torchOnForSession = false }
        let torchWanted = mode == .video && torchOnForSession
        do {
            try device.lockForConfiguration()
            device.videoZoomFactor = max(device.minAvailableVideoZoomFactor, min(wide, device.maxAvailableVideoZoomFactor))
            if torchAvailable {
                let torch: AVCaptureDevice.TorchMode = torchWanted ? .on : .off
                if device.isTorchModeSupported(torch) { device.torchMode = torch }
            }
            if device.isFocusModeSupported(.continuousAutoFocus) { device.focusMode = .continuousAutoFocus }
            if device.isExposureModeSupported(.continuousAutoExposure) { device.exposureMode = .continuousAutoExposure }
            device.isSubjectAreaChangeMonitoringEnabled = true
            device.unlockForConfiguration()
        } catch { }

        let flashAvailable = mode == .video ? torchAvailable : !photoOutput.supportedFlashModes.isEmpty
        DispatchQueue.main.async {
            self.position = position
            self.activeDevice = device
            self.flipButton.isEnabled = !self.isRecording && !self.recordingBusy
            self.wideZoomFactor = wide
            self.zoomStops = stops
            self.supports4K = has4K
            if mode == .video { self.want4K = using4K }
            self.rebuildZoomButtons()
            self.updateZoomSelection(displayZoom: 1)
            self.flashButton.isHidden = !flashAvailable
            if mode == .video && !torchAvailable { self.torchOn = false }
            self.updateModeControls()
            self.unlockFocusBadge()
            UIView.animate(withDuration: 0.25) { self.blackout.alpha = 0 }
        }
    }

    /// sessionQueue only. Undoes a failed camera change: shows the camera that is still
    /// in use (if any) and lets the owner try again instead of leaving a black screen.
    private func configurationFailed() {
        let stillPosition = videoInput?.device.position
        DispatchQueue.main.async {
            if let stillPosition = stillPosition { self.position = stillPosition }
            self.flipButton.isEnabled = !self.isRecording && !self.recordingBusy
            UIView.animate(withDuration: 0.25) { self.blackout.alpha = 0 }
            self.showMessage("This iPhone's camera isn't available right now.")
        }
    }

    /// sessionQueue only. The torch setting the owner chose, copied when a configuration is requested.
    private var torchOnForSession = false

    /// sessionQueue only. HEVC when available (unless the website asked for H.264), a bitrate
    /// that keeps a minute-ish of 1080p under the upload limit, and stabilization.
    private func configureMovieOutput(using4K: Bool) {
        movieOutput.maxRecordedFileSize = Self.maxVideoBytes
        guard let connection = movieOutput.connection(with: .video) else { return }
        let codecs = movieOutput.availableVideoCodecTypes
        let codec: AVVideoCodecType = (preferHEVC && codecs.contains(.hevc)) ? .hevc : .h264
        if codecs.contains(codec) {
            var settings: [String: Any] = [AVVideoCodecKey: codec]
            if movieOutput.supportedOutputSettingsKeys(for: connection).contains(AVVideoCompressionPropertiesKey) {
                let bitRate: Int
                switch (using4K, codec == .hevc) {
                case (true, true): bitRate = 16_000_000
                case (true, false): bitRate = 24_000_000
                case (false, true): bitRate = 6_000_000
                case (false, false): bitRate = 8_000_000
                }
                settings[AVVideoCompressionPropertiesKey] = [AVVideoAverageBitRateKey: bitRate]
            }
            movieOutput.setOutputSettings(settings, for: connection)
        }
        if connection.isVideoStabilizationSupported {
            connection.preferredVideoStabilizationMode = .auto
        }
    }

    /// sessionQueue only.
    private var currentDevice: AVCaptureDevice? { videoInput?.device }

    /// Turns the device's camera output the way the phone is held. Uses the same
    /// mapping for photos and video, and AVFoundation handles front vs back.
    private static func apply(_ orientation: AVCaptureVideoOrientation, to connection: AVCaptureConnection) {
        if connection.isVideoOrientationSupported { connection.videoOrientation = orientation }
    }

    // MARK: Capture

    @objc private func shutterPressed() {
        if mode == .video { toggleRecording() } else { capturePhoto() }
    }

    private func capturePhoto() {
        guard !finished, mode == .photo, shutterButton.isEnabled else { return }
        haptic.impactOccurred()
        let orientation = videoOrientation(for: deviceOrientation)
        let flash = flashMode
        sessionQueue.async { [weak self] in
            guard let self = self, self.session.isRunning else { return }
            let settings: AVCapturePhotoSettings
            if self.photoOutput.availablePhotoCodecTypes.contains(.jpeg) {
                settings = AVCapturePhotoSettings(format: [AVVideoCodecKey: AVVideoCodecType.jpeg])
            } else {
                settings = AVCapturePhotoSettings()
            }
            settings.photoQualityPrioritization = .quality
            settings.maxPhotoDimensions = self.photoOutput.maxPhotoDimensions
            if self.photoOutput.supportedFlashModes.contains(flash) { settings.flashMode = flash }
            guard self.session.outputs.contains(self.photoOutput) else { return }
            if let connection = self.photoOutput.connection(with: .video) {
                Self.apply(orientation, to: connection)
                // Save selfies unmirrored, like the iPhone Camera's default.
                if connection.isVideoMirroringSupported {
                    connection.automaticallyAdjustsVideoMirroring = false
                    connection.isVideoMirrored = false
                }
            }

            let id = settings.uniqueID
            let processor = PhotoProcessor(
                willCapture: { [weak self] in DispatchQueue.main.async { self?.flashShutter() } },
                completion: { [weak self] result in
                    DispatchQueue.main.async { self?.handleCaptured(result, id: id) }
                })
            self.processors[id] = processor
            self.photoOutput.capturePhoto(with: settings, delegate: processor)
        }
    }

    private func handleCaptured(_ result: Result<Data, Error>, id: Int64) {
        switch result {
        case .failure:
            sessionQueue.async { [weak self] in self?.processors[id] = nil }
            showMessage("That photo didn't save. Try again.")
        case .success(let data):
            // Write and make the thumbnail off the main thread so the shutter stays instant.
            let shape = aspect
            fileQueue.async { [weak self] in
                // The sensor captures 4:3; other shapes are a centered crop, like the iPhone Camera.
                let data = shape == .standard ? data : (Self.crop(data, longOverShort: shape.longOverShort) ?? data)
                let name = "photo-\(UUID().uuidString.lowercased()).jpg"
                let url = Self.captureDirectory.appendingPathComponent(name)
                var file: [String: Any]?
                var thumbnail: UIImage?
                do {
                    try data.write(to: url, options: .completeFileProtectionUntilFirstUserAuthentication)
                    var info: [String: Any] = ["path": url.path, "fileName": name, "mimeType": "image/jpeg", "size": data.count]
                    if let source = CGImageSourceCreateWithData(data as CFData, nil) {
                        if let props = CGImageSourceCopyPropertiesAtIndex(source, 0, nil) as? [CFString: Any] {
                            if let width = props[kCGImagePropertyPixelWidth] as? Int { info["width"] = width }
                            if let height = props[kCGImagePropertyPixelHeight] as? Int { info["height"] = height }
                        }
                        let options: [CFString: Any] = [
                            kCGImageSourceCreateThumbnailFromImageAlways: true,
                            kCGImageSourceCreateThumbnailWithTransform: true,
                            kCGImageSourceThumbnailMaxPixelSize: 160
                        ]
                        if let thumb = CGImageSourceCreateThumbnailAtIndex(source, 0, options as CFDictionary) {
                            thumbnail = UIImage(cgImage: thumb)
                        }
                    }
                    file = info
                } catch { }
                DispatchQueue.main.async {
                    guard let self = self else { return }
                    if let file = file {
                        self.captureCount += 1
                        if let thumbnail = thumbnail {
                            self.thumbnailButton.setImage(thumbnail, for: .normal)
                            self.thumbnailButton.isHidden = false
                        }
                        self.onCapture?(file)
                    } else {
                        self.showMessage("That photo didn't save. Check your iPhone storage and try again.")
                    }
                    // Cleared last so closing waits until this photo has been handed over.
                    self.sessionQueue.async { self.processors[id] = nil }
                }
            }
        }
    }

    private func flashShutter() {
        let flash = UIView(frame: previewView.bounds)
        flash.backgroundColor = .black
        previewView.addSubview(flash)
        UIView.animate(withDuration: 0.18, animations: { flash.alpha = 0 }, completion: { _ in flash.removeFromSuperview() })
    }

    // MARK: Video recording

    private func toggleRecording() {
        guard !finished, mode == .video, !recordingBusy else { return }
        if isRecording { stopRecording() } else { startRecording() }
    }

    private func startRecording() {
        recordingBusy = true
        haptic.impactOccurred()
        setRecordingUI(true)
        let orientation = videoOrientation(for: deviceOrientation)
        let url = Self.captureDirectory.appendingPathComponent("video-\(UUID().uuidString.lowercased()).mov")
        sessionQueue.async { [weak self] in
            guard let self = self else { return }
            guard self.session.isRunning,
                  self.session.outputs.contains(self.movieOutput),
                  !self.movieOutput.isRecording,
                  let connection = self.movieOutput.connection(with: .video) else {
                DispatchQueue.main.async {
                    self.recordingBusy = false
                    self.setRecordingUI(false)
                    self.showMessage("The video camera isn't ready yet. Try again.")
                }
                return
            }
            Self.apply(orientation, to: connection)
            // Save selfie videos unmirrored, like photos.
            if connection.isVideoMirroringSupported {
                connection.automaticallyAdjustsVideoMirroring = false
                connection.isVideoMirrored = false
            }
            let recorder = MovieRecorder(
                didStart: { [weak self] in DispatchQueue.main.async { self?.recordingDidStart() } },
                completion: { [weak self] fileURL, error in
                    DispatchQueue.main.async { self?.recordingDidFinish(url: fileURL, error: error) }
                })
            self.movieRecorder = recorder
            self.movieOutput.startRecording(to: url, recordingDelegate: recorder)
        }
    }

    private func recordingDidStart() {
        guard !isRecording else { return }
        isRecording = true
        recordingBusy = false
        recordingStart = Date()
        updateTimerLabel()
        timerLabel.isHidden = false
        recordingTimer?.invalidate()
        recordingTimer = Timer.scheduledTimer(withTimeInterval: 0.5, repeats: true) { [weak self] _ in
            self?.updateTimerLabel()
        }
        // Closing was requested while the recording was still starting: stop it now.
        if finished { stopRecording() }
    }

    private func stopRecording() {
        guard isRecording, !recordingBusy else { return }
        recordingBusy = true
        haptic.impactOccurred()
        shutterButton.isEnabled = false
        sessionQueue.async { [weak self] in
            guard let self = self else { return }
            if self.movieOutput.isRecording {
                self.movieOutput.stopRecording()
            } else {
                DispatchQueue.main.async {
                    self.isRecording = false
                    self.recordingBusy = false
                    self.stopTimer()
                    self.setRecordingUI(false)
                }
            }
        }
    }

    private func recordingDidFinish(url: URL, error: Error?) {
        isRecording = false
        recordingBusy = false
        stopTimer()
        setRecordingUI(false)
        sessionQueue.async { [weak self] in self?.movieRecorder = nil }

        var saved = error == nil
        var hitLimit = false
        if let error = error as NSError? {
            // Stopped by the size limit, a phone call or leaving the app still leaves a good file.
            saved = (error.userInfo[AVErrorRecordingSuccessfullyFinishedKey] as? Bool) == true
            hitLimit = error.domain == AVFoundationErrorDomain
                && error.code == AVError.Code.maximumFileSizeReached.rawValue
        }
        guard saved, FileManager.default.fileExists(atPath: url.path) else {
            try? FileManager.default.removeItem(at: url)
            showMessage("That video didn't save. Try again.")
            return
        }
        if hitLimit { showMessage("Videos stop at the upload size limit. This one was saved.") }
        pendingVideos += 1
        handOffVideo(url)
    }

    /// Reads the finished video's details and thumbnail, then hands it to the website.
    private func handOffVideo(_ url: URL) {
        let asset: AVAsset = AVURLAsset(url: url)
        Task { [weak self] in
            var info: [String: Any] = [
                "path": url.path,
                "fileName": url.lastPathComponent,
                "mimeType": "video/quicktime"
            ]
            if let attributes = try? FileManager.default.attributesOfItem(atPath: url.path),
               let size = attributes[.size] as? NSNumber {
                info["size"] = size.intValue
            }
            if let duration = try? await asset.load(.duration) {
                let seconds = CMTimeGetSeconds(duration)
                if seconds.isFinite { info["duration"] = seconds }
            }
            if let tracks = try? await asset.loadTracks(withMediaType: .video),
               let track = tracks.first,
               let details = try? await track.load(.naturalSize, .preferredTransform) {
                let shown = CGRect(origin: .zero, size: details.0).applying(details.1)
                info["width"] = Int(abs(shown.width).rounded())
                info["height"] = Int(abs(shown.height).rounded())
            }
            let generator = AVAssetImageGenerator(asset: asset)
            generator.appliesPreferredTrackTransform = true
            generator.maximumSize = CGSize(width: 160, height: 160)
            var thumbnail: UIImage?
            if let frame = try? await generator.image(at: .zero) {
                thumbnail = UIImage(cgImage: frame.image)
            }
            guard let self = self else { return }
            self.pendingVideos -= 1
            self.captureCount += 1
            if let thumbnail = thumbnail {
                self.thumbnailButton.setImage(thumbnail, for: .normal)
                self.thumbnailButton.isHidden = false
            }
            self.onVideoCapture?(info)
        }
    }

    private func updateTimerLabel() {
        let elapsed = Int(Date().timeIntervalSince(recordingStart ?? Date()))
        timerLabel.text = String(format: "%02d:%02d", elapsed / 60, elapsed % 60)
    }

    private func stopTimer() {
        recordingTimer?.invalidate()
        recordingTimer = nil
        recordingStart = nil
        timerLabel.isHidden = true
    }

    /// While recording only the shutter, zoom and torch stay active, like the iPhone Camera.
    private func setRecordingUI(_ recording: Bool) {
        shutterButton.setRecording(recording)
        shutterButton.isEnabled = true
        shutterButton.accessibilityLabel = mode == .video ? (recording ? "Stop recording" : "Record video") : "Take photo"
        let locked: [UIControl] = [photoModeButton, videoModeButton, aspectButton, doneButton, thumbnailButton, flipButton]
        locked.forEach { $0.isEnabled = !recording }
        UIView.animate(withDuration: 0.2) {
            // The torch stays reachable while recording, like the iPhone Camera.
            [self.modePill, self.aspectButton, self.doneButton].forEach { $0.alpha = recording ? 0 : 1 }
            self.thumbnailButton.alpha = recording ? 0.35 : 1
            self.flipButton.alpha = recording ? 0.35 : 1
        }
        destinationPill.isHidden = recording || destinationLabel == nil
        if !recording { timerLabel.isHidden = true }
    }

    // MARK: Modes

    @objc private func videoPressed() { setMode(.video) }
    @objc private func photoPressed() { setMode(.photo) }

    private func setMode(_ next: CaptureMode) {
        guard next != mode, !finished, !isRecording, !recordingBusy else { return }
        selectionHaptic.selectionChanged()
        mode = next
        if next == .photo { torchOn = false }
        updateModeControls()
        applyAspect(animated: true)
        flipButton.isEnabled = false
        UIView.animate(withDuration: 0.15) { self.blackout.alpha = 1 }
        if next == .video {
            Self.requestMicrophone { [weak self] allowed in
                guard let self = self else { return }
                if !allowed && !self.micMessageShown {
                    self.micMessageShown = true
                    self.showMessage("The microphone is off, so videos record without sound. Turn it on in Settings > FoundCo.")
                }
                self.reconfigure()
            }
        } else {
            reconfigure()
        }
    }

    /// Re-applies the current camera, mode, 4K and torch choices on the session.
    private func reconfigure() {
        let position = self.position
        let mode = self.mode
        let want4K = self.want4K
        let torch = self.torchOn
        sessionQueue.async { [weak self] in
            guard let self = self else { return }
            self.torchOnForSession = torch
            self.configureSession(position: position, mode: mode, want4K: want4K)
        }
    }

    private func updateModeControls() {
        let video = mode == .video
        photoModeButton.tintColor = video ? .white : Self.cameraYellow
        videoModeButton.tintColor = video ? Self.cameraYellow : .white
        UIView.animate(withDuration: 0.2) {
            self.photoModeButton.backgroundColor = video ? .clear : Self.selectedSegment
            self.videoModeButton.backgroundColor = video ? Self.selectedSegment : .clear
        }
        photoModeButton.accessibilityTraits = video ? [.button] : [.button, .selected]
        videoModeButton.accessibilityTraits = video ? [.button, .selected] : [.button]
        shutterButton.isVideoStyle = video
        shutterButton.accessibilityLabel = video ? (isRecording ? "Stop recording" : "Record video") : "Take photo"
        updateAspectButton()
        updateFlashButton()
    }

    // MARK: Finish

    @objc private func donePressed() { finish() }

    /// Like the iPhone Camera: the thumbnail opens the photos and videos just taken.
    /// The website shows them once they are saved; its back arrow returns to this camera.
    @objc private func thumbnailPressed() { finish(review: true) }

    private func finish(review: Bool = false) {
        guard !finished else { return }
        finished = true
        if isRecording { stopRecording() }
        // Let photos and videos still being processed land before closing.
        waitForProcessors { [weak self] in
            guard let self = self else { return }
            let result: [String: Any] = ["count": self.captureCount, "review": review]
            self.dismiss(animated: true) { self.onFinish?(result) }
        }
    }

    private func waitForProcessors(attempt: Int = 0, _ done: @escaping () -> Void) {
        sessionQueue.async { [weak self] in
            let photosPending = !(self?.processors.isEmpty ?? true)
            DispatchQueue.main.async {
                let pending = photosPending
                    || (self?.pendingVideos ?? 0) > 0
                    || (self?.recordingBusy ?? false)
                    || (self?.isRecording ?? false)
                if pending && attempt < 80 {
                    DispatchQueue.main.asyncAfter(deadline: .now() + 0.15) {
                        self?.waitForProcessors(attempt: attempt + 1, done)
                    }
                } else {
                    done()
                }
            }
        }
    }

    // MARK: Controls

    @objc private func flipPressed() {
        guard flipButton.isEnabled, !isRecording, !recordingBusy else { return }
        flipButton.isEnabled = false
        selectionHaptic.selectionChanged()
        let next: AVCaptureDevice.Position = position == .back ? .front : .back
        UIView.animate(withDuration: 0.15) { self.blackout.alpha = 1 }
        position = next
        reconfigure()
    }

    @objc private func flashPressed() {
        selectionHaptic.selectionChanged()
        if mode == .video {
            torchOn.toggle()
            let on = torchOn
            sessionQueue.async { [weak self] in
                guard let self = self else { return }
                self.torchOnForSession = on
                guard let device = self.currentDevice, device.hasTorch else { return }
                let torch: AVCaptureDevice.TorchMode = on ? .on : .off
                guard device.isTorchModeSupported(torch) else { return }
                do {
                    try device.lockForConfiguration()
                    device.torchMode = torch
                    device.unlockForConfiguration()
                } catch { }
            }
        } else {
            switch flashMode {
            case .auto: flashMode = .on
            case .on: flashMode = .off
            default: flashMode = .auto
            }
        }
        updateFlashButton()
    }

    private func updateFlashButton() {
        let symbol: String
        let label: String
        let lit: Bool
        if mode == .video {
            symbol = torchOn ? "flashlight.on.fill" : "flashlight.off.fill"
            label = torchOn ? "Light on" : "Light off"
            lit = torchOn
        } else {
            switch flashMode {
            case .on: symbol = "bolt.fill"; label = "Flash on"
            case .off: symbol = "bolt.slash.fill"; label = "Flash off"
            default: symbol = "bolt.badge.automatic.fill"; label = "Flash auto"
            }
            lit = flashMode == .on
        }
        flashButton.setImage(UIImage(systemName: symbol), for: .normal)
        flashButton.tintColor = lit ? Self.cameraYellow : .white
        flashButton.accessibilityLabel = label
    }

    @objc private func zoomButtonPressed(_ sender: UIButton) {
        guard zoomStops.indices.contains(sender.tag) else { return }
        selectionHaptic.selectionChanged()
        setZoom(displayZoom: zoomStops[sender.tag], animated: true)
    }

    private func setZoom(displayZoom: CGFloat, animated: Bool) {
        let wide = wideZoomFactor
        sessionQueue.async { [weak self] in
            guard let device = self?.currentDevice else { return }
            let factor = max(device.minAvailableVideoZoomFactor, min(displayZoom * wide, device.maxAvailableVideoZoomFactor, wide * 15))
            do {
                try device.lockForConfiguration()
                if animated { device.ramp(toVideoZoomFactor: factor, withRate: 12) } else { device.videoZoomFactor = factor }
                device.unlockForConfiguration()
            } catch { }
        }
        updateZoomSelection(displayZoom: displayZoom)
    }

    @objc private func handlePinch(_ pinch: UIPinchGestureRecognizer) {
        guard let device = activeDevice else { return }
        if pinch.state == .began { pinchStartFactor = device.videoZoomFactor }
        guard pinch.state == .changed || pinch.state == .ended else { return }
        let display = pinchStartFactor * pinch.scale / wideZoomFactor
        let minDisplay = device.minAvailableVideoZoomFactor / wideZoomFactor
        setZoom(displayZoom: max(minDisplay, display), animated: false)
    }

    @objc private func handleTap(_ tap: UITapGestureRecognizer) {
        let point = tap.location(in: previewView)
        let devicePoint = previewView.previewLayer.captureDevicePointConverted(fromLayerPoint: point)
        focus(at: devicePoint, lock: false)
        showFocusSquare(at: point, locked: false)
    }

    @objc private func handleLongPress(_ press: UILongPressGestureRecognizer) {
        guard press.state == .began else { return }
        let point = press.location(in: previewView)
        let devicePoint = previewView.previewLayer.captureDevicePointConverted(fromLayerPoint: point)
        focus(at: devicePoint, lock: true)
        showFocusSquare(at: point, locked: true)
        haptic.impactOccurred()
    }

    private func focus(at devicePoint: CGPoint, lock: Bool) {
        sessionQueue.async { [weak self] in
            guard let device = self?.currentDevice else { return }
            do {
                try device.lockForConfiguration()
                if device.isFocusPointOfInterestSupported { device.focusPointOfInterest = devicePoint }
                let focusMode: AVCaptureDevice.FocusMode = lock ? .autoFocus : .continuousAutoFocus
                if device.isFocusModeSupported(focusMode) { device.focusMode = focusMode }
                if device.isExposurePointOfInterestSupported { device.exposurePointOfInterest = devicePoint }
                let exposureMode: AVCaptureDevice.ExposureMode = lock ? .autoExpose : .continuousAutoExposure
                if device.isExposureModeSupported(exposureMode) { device.exposureMode = exposureMode }
                // When locked, stop following the scene; otherwise resume when the subject changes.
                device.isSubjectAreaChangeMonitoringEnabled = !lock
                device.unlockForConfiguration()
            } catch { }
        }
    }

    private func showFocusSquare(at point: CGPoint, locked: Bool) {
        focusSquare.layer.removeAllAnimations()
        focusSquare.center = point
        focusSquare.transform = CGAffineTransform(scaleX: 1.35, y: 1.35)
        focusSquare.alpha = 1
        UIView.animate(withDuration: 0.25, animations: { self.focusSquare.transform = .identity }, completion: { _ in
            if !locked {
                UIView.animate(withDuration: 0.4, delay: 0.8, options: [], animations: { self.focusSquare.alpha = 0 })
            }
        })
        lockBadge.isHidden = !locked
    }

    private func unlockFocusBadge() {
        lockBadge.isHidden = true
        focusSquare.alpha = 0
    }

    private func addVolumeShutter() {
        if #available(iOS 17.2, *) {
            let interaction = AVCaptureEventInteraction { [weak self] event in
                if event.phase == .ended { self?.shutterPressed() }
            }
            view.addInteraction(interaction)
        }
    }

    // MARK: Orientation (the app stays portrait; icons turn like the iPhone Camera)

    private func startOrientationUpdates() {
        guard motion.isDeviceMotionAvailable else { return }
        motion.deviceMotionUpdateInterval = 0.2
        motion.startDeviceMotionUpdates(to: .main) { [weak self] data, _ in
            guard let self = self, let gravity = data?.gravity else { return }
            let next: UIDeviceOrientation
            // Gravity points down in the phone's own axes. Turned to the left
            // (top of the phone pointing left) gravity runs toward the phone's
            // left edge, so x is negative: that is UIDeviceOrientation.landscapeLeft.
            if abs(gravity.y) >= abs(gravity.x) {
                next = gravity.y <= 0 ? .portrait : .portraitUpsideDown
            } else {
                next = gravity.x < 0 ? .landscapeLeft : .landscapeRight
            }
            guard next != self.deviceOrientation, abs(gravity.z) < 0.85 else { return }
            self.deviceOrientation = next
            self.rotateIcons(for: next)
        }
    }

    private func videoOrientation(for orientation: UIDeviceOrientation) -> AVCaptureVideoOrientation {
        switch orientation {
        case .landscapeLeft: return .landscapeRight
        case .landscapeRight: return .landscapeLeft
        case .portraitUpsideDown: return .portraitUpsideDown
        default: return .portrait
        }
    }

    private func rotateIcons(for orientation: UIDeviceOrientation) {
        let angle: CGFloat
        switch orientation {
        case .landscapeLeft: angle = .pi / 2
        case .landscapeRight: angle = -.pi / 2
        case .portraitUpsideDown: angle = .pi
        default: angle = 0
        }
        iconAngle = angle
        let turned: [UIView] = [flashButton, aspectButton, doneButton, flipButton, thumbnailButton] + zoomButtons
        // Every control turns in place around its own center, like Apple Camera.
        // The top row sits low enough that the wide Done pill fits when sideways.
        // The recording timer moves to the edge that is now up and turns with it.
        NSLayoutConstraint.deactivate(timerTopConstraints + timerRightConstraints + timerLeftConstraints)
        switch orientation {
        case .landscapeLeft: NSLayoutConstraint.activate(timerRightConstraints)
        case .landscapeRight: NSLayoutConstraint.activate(timerLeftConstraints)
        default: NSLayoutConstraint.activate(timerTopConstraints)
        }
        UIView.animate(withDuration: 0.3) {
            turned.forEach { $0.transform = CGAffineTransform(rotationAngle: angle) }
            self.timerLabel.transform = CGAffineTransform(rotationAngle: angle)
            self.view.layoutIfNeeded()
        }
    }

    // MARK: Aspect (16:9 / 4:3 / 1:1)

    /// Photo mode: cycles 16:9 / 4:3 / 1:1. Video mode: switches HD and 4K.
    @objc private func aspectPressed() {
        selectionHaptic.selectionChanged()
        if mode == .video {
            guard supports4K, !isRecording, !recordingBusy else { return }
            want4K.toggle()
            updateAspectButton()
            flipButton.isEnabled = false
            UIView.animate(withDuration: 0.15) { self.blackout.alpha = 1 }
            reconfigure()
            return
        }
        aspect = aspect.next
        applyAspect(animated: true)
    }

    private func updateAspectButton() {
        if mode == .video {
            aspectButton.setTitle(want4K ? "4K" : "HD", for: .normal)
            aspectButton.accessibilityLabel = want4K ? "Video quality 4K" : "Video quality HD"
            aspectButton.isHidden = !supports4K
        } else {
            aspectButton.setTitle(aspect.title, for: .normal)
            aspectButton.accessibilityLabel = "Photo shape \(aspect.spokenTitle)"
            aspectButton.isHidden = false
        }
    }

    private func applyAspect(animated: Bool) {
        updateAspectButton()
        // Video is always 16:9 and fills the viewfinder.
        let shape: CameraAspect = mode == .video ? .wide : aspect
        // The viewfinder takes the saved shape, centered above the dock. On phones where
        // 16:9 is taller than the space, it fills the space instead.
        NSLayoutConstraint.deactivate(previewShapeConstraints)
        let height = previewView.heightAnchor.constraint(equalTo: previewView.widthAnchor, multiplier: shape.longOverShort)
        // The shape wins over full width, so short phones letterbox at the sides instead of
        // hiding part of the saved frame.
        height.priority = UILayoutPriority(751)
        previewShapeConstraints = [height] + previewShapeBase
        NSLayoutConstraint.activate(previewShapeConstraints)
        if animated {
            UIView.animate(withDuration: 0.25) { self.view.layoutIfNeeded() }
        }
    }

    private var previewShapeBase: [NSLayoutConstraint] = []

    // MARK: Layout

    private func buildInterface() {
        // Back to front: viewfinder, the mode-change curtain (viewfinder only), then every control.
        [previewView, blackout, topBar, bottomBar, zoomStack, shutterButton, messageLabel].forEach {
            $0.translatesAutoresizingMaskIntoConstraints = false
            view.addSubview($0)
        }
        previewView.clipsToBounds = true
        previewView.backgroundColor = .black

        // Top bar: flash, shape (or HD/4K), the job name, Done.
        [flashButton, aspectButton, destinationPill, doneButton].forEach {
            $0.translatesAutoresizingMaskIntoConstraints = false
            topBar.addSubview($0)
        }
        // The recording timer moves to whichever edge is up, so it lives on the main view.
        timerLabel.translatesAutoresizingMaskIntoConstraints = false
        view.addSubview(timerLabel)
        flashButton.tintColor = .white
        flashButton.setPreferredSymbolConfiguration(UIImage.SymbolConfiguration(pointSize: 20, weight: .semibold), forImageIn: .normal)
        flashButton.addTarget(self, action: #selector(flashPressed), for: .touchUpInside)
        updateFlashButton()

        aspectButton.titleLabel?.font = .systemFont(ofSize: 13, weight: .bold)
        aspectButton.tintColor = .white
        aspectButton.layer.borderColor = UIColor.white.cgColor
        aspectButton.layer.borderWidth = 1.5
        aspectButton.layer.cornerRadius = 6
        aspectButton.contentEdgeInsets = UIEdgeInsets(top: 3, left: 7, bottom: 3, right: 7)
        aspectButton.addTarget(self, action: #selector(aspectPressed), for: .touchUpInside)

        // Only a job name is shown; with no job there is nothing to say.
        destinationPill.text = destinationLabel
        destinationPill.isHidden = destinationLabel == nil
        destinationPill.font = .systemFont(ofSize: 14, weight: .semibold)
        destinationPill.textColor = .white
        destinationPill.backgroundColor = UIColor(white: 1, alpha: 0.14)
        destinationPill.layer.cornerRadius = 15
        destinationPill.clipsToBounds = true
        destinationPill.lineBreakMode = .byTruncatingTail
        destinationPill.accessibilityLabel = destinationPill.text

        timerLabel.font = .monospacedDigitSystemFont(ofSize: 15, weight: .semibold)
        timerLabel.textColor = .white
        timerLabel.backgroundColor = UIColor(red: 1, green: 0.23, blue: 0.19, alpha: 1)
        timerLabel.layer.cornerRadius = 6
        timerLabel.clipsToBounds = true
        timerLabel.text = "00:00"
        timerLabel.isHidden = true

        doneButton.setTitle("Done", for: .normal)
        doneButton.titleLabel?.font = .systemFont(ofSize: 16, weight: .semibold)
        doneButton.tintColor = .white
        // White on a dark see-through pill so it reads over bright scenes.
        doneButton.backgroundColor = UIColor(white: 0, alpha: 0.45)
        doneButton.layer.cornerRadius = 16
        doneButton.contentEdgeInsets = UIEdgeInsets(top: 6, left: 14, bottom: 6, right: 14)
        doneButton.addTarget(self, action: #selector(donePressed), for: .touchUpInside)

        // Viewfinder gestures.
        previewView.addGestureRecognizer(UITapGestureRecognizer(target: self, action: #selector(handleTap(_:))))
        previewView.addGestureRecognizer(UILongPressGestureRecognizer(target: self, action: #selector(handleLongPress(_:))))
        previewView.addGestureRecognizer(UIPinchGestureRecognizer(target: self, action: #selector(handlePinch(_:))))
        let swipe = UISwipeGestureRecognizer(target: self, action: #selector(videoPressed))
        swipe.direction = .right
        previewView.addGestureRecognizer(swipe)
        let swipeBack = UISwipeGestureRecognizer(target: self, action: #selector(photoPressed))
        swipeBack.direction = .left
        previewView.addGestureRecognizer(swipeBack)

        focusSquare.frame = CGRect(x: 0, y: 0, width: 76, height: 76)
        focusSquare.layer.borderColor = Self.cameraYellow.cgColor
        focusSquare.layer.borderWidth = 1.5
        focusSquare.alpha = 0
        focusSquare.isUserInteractionEnabled = false
        previewView.addSubview(focusSquare)

        lockBadge.text = "AE/AF LOCK"
        lockBadge.font = .systemFont(ofSize: 12, weight: .semibold)
        lockBadge.textColor = .black
        lockBadge.backgroundColor = Self.cameraYellow
        lockBadge.layer.cornerRadius = 4
        lockBadge.clipsToBounds = true
        lockBadge.isHidden = true
        lockBadge.translatesAutoresizingMaskIntoConstraints = false
        previewView.addSubview(lockBadge)

        // Zoom stops float above the shutter; only the selected stop gets a dark circle.
        zoomStack.axis = .horizontal
        zoomStack.spacing = 2
        zoomStack.alignment = .center

        // VIDEO / PHOTO in a rounded pill on the dock, in the iPhone Camera's order.
        for (button, title) in [(videoModeButton, "VIDEO"), (photoModeButton, "PHOTO")] {
            button.setTitle(title, for: .normal)
            button.titleLabel?.font = .systemFont(ofSize: 15, weight: .semibold)
            button.contentEdgeInsets = UIEdgeInsets(top: 0, left: 16, bottom: 0, right: 16)
            button.layer.cornerRadius = 17
            modePill.addArrangedSubview(button)
        }
        modePill.axis = .horizontal
        modePill.spacing = 2
        modePill.alignment = .fill
        modePill.backgroundColor = UIColor(white: 1, alpha: 0.1)
        modePill.layer.cornerRadius = 20
        modePill.isLayoutMarginsRelativeArrangement = true
        modePill.layoutMargins = UIEdgeInsets(top: 3, left: 3, bottom: 3, right: 3)
        photoModeButton.tintColor = Self.cameraYellow
        photoModeButton.accessibilityTraits.insert(.selected)
        photoModeButton.addTarget(self, action: #selector(photoPressed), for: .touchUpInside)
        videoModeButton.tintColor = .white
        videoModeButton.addTarget(self, action: #selector(videoPressed), for: .touchUpInside)

        // Dock: thumbnail, VIDEO / PHOTO, flip. The shutter floats just above it.
        [thumbnailButton, modePill, flipButton].forEach {
            $0.translatesAutoresizingMaskIntoConstraints = false
            bottomBar.addSubview($0)
        }
        shutterButton.translatesAutoresizingMaskIntoConstraints = false
        thumbnailButton.imageView?.contentMode = .scaleAspectFill
        thumbnailButton.clipsToBounds = true
        thumbnailButton.layer.cornerRadius = 24
        thumbnailButton.layer.borderColor = UIColor(white: 1, alpha: 0.8).cgColor
        thumbnailButton.layer.borderWidth = 1.5
        thumbnailButton.isHidden = true
        thumbnailButton.accessibilityLabel = "Review photos and videos"
        thumbnailButton.addTarget(self, action: #selector(thumbnailPressed), for: .touchUpInside)

        shutterButton.accessibilityLabel = "Take photo"
        shutterButton.addTarget(self, action: #selector(shutterPressed), for: .touchUpInside)

        flipButton.setImage(UIImage(systemName: "arrow.triangle.2.circlepath"), for: .normal)
        flipButton.setPreferredSymbolConfiguration(UIImage.SymbolConfiguration(pointSize: 20, weight: .semibold), forImageIn: .normal)
        flipButton.tintColor = .white
        flipButton.backgroundColor = UIColor(white: 1, alpha: 0.14)
        flipButton.layer.cornerRadius = 24
        flipButton.accessibilityLabel = "Switch camera"
        flipButton.addTarget(self, action: #selector(flipPressed), for: .touchUpInside)

        blackout.backgroundColor = .black
        blackout.isUserInteractionEnabled = false

        messageLabel.textColor = .white
        messageLabel.font = .systemFont(ofSize: 15, weight: .semibold)
        messageLabel.textAlignment = .center
        messageLabel.numberOfLines = 0
        messageLabel.backgroundColor = UIColor(white: 0, alpha: 0.7)
        messageLabel.layer.cornerRadius = 10
        messageLabel.clipsToBounds = true
        messageLabel.alpha = 0

        let safe = view.safeAreaLayoutGuide
        // The viewfinder area runs from the top of the screen's safe area to the dock.
        let area = UILayoutGuide()
        view.addLayoutGuide(area)
        previewShapeBase = [
            previewView.centerYAnchor.constraint(equalTo: area.centerYAnchor),
            previewView.topAnchor.constraint(greaterThanOrEqualTo: area.topAnchor),
            previewView.bottomAnchor.constraint(lessThanOrEqualTo: area.bottomAnchor)
        ]
        let fullWidth = previewView.widthAnchor.constraint(equalTo: view.widthAnchor)
        fullWidth.priority = .defaultHigh
        fullWidth.isActive = true
        let lockPreferred = lockBadge.topAnchor.constraint(equalTo: previewView.topAnchor, constant: 12)
        lockPreferred.priority = .defaultLow
        lockPreferred.isActive = true
        NSLayoutConstraint.activate([
            area.topAnchor.constraint(equalTo: safe.topAnchor),
            area.bottomAnchor.constraint(equalTo: bottomBar.topAnchor),
            area.leadingAnchor.constraint(equalTo: view.leadingAnchor),
            area.trailingAnchor.constraint(equalTo: view.trailingAnchor),
            previewView.centerXAnchor.constraint(equalTo: view.centerXAnchor),
            previewView.widthAnchor.constraint(lessThanOrEqualTo: view.widthAnchor),

            // Top controls float over the viewfinder with no band behind them.
            // 18pt down: room for the Done pill to turn sideways in place without
            // reaching the top edge. Flash, 16:9 and Done share one center line.
            topBar.topAnchor.constraint(equalTo: safe.topAnchor, constant: 18),
            topBar.leadingAnchor.constraint(equalTo: view.leadingAnchor),
            topBar.trailingAnchor.constraint(equalTo: view.trailingAnchor),
            topBar.heightAnchor.constraint(equalToConstant: 48),

            flashButton.leadingAnchor.constraint(equalTo: topBar.leadingAnchor, constant: 12),
            flashButton.centerYAnchor.constraint(equalTo: topBar.centerYAnchor),
            flashButton.widthAnchor.constraint(equalToConstant: 44),
            flashButton.heightAnchor.constraint(equalToConstant: 44),
            aspectButton.leadingAnchor.constraint(equalTo: flashButton.trailingAnchor, constant: 4),
            aspectButton.centerYAnchor.constraint(equalTo: topBar.centerYAnchor),
            doneButton.trailingAnchor.constraint(equalTo: topBar.trailingAnchor, constant: -16),
            doneButton.centerYAnchor.constraint(equalTo: topBar.centerYAnchor),
            destinationPill.centerXAnchor.constraint(equalTo: topBar.centerXAnchor),
            destinationPill.centerYAnchor.constraint(equalTo: topBar.centerYAnchor),
            destinationPill.heightAnchor.constraint(equalToConstant: 30),
            destinationPill.leadingAnchor.constraint(greaterThanOrEqualTo: aspectButton.trailingAnchor, constant: 8),
            destinationPill.trailingAnchor.constraint(lessThanOrEqualTo: doneButton.leadingAnchor, constant: -8),
            timerLabel.heightAnchor.constraint(equalToConstant: 28),

            lockBadge.topAnchor.constraint(greaterThanOrEqualTo: previewView.topAnchor, constant: 12),
            lockBadge.topAnchor.constraint(greaterThanOrEqualTo: topBar.bottomAnchor, constant: 8),
            lockBadge.centerXAnchor.constraint(equalTo: previewView.centerXAnchor),

            // Dock: solid black, the same in Photo and Video.
            bottomBar.leadingAnchor.constraint(equalTo: view.leadingAnchor),
            bottomBar.trailingAnchor.constraint(equalTo: view.trailingAnchor),
            bottomBar.bottomAnchor.constraint(equalTo: view.bottomAnchor),
            bottomBar.topAnchor.constraint(equalTo: safe.bottomAnchor, constant: -76),

            modePill.centerXAnchor.constraint(equalTo: bottomBar.centerXAnchor),
            modePill.centerYAnchor.constraint(equalTo: safe.bottomAnchor, constant: -38),
            modePill.heightAnchor.constraint(equalToConstant: 40),
            thumbnailButton.leadingAnchor.constraint(equalTo: bottomBar.leadingAnchor, constant: 24),
            thumbnailButton.centerYAnchor.constraint(equalTo: modePill.centerYAnchor),
            thumbnailButton.widthAnchor.constraint(equalToConstant: 48),
            thumbnailButton.heightAnchor.constraint(equalToConstant: 48),
            flipButton.trailingAnchor.constraint(equalTo: bottomBar.trailingAnchor, constant: -24),
            flipButton.centerYAnchor.constraint(equalTo: modePill.centerYAnchor),
            flipButton.widthAnchor.constraint(equalToConstant: 48),
            flipButton.heightAnchor.constraint(equalToConstant: 48),

            // Shutter floats just above the dock; zoom stops sit above the shutter.
            shutterButton.centerXAnchor.constraint(equalTo: view.centerXAnchor),
            shutterButton.bottomAnchor.constraint(equalTo: bottomBar.topAnchor, constant: -14),
            shutterButton.widthAnchor.constraint(equalToConstant: 78),
            shutterButton.heightAnchor.constraint(equalToConstant: 78),
            zoomStack.centerXAnchor.constraint(equalTo: view.centerXAnchor),
            zoomStack.bottomAnchor.constraint(equalTo: shutterButton.topAnchor, constant: -14),
            zoomStack.heightAnchor.constraint(equalToConstant: 44),

            blackout.topAnchor.constraint(equalTo: previewView.topAnchor),
            blackout.leadingAnchor.constraint(equalTo: previewView.leadingAnchor),
            blackout.trailingAnchor.constraint(equalTo: previewView.trailingAnchor),
            blackout.bottomAnchor.constraint(equalTo: previewView.bottomAnchor),

            messageLabel.centerXAnchor.constraint(equalTo: view.centerXAnchor),
            messageLabel.centerYAnchor.constraint(equalTo: previewView.centerYAnchor),
            messageLabel.widthAnchor.constraint(lessThanOrEqualTo: view.widthAnchor, constant: -64)
        ])
        // Floating controls stay readable over any picture.
        [flashButton, aspectButton, doneButton, shutterButton, zoomStack].forEach {
            $0.layer.shadowColor = UIColor.black.cgColor
            $0.layer.shadowOpacity = 0.45
            $0.layer.shadowRadius = 4
            $0.layer.shadowOffset = .zero
        }
        // Recording timer: top center upright; sideways it turns and sits centered
        // on the edge that faces up, 16pt in from the screen edge (Apple Camera style).
        timerTopConstraints = [
            timerLabel.centerXAnchor.constraint(equalTo: topBar.centerXAnchor),
            timerLabel.centerYAnchor.constraint(equalTo: topBar.centerYAnchor)
        ]
        timerRightConstraints = [
            timerLabel.centerYAnchor.constraint(equalTo: previewView.centerYAnchor),
            timerLabel.centerXAnchor.constraint(equalTo: view.trailingAnchor, constant: -30)
        ]
        timerLeftConstraints = [
            timerLabel.centerYAnchor.constraint(equalTo: previewView.centerYAnchor),
            timerLabel.centerXAnchor.constraint(equalTo: view.leadingAnchor, constant: 30)
        ]
        NSLayoutConstraint.activate(timerTopConstraints)
        topBar.backgroundColor = .clear
        bottomBar.backgroundColor = .black
        updateModeControls()
        applyAspect(animated: false)
    }

    private func rebuildZoomButtons() {
        zoomButtons.forEach { $0.removeFromSuperview() }
        zoomButtons = zoomStops.enumerated().map { index, value in
            let button = UIButton(type: .custom)
            button.tag = index
            button.titleLabel?.font = .systemFont(ofSize: 14, weight: .semibold)
            button.layer.cornerRadius = 22
            button.translatesAutoresizingMaskIntoConstraints = false
            button.widthAnchor.constraint(equalToConstant: 44).isActive = true
            button.heightAnchor.constraint(equalToConstant: 44).isActive = true
            button.accessibilityLabel = "\(Self.zoomText(value))x zoom"
            button.addTarget(self, action: #selector(zoomButtonPressed(_:)), for: .touchUpInside)
            button.transform = CGAffineTransform(rotationAngle: iconAngle)
            zoomStack.addArrangedSubview(button)
            return button
        }
        zoomStack.isHidden = zoomStops.count < 2
    }

    private func updateZoomSelection(displayZoom: CGFloat) {
        // The stop at or just below the current zoom shows the live value, like the iPhone Camera.
        let activeIndex = zoomStops.lastIndex(where: { $0 <= displayZoom + 0.01 }) ?? 0
        for (index, button) in zoomButtons.enumerated() {
            let active = index == activeIndex
            let value = active ? displayZoom : zoomStops[index]
            let text = Self.zoomText(value)
            button.setTitle(active ? "\(text)×" : text, for: .normal)
            button.setTitleColor(active ? Self.cameraYellow : .white, for: .normal)
            button.backgroundColor = active ? UIColor(white: 0, alpha: 0.55) : .clear
            button.accessibilityTraits = active ? [.button, .selected] : [.button]
        }
    }

    private static func zoomText(_ value: CGFloat) -> String {
        let rounded = (value * 10).rounded() / 10
        if rounded < 1 { return String(format: ".%ld", Int((rounded * 10).rounded())) }
        return rounded == rounded.rounded() ? String(Int(rounded)) : String(format: "%.1f", rounded)
    }

    private func showMessage(_ text: String) {
        messageLabel.text = "  \(text)  "
        messageLabel.layer.removeAllAnimations()
        UIView.animate(withDuration: 0.2, animations: { self.messageLabel.alpha = 1 }, completion: { _ in
            UIView.animate(withDuration: 0.3, delay: 2.5, options: [], animations: { self.messageLabel.alpha = 0 })
        })
    }
}

extension FoundCameraViewController {
    /// Centered crop to a long:short ratio, keeping the photo's orientation and metadata.
    static func crop(_ data: Data, longOverShort ratio: CGFloat) -> Data? {
        guard let source = CGImageSourceCreateWithData(data as CFData, nil),
              let image = CGImageSourceCreateImageAtIndex(source, 0, nil) else { return nil }
        let width = CGFloat(image.width), height = CGFloat(image.height)
        let long = max(width, height), short = min(width, height)
        var newLong = long, newShort = short
        if long / short > ratio { newLong = (short * ratio).rounded() } else { newShort = (long / ratio).rounded() }
        let cropWidth = width >= height ? newLong : newShort
        let cropHeight = width >= height ? newShort : newLong
        let rect = CGRect(x: ((width - cropWidth) / 2).rounded(), y: ((height - cropHeight) / 2).rounded(),
                          width: cropWidth, height: cropHeight)
        guard let cropped = image.cropping(to: rect) else { return nil }
        let output = NSMutableData()
        guard let destination = CGImageDestinationCreateWithData(output, "public.jpeg" as CFString, 1, nil) else { return nil }
        var properties = (CGImageSourceCopyPropertiesAtIndex(source, 0, nil) as? [CFString: Any]) ?? [:]
        properties[kCGImageDestinationLossyCompressionQuality] = 0.93
        properties[kCGImagePropertyPixelWidth] = Int(cropWidth)
        properties[kCGImagePropertyPixelHeight] = Int(cropHeight)
        if var exif = properties[kCGImagePropertyExifDictionary] as? [CFString: Any] {
            exif[kCGImagePropertyExifPixelXDimension] = Int(cropWidth)
            exif[kCGImagePropertyExifPixelYDimension] = Int(cropHeight)
            properties[kCGImagePropertyExifDictionary] = exif
        }
        CGImageDestinationAddImage(destination, cropped, properties as CFDictionary)
        guard CGImageDestinationFinalize(destination) else { return nil }
        return output as Data
    }
}

private enum CaptureMode {
    case photo, video
}

private enum CameraAspect {
    case wide, standard, square   // 16:9, 4:3, 1:1

    var longOverShort: CGFloat {
        switch self {
        case .wide: return 16.0 / 9.0
        case .standard: return 4.0 / 3.0
        case .square: return 1
        }
    }
    var title: String {
        switch self {
        case .wide: return "16:9"
        case .standard: return "4:3"
        case .square: return "1:1"
        }
    }
    var spokenTitle: String {
        switch self {
        case .wide: return "16 by 9"
        case .standard: return "4 by 3"
        case .square: return "square"
        }
    }
    var next: CameraAspect {
        switch self {
        case .wide: return .standard
        case .standard: return .square
        case .square: return .wide
        }
    }
}

// MARK: - Supporting views

private final class PreviewView: UIView {
    override class var layerClass: AnyClass { AVCaptureVideoPreviewLayer.self }
    var previewLayer: AVCaptureVideoPreviewLayer {
        // swiftlint:disable:next force_cast
        layer as! AVCaptureVideoPreviewLayer
    }
}

/// A container whose empty space lets touches reach the viewfinder underneath.
private final class PassthroughView: UIView {
    override func hitTest(_ point: CGPoint, with event: UIEvent?) -> UIView? {
        let hit = super.hitTest(point, with: event)
        return hit === self ? nil : hit
    }
}

private final class PaddedLabel: UILabel {
    var insets = UIEdgeInsets(top: 4, left: 12, bottom: 4, right: 12)
    override func drawText(in rect: CGRect) { super.drawText(in: rect.inset(by: insets)) }
    override var intrinsicContentSize: CGSize {
        let size = super.intrinsicContentSize
        return CGSize(width: size.width + insets.left + insets.right, height: size.height + insets.top + insets.bottom)
    }
}

/// The white iPhone-style shutter: a ring with a disc that dips when pressed.
/// In video mode the disc is red and turns into a rounded square while recording.
private final class ShutterButton: UIControl {
    private let disc = UIView()
    private var recording = false

    var isVideoStyle = false {
        didSet {
            disc.backgroundColor = isVideoStyle ? UIColor(red: 1, green: 0.23, blue: 0.19, alpha: 1) : .white
            if !isVideoStyle { recording = false }
            setNeedsLayout()
        }
    }

    func setRecording(_ on: Bool) {
        recording = on && isVideoStyle
        setNeedsLayout()
        UIView.animate(withDuration: 0.2) { self.layoutIfNeeded() }
    }

    override init(frame: CGRect) {
        super.init(frame: frame)
        layer.borderColor = UIColor.white.cgColor
        layer.borderWidth = 4
        disc.backgroundColor = .white
        disc.isUserInteractionEnabled = false
        addSubview(disc)
        isAccessibilityElement = true
        accessibilityTraits = .button
    }

    required init?(coder: NSCoder) { fatalError("init(coder:) is not supported") }

    override func layoutSubviews() {
        super.layoutSubviews()
        layer.cornerRadius = bounds.width / 2
        // Bounds and center (not frame) so the pressed-down scale transform stays intact.
        let side = recording ? bounds.width * 0.4 : bounds.width - 16
        disc.bounds = CGRect(x: 0, y: 0, width: side, height: side)
        disc.center = CGPoint(x: bounds.midX, y: bounds.midY)
        disc.layer.cornerRadius = recording ? 6 : side / 2
    }

    override var isHighlighted: Bool {
        didSet {
            UIView.animate(withDuration: 0.1) {
                self.disc.transform = self.isHighlighted ? CGAffineTransform(scaleX: 0.88, y: 0.88) : .identity
            }
        }
    }
}

/// One delegate per photo, kept alive until the photo is processed.
private final class PhotoProcessor: NSObject, AVCapturePhotoCaptureDelegate {
    private let willCapture: () -> Void
    private let completion: (Result<Data, Error>) -> Void

    init(willCapture: @escaping () -> Void, completion: @escaping (Result<Data, Error>) -> Void) {
        self.willCapture = willCapture
        self.completion = completion
    }

    func photoOutput(_ output: AVCapturePhotoOutput, willCapturePhotoFor resolvedSettings: AVCaptureResolvedPhotoSettings) {
        willCapture()
    }

    func photoOutput(_ output: AVCapturePhotoOutput, didFinishProcessingPhoto photo: AVCapturePhoto, error: Error?) {
        if let error = error {
            completion(.failure(error))
        } else if let data = photo.fileDataRepresentation() {
            completion(.success(data))
        } else {
            completion(.failure(NSError(domain: "FoundCamera", code: 1)))
        }
    }
}

/// Recording delegate, kept alive by the camera until the file is finished.
private final class MovieRecorder: NSObject, AVCaptureFileOutputRecordingDelegate {
    private let didStart: () -> Void
    private let completion: (URL, Error?) -> Void

    init(didStart: @escaping () -> Void, completion: @escaping (URL, Error?) -> Void) {
        self.didStart = didStart
        self.completion = completion
    }

    func fileOutput(_ output: AVCaptureFileOutput, didStartRecordingTo fileURL: URL, from connections: [AVCaptureConnection]) {
        didStart()
    }

    func fileOutput(_ output: AVCaptureFileOutput, didFinishRecordingTo outputFileURL: URL, from connections: [AVCaptureConnection], error: Error?) {
        completion(outputFileURL, error)
    }
}
