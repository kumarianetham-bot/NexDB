import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { ArrowRight, Eye, EyeOff } from "lucide-react";
import Logo from "../components/Logo";
import { useLang } from "../i18n/LanguageContext";
import { authApi } from "../lib/api/auth";

export default function Signup() {
  const { t } = useLang();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const validate = () => {
    const usernameRegex = /^[a-zA-Z0-9_-]+$/;

    if (username.length < 3 || username.length > 50) {
      setError("Username must be between 3 and 50 characters.");
      return false;
    }
    if (!usernameRegex.test(username)) {
      setError("Username can only contain letters, numbers, underscores, and hyphens.");
      return false;
    }
    if (password.length < 8) {
      setError("Password must be at least 8 characters long.");
      return false;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return false;
    }
    return true;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!validate()) return;

    setLoading(true);

    try {
      // Maps to auth_schemas.UserCreate
      await authApi.register({
        full_name: fullName.trim(),
        username: username.trim(),
        email: email.trim(),
        password: password,
      });

      // Redirect to login upon successful registration
      navigate("/login", { state: { justSignedUp: true } });
    } catch (err) {
      setError(err.message || "Registration failed. Please check your inputs.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-base-bg nexdb-grid-bg text-ink-hi px-6 py-12 relative overflow-hidden">
      {/* Ambient gradient backgrounds */}
      <div className="absolute -top-24 -left-16 w-96 h-96 rounded-full bg-signal/15 blur-3xl animate-blob" />
      <div className="absolute bottom-0 right-0 w-80 h-80 rounded-full bg-structure/15 blur-3xl animate-blob-slow" />

      <div className="w-full max-w-[420px] bg-base-surface border border-base-border rounded-xl2 p-8 relative z-10 animate-modal-pop shadow-2xl">
        <div className="flex justify-center mb-6 animate-fade-in-up" style={{ animationDelay: "80ms" }}>
          <Logo size={28} />
        </div>
        <h1 className="font-display text-2xl font-semibold text-center animate-fade-in-up" style={{ animationDelay: "140ms" }}>
          {t.signup.title}
        </h1>
        <p className="text-ink-dim text-sm text-center mt-2 animate-fade-in-up" style={{ animationDelay: "190ms" }}>
          {t.signup.subtitle}
        </p>

        {error && (
          <div className="mt-4 text-sm text-amber bg-amber/10 border border-amber/30 rounded-lg px-3 py-2 animate-shake">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4 mt-6">
          {/* Full Name */}
          <div className="animate-fade-in-up" style={{ animationDelay: "220ms" }}>
            <label className="text-xs text-ink-dim uppercase tracking-wide">Full Name</label>
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="mt-1.5 w-full bg-base-surface2 border border-base-border rounded-lg px-3 py-2.5 text-sm outline-none focus:border-signal focus:shadow-glow-signal focus:scale-[1.01] transition-all duration-200"
              placeholder="Ada Lovelace"
            />
          </div>

          {/* Username */}
          <div className="animate-fade-in-up" style={{ animationDelay: "260ms" }}>
            <label className="text-xs text-ink-dim uppercase tracking-wide">Username</label>
            <input
              type="text"
              required
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="mt-1.5 w-full bg-base-surface2 border border-base-border rounded-lg px-3 py-2.5 text-sm outline-none focus:border-signal focus:shadow-glow-signal focus:scale-[1.01] transition-all duration-200 font-mono text-xs"
              placeholder="ada_lovelace"
            />
          </div>

          {/* Email */}
          <div className="animate-fade-in-up" style={{ animationDelay: "300ms" }}>
            <label className="text-xs text-ink-dim uppercase tracking-wide">{t.login.email}</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1.5 w-full bg-base-surface2 border border-base-border rounded-lg px-3 py-2.5 text-sm outline-none focus:border-signal focus:shadow-glow-signal focus:scale-[1.01] transition-all duration-200"
              placeholder="you@company.com"
            />
          </div>

          {/* Password */}
          <div className="animate-fade-in-up" style={{ animationDelay: "340ms" }}>
            <label className="text-xs text-ink-dim uppercase tracking-wide">{t.login.password}</label>
            <div className="relative mt-1.5">
              <input
                type={showPw ? "text" : "password"}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-base-surface2 border border-base-border rounded-lg px-3 py-2.5 text-sm outline-none focus:border-signal focus:shadow-glow-signal focus:scale-[1.01] transition-all duration-200 pr-10"
                placeholder="Minimum 8 characters"
              />
              <button
                type="button"
                onClick={() => setShowPw((s) => !s)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-dim hover:text-ink-hi transition-colors"
              >
                {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          {/* Confirm Password */}
          <div className="animate-fade-in-up" style={{ animationDelay: "380ms" }}>
            <label className="text-xs text-ink-dim uppercase tracking-wide">{t.signup.confirm}</label>
            <input
              type={showPw ? "text" : "password"}
              required
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="mt-1.5 w-full bg-base-surface2 border border-base-border rounded-lg px-3 py-2.5 text-sm outline-none focus:border-signal focus:shadow-glow-signal focus:scale-[1.01] transition-all duration-200"
              placeholder="Re-enter password"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="relative overflow-hidden w-full flex items-center justify-center gap-2 rounded-lg bg-nexdb-gradient text-[#050709] font-medium py-2.5 mt-4 shadow-glow-signal hover:brightness-110 hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.98] transition-all animate-fade-in-up animate-shimmer disabled:opacity-90"
            style={{ animationDelay: "420ms" }}
          >
            {loading ? (
              <span className="w-4 h-4 rounded-full border-2 border-[#050709]/30 border-t-[#050709] animate-spin" />
            ) : (
              <>
                {t.signup.create} <ArrowRight size={16} />
              </>
            )}
          </button>
        </form>

        <p className="text-center text-sm text-ink-dim mt-6 animate-fade-in-up" style={{ animationDelay: "460ms" }}>
          {t.signup.haveAccount}{" "}
          <Link to="/login" className="text-signal-bright hover:underline">{t.signup.signIn}</Link>
        </p>
      </div>
    </div>
  );
}