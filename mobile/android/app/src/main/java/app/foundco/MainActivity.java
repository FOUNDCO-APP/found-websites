package app.foundco;

import android.content.res.Configuration;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.view.KeyEvent;
import android.view.View;
import android.view.ViewGroup;
import android.view.Window;
import android.webkit.WebView;
import androidx.activity.EdgeToEdge;
import androidx.activity.OnBackPressedCallback;
import androidx.appcompat.app.AppCompatDelegate;
import androidx.core.splashscreen.SplashScreen;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.PluginHandle;
import com.getcapacitor.WebViewListener;

/**
 * FoundCo for Android. Opens the live dashboard (https://my.foundco.app, see capacitor.config.json)
 * and shows the animated opening screen until the first page has loaded, like the iPhone app.
 */
public class MainActivity extends BridgeActivity {

    /** Never hold the opening screen longer than this (no signal, slow network). */
    private static final long OPENING_SCREEN_LIMIT_MS = 8000;

    private final Handler handler = new Handler(Looper.getMainLooper());
    private FoundOpeningView openingScreen;
    private final Runnable openingScreenLimit = this::hideOpeningScreen;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        // The dashboard is dark only: keep the status and navigation bar icons light.
        AppCompatDelegate.setDefaultNightMode(AppCompatDelegate.MODE_NIGHT_YES);

        // The still launch screen (Found Black + FOUND wordmark) hands over to the animated
        // opening screen, which draws the wordmark at the same size and place.
        SplashScreen.installSplashScreen(this);

        // FoundCo's own camera (the dashboard looks for "FoundCamera", like in the iPhone app).
        registerPlugin(FoundCameraPlugin.class);

        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);

        showOpeningScreen();
        handleBackButton();
        useLightSystemBarIcons();
        openCameraForEmulatorCheck();
    }

    /** While the camera is open, the volume buttons take the picture. */
    @Override
    public boolean dispatchKeyEvent(KeyEvent event) {
        FoundCameraPlugin camera = cameraPlugin();
        if (camera != null && camera.handleVolumeKey(event)) return true;
        return super.dispatchKeyEvent(event);
    }

    private FoundCameraPlugin cameraPlugin() {
        if (bridge == null) return null;
        PluginHandle handle = bridge.getPlugin("FoundCamera");
        return handle != null && handle.getInstance() instanceof FoundCameraPlugin ? (FoundCameraPlugin) handle.getInstance() : null;
    }

    /**
     * GitHub emulator check only: the installable test copy (never the Google Play build) can
     * open the camera directly, since the test can't sign in to the dashboard.
     */
    private void openCameraForEmulatorCheck() {
        if (!BuildConfig.CAMERA_CHECK || !getIntent().getBooleanExtra("found_camera_check", false)) return;
        handler.postDelayed(() -> {
            FoundCameraPlugin camera = cameraPlugin();
            if (camera != null) camera.openForCheck();
        }, 3000);
    }

    @Override
    public void onConfigurationChanged(Configuration newConfig) {
        super.onConfigurationChanged(newConfig);
        useLightSystemBarIcons();
    }

    /** White status and navigation bar icons: the dashboard is Found Black. */
    private void useLightSystemBarIcons() {
        // After Capacitor's own system bar setup, which runs on the next turn of the main thread.
        handler.post(() -> {
            Window window = getWindow();
            WindowInsetsControllerCompat controller = WindowCompat.getInsetsController(window, window.getDecorView());
            controller.setAppearanceLightStatusBars(false);
            controller.setAppearanceLightNavigationBars(false);
        });
    }

    private void showOpeningScreen() {
        if (bridge == null) return;
        openingScreen = new FoundOpeningView(this);
        addContentView(
            openingScreen,
            new ViewGroup.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT)
        );

        // Fade away as soon as the first page (the dashboard, or the offline "Try again" page)
        // has finished loading. It never adds waiting time.
        bridge.addWebViewListener(
            new WebViewListener() {
                @Override
                public void onPageLoaded(WebView webView) {
                    hideOpeningScreen();
                    useLightSystemBarIcons();
                }
            }
        );
        handler.postDelayed(openingScreenLimit, OPENING_SCREEN_LIMIT_MS);
    }

    private void hideOpeningScreen() {
        FoundOpeningView opening = openingScreen;
        if (opening == null) return;
        openingScreen = null;
        handler.removeCallbacks(openingScreenLimit);
        opening.setClickable(false);
        opening
            .animate()
            .alpha(0f)
            .setDuration(450)
            .withEndAction(() -> {
                ViewGroup parent = (ViewGroup) opening.getParent();
                if (parent != null) parent.removeView(opening);
            })
            .start();
    }

    /** Android's Back button goes back inside the dashboard; on the first page it leaves the app. */
    private void handleBackButton() {
        getOnBackPressedDispatcher()
            .addCallback(
                this,
                new OnBackPressedCallback(true) {
                    @Override
                    public void handleOnBackPressed() {
                        WebView webView = bridge != null ? bridge.getWebView() : null;
                        if (webView != null && webView.canGoBack()) {
                            webView.goBack();
                            return;
                        }
                        setEnabled(false);
                        getOnBackPressedDispatcher().onBackPressed();
                        setEnabled(true);
                    }
                }
            );
    }

    @Override
    public void onDestroy() {
        handler.removeCallbacksAndMessages(null);
        super.onDestroy();
    }
}
