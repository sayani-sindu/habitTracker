import { useEffect, useState } from 'react';
import { msUntilNextDay, toDateKey, type DateKey } from '../domain/dates';

/**
 * The current local day. Updates at midnight while the app is open. iPhones pause
 * timers in the background, so it also checks whenever the app is shown again.
 */
export function useToday(): DateKey {
  const [today, setToday] = useState(() => toDateKey(new Date()));

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const check = () => {
      setToday(toDateKey(new Date()));
      clearTimeout(timer);
      timer = setTimeout(check, msUntilNextDay(new Date()) + 50);
    };
    check();
    document.addEventListener('visibilitychange', check);
    window.addEventListener('focus', check);
    window.addEventListener('pageshow', check);
    return () => {
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', check);
      window.removeEventListener('focus', check);
      window.removeEventListener('pageshow', check);
    };
  }, []);

  return today;
}
