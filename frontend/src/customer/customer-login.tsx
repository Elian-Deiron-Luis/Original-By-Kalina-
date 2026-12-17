import { useEffect, useState } from 'preact/hooks';
import {
  IS_DEMO,
  requestCustomerCode,
  resendCustomerCode,
  verifyCustomerCode,
} from '../api';
import { BrandMark } from '../shared/brand-mark';
import { MailIcon } from '../shared/icons';
import { saveCustomerAccount, saveCustomerSession } from './store';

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
const CODE_MINUTES = 5;
const RESEND_SECONDS = 60;

/** Demo mode only: the code shown on screen. */
function makeCode(): string {
  return String(Math.floor(100000 + Math.random() * 900000));
}

export function CustomerLogin({ onContinue }: CustomerLoginProps) {
  const [provider, setProvider] = useState<Provider>('email');
  const [email, setEmail] = useState('');
  const [step, setStep] = useState<Step>('email');
  const [sentCode, setSentCode] = useState('');
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [cooldown, setCooldown] = useState(0);
  const [busy, setBusy] = useState(false);

  const chosen = PROVIDERS.find((item) => item.id === provider) ?? PROVIDERS[1];
  const cleanEmail = email.trim().toLowerCase();

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = window.setTimeout(() => setCooldown(cooldown - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [cooldown]);

  async function sendCode(kind: 'first' | 'again') {
    if (busy) return;
    setError('');
    setInfo('');

    if (IS_DEMO) {
      setSentCode(makeCode());
      setCode('');
      setStep('code');
      if (kind === 'again') setInfo('A new code was made. The old one no longer works.');
      return;
    }

    setBusy(true);
    try {
      const result =
        kind === 'first'
          ? await requestCustomerCode(cleanEmail)
          : await resendCustomerCode(cleanEmail);
      setCode('');
      setStep('code');
      setCooldown(result.cooldown_seconds || RESEND_SECONDS);
      if (kind === 'again') setInfo('A new code was sent. The old one no longer works.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'We could not send the code.');
    } finally {
      setBusy(false);
    }
  }

  async function verifyCode() {
    if (busy) return;
    setError('');

    if (IS_DEMO) {
      if (code.trim() !== sentCode) {
        setError('That code is not right. Check your email and try again.');
        return;
      }
      saveCustomerAccount(cleanEmail);
      onContinue(cleanEmail);
      return;
    }

    setBusy(true);
    try {
      const session = await verifyCustomerCode(cleanEmail, code.trim());
      saveCustomerSession(session);
      onContinue(session.email);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'That code is not right.');
    } finally {
      setBusy(false);
    }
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
      void sendCode('first');
      return;
    }

    if (!/^\d{6}$/.test(code.trim())) {
      setError('Write the 6-digit code from your email.');
      return;
    }
    void verifyCode();
  }

  function useAnotherEmail() {
    setStep('email');
    setCode('');
    setError('');
    setInfo('');
    setSentCode('');
    setCooldown(0);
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
              <label class="shop-login__field shop-login__field--code">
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

              {IS_DEMO ? (
                <p class="shop-login__demo-code">
                  Demo mode: no real email is sent yet. Your code is <strong>{sentCode}</strong>.
                </p>
              ) : (
                <p class="shop-login__expiry">
                  The code expires after {CODE_MINUTES} minutes. Check your spam folder if you do
                  not see it.
                </p>
              )}

              {info && <p class="shop-login__info">{info}</p>}
            </>
          )}

          {error && (
            <p class="shop-login__error" role="alert">
              {error}
            </p>
          )}

          <button type="submit" class="button button--primary button--block" disabled={busy}>
            <MailIcon />
            {busy ? 'Please wait...' : step === 'email' ? 'Send my code' : 'Verify and enter'}
          </button>
        </form>

        {step === 'code' ? (
          <div class="shop-login__code-actions">
            <button
              type="button"
              class="button button--ghost button--small"
              disabled={busy || cooldown > 0}
              onClick={() => void sendCode('again')}
            >
              {cooldown > 0 ? `Send a new code (${cooldown}s)` : 'Send a new code'}
            </button>
            <button
              type="button"
              class="button button--ghost button--small"
              onClick={useAnotherEmail}
            >
              Use another email
            </button>
          </div>
        ) : (
          <p class="shop-login__hint">
            {IS_DEMO
              ? 'Your account is based on this email. This demo does not ask for a password and nothing is sent to a server.'
              : 'We email you a 6-digit code. No password needed.'}
          </p>
        )}
      </div>
    </div>
  );
}
