import { NotebookPen } from 'lucide-react';

export function Brand() {
  return (
    <span className="brand">
      <span className="brand-mark"><NotebookPen size={18} aria-hidden /></span>
      Daybook
    </span>
  );
}
