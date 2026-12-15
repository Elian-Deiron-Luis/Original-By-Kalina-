import type { JSX } from 'preact';
import { useRef, useState } from 'preact/hooks';
import { DEMO_ACCOUNT } from '../lib/demo';
import { buildDemoSession, type Session } from '../lib/storage';
import { BrandMark } from './brand-mark';
import {
  AlertIcon,
  ArrowRightIcon,
  EyeIcon,
  EyeOffIcon,
  LockIcon,
  MailIcon,
  SparkleIcon,
} from './icons';

type LoginPageProps = {
  onLogin: (session: Session) => void;
};

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function LoginPage({ onLogin }: LoginPageProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);
  const submitRef = useRef<HTMLButtonElement>(null);

  function clearError() {
    if (error) setError('');
  }

  function fillDemoDetails() {
    setEmail(DEMO_ACCOUNT.email);
    setPassword(DEMO_ACCOUNT.password);
    setShowPassword(false);
    setError('');
    submitRef.current?.focus();
  }

  function handleSubmit(event: JSX.TargetedEvent<HTMLFormElement, Event>) {
    event.preventDefault();
    const cleanEmail = email.trim().toLowerCase();

    if (!cleanEmail || !password) {
      setError('Enter your email and password to continue.');
      (!cleanEmail ? emailRef : passwordRef).current?.focus();
      return;
    }

    if (!EMAIL_PATTERN.test(cleanEmail)) {
      setError('That email address doesn’t look right. Check it and try again.');
      emailRef.current?.focus();
      return;
    }

    if (cleanEmail !== DEMO_ACCOUNT.email || password !== DEMO_ACCOUNT.password) {
      setError('Those details don’t match the demo account. Use the demo details below.');
      passwordRef.current?.focus();
      passwordRef.current?.select();
      return;
    }

    setError('');
    onLogin(buildDemoSession());
  }

  return (
    <div class="login-page">
      <aside class="login-visual" aria-label="Original By Kalina studio">
        <img
          class="login-visual__image"
          src="/images/atelier-rack.jpg"
          alt=""
        />
        <div class="login-visual__top">
          <BrandMark tone="light" />
          <span class="login-visual__badge">Studio preview</span>
        </div>

        <div class="login-visual__content">
          <p class="eyebrow">The studio</p>
          <h1>
            A wardrobe
            <br />
            with intention.
          </h1>
          <p>
            Considered pieces for everyday dressing — shirts, tees and shoes, gathered in one calm
            place.
          </p>
        </div>

        <div class="login-visual__footer">
          <span>Original By Kalina</span>
          <span>Est. 2026</span>
        </div>
      </aside>

      <main class="login-panel">
        <div class="login-panel__inner">
          <div class="login-mobile-brand">
            <BrandMark />
          </div>

          <header class="login-heading">
            <p class="eyebrow">Welcome back</p>
            <h2>Step into your studio.</h2>
            <p>
              Sign in to see today’s collection overview and keep shaping Original By Kalina.
            </p>
          </header>

          <form class="login-form" onSubmit={handleSubmit} noValidate>
            <div class="form-field">
              <label for="login-email">Email address</label>
              <div class="input-wrap">
                <span class="input-wrap__icon">
                  <MailIcon />
                </span>
                <input
                  ref={emailRef}
                  id="login-email"
                  name="email"
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  placeholder="you@example.com"
                  value={email}
                  onInput={(event) => {
                    setEmail(event.currentTarget.value);
                    clearError();
                  }}
                  aria-invalid={error ? 'true' : undefined}
                  aria-describedby={error ? 'login-error' : undefined}
                />
              </div>
            </div>

            <div class="form-field">
              <label for="login-password">Password</label>
              <div class="input-wrap">
                <span class="input-wrap__icon">
                  <LockIcon />
                </span>
                <input
                  ref={passwordRef}
                  id="login-password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  value={password}
                  onInput={(event) => {
                    setPassword(event.currentTarget.value);
                    clearError();
                  }}
                  aria-invalid={error ? 'true' : undefined}
                  aria-describedby={error ? 'login-error' : undefined}
                />
                <button
                  type="button"
                  class="input-toggle"
                  onClick={() => setShowPassword((visible) => !visible)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  aria-pressed={showPassword}
                >
                  {showPassword ? <EyeOffIcon /> : <EyeIcon />}
                </button>
              </div>
            </div>

            {error && (
              <div id="login-error" class="form-error" role="alert">
                <AlertIcon />
                <span>{error}</span>
              </div>
            )}

            <button
              ref={submitRef}
              type="submit"
              class="button button--primary button--block login-submit"
            >
              Enter the studio
              <ArrowRightIcon />
            </button>
          </form>

          <section class="demo-card" aria-label="Demo account details">
            <div class="demo-card__head">
              <span class="demo-card__icon">
                <SparkleIcon />
              </span>
              <div>
                <strong>Try the demo account</strong>
                <span>No real account needed. Everything stays in this browser.</span>
              </div>
            </div>

            <dl class="demo-card__rows">
              <div class="demo-card__row">
                <dt>Email</dt>
                <dd>
                  <code>{DEMO_ACCOUNT.email}</code>
                </dd>
              </div>
              <div class="demo-card__row">
                <dt>Password</dt>
                <dd>
                  <code>{DEMO_ACCOUNT.password}</code>
                </dd>
              </div>
            </dl>

            <button type="button" class="demo-fill" onClick={fillDemoDetails}>
              Fill demo details
              <ArrowRightIcon />
            </button>
          </section>

          <p class="login-footnote">Frontend demo · saved in this browser only</p>
        </div>
      </main>
    </div>
  );
}
