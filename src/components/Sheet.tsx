import { useEffect, useRef, type ReactNode } from 'react';

type Props = { title: string; onClose: () => void; children: ReactNode };

/** A panel that slides up over the screen. Tapping outside or pressing Escape closes it. */
export function Sheet({ title, onClose, children }: Props) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, []);

  return (
    <dialog
      ref={ref}
      className="sheet"
      aria-label={title}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === ref.current) onClose();
      }}
    >
      <div className="sheet-body">
        <div className="grip" aria-hidden />
        {/* Takes first focus, so opening a sheet does not open the keyboard. */}
        <h2 tabIndex={-1} autoFocus>{title}</h2>
        {children}
      </div>
    </dialog>
  );
}
