import { useState } from "react";
import { useNavigate, useLocation, Link } from "react-router-dom";
import { Eye, EyeOff, ArrowRight, Activity, ShieldCheck, CheckCircle2 } from "lucide-react";
import Logo from "../components/Logo";
import { useLang } from "../i18n/LanguageContext";
import { useAuth } from "../context/AuthContext";

export default function Login() {
  const { t, lang, toggleLang } = useLang();
  const navigate = useNavigate();
  const location = useLocation();
  const { login } = useAuth();

  const [emailOrUsername, setEmailOrUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      // Matches auth_schemas.UserLogin payload schema
      await login({
        email_or_username: emailOrUsername.trim(),
        password: password,
      });

      const dest = location.state?.from || "/dashboard";
      navigate(dest, { replace: true });
    } catch (err) {
      setError(err.message || "Login failed. Please check your credentials.");
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = () => {
    const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;
    const redirectUri = `${window.location.origin}/auth/google/callback`;

    if (!clientId) {
      setError("Google OAuth client ID is not configured.");
      return;
    }

    const targetUrl = `https://accounts.google.com/o/oauth2/v2/auth?client_id=${clientId}&redirect_uri=${encodeURIComponent(
      redirectUri
    )}&response_type=code&scope=openid%20email%20profile&access_type=offline&prompt=consent`;

    window.location.href = targetUrl;
  };

  return (
    <div className="min-h-screen w-full flex bg-base-bg text-ink-hi overflow-hidden">
      {/* Left Column: Sign In Form */}
      <div className="w-full lg:w-[440px] shrink-0 flex flex-col px-10 py-8 relative z-10">
        <div className="flex items-center justify-between animate-fade-in-up" style={{ animationDelay: "0ms" }}>
          <Logo size={26} />
          <button
            type="button"
            onClick={toggleLang}
            className="text-xs font-mono text-ink-dim border border-base-border rounded-md px-2 py-1 hover:text-ink-hi hover:border-signal/50 hover:scale-105 active:scale-95 transition"
          >
            {lang === "en" ? "FR" : "EN"}
          </button>
        </div>

        <div className="flex-1 flex flex-col justify-center max-w-[340px] mx-auto w-full">
          <h1 className="font-display text-3xl font-semibold animate-fade-in-up" style={{ animationDelay: "60ms" }}>
            {t.login.welcome}
          </h1>
          <p className="text-ink-dim text-sm mt-2 animate-fade-in-up" style={{ animationDelay: "120ms" }}>
            {t.login.subtitle}
          </p>

          {location.state?.justSignedUp && (
            <div className="mt-4 flex items-center gap-2 text-sm text-structure bg-structure/10 border border-structure/30 rounded-lg px-3 py-2 animate-fade-in-up">
              <CheckCircle2 size={16} className="shrink-0" />
              Account created — sign in below to continue.
            </div>
          )}

          {error && (
            <div className="mt-4 text-sm text-amber bg-amber/10 border border-amber/30 rounded-lg px-3 py-2 animate-shake">
              {error}
            </div>
          )}

          <button
            type="button"
            onClick={handleGoogleLogin}
            className="mt-7 w-full flex items-center justify-center gap-2 border border-base-border rounded-lg py-2.5 text-sm font-medium hover:border-signal/50 hover:bg-base-surface2 hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.98] transition-all animate-fade-in-up"
            style={{ animationDelay: "180ms" }}
          >
            <svg width="16" height="16" viewBox="0 0 24 24">
              <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82Z" />
              <path fill="#34A853" d="M12 24c3.24 0 5.95-1.07 7.93-2.91l-3.86-3c-1.08.72-2.45 1.15-4.07 1.15-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24Z" />
              <path fill="#FBBC05" d="M5.27 14.28A7.2 7.2 0 0 1 4.9 12c0-.79.14-1.56.37-2.28V6.63H1.29A11.98 11.98 0 0 0 0 12c0 1.94.46 3.77 1.29 5.37l3.98-3.09Z" />
              <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.44-3.44C17.94 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.63l3.98 3.09C6.22 6.86 8.87 4.75 12 4.75Z" />
            </svg>
            {t.login.google}
          </button>

          <div className="flex items-center gap-3 my-6 animate-fade-in-up" style={{ animationDelay: "220ms" }}>
            <div className="h-px bg-base-border flex-1" />
            <span className="text-[10px] uppercase tracking-widest text-ink-dim">{t.login.or}</span>
            <div className="h-px bg-base-border flex-1" />
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="animate-fade-in-up" style={{ animationDelay: "260ms" }}>
              <label className="text-xs text-ink-dim uppercase tracking-wide">{t.login.email}</label>
              <input
                type="text"
                required
                value={emailOrUsername}
                onChange={(e) => setEmailOrUsername(e.target.value)}
                placeholder="email or username"
                className="mt-1.5 w-full bg-base-surface2 border border-base-border rounded-lg px-3 py-2.5 text-sm outline-none focus:border-signal focus:shadow-glow-signal focus:scale-[1.01] transition-all duration-200 placeholder:text-ink-dim/60"
              />
            </div>

            <div className="animate-fade-in-up" style={{ animationDelay: "310ms" }}>
              <div className="flex items-center justify-between">
                <label className="text-xs text-ink-dim uppercase tracking-wide">{t.login.password}</label>
                <a href="#" className="text-xs text-signal-bright hover:underline">{t.login.forgot}</a>
              </div>
              <div className="relative mt-1.5">
                <input
                  type={showPw ? "text" : "password"}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full bg-base-surface2 border border-base-border rounded-lg px-3 py-2.5 text-sm outline-none focus:border-signal focus:shadow-glow-signal focus:scale-[1.01] transition-all duration-200"
                />
                <button
                  type="button"
                  onClick={() => setShowPw((s) => !s)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-dim hover:text-ink-hi transition-colors"
                >
                  <span className="inline-block transition-transform duration-200" style={{ transform: showPw ? "scale(1.1)" : "scale(1)" }}>
                    {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
                  </span>
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="relative overflow-hidden w-full flex items-center justify-center gap-2 rounded-lg bg-nexdb-gradient text-[#050709] font-medium py-2.5 mt-2 shadow-glow-signal hover:brightness-110 hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.98] transition-all animate-fade-in-up animate-shimmer disabled:opacity-90"
              style={{ animationDelay: "360ms" }}
            >
              {loading ? (
                <span className="w-4 h-4 rounded-full border-2 border-[#050709]/30 border-t-[#050709] animate-spin" />
              ) : (
                <>
                  {t.login.signIn} <ArrowRight size={16} />
                </>
              )}
            </button>
          </form>

          <p className="text-center text-sm text-ink-dim mt-6 animate-fade-in-up" style={{ animationDelay: "410ms" }}>
            {t.login.noAccount}{" "}
            <Link to="/signup" className="text-signal-bright hover:underline">
              {t.login.createOne}
            </Link>
          </p>
        </div>

        <p className="text-center text-[11px] text-ink-dim/60 font-mono animate-fade-in-up" style={{ animationDelay: "460ms" }}>
          © 2026 NexDB Systems · v2.4.0-stable
        </p>
      </div>

      {/* Right Column: Hero Visuals */}
      <div className="hidden lg:flex flex-1 relative nexdb-grid-bg border-l border-base-border overflow-hidden">
        <div className="absolute -top-24 -right-16 w-96 h-96 rounded-full bg-signal/20 blur-3xl animate-blob" />
        <div className="absolute bottom-0 left-0 w-80 h-80 rounded-full bg-structure/20 blur-3xl animate-blob-slow" />
        <div className="absolute inset-0 bg-gradient-to-br from-signal/10 via-transparent to-structure/10" />

        <div className="relative z-10 flex flex-col justify-center px-16 max-w-xl">
          <span
            className="inline-flex w-fit items-center gap-1.5 text-xs font-mono text-structure border border-structure/30 bg-structure/10 rounded-full px-3 py-1 mb-6 animate-fade-in-up"
            style={{ animationDelay: "120ms" }}
          >
            <Activity size={12} className="animate-pulse" /> {t.login.heroTag}
          </span>
          <h2 className="font-display text-4xl font-semibold leading-tight animate-fade-in-up" style={{ animationDelay: "220ms" }}>
            {t.login.heroTitle1} <br />
            <span className="bg-clip-text text-transparent bg-nexdb-metal">{t.login.heroTitle2}</span>
          </h2>

          <div className="mt-10 space-y-4">
            <div
              className="bg-base-surface/70 backdrop-blur border border-base-border rounded-xl2 p-5 hover:border-signal/40 hover:-translate-y-1 transition-all duration-300 animate-fade-in-up"
              style={{ animationDelay: "340ms" }}
            >
              <div className="flex items-center gap-2 text-signal-bright mb-1.5">
                <ShieldCheck size={16} />
                <span className="font-medium text-sm">{t.login.feat1Title}</span>
              </div>
              <p className="text-sm text-ink-dim leading-relaxed">{t.login.feat1Body}</p>
            </div>
            <div
              className="bg-base-surface/70 backdrop-blur border border-base-border rounded-xl2 p-5 hover:border-structure/40 hover:-translate-y-1 transition-all duration-300 animate-fade-in-up"
              style={{ animationDelay: "420ms" }}
            >
              <div className="flex items-center gap-2 text-structure mb-1.5">
                <Activity size={16} />
                <span className="font-medium text-sm">{t.login.feat2Title}</span>
              </div>
              <p className="text-sm text-ink-dim leading-relaxed">{t.login.feat2Body}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}