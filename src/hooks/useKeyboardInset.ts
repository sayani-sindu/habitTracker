import { useEffect } from 'react';

/**
 * iOS draws the keyboard over the page without resizing it. This publishes the visible
 * area as CSS variables so the add box and sheets can sit just above the keyboard.
 */
export function useKeyboardInset(): void {
  useEffect(() => {
    const viewport = window.visualViewport;
    if (!viewport) return;
    const root = document.documentElement;
    const update = () => {
      const hidden = window.innerHeight - viewport.height;
      const open = hidden > 120 && viewport.scale < 1.05;
      root.toggleAttribute('data-keyboard', open);
      root.style.setProperty('--visible-height', open ? `${viewport.height}px` : '100dvh');
      root.style.setProperty('--visible-top', open ? `${viewport.offsetTop}px` : '0px');
      root.style.setProperty(
        '--keyboard',
        open ? `${Math.max(0, hidden - viewport.offsetTop)}px` : '0px',
      );
    };
    update();
    viewport.addEventListener('resize', update);
    viewport.addEventListener('scroll', update);
    return () => {
      viewport.removeEventListener('resize', update);
      viewport.removeEventListener('scroll', update);
    };
  }, []);
}
