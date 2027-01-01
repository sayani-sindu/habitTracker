import { ChevronLeft } from 'lucide-react';

type Props = { title: string; detail: string; back?: string; onBack?: () => void };

export function PageHeader({ back, title, detail, onBack }: Props) {
  return (
    <header className="header page-header">
      {onBack ? (
        <button type="button" onClick={onBack}>
          <ChevronLeft size={17} aria-hidden />
          {back}
        </button>
      ) : null}
      <h1>{title}</h1>
      <p>{detail}</p>
    </header>
  );
}
