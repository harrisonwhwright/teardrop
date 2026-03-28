export function isPushSupported() {
  return typeof window !== 'undefined' && 'Notification' in window;
}

export async function requestPushPermission() {
  if (!isPushSupported()) return false;
  const result = await Notification.requestPermission();
  return result === 'granted';
}

export function showLocalNotification(title, options = {}) {
  if (!isPushSupported() || Notification.permission !== 'granted') return;
  try {
    new Notification(title, options);
  } catch {
    // Silent fail on mobile browsers that don't support Notification constructor
  }
}
