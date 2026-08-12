import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { ArrowRight, AlertCircle, Eye, EyeOff } from "lucide-react";
import Logo from "../components/Logo";
import { useLang } from "../i18n/LanguageContext";
import { useAuth } from "../context/AuthContext";
import { ApiError } from "../api/client";

export default function Signup() {
  const { t } = useLang();
  const navigate = useNavigate();
  const { signup } = useAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [fullName, setFullName] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (password !== confirm) {
      setError("Passwords don't match.");
      return;
    }
    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }

    setLoading(true);
    try {
      await signup({ email, username, fullName, password });
      // Account created — now send them to Login to actually sign in with it, per the
      // requested flow: create account first, then log in.
      navigate("/login", { state: { justSignedUp: true } });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Something went wrong creating your account.");
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-base-bg nexdb-grid-bg text-ink-hi px-6 relative overflow-hidden">
      <div className="absolute -top-24 -left-16 w-96 h-96 rounded-full bg-signal/15 blur-3xl animate-blob" />
      <div className="absolute bottom-0 right-0 w-80 h-80 rounded-full bg-structure/15 blur-3xl animate-blob-slow" />

      <div className="w-full max-w-[400px] bg-base-surface border border-base-border rounded-xl2 p-8 relative z-10 animate-modal-pop">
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
          <div className="mt-4 flex items-start gap-2 text-sm text-danger bg-danger/10 border border-danger/30 rounded-lg px-3 py-2 animate-shake">
            <AlertCircle size={16} className="shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4 mt-7">
          <div className="animate-fade-in-up" style={{ animationDelay: "220ms" }}>
            <label className="text-xs text-ink-dim uppercase tracking-wide">{t.signup.name}</label>
            <input
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="mt-1.5 w-full bg-base-surface2 border border-base-border rounded-lg px-3 py-2.5 text-sm outline-none focus:border-signal focus:shadow-glow-signal focus:scale-[1.01] transition-all duration-200"
              placeholder="Ada Lovelace"
            />
          </div>
          <div className="animate-fade-in-up" style={{ animationDelay: "250ms" }}>
            <label className="text-xs text-ink-dim uppercase tracking-wide">Username</label>
            <input
              required
              value={username}
              onChange={(e) => setUsername(e.target.value.replace(/\s/g, ""))}
              pattern="^[-a-zA-Z0-9_]+$"
              minLength={3}
              maxLength={50}
              className="mt-1.5 w-full bg-base-surface2 border border-base-border rounded-lg px-3 py-2.5 text-sm outline-none focus:border-signal focus:shadow-glow-signal focus:scale-[1.01] transition-all duration-200"
              placeholder="chestly_ace"
            />
          </div>
          <div className="animate-fade-in-up" style={{ animationDelay: "280ms" }}>
            <label className="text-xs text-ink-dim uppercase tracking-wide">{t.login.email}</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1.5 w-full bg-base-surface2 border border-base-border rounded-lg px-3 py-2.5 text-sm outline-none focus:border-signal focus:shadow-glow-signal focus:scale-[1.01] transition-all duration-200"
              placeholder="Ace@company.com"
            />
          </div>
          <div className="animate-fade-in-up" style={{ animationDelay: "320ms" }}>
            <label className="text-xs text-ink-dim uppercase tracking-wide">{t.login.password}</label>
            <div className="relative mt-1.5">
              <input
                type={showPw ? "text" : "password"}
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-base-surface2 border border-base-border rounded-lg px-3 py-2.5 pr-10 text-sm outline-none focus:border-signal focus:shadow-glow-signal focus:scale-[1.01] transition-all duration-200"
                placeholder="At least 8 characters"
              />
              <button
                type="button"
                onClick={() => setShowPw((s) => !s)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-dim hover:text-ink-hi transition-colors"
                tabIndex={-1}
              >
                <span className="inline-block transition-transform duration-200" style={{ transform: showPw ? "scale(1.1)" : "scale(1)" }}>
                  {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
                </span>
              </button>
            </div>
          </div>
          <div className="animate-fade-in-up" style={{ animationDelay: "360ms" }}>
            <label className="text-xs text-ink-dim uppercase tracking-wide">{t.signup.confirm}</label>
            <div className="relative mt-1.5">
              <input
                type={showConfirm ? "text" : "password"}
                required
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                className="w-full bg-base-surface2 border border-base-border rounded-lg px-3 py-2.5 pr-10 text-sm outline-none focus:border-signal focus:shadow-glow-signal focus:scale-[1.01] transition-all duration-200"
                placeholder="••••••••"
              />
              <button
                type="button"
                onClick={() => setShowConfirm((s) => !s)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-dim hover:text-ink-hi transition-colors"
                tabIndex={-1}
              >
                <span className="inline-block transition-transform duration-200" style={{ transform: showConfirm ? "scale(1.1)" : "scale(1)" }}>
                  {showConfirm ? <EyeOff size={16} /> : <Eye size={16} />}
                </span>
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="relative overflow-hidden w-full flex items-center justify-center gap-2 rounded-lg bg-nexdb-gradient text-[#050709] font-medium py-2.5 mt-2 shadow-glow-signal hover:brightness-110 hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.98] transition-all animate-fade-in-up animate-shimmer disabled:opacity-90"
            style={{ animationDelay: "400ms" }}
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

        <p className="text-center text-sm text-ink-dim mt-6 animate-fade-in-up" style={{ animationDelay: "440ms" }}>
          {t.signup.haveAccount}{" "}
          <Link to="/login" className="text-signal-bright hover:underline">{t.signup.signIn}</Link>
        </p>
      </div>
    </div>
  );
}