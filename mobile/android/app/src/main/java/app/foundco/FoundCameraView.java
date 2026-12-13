package app.foundco;

import android.Manifest;
import android.annotation.SuppressLint;
import android.content.Context;
import android.content.pm.PackageManager;
import android.content.res.ColorStateList;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Color;
import android.graphics.Matrix;
import android.graphics.Outline;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.media.MediaMetadataRetriever;
import android.os.Handler;
import android.os.Looper;
import android.os.SystemClock;
import android.util.Log;
import android.util.Size;
import android.util.TypedValue;
import android.view.GestureDetector;
import android.view.Gravity;
import android.view.HapticFeedbackConstants;
import android.view.KeyEvent;
import android.view.MotionEvent;
import android.view.OrientationEventListener;
import android.view.ScaleGestureDetector;
import android.view.Surface;
import android.view.View;
import android.view.ViewOutlineProvider;
import android.view.Window;
import android.widget.FrameLayout;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.TextView;
import androidx.annotation.NonNull;
import androidx.appcompat.app.AppCompatActivity;
import androidx.camera.core.Camera;
import androidx.camera.core.CameraInfo;
import androidx.camera.core.CameraSelector;
import androidx.camera.core.DynamicRange;
import androidx.camera.core.FocusMeteringAction;
import androidx.camera.core.ImageCapture;
import androidx.camera.core.ImageCaptureException;
import androidx.camera.core.MeteringPoint;
import androidx.camera.core.Preview;
import androidx.camera.core.ZoomState;
import androidx.camera.core.resolutionselector.AspectRatioStrategy;
import androidx.camera.core.resolutionselector.ResolutionSelector;
import androidx.camera.core.resolutionselector.ResolutionStrategy;
import androidx.camera.lifecycle.ProcessCameraProvider;
import androidx.camera.video.FallbackStrategy;
import androidx.camera.video.FileOutputOptions;
import androidx.camera.video.PendingRecording;
import androidx.camera.video.Quality;
import androidx.camera.video.QualitySelector;
import androidx.camera.video.Recorder;
import androidx.camera.video.Recording;
import androidx.camera.video.VideoCapture;
import androidx.camera.video.VideoRecordEvent;
import androidx.camera.view.PreviewView;
import androidx.core.content.ContextCompat;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import androidx.exifinterface.media.ExifInterface;
import androidx.lifecycle.LiveData;
import androidx.lifecycle.Observer;
import com.getcapacitor.JSObject;
import com.google.common.util.concurrent.ListenableFuture;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.UUID;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;
import java.util.function.Consumer;

/**
 * Full-screen FoundCo camera for Android, laid out like the iPhone version
 * (mobile/ios/App/App/FoundCameraViewController.swift): flash, photo shape and the job name at
 * the top, the viewfinder in the saved shape, zoom stops above the shutter, then a black dock
 * with the thumbnail, VIDEO / PHOTO and flip. Built on Google's CameraX.
 *
 * <p>Photos are full-quality JPEGs (about 12 MP). Videos are 1080p MP4 (4K where the phone
 * supports it and it's chosen), with sound when the microphone is allowed, stopping just under
 * the upload limit. The camera sits on top of the dashboard inside the same screen, so the
 * dashboard keeps running and saves each capture as it arrives.
 */
final class FoundCameraView extends FrameLayout {

    interface Listener {
        void onPhoto(JSObject file);
        void onVideo(JSObject file);
        void onFinish(int count);
        void requestMicrophone(Consumer<Boolean> answer);
    }

    private static final String TAG = "FoundCamera";

    /** Videos stop just under the upload limit (Found storage takes 50 MB per file). */
    static final long MAX_VIDEO_BYTES = 48L * 1024 * 1024;

    static File captureDirectory(Context context) {
        File folder = new File(context.getCacheDir(), "FoundCamera");
        //noinspection ResultOfMethodCallIgnored
        folder.mkdirs();
        return folder;
    }

    private enum Mode {
        PHOTO,
        VIDEO
    }

    /** Photo shape, long side : short side. Opens at 16:9 every time, like the iPhone app. */
    private enum Aspect {
        WIDE(16f / 9f, "16:9", "16 by 9"),
        STANDARD(4f / 3f, "4:3", "4 by 3"),
        SQUARE(1f, "1:1", "square");

        final float longOverShort;
        final String title;
        final String spoken;

        Aspect(float longOverShort, String title, String spoken) {
            this.longOverShort = longOverShort;
            this.title = title;
            this.spoken = spoken;
        }

        Aspect next() {
            return this == WIDE ? STANDARD : this == STANDARD ? SQUARE : WIDE;
        }
    }

    // Apple Camera's yellow (#FFD60A), the same as the iPhone app.
    private static final int YELLOW = Color.rgb(255, 214, 10);
    private static final int RED = Color.rgb(255, 59, 48);
    private static final int SELECTED_SEGMENT = Color.argb(41, 255, 255, 255);

    private final AppCompatActivity activity;
    private final String destinationLabel;
    private final Listener listener;
    private final Handler handler = new Handler(Looper.getMainLooper());
    private final ExecutorService io = Executors.newSingleThreadExecutor();
    private final float density;

    // Camera state (main thread).
    private ProcessCameraProvider provider;
    private Camera camera;
    private ImageCapture imageCapture;
    private VideoCapture<Recorder> videoCapture;
    private Recording recording;
    private LiveData<ZoomState> zoomLive;
    private Observer<ZoomState> zoomObserver;
    private int lensFacing = CameraSelector.LENS_FACING_BACK;
    private Mode mode = Mode.PHOTO;
    private Aspect aspect = Aspect.WIDE;
    private int flashMode = ImageCapture.FLASH_MODE_AUTO;
    private boolean torchOn = false;
    private boolean hasFlashUnit = false;
    private boolean want4K = false;
    private boolean supports4K = false;
    private final List<Float> zoomStops = new ArrayList<>();
    private float zoomRatio = 1f;
    private float minZoom = 1f;
    private float maxZoom = 1f;
    private int captureCount = 0;
    private int pendingPhotos = 0;
    private int pendingVideos = 0;
    private boolean finished = false;
    private boolean released = false;
    private boolean isRecording = false;
    private boolean recordingBusy = false;
    private long recordingStart = 0;
    private boolean micMessageShown = false;
    private int rotation = Surface.ROTATION_0;
    private float iconAngle = 0;
    /** Timer home (top row) and the picture's vertical center, set in layoutControls(). */
    private int timerHomeCenterY = 0;
    private int previewCenterY = 0;
    private float timerTargetX = 0;
    private float timerTargetY = 0;
    private float timerTargetAngle = 0;
    private OrientationEventListener orientationListener;
    private int insetTop = 0;
    private int insetBottom = 0;
    private int cutoutTop = 0;

    // Views.
    private final FrameLayout previewFrame;
    private final PreviewView previewView;
    private final View blackout;
    private final View focusSquare;
    private final TextView lockBadge;
    private final TextView messageLabel;
    private final ImageView flashButton;
    private final TextView aspectButton;
    private final TextView destinationPill;
    private final TextView timerLabel;
    private final TextView doneButton;
    private final LinearLayout zoomRow;
    private final List<TextView> zoomButtons = new ArrayList<>();
    private final ShutterView shutterButton;
    private final View dock;
    private final LinearLayout modePill;
    private final TextView videoModeButton;
    private final TextView photoModeButton;
    private final ImageView thumbnailButton;
    private final ImageView flipButton;

    private final Runnable timerTick = new Runnable() {
        @Override
        public void run() {
            updateTimerLabel();
            handler.postDelayed(this, 500);
        }
    };
    private final Runnable hideMessage = this::fadeMessage;
    private final Runnable hideFocus = this::fadeFocus;

    private void fadeMessage() {
        messageLabel.animate().alpha(0f).setDuration(300).start();
    }

    private void fadeFocus() {
        focusSquare.animate().alpha(0f).setDuration(400).start();
    }

    @SuppressLint("ClickableViewAccessibility")
    FoundCameraView(AppCompatActivity activity, String destinationLabel, Listener listener) {
        super(activity);
        this.activity = activity;
        String trimmed = destinationLabel == null ? "" : destinationLabel.trim();
        this.destinationLabel = trimmed.isEmpty() ? null : trimmed;
        this.listener = listener;
        this.density = activity.getResources().getDisplayMetrics().density;
        setBackgroundColor(Color.BLACK);
        setClickable(true);
        setFocusable(true);

        // Viewfinder, in the saved shape. Its curtain hides camera changes.
        previewFrame = new FrameLayout(activity);
        previewFrame.setBackgroundColor(Color.BLACK);
        previewView = new PreviewView(activity);
        previewView.setScaleType(PreviewView.ScaleType.FILL_CENTER);
        previewFrame.addView(previewView, new LayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.MATCH_PARENT));
        blackout = new View(activity);
        blackout.setBackgroundColor(Color.BLACK);
        previewFrame.addView(blackout, new LayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.MATCH_PARENT));

        focusSquare = new View(activity);
        GradientDrawable focusBorder = new GradientDrawable();
        focusBorder.setStroke(dp(1.5f), YELLOW);
        focusSquare.setBackground(focusBorder);
        focusSquare.setAlpha(0f);
        previewFrame.addView(focusSquare, new LayoutParams(dp(76), dp(76)));

        lockBadge = label("AE/AF LOCK", 12, Color.BLACK, true);
        lockBadge.setBackground(rounded(YELLOW, dp(4)));
        lockBadge.setPadding(dp(8), dp(3), dp(8), dp(3));
        lockBadge.setVisibility(GONE);
        addView(lockBadge, new LayoutParams(LayoutParams.WRAP_CONTENT, LayoutParams.WRAP_CONTENT, Gravity.TOP | Gravity.CENTER_HORIZONTAL));

        messageLabel = label("", 15, Color.WHITE, true);
        messageLabel.setGravity(Gravity.CENTER);
        messageLabel.setBackground(rounded(Color.argb(179, 0, 0, 0), dp(10)));
        messageLabel.setPadding(dp(14), dp(10), dp(14), dp(10));
        messageLabel.setAlpha(0f);
        previewFrame.addView(messageLabel, new LayoutParams(LayoutParams.WRAP_CONTENT, LayoutParams.WRAP_CONTENT, Gravity.CENTER));

        addView(previewFrame, new LayoutParams(0, 0, Gravity.TOP | Gravity.LEFT));

        // Dock: solid black, the same in Photo and Video.
        dock = new View(activity);
        dock.setBackgroundColor(Color.BLACK);
        dock.setClickable(true);
        addView(dock, new LayoutParams(LayoutParams.MATCH_PARENT, dp(76), Gravity.BOTTOM));

        // Top controls float over the viewfinder: flash, shape (or HD / 4K), job name or timer, Done.
        flashButton = new ImageView(activity);
        flashButton.setPadding(dp(10), dp(10), dp(10), dp(10));
        flashButton.setOnClickListener(v -> flashPressed());
        addView(flashButton, new LayoutParams(dp(44), dp(44), Gravity.TOP | Gravity.LEFT));

        aspectButton = label("16:9", 13, Color.WHITE, true);
        aspectButton.setGravity(Gravity.CENTER);
        GradientDrawable aspectBorder = new GradientDrawable();
        aspectBorder.setCornerRadius(dp(6));
        aspectBorder.setStroke(dp(1.5f), Color.WHITE);
        aspectButton.setBackground(aspectBorder);
        aspectButton.setPadding(dp(7), 0, dp(7), 0);
        aspectButton.setMinWidth(dp(44));
        aspectButton.setOnClickListener(v -> aspectPressed());
        addView(aspectButton, new LayoutParams(LayoutParams.WRAP_CONTENT, dp(26), Gravity.TOP | Gravity.LEFT));

        // Only a job name is shown; with no job there is nothing to say.
        destinationPill = label(this.destinationLabel == null ? "" : this.destinationLabel, 14, Color.WHITE, true);
        destinationPill.setGravity(Gravity.CENTER);
        destinationPill.setSingleLine(true);
        destinationPill.setEllipsize(android.text.TextUtils.TruncateAt.END);
        destinationPill.setBackground(rounded(Color.argb(36, 255, 255, 255), dp(15)));
        destinationPill.setPadding(dp(12), 0, dp(12), 0);
        destinationPill.setVisibility(this.destinationLabel == null ? GONE : VISIBLE);
        addView(destinationPill, new LayoutParams(LayoutParams.WRAP_CONTENT, dp(30), Gravity.TOP | Gravity.CENTER_HORIZONTAL));

        timerLabel = label("00:00", 15, Color.WHITE, true);
        timerLabel.setTypeface(Typeface.create(Typeface.MONOSPACE, Typeface.BOLD));
        timerLabel.setGravity(Gravity.CENTER);
        timerLabel.setBackground(rounded(RED, dp(6)));
        timerLabel.setPadding(dp(10), 0, dp(10), 0);
        timerLabel.setVisibility(GONE);
        addView(timerLabel, new LayoutParams(LayoutParams.WRAP_CONTENT, dp(28), Gravity.TOP | Gravity.CENTER_HORIZONTAL));

        // White "Done" on a dark see-through pill, like the iPhone app.
        doneButton = label("Done", 17, Color.WHITE, true);
        doneButton.setGravity(Gravity.CENTER);
        doneButton.setBackground(rounded(Color.argb(115, 0, 0, 0), dp(16)));
        doneButton.setPadding(dp(14), 0, dp(14), 0);
        doneButton.setOnClickListener(v -> finish());
        addView(doneButton, new LayoutParams(LayoutParams.WRAP_CONTENT, dp(32), Gravity.TOP | Gravity.RIGHT));

        // Zoom stops float above the shutter; only the selected stop gets a dark circle.
        zoomRow = new LinearLayout(activity);
        zoomRow.setOrientation(LinearLayout.HORIZONTAL);
        zoomRow.setGravity(Gravity.CENTER);
        addView(zoomRow, new LayoutParams(LayoutParams.WRAP_CONTENT, dp(44), Gravity.TOP | Gravity.CENTER_HORIZONTAL));

        shutterButton = new ShutterView(activity);
        shutterButton.setContentDescription("Take photo");
        shutterButton.setOnClickListener(v -> shutterPressed());
        addView(shutterButton, new LayoutParams(dp(78), dp(78), Gravity.TOP | Gravity.CENTER_HORIZONTAL));

        // VIDEO / PHOTO in a rounded pill on the dock, in the iPhone Camera's order.
        modePill = new LinearLayout(activity);
        modePill.setOrientation(LinearLayout.HORIZONTAL);
        modePill.setPadding(dp(3), dp(3), dp(3), dp(3));
        modePill.setBackground(rounded(Color.argb(26, 255, 255, 255), dp(20)));
        videoModeButton = modeButton("VIDEO", () -> setMode(Mode.VIDEO));
        photoModeButton = modeButton("PHOTO", () -> setMode(Mode.PHOTO));
        LinearLayout.LayoutParams segment = new LinearLayout.LayoutParams(LayoutParams.WRAP_CONTENT, LayoutParams.MATCH_PARENT);
        modePill.addView(videoModeButton, segment);
        LinearLayout.LayoutParams second = new LinearLayout.LayoutParams(LayoutParams.WRAP_CONTENT, LayoutParams.MATCH_PARENT);
        second.leftMargin = dp(2);
        modePill.addView(photoModeButton, second);
        addView(modePill, new LayoutParams(LayoutParams.WRAP_CONTENT, dp(40), Gravity.BOTTOM | Gravity.CENTER_HORIZONTAL));

        thumbnailButton = new ImageView(activity);
        thumbnailButton.setScaleType(ImageView.ScaleType.CENTER_CROP);
        thumbnailButton.setOutlineProvider(OVAL);
        thumbnailButton.setClipToOutline(true);
        GradientDrawable ring = new GradientDrawable();
        ring.setShape(GradientDrawable.OVAL);
        ring.setStroke(dp(1.5f), Color.argb(204, 255, 255, 255));
        thumbnailButton.setForeground(ring);
        thumbnailButton.setVisibility(INVISIBLE);
        thumbnailButton.setContentDescription("Finish and review photos");
        thumbnailButton.setOnClickListener(v -> finish());
        addView(thumbnailButton, new LayoutParams(dp(48), dp(48), Gravity.BOTTOM | Gravity.LEFT));

        flipButton = new ImageView(activity);
        flipButton.setImageResource(R.drawable.ic_cam_flip);
        flipButton.setImageTintList(ColorStateList.valueOf(Color.WHITE));
        flipButton.setPadding(dp(12), dp(12), dp(12), dp(12));
        GradientDrawable flipBackground = new GradientDrawable();
        flipBackground.setShape(GradientDrawable.OVAL);
        flipBackground.setColor(Color.argb(36, 255, 255, 255));
        flipButton.setBackground(flipBackground);
        flipButton.setContentDescription("Switch camera");
        flipButton.setOnClickListener(v -> flipPressed());
        addView(flipButton, new LayoutParams(dp(48), dp(48), Gravity.BOTTOM | Gravity.RIGHT));

        // Viewfinder gestures: tap to focus, hold to lock, pinch to zoom, swipe between modes.
        GestureDetector gestures = new GestureDetector(activity, new GestureDetector.SimpleOnGestureListener() {
            @Override
            public boolean onDown(@NonNull MotionEvent e) {
                return true;
            }

            @Override
            public boolean onSingleTapUp(@NonNull MotionEvent e) {
                focus(e.getX(), e.getY(), false);
                return true;
            }

            @Override
            public void onLongPress(@NonNull MotionEvent e) {
                focus(e.getX(), e.getY(), true);
                previewFrame.performHapticFeedback(HapticFeedbackConstants.LONG_PRESS);
            }

            @Override
            public boolean onFling(MotionEvent e1, @NonNull MotionEvent e2, float velocityX, float velocityY) {
                if (Math.abs(velocityX) < dp(500) || Math.abs(velocityX) < Math.abs(velocityY) * 1.5f) return false;
                setMode(velocityX > 0 ? Mode.VIDEO : Mode.PHOTO);
                return true;
            }
        });
        ScaleGestureDetector pinch = new ScaleGestureDetector(activity, new ScaleGestureDetector.SimpleOnScaleGestureListener() {
            @Override
            public boolean onScale(@NonNull ScaleGestureDetector detector) {
                setZoom(zoomRatio * detector.getScaleFactor());
                return true;
            }
        });
        previewFrame.setOnTouchListener((v, event) -> {
            pinch.onTouchEvent(event);
            if (!pinch.isInProgress()) gestures.onTouchEvent(event);
            return true;
        });

        // Floating controls stay readable over any picture.
        for (TextView view : new TextView[] { aspectButton, destinationPill }) {
            view.setShadowLayer(dp(4), 0, 0, Color.argb(160, 0, 0, 0));
        }

        ViewCompat.setOnApplyWindowInsetsListener(this, (view, insets) -> {
            readInsets(insets);
            layoutControls();
            return insets;
        });
        addOnLayoutChangeListener((v, l, t, r, b, ol, ot, or, ob) -> {
            if (r - l != or - ol || b - t != ob - ot) layoutControls();
        });

        updateModeControls();
        setRecordingUI(false);
    }

    // MARK: Lifecycle

    void start() {
        // Full screen like the iPhone Camera: the status bar hides while the camera is open.
        Window window = activity.getWindow();
        WindowInsetsControllerCompat bars = WindowCompat.getInsetsController(window, window.getDecorView());
        bars.setSystemBarsBehavior(WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
        bars.hide(WindowInsetsCompat.Type.statusBars());
        ViewCompat.requestApplyInsets(this);
        startOrientationUpdates();

        ListenableFuture<ProcessCameraProvider> future = ProcessCameraProvider.getInstance(activity);
        future.addListener(() -> {
            if (released) return;
            try {
                provider = future.get();
                bind();
            } catch (Exception error) {
                Log.w(TAG, "Camera provider unavailable", error);
                showMessage("This phone's camera isn't available right now.");
            }
        }, ContextCompat.getMainExecutor(activity));
    }

    /** Closes the camera hardware and puts the status bar back. Safe to call more than once. */
    void release() {
        if (released) return;
        released = true;
        handler.removeCallbacksAndMessages(null);
        if (orientationListener != null) orientationListener.disable();
        if (recording != null) {
            recording.close();
            recording = null;
        }
        if (zoomLive != null && zoomObserver != null) zoomLive.removeObserver(zoomObserver);
        if (provider != null) provider.unbindAll();
        io.shutdown();
        Window window = activity.getWindow();
        WindowCompat.getInsetsController(window, window.getDecorView()).show(WindowInsetsCompat.Type.statusBars());
    }

    /** Volume buttons take the picture (or start and stop a video), like the iPhone Camera. */
    boolean handleVolumeKey(KeyEvent event) {
        int code = event.getKeyCode();
        if (code != KeyEvent.KEYCODE_VOLUME_UP && code != KeyEvent.KEYCODE_VOLUME_DOWN) return false;
        if (event.getAction() == KeyEvent.ACTION_UP && !finished) shutterPressed();
        return true;
    }

    // MARK: Session

    private void bind() {
        if (provider == null || released) return;
        CameraSelector selector = new CameraSelector.Builder().requireLensFacing(lensFacing).build();
        List<CameraInfo> matching;
        try {
            matching = selector.filter(provider.getAvailableCameraInfos());
        } catch (RuntimeException error) {
            matching = new ArrayList<>();
        }
        if (matching.isEmpty()) {
            int other = lensFacing == CameraSelector.LENS_FACING_BACK ? CameraSelector.LENS_FACING_FRONT : CameraSelector.LENS_FACING_BACK;
            CameraSelector otherSelector = new CameraSelector.Builder().requireLensFacing(other).build();
            try {
                if (!otherSelector.filter(provider.getAvailableCameraInfos()).isEmpty()) {
                    lensFacing = other;
                    bind();
                    return;
                }
            } catch (RuntimeException ignored) {}
            configurationFailed();
            return;
        }
        CameraInfo info = matching.get(0);

        if (zoomLive != null && zoomObserver != null) zoomLive.removeObserver(zoomObserver);
        provider.unbindAll();
        imageCapture = null;
        videoCapture = null;

        Preview preview = new Preview.Builder()
            .setResolutionSelector(
                new ResolutionSelector.Builder()
                    .setAspectRatioStrategy(
                        mode == Mode.VIDEO
                            ? AspectRatioStrategy.RATIO_16_9_FALLBACK_AUTO_STRATEGY
                            : AspectRatioStrategy.RATIO_4_3_FALLBACK_AUTO_STRATEGY
                    )
                    .build()
            )
            .build();
        preview.setSurfaceProvider(previewView.getSurfaceProvider());

        try {
            if (mode == Mode.PHOTO) {
                // The sensor's full 4:3 frame, capped near 12 MP like the iPhone Camera.
                ResolutionSelector photoSize = new ResolutionSelector.Builder()
                    .setAspectRatioStrategy(AspectRatioStrategy.RATIO_4_3_FALLBACK_AUTO_STRATEGY)
                    .setResolutionStrategy(
                        new ResolutionStrategy(new Size(4032, 3024), ResolutionStrategy.FALLBACK_RULE_CLOSEST_LOWER_THEN_HIGHER)
                    )
                    .build();
                imageCapture = new ImageCapture.Builder()
                    .setCaptureMode(ImageCapture.CAPTURE_MODE_MAXIMIZE_QUALITY)
                    .setFlashMode(flashMode)
                    .setResolutionSelector(photoSize)
                    .setJpegQuality(95)
                    .setTargetRotation(rotation)
                    .build();
                camera = provider.bindToLifecycle(activity, selector, preview, imageCapture);
            } else {
                supports4K = false;
                try {
                    supports4K = Recorder.getVideoCapabilities(info).getSupportedQualities(DynamicRange.SDR).contains(Quality.UHD);
                } catch (RuntimeException ignored) {}
                boolean use4K = want4K && supports4K;
                want4K = use4K;
                QualitySelector quality = QualitySelector.from(
                    use4K ? Quality.UHD : Quality.FHD,
                    FallbackStrategy.lowerQualityOrHigherThan(use4K ? Quality.UHD : Quality.FHD)
                );
                // A bitrate that keeps about a minute of 1080p under the upload limit.
                Recorder recorder = new Recorder.Builder()
                    .setQualitySelector(quality)
                    .setTargetVideoEncodingBitRate(use4K ? 24_000_000 : 8_000_000)
                    .build();
                videoCapture = new VideoCapture.Builder<>(recorder).setTargetRotation(rotation).build();
                camera = provider.bindToLifecycle(activity, selector, preview, videoCapture);
            }
        } catch (RuntimeException error) {
            Log.w(TAG, "Camera configuration failed", error);
            configurationFailed();
            return;
        }

        CameraInfo bound = camera.getCameraInfo();
        hasFlashUnit = bound.hasFlashUnit();
        if (!hasFlashUnit) torchOn = false;
        if (mode == Mode.VIDEO && torchOn) camera.getCameraControl().enableTorch(true);
        flashButton.setVisibility(hasFlashUnit ? VISIBLE : INVISIBLE);

        // Zoom stops the way the iPhone Camera shows them: .5 when the phone lets apps use its
        // ultra-wide lens, 1, and 2 on the back camera.
        zoomStops.clear();
        zoomButtons.clear();
        zoomRow.removeAllViews();
        zoomRatio = 1f;
        zoomLive = bound.getZoomState();
        zoomObserver = state -> {
            if (state == null) return;
            boolean first = zoomStops.isEmpty();
            minZoom = state.getMinZoomRatio();
            maxZoom = state.getMaxZoomRatio();
            if (first) {
                if (minZoom < 0.95f) zoomStops.add(Math.round(minZoom * 10f) / 10f);
                zoomStops.add(1f);
                if (lensFacing == CameraSelector.LENS_FACING_BACK && maxZoom >= 2f) zoomStops.add(2f);
                rebuildZoomButtons();
                setZoom(1f);
            }
        };
        zoomLive.observe(activity, zoomObserver);

        flipButton.setEnabled(!isRecording && !recordingBusy);
        updateModeControls();
        hideLock();
        blackout.animate().alpha(0f).setDuration(250).start();
    }

    /** Lets the owner try again instead of leaving a black screen. */
    private void configurationFailed() {
        flipButton.setEnabled(!isRecording && !recordingBusy);
        blackout.animate().alpha(0f).setDuration(250).start();
        showMessage("This phone's camera isn't available right now.");
    }

    // MARK: Capture

    private void shutterPressed() {
        if (mode == Mode.VIDEO) toggleRecording();
        else capturePhoto();
    }

    private void capturePhoto() {
        ImageCapture capture = imageCapture;
        if (finished || released || mode != Mode.PHOTO || capture == null || !shutterButton.isEnabled()) return;
        shutterButton.performHapticFeedback(HapticFeedbackConstants.VIRTUAL_KEY);
        flashShutter();
        File raw = new File(captureDirectory(getContext()), "photo-" + UUID.randomUUID() + ".jpg");
        ImageCapture.Metadata metadata = new ImageCapture.Metadata();
        // Save selfies unmirrored, like the iPhone Camera's default.
        metadata.setReversedHorizontal(false);
        ImageCapture.OutputFileOptions options = new ImageCapture.OutputFileOptions.Builder(raw).setMetadata(metadata).build();
        capture.setTargetRotation(rotation);
        Aspect shape = aspect;
        pendingPhotos++;
        capture.takePicture(options, io, new ImageCapture.OnImageSavedCallback() {
            @Override
            public void onImageSaved(@NonNull ImageCapture.OutputFileResults results) {
                Bitmap[] thumbnail = new Bitmap[1];
                JSObject file = finishPhoto(raw, shape, thumbnail);
                handler.post(() -> {
                    pendingPhotos--;
                    if (file == null) {
                        showMessage("That photo didn't save. Check your phone's storage and try again.");
                        return;
                    }
                    delivered(thumbnail[0]);
                    Log.i(TAG, "photo saved " + file.optInt("width") + "x" + file.optInt("height") + " " + file.optLong("size") + " bytes");
                    listener.onPhoto(file);
                });
            }

            @Override
            public void onError(@NonNull ImageCaptureException error) {
                Log.w(TAG, "Photo failed", error);
                //noinspection ResultOfMethodCallIgnored
                raw.delete();
                handler.post(() -> {
                    pendingPhotos--;
                    showMessage("That photo didn't save. Try again.");
                });
            }
        });
    }

    /**
     * Background thread. The sensor captures 4:3; other shapes are a centered crop, like the
     * iPhone Camera. The picture keeps its EXIF orientation (how the phone was held).
     */
    private JSObject finishPhoto(File raw, Aspect shape, Bitmap[] thumbnail) {
        try {
            ExifInterface exif = new ExifInterface(raw.getAbsolutePath());
            int orientation = exif.getAttributeInt(ExifInterface.TAG_ORIENTATION, ExifInterface.ORIENTATION_NORMAL);
            File result = raw;
            if (shape != Aspect.STANDARD) {
                File cropped = crop(raw, shape.longOverShort, exif);
                if (cropped != null) {
                    //noinspection ResultOfMethodCallIgnored
                    raw.delete();
                    result = cropped;
                }
            }
            BitmapFactory.Options bounds = new BitmapFactory.Options();
            bounds.inJustDecodeBounds = true;
            BitmapFactory.decodeFile(result.getAbsolutePath(), bounds);
            boolean turned = isQuarterTurn(orientation);
            JSObject file = new JSObject();
            file.put("path", result.getAbsolutePath());
            file.put("fileName", result.getName());
            file.put("mimeType", "image/jpeg");
            file.put("size", result.length());
            if (bounds.outWidth > 0) {
                file.put("width", turned ? bounds.outHeight : bounds.outWidth);
                file.put("height", turned ? bounds.outWidth : bounds.outHeight);
            }
            thumbnail[0] = smallImage(result, bounds, orientation);
            return file;
        } catch (IOException | RuntimeException | OutOfMemoryError error) {
            Log.w(TAG, "Photo could not be prepared", error);
            if (raw.isFile() && raw.length() > 0) {
                // Hand over the original rather than losing the photo.
                JSObject file = new JSObject();
                file.put("path", raw.getAbsolutePath());
                file.put("fileName", raw.getName());
                file.put("mimeType", "image/jpeg");
                file.put("size", raw.length());
                return file;
            }
            return null;
        }
    }

    /** Centered crop to a long:short ratio, keeping orientation, date and camera details. */
    private static File crop(File raw, float ratio, ExifInterface source) {
        Bitmap image = BitmapFactory.decodeFile(raw.getAbsolutePath());
        if (image == null) return null;
        int width = image.getWidth();
        int height = image.getHeight();
        float longSide = Math.max(width, height);
        float shortSide = Math.min(width, height);
        float newLong = longSide;
        float newShort = shortSide;
        if (longSide / shortSide > ratio) newLong = Math.round(shortSide * ratio);
        else newShort = Math.round(longSide / ratio);
        int cropWidth = (int) (width >= height ? newLong : newShort);
        int cropHeight = (int) (width >= height ? newShort : newLong);
        Bitmap cropped = Bitmap.createBitmap(image, (width - cropWidth) / 2, (height - cropHeight) / 2, cropWidth, cropHeight);
        File out = new File(raw.getParentFile(), raw.getName().replace(".jpg", "-c.jpg"));
        try (FileOutputStream stream = new FileOutputStream(out)) {
            if (!cropped.compress(Bitmap.CompressFormat.JPEG, 93, stream)) return null;
        } catch (IOException error) {
            //noinspection ResultOfMethodCallIgnored
            out.delete();
            return null;
        } finally {
            if (cropped != image) cropped.recycle();
            image.recycle();
        }
        try {
            ExifInterface target = new ExifInterface(out.getAbsolutePath());
            String[] kept = {
                ExifInterface.TAG_ORIENTATION,
                ExifInterface.TAG_DATETIME,
                ExifInterface.TAG_DATETIME_ORIGINAL,
                ExifInterface.TAG_DATETIME_DIGITIZED,
                ExifInterface.TAG_OFFSET_TIME_ORIGINAL,
                ExifInterface.TAG_MAKE,
                ExifInterface.TAG_MODEL,
                ExifInterface.TAG_FOCAL_LENGTH,
                ExifInterface.TAG_F_NUMBER,
                ExifInterface.TAG_EXPOSURE_TIME,
                ExifInterface.TAG_PHOTOGRAPHIC_SENSITIVITY,
                ExifInterface.TAG_FLASH
            };
            for (String tag : kept) {
                String value = source.getAttribute(tag);
                if (value != null) target.setAttribute(tag, value);
            }
            target.saveAttributes();
        } catch (IOException ignored) {
            // The crop is still a good photo.
        }
        return out;
    }

    private static boolean isQuarterTurn(int orientation) {
        return (
            orientation == ExifInterface.ORIENTATION_ROTATE_90 ||
            orientation == ExifInterface.ORIENTATION_ROTATE_270 ||
            orientation == ExifInterface.ORIENTATION_TRANSPOSE ||
            orientation == ExifInterface.ORIENTATION_TRANSVERSE
        );
    }

    private static int degrees(int orientation) {
        switch (orientation) {
            case ExifInterface.ORIENTATION_ROTATE_90:
            case ExifInterface.ORIENTATION_TRANSPOSE:
                return 90;
            case ExifInterface.ORIENTATION_ROTATE_180:
            case ExifInterface.ORIENTATION_FLIP_VERTICAL:
                return 180;
            case ExifInterface.ORIENTATION_ROTATE_270:
            case ExifInterface.ORIENTATION_TRANSVERSE:
                return 270;
            default:
                return 0;
        }
    }

    private static Bitmap smallImage(File file, BitmapFactory.Options bounds, int orientation) {
        int sample = 1;
        int longest = Math.max(bounds.outWidth, bounds.outHeight);
        while (longest / (sample * 2) >= 160) sample *= 2;
        BitmapFactory.Options options = new BitmapFactory.Options();
        options.inSampleSize = sample;
        Bitmap small = BitmapFactory.decodeFile(file.getAbsolutePath(), options);
        return turned(small, degrees(orientation));
    }

    private static Bitmap turned(Bitmap image, int degrees) {
        if (image == null || degrees == 0) return image;
        Matrix matrix = new Matrix();
        matrix.postRotate(degrees);
        return Bitmap.createBitmap(image, 0, 0, image.getWidth(), image.getHeight(), matrix, true);
    }

    private void delivered(Bitmap thumbnail) {
        captureCount++;
        if (thumbnail != null) {
            thumbnailButton.setImageBitmap(thumbnail);
            thumbnailButton.setVisibility(VISIBLE);
        }
    }

    private void flashShutter() {
        View flash = new View(getContext());
        flash.setBackgroundColor(Color.BLACK);
        previewFrame.addView(flash, 1, new LayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.MATCH_PARENT));
        flash.animate().alpha(0f).setDuration(180).withEndAction(() -> previewFrame.removeView(flash)).start();
    }

    // MARK: Video recording

    private void toggleRecording() {
        if (finished || released || mode != Mode.VIDEO || recordingBusy) return;
        if (isRecording) stopRecording();
        else startRecording();
    }

    private void startRecording() {
        VideoCapture<Recorder> capture = videoCapture;
        if (capture == null) {
            showMessage("The video camera isn't ready yet. Try again.");
            return;
        }
        recordingBusy = true;
        shutterButton.performHapticFeedback(HapticFeedbackConstants.VIRTUAL_KEY);
        setRecordingUI(true);
        File file = new File(captureDirectory(getContext()), "video-" + UUID.randomUUID() + ".mp4");
        capture.setTargetRotation(rotation);
        FileOutputOptions options = new FileOutputOptions.Builder(file).setFileSizeLimit(MAX_VIDEO_BYTES).build();
        try {
            PendingRecording pending = capture.getOutput().prepareRecording(getContext(), options);
            if (ContextCompat.checkSelfPermission(getContext(), Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED) {
                pending = pending.withAudioEnabled();
            }
            recording = pending.start(ContextCompat.getMainExecutor(getContext()), event -> {
                if (event instanceof VideoRecordEvent.Start) {
                    recordingDidStart();
                } else if (event instanceof VideoRecordEvent.Finalize) {
                    recordingDidFinish(file, (VideoRecordEvent.Finalize) event);
                }
            });
        } catch (RuntimeException error) {
            Log.w(TAG, "Recording could not start", error);
            recording = null;
            recordingBusy = false;
            setRecordingUI(false);
            showMessage("The video camera isn't ready yet. Try again.");
        }
    }

    private void recordingDidStart() {
        if (isRecording) return;
        isRecording = true;
        recordingBusy = false;
        recordingStart = SystemClock.elapsedRealtime();
        updateTimerLabel();
        timerLabel.setVisibility(VISIBLE);
        handler.removeCallbacks(timerTick);
        handler.postDelayed(timerTick, 500);
        // Closing was asked for while the recording was still starting: stop it now.
        if (finished) stopRecording();
    }

    private void stopRecording() {
        if (!isRecording || recordingBusy) return;
        recordingBusy = true;
        shutterButton.performHapticFeedback(HapticFeedbackConstants.VIRTUAL_KEY);
        shutterButton.setEnabled(false);
        Recording active = recording;
        if (active != null) {
            active.stop();
        } else {
            isRecording = false;
            recordingBusy = false;
            stopTimer();
            setRecordingUI(false);
        }
    }

    private void recordingDidFinish(File file, VideoRecordEvent.Finalize event) {
        isRecording = false;
        recordingBusy = false;
        recording = null;
        stopTimer();
        setRecordingUI(false);
        int error = event.getError();
        // Stopped by the size limit, a phone call or leaving the app still leaves a good file.
        boolean saved =
            error == VideoRecordEvent.Finalize.ERROR_NONE ||
            error == VideoRecordEvent.Finalize.ERROR_FILE_SIZE_LIMIT_REACHED ||
            error == VideoRecordEvent.Finalize.ERROR_SOURCE_INACTIVE ||
            error == VideoRecordEvent.Finalize.ERROR_DURATION_LIMIT_REACHED ||
            error == VideoRecordEvent.Finalize.ERROR_INSUFFICIENT_STORAGE;
        if (!saved || !file.isFile() || file.length() == 0) {
            Log.w(TAG, "Video failed, error " + error, event.getCause());
            //noinspection ResultOfMethodCallIgnored
            file.delete();
            showMessage("That video didn't save. Try again.");
            return;
        }
        if (error == VideoRecordEvent.Finalize.ERROR_FILE_SIZE_LIMIT_REACHED) {
            showMessage("Videos stop at the upload size limit. This one was saved.");
        }
        pendingVideos++;
        if (io.isShutdown()) {
            pendingVideos--;
            return;
        }
        io.execute(() -> handOffVideo(file));
    }

    /** Background thread. Reads the finished video's details and thumbnail, then hands it to the website. */
    private void handOffVideo(File file) {
        JSObject info = new JSObject();
        info.put("path", file.getAbsolutePath());
        info.put("fileName", file.getName());
        info.put("mimeType", "video/mp4");
        info.put("size", file.length());
        Bitmap thumbnail = null;
        MediaMetadataRetriever retriever = new MediaMetadataRetriever();
        try {
            retriever.setDataSource(file.getAbsolutePath());
            String duration = retriever.extractMetadata(MediaMetadataRetriever.METADATA_KEY_DURATION);
            if (duration != null) info.put("duration", Long.parseLong(duration) / 1000.0);
            String w = retriever.extractMetadata(MediaMetadataRetriever.METADATA_KEY_VIDEO_WIDTH);
            String h = retriever.extractMetadata(MediaMetadataRetriever.METADATA_KEY_VIDEO_HEIGHT);
            String turn = retriever.extractMetadata(MediaMetadataRetriever.METADATA_KEY_VIDEO_ROTATION);
            if (w != null && h != null) {
                boolean sideways = turn != null && (Integer.parseInt(turn) % 180) != 0;
                info.put("width", Integer.parseInt(sideways ? h : w));
                info.put("height", Integer.parseInt(sideways ? w : h));
            }
            Bitmap frame = retriever.getFrameAtTime(0);
            if (frame != null) {
                float scale = 160f / Math.max(frame.getWidth(), frame.getHeight());
                thumbnail = scale < 1
                    ? Bitmap.createScaledBitmap(frame, Math.round(frame.getWidth() * scale), Math.round(frame.getHeight() * scale), true)
                    : frame;
            }
        } catch (RuntimeException ignored) {
            // The details are optional; the video itself is fine.
        } finally {
            try {
                retriever.release();
            } catch (IOException | RuntimeException ignored) {}
        }
        Bitmap shown = thumbnail;
        handler.post(() -> {
            pendingVideos--;
            delivered(shown);
            Log.i(TAG, "video saved " + info.optInt("width") + "x" + info.optInt("height") + " " + info.optLong("size") + " bytes");
            listener.onVideo(info);
        });
    }

    private void updateTimerLabel() {
        long elapsed = recordingStart == 0 ? 0 : (SystemClock.elapsedRealtime() - recordingStart) / 1000;
        timerLabel.setText(String.format(Locale.US, "%02d:%02d", elapsed / 60, elapsed % 60));
    }

    private void stopTimer() {
        handler.removeCallbacks(timerTick);
        recordingStart = 0;
        timerLabel.setVisibility(GONE);
    }

    /** While recording only the shutter, zoom and light stay active, like the iPhone Camera. */
    private void setRecordingUI(boolean recordingNow) {
        shutterButton.setRecording(recordingNow);
        shutterButton.setEnabled(true);
        shutterButton.setContentDescription(mode == Mode.VIDEO ? (recordingNow ? "Stop recording" : "Record video") : "Take photo");
        for (View view : new View[] { photoModeButton, videoModeButton, aspectButton, doneButton, thumbnailButton, flipButton }) {
            view.setEnabled(!recordingNow);
        }
        for (View view : new View[] { modePill, aspectButton, doneButton }) {
            view.animate().alpha(recordingNow ? 0f : 1f).setDuration(200).start();
        }
        thumbnailButton.animate().alpha(recordingNow ? 0.35f : 1f).setDuration(200).start();
        flipButton.animate().alpha(recordingNow ? 0.35f : 1f).setDuration(200).start();
        destinationPill.setVisibility(recordingNow || destinationLabel == null ? GONE : VISIBLE);
        if (!recordingNow) timerLabel.setVisibility(GONE);
    }

    // MARK: Modes

    private void setMode(Mode next) {
        if (next == mode || finished || isRecording || recordingBusy) return;
        modePill.performHapticFeedback(HapticFeedbackConstants.CLOCK_TICK);
        mode = next;
        Log.i(TAG, "mode " + (next == Mode.VIDEO ? "video" : "photo"));
        if (next == Mode.PHOTO && torchOn) {
            torchOn = false;
            if (camera != null) camera.getCameraControl().enableTorch(false);
        }
        updateModeControls();
        layoutControls();
        flipButton.setEnabled(false);
        blackout.animate().alpha(1f).setDuration(150).start();
        if (next == Mode.VIDEO) {
            listener.requestMicrophone(allowed -> {
                if (!allowed && !micMessageShown) {
                    micMessageShown = true;
                    showMessage("The microphone is off, so videos record without sound. Turn it on in Settings > Apps > FoundCo > Permissions.");
                }
                if (mode == Mode.VIDEO) bind();
            });
        } else {
            bind();
        }
    }

    private void updateModeControls() {
        boolean video = mode == Mode.VIDEO;
        photoModeButton.setTextColor(video ? Color.WHITE : YELLOW);
        videoModeButton.setTextColor(video ? YELLOW : Color.WHITE);
        photoModeButton.setBackground(video ? null : rounded(SELECTED_SEGMENT, dp(17)));
        videoModeButton.setBackground(video ? rounded(SELECTED_SEGMENT, dp(17)) : null);
        photoModeButton.setSelected(!video);
        videoModeButton.setSelected(video);
        shutterButton.setVideoStyle(video);
        shutterButton.setContentDescription(video ? (isRecording ? "Stop recording" : "Record video") : "Take photo");
        updateAspectButton();
        updateFlashButton();
    }

    // MARK: Finish

    void finish() {
        if (finished) return;
        finished = true;
        if (isRecording) stopRecording();
        // Let photos and videos still being processed land before closing.
        waitForPending(0);
    }

    private void waitForPending(int attempt) {
        boolean pending = pendingPhotos > 0 || pendingVideos > 0 || recordingBusy || isRecording;
        if (pending && attempt < 80) {
            handler.postDelayed(() -> waitForPending(attempt + 1), 150);
            return;
        }
        Log.i(TAG, "finished count=" + captureCount);
        animate().alpha(0f).setDuration(200).withEndAction(() -> listener.onFinish(captureCount)).start();
    }

    // MARK: Controls

    private void flipPressed() {
        if (!flipButton.isEnabled() || isRecording || recordingBusy) return;
        flipButton.setEnabled(false);
        flipButton.performHapticFeedback(HapticFeedbackConstants.CLOCK_TICK);
        blackout.animate().alpha(1f).setDuration(150).start();
        lensFacing = lensFacing == CameraSelector.LENS_FACING_BACK ? CameraSelector.LENS_FACING_FRONT : CameraSelector.LENS_FACING_BACK;
        handler.postDelayed(this::bind, 150);
    }

    private void flashPressed() {
        flashButton.performHapticFeedback(HapticFeedbackConstants.CLOCK_TICK);
        if (mode == Mode.VIDEO) {
            torchOn = !torchOn;
            if (camera != null && hasFlashUnit) camera.getCameraControl().enableTorch(torchOn);
        } else {
            flashMode = flashMode == ImageCapture.FLASH_MODE_AUTO
                ? ImageCapture.FLASH_MODE_ON
                : flashMode == ImageCapture.FLASH_MODE_ON ? ImageCapture.FLASH_MODE_OFF : ImageCapture.FLASH_MODE_AUTO;
            if (imageCapture != null) imageCapture.setFlashMode(flashMode);
        }
        updateFlashButton();
    }

    private void updateFlashButton() {
        int icon;
        String label;
        boolean lit;
        if (mode == Mode.VIDEO) {
            icon = torchOn ? R.drawable.ic_cam_light_on : R.drawable.ic_cam_light_off;
            label = torchOn ? "Light on" : "Light off";
            lit = torchOn;
        } else if (flashMode == ImageCapture.FLASH_MODE_ON) {
            icon = R.drawable.ic_cam_flash_on;
            label = "Flash on";
            lit = true;
        } else if (flashMode == ImageCapture.FLASH_MODE_OFF) {
            icon = R.drawable.ic_cam_flash_off;
            label = "Flash off";
            lit = false;
        } else {
            icon = R.drawable.ic_cam_flash_auto;
            label = "Flash auto";
            lit = false;
        }
        flashButton.setImageResource(icon);
        flashButton.setImageTintList(ColorStateList.valueOf(lit ? YELLOW : Color.WHITE));
        flashButton.setContentDescription(label);
    }

    /** Photo mode: cycles 16:9 / 4:3 / 1:1. Video mode: switches HD and 4K where supported. */
    private void aspectPressed() {
        aspectButton.performHapticFeedback(HapticFeedbackConstants.CLOCK_TICK);
        if (mode == Mode.VIDEO) {
            if (!supports4K || isRecording || recordingBusy) return;
            want4K = !want4K;
            updateAspectButton();
            flipButton.setEnabled(false);
            blackout.animate().alpha(1f).setDuration(150).start();
            handler.postDelayed(this::bind, 150);
            return;
        }
        aspect = aspect.next();
        updateAspectButton();
        layoutControls();
    }

    private void updateAspectButton() {
        if (mode == Mode.VIDEO) {
            aspectButton.setText(want4K ? "4K" : "HD");
            aspectButton.setContentDescription(want4K ? "Video quality 4K" : "Video quality HD");
            aspectButton.setVisibility(supports4K ? VISIBLE : GONE);
        } else {
            aspectButton.setText(aspect.title);
            aspectButton.setContentDescription("Photo shape " + aspect.spoken);
            aspectButton.setVisibility(VISIBLE);
        }
    }

    private void setZoom(float requested) {
        float cap = Math.min(maxZoom, 15f);
        float ratio = Math.max(minZoom, Math.min(requested, Math.max(minZoom, cap)));
        zoomRatio = ratio;
        if (camera != null) camera.getCameraControl().setZoomRatio(ratio);
        updateZoomSelection(ratio);
    }

    private void rebuildZoomButtons() {
        zoomRow.removeAllViews();
        zoomButtons.clear();
        for (int i = 0; i < zoomStops.size(); i++) {
            float value = zoomStops.get(i);
            TextView button = label(zoomText(value), 14, Color.WHITE, true);
            button.setGravity(Gravity.CENTER);
            button.setContentDescription(zoomText(value) + "x zoom");
            button.setShadowLayer(dp(4), 0, 0, Color.argb(115, 0, 0, 0));
            button.setRotation(iconAngle);
            button.setOnClickListener(v -> {
                v.performHapticFeedback(HapticFeedbackConstants.CLOCK_TICK);
                setZoom(value);
            });
            LinearLayout.LayoutParams params = new LinearLayout.LayoutParams(dp(44), dp(44));
            if (i > 0) params.leftMargin = dp(2);
            zoomRow.addView(button, params);
            zoomButtons.add(button);
        }
        zoomRow.setVisibility(zoomStops.size() < 2 ? INVISIBLE : VISIBLE);
    }

    private void updateZoomSelection(float ratio) {
        // The stop at or just below the current zoom shows the live value, like the iPhone Camera.
        int active = 0;
        for (int i = 0; i < zoomStops.size(); i++) {
            if (zoomStops.get(i) <= ratio + 0.01f) active = i;
        }
        for (int i = 0; i < zoomButtons.size(); i++) {
            TextView button = zoomButtons.get(i);
            boolean selected = i == active;
            String text = zoomText(selected ? ratio : zoomStops.get(i));
            button.setText(selected ? text + "×" : text);
            button.setTextColor(selected ? YELLOW : Color.WHITE);
            button.setBackground(selected ? oval(Color.argb(140, 0, 0, 0)) : null);
            button.setSelected(selected);
        }
    }

    private static String zoomText(float value) {
        float rounded = Math.round(value * 10f) / 10f;
        if (rounded < 1f) return "." + Math.round(rounded * 10f);
        if (rounded == Math.round(rounded)) return String.valueOf(Math.round(rounded));
        return String.format(Locale.US, "%.1f", rounded);
    }

    private void focus(float x, float y, boolean lock) {
        if (camera == null) return;
        MeteringPoint point = previewView.getMeteringPointFactory().createPoint(x, y);
        FocusMeteringAction.Builder action = new FocusMeteringAction.Builder(
            point,
            FocusMeteringAction.FLAG_AF | FocusMeteringAction.FLAG_AE
        );
        if (lock) action.disableAutoCancel();
        else action.setAutoCancelDuration(4, TimeUnit.SECONDS);
        camera.getCameraControl().startFocusAndMetering(action.build());

        handler.removeCallbacks(hideFocus);
        focusSquare.animate().cancel();
        focusSquare.setX(x - dp(38));
        focusSquare.setY(y - dp(38));
        focusSquare.setAlpha(1f);
        focusSquare.setScaleX(1.35f);
        focusSquare.setScaleY(1.35f);
        focusSquare.animate().scaleX(1f).scaleY(1f).setDuration(250).start();
        if (!lock) handler.postDelayed(hideFocus, 1050);
        lockBadge.setVisibility(lock ? VISIBLE : GONE);
    }

    private void hideLock() {
        lockBadge.setVisibility(GONE);
        focusSquare.setAlpha(0f);
    }

    // MARK: Orientation (the app stays portrait; icons turn like the iPhone Camera)

    private void startOrientationUpdates() {
        orientationListener = new OrientationEventListener(getContext()) {
            @Override
            public void onOrientationChanged(int degrees) {
                if (degrees == ORIENTATION_UNKNOWN) return;
                int quarter = surfaceDegrees(rotation);
                int distance = Math.abs(((degrees - quarter + 540) % 360) - 180);
                if (distance < 55) return; // Stay put near the current position.
                int next;
                if (degrees >= 315 || degrees < 45) next = Surface.ROTATION_0;
                else if (degrees < 135) next = Surface.ROTATION_270;
                else if (degrees < 225) next = Surface.ROTATION_180;
                else next = Surface.ROTATION_90;
                if (next == rotation) return;
                rotation = next;
                if (imageCapture != null) imageCapture.setTargetRotation(next);
                if (videoCapture != null && !isRecording) videoCapture.setTargetRotation(next);
                rotateIcons();
            }
        };
        if (orientationListener.canDetectOrientation()) orientationListener.enable();
    }

    /** How far the phone is turned clockwise, for each target rotation. */
    private static int surfaceDegrees(int surfaceRotation) {
        switch (surfaceRotation) {
            case Surface.ROTATION_270:
                return 90;
            case Surface.ROTATION_180:
                return 180;
            case Surface.ROTATION_90:
                return 270;
            default:
                return 0;
        }
    }

    private void rotateIcons() {
        int turned = surfaceDegrees(rotation);
        float target = turned == 0 ? 0 : turned == 90 ? -90 : turned == 180 ? 180 : 90;
        iconAngle = target;
        List<View> views = new ArrayList<>();
        // Each turns in place around its own center; VIDEO | PHOTO stays flat.
        views.add(flashButton);
        views.add(aspectButton);
        views.add(doneButton);
        views.add(flipButton);
        views.add(thumbnailButton);
        views.addAll(zoomButtons);
        for (View view : views) {
            float current = view.getRotation();
            float delta = ((target - current + 540) % 360) - 180;
            view.animate().rotation(current + delta).setDuration(300).start();
        }
        positionTimer(true);
    }

    /**
     * Recording timer, like Apple Camera and the iPhone app: top center when upright; sideways it
     * turns with the phone and sits centered on the edge that faces up, 30dp in from the screen edge.
     */
    private void positionTimer(boolean animate) {
        int width = getWidth();
        if (width == 0) return;
        float dx = 0;
        float dy = 0;
        float angle = iconAngle;
        if (iconAngle == 90 || iconAngle == -90) {
            float targetX = iconAngle == 90 ? width - dp(30) : dp(30);
            dx = targetX - width / 2f;
            dy = previewCenterY - timerHomeCenterY;
        }
        if (!animate && dx == timerTargetX && dy == timerTargetY && angle == timerTargetAngle) return;
        timerTargetX = dx;
        timerTargetY = dy;
        timerTargetAngle = angle;
        if (animate) {
            float current = timerLabel.getRotation();
            float delta = ((angle - current + 540) % 360) - 180;
            timerLabel.animate().rotation(current + delta).translationX(dx).translationY(dy).setDuration(300).start();
        } else {
            timerLabel.animate().cancel();
            timerLabel.setRotation(angle);
            timerLabel.setTranslationX(dx);
            timerLabel.setTranslationY(dy);
        }
    }

    // MARK: Layout

    /** Places the viewfinder (in the saved shape) and the controls around the screen's safe area. */
    /** Status bar / notch and navigation bar space, even while the status bar is hidden. */
    private void readInsets(WindowInsetsCompat insets) {
        if (insets == null) return;
        Insets bars = insets.getInsetsIgnoringVisibility(
            WindowInsetsCompat.Type.systemBars() | WindowInsetsCompat.Type.displayCutout()
        );
        insetTop = bars.top;
        insetBottom = bars.bottom;
        // The status bar is hidden while the camera is open; only the camera hole still needs room.
        cutoutTop = insets.getInsetsIgnoringVisibility(WindowInsetsCompat.Type.displayCutout()).top;
    }

    private void layoutControls() {
        // The window's own insets, in case the dashboard view used them up first.
        readInsets(ViewCompat.getRootWindowInsets(this));
        int width = getWidth();
        int height = getHeight();
        if (width == 0 || height == 0) return;
        // The insets are measured from the screen edges, but this view may already start below the
        // status bar and end above the navigation bar (the app's content area). Only count the part
        // of each bar that actually overlaps this view, or the controls get pushed down twice.
        int[] at = new int[2];
        getLocationInWindow(at);
        int windowHeight = getRootView().getHeight();
        int below = Math.max(0, windowHeight - at[1] - height);
        int insetTop = Math.max(0, this.insetTop - at[1]);
        int cutoutTop = Math.max(0, this.cutoutTop - at[1]);
        int insetBottom = Math.max(0, this.insetBottom - below);
        int dockHeight = dp(76) + insetBottom;
        int dockTop = height - dockHeight;
        int areaTop = insetTop;
        int available = Math.max(0, dockTop - areaTop);

        // Video is always 16:9. Like the iPhone, the picture is full width: it sits centered
        // between the top safe area and the dock when it fits, and otherwise rises into the
        // (hidden) status bar area with the top buttons floating over it. Nothing goes under the
        // dock, so the whole saved frame stays visible. Only a phone too short even for that
        // letterboxes at the sides.
        float ratio = mode == Mode.VIDEO ? Aspect.WIDE.longOverShort : aspect.longOverShort;
        int previewWidth = width;
        int previewHeight = Math.round(width * ratio);
        int previewTop;
        if (previewHeight <= available) {
            previewTop = areaTop + (available - previewHeight) / 2;
        } else if (previewHeight <= dockTop) {
            previewTop = dockTop - previewHeight;
        } else {
            previewHeight = Math.max(0, dockTop);
            previewWidth = Math.round(previewHeight / ratio);
            previewTop = 0;
        }
        LayoutParams frame = (LayoutParams) previewFrame.getLayoutParams();
        boolean frameChanged = frame.width != previewWidth || frame.height != previewHeight || frame.topMargin != previewTop;
        if (frameChanged) {
            Log.i(TAG, "preview " + previewWidth + "x" + previewHeight + " screen " + width + "x" + height
                + " top " + previewTop + " insets " + insetTop + "/" + insetBottom + " offset " + at[1]);
        }
        frame.width = previewWidth;
        frame.height = previewHeight;
        frame.leftMargin = (width - previewWidth) / 2;
        frame.topMargin = previewTop;
        previewFrame.setLayoutParams(frame);

        LayoutParams dockParams = (LayoutParams) dock.getLayoutParams();
        dockParams.height = dockHeight;
        dock.setLayoutParams(dockParams);

        // Top controls: a 48dp row at the top of the screen, clear of the camera hole, and never
        // lower than the top of the picture (like the iPhone, they float over the picture's top edge).
        // The row sits low enough (like the iPhone, 18) that the wide Done pill, turned sideways,
        // still clears the top edge; every button shares one center line, barTop + 24dp.
        int barTop = Math.min(insetTop, Math.max(cutoutTop, previewTop)) + dp(18);
        if (frameChanged) {
            Log.i(TAG, "controls gap " + Math.round((barTop - previewTop) / getResources().getDisplayMetrics().density) + "dp");
        }
        place(flashButton, dp(12), barTop + dp(2), 0);
        place(aspectButton, dp(60), barTop + dp(11), 0);
        place(doneButton, 0, barTop + dp(8), dp(12));
        place(destinationPill, 0, barTop + dp(9), 0);
        destinationPill.setMaxWidth(Math.max(dp(80), width - dp(240)));
        place(timerLabel, 0, barTop + dp(10), 0);
        timerHomeCenterY = barTop + dp(10) + dp(14);
        previewCenterY = previewTop + previewHeight / 2;
        positionTimer(false);
        place(lockBadge, 0, Math.max(previewTop + dp(12), barTop + dp(56)), 0);
        messageLabel.setMaxWidth(width - dp(64));

        // Shutter floats just above the dock; zoom stops sit above the shutter.
        int shutterTop = dockTop - dp(14) - dp(78);
        place(shutterButton, 0, shutterTop, 0);
        place(zoomRow, 0, shutterTop - dp(14) - dp(44), 0);

        // Dock row: thumbnail, VIDEO / PHOTO, flip, centered on the dock.
        placeBottom(thumbnailButton, dp(24), insetBottom + dp(14), 0);
        placeBottom(modePill, 0, insetBottom + dp(18), 0);
        placeBottom(flipButton, 0, insetBottom + dp(14), dp(24));
    }

    private void place(View view, int left, int top, int right) {
        LayoutParams params = (LayoutParams) view.getLayoutParams();
        params.leftMargin = left;
        params.topMargin = top;
        params.rightMargin = right;
        view.setLayoutParams(params);
    }

    private void placeBottom(View view, int left, int bottom, int right) {
        LayoutParams params = (LayoutParams) view.getLayoutParams();
        params.leftMargin = left;
        params.bottomMargin = bottom;
        params.rightMargin = right;
        view.setLayoutParams(params);
    }

    private void showMessage(String text) {
        messageLabel.setText(text);
        messageLabel.animate().cancel();
        handler.removeCallbacks(hideMessage);
        messageLabel.animate().alpha(1f).setDuration(200).start();
        handler.postDelayed(hideMessage, 2700);
    }

    // MARK: Small helpers

    private int dp(float value) {
        return Math.round(value * density);
    }

    private TextView label(String text, float sizeSp, int color, boolean bold) {
        TextView view = new TextView(getContext());
        view.setText(text);
        view.setTextSize(TypedValue.COMPLEX_UNIT_SP, sizeSp);
        view.setTextColor(color);
        view.setTypeface(Typeface.create("sans-serif", bold ? Typeface.BOLD : Typeface.NORMAL));
        view.setIncludeFontPadding(false);
        return view;
    }

    private TextView modeButton(String title, Runnable action) {
        TextView button = label(title, 15, Color.WHITE, true);
        button.setGravity(Gravity.CENTER);
        button.setPadding(dp(16), 0, dp(16), 0);
        button.setOnClickListener(v -> action.run());
        return button;
    }

    private static GradientDrawable rounded(int color, float radius) {
        GradientDrawable drawable = new GradientDrawable();
        drawable.setColor(color);
        drawable.setCornerRadius(radius);
        return drawable;
    }

    private static GradientDrawable oval(int color) {
        GradientDrawable drawable = new GradientDrawable();
        drawable.setShape(GradientDrawable.OVAL);
        drawable.setColor(color);
        return drawable;
    }

    private static final ViewOutlineProvider OVAL = new ViewOutlineProvider() {
        @Override
        public void getOutline(View view, Outline outline) {
            outline.setOval(0, 0, view.getWidth(), view.getHeight());
        }
    };
}
