import { apiFetch } from "./client";

// The API requires `sql_ddl_url` on creation even though there's no real cloud-storage
// upload wired up on the frontend yet. We pass a stable placeholder so the required field
// is satisfied; swap this for a real upload (e.g. to Cloudinary, which the backend already
// depends on) once that flow exists.
const PLACEHOLDER_DDL_URL = "local://unsynced";

// POST /debs — visibility must be one of: "public" | "private" | "shared"
export function createDeb({ title, description = "", visibility = "private" }) {
  return apiFetch("/debs", {
    method: "POST",
    body: {
      title,
      description,
      visibility,
      sql_ddl_url: PLACEHOLDER_DDL_URL,
      json_schema: JSON.stringify({}),
    },
  });
}

export function getMyDebs() {
  return apiFetch("/debs/my-debs");
}

export function getPublicDebs({ limit = 20, offset = 0 } = {}) {
  return apiFetch("/debs/explorer", { query: { limit, offset } });
}

export function getDeb(id) {
  return apiFetch(`/debs/${id}`);
}

export function updateDebMetadata(id, { title, description, visibility } = {}) {
  const body = {};
  if (title !== undefined) body.title = title;
  if (description !== undefined) body.description = description;
  if (visibility !== undefined) body.visibility = visibility;
  return apiFetch(`/debs/${id}/metadata`, { method: "PATCH", body });
}

// Archives the Deb (recoverable) — use for a normal "delete" action in the UI.
export function archiveDeb(id) {
  return apiFetch(`/debs/${id}/soft`, { method: "DELETE" });
}

// Irreversible — only use behind an explicit confirmation, e.g. Settings > Danger Zone.
export function destroyDeb(id) {
  return apiFetch(`/debs/${id}/hard`, { method: "DELETE" });
}

// Push the latest SQL text typed in the Monaco editor.
export function syncMonaco(id, sqlDdl) {
  return apiFetch(`/debs/${id}/sync/monaco`, {
    method: "POST",
    body: { sql_ddl: sqlDdl, sql_ddl_url: PLACEHOLDER_DDL_URL },
  });
}

// Push the latest canvas/ERD layout — note json_schema is a real OBJECT here, unlike
// DebCreate where it's a stringified JSON blob. That inconsistency is in the API itself.
export function syncCanvas(id, jsonSchemaObject) {
  return apiFetch(`/debs/${id}/sync/canvas`, {
    method: "POST",
    body: { json_schema: jsonSchemaObject, sql_ddl_url: PLACEHOLDER_DDL_URL },
  });
}

// Runs SQL in the Deb's sandboxed schema — powers the "Run Query" button.
export function executeSql(id, sql) {
  return apiFetch(`/debs/${id}/execute`, { method: "POST", body: { sql } });
}

// POST /debs/{id}/collaborators — identifier can be an email or username per the schema
export function inviteCollaborator(id, { identifier, role = "viewer" }) {
  return apiFetch(`/debs/${id}/collaborators`, {
    method: "POST",
    body: { identifier, role },
  });
}

export function listCollaborators(id) {
  return apiFetch(`/debs/${id}/collaborators`);
}

export function removeCollaborator(id, userId) {
  return apiFetch(`/debs/${id}/collaborators/${userId}`, { method: "DELETE" });
}

export function forkDeb(id) {
  return apiFetch(`/debs/${id}/fork`, { method: "POST" });
}