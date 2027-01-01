import { useEffect } from 'react';

export type ToastMessage = { id: number; text: string; undo?: () => void };

export function Toast({ message, onClose }: { message: ToastMessage | null; onClose: () => void }) {
  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(onClose, message.undo ? 6000 : 2000);
    return () => clearTimeout(timer);
  }, [message?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="toast-area" role="status">
      {message ? (
        <div className="toast">
          <span>{message.text}</span>
          {message.undo ? (
            <button
              type="button"
              onClick={() => {
                message.undo?.();
                onClose();
              }}
            >
              Undo
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
