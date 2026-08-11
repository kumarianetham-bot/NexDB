import { apiFetch } from "./client";

// Powers Team Space / per-Deb chat and inline comments.
// Note: these are scoped per-Deb (deb_id), not a single global "cluster chat" — the
// current TeamSpace UI treats chat as one global room, so wiring this in properly means
// picking which Deb's conversation is being shown (see integration notes).
export function getDebMessages(debId) {
  return apiFetch(`/collaboration/debs/${debId}/messages`);
}

export function postDebMessage(debId, userId, content) {
  return apiFetch(`/collaboration/debs/${debId}/messages`, {
    method: "POST",
    body: { user_id: userId, content },
  });
}

export function getDebComments(debId) {
  return apiFetch(`/collaboration/debs/${debId}/comments`);
}

export function postDebComment(debId, userId, content, targetLine) {
  return apiFetch(`/collaboration/debs/${debId}/comments`, {
    method: "POST",
    body: { user_id: userId, content, target_line: targetLine ?? null },
  });
}