import { useSyncExternalStore } from 'react';

const listeners = new Set<() => void>();
const changed = () => listeners.forEach((listener) => listener());

function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener('popstate', listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('popstate', listener);
  };
}

export const usePath = () => useSyncExternalStore(subscribe, () => window.location.pathname);

/** Goes to the part of the page named after the # in the address, if there is one. */
export const scrollToHash = () => document.getElementById(window.location.hash.slice(1))?.scrollIntoView();

export function navigate(path: string, replace = false): void {
  window.history[replace ? 'replaceState' : 'pushState'](null, '', path);
  window.scrollTo({ top: 0, behavior: 'instant' });
  changed();
  requestAnimationFrame(scrollToHash); // once the new page is drawn
}
