// src/lib/queries/pages.js
// Data for: inspection / auction times, About Us, Contact Us (old ScheduleController + HomeController).
import "server-only";
import { and, asc, count, eq, gte, inArray } from "drizzle-orm";
import { db, schema } from "@/db";
import { melbourneToday } from "@/lib/dates";

const { inspectionTimes, auctionTimes, properties, types, employees, employeeProperty, missionVisions, aboutUs, whatWeOffers, faqs, aboutSections } =
  schema;

export const SCHEDULE_PAGE_SIZE = 12;

/** First agent of each property (old: $property->employees->first()). */
async function firstAgents(propertyIds) {
  if (!propertyIds.length) return new Map();
  const rows = await db
    .select({
      propertyId: employeeProperty.propertyId,
      firstName: employees.firstName,
      lastName: employees.lastName,
      email: employees.email,
      phone: employees.phone,
    })
    .from(employeeProperty)
    .innerJoin(employees, eq(employees.id, employeeProperty.employeeId))
    .where(inArray(employeeProperty.propertyId, propertyIds))
    .orderBy(asc(employeeProperty.id));
  const map = new Map();
  for (const r of rows) if (!map.has(r.propertyId)) map.set(r.propertyId, r);
  return map;
}

/**
 * Upcoming inspection or auction times of available sale properties, 12 per page, grouped by day.
 * @param {"inspection"|"auction"} kind
 */
export async function getSchedule(kind, page) {
  const t = kind === "auction" ? auctionTimes : inspectionTimes;
  const at = kind === "auction" ? auctionTimes.auctionAt : inspectionTimes.startsAt;
  const today = melbourneToday() + " 00:00:00";
  const where = and(
    eq(t.isActive, true),
    gte(at, today),
    eq(properties.isActive, true),
    eq(properties.status, "available"),
    eq(properties.listingType, "sale"),
  );
  const [rows, [{ total }]] = await Promise.all([
    db
      .select({
        id: t.id,
        at,
        ...(kind === "auction" ? { venue: auctionTimes.venue } : { endsAt: inspectionTimes.endsAt }),
        propertyId: properties.id,
        slug: properties.slug,
        title: properties.title,
        address: properties.address,
        price: properties.price,
        featuredImagePath: properties.featuredImagePath,
        featuredImageCdn: properties.featuredImageCdn,
        typeName: types.name,
      })
      .from(t)
      .innerJoin(properties, eq(properties.id, t.propertyId))
      .leftJoin(types, eq(types.id, properties.typeId))
      .where(where)
      .orderBy(asc(at), asc(t.id))
      .limit(SCHEDULE_PAGE_SIZE)
      .offset((page - 1) * SCHEDULE_PAGE_SIZE),
    db.select({ total: count() }).from(t).innerJoin(properties, eq(properties.id, t.propertyId)).where(where),
  ]);
  const agents = await firstAgents([...new Set(rows.map((r) => r.propertyId))]);
  const groups = [];
  for (const r of rows) {
    const day = String(r.at).slice(0, 10);
    let g = groups.at(-1);
    if (!g || g.day !== day) groups.push((g = { day, rows: [] }));
    g.rows.push({ ...r, agent: agents.get(r.propertyId) ?? null });
  }
  return { groups, total, page, lastPage: Math.max(1, Math.ceil(total / SCHEDULE_PAGE_SIZE)) };
}

export async function getAboutData() {
  const [section, mission, about, offer] = await Promise.all([
    db.select().from(aboutSections).limit(1),
    db.select().from(missionVisions).limit(1),
    db.select().from(aboutUs).limit(1),
    db.select().from(whatWeOffers).limit(1),
  ]);
  return { section: section[0] ?? null, mission: mission[0] ?? null, about: about[0] ?? null, offer: offer[0] ?? null };
}

export function getFaqs() {
  return db.select().from(faqs).orderBy(asc(faqs.sortOrder), asc(faqs.id));
}
