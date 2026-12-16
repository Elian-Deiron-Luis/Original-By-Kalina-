import { useState } from 'preact/hooks';
import { BrandMark } from '../shared/brand-mark';
import { MailIcon } from '../shared/icons';

type CustomerLoginProps = {
  onContinue: (email: string) => void;
};

type Provider = 'gmail' | 'email' | 'apple';

const PROVIDERS: { id: Provider; label: string; hint: string; placeholder: string }[] = [
  { id: 'gmail', label: 'Gmail', hint: 'Google account', placeholder: 'you@gmail.com' },
  { id: 'email', label: 'Email', hint: 'Any account', placeholder: 'you@example.com' },
  { id: 'apple', label: 'Apple', hint: 'iCloud account', placeholder: 'you@icloud.com' },
];

const EMAIL_PATTERN = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

export function CustomerLogin({ onContinue }: CustomerLoginProps) {
  const [provider, setProvider] = useState<Provider>('email');
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');

  const chosen = PROVIDERS.find((item) => item.id === provider) ?? PROVIDERS[1];

  function handleSubmit(event: Event) {
    event.preventDefault();
    const clean = email.trim().toLowerCase();
    if (!clean) {
      setError('Enter your Gmail, email or Apple account first.');
      return;
    }
    if (!EMAIL_PATTERN.test(clean)) {
      setError('That does not look like an email. For example: you@gmail.com');
      return;
    }
    setError('');
    onContinue(clean);
  }

  return (
    <div class="shop-login">
      <div class="shop-login__card">
        <BrandMark />
        <p class="eyebrow">Original By Kalina · Customer app</p>
        <h1>Welcome to the studio.</h1>
        <p class="shop-login__lead">
          You must sign in before you enter. Use your Gmail, email or Apple account.
        </p>

        <form onSubmit={handleSubmit} noValidate>
          <div class="shop-login__providers" role="group" aria-label="Sign in with">
            {PROVIDERS.map((item) => (
              <button
                key={item.id}
                type="button"
                class={`shop-login__provider ${
                  provider === item.id ? 'shop-login__provider--active' : ''
                }`}
                aria-pressed={provider === item.id}
                onClick={() => {
                  setProvider(item.id);
                  setError('');
                }}
              >
                <strong>{item.label}</strong>
                <span>{item.hint}</span>
              </button>
            ))}
          </div>

          <label class="shop-login__field">
            <span>{chosen.label} address</span>
            <input
              type="email"
              autoComplete="email"
              placeholder={chosen.placeholder}
              value={email}
              maxLength={120}
              onInput={(event) => {
                setEmail(event.currentTarget.value);
                setError('');
              }}
            />
          </label>

          {error && (
            <p class="shop-login__error" role="alert">
              {error}
            </p>
          )}

          <button type="submit" class="button button--primary button--block">
            <MailIcon />
            Enter the customer app
          </button>
        </form>

        <p class="shop-login__hint">
          Your account is based on this email. This demo does not ask for a password and nothing
          is sent to a server.
        </p>
      </div>
    </div>
  );
}
