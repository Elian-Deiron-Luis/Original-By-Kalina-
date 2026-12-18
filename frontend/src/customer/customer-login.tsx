import { useState } from 'preact/hooks';
import { BrandMark } from '../shared/brand-mark';
import { MailIcon } from '../shared/icons';
import { LanguageToggle } from '../shared/language-toggle';
import { getCopy, type Lang } from './i18n';

type CustomerLoginProps = {
  lang: Lang;
  onLangChange: (lang: Lang) => void;
  onContinue: (email: string) => void;
};

type Provider = 'gmail' | 'email' | 'apple';
type Step = 'email' | 'code';

const PROVIDERS: { id: Provider; placeholder: string }[] = [
  { id: 'gmail', placeholder: 'you@gmail.com' },
  { id: 'email', placeholder: 'you@example.com' },
  { id: 'apple', placeholder: 'you@icloud.com' },
];

const EMAIL_PATTERN = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
const CODE_MINUTES = 10;

function makeCode(): string {
  return String(Math.floor(100000 + Math.random() * 900000));
}

export function CustomerLogin({ lang, onLangChange, onContinue }: CustomerLoginProps) {
  const t = getCopy(lang);
  const [provider, setProvider] = useState<Provider>('email');
  const [email, setEmail] = useState('');
  const [step, setStep] = useState<Step>('email');
  const [sentCode, setSentCode] = useState('');
  const [expiresAt, setExpiresAt] = useState(0);
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  const chosen = PROVIDERS.find((item) => item.id === provider) ?? PROVIDERS[1];
  const chosenWords = t.login.providers[chosen.id];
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
        setError(t.login.errors.emptyEmail);
        return;
      }
      if (!EMAIL_PATTERN.test(cleanEmail)) {
        setError(t.login.errors.invalidEmail);
        return;
      }
      sendCode();
      return;
    }

    if (!code.trim()) {
      setError(t.login.errors.emptyCode);
      return;
    }
    if (Date.now() > expiresAt) {
      setError(t.login.errors.expiredCode);
      return;
    }
    if (code.trim() !== sentCode) {
      setError(t.login.errors.wrongCode);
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
    setInfo(t.login.newCodeInfo);
  }

  return (
    <div class="shop-login">
      <div class="shop-login__card">
        <div class="shop-login__top">
          <BrandMark />
          <LanguageToggle lang={lang} onChange={onLangChange} />
        </div>
        <p class="eyebrow">{t.login.eyebrow}</p>
        <h1>{step === 'email' ? t.login.welcomeTitle : t.login.checkTitle}</h1>
        <p class="shop-login__lead">
          {step === 'email' ? t.login.welcomeLead : t.login.codeLead(cleanEmail)}
        </p>

        <form onSubmit={handleSubmit} noValidate>
          {step === 'email' ? (
            <>
              <div class="shop-login__providers" role="group" aria-label={t.login.providersAria}>
                {PROVIDERS.map((item) => {
                  const words = t.login.providers[item.id];
                  return (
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
                      <strong>{words.label}</strong>
                      <span>{words.hint}</span>
                    </button>
                  );
                })}
              </div>

              <label class="shop-login__field">
                <span>{chosenWords.addressLabel}</span>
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
                <span>{t.login.codeLabel}</span>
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
                {t.login.demoCodePrefix} <strong>{sentCode}</strong>.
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
            {step === 'email' ? t.login.sendCode : t.login.verify}
          </button>
        </form>

        {step === 'code' ? (
          <div class="shop-login__code-actions">
            <button
              type="button"
              class="button button--ghost button--small"
              onClick={resendCode}
            >
              {t.login.newCode}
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
              {t.login.otherEmail}
            </button>
          </div>
        ) : (
          <p class="shop-login__hint">{t.login.hint}</p>
        )}
      </div>
    </div>
  );
}
