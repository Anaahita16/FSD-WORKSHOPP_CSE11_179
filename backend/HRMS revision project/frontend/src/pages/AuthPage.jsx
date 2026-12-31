import { useState } from "react";
import { Lock, Mail, User, KeyRound, ArrowRight, CheckCircle2 } from "lucide-react";
import api from "../services/api";
import { useAuth } from "../context/useAuth";

export default function AuthPage() {
  const { login, register } = useAuth();
  const [mode, setMode] = useState("login"); // login | register | forgot | reset
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    resetToken: "",
    newPassword: ""
  });
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [generatedToken, setGeneratedToken] = useState("");
  const [submitting, setSubmitting] = useState(false);

  function switchMode(nextMode) {
    setMode(nextMode);
    setError("");
    setInfo("");
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setInfo("");
    setSubmitting(true);

    try {
      if (mode === "login") {
        await login(form.email, form.password);
      } else if (mode === "register") {
        await register(form.name, form.email, form.password);
      } else if (mode === "forgot") {
        const { data } = await api.post("/auth/forgot-password", { email: form.email });
        setGeneratedToken(data.resetToken || "");
        setForm((prev) => ({ ...prev, resetToken: data.resetToken || "" }));
        setInfo(data.message);
        setMode("reset");
      } else if (mode === "reset") {
        const { data } = await api.post(`/auth/reset-password/${form.resetToken}`, {
          password: form.newPassword
        });
        setGeneratedToken("");
        setInfo(data.message);
        setMode("login");
      }
    } catch (err) {
      setError(err.response?.data?.message || "Something went wrong. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="auth-shell">
      <div className="auth-card">
        <div className="auth-brand">
          <div className="brand-mark">É</div>
          <div>
            <h2>ÉLAN HR</h2>
            <span>PEOPLE MANAGEMENT SYSTEM</span>
          </div>
        </div>

        <h1>
          {mode === "login" && "Welcome back"}
          {mode === "register" && "Create your account"}
          {mode === "forgot" && "Forgot password"}
          {mode === "reset" && "Reset password"}
        </h1>
        <p className="muted">
          {mode === "login" && "Sign in with your workspace credentials."}
          {mode === "register" && "First registered user gets Admin access automatically."}
          {mode === "forgot" && "Enter your email to generate a secure password reset token."}
          {mode === "reset" && "Paste your reset token and choose a new password."}
        </p>

        {error && <div className="auth-alert error">{error}</div>}
        {info && (
          <div className="auth-alert success">
            <CheckCircle2 size={15} />
            <span>{info}</span>
          </div>
        )}
        {generatedToken && mode === "reset" && (
          <div className="auth-token-box">
            <small>Demo Reset Token (valid 15 min):</small>
            <code>{generatedToken}</code>
          </div>
        )}

        <form onSubmit={handleSubmit} className="auth-form">
          {mode === "register" && (
            <label className="auth-field">
              <span>Full Name</span>
              <div className="auth-input">
                <User size={16} />
                <input
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="Enter your full name"
                />
              </div>
            </label>
          )}

          {(mode === "login" || mode === "register" || mode === "forgot") && (
            <label className="auth-field">
              <span>Email Address</span>
              <div className="auth-input">
                <Mail size={16} />
                <input
                  required
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="name@company.com"
                />
              </div>
            </label>
          )}

          {(mode === "login" || mode === "register") && (
            <label className="auth-field">
              <span>Password</span>
              <div className="auth-input">
                <Lock size={16} />
                <input
                  required
                  type="password"
                  minLength={8}
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  placeholder="Minimum 8 characters"
                />
              </div>
            </label>
          )}

          {mode === "reset" && (
            <>
              <label className="auth-field">
                <span>Reset Token</span>
                <div className="auth-input">
                  <KeyRound size={16} />
                  <input
                    required
                    value={form.resetToken}
                    onChange={(e) => setForm({ ...form, resetToken: e.target.value })}
                    placeholder="Paste reset token"
                  />
                </div>
              </label>

              <label className="auth-field">
                <span>New Password</span>
                <div className="auth-input">
                  <Lock size={16} />
                  <input
                    required
                    type="password"
                    minLength={8}
                    value={form.newPassword}
                    onChange={(e) => setForm({ ...form, newPassword: e.target.value })}
                    placeholder="Minimum 8 characters"
                  />
                </div>
              </label>
            </>
          )}

          <button type="submit" className="add-button auth-submit" disabled={submitting}>
            <span>
              {submitting
                ? "Please wait..."
                : mode === "login"
                ? "Sign In"
                : mode === "register"
                ? "Create Account"
                : mode === "forgot"
                ? "Generate Reset Token"
                : "Reset Password"}
            </span>
            <ArrowRight size={16} />
          </button>
        </form>

        <div className="auth-links">
          {mode === "login" && (
            <>
              <button type="button" onClick={() => switchMode("forgot")}>
                Forgot password?
              </button>
              <button type="button" onClick={() => switchMode("register")}>
                Create account
              </button>
            </>
          )}
          {mode !== "login" && (
            <button type="button" onClick={() => switchMode("login")}>
              Back to Sign In
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
