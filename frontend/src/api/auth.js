import { apiFetch } from "./client";

// POST /auth/register — returns UserRespond (the created user, no token)
export function registerUser({ email, username, fullName, password }) {
  return apiFetch("/auth/register", {
    method: "POST",
    auth: false,
    body: { email, username, full_name: fullName, password },
  });
}

// POST /auth/login — returns { access_token, token_type }
// Accepts either an email or a username in the same field, per the API's UserLogin schema.
export function loginUser({ emailOrUsername, password }) {
  return apiFetch("/auth/login", {
    method: "POST",
    auth: false,
    body: { email_or_username: emailOrUsername, password },
  });
}

// POST /auth/google/callback — exchanges the authorization code Google sent back for a
// real NexDB token. redirectUri MUST exactly match the one used to build the original
// Google auth URL (and be registered in the Google Cloud Console).
export function googleLogin({ code, redirectUri }) {
  return apiFetch("/auth/google/callback", {
    method: "POST",
    auth: false,
    body: { code, redirect_uri: redirectUri },
  });
}

// GET /auth/me — returns the authenticated user's full profile (UserRespond)
export function getMe() {
  return apiFetch("/auth/me");
}