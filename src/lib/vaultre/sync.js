// src/lib/vaultre/sync.js
// VaultRE → website sync (port of the old app/Services/VaultRe/*). Every 30 minutes (see src/app/api/cron/vaultre):
//   • reads all listings of the 8 old endpoints (residential sale / lease, commercial, rural, business, land, holiday)
//   • creates new properties, updates changed ones (VaultRE "modified" date), skips unchanged ones
//   • photos: linked from VaultRE's image service (the old site downloaded copies; the website shows the VaultRE
//     address anyway, and Vercel / Cloudflare have no disk). Removed photos are removed.
//   • agents (by email), auction date, video links, new available listings become "featured" — like the old sync
//   • writes a row in vault_re_sync_logs (shown on Admin → API Log)
import "server-only";
import { and, eq, isNotNull, notInArray, sql } from "drizzle-orm";
import { db } from "@/db";
import * as t from "@/db/schema";

const ENDPOINTS = [
  ["residential", "sale"],
  ["residential", "lease"],
  ["commercial", "sale"],
  ["commercial", "lease"],
  ["rural", "sale"],
  ["business", "sale"],
  ["land", "sale"],
  ["holidayRental", "lease"],
];
const PAGE_SIZE = 100;

const slugify = (s) =>
  String(s)
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^\w\s-]/g, "")
    .trim()
    .replace(/[\s_]+/g, "-")
    .replace(/-+/g, "-");
const esc = (s) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;" })[c]);
const plainToHtml = (text) =>
  String(text ?? "")
    .replace(/\r\n?/g, "\n")
    .trim()
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean)
    .map((p) => `<p>${p.split("\n").map(esc).join("<br>")}</p>`)
    .join("");
/** ISO date → "YYYY-MM-DD HH:MM:SS" in UTC (like the old Carbon ->utc()) */
const utc = (iso) => (iso ? new Date(iso).toISOString().slice(0, 19).replace("T", " ") : null);
/** ISO date → Melbourne wall-clock "YYYY-MM-DD HH:MM:SS" (how the website shows times) */
function melbourne(iso) {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat("en-CA", { timeZone: "Australia/Melbourne", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23" })
      .formatToParts(new Date(iso))
      .map((x) => [x.type, x.value]),
  );
  return `${p.year}-${p.month}-${p.day} ${p.hour}:${p.minute}:${p.second}`;
}

// ---------- API client (old VaultReClient: retries 3×, 30 s timeout, follows urls.next) ----------
function client() {
  const base = (process.env.VAULT_RE_BASE_URL || "https://ap-southeast-2.api.vaultre.com.au/api/v1.3").replace(/\/+$/, "");
  const headers = { "X-Api-Key": process.env.VAULT_RE_API_KEY ?? "", Authorization: `Bearer ${process.env.VAULT_RE_TOKEN ?? ""}`, Accept: "application/json" };
  async function get(url) {
    let last;
    for (let i = 0; i < 3; i++) {
      try {
        const res = await fetch(url, { headers, signal: AbortSignal.timeout(30_000), cache: "no-store" });
        if (res.ok) return res.json();
        last = new Error(`VaultRE API error: HTTP ${res.status} on ${url}`);
        if (res.status < 500 && res.status !== 429) break;
      } catch (e) {
        last = e;
      }
      await new Promise((r) => setTimeout(r, 1000));
    }
    throw last;
  }
  return {
    async *paginate(path) {
      let next = `${base}${path}?pagesize=${PAGE_SIZE}`;
      while (next) {
        const data = await get(next);
        for (const item of data.items ?? []) yield item;
        next = data.urls?.next ?? null;
      }
    },
  };
}

// ---------- lookups that create missing rows (old firstOrCreate) ----------
function lookups() {
  const cache = new Map();
  const once = async (key, fn) => {
    if (!cache.has(key)) cache.set(key, await fn());
    return cache.get(key);
  };
  return {
    category: (raw) => {
      const internal = String(raw.class?.internalName ?? "residential").toLowerCase();
      const name = raw.class?.name ?? internal[0].toUpperCase() + internal.slice(1);
      return once(`c:${internal}`, async () => {
        const [hit] = await db.select({ id: t.categories.id }).from(t.categories).where(eq(t.categories.slug, internal)).limit(1);
        if (hit) return hit.id;
        const [row] = await db.insert(t.categories).values({ name, slug: internal, sortOrder: 99, isActive: true }).returning({ id: t.categories.id });
        return row.id;
      });
    },
    async type(raw, categoryId) {
      const name = raw.type?.name ?? "Other";
      const slug = slugify(name);
      return once(`t:${categoryId}:${slug}`, async () => {
        const [hit] = await db.select({ id: t.types.id }).from(t.types).where(and(eq(t.types.slug, slug), eq(t.types.categoryId, categoryId))).limit(1);
        if (hit) return hit.id;
        const [row] = await db.insert(t.types).values({ name, slug, categoryId, sortOrder: 99, isActive: true }).returning({ id: t.types.id });
        return row.id;
      });
    },
    suburb(raw) {
      const s = raw.address?.suburb;
      if (!s) return null;
      const name = String(s.name ?? "").trim().toUpperCase();
      const postcode = String(s.postcode ?? "").trim();
      return once(`s:${name}:${postcode}`, async () => {
        const [hit] = await db.select({ id: t.suburbs.id }).from(t.suburbs).where(and(eq(t.suburbs.name, name), eq(t.suburbs.postcode, postcode))).limit(1);
        if (hit) return hit.id;
        const [row] = await db
          .insert(t.suburbs)
          .values({
            name,
            postcode,
            city: name,
            stateCode: s.state?.abbreviation ?? "",
            stateName: s.state?.name ?? "",
            country: "Australia",
            latitude: raw.geolocation?.latitude != null ? String(raw.geolocation.latitude) : null,
            longitude: raw.geolocation?.longitude != null ? String(raw.geolocation.longitude) : null,
          })
          .returning({ id: t.suburbs.id });
        return row.id;
      });
    },
    employee: (email) =>
      once(`e:${email}`, async () => {
        const [hit] = await db
          .select({ id: t.employees.id })
          .from(t.employees)
          .where(and(eq(sql`lower(${t.employees.email})`, email), eq(t.employees.isActive, true)))
          .limit(1);
        return hit?.id ?? null;
      }),
  };
}

function status(raw, salelease) {
  const s = String(raw.status ?? "").toLowerCase();
  if (raw.available) return "available";
  if (salelease === "sale" && s === "sold") return "sold";
  if (salelease === "lease" && ["management", "currentlease"].includes(s)) return "rented";
  return "available";
}

async function map(raw, salelease, L) {
  const categoryId = await L.category(raw);
  const freq = String(raw.currentTenancy?.rentFrequency?.name ?? "").toLowerCase();
  return {
    vaultReId: Number(raw.id),
    vaultReLifeId: (salelease === "lease" ? raw.leaseLifeId : raw.saleLifeId) ?? null,
    vaultReModifiedAt: utc(raw.modified),
    isVaultRe: true,
    title: String(raw.heading ?? "").trim() || String(raw.displayAddress ?? `Property ${raw.id}`).trim(),
    description: plainToHtml(raw.description),
    categoryId,
    typeId: await L.type(raw, categoryId),
    listingType: salelease === "lease" ? "rent" : "sale",
    status: status(raw, salelease),
    price: String(Number(raw.searchPrice ?? 0)),
    currency: "AUD",
    priceLabel: raw.displayPrice ?? null,
    rentalPeriod: ["weekly", "monthly", "yearly"].includes(freq) ? freq : null,
    address: raw.displayAddress ?? "",
    suburbId: await L.suburb(raw),
    country: raw.address?.country?.name ?? "Australia",
    latitude: String(raw.geolocation?.latitude ?? 0),
    longitude: String(raw.geolocation?.longitude ?? 0),
    bedrooms: raw.bed ?? null,
    bathrooms: raw.bath ?? null,
    garages: (raw.garages ?? 0) + (raw.carports ?? 0),
    landArea: raw.landArea?.value ? String(raw.landArea.value) : null,
    landAreaUnit: raw.landArea?.units ?? "sqm",
    buildingArea: raw.floorArea?.value ? String(raw.floorArea.value) : null,
    buildingAreaUnit: raw.floorArea?.units ?? "sqm",
    isActive: true,
  };
}

async function uniqueSlug(title) {
  const base = slugify(title) || "property";
  for (let i = 0; ; i++) {
    const slug = i ? `${base}-${i}` : base;
    const [hit] = await db.select({ id: t.properties.id }).from(t.properties).where(eq(t.properties.slug, slug)).limit(1);
    if (!hit) return slug;
  }
}

/** photos: link new ones, drop removed ones; first photo = featured image. Returns how many were added. */
async function syncImages(propertyId, raw, title) {
  const photos = (raw.photos ?? []).filter((p) => p.published);
  if (!photos.length) return 0;
  const existing = new Set(
    (await db.select({ c: t.propertyImages.imageCdn }).from(t.propertyImages).where(and(eq(t.propertyImages.propertyId, propertyId), isNotNull(t.propertyImages.imageCdn)))).map((r) => r.c),
  );
  let added = 0;
  let order = 1;
  for (const [i, p] of photos.entries()) {
    const url = p.url ?? p.thumbnails?.thumb_1024;
    if (!url) continue;
    if (!existing.has(url)) {
      await db.insert(t.propertyImages).values({ propertyId, imagePath: null, imageCdn: url, altText: p.caption ?? title, type: "banner_slider", sortOrder: order });
      added++;
    }
    if (i === 0) await db.update(t.properties).set({ featuredImageCdn: url, featuredImagePath: null, imagesCount: photos.length }).where(eq(t.properties.id, propertyId));
    order++;
  }
  const current = photos.map((p) => p.url).filter(Boolean);
  await db
    .delete(t.propertyImages)
    .where(
      and(
        eq(t.propertyImages.propertyId, propertyId),
        isNotNull(t.propertyImages.imageCdn),
        sql`${t.propertyImages.imageCdn} like 'http%'`,
        sql`${t.propertyImages.type} <> 'video'`,
        current.length ? notInArray(t.propertyImages.imageCdn, current) : sql`true`,
      ),
    );
  return added;
}

async function syncEmployees(propertyId, raw, L) {
  const emails = (raw.contactStaff ?? []).map((s) => String(s.email ?? "").toLowerCase()).filter(Boolean);
  if (!emails.length) return;
  const ids = (await Promise.all(emails.map(L.employee))).filter(Boolean);
  if (!ids.length) return;
  await db.delete(t.employeeProperty).where(eq(t.employeeProperty.propertyId, propertyId));
  await db.insert(t.employeeProperty).values([...new Set(ids)].map((employeeId) => ({ propertyId, employeeId })));
}

async function syncAuction(propertyId, raw) {
  await db.delete(t.auctionTimes).where(eq(t.auctionTimes.propertyId, propertyId));
  const d = raw.auctionDetails;
  if (!d?.dateTime) return;
  await db.insert(t.auctionTimes).values({ propertyId, auctionAt: melbourne(d.dateTime), venue: d.venue ?? null, isActive: true });
}

async function syncVideos(propertyId, raw) {
  const links = (raw.externalLinks ?? []).filter((l) => String(l.type?.name ?? "").toLowerCase() === "video" && l.url);
  if (!links.length) return;
  await db.delete(t.propertyImages).where(and(eq(t.propertyImages.propertyId, propertyId), eq(t.propertyImages.type, "video")));
  await db.insert(t.propertyImages).values(links.map((l) => ({ propertyId, videoCdn: l.url, type: "video", sortOrder: 1 })));
}

/** Runs the whole sync and returns the log row. Skips when another sync started < 15 minutes ago (old withoutOverlapping). */
export async function syncVaultRe() {
  const now = utc(new Date().toISOString());
  const lockUntil = utc(new Date(Date.now() + 15 * 60_000).toISOString());
  const got = await db
    .insert(t.settings)
    .values({ key: "vaultre_sync_lock", value: lockUntil })
    .onConflictDoUpdate({ target: t.settings.key, set: { value: lockUntil }, setWhere: sql`${t.settings.value} < ${now}` })
    .returning({ id: t.settings.id });
  if (!got.length) return { status: "skipped", errorMessage: "Another sync is still running." };
  try {
    return await runSync();
  } finally {
    await db.update(t.settings).set({ value: "" }).where(eq(t.settings.key, "vaultre_sync_lock"));
  }
}

async function runSync() {
  const started = Date.now();
  let created = 0;
  let updated = 0;
  let skipped = 0;
  let images = 0;
  const errors = [];
  const log = async (fields) => {
    const [row] = await db
      .insert(t.vaultReSyncLogs)
      .values({ durationSeconds: String(((Date.now() - started) / 1000).toFixed(2)), syncedAt: utc(new Date().toISOString()), ...fields })
      .returning();
    return row;
  };
  try {
    if (!process.env.VAULT_RE_API_KEY || !process.env.VAULT_RE_TOKEN) throw new Error("VaultRE keys are missing (VAULT_RE_API_KEY / VAULT_RE_TOKEN).");
    const api = client();
    const L = lookups();
    for (const [classification, salelease] of ENDPOINTS) {
      for await (const raw of api.paginate(`/properties/${classification}/${salelease}`)) {
        try {
          const data = await map(raw, salelease, L);
          const [existing] = await db
            .select({ id: t.properties.id, modified: t.properties.vaultReModifiedAt })
            .from(t.properties)
            .where(eq(t.properties.vaultReId, data.vaultReId))
            .limit(1);
          let id;
          if (existing) {
            if (data.vaultReModifiedAt && existing.modified && String(existing.modified).slice(0, 19) === data.vaultReModifiedAt) {
              skipped++;
              continue;
            }
            await db.update(t.properties).set(data).where(eq(t.properties.id, existing.id));
            id = existing.id;
            updated++;
          } else {
            [{ id }] = await db
              .insert(t.properties)
              .values({ ...data, slug: await uniqueSlug(data.title) })
              .returning({ id: t.properties.id });
            created++;
            if (data.status === "available") {
              const [{ n }] = await db.select({ n: sql`coalesce(max(${t.featuredProperties.sortOrder}), 0)`.mapWith(Number) }).from(t.featuredProperties);
              await db.insert(t.featuredProperties).values({ propertyId: id, sortOrder: n + 1, isActive: true });
            }
          }
          images += await syncImages(id, raw, data.title);
          await syncEmployees(id, raw, L);
          await syncAuction(id, raw);
          await syncVideos(id, raw);
        } catch (e) {
          errors.push(`Property ${raw?.id}: ${e.message}`);
        }
      }
    }
    return await log({
      status: errors.length ? "partial" : "success",
      propertiesCreated: created,
      propertiesUpdated: updated,
      propertiesSkipped: skipped,
      imagesDownloaded: images,
      errorMessage: errors.length ? errors.join("\n") : null,
    });
  } catch (e) {
    return log({ status: "failed", errorMessage: e.message });
  }
}

