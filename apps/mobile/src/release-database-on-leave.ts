import { Platform } from 'react-native';

/**
 * Web only. Lets go of the catalogue when the browser freezes this page.
 *
 * Browsers keep the page you just left in memory (the back/forward cache), and
 * a frozen page keeps its files open. The next page of the app, opened from a
 * link in the same tab, then failed with "already open in another browser tab".
 *
 * expo-sqlite has no call to close its web worker, which holds the file, so this
 * remembers the workers the page starts and ends them as it is frozen. Coming
 * back with the Back button reloads the page, because its database is gone.
 *
 * Import this before expo-sqlite, so that its worker is one of those remembered.
 */
if (Platform.OS === 'web' && typeof window !== 'undefined' && typeof Worker === 'function') {
  const workers = new Set<Worker>();
  const BrowserWorker = window.Worker;

  window.Worker = class extends BrowserWorker {
    constructor(url: string | URL, options?: WorkerOptions) {
      super(url, options);
      workers.add(this);
    }
  };

  window.addEventListener('pagehide', (event) => {
    if (event.persisted) workers.forEach((worker) => worker.terminate());
  });
  window.addEventListener('pageshow', (event) => {
    if (event.persisted) window.location.reload();
  });
}
