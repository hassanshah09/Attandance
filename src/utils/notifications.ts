// Browser / Mobile Web Push & Audio Alert Helper

let swRegistration: ServiceWorkerRegistration | null = null;

export async function registerNotificationServiceWorker(): Promise<ServiceWorkerRegistration | null> {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return null;
  try {
    swRegistration = await navigator.serviceWorker.register('/sw.js');
    return swRegistration;
  } catch {
    return null;
  }
}

export async function syncDeviceUserToServiceWorker(
  deviceId: string,
  userId: string,
  apiBaseUrl = ''
) {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return;
  try {
    const reg = swRegistration || (await navigator.serviceWorker.ready);
    reg?.active?.postMessage({
      type: 'SET_ACTIVE_DEVICE_USER',
      deviceId,
      userId,
      apiBaseUrl,
    });
  } catch {
    // ignore
  }
}

export async function clearDeviceUserInServiceWorker() {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return;
  try {
    const reg = swRegistration || (await navigator.serviceWorker.ready);
    reg?.active?.postMessage({ type: 'CLEAR_DEVICE_USER' });
  } catch {
    // ignore
  }
}

export function getNotificationPermissionState(): NotificationPermission | 'unsupported' {
  if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
  return Notification.permission;
}

export async function requestPushPermission(): Promise<NotificationPermission | 'unsupported'> {
  if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
  if (Notification.permission === 'granted') return 'granted';
  try {
    const res = await Notification.requestPermission();
    if (res === 'granted') {
      await registerNotificationServiceWorker();
    }
    return res;
  } catch {
    return Notification.permission;
  }
}

export function playAlertChime() {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(660, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.12);
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.25);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.26);
  } catch {
    // audio autoplay blocked until user gesture
  }
}

export async function triggerDeviceNotification(title: string, body: string, tag?: string) {
  playAlertChime();

  if (typeof window === 'undefined' || !('Notification' in window)) return;
  if (Notification.permission !== 'granted') return;

  try {
    if (!swRegistration && 'serviceWorker' in navigator) {
      swRegistration = (await navigator.serviceWorker.getRegistration()) || null;
    }
    if (swRegistration && typeof swRegistration.showNotification === 'function') {
      await swRegistration.showNotification(title, {
        body,
        tag: tag || `markit-${Date.now()}`,
        icon: '/assets/markit-logo.jpg',
        badge: '/assets/markit-logo.jpg',
        vibrate: [150, 80, 150],
      } as NotificationOptions);
      return;
    }
    new Notification(title, {
      body,
      tag: tag || `markit-${Date.now()}`,
      icon: '/assets/markit-logo.jpg',
    });
  } catch {
    // fallback silently when restricted in embedded iframe
  }
}
