import { useState } from 'preact/hooks';
import { BrandMark } from '../shared/brand-mark';
import { MailIcon } from '../shared/icons';

type CustomerLoginProps = {
  onContinue: (email: string) => void;
};

type Provider = 'gmail' | 'email' | 'apple';
type Step = 'email' | 'code';

const PROVIDERS: { id: Provider; label: string; hint: string; placeholder: string }[] = [
  { id: 'gmail', label: 'Gmail', hint: 'Google account', placeholder: 'you@gmail.com' },
  { id: 'email', label: 'Email', hint: 'Any account', placeholder: 'you@example.com' },
  { id: 'apple', label: 'Apple', hint: 'iCloud account', placeholder: 'you@icloud.com' },
];

const EMAIL_PATTERN = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
const CODE_MINUTES = 10;

function makeCode(): string {
  return String(Math.floor(100000 + Math.random() * 900000));
}

export function CustomerLogin({ onContinue }: CustomerLoginProps) {
  const [provider, setProvider] = useState<Provider>('email');
  const [email, setEmail] = useState('');
  const [step, setStep] = useState<Step>('email');
  const [sentCode, setSentCode] = useState('');
  const [expiresAt, setExpiresAt] = useState(0);
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  const chosen = PROVIDERS.find((item) => item.id === provider) ?? PROVIDERS[1];
  const cleanEmail = email.trim().toLowerCase();

  function sendCode() {
    setSentCode(makeCode());
    setExpiresAt(Date.now() + CODE_MINUTES * 60 * 1000);
    setCode('');
    setStep('code');
    setError('');
    setInfo('');
  }

  function handleSubmit(event: Event) {
    event.preventDefault();

    if (step === 'email') {
      if (!cleanEmail) {
        setError('Enter your Gmail, email or Apple account first.');
        return;
      }
      if (!EMAIL_PATTERN.test(cleanEmail)) {
        setError('That does not look like an email. For example: you@gmail.com');
        return;
      }
      sendCode();
      return;
    }

    if (!code.trim()) {
      setError('Write the code from your email.');
      return;
    }
    if (Date.now() > expiresAt) {
      setError('That code expired. Send a new one.');
      return;
    }
    if (code.trim() !== sentCode) {
      setError('That code is not right. Check your email and try again.');
      return;
    }
    setError('');
    onContinue(cleanEmail);
  }

  function resendCode() {
    setSentCode(makeCode());
    setExpiresAt(Date.now() + CODE_MINUTES * 60 * 1000);
    setCode('');
    setError('');
    setInfo('A new code was made. The old one no longer works.');
  }

  return (
    <div class="shop-login">
      <div class="shop-login__card">
        <BrandMark />
        <p class="eyebrow">Original By Kalina · Customer app</p>
        <h1>{step === 'email' ? 'Welcome to the studio.' : 'Check your email.'}</h1>
        <p class="shop-login__lead">
          {step === 'email'
            ? 'You must sign in before you enter. Use your Gmail, email or Apple account.'
            : `Enter the 6-digit code for ${cleanEmail}.`}
        </p>

        <form onSubmit={handleSubmit} noValidate>
          {step === 'email' ? (
            <>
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
            </>
          ) : (
            <>
              <label class="shop-login__field">
                <span>Verification code</span>
                <input
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  placeholder="123456"
                  maxLength={6}
                  value={code}
                  onInput={(event) => {
                    setCode(event.currentTarget.value);
                    setError('');
                  }}
                />
              </label>

              <p class="shop-login__demo-code">
                Demo mode: no real email is sent yet. Your code is <strong>{sentCode}</strong>.
              </p>

              {info && <p class="shop-login__info">{info}</p>}
            </>
          )}

          {error && (
            <p class="shop-login__error" role="alert">
              {error}
            </p>
          )}

          <button type="submit" class="button button--primary button--block">
            <MailIcon />
            {step === 'email' ? 'Send my code' : 'Verify and enter'}
          </button>
        </form>

        {step === 'code' ? (
          <div class="shop-login__code-actions">
            <button
              type="button"
              class="button button--ghost button--small"
              onClick={resendCode}
            >
              Send a new code
            </button>
            <button
              type="button"
              class="button button--ghost button--small"
              onClick={() => {
                setStep('email');
                setError('');
                setInfo('');
              }}
            >
              Use another email
            </button>
          </div>
        ) : (
          <p class="shop-login__hint">
            Your account is based on this email. This demo does not ask for a password and nothing
            is sent to a server.
          </p>
        )}
      </div>
    </div>
  );
}
