// src/lib/forms.js
// Shared form rules (same as the old Laravel validation) — safe to import in client and server code.

/** Laravel: regex:/^(?:(?:\+?61|0)[2-478](?:[ -]?\d){8}|(?:1300|1800)[ -]?\d{3}[ -]?\d{3})$/ */
export const AU_PHONE = /^(?:(?:\+?61|0)[2-478](?:[ -]?\d){8}|(?:1300|1800)[ -]?\d{3}[ -]?\d{3})$/;
export const AU_PHONE_MESSAGE = "Please enter a valid Australian phone number.";

/** The old page's softer browser check (also allows brackets). */
export function looksLikeAuPhone(value) {
  const v = String(value || "").replace(/[\s\-()]/g, "");
  return /^(?:\+?61[2-478]\d{8}|0[2-478]\d{8}|(?:1300|1800)\d{6})$/.test(v);
}

export const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
