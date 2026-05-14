import {
  ArrowLeft,
  ArrowRight,
  CalendarCheck,
  Camera,
  Compass,
  Heart,
  Lock,
  Mail,
  MapPin,
  Plus,
  ShieldCheck,
  User,
  WalletCards
} from "lucide-react";
import { useState, type FormEvent } from "react";
import { ApiError } from "../api/client";
import { useAuth } from "../auth/AuthContext";

type RegisterPageProps = {
  onNavigate: (path: "/dashboard" | "/login") => void;
};

type RegisterErrors = {
  firstName?: string;
  lastName?: string;
  email?: string;
  password?: string;
  avatarUrl?: string;
  form?: string;
};

function optionalValue(value: string) {
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

function validUrl(value: string) {
  try {
    new URL(value);
    return true;
  } catch {
    return false;
  }
}

export function RegisterPage({ onNavigate }: RegisterPageProps) {
  const { register } = useAuth();
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [homeCity, setHomeCity] = useState("");
  const [avatarUrl, setAvatarUrl] = useState("");
  const [bio, setBio] = useState("");
  const [rememberMe, setRememberMe] = useState(true);
  const [errors, setErrors] = useState<RegisterErrors>({});
  const [submitting, setSubmitting] = useState(false);

  function validate() {
    const nextErrors: RegisterErrors = {};

    if (!firstName.trim()) {
      nextErrors.firstName = "Enter your first name.";
    }

    if (!lastName.trim()) {
      nextErrors.lastName = "Enter your last name.";
    }

    if (!email.trim()) {
      nextErrors.email = "Enter your email address.";
    } else if (!email.includes("@")) {
      nextErrors.email = "Use a valid email address.";
    }

    if (!password) {
      nextErrors.password = "Create a password.";
    } else if (password.length < 8) {
      nextErrors.password = "Use at least 8 characters.";
    }

    if (avatarUrl.trim() && !validUrl(avatarUrl.trim())) {
      nextErrors.avatarUrl = "Use a full image URL, including https://.";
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
      await register({
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        email: email.trim(),
        password,
        rememberMe,
        homeCity: optionalValue(homeCity),
        avatarUrl: optionalValue(avatarUrl),
        bio: optionalValue(bio)
      });
      onNavigate("/dashboard");
    } catch (error) {
      setErrors({
        form:
          error instanceof ApiError
            ? error.message
            : "We could not create your account. Check your details and try again."
      });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="auth-page">
      <section className="auth-card registration-card" aria-label="Traveloop registration">
        <div className="auth-visual-panel">
          <div className="auth-visual-content">
            <a className="auth-wordmark" href="/login" aria-label="Traveloop login">
              <Compass aria-hidden="true" size={32} />
              <span>Traveloop</span>
            </a>
            <div className="registration-rail-copy">
              <span aria-hidden="true">“</span>
              <p>
                The world is vast and beautiful — let's explore it <em>together</em>.
              </p>
            </div>
          </div>

          <div className="auth-feature-strip registration-feature-strip" aria-label="Registration benefits">
            <div className="auth-feature">
              <span className="auth-feature-icon">
                <MapPin aria-hidden="true" size={22} />
              </span>
              <span>
                <strong>Personalized journeys</strong>
                <span>Plans tailored to your interests and style.</span>
              </span>
            </div>
            <div className="auth-feature">
              <span className="auth-feature-icon">
                <Heart aria-hidden="true" size={22} />
              </span>
              <span>
                <strong>Trusted community</strong>
                <span>Connect with like-minded travelers worldwide.</span>
              </span>
            </div>
            <div className="auth-feature">
              <span className="auth-feature-icon">
                <CalendarCheck aria-hidden="true" size={22} />
              </span>
              <span>
                <strong>Seamless planning</strong>
                <span>Everything you need for unforgettable adventures.</span>
              </span>
            </div>
          </div>
        </div>

        <div className="auth-form-panel registration-form-panel">
          <button className="auth-link auth-back-link" type="button" onClick={() => onNavigate("/login")}>
            <ArrowLeft aria-hidden="true" size={18} />
            Back to login
          </button>
          <div className="auth-reassurance">
            <ShieldCheck aria-hidden="true" size={22} />
            <span>Your data is safe with us.</span>
          </div>

          <div className="registration-heading">
            <h1>
              Create your Traveloop <em>profile</em>
            </h1>
            <p>Tell us a little about yourself so we can build better travel experiences for you.</p>
          </div>

          <div className="photo-control">
            <div className="photo-ring" aria-hidden="true">
              <Camera size={28} />
              <span>
                <Plus size={18} />
              </span>
            </div>
            <strong>Add a profile photo</strong>
            <small>Paste an optional image URL below</small>
          </div>

          <form className="auth-form register-form" onSubmit={handleSubmit} noValidate>
            <div className="auth-form-grid">
              <div className="form-field">
                <label htmlFor="register-firstName">First name</label>
                <div className="input-shell">
                  <User aria-hidden="true" size={22} />
                  <input
                    id="register-firstName"
                    name="firstName"
                    value={firstName}
                    onChange={(event) => setFirstName(event.target.value)}
                    placeholder="Enter your first name"
                    autoComplete="given-name"
                    aria-describedby={errors.firstName ? "register-firstName-error" : undefined}
                  />
                </div>
                {errors.firstName ? (
                  <p className="field-error" id="register-firstName-error">
                    {errors.firstName}
                  </p>
                ) : null}
              </div>

              <div className="form-field">
                <label htmlFor="register-lastName">Last name</label>
                <div className="input-shell">
                  <User aria-hidden="true" size={22} />
                  <input
                    id="register-lastName"
                    name="lastName"
                    value={lastName}
                    onChange={(event) => setLastName(event.target.value)}
                    placeholder="Enter your last name"
                    autoComplete="family-name"
                    aria-describedby={errors.lastName ? "register-lastName-error" : undefined}
                  />
                </div>
                {errors.lastName ? (
                  <p className="field-error" id="register-lastName-error">
                    {errors.lastName}
                  </p>
                ) : null}
              </div>

              <div className="form-field">
                <label htmlFor="register-email">Email address</label>
                <div className="input-shell">
                  <Mail aria-hidden="true" size={22} />
                  <input
                    id="register-email"
                    name="email"
                    type="email"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    placeholder="Enter your email address"
                    autoComplete="email"
                    aria-describedby={errors.email ? "register-email-error" : undefined}
                  />
                </div>
                {errors.email ? (
                  <p className="field-error" id="register-email-error">
                    {errors.email}
                  </p>
                ) : null}
              </div>

              <div className="form-field">
                <label htmlFor="register-password">Password</label>
                <div className="input-shell">
                  <Lock aria-hidden="true" size={22} />
                  <input
                    id="register-password"
                    name="password"
                    type="password"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    placeholder="Create a password"
                    autoComplete="new-password"
                    aria-describedby={errors.password ? "register-password-error" : undefined}
                  />
                </div>
                {errors.password ? (
                  <p className="field-error" id="register-password-error">
                    {errors.password}
                  </p>
                ) : null}
              </div>

              <div className="form-field">
                <label htmlFor="register-homeCity">Home city</label>
                <div className="input-shell">
                  <MapPin aria-hidden="true" size={22} />
                  <input
                    id="register-homeCity"
                    name="homeCity"
                    value={homeCity}
                    onChange={(event) => setHomeCity(event.target.value)}
                    placeholder="Enter your city"
                    autoComplete="address-level2"
                  />
                </div>
              </div>

              <div className="form-field">
                <label htmlFor="register-avatarUrl">Profile photo URL</label>
                <div className="input-shell">
                  <Camera aria-hidden="true" size={22} />
                  <input
                    id="register-avatarUrl"
                    name="avatarUrl"
                    type="url"
                    value={avatarUrl}
                    onChange={(event) => setAvatarUrl(event.target.value)}
                    placeholder="https://..."
                    aria-describedby={errors.avatarUrl ? "register-avatarUrl-error" : undefined}
                  />
                </div>
                {errors.avatarUrl ? (
                  <p className="field-error" id="register-avatarUrl-error">
                    {errors.avatarUrl}
                  </p>
                ) : null}
              </div>

              <div className="form-field full-width">
                <label htmlFor="register-bio">Additional information</label>
                <div className="input-shell textarea-shell">
                  <WalletCards aria-hidden="true" size={22} />
                  <textarea
                    id="register-bio"
                    name="bio"
                    maxLength={500}
                    value={bio}
                    onChange={(event) => setBio(event.target.value)}
                    placeholder="Share your travel style, favorite destinations, or planning notes..."
                  />
                </div>
              </div>
            </div>

            <label className="checkbox-row">
              <input
                name="rememberMe"
                type="checkbox"
                checked={rememberMe}
                onChange={(event) => setRememberMe(event.target.checked)}
              />
              <span>Keep me signed in on this device</span>
            </label>

            {errors.form ? (
              <p className="form-error" role="alert">
                {errors.form}
              </p>
            ) : null}

            <button className="auth-submit" type="submit" disabled={submitting}>
              {submitting ? "Creating account..." : "Create my account"}
              <ArrowRight aria-hidden="true" size={20} />
            </button>

            <div className="privacy-note">
              <ShieldCheck aria-hidden="true" size={18} />
              <span>We respect your privacy and never share your information.</span>
            </div>
          </form>

          <div className="auth-switch">
            <span>Already have an account?</span>
            <button className="auth-link auth-link-button" type="button" onClick={() => onNavigate("/login")}>
              Log in
            </button>
          </div>
        </div>
      </section>
    </main>
  );
}
