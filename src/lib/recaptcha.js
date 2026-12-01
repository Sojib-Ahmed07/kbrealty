// src/lib/recaptcha.js
// Google reCAPTCHA v2 check on the server (old controllers: Http::asForm()->post(siteverify)).
import "server-only";

/** @returns {Promise<{ ok: true } | { ok: false, error: string }>} */
export async function verifyRecaptcha(token, ip) {
  const secret = process.env.RECAPTCHA_SECRET_KEY;
  if (!secret) return { ok: false, error: "Captcha is not configured. Please contact support." };
  if (!token) return { ok: false, error: "Please verify that you are not a robot." };
  try {
    const body = new URLSearchParams({ secret, response: String(token) });
    if (ip) body.set("remoteip", ip);
    const res = await fetch("https://www.google.com/recaptcha/api/siteverify", {
      method: "POST",
      body,
      signal: AbortSignal.timeout(10_000),
      cache: "no-store",
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok && data.success) return { ok: true };
  } catch (err) {
    console.error("[recaptcha]", err);
  }
  return { ok: false, error: "Captcha verification failed. Please try again." };
}

/** Visitor IP and browser, for the enquiry record. */
export function requestInfo(h) {
  const ip = (h.get("x-forwarded-for") || h.get("x-real-ip") || "").split(",")[0].trim().slice(0, 45) || null;
  return { ip, userAgent: h.get("user-agent") || null };
}
