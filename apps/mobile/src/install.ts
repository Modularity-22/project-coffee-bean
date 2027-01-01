import { useEffect, useState } from 'react';
import { Platform } from 'react-native';

/**
 * Installing the web app (see public/manifest.webmanifest). Chrome, Edge and
 * Android offer an install prompt that the page may show from a button; the
 * event arrives once, early, so it is caught as soon as this module loads.
 * Safari on iPhone has no prompt: the app is installed from the Share menu.
 */
interface InstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

let deferred: InstallPromptEvent | null = null;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((l) => l());

if (Platform.OS === 'web' && typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferred = e as InstallPromptEvent;
    notify();
  });
  window.addEventListener('appinstalled', () => {
    deferred = null;
    notify();
  });
}

export type InstallState =
  | { kind: 'none' } // native app, already installed, or the browser cannot install
  | { kind: 'prompt'; install: () => Promise<void> }
  | { kind: 'ios' }; // Safari on iPhone or iPad: Share, then Add to Home Screen

function current(): InstallState {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return { kind: 'none' };
  const standalone =
    window.matchMedia?.('(display-mode: standalone)').matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true;
  if (standalone) return { kind: 'none' };
  if (deferred) {
    const event = deferred;
    return {
      kind: 'prompt',
      install: async () => {
        await event.prompt();
        await event.userChoice;
        deferred = null;
        notify();
      },
    };
  }
  const ua = navigator.userAgent;
  const iOS = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  if (iOS && /Safari/.test(ua) && !/CriOS|FxiOS|EdgiOS/.test(ua)) return { kind: 'ios' };
  return { kind: 'none' };
}

export function useInstall(): InstallState {
  const [state, setState] = useState<InstallState>(current);
  useEffect(() => {
    const update = () => setState(current());
    listeners.add(update);
    update();
    return () => {
      listeners.delete(update);
    };
  }, []);
  return state;
}
