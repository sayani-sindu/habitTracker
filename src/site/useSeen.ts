import { useEffect, useRef, useState } from 'react';

/** True once the element has been scrolled into view. Used to start an animation when it can be seen. */
export function useSeen<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [seen, setSeen] = useState(false);

  useEffect(() => {
    if (!ref.current) return;
    const watcher = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        setSeen(true);
        watcher.disconnect();
      },
      { threshold: 0.35 },
    );
    watcher.observe(ref.current);
    return () => watcher.disconnect();
  }, []);

  return { ref, seen };
}
