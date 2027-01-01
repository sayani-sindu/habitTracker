import { useEffect, useState } from 'react';
import type { Space } from '../domain/tasks';

const KEY = 'daybook:space';
const COLOURS: Record<Space, string> = { work: '#185FA5', personal: '#993556' };

export const savedSpace = (): Space => (localStorage.getItem(KEY) === 'work' ? 'work' : 'personal');

export function applySpace(space: Space): void {
  document.documentElement.dataset.space = space;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', COLOURS[space]);
}

/** The current space. Remembered, so the app reopens where it was left. */
export function useSpace() {
  const [space, setSpace] = useState(savedSpace);

  useEffect(() => {
    localStorage.setItem(KEY, space);
    applySpace(space);
  }, [space]);

  return [space, setSpace] as const;
}
