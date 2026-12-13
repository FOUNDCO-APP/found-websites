package app.foundco;

import android.animation.TimeAnimator;
import android.animation.ValueAnimator;
import android.content.Context;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.Paint;
import android.graphics.RadialGradient;
import android.graphics.RectF;
import android.graphics.Shader;

/**
 * The animated opening screen (approved Dec 12, same design as the iPhone app):
 * Found Black, a drifting Signal Green light, and the white FOUND wordmark breathing gently.
 * When system animations are turned off (Android's "Remove animations"), nothing moves.
 */
final class FoundOpeningView extends android.view.View {

    private static final int FOUND_BLACK = Color.rgb(8, 10, 9);

    // diameter in screen heights, centre x (of width), centre y (of height), colour, alpha
    private static final float[][] GLOWS = {
        { 1.05f, 0.05f, 0.12f, 50, 208, 116, 0.55f },
        { 0.95f, 1.00f, 0.95f, 30, 170, 110, 0.45f },
        { 0.65f, 0.75f, 0.62f, 120, 240, 171, 0.22f },
    };
    // drift x, drift y (in screen heights), end scale, seconds one way
    private static final float[][] DRIFTS = {
        { 0.18f, 0.14f, 1.12f, 9f },
        { -0.16f, -0.20f, 0.95f, 11f },
        { -0.22f, -0.12f, 1.00f, 13f },
    };

    private final Bitmap wordmark;
    private final Paint glowPaint = new Paint(Paint.ANTI_ALIAS_FLAG);
    private final Paint wordmarkPaint = new Paint(Paint.ANTI_ALIAS_FLAG | Paint.FILTER_BITMAP_FLAG);
    private final RectF wordmarkRect = new RectF();
    private final int[] onScreen = new int[2];
    private final int[] rootOnScreen = new int[2];
    private final boolean animate;
    private final TimeAnimator ticker = new TimeAnimator();
    private float wordmarkWidth;
    private float seconds;

    FoundOpeningView(Context context) {
        super(context);
        setBackgroundColor(FOUND_BLACK);
        setClickable(true);
        setContentDescription("Loading FoundCo");
        wordmark = BitmapFactory.decodeResource(getResources(), R.drawable.found_wordmark);
        // Same size as on the launch screen: 60% of Android's 288dp launch icon
        // (res/drawable-*/splash_wordmark.png), measured on the emulator.
        wordmarkWidth = 0.6f * 288f * getResources().getDisplayMetrics().density;
        animate = ValueAnimator.areAnimatorsEnabled();
        ticker.setTimeListener((animation, totalTime, deltaTime) -> {
            seconds = totalTime / 1000f;
            invalidate();
        });
    }

    @Override
    protected void onAttachedToWindow() {
        super.onAttachedToWindow();
        if (animate) ticker.start();
    }

    @Override
    protected void onDetachedFromWindow() {
        ticker.cancel();
        super.onDetachedFromWindow();
    }

    @Override
    protected void onDraw(Canvas canvas) {
        // Lay everything out on the whole screen (like the launch screen), even if this
        // view starts below the status bar.
        android.view.View root = getRootView();
        float w = root.getWidth();
        float h = root.getHeight();
        if (w <= 0 || h <= 0) return;
        getLocationOnScreen(onScreen);
        root.getLocationOnScreen(rootOnScreen);
        canvas.save();
        canvas.translate(rootOnScreen[0] - onScreen[0], rootOnScreen[1] - onScreen[1]);

        for (int i = 0; i < GLOWS.length; i++) {
            float[] g = GLOWS[i];
            float[] d = DRIFTS[i];
            float fade = animate ? easeOut(Math.min(1f, seconds / (1.2f + 0.4f * i))) : 1f;
            float e = animate ? easeInOut(pingPong(seconds / d[3])) : 0f;
            float cx = g[1] * w + d[0] * h * e;
            float cy = g[2] * h + d[1] * h * e;
            float radius = g[0] * h / 2f * (1f + (d[2] - 1f) * e);
            if (radius <= 0) continue;
            int alpha = Math.round(255 * g[6] * fade);
            int inner = Color.argb(alpha, (int) g[3], (int) g[4], (int) g[5]);
            int outer = Color.argb(0, (int) g[3], (int) g[4], (int) g[5]);
            glowPaint.setShader(new RadialGradient(cx, cy, radius, inner, outer, Shader.TileMode.CLAMP));
            canvas.drawCircle(cx, cy, radius, glowPaint);
        }

        if (wordmark != null) {
            float ww = wordmarkWidth;
            float wh = ww * wordmark.getHeight() / wordmark.getWidth();
            wordmarkRect.set((w - ww) / 2f, (h - wh) / 2f, (w + ww) / 2f, (h + wh) / 2f);
            float breathe = animate ? easeInOut(pingPong(seconds / 2f)) : 0f;
            wordmarkPaint.setAlpha(Math.round(255 * (1f - 0.08f * breathe)));
            canvas.drawBitmap(wordmark, null, wordmarkRect, wordmarkPaint);
        }
        canvas.restore();
    }

    /** 0 → 1 → 0 over two periods, like an auto-reversing animation. */
    private static float pingPong(float periods) {
        float p = periods % 2f;
        return p <= 1f ? p : 2f - p;
    }

    private static float easeInOut(float t) {
        return (float) (0.5 - 0.5 * Math.cos(Math.PI * t));
    }

    private static float easeOut(float t) {
        float u = 1f - t;
        return 1f - u * u * u;
    }
}
