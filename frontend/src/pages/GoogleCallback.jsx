import { useEffect, useState } from "react";
import { googleLogin } from "../api/auth";
import { setToken, ApiError } from "../api/client";
import { GOOGLE_REDIRECT_URI } from "../config/google";
import Logo from "../components/Logo";

// Rendered directly by App.jsx BEFORE the HashRouter even mounts, because Google's OAuth
// redirect must land on a real path (/auth/google/callback) — HashRouter only understands
// paths after a "#", which Google's redirect_uri validation doesn't support (it rejects
// URIs containing a fragment). Once the token exchange succeeds, we do a full navigation
// into the HashRouter app via window.location, so AuthContext picks up the freshly-stored
// token on a clean mount.
export default function GoogleCallback() {
  const [error, setError] = useState("");

  useEffect(() => {
    const run = async () => {
      const params = new URLSearchParams(window.location.search);
      const oauthError = params.get("error");
      const code = params.get("code");

      if (oauthError) {
        setError("Google sign-in was cancelled or denied.");
        return;
      }
      if (!code) {
        setError("Missing authorization code from Google.");
        return;
      }

      try {
        const { access_token } = await googleLogin({ code, redirectUri: GOOGLE_REDIRECT_URI });
        setToken(access_token);
        window.location.href = "/#/dashboard";
      } catch (err) {
        setError(err instanceof ApiError ? err.message : "Google sign-in failed. Please try again.");
      }
    };
    run();
  }, []);

  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-base-bg text-ink-hi px-6">
      <div className="flex flex-col items-center gap-4 text-center">
        <Logo size={32} />
        {error ? (
          <>
            <p className="text-danger text-sm max-w-xs">{error}</p>
            <a href="/#/login" className="text-signal-bright text-sm hover:underline">Back to login</a>
          </>
        ) : (
          <>
            <span className="w-6 h-6 rounded-full border-2 border-signal/30 border-t-signal animate-spin" />
            <p className="text-ink-dim text-sm">Signing you in with Google…</p>
          </>
        )}
      </div>
    </div>
  );
}