export async function requestNotificationPermission() {
  if (window.electronApp?.isElectron) return 'granted';
  if (!('Notification' in window)) return 'unsupported';
  if (Notification.permission === 'granted') return 'granted';
  if (Notification.permission === 'denied') return 'denied';

  try {
    return await Notification.requestPermission();
  } catch {
    return 'denied';
  }
}

export function sendNotification(title, body) {
  if (window.electronApp?.isElectron) {
    window.electronApp.notify(title, body);
    return;
  }

  if (!('Notification' in window) || Notification.permission !== 'granted') return;
  try {
    new Notification(title, { body, tag: 'pomodoro-session' });
  } catch {
    // Some browsers block notifications outside of a user gesture.
  }
}
