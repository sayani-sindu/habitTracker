import { CalendarDays, ChevronDown, CloudOff, Flame, Layers, ListTodo, Menu, Sunrise, X } from 'lucide-react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Brand } from '../components/Brand';
import { Link } from '../components/Link';
import { savedUser } from '../data/auth';
import type { Space } from '../domain/tasks';
import { scrollToHash } from '../hooks/usePath';
import { Notebook } from './Drawings';

const PRODUCT = [
  { href: '/features#tasks', Icon: ListTodo, colour: 'teal', title: 'Tasks', text: 'For today or any date' },
  { href: '/features#leftovers', Icon: Sunrise, colour: 'amber', title: 'Leftovers', text: 'Nothing quietly disappears' },
  { href: '/features#habits', Icon: Flame, colour: 'coral', title: 'Habits', text: 'Schedules and streaks' },
  { href: '/features#calendar', Icon: CalendarDays, colour: 'purple', title: 'Calendar', text: 'Every day at a glance' },
  { href: '/features#spaces', Icon: Layers, colour: 'teal', title: 'Work and Personal', text: 'Two separate spaces' },
  { href: '/features#sync', Icon: CloudOff, colour: 'purple', title: 'Offline and sync', text: 'On all your devices' },
];
const PAGES = [
  { href: '/how-it-works', title: 'How it works' },
  { href: '/install', title: 'Get the app' },
  { href: '/help', title: 'Help' },
  { href: '/about', title: 'About' },
];

/** Opens the app for someone already logged in, and registration for everyone else. */
export function StartLink({ className = '' }: { className?: string }) {
  const loggedIn = savedUser() !== null;
  return (
    <Link href={loggedIn ? '/' : '/register'} className={`link-button ${className}`}>
      {loggedIn ? 'Open Daybook' : 'Create an account'}
    </Link>
  );
}

function SiteHeader() {
  const [open, setOpen] = useState<'product' | 'menu' | null>(null);
  const bar = useRef<HTMLElement>(null);
  const loggedIn = savedUser() !== null;

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(null);
    const onPress = (e: PointerEvent) => !bar.current?.contains(e.target as Node) && setOpen(null);
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onPress);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', onPress);
    };
  }, [open]);

  const close = () => setOpen(null);
  const product = (
    <ul className="product-links">
      {PRODUCT.map(({ href, Icon, colour, title, text }) => (
        <li key={href}>
          <Link href={href} onClick={close}>
            <span className="feature-icon" data-colour={colour}><Icon size={20} aria-hidden /></span>
            <span><strong>{title}</strong>{text}</span>
          </Link>
        </li>
      ))}
    </ul>
  );

  return (
    <header className="home-bar" ref={bar}>
      <div className="home-nav wrap">
        <Link href={loggedIn ? '/home' : '/'} aria-label="Daybook home" className="home-logo" onClick={close}><Brand /></Link>
        <nav className="home-sections" aria-label="Website">
          <button type="button" aria-expanded={open === 'product'} onClick={() => setOpen(open === 'product' ? null : 'product')}>
            Features<ChevronDown size={17} aria-hidden />
          </button>
          {PAGES.map(({ href, title }) => <Link key={href} href={href} onClick={close}>{title}</Link>)}
        </nav>
        <nav aria-label="Account" className="home-account">
          {loggedIn ? (
            <Link href="/" className="link-button">Open Daybook</Link>
          ) : (
            <>
              <Link href="/login" className="link-button plain">Log in</Link>
              <Link href="/register" className="link-button">Register</Link>
            </>
          )}
          <button
            type="button"
            className="menu-button"
            aria-label={open === 'menu' ? 'Close menu' : 'Open menu'}
            aria-expanded={open === 'menu'}
            onClick={() => setOpen(open === 'menu' ? null : 'menu')}
          >
            {open === 'menu' ? <X size={24} aria-hidden /> : <Menu size={24} aria-hidden />}
          </button>
        </nav>
      </div>
      {open ? (
        <div className="menu-panel" data-menu={open}>
          <div className="wrap">
            {product}
            {open === 'menu' ? (
              <ul className="page-links">
                {PAGES.map(({ href, title }) => <li key={href}><Link href={href} onClick={close}>{title}</Link></li>)}
                {loggedIn ? null : <li><Link href="/login" onClick={close}>Log in</Link></li>}
              </ul>
            ) : (
              <Link href="/features" className="all-features" onClick={close}>See all features</Link>
            )}
          </div>
        </div>
      ) : null}
    </header>
  );
}

const FOOTER = [
  { title: 'Features', links: [...PRODUCT.map(({ href, title }) => ({ href, title }))] },
  { title: 'Get started', links: [{ href: '/how-it-works', title: 'How it works' }, { href: '/install', title: 'Get the app' }, { href: '/register', title: 'Register' }, { href: '/login', title: 'Log in' }] },
  { title: 'Daybook', links: [{ href: '/about', title: 'About' }, { href: '/help', title: 'Help' }, { href: '/privacy', title: 'Privacy' }] },
];

/** The menu, footer and title shared by every page of the website. */
export function SiteLayout({ title, space = 'personal', children }: { title: string; space?: Space; children: ReactNode }) {
  useEffect(() => {
    document.title = title;
    scrollToHash();
    return () => {
      document.title = 'Daybook';
    };
  }, [title]);

  return (
    <div className="home" data-space={space}>
      <SiteHeader />
      <main>{children}</main>
      <footer className="home-end">
        <div className="wrap">
          <div className="end-call">
            <Notebook />
            <h2>Start with one thing</h2>
            <p>What’s on your mind right now? Write that down first.</p>
            <StartLink className="light big" />
          </div>
          <div className="foot-columns">
            <div>
              <Brand />
              <p>A calm place for your tasks and habits.</p>
            </div>
            {FOOTER.map((column) => (
              <nav key={column.title} aria-label={`${column.title} links`}>
                <strong>{column.title}</strong>
                {column.links.map(({ href, title: name }) => <Link key={href} href={href}>{name}</Link>)}
              </nav>
            ))}
          </div>
        </div>
      </footer>
    </div>
  );
}

/** The opening of every page except the home page. */
export function PageTop({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="page-top">
      <div className="wrap">
        <h1>{title}</h1>
        <p>{children}</p>
      </div>
    </div>
  );
}
