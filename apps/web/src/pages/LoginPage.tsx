import { ArrowRight, Compass, Eye, EyeOff, Lock, Map, ShieldCheck, User, Users } from "lucide-react";
import { useState, type FormEvent } from "react";
import { ApiError } from "../api/client";
import { useAuth } from "../auth/AuthContext";

type LoginPageProps = {
  onNavigate: (path: "/dashboard" | "/register") => void;
};

type LoginErrors = {
  email?: string;
  password?: string;
  form?: string;
};

export function LoginPage({ onNavigate }: LoginPageProps) {
  const { login } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<LoginErrors>({});
  const [submitting, setSubmitting] = useState(false);

  function validate() {
    const nextErrors: LoginErrors = {};

    if (!email.trim()) {
      nextErrors.email = "Enter your email address.";
    } else if (!email.includes("@")) {
      nextErrors.email = "Use a valid email address.";
    }

    if (!password) {
      nextErrors.password = "Enter your password.";
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!validate()) {
      return;
    }

    setSubmitting(true);
    setErrors({});

    try {
      await login({ email: email.trim(), password, rememberMe });
      onNavigate("/dashboard");
    } catch (error) {
      setErrors({
        form:
          error instanceof ApiError
            ? error.message
            : "We could not sign you in. Check your details and try again."
      });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="auth-page">
      <section className="auth-card" aria-label="Traveloop login">
        <div className="auth-visual-panel">
          <div className="auth-visual-content">
            <a className="auth-wordmark" href="/login" aria-label="Traveloop login">
              <Compass aria-hidden="true" size={32} />
              <span>Traveloop</span>
            </a>
            <h1>
              Welcome back to your <em>journey</em>.
            </h1>
            <p>Sign in to continue planning beautiful trips, discover new places, and keep every detail in one place.</p>
          </div>

          <div className="auth-feature-strip" aria-label="Traveloop benefits">
            <div className="auth-feature">
              <span className="auth-feature-icon">
                <Map aria-hidden="true" size={22} />
              </span>
              <span>
                <strong>Plan beautifully</strong>
                <span>Organize trips and itineraries with ease.</span>
              </span>
            </div>
            <div className="auth-feature">
              <span className="auth-feature-icon">
                <Compass aria-hidden="true" size={22} />
              </span>
              <span>
                <strong>Save effortlessly</strong>
                <span>Keep favorite places and ideas close.</span>
              </span>
            </div>
            <div className="auth-feature">
              <span className="auth-feature-icon">
                <Users aria-hidden="true" size={22} />
              </span>
              <span>
                <strong>Travel together</strong>
                <span>Share plans and create memories that last.</span>
              </span>
            </div>
          </div>
        </div>

        <div className="auth-form-panel">
          <div className="auth-reassurance">
            <ShieldCheck aria-hidden="true" size={22} />
            <span>Your data is safe with us.</span>
          </div>
          <span className="auth-kicker">
            <Compass aria-hidden="true" size={18} />
            Let's pick up where you left off.
          </span>
          <h1>Log in to Traveloop</h1>

          <form className="auth-form" onSubmit={handleSubmit} noValidate>
            <div className="form-field">
              <label htmlFor="login-email">Email or username</label>
              <div className="input-shell">
                <User aria-hidden="true" size={22} />
                <input
                  id="login-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="Enter your email"
                  aria-describedby={errors.email ? "login-email-error" : undefined}
                />
              </div>
              {errors.email ? (
                <p className="field-error" id="login-email-error">
                  {errors.email}
                </p>
              ) : null}
            </div>

            <div className="form-field">
              <label htmlFor="login-password">Password</label>
              <div className="input-shell password-shell">
                <Lock aria-hidden="true" size={22} />
                <input
                  id="login-password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="Enter your password"
                  aria-describedby={errors.password ? "login-password-error" : undefined}
                />
                <button
                  className="password-toggle"
                  type="button"
                  onClick={() => setShowPassword((current) => !current)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff aria-hidden="true" size={20} /> : <Eye aria-hidden="true" size={20} />}
                </button>
              </div>
              {errors.password ? (
                <p className="field-error" id="login-password-error">
                  {errors.password}
                </p>
              ) : null}
            </div>

            <div className="auth-options">
              <label className="checkbox-row">
                <input
                  name="rememberMe"
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(event) => setRememberMe(event.target.checked)}
                />
                <span>Remember me</span>
              </label>
              <a className="auth-link" href="/login" onClick={(event) => event.preventDefault()}>
                Forgot password?
              </a>
            </div>

            {errors.form ? (
              <p className="form-error" role="alert">
                {errors.form}
              </p>
            ) : null}

            <button className="auth-submit" type="submit" disabled={submitting}>
              {submitting ? "Logging in..." : "Log in to your account"}
              <ArrowRight aria-hidden="true" size={20} />
            </button>
          </form>

          <div className="auth-switch">
            <span>New to Traveloop?</span>
            <button className="auth-link auth-link-button" type="button" onClick={() => onNavigate("/register")}>
              Create an account <ArrowRight aria-hidden="true" size={16} />
            </button>
          </div>
        </div>
      </section>
    </main>
  );
}
