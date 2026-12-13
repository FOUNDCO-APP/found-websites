#!/usr/bin/env bash
# Installs the FoundCo Android app on the emulator and takes screenshots:
# opening screen, dashboard (online), offline "Try again" page. Fails if the app crashes.
set -uo pipefail
APK="$1"
OUT=emulator-check
mkdir -p "$OUT"
python3 -m pip install --quiet pillow >/dev/null 2>&1 || true

shot() {
  adb exec-out screencap -p > "$OUT/$1.png"
  # Small preview in the log as well (base64 JPEG between markers).
  python3 - "$OUT/$1.png" "$1" <<'PY' || true
import sys, base64, io
from PIL import Image
im = Image.open(sys.argv[1]).convert("RGB")
im.thumbnail((300, 650))
b = io.BytesIO(); im.save(b, "JPEG", quality=70)
print("SCREENSHOT-BEGIN " + sys.argv[2]); print(base64.b64encode(b.getvalue()).decode()); print("SCREENSHOT-END")
PY
}

adb shell wm size; adb shell wm density
# A slow emulator sometimes shows "Pixel Launcher isn't responding", which blocks every tap.
# Hide those system pop-ups (a FoundCo crash still shows up in the log and fails the check).
adb shell settings put global hide_error_dialogs 1
adb shell settings put global window_animation_scale 0
adb shell settings put global transition_animation_scale 0
adb shell settings put global animator_duration_scale 0
adb install -r "$APK"
adb logcat -c
adb shell am start -n app.foundco/.MainActivity
sleep 0.5; shot 1a-launch
sleep 0.7; shot 1b-launch
sleep 0.8; shot 1c-opening
sleep 1.5; shot 1d-opening
sleep 12; shot 2-dashboard
adb shell input keyevent KEYCODE_BACK; sleep 2; shot 3-after-back

adb shell am force-stop app.foundco
adb shell svc wifi disable; adb shell svc data disable; sleep 3
adb shell am start -n app.foundco/.MainActivity
sleep 15; shot 4-offline
adb shell dumpsys activity activities | grep -E "topResumedActivity|mResumedActivity" | head -3
adb shell svc wifi enable; adb shell svc data enable

adb logcat -d > "$OUT/logcat.txt"

# FoundCo camera (simulated camera): photo with the volume button, switch to video by swiping,
# record a few seconds, then close with Back. The test copy opens the camera directly.
adb shell pm grant app.foundco android.permission.CAMERA
adb shell pm grant app.foundco android.permission.RECORD_AUDIO
adb shell am force-stop app.foundco
adb logcat -c
adb shell am start -n app.foundco/.MainActivity --ez found_camera_check true
sleep 14; shot 5-camera-photo
adb shell input keyevent KEYCODE_VOLUME_DOWN; sleep 5; shot 6-after-photo
SIZE=$(adb shell wm size | grep -oE '[0-9]+x[0-9]+' | tail -1); W=${SIZE%x*}; H=${SIZE#*x}
# A swipe on a busy emulator sometimes arrives too slowly to count; try up to three times.
for try in 1 2 3; do
  adb shell input swipe $((W / 6)) $((H / 3)) $((W * 5 / 6)) $((H / 3)) 120; sleep 4
  adb logcat -d | grep -q "FoundCamera: mode video" && break
  echo "Swipe $try did not switch to Video; trying again"
done
sleep 2; shot 7-camera-video
adb shell input keyevent KEYCODE_VOLUME_DOWN; sleep 4; shot 8-recording
adb shell input keyevent KEYCODE_VOLUME_DOWN; sleep 6; shot 9-after-video
adb shell input keyevent KEYCODE_BACK; sleep 5; shot 10-closed
adb logcat -d > "$OUT/logcat-camera.txt"
grep -E "FoundCamera|CameraX|AndroidRuntime" "$OUT/logcat-camera.txt" | grep -vE "^.{0,40}V " | tail -80
cat "$OUT/logcat-camera.txt" >> "$OUT/logcat.txt"
CAMERA_OK=1
grep -q "FoundCamera: photo saved" "$OUT/logcat-camera.txt" || { echo "Camera check: no photo saved"; CAMERA_OK=0; }
grep -q "FoundCamera: video saved" "$OUT/logcat-camera.txt" || { echo "Camera check: no video saved"; CAMERA_OK=0; }
grep -q "FoundCamera: finished count=2" "$OUT/logcat-camera.txt" || { echo "Camera check: did not close with 2 captures"; CAMERA_OK=0; }
# The picture must be full width, like the iPhone camera (no black bars at the sides).
grep -q "FoundCamera: preview " "$OUT/logcat-camera.txt" || { echo "Camera check: no preview size logged"; CAMERA_OK=0; }
if grep -oE "FoundCamera: preview [0-9]+x[0-9]+ screen [0-9]+x[0-9]+" "$OUT/logcat-camera.txt" \
    | awk '{ split($3, p, "x"); split($5, s, "x"); if (p[1] != s[1]) bad = 1 } END { exit !bad }'; then
  echo "Camera check: picture is narrower than the screen"; CAMERA_OK=0
fi
# Done and the shape button float at the top edge of the picture (like the iPhone), not far down it.
grep -q "FoundCamera: controls gap " "$OUT/logcat-camera.txt" || { echo "Camera check: no controls gap logged"; CAMERA_OK=0; }
if grep -oE "FoundCamera: controls gap -?[0-9]+dp" "$OUT/logcat-camera.txt" \
    | awk '{ g = $4; sub("dp", "", g); if (g + 0 > 12) bad = 1 } END { exit !bad }'; then
  echo "Camera check: top buttons sit too far below the top of the picture"; CAMERA_OK=0
fi
if grep -E "FATAL EXCEPTION|AndroidRuntime: (FATAL|Process: app.foundco)" "$OUT/logcat.txt"; then
  echo "The app crashed"; grep -A30 "FATAL EXCEPTION" "$OUT/logcat.txt" | head -60
  exit 1
fi
grep -E "FoundCo|Capacitor|foundco" "$OUT/logcat.txt" | grep -vE "Sandboxed|webview_apk" | tail -60
if [ "$CAMERA_OK" != 1 ]; then echo "Camera check failed"; exit 1; fi
echo "Emulator check finished"
