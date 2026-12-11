import { Capacitor } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';
import { BiometryType, NativeBiometric } from '@capgo/capacitor-native-biometric';

const status = document.querySelector('#status');
const faceIdButton = document.querySelector('#face-id');
const notificationButton = document.querySelector('#notification');
const buttons = [faceIdButton, notificationButton];
const isIPhoneApp = Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'ios';
const canTestFaceID = isIPhoneApp && Capacitor.isPluginAvailable('NativeBiometric');
const canTestNotification = isIPhoneApp && Capacitor.isPluginAvailable('LocalNotifications');
const testNotificationID = 41001;

function updateButtons(busy = false) {
  faceIdButton.disabled = busy || !canTestFaceID;
  notificationButton.disabled = busy || !canTestNotification;
}

async function testFaceID() {
  const available = await NativeBiometric.isAvailable({ useFallback: false });
  if (!available.isAvailable || available.biometryType !== BiometryType.FACE_ID) {
    return 'Face ID is unavailable. Check your iPhone Face ID settings.';
  }
  await NativeBiometric.verifyIdentity({ useFallback: false, reason: 'Test Face ID in FoundCo.' });
  return 'Face ID passed.';
}

async function scheduleNotification() {
  let permission = await LocalNotifications.checkPermissions();
  if (permission.display === 'prompt' || permission.display === 'prompt-with-rationale') {
    permission = await LocalNotifications.requestPermissions();
  }
  if (permission.display !== 'granted') {
    return 'Notifications are off. You can allow them in iPhone Settings.';
  }
  await LocalNotifications.cancel({ notifications: [{ id: testNotificationID }] });
  await LocalNotifications.schedule({ notifications: [{
    id: testNotificationID,
    title: 'FoundCo test',
    body: 'Your iPhone received the test notification.',
    schedule: { at: new Date(Date.now() + 5000), repeats: false },
  }] });
  return 'Test notification scheduled. It should appear in about 5 seconds.';
}

function enableTest(button, run, failureMessage) {
  button.addEventListener('click', async () => {
    if (button.disabled) return;
    updateButtons(true);
    status.textContent = '';
    try {
      status.textContent = await run();
    } catch {
      status.textContent = failureMessage;
    } finally {
      updateButtons();
    }
  });
}

if (isIPhoneApp) {
  if (canTestFaceID) enableTest(faceIdButton, testFaceID, 'Face ID didn’t complete. You can try again.');
  if (canTestNotification) enableTest(notificationButton, scheduleNotification, 'The notification couldn’t be scheduled. Please try again.');
  updateButtons();
} else {
  status.textContent = 'Open the FoundCo TestFlight build on your iPhone to run these checks.';
}
