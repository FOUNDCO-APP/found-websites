package app.foundco;

import android.animation.ValueAnimator;
import android.content.Context;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.Paint;
import android.graphics.RectF;
import android.view.View;

/**
 * The white iPhone-style shutter: a ring with a disc that dips when pressed. In video mode the
 * disc is red and turns into a rounded square while recording.
 */
final class ShutterView extends View {

    private static final int RED = Color.rgb(255, 59, 48);

    private final Paint ring = new Paint(Paint.ANTI_ALIAS_FLAG);
    private final Paint disc = new Paint(Paint.ANTI_ALIAS_FLAG);
    private final RectF rect = new RectF();
    private final float density;
    private boolean videoStyle = false;
    private boolean recording = false;
    /** 0 = round disc, 1 = small recording square. */
    private float squareness = 0f;
    private float pressScale = 1f;
    private ValueAnimator squareAnimator;

    ShutterView(Context context) {
        super(context);
        density = context.getResources().getDisplayMetrics().density;
        ring.setStyle(Paint.Style.STROKE);
        ring.setStrokeWidth(4 * density);
        ring.setColor(Color.WHITE);
        disc.setColor(Color.WHITE);
        setClickable(true);
        setFocusable(true);
        // A soft shadow keeps it readable over bright pictures.
        setLayerType(LAYER_TYPE_SOFTWARE, null);
        ring.setShadowLayer(4 * density, 0, 0, Color.argb(115, 0, 0, 0));
    }

    void setVideoStyle(boolean video) {
        videoStyle = video;
        disc.setColor(video ? RED : Color.WHITE);
        if (!video) setRecording(false);
        invalidate();
    }

    void setRecording(boolean on) {
        boolean next = on && videoStyle;
        if (next == recording) return;
        recording = next;
        if (squareAnimator != null) squareAnimator.cancel();
        squareAnimator = ValueAnimator.ofFloat(squareness, next ? 1f : 0f);
        squareAnimator.setDuration(200);
        squareAnimator.addUpdateListener(a -> {
            squareness = (float) a.getAnimatedValue();
            invalidate();
        });
        squareAnimator.start();
    }

    @Override
    public void setPressed(boolean pressed) {
        super.setPressed(pressed);
        animate().cancel();
        ValueAnimator press = ValueAnimator.ofFloat(pressScale, pressed ? 0.88f : 1f);
        press.setDuration(100);
        press.addUpdateListener(a -> {
            pressScale = (float) a.getAnimatedValue();
            invalidate();
        });
        press.start();
    }

    @Override
    public void setEnabled(boolean enabled) {
        super.setEnabled(enabled);
        setAlpha(enabled ? 1f : 0.6f);
    }

    @Override
    protected void onDraw(Canvas canvas) {
        float w = getWidth();
        float h = getHeight();
        float cx = w / 2f;
        float cy = h / 2f;
        float stroke = ring.getStrokeWidth();
        canvas.drawCircle(cx, cy, Math.min(w, h) / 2f - stroke / 2f, ring);

        float full = Math.min(w, h) - 16 * density;
        float small = Math.min(w, h) * 0.4f;
        float side = (full + (small - full) * squareness) * pressScale;
        float radius = (side / 2f) + ((6 * density) - side / 2f) * squareness;
        rect.set(cx - side / 2f, cy - side / 2f, cx + side / 2f, cy + side / 2f);
        canvas.drawRoundRect(rect, radius, radius, disc);
    }
}
