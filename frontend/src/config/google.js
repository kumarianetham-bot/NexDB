// Public by design — the Client ID is meant to be embedded in frontend code and redirect
// URLs. The Client Secret is NOT here and must never be — it stays server-side only, in
// the backend's .env, used only when it exchanges the code for tokens.
export const GOOGLE_CLIENT_ID = "12575524136-37tim3dfeo4v4ihbekdssmogpq72j49n.apps.googleusercontent.com";

// Computed from wherever the app is actually running, so this works for both
// http://localhost:5173 in dev and your deployed frontend URL later — as long as BOTH
// are added as "Authorized redirect URIs" in the Google Cloud Console.
export const GOOGLE_REDIRECT_URI = `${window.location.origin}/auth/google/callback`;

export function buildGoogleAuthUrl() {
  const params = new URLSearchParams({
    client_id: GOOGLE_CLIENT_ID,
    redirect_uri: GOOGLE_REDIRECT_URI,
    response_type: "code",
    scope: "openid email profile",
    access_type: "offline",
    prompt: "consent",
  });
  return `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;
}