import { useState } from "preact/hooks";
import { IS_DEMO } from "./api";

interface LoginScreenProps {
  onLogin: (password: string) => Promise<void>;
}

export function LoginScreen({ onLogin }: LoginScreenProps) {
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const showHint = IS_DEMO || import.meta.env.DEV;

  async function submit(event: Event) {
    event.preventDefault();
    setError("");
    if (!password) {
      setError("Please write your passcode.");
      return;
    }
    setSubmitting(true);
    try {
      await onLogin(password);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not sign in.");
      setPassword("");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div class="login-page">
      <section class="login-hero">
        <span class="brand-mark brand-mark-light">K</span>
        <span class="login-eyebrow">Original By Kalina</span>
        <h1>
          Your shop,
          <br />
          your rules.
        </h1>
        <p>
          This is the owner app. Customers only see the catalog. Here you can change everything they see and follow
          every order.
        </p>
        <ul class="login-points">
          <li>
            <strong>Edit products</strong>
            <span>Add, change or hide pieces. Prices, stock, sizes, photos.</span>
          </li>
          <li>
            <strong>Edit the customer storefront</strong>
            <span>Store name, tagline, announcement bar, shipping and contact info.</span>
          </li>
          <li>
            <strong>See customer orders</strong>
            <span>Read what they ordered and move each order from new to delivered.</span>
          </li>
        </ul>
        {IS_DEMO && <span class="login-demo">Demo mode · data stays in this browser</span>}
      </section>

      <section class="login-panel">
        <form class="login-card" onSubmit={submit}>
          <span class="eyebrow">Owner only</span>
          <h2>Welcome back</h2>
          <p class="login-sub">Enter your owner passcode to open the studio. Customers never need this.</p>
          <div class="field">
            <label for="owner-pass">Passcode</label>
            <input
              id="owner-pass"
              type="password"
              value={password}
              autoFocus
              autoComplete="current-password"
              placeholder="Your owner passcode"
              onInput={(e) => setPassword((e.currentTarget as HTMLInputElement).value)}
            />
          </div>
          {error && (
            <p class="alert alert-error" role="alert">
              {error}
            </p>
          )}
          <button type="submit" class="btn btn-primary btn-block" disabled={submitting}>
            {submitting ? "Checking..." : "Enter the owner studio"}
          </button>
          {showHint && (
            <p class="login-hint">
              Local dev passcode: <code>kalina-demo</code>. In production, the owner sets <code>OWNER_PASSWORD</code>.
            </p>
          )}
        </form>
      </section>
    </div>
  );
}
