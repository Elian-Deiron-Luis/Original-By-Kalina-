import { useState } from 'preact/hooks';
import { BrandMark } from '../shared/brand-mark';
import { MailIcon } from '../shared/icons';

type CustomerLoginProps = {
  onContinue: (email: string) => void;
};

const EMAIL_PATTERN = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

export function CustomerLogin({ onContinue }: CustomerLoginProps) {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');

  function handleSubmit(event: Event) {
    event.preventDefault();
    const clean = email.trim().toLowerCase();
    if (!EMAIL_PATTERN.test(clean)) {
      setError('Enter your email. For example: you@gmail.com');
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
          Sign in with your Gmail, email or Apple account to see the catalog and your orders.
        </p>

        <form onSubmit={handleSubmit} noValidate>
          <label class="shop-login__field">
            <span>Email</span>
            <input
              type="email"
              autoComplete="email"
              placeholder="you@gmail.com"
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
            Continue
          </button>
        </form>

        <p class="shop-login__hint">
          Use the email of your Gmail, iCloud (Apple) or any other account. This demo does not ask
          for a password.
        </p>
      </div>
    </div>
  );
}
