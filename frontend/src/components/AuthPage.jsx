import { useState } from "react";
import { api } from "../services/api";

export default function AuthPage({ onLoginSuccess }) {
  const [isSignup, setIsSignup] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    const trimmedEmail = email.trim();
    const trimmedName = name.trim();

    if (isSignup && trimmedName.length < 2) {
      setError("Please enter your full name (at least 2 characters).");
      return;
    }

    if (!trimmedEmail || !trimmedEmail.includes("@")) {
      setError("Please enter a valid email address.");
      return;
    }

    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }

    setSubmitting(true);
    try {
      if (isSignup) {
        await api.register({
          name: trimmedName,
          email: trimmedEmail,
          password,
        });
        setSuccess("Account created successfully! Please log in.");
        setIsSignup(false);
        setPassword("");
      } else {
        const data = await api.login({ email: trimmedEmail, password });
        onLoginSuccess(data.token, data.user);
      }
    } catch (err) {
      setError(err.message || "Authentication failed");
    } finally {
      setSubmitting(false);
    }
  };

  const toggleMode = () => {
    setIsSignup((prev) => !prev);
    setError("");
    setSuccess("");
  };

  return (
    <div className="auth-page">
      <div className="auth-shell">
        <div className="auth-brand-panel">
          <div className="brand-mark">
            <span className="brand-dot" />
            <span className="brand-name">
              Money<span>Mate</span>
            </span>
          </div>
          <h2>Smart personal finance, built for clarity.</h2>
          <p>
            Track monthly cashflow, set category budgets, manage recurring bills,
            and hit your savings goals from one clean dashboard.
          </p>
          <ul className="auth-highlights">
            <li>Monthly &amp; yearly financial history preserved automatically</li>
            <li>Real-time category budgets with overspending alerts</li>
            <li>Interactive Recharts income, expense &amp; trend analytics</li>
          </ul>
        </div>

        <form className="auth-card" onSubmit={handleSubmit} noValidate>
          <div className="auth-card-header">
            <div className="mobile-brand">
              Money<span>Mate</span>
            </div>
            <h1>{isSignup ? "Create Account" : "Welcome Back"}</h1>
            <p className="auth-subtitle">
              {isSignup
                ? "Start tracking your finances in seconds."
                : "Sign in to access your financial dashboard."}
            </p>
          </div>

          {error && (
            <div className="alert alert-error" role="alert">
              {error}
            </div>
          )}
          {success && (
            <div className="alert alert-success" role="status">
              {success}
            </div>
          )}

          {isSignup && (
            <div className="form-group">
              <label htmlFor="auth-name">Full Name</label>
              <input
                id="auth-name"
                type="text"
                placeholder="Enter your full name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>
          )}

          <div className="form-group">
            <label htmlFor="auth-email">Email Address</label>
            <input
              id="auth-email"
              type="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="auth-password">Password</label>
            <input
              id="auth-password"
              type="password"
              placeholder="Minimum 6 characters"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          <button type="submit" className="btn btn-primary btn-full" disabled={submitting}>
            {submitting
              ? isSignup
                ? "Creating Account..."
                : "Signing In..."
              : isSignup
              ? "Create Account"
              : "Sign In"}
          </button>

          <p className="auth-switch">
            {isSignup ? "Already have an account?" : "New to MoneyMate?"}{" "}
            <button type="button" className="link-button" onClick={toggleMode}>
              {isSignup ? "Sign In" : "Create Account"}
            </button>
          </p>
        </form>
      </div>
    </div>
  );
}
