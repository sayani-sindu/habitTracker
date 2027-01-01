import { BellOff, Send } from 'lucide-react';
import { useEffect, useState } from 'react';
import { getPushState, sendTestPush, turnOffPush, turnOnPush, type PushState } from '../data/push';

const DETAIL: Record<PushState, string> = {
  install: 'Open Daybook in Safari, tap Share, then Add to Home Screen. Turn them on from there.',
  unsupported: 'This browser can’t show them.',
  blocked: 'Blocked. Allow Daybook in this device’s notification settings.',
  off: 'Off on this device',
  on: 'On for this device',
};

/** Turns notifications on for this device, and sends one to check that they arrive. */
export function PushSettings({ notify, onError }: { notify: (text: string) => void; onError: (text: string) => void }) {
  const [state, setState] = useState<PushState | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    // Checked again when shown, because it can be changed in the phone's settings.
    const check = () => void getPushState().then(setState);
    check();
    document.addEventListener('visibilitychange', check);
    return () => document.removeEventListener('visibilitychange', check);
  }, []);

  async function run(action: () => Promise<void>, failure: string) {
    setBusy(true);
    onError('');
    try {
      await action();
    } catch (error) {
      console.error(error);
      onError(navigator.onLine ? failure : 'You are offline. Connect to the internet and try again.');
      setState(await getPushState());
    } finally {
      setBusy(false);
    }
  }

  if (!state) return null;
  const text = <span>Notifications<small>{busy ? 'One moment…' : DETAIL[state]}</small></span>;
  if (state !== 'on' && state !== 'off') return <li><div>{text}<BellOff size={20} aria-hidden /></div></li>;

  return (
    <>
      <li>
        <button
          type="button"
          role="switch"
          aria-checked={state === 'on'}
          disabled={busy}
          onClick={() =>
            void run(async () => {
              if (state === 'on') {
                await turnOffPush();
                setState('off');
              } else {
                setState(await turnOnPush());
              }
            }, 'Could not change notifications. Try again.')
          }
        >
          {text}
          <small>{state === 'on' ? 'Turn off' : 'Turn on'}</small>
        </button>
      </li>
      {state === 'on' ? (
        <li>
          <button
            type="button"
            disabled={busy}
            onClick={() =>
              void run(async () => {
                if (!(await sendTestPush())) throw new Error('No saved devices');
                notify('Sent. It should arrive in a few seconds.');
              }, 'Could not send it. Turn notifications off and on, then try again.')
            }
          >
            <span>Send a test<small>To every device with notifications on</small></span>
            <Send size={20} aria-hidden />
          </button>
        </li>
      ) : null}
    </>
  );
}
