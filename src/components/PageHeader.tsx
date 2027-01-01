import { ChevronLeft } from 'lucide-react';

type Props = { back: string; title: string; detail: string; onBack: () => void };

export function PageHeader({ back, title, detail, onBack }: Props) {
  return (
    <header className="header page-header">
      <button type="button" onClick={onBack}>
        <ChevronLeft size={17} aria-hidden />
        {back}
      </button>
      <h1>{title}</h1>
      <p>{detail}</p>
    </header>
  );
}
