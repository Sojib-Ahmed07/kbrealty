// src/lib/admin/validate.js
// Reads a form with a zod schema and returns either the clean data or the state <AdminForm> shows
// (first error per field, typed values kept — but never passwords).
import "server-only";

export function readForm(formData) {
  const out = {};
  for (const [k, v] of formData.entries()) {
    if (k.startsWith("$ACTION")) continue;
    out[k] = typeof v === "string" ? v : v;
  }
  return out;
}

/** @returns {{ data: any } | { state: { ok: false, errors: Record<string,string>, values: Record<string,string> } }} */
export function validate(schema, formData, extra = {}) {
  const raw = { ...readForm(formData), ...extra };
  const res = schema.safeParse(raw);
  if (res.success) return { data: res.data };
  const errors = {};
  for (const issue of res.error.issues) {
    const key = String(issue.path[0] ?? "form");
    if (!errors[key]) errors[key] = issue.message;
  }
  return { state: failure(errors, raw) };
}

export function failure(errors, raw = {}, message) {
  const values = {};
  for (const [k, v] of Object.entries(raw)) if (typeof v === "string" && !/password/i.test(k)) values[k] = v;
  return { ok: false, errors, values, message };
}

export const denied = (message) => ({ ok: false, errors: {}, message });
