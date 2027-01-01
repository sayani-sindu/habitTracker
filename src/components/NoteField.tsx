import { Pencil } from 'lucide-react';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';

type Props = { label: string; saved: string; onSave: (text: string) => void };

/** A one-line note. Saves as you type, so closing the app never loses it. Long text wraps. */
export function NoteField({ label, saved, onSave }: Props) {
  const [text, setText] = useState(saved);
  const ref = useRef<HTMLTextAreaElement>(null);

  // Shows a note changed on another device, unless it is being typed in here.
  useEffect(() => {
    if (document.activeElement !== ref.current) setText(saved);
  }, [saved]);

  useLayoutEffect(() => {
    const field = ref.current;
    if (!field) return;
    field.style.height = 'auto';
    field.style.height = `${field.scrollHeight}px`;
  }, [text]);

  return (
    <label className="note">
      {text ? null : <Pencil size={16} aria-hidden />}
      <textarea
        ref={ref}
        rows={1}
        value={text}
        aria-label={label}
        placeholder="Add a note"
        maxLength={200}
        enterKeyHint="done"
        onChange={(e) => {
          const next = e.target.value.replace(/\s*\n\s*/g, ' ');
          setText(next);
          onSave(next);
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
            e.preventDefault();
            e.currentTarget.blur();
          }
        }}
      />
    </label>
  );
}
