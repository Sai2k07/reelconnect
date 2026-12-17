import { App as CapApp } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import { SplashScreen } from '@capacitor/splash-screen';
import { StatusBar, Style } from '@capacitor/status-bar';

export function isNativeApp(): boolean {
  try {
    return Capacitor.isNativePlatform();
  } catch {
    return false;
  }
}

export async function initNativeShell(): Promise<void> {
  if (!isNativeApp()) return;
  try {
    await SplashScreen.hide();
  } catch {
    // Ignore when splash screen is already hidden or unavailable
  }
}

export async function syncNativeStatusBar(resolved: 'light' | 'dark'): Promise<void> {
  if (!isNativeApp()) return;
  const isDark = resolved === 'dark';
  try {
    await StatusBar.setStyle({ style: isDark ? Style.Dark : Style.Light });
    if (Capacitor.getPlatform() === 'android') {
      await StatusBar.setBackgroundColor({ color: isDark ? '#0c111d' : '#f3f7fd' });
    }
  } catch {
    // Ignore on platforms or OS versions where StatusBar styling is restricted
  }
}

export function registerNativeBackButton(onBack: () => boolean): () => void {
  if (!isNativeApp() || Capacitor.getPlatform() !== 'android') {
    return () => {};
  }
  let removed = false;
  let removeHandle: (() => Promise<void>) | null = null;

  void CapApp.addListener('backButton', ({ canGoBack }) => {
    const handled = onBack();
    if (handled) return;
    if (canGoBack) {
      window.history.back();
      return;
    }
    void CapApp.exitApp();
  }).then((handle) => {
    if (removed) {
      void handle.remove();
    } else {
      removeHandle = () => handle.remove();
    }
  });

  return () => {
    removed = true;
    if (removeHandle) {
      void removeHandle();
    }
  };
}
