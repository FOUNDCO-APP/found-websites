package app.foundco;

import android.Manifest;
import android.app.Activity;
import android.net.Uri;
import android.util.Base64;
import android.view.ViewGroup;
import androidx.activity.OnBackPressedCallback;
import androidx.appcompat.app.AppCompatActivity;
import com.getcapacitor.FileUtils;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;
import java.io.File;
import java.io.IOException;
import java.io.RandomAccessFile;
import java.nio.file.Files;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.function.Consumer;

/**
 * Native FoundCo camera for Android, exposed to the dashboard as the {@code FoundCamera} plugin.
 * Same name, methods and events as the iPhone plugin (mobile/ios/App/App/FoundCameraPlugin.swift),
 * so the website (src/lib/nativeCamera.ts) uses it without any change.
 *
 * <p>open({ destinationLabel, videoCodec }) shows the full-screen camera (photo and video) on top
 * of the dashboard. Every capture is written to a private folder and announced with a
 * {@code photoCaptured} or {@code videoCaptured} event right away; {@code cameraOpened} fires once
 * the camera is on screen. Resolves on close with { count }.
 * readFile / readFileChunk / deleteFile read and remove those captures (and nothing else).
 */
@CapacitorPlugin(
    name = "FoundCamera",
    permissions = {
        @Permission(strings = { Manifest.permission.CAMERA }, alias = "camera"),
        @Permission(strings = { Manifest.permission.RECORD_AUDIO }, alias = "microphone")
    }
)
public class FoundCameraPlugin extends Plugin {

    private static final String PERMISSION_MESSAGE =
        "Camera access is off. Turn it on in Settings > Apps > FoundCo > Permissions > Camera.";

    private final ExecutorService files = Executors.newSingleThreadExecutor();
    private FoundCameraView camera;
    private PluginCall openCall;
    private OnBackPressedCallback backCallback;
    private Consumer<Boolean> microphoneAnswer;

    @PluginMethod
    public void open(PluginCall call) {
        if (camera != null || openCall != null) {
            call.reject("The camera is already open.", "BUSY");
            return;
        }
        if (getPermissionState("camera") == PermissionState.GRANTED) {
            present(call);
        } else {
            requestPermissionForAlias("camera", call, "cameraPermission");
        }
    }

    @PermissionCallback
    private void cameraPermission(PluginCall call) {
        if (getPermissionState("camera") == PermissionState.GRANTED) {
            present(call);
        } else {
            call.reject(PERMISSION_MESSAGE, "PERMISSION_DENIED");
        }
    }

    /** Emulator check only (see MainActivity): opens the camera without a dashboard request. */
    void openForCheck() {
        if (camera != null || !(getActivity() instanceof AppCompatActivity)) return;
        AppCompatActivity activity = (AppCompatActivity) getActivity();
        FoundCameraView view = new FoundCameraView(activity, "Test Job", new Listener());
        activity.addContentView(
            view,
            new ViewGroup.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT)
        );
        camera = view;
        backCallback = new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                if (camera != null) camera.finish();
            }
        };
        activity.getOnBackPressedDispatcher().addCallback(backCallback);
        view.start();
    }

    private void present(PluginCall call) {
        Activity activity = getActivity();
        if (!(activity instanceof AppCompatActivity) || activity.isFinishing()) {
            call.reject("The camera isn't available right now.", "UNAVAILABLE");
            return;
        }
        String label = call.getString("destinationLabel");
        openCall = call;
        activity.runOnUiThread(() -> {
            try {
                FoundCameraView view = new FoundCameraView((AppCompatActivity) activity, label, new Listener());
                activity.addContentView(
                    view,
                    new ViewGroup.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT)
                );
                camera = view;
                // Android's Back gesture works like Done.
                backCallback = new OnBackPressedCallback(true) {
                    @Override
                    public void handleOnBackPressed() {
                        if (camera != null) camera.finish();
                    }
                };
                ((AppCompatActivity) activity).getOnBackPressedDispatcher().addCallback(backCallback);
                view.start();
                notifyListeners("cameraOpened", new JSObject());
            } catch (RuntimeException error) {
                closeCamera();
                PluginCall pending = openCall;
                openCall = null;
                if (pending != null) pending.reject("The camera couldn't open right now. Try again.", "UNAVAILABLE");
            }
        });
    }

    /** The volume buttons take the picture while the camera is open (see MainActivity). */
    boolean handleVolumeKey(android.view.KeyEvent event) {
        return camera != null && camera.handleVolumeKey(event);
    }

    private void closeCamera() {
        FoundCameraView view = camera;
        camera = null;
        if (backCallback != null) {
            backCallback.remove();
            backCallback = null;
        }
        if (view != null) {
            view.release();
            ViewGroup parent = (ViewGroup) view.getParent();
            if (parent != null) parent.removeView(view);
        }
    }

    private final class Listener implements FoundCameraView.Listener {

        @Override
        public void onPhoto(JSObject file) {
            announce("photoCaptured", file);
        }

        @Override
        public void onVideo(JSObject file) {
            announce("videoCaptured", file);
        }

        @Override
        public void onFinish(int count) {
            closeCamera();
            PluginCall call = openCall;
            openCall = null;
            if (call != null) {
                JSObject result = new JSObject();
                result.put("count", count);
                call.resolve(result);
                // A microphone question keeps a reference to the call; let it go now.
                if (bridge != null) bridge.releaseCall(call);
            }
        }

        @Override
        public void requestMicrophone(Consumer<Boolean> answer) {
            if (getPermissionState("microphone") == PermissionState.GRANTED) {
                answer.accept(true);
                return;
            }
            PluginCall call = openCall;
            if (call == null) {
                answer.accept(false);
                return;
            }
            microphoneAnswer = answer;
            requestPermissionForAlias("microphone", call, "microphonePermission");
        }
    }

    @PermissionCallback
    private void microphonePermission(PluginCall call) {
        Consumer<Boolean> answer = microphoneAnswer;
        microphoneAnswer = null;
        if (answer != null) answer.accept(getPermissionState("microphone") == PermissionState.GRANTED);
    }

    /** Sends a capture to the dashboard, with a web address for it when the bridge can make one. */
    private void announce(String event, JSObject file) {
        try {
            String path = file.getString("path");
            if (path != null && bridge != null) {
                String web = FileUtils.getPortablePath(getContext(), bridge.getLocalUrl(), Uri.fromFile(new File(path)));
                if (web != null) file.put("webPath", web);
            }
        } catch (RuntimeException ignored) {
            // The website falls back to readFile / readFileChunk.
        }
        notifyListeners(event, file);
    }

    @PluginMethod
    public void readFile(PluginCall call) {
        File file = capturedFile(call.getString("path"));
        if (file == null) {
            call.reject("That file isn't a FoundCo capture.", "NOT_FOUND");
            return;
        }
        files.execute(() -> {
            try {
                byte[] data = Files.readAllBytes(file.toPath());
                JSObject result = new JSObject();
                result.put("data", Base64.encodeToString(data, Base64.NO_WRAP));
                result.put("mimeType", mimeType(file));
                call.resolve(result);
            } catch (IOException | OutOfMemoryError error) {
                call.reject("That capture could not be read.", "NOT_FOUND");
            }
        });
    }

    @PluginMethod
    public void readFileChunk(PluginCall call) {
        File file = capturedFile(call.getString("path"));
        if (file == null) {
            call.reject("That file isn't a FoundCo capture.", "NOT_FOUND");
            return;
        }
        int offset = Math.max(0, call.getInt("offset", 0));
        int length = Math.max(1, Math.min(call.getInt("length", 2_097_152), 4_194_304));
        files.execute(() -> {
            try (RandomAccessFile handle = new RandomAccessFile(file, "r")) {
                long total = handle.length();
                byte[] data = new byte[0];
                if (offset < total) {
                    data = new byte[(int) Math.min(length, total - offset)];
                    handle.seek(offset);
                    handle.readFully(data);
                }
                JSObject result = new JSObject();
                result.put("data", Base64.encodeToString(data, Base64.NO_WRAP));
                result.put("offset", offset);
                result.put("size", total);
                result.put("mimeType", mimeType(file));
                call.resolve(result);
            } catch (IOException error) {
                call.reject("That capture could not be read.", "NOT_FOUND");
            }
        });
    }

    @PluginMethod
    public void deleteFile(PluginCall call) {
        File file = capturedFile(call.getString("path"));
        if (file != null) {
            //noinspection ResultOfMethodCallIgnored
            file.delete();
        }
        call.resolve();
    }

    private static String mimeType(File file) {
        String name = file.getName().toLowerCase();
        if (name.endsWith(".mp4")) return "video/mp4";
        return "image/jpeg";
    }

    /** Only files inside the camera's own folder can be read or deleted. */
    private File capturedFile(String path) {
        if (path == null) return null;
        try {
            File folder = FoundCameraView.captureDirectory(getContext()).getCanonicalFile();
            File file = new File(path).getCanonicalFile();
            if (!file.getPath().startsWith(folder.getPath() + File.separator) || !file.isFile()) return null;
            return file;
        } catch (IOException error) {
            return null;
        }
    }

    @Override
    protected void handleOnDestroy() {
        closeCamera();
        files.shutdown();
    }
}
