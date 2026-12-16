// "Require Face ID to open" (approved Dec 16). FoundCo iPhone app only.
// The setting lives on this iPhone (localStorage, default on). "Unlocked"
// lives in sessionStorage, which the iPhone clears when the app is closed,
// so every fresh open asks for Face ID again.

const SETTING_KEY = "found_app_lock"
const UNLOCKED_KEY = "found_app_unlocked"
export const RELOCK_AFTER_MS = 5 * 60 * 1000

export function appLockEnabled(): boolean {
  try { return localStorage.getItem(SETTING_KEY) !== "off" } catch { return true }
}

export function setAppLockEnabled(on: boolean) {
  try {
    if (on) localStorage.removeItem(SETTING_KEY)
    else localStorage.setItem(SETTING_KEY, "off")
  } catch {}
}

export function isUnlocked(): boolean {
  try { return sessionStorage.getItem(UNLOCKED_KEY) === "1" } catch { return false }
}

/** Call after any successful sign-in or Face ID check. */
export function markUnlocked() {
  try { sessionStorage.setItem(UNLOCKED_KEY, "1") } catch {}
}

export function clearUnlocked() {
  try { sessionStorage.removeItem(UNLOCKED_KEY) } catch {}
}

/**
 * Runs inline at the top of the dashboard, before the page paints, so
 * customer info never flashes before the lock. Covers the screen in black
 * only inside the app, with the setting on, and not already unlocked.
 * AppLock takes over (or removes the cover) once React starts.
 */
export const APP_LOCK_BOOT_SCRIPT = `(function(){try{var h=window.Capacitor&&window.Capacitor.PluginHeaders;if(!h||!h.some(function(x){return x.name==="NativeBiometric"}))return;if(localStorage.getItem("${SETTING_KEY}")==="off")return;if(sessionStorage.getItem("${UNLOCKED_KEY}")==="1")return;var d=document.createElement("div");d.id="found-lock-cover";d.style.cssText="position:fixed;inset:0;background:#080A09;z-index:2147483000";document.body.appendChild(d);setTimeout(function(){var c=document.getElementById("found-lock-cover");if(c&&!window.__foundLockReady)c.remove()},15000)}catch(e){}})();`
