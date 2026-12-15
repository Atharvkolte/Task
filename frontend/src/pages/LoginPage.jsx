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
  const { login, signup, loginDemo } = useAuth();
  const { navigate } = useRouter();

  const [mode, setMode] = useState(getInitialMode); // "login" | "signup"
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    setError("");
  }, [mode]);

  const handleSubmit = (e) => {
    e.preventDefault();
    setError("");

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !trimmedEmail.includes("@")) {
      setError("Please enter a valid email address.");
      return;
    }
    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }

    if (mode === "signup") {
      if (!name.trim()) {
        setError("Please enter your name.");
        return;
      }
      const res = signup({ name, email: trimmedEmail, password });
      if (!res.ok) {
        setError(res.error);
        return;
      }
      navigate("/todo", { replace: true });
      return;
    }

    const res = login(trimmedEmail, password);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    navigate("/todo", { replace: true });
  };

  const handleDemoLogin = () => {
    loginDemo();
    navigate("/todo", { replace: true });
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
            : "Stored locally in your browser for now—ready for backend sync later."}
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
                placeholder="At least 6 characters"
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

          <button type="submit" className="primary-btn login-submit-btn">
            {mode === "login" ? "Log in to Taskly" : "Create Account"}
          </button>
        </form>

        <div className="login-divider">
          <span>or</span>
        </div>

        <button
          type="button"
          className="login-demo-btn"
          onClick={handleDemoLogin}
        >
          Continue with Demo Account
        </button>

        <p className="login-hint">
          Demo credentials: <code>demo@taskly.app</code> / <code>password123</code>
        </p>
      </div>
    </div>
  );
}