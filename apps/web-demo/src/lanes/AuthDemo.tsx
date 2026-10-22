// The sign-in page (templates/auth) as a demo view: <AuthPage> and
// <AuthForm> from @starlove/ui-react, on the full turn. Nobody signs in here:
// submitting shows the error region at work.
import { useState, type FormEvent } from 'react';
import { AuthForm, AuthPage, ThemeSwitch } from '@starlove/ui-react';

export function AuthDemo() {
  const [error, setError] = useState('');
  const submit = (e: FormEvent) => {
    e.preventDefault();
    setError('This demo signs nobody in: here is where the server’s message would show.');
  };
  return (
    <AuthPage
      star="/Starscape-Star.png"
      brand={
        <>
          <img src="/Starscape-Star.png" alt="" width={28} height={28} /> <span>Starscape</span>
        </>
      }
      lede="Pick up where you left off."
      alt={
        <button type="button" data-variant="ghost" onClick={() => setError('Passkeys are the app’s to wire up; this demo has none.')}>
          Sign in with a passkey
        </button>
      }
      note={
        <>
          No account yet? <a href="#sign-in">Create one</a>.
        </>
      }
      tools={<ThemeSwitch />}
    >
      <AuthForm onSubmit={submit} error={error} forgot={<a className="auth-forgot" href="#sign-in">Forgot your password?</a>} />
    </AuthPage>
  );
}
