package app.foundco;

import android.content.res.Configuration;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.view.View;
import android.util.Log;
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
        // opening screen, which draws the wordmark at exactly the launch screen's size.
        SplashScreen splash = SplashScreen.installSplashScreen(this);
        splash.setOnExitAnimationListener(provider -> {
            View icon = provider.getIconView();
            if (openingScreen != null && icon != null && icon.getWidth() > 0) {
                // The wordmark is 60% of the launch icon image (res/drawable-*/splash_wordmark.png).
                openingScreen.setWordmarkWidth(icon.getWidth() * 0.6f);
                int[] at = new int[2];
                icon.getLocationOnScreen(at);
                int[] ov = new int[2];
                openingScreen.getLocationOnScreen(ov);
                Log.d("FoundCo", "launch icon " + icon.getWidth() + "x" + icon.getHeight() + " at " + at[0] + "," + at[1]
                    + " class " + icon.getClass().getName()
                    + " drawable " + (icon instanceof android.widget.ImageView && ((android.widget.ImageView) icon).getDrawable() != null
                        ? ((android.widget.ImageView) icon).getDrawable().getBounds().toString() : "-")
                    + " screen " + getResources().getDisplayMetrics().widthPixels + "x" + getResources().getDisplayMetrics().heightPixels
                    + " density " + getResources().getDisplayMetrics().density
                    + " overlay " + openingScreen.getWidth() + "x" + openingScreen.getHeight() + " at " + ov[0] + "," + ov[1]);
            }
            provider.remove();
        });

        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);

        showOpeningScreen();
        handleBackButton();
        useLightSystemBarIcons();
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
