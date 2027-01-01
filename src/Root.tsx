import { useState } from 'react';
import { App } from './App';
import { forgetUser, savedUser } from './data/auth';
import { useKeyboardInset } from './hooks/useKeyboardInset';
import { LoginScreen } from './screens/LoginScreen';

/** Shows the app when someone is logged in on this device, even offline. Otherwise the login. */
export function Root() {
  useKeyboardInset();
  const [user, setUser] = useState(savedUser);
  if (!user) return <LoginScreen onLogin={setUser} />;
  return (
    <App
      key={user.id}
      user={user}
      onLoggedOut={() => {
        forgetUser();
        setUser(null);
      }}
    />
  );
}
