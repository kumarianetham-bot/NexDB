// Central fetch wrapper for the real NexDB backend (FastAPI, deployed on Render).
// Set VITE_API_URL in a .env file if you ever need to point at a different backend
// (e.g. localhost:8000 while developing); falls back to the live Render URL otherwise.
export const API_BASE_URL = import.meta.env.VITE_API_URL || "https://nexdb.onrender.com";

const TOKEN_KEY = "nexdb_token";

export function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token) {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
}

// Decodes a JWT payload WITHOUT verifying the signature — fine for reading claims to
// display in the UI (e.g. user id/username), never fine for trusting it for security
// decisions. The backend is the only thing that actually verifies the token.
export function decodeJwt(token) {
  try {
    const payload = token.split(".")[1];
    const json = atob(payload.replace(/-/g, "+").replace(/_/g, "/"));
    return JSON.parse(decodeURIComponent(escape(json)));
  } catch {
    return null;
  }
}

class ApiError extends Error {
  constructor(message, status, detail) {
    super(message);
    this.status = status;
    this.detail = detail;
  }
}

// Render's free tier spins down after inactivity — the first request after a while can
// take 30-60s to "wake up" the service. We give requests a generous timeout so that reads
// as "slow" rather than "broken" to the person using the app.
const COLD_START_TIMEOUT_MS = 60000;

export async function apiFetch(path, { method = "GET", body, query, auth = true } = {}) {
  const url = new URL(path, API_BASE_URL);
  if (query) {
    Object.entries(query).forEach(([k, v]) => {
      if (v !== undefined && v !== null) url.searchParams.set(k, v);
    });
  }

  const headers = { "Content-Type": "application/json" };
  if (auth) {
    const token = getToken();
    if (token) headers.Authorization = `Bearer ${token}`;
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), COLD_START_TIMEOUT_MS);

  let res;
  try {
    res = await fetch(url.toString(), {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });
  } catch (err) {
    clearTimeout(timeout);
    if (err.name === "AbortError") {
      throw new ApiError("The server is taking a while to respond (it may be waking up) — try again in a moment.", 0);
    }
    throw new ApiError("Couldn't reach the NexDB API. Check your connection.", 0);
  }
  clearTimeout(timeout);

  let data = null;
  const text = await res.text();
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = text;
    }
  }

  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    if (res.status === 422 && data?.detail) {
      message = data.detail.map((d) => `${d.loc?.[d.loc.length - 1]}: ${d.msg}`).join("; ");
    } else if (res.status === 429) {
      message = "Too many requests — please slow down and try again shortly.";
    } else if (data?.detail && typeof data.detail === "string") {
      message = data.detail;
    }
    throw new ApiError(message, res.status, data?.detail);
  }

  return data;
}

export { ApiError };