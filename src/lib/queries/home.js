// src/lib/queries/home.js
// Home page data — same queries as the old HomeController@index.
import "server-only";
import { asc, desc, eq, sql } from "drizzle-orm";
import { db, schema } from "@/db";

const {
  heroSliders,
  aboutSections,
  propertySellSteps,
  reviews,
  employees,
  designations,
  featuredProperties,
  properties,
  communitySections,
  communityItems,
} = schema;

/** Columns the property card needs (old scopeListingColumns). */
export const listingColumns = {
  id: properties.id,
  title: properties.title,
  slug: properties.slug,
  price: properties.price,
  address: properties.address,
  priceLabel: properties.priceLabel,
  bedrooms: properties.bedrooms,
  bathrooms: properties.bathrooms,
  garages: properties.garages,
  buildingArea: properties.buildingArea,
  latitude: properties.latitude,
  longitude: properties.longitude,
  listingType: properties.listingType,
  status: properties.status,
  featuredImagePath: properties.featuredImagePath,
  featuredImageCdn: properties.featuredImageCdn,
};

/** sale → rent → sold → rented (the old ORDER BY CASE). Note: available rentals have listing_type 'rent'. */
export const listingOrder = sql`case
  when ${properties.listingType} = 'sale' then 1
  when ${properties.listingType} = 'rent' then 2
  when ${properties.status} = 'sold' then 3
  when ${properties.status} = 'rented' then 4
  else 5 end`;

/** Team, ordered by designation sort order (people without one last). */
export async function getTeam() {
  return db
    .select({
      id: employees.id,
      firstName: employees.firstName,
      lastName: employees.lastName,
      imagePath: employees.imagePath,
      imageCdn: employees.imageCdn,
      designation: designations.title,
    })
    .from(employees)
    .leftJoin(designations, eq(designations.id, employees.designationId))
    .orderBy(sql`${designations.sortOrder} asc nulls first`, asc(employees.id));
}

export async function getLatestReviews(n = 6) {
  return db.select().from(reviews).orderBy(desc(reviews.createdAt), desc(reviews.id)).limit(n);
}

export async function getHomeData() {
  const [sliders, about, sellStep, reviewList, team, featured, community, items] = await Promise.all([
    db.select().from(heroSliders).where(eq(heroSliders.isActive, true)).orderBy(asc(heroSliders.sortOrder)),
    db.select().from(aboutSections).limit(1),
    db.select().from(propertySellSteps).limit(1),
    getLatestReviews(6),
    getTeam(),
    db
      .select(listingColumns)
      .from(featuredProperties)
      .innerJoin(properties, eq(properties.id, featuredProperties.propertyId))
      .where(eq(featuredProperties.isActive, true))
      .orderBy(listingOrder, desc(properties.id))
      .limit(16),
    db.select().from(communitySections).limit(1),
    db
      .select()
      .from(communityItems)
      .where(eq(communityItems.isActive, true))
      .orderBy(asc(communityItems.sortOrder), asc(communityItems.id)),
  ]);
  return {
    sliders,
    about: about[0] ?? null,
    sellStep: sellStep[0] ?? null,
    reviews: reviewList,
    team,
    featured,
    community: community[0] ?? null,
    communityItems: items,
  };
}

