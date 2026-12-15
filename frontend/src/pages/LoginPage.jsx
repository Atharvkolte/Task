import { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext.jsx";
import { RouteLink, useRouter } from "../router/Router.jsx";
import { AlertIcon, CheckIcon } from "../components/common/Icons.jsx";
import "./LoginPage.css";

function getInitialMode() {
  const params = new URLSearchParams(window.location.search);
  return params.get("mode") === "signup" ? "signup" : "login";
}

export default function LoginPage() {
  const { login, signup } = useAuth();
  const { navigate } = useRouter();

  const [mode, setMode] = useState(getInitialMode); // "login" | "signup"
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setError("");
  }, [mode]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setError("");

    const trimmedEmail = email.trim();
    const trimmedName = name.trim();

    if (!trimmedEmail || !trimmedEmail.includes("@")) {
      setError("Please enter a valid email address.");
      return;
    }

    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }

    if (mode === "signup" && !trimmedName) {
      setError("Please enter your name.");
      return;
    }

    setSubmitting(true);

    try {
      const res =
        mode === "signup"
          ? await signup({
              name: trimmedName,
              email: trimmedEmail,
              password,
            })
          : await login(trimmedEmail, password);

      if (!res.ok) {
        setError(res.error);
        return;
      }

      navigate("/todo", { replace: true });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="login-page">
      <div className="login-top-bar">
        <RouteLink to="/" className="login-back-link">
          ← Back to Home
        </RouteLink>
      </div>

      <div className="login-card fade-in">
        <div className="login-brand">
          <span className="login-brand-mark">
            <CheckIcon size={15} />
          </span>
          <span>Taskly</span>
        </div>

        <h1 className="login-title">
          {mode === "login" ? "Welcome back" : "Create your account"}
        </h1>
        <p className="login-subtitle">
          {mode === "login"
            ? "Sign in to access your tasks, calendar, and habit streaks."
            : "Create an account to sync your tasks, calendar, and habit streaks."}
        </p>

        {/* Mode Switcher */}
        <div className="login-tabs" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={mode === "login"}
            className={`login-tab ${mode === "login" ? "active" : ""}`}
            onClick={() => setMode("login")}
          >
            Log in
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === "signup"}
            className={`login-tab ${mode === "signup" ? "active" : ""}`}
            onClick={() => setMode("signup")}
          >
            Sign up
          </button>
        </div>

        {error && (
          <div className="login-error" role="alert">
            <AlertIcon />
            <span>{error}</span>
          </div>
        )}

        <form className="login-form" onSubmit={handleSubmit} noValidate>
          {mode === "signup" && (
            <div className="login-field">
              <label htmlFor="auth-name">Full name</label>
              <input
                id="auth-name"
                type="text"
                placeholder="Atharva Kolte"
                value={name}
                onChange={(e) => setName(e.target.value)}
                autoComplete="name"
                required
              />
            </div>
          )}

          <div className="login-field">
            <label htmlFor="auth-email">Email address</label>
            <input
              id="auth-email"
              type="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
              required
            />
          </div>

          <div className="login-field">
            <label htmlFor="auth-password">Password</label>
            <div className="login-password-wrap">
              <input
                id="auth-password"
                type={showPassword ? "text" : "password"}
                placeholder="At least 8 characters"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete={mode === "login" ? "current-password" : "new-password"}
                required
              />
              <button
                type="button"
                className="login-toggle-pw"
                onClick={() => setShowPassword((prev) => !prev)}
              >
                {showPassword ? "Hide" : "Show"}
              </button>
            </div>
          </div>

          <button
            type="submit"
            className="primary-btn login-submit-btn"
            disabled={submitting}
          >
            {submitting
              ? "Please wait..."
              : mode === "login"
                ? "Log in to Taskly"
                : "Create Account"}
          </button>
        </form>
      </div>
    </div>
  );
}