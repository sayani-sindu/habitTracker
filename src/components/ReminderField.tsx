import { useEffect, useState } from 'react';
import { getPushState } from '../data/push';

/** An optional reminder time. Empty means no reminder. Says so if this device cannot show one. */
export function ReminderField({ value, onChange }: { value: string; onChange: (time: string) => void }) {
  const [canNotify, setCanNotify] = useState(true);
  useEffect(() => void getPushState().then((state) => setCanNotify(state === 'on')), []);

  return (
    <div className="field">
      <label>
        Reminder (optional)
        <input type="time" value={value} onChange={(e) => onChange(e.target.value)} />
      </label>
      {value ? <button type="button" className="clear" onClick={() => onChange('')}>Remove reminder</button> : null}
      {value && !canNotify ? (
        <p className="hint">Notifications are off on this device. Turn them on in Settings.</p>
      ) : null}
    </div>
  );
}
