import { apiFetch, API_BASE_URL, getToken, ApiError } from "./client";

// PATCH /users/me — only full_name and bio are editable server-side.
// There is no endpoint to change email or username, so those stay read-only in the UI.
export function updateProfile({ fullName, bio }) {
  const body = {};
  if (fullName !== undefined) body.full_name = fullName;
  if (bio !== undefined) body.bio = bio;
  return apiFetch("/users/me", { method: "PATCH", body });
}

// POST /users/me/avatar — multipart upload, so this bypasses apiFetch's JSON-only
// body handling and builds the request by hand.
export async function uploadAvatar(file) {
  const form = new FormData();
  form.append("file", file);

  const token = getToken();
  const res = await fetch(new URL("/users/me/avatar", API_BASE_URL), {
    method: "POST",
    headers: token ? { Authorization: `Bearer ${token}` } : undefined,
    body: form,
  });

  const text = await res.text();
  let data = null;
  if (text) {
    try { data = JSON.parse(text); } catch { data = text; }
  }

  if (!res.ok) {
    const message =
      res.status === 422 && data?.detail
        ? data.detail.map((d) => `${d.loc?.[d.loc.length - 1]}: ${d.msg}`).join("; ")
        : data?.detail && typeof data.detail === "string"
        ? data.detail
        : `Upload failed (${res.status})`;
    throw new ApiError(message, res.status, data?.detail);
  }

  return data; // { avatar_url }
}