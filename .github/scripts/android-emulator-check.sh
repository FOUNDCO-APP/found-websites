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
sleep 10; shot 4-offline
adb shell dumpsys activity activities | grep -E "topResumedActivity|mResumedActivity" | head -3
adb shell svc wifi enable; adb shell svc data enable

adb logcat -d > "$OUT/logcat.txt"
if grep -E "FATAL EXCEPTION|AndroidRuntime: (FATAL|Process: app.foundco)" "$OUT/logcat.txt"; then
  echo "The app crashed"; grep -A30 "FATAL EXCEPTION" "$OUT/logcat.txt" | head -60
  exit 1
fi
grep -E "FoundCo|Capacitor|foundco" "$OUT/logcat.txt" | grep -vE "Sandboxed|webview_apk" | tail -60
echo "Emulator check finished"
