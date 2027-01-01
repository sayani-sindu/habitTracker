import { useEffect, useState } from 'react';
import { App } from './App';
import { forgetUser, savedUser } from './data/auth';
import { useKeyboardInset } from './hooks/useKeyboardInset';
import { navigate, usePath } from './hooks/usePath';
import { AuthScreen } from './screens/AuthScreen';
import { HomePage } from './site/HomePage';
import { SITE_PAGES } from './site/pages';

const isInstalled = () => window.matchMedia('(display-mode: standalone)').matches;

/**
 * `/` is the app for someone logged in on this device, even offline, and the home page for anyone else.
 * An installed app skips the home page. The other website pages open for everyone.
 */
export function Root() {
  useKeyboardInset();
  const path = usePath();
  const [user, setUser] = useState(savedUser);
  const SitePage = SITE_PAGES[path];
  const known = path === '/' || path === '/login' || path === '/register';

  useEffect(() => {
    if (!SitePage && (user ? path !== '/' : !known)) navigate('/', true);
  }, [user, path, known, SitePage]);

  if (SitePage) return <SitePage key={path} />;

  if (user) {
    return (
      <App
        key={user.id}
        user={user}
        onLoggedOut={() => {
          forgetUser();
          setUser(null);
          navigate('/login', true);
        }}
      />
    );
  }
  if (path === '/register') return <AuthScreen key="register" mode="register" onLogin={setUser} />;
  if (path === '/login' || isInstalled()) return <AuthScreen key="login" mode="login" onLogin={setUser} />;
  return <HomePage />;
}
