// src/lib/dates.js
// Dates in the database are Melbourne wall-clock strings ("2026-03-03 10:30:00"), never real instants.
// These helpers format them without new Date() time-zone shifts (the server runs in UTC).

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

/** Today's date in Melbourne, "YYYY-MM-DD". */
export function melbourneToday(now = new Date()) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Australia/Melbourne", year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}

/** "2026-03-03 10:30:00" → { y, m, d, h, min } (numbers). Accepts "T" too. */
export function parts(s) {
  const m = String(s ?? "").match(/^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})/);
  if (!m) return null;
  return { y: +m[1], m: +m[2], d: +m[3], h: +m[4], min: +m[5] };
}

const ordinal = (n) => n + (n % 100 >= 11 && n % 100 <= 13 ? "th" : ["th", "st", "nd", "rd"][n % 10] || "th");

/** PHP 'jS M' → "3rd Mar" */
export const dayMonth = (s) => {
  const p = parts(s);
  return p ? `${ordinal(p.d)} ${MONTHS[p.m - 1]}` : "";
};

/** PHP 'l' → "Tuesday" */
export const weekday = (s) => {
  const p = parts(s);
  return p ? DAYS[new Date(Date.UTC(p.y, p.m - 1, p.d)).getUTCDay()] : "";
};

/** PHP 'g:i A' → "10:30 AM" */
export const time12 = (s) => {
  const p = parts(s);
  if (!p) return "";
  const h = p.h % 12 || 12;
  return `${h}:${String(p.min).padStart(2, "0")} ${p.h < 12 ? "AM" : "PM"}`;
};

/** PHP 'Y-m-d' of a timestamp string */
export const dateOnly = (s) => String(s ?? "").slice(0, 10);

/** "2026-03-03" → machine-readable value for <time dateTime>, e.g. "2026-03-03T10:30" */
export const isoLocal = (s) => {
  const p = parts(s);
  return p ? `${p.y}-${String(p.m).padStart(2, "0")}-${String(p.d).padStart(2, "0")}T${String(p.h).padStart(2, "0")}:${String(p.min).padStart(2, "0")}` : undefined;
};

/** "YYYY-MM-DD HH:MM:SS" now in Melbourne (the database's wall-clock convention). */
export function melbourneNow() {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat("en-GB", {
      timeZone: "Australia/Melbourne",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hourCycle: "h23",
    })
      .formatToParts(new Date())
      .map((x) => [x.type, x.value]),
  );
  return `${p.year}-${p.month}-${p.day} ${p.hour}:${p.minute}:${p.second}`;
}
