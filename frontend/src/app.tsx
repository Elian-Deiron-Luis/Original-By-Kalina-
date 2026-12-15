import { useState } from 'preact/hooks';
import { Dashboard } from './components/dashboard';
import { LoginPage } from './components/login-page';
import {
  clearSession,
  loadSession,
  saveSession,
  type Session,
} from './lib/storage';

export function App() {
  const [session, setSession] = useState<Session | null>(() => loadSession());

  function handleLogin(nextSession: Session) {
    saveSession(nextSession);
    setSession(nextSession);
  }

  function handleSignOut() {
    clearSession();
    setSession(null);
  }

  if (!session) {
    return <LoginPage onLogin={handleLogin} />;
  }

  return <Dashboard session={session} onSignOut={handleSignOut} />;
}
