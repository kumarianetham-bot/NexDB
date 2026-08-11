import { apiFetch } from "./client";

// Powers the Workspace AI Review panel — replaces the old static mock review items.
// Returns { health_score, issues: [{severity, category, message, line_hint}], strengths: [] }
export function reviewSql(sql, debId) {
  return apiFetch("/ai/review", { method: "POST", body: { sql, deb_id: debId ?? null } });
}

// Powers the AI terminal chat — replaces the old fake setTimeout reply.
// history entries: { role: "user" | "assistant", content }
export function chatWithAi(message, history = [], debId) {
  return apiFetch("/ai/chat", { method: "POST", body: { message, history, deb_id: debId ?? null } });
}

export function explainSql(sql) {
  return apiFetch("/ai/explain", { method: "POST", body: { sql } });
}

export function generateSql(prompt, schemaContext) {
  return apiFetch("/ai/generate", { method: "POST", body: { prompt, schema_context: schemaContext ?? null } });
}

export function fixSql(sql, errorMessage) {
  return apiFetch("/ai/fix", { method: "POST", body: { sql, error_message: errorMessage ?? null } });
}

export function suggestIndexes(sql, schemaContext) {
  return apiFetch("/ai/suggest-index", { method: "POST", body: { sql, schema_context: schemaContext ?? null } });
}

export function normalizeSchema(schemaContext) {
  return apiFetch("/ai/normalize", { method: "POST", body: { schema_context: schemaContext } });
}

export function detectVulnerabilities(sql) {
  return apiFetch("/ai/detect-vulnerability", { method: "POST", body: { sql } });
}