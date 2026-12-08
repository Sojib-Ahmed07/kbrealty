// src/lib/queries/property.js
// One property with everything the details page shows (old PropertyController@show + its relations).
import "server-only";
import { cache } from "react";
import { and, asc, eq, gte } from "drizzle-orm";
import { db, schema } from "@/db";
import { melbourneToday } from "@/lib/dates";

const { properties, types, suburbs, propertyImages, propertyModels, amenities, amenityProperty, employees, employeeProperty, inspectionTimes, auctionTimes } =
  schema;

export const getPropertyBySlug = cache(async (slug) => {
  const [row] = await db
    .select({
      p: properties,
      typeName: types.name,
      suburb: { name: suburbs.name, city: suburbs.city, postcode: suburbs.postcode, stateCode: suburbs.stateCode },
    })
    .from(properties)
    .leftJoin(types, eq(types.id, properties.typeId))
    .leftJoin(suburbs, eq(suburbs.id, properties.suburbId))
    .where(and(eq(properties.slug, String(slug)), eq(properties.isActive, true)))
    .limit(1);
  if (!row) return null;
  const id = row.p.id;
  const today = melbourneToday() + " 00:00:00";

  const [images, amenityRows, agents, inspections, auctions, models] = await Promise.all([
    db
      .select()
      .from(propertyImages)
      .where(eq(propertyImages.propertyId, id))
      .orderBy(asc(propertyImages.sortOrder), asc(propertyImages.id)),
    db
      .select({ id: amenities.id, name: amenities.name, icon: amenities.icon })
      .from(amenityProperty)
      .innerJoin(amenities, eq(amenities.id, amenityProperty.amenityId))
      .where(eq(amenityProperty.propertyId, id))
      .orderBy(asc(amenities.sortOrder), asc(amenities.id)),
    db
      .select({
        id: employees.id,
        firstName: employees.firstName,
        lastName: employees.lastName,
        email: employees.email,
        phone: employees.phone,
        imagePath: employees.imagePath,
        imageCdn: employees.imageCdn,
      })
      .from(employeeProperty)
      .innerJoin(employees, eq(employees.id, employeeProperty.employeeId))
      .where(eq(employeeProperty.propertyId, id))
      .orderBy(asc(employeeProperty.id)),
    db
      .select()
      .from(inspectionTimes)
      .where(and(eq(inspectionTimes.propertyId, id), gte(inspectionTimes.startsAt, today)))
      .orderBy(asc(inspectionTimes.startsAt)),
    db
      .select()
      .from(auctionTimes)
      .where(and(eq(auctionTimes.propertyId, id), gte(auctionTimes.auctionAt, today)))
      .orderBy(asc(auctionTimes.auctionAt)),
    // 3D tour tabs shown on the website (Admin → property → 3D Tour)
    db
      .select({
        id: propertyModels.id,
        title: propertyModels.title,
        src: propertyModels.modelCdn,
        orbit: propertyModels.cameraOrbit,
        target: propertyModels.cameraTarget,
        credit: propertyModels.credit,
      })
      .from(propertyModels)
      .where(and(eq(propertyModels.propertyId, id), eq(propertyModels.isActive, true)))
      .orderBy(asc(propertyModels.sortOrder), asc(propertyModels.id)),
  ]);

  const byType = (t) => images.filter((i) => i.type === t);
  return {
    ...row.p,
    typeName: row.typeName,
    suburb: row.suburb?.name ? row.suburb : null,
    bannerImages: byType("banner_slider"),
    miniImages: byType("mini_slider"),
    video: byType("video")[0] ?? null,
    view360: byType("360_view")[0] ?? null,
    floorPlans: byType("floor_plan"),
    amenities: amenityRows,
    agents,
    models3d: models,
    // the old page only listed active and inactive times alike; keep that
    inspections,
    auctions,
  };
});