// src/db/schema.js
// One table per MySQL table of the old Laravel site, same names and columns (snake_case in the database,
// camelCase in JavaScript — drizzle `casing: "snake_case"` maps them). Ids are kept on import, so links between
// tables and old URLs stay the same.
//
// Dates: the old site stored Melbourne wall-clock time (APP_TIMEZONE=Australia/Melbourne) without a zone.
// We keep that: `timestamp` without time zone, mode "string" ("2026-03-03 10:00:00"). Never convert with new Date().
//
// Laravel-only tables (cache, cache_locks, jobs, job_batches, failed_jobs, sessions, password_reset_tokens,
// migrations) are not copied.

import { sql } from "drizzle-orm";
import {
  bigint,
  boolean,
  customType,
  index,
  integer,
  numeric,
  pgEnum,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
  varchar,
} from "drizzle-orm/pg-core";

const tsvector = customType({ dataType: () => "tsvector" });

const ts = (opts = {}) => timestamp({ mode: "string", ...opts });
const timestamps = {
  createdAt: ts().defaultNow(),
  updatedAt: ts().defaultNow(),
};
const audit = {
  createdBy: integer(),
  updatedBy: integer(),
};

// ---------- enums ----------
export const userRole = pgEnum("user_role", ["super_admin", "admin", "viewer"]);
export const listingType = pgEnum("listing_type", ["sale", "rent"]);
export const propertyStatus = pgEnum("property_status", ["available", "sold", "rented"]);
export const rentalPeriod = pgEnum("rental_period", ["weekly", "monthly", "yearly"]);
export const propertyImageType = pgEnum("property_image_type", [
  "banner_slider",
  "mini_slider",
  "video",
  "360_view",
  "floor_plan",
]);
export const communicationMethod = pgEnum("communication_method", ["email", "phone"]);
export const syncStatus = pgEnum("sync_status", ["success", "partial", "failed"]);

// ---------- people & login ----------
export const users = pgTable("users", {
  id: serial().primaryKey(),
  name: varchar({ length: 255 }).notNull(),
  email: varchar({ length: 255 }).notNull().unique(),
  emailVerifiedAt: ts(),
  password: varchar({ length: 255 }).notNull(), // bcrypt hash from Laravel ($2y$…), checked with bcryptjs
  role: userRole().notNull().default("viewer"),
  isActive: boolean().notNull().default(true),
  rememberToken: varchar({ length: 100 }),
  ...timestamps,
  ...audit,
});

export const adminSessions = pgTable(
  "admin_sessions",
  {
    id: varchar({ length: 64 }).primaryKey(), // sha-256 of the cookie token
    userId: integer()
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    expiresAt: ts().notNull(),
    ipAddress: varchar({ length: 45 }),
    userAgent: text(),
    createdAt: ts().defaultNow(),
  },
  (t) => [index().on(t.userId), index().on(t.expiresAt)],
);

// Failed admin logins, for the "too many attempts" lock (old site: 5 tries a minute per email + IP).
export const adminLoginAttempts = pgTable("admin_login_attempts", {
  key: varchar({ length: 255 }).primaryKey(), // "email|ip" or "ip|<ip>"
  attempts: integer().notNull().default(0),
  resetAt: ts().notNull(),
});

// ---------- home page content ----------
export const heroSliders = pgTable("hero_sliders", {
  id: serial().primaryKey(),
  title: varchar({ length: 255 }),
  subtitle: varchar({ length: 255 }),
  imagePath: varchar({ length: 255 }),
  cdnPath: varchar({ length: 255 }),
  primaryButtonText: varchar({ length: 255 }),
  primaryButtonLink: varchar({ length: 255 }),
  secondaryButtonText: varchar({ length: 255 }),
  secondaryButtonLink: varchar({ length: 255 }),
  isActive: boolean().notNull().default(true),
  sortOrder: integer().notNull().default(0),
  ...audit,
  ...timestamps,
});

export const aboutSections = pgTable("about_sections", {
  id: serial().primaryKey(),
  title: varchar({ length: 255 }),
  subtitle: varchar({ length: 255 }),
  description: text(),
  backgroundImagePath: varchar({ length: 255 }),
  backgroundImageCdn: varchar({ length: 255 }),
  overlayImagePath: varchar({ length: 255 }),
  overlayImageCdn: varchar({ length: 255 }),
  noOfPropertySold: integer(),
  noOfHappyClient: integer(),
  satisfactionRate: integer(),
  buttonText: varchar({ length: 255 }),
  buttonLink: varchar({ length: 255 }),
  ...audit,
  ...timestamps,
});

export const propertySellSteps = pgTable("property_sell_steps", {
  id: serial().primaryKey(),
  title: varchar({ length: 255 }),
  subtitle: varchar({ length: 255 }),
  firstImagePath: varchar({ length: 255 }),
  firstImageButtonText: varchar({ length: 255 }),
  firstImageButtonLink: varchar({ length: 255 }),
  firstImageCdn: varchar({ length: 255 }),
  secondImagePath: varchar({ length: 255 }),
  secondImageButtonText: varchar({ length: 255 }),
  secondImageButtonLink: varchar({ length: 255 }),
  secondImageCdn: varchar({ length: 255 }),
  thirdImagePath: varchar({ length: 255 }),
  thirdImageButtonText: varchar({ length: 255 }),
  thirdImageButtonLink: varchar({ length: 255 }),
  thirdImageCdn: varchar({ length: 255 }),
  ...audit,
  ...timestamps,
});

export const footerCtas = pgTable("footer_ctas", {
  id: serial().primaryKey(),
  title: varchar({ length: 255 }),
  description: text(),
  imagePath: varchar({ length: 255 }),
  imageCdn: varchar({ length: 255 }),
  buttonText: varchar({ length: 255 }),
  buttonLink: varchar({ length: 255 }),
  ...audit,
  ...timestamps,
});

export const bestFeaturedItems = pgTable("best_featured_items", {
  id: serial().primaryKey(),
  title: varchar({ length: 255 }),
  subtitle: varchar({ length: 255 }),
  description: text(),
  imagePath: varchar({ length: 255 }),
  imageCdn: varchar({ length: 255 }),
  buttonText: varchar({ length: 255 }),
  buttonLink: varchar({ length: 255 }),
  ...audit,
  ...timestamps,
});

export const communitySections = pgTable("community_sections", {
  id: serial().primaryKey(),
  isActive: boolean().notNull().default(true),
  eyebrow: varchar({ length: 255 }),
  title: varchar({ length: 255 }),
  subtitle: varchar({ length: 255 }),
  description: text(),
  itemsHeading: varchar({ length: 255 }),
  ...audit,
  ...timestamps,
});

export const communityItems = pgTable("community_items", {
  id: serial().primaryKey(),
  title: varchar({ length: 255 }),
  imagePath: varchar({ length: 255 }),
  imageCdn: varchar({ length: 255 }),
  link: varchar({ length: 255 }),
  isActive: boolean().notNull().default(true),
  sortOrder: integer().notNull().default(0),
  ...audit,
  ...timestamps,
});

// ---------- company & pages ----------
export const companies = pgTable("companies", {
  id: serial().primaryKey(),
  name: varchar({ length: 255 }).notNull().unique(),
  about: text(),
  description: text(),
  email: varchar({ length: 255 }).notNull().unique(),
  phone: varchar({ length: 255 }),
  website: varchar({ length: 255 }),
  logoPath: varchar({ length: 255 }),
  logoCdn: varchar({ length: 255 }),
  footerLogoPath: varchar({ length: 255 }),
  footerLogoCdn: varchar({ length: 255 }),
  addressLine1: text("address_line_1"),
  addressLine2: text("address_line_2"),
  city: varchar({ length: 255 }),
  state: varchar({ length: 255 }),
  postcode: varchar({ length: 255 }),
  latitude: numeric({ precision: 10, scale: 8 }),
  longitude: numeric({ precision: 11, scale: 8 }),
  abn: varchar({ length: 255 }).unique(),
  foundedYear: integer(),
  facebookLink: varchar({ length: 255 }),
  linkedinLink: varchar({ length: 255 }),
  instagramLink: varchar({ length: 255 }),
  youtubeLink: varchar({ length: 255 }),
  twiterLink: varchar({ length: 255 }), // (sic) same spelling as the old column
  ...audit,
  ...timestamps,
});

// key → value. Keys used: about_us_banner_path/_title, appraisal_request_banner_path/_title,
// maintenance_request_banner_path/_title, property_listing_banner_path/_title, contact_us_banner_* …
export const settings = pgTable("settings", {
  id: serial().primaryKey(),
  key: varchar({ length: 255 }).notNull().unique(),
  value: text(),
  ...timestamps,
});

export const missionVisions = pgTable("mission_visions", {
  id: serial().primaryKey(),
  title: varchar({ length: 255 }),
  subtitle: varchar({ length: 255 }),
  imagePath: varchar({ length: 255 }),
  imageCdn: varchar({ length: 255 }),
  content: text(),
  buttonText: varchar({ length: 255 }),
  buttonLink: varchar({ length: 255 }),
  ...audit,
  ...timestamps,
});

export const aboutUs = pgTable("about_us", {
  id: serial().primaryKey(),
  title: varchar({ length: 255 }),
  subtitle: varchar({ length: 255 }),
  description: text(),
  image1Path: varchar("image1_path", { length: 255 }),
  image1Cdn: varchar("image1_cdn", { length: 255 }),
  image2Path: varchar("image2_path", { length: 255 }),
  image2Cdn: varchar("image2_cdn", { length: 255 }),
  image3Path: varchar("image3_path", { length: 255 }),
  image3Cdn: varchar("image3_cdn", { length: 255 }),
  marketExpertise: text(),
  technologyExpertise: text(),
  commitmentExcellence: text(),
  buttonText: varchar({ length: 255 }),
  buttonLink: varchar({ length: 255 }),
  ...audit,
  ...timestamps,
});

export const whatWeOffers = pgTable("what_we_offers", {
  id: serial().primaryKey(),
  title: varchar({ length: 255 }),
  subtitle: varchar({ length: 255 }),
  imagePath: varchar({ length: 255 }),
  imageCdn: varchar({ length: 255 }),
  buyingDescription: text(),
  buyingButtonText: varchar({ length: 255 }),
  buyingButtonLink: varchar({ length: 255 }),
  sellingDescription: text(),
  sellingButtonText: varchar({ length: 255 }),
  sellingButtonLink: varchar({ length: 255 }),
  rentingDescription: text(),
  rentingButtonText: varchar({ length: 255 }),
  rentingButtonLink: varchar({ length: 255 }),
  propertyDescription: text(),
  propertyButtonText: varchar({ length: 255 }),
  propertyButtonLink: varchar({ length: 255 }),
  ...audit,
  ...timestamps,
});

export const faqs = pgTable("faqs", {
  id: serial().primaryKey(),
  question: text(),
  answer: text(),
  sortOrder: integer().notNull().default(0),
  ...audit,
  ...timestamps,
});

// ---------- team & reviews ----------
export const designations = pgTable("designations", {
  id: serial().primaryKey(),
  title: varchar({ length: 255 }).notNull(),
  sortOrder: integer(),
  isActive: boolean().notNull().default(true),
  ...audit,
  ...timestamps,
});

export const employees = pgTable(
  "employees",
  {
    id: serial().primaryKey(),
    firstName: varchar({ length: 255 }).notNull(),
    lastName: varchar({ length: 255 }).notNull(),
    email: varchar({ length: 255 }).unique(),
    phone: varchar({ length: 255 }),
    bio: text(),
    imagePath: varchar({ length: 255 }),
    imageCdn: varchar({ length: 255 }),
    licenseNumber: varchar({ length: 255 }),
    // was a string column in MySQL; stored as a real link here (import turns "" into null)
    designationId: integer().references(() => designations.id, { onDelete: "set null" }),
    isActive: boolean().notNull().default(true),
    isFeatured: boolean().notNull().default(false),
    ...audit,
    ...timestamps,
  },
  (t) => [index().on(t.designationId)],
);

export const reviews = pgTable("reviews", {
  id: serial().primaryKey(),
  name: varchar({ length: 255 }),
  designation: varchar({ length: 255 }),
  institutionName: varchar({ length: 255 }),
  message: text(),
  imagePath: varchar({ length: 255 }),
  cdnPath: varchar({ length: 255 }),
  ...audit,
  ...timestamps,
});

// ---------- property lookups ----------
export const categories = pgTable("categories", {
  id: serial().primaryKey(),
  name: varchar({ length: 255 }).notNull().unique(),
  slug: varchar({ length: 255 }).notNull().unique(),
  icon: varchar({ length: 255 }),
  sortOrder: integer().notNull().default(0),
  isActive: boolean().notNull().default(true),
  ...audit,
  ...timestamps,
});

export const types = pgTable(
  "types",
  {
    id: serial().primaryKey(),
    categoryId: integer()
      .notNull()
      .references(() => categories.id, { onDelete: "restrict" }),
    name: varchar({ length: 255 }).notNull().unique(),
    slug: varchar({ length: 255 }).notNull().unique(),
    icon: varchar({ length: 255 }),
    sortOrder: integer().notNull().default(0),
    isActive: boolean().notNull().default(true),
    ...audit,
    ...timestamps,
  },
  (t) => [index().on(t.categoryId)],
);

export const amenities = pgTable("amenities", {
  id: serial().primaryKey(),
  name: varchar({ length: 255 }).notNull().unique(),
  icon: varchar({ length: 255 }),
  sortOrder: integer().notNull().default(0),
  isActive: boolean().notNull().default(true),
  ...audit,
  ...timestamps,
});

export const suburbs = pgTable(
  "suburbs",
  {
    id: serial().primaryKey(),
    name: varchar({ length: 255 }).notNull(),
    city: varchar({ length: 255 }),
    stateCode: varchar({ length: 3 }),
    stateName: varchar({ length: 255 }),
    postcode: varchar({ length: 4 }),
    country: varchar({ length: 255 }).notNull().default("Australia"),
    latitude: numeric({ precision: 10, scale: 8 }),
    longitude: numeric({ precision: 11, scale: 8 }),
    createdBy: integer().references(() => users.id, { onDelete: "set null" }),
    updatedBy: integer().references(() => users.id, { onDelete: "set null" }),
    ...timestamps,
    // replaces MySQL FULLTEXT(name, city, state_code, state_name, postcode); 'simple' = no stemming, prefix search works
    search: tsvector().generatedAlwaysAs(
      sql`to_tsvector('simple', coalesce(name,'') || ' ' || coalesce(city,'') || ' ' || coalesce(state_code,'') || ' ' || coalesce(state_name,'') || ' ' || coalesce(postcode,''))`,
    ),
  },
  (t) => [
    uniqueIndex().on(t.name, t.stateCode, t.postcode),
    index().on(t.postcode),
    index().on(t.city),
    index().on(t.stateCode, t.city),
    index("suburbs_search_idx").using("gin", t.search),
  ],
);

// ---------- properties ----------
export const properties = pgTable(
  "properties",
  {
    id: serial().primaryKey(),
    vaultReId: bigint({ mode: "number" }).unique(),
    vaultReLifeId: bigint({ mode: "number" }),
    vaultReModifiedAt: ts(),
    isVaultRe: boolean().notNull().default(false),
    title: varchar({ length: 255 }).notNull(),
    slug: varchar({ length: 255 }).notNull().unique(),
    description: text(),
    categoryId: integer()
      .notNull()
      .references(() => categories.id, { onDelete: "restrict" }),
    typeId: integer()
      .notNull()
      .references(() => types.id, { onDelete: "restrict" }),
    listingType: listingType().notNull().default("sale"),
    status: propertyStatus().notNull().default("available"),
    price: numeric({ precision: 14, scale: 2 }).notNull(),
    currency: varchar({ length: 3 }).notNull().default("AUD"),
    priceLabel: varchar({ length: 255 }),
    rentalPeriod: rentalPeriod(),
    pricePerSqm: numeric({ precision: 12, scale: 2 }),
    address: text().notNull(),
    suburbId: integer().references(() => suburbs.id, { onDelete: "set null" }),
    country: varchar({ length: 255 }).notNull().default("Australia"),
    latitude: numeric({ precision: 10, scale: 8 }).notNull(),
    longitude: numeric({ precision: 11, scale: 8 }).notNull(),
    bedrooms: integer(),
    bathrooms: integer(),
    garages: integer(),
    landArea: numeric({ precision: 10, scale: 2 }),
    buildingArea: numeric({ precision: 10, scale: 2 }),
    landAreaUnit: varchar({ length: 255 }).notNull().default("sqm"),
    buildingAreaUnit: varchar({ length: 255 }).notNull().default("sqm"),
    imagesCount: integer().notNull().default(0),
    featuredImagePath: varchar({ length: 255 }),
    featuredImageCdn: varchar({ length: 255 }),
    viewsCount: integer().notNull().default(0),
    enquiriesCount: integer().notNull().default(0),
    lastViewedAt: ts(),
    isActive: boolean().notNull().default(true),
    createdBy: integer(),
    updatedBy: integer(),
    ...timestamps,
    // replaces MySQL FULLTEXT(title, description, address); title weighted highest
    search: tsvector().generatedAlwaysAs(
      sql`setweight(to_tsvector('english', coalesce(title,'')), 'A') || setweight(to_tsvector('english', coalesce(address,'')), 'B') || setweight(to_tsvector('english', coalesce(description,'')), 'C')`,
    ),
  },
  (t) => [
    index("properties_search_filters_idx").on(t.listingType, t.status, t.isActive, t.suburbId, t.typeId),
    index("properties_listing_price_idx").on(t.listingType, t.price),
    index("properties_bedrooms_bathrooms_idx").on(t.bedrooms, t.bathrooms),
    index("properties_category_idx").on(t.categoryId, t.listingType),
    index("properties_created_at_idx").on(t.createdAt),
    index("properties_is_vault_re_idx").on(t.isVaultRe),
    index("properties_lat_lng_idx").on(t.latitude, t.longitude),
    index("properties_search_idx").using("gin", t.search),
  ],
);

export const propertyImages = pgTable(
  "property_images",
  {
    id: serial().primaryKey(),
    propertyId: integer()
      .notNull()
      .references(() => properties.id, { onDelete: "cascade" }),
    imagePath: varchar({ length: 255 }),
    imageCdn: varchar({ length: 255 }),
    videoPath: varchar({ length: 255 }),
    videoCdn: varchar({ length: 255 }),
    altText: varchar({ length: 255 }),
    type: propertyImageType(),
    sortOrder: integer(),
    ...timestamps,
  },
  (t) => [index().on(t.propertyId, t.type, t.sortOrder)],
);

// ---------- 3D tours (new — no table on the old site) ----------
// One row = one tab of a property's 3D tour ("Whole house", "Ground floor", "First floor"…). The .glb file is in
// Supabase Storage (src/lib/model-storage.js): modelPath = its key in the bucket, modelCdn = its public address.
// cameraOrbit / cameraTarget: optional starting view in <model-viewer> syntax ("-20deg 75deg 34m", "5m 3m -6m");
// empty = the viewer frames the whole model itself. credit = licence line some models need (e.g. CC BY furniture).
export const propertyModels = pgTable(
  "property_models",
  {
    id: serial().primaryKey(),
    propertyId: integer()
      .notNull()
      .references(() => properties.id, { onDelete: "cascade" }),
    title: varchar({ length: 60 }).notNull(),
    modelPath: varchar({ length: 255 }).notNull(),
    modelCdn: varchar({ length: 500 }).notNull(),
    fileSize: integer().notNull().default(0),
    cameraOrbit: varchar({ length: 60 }),
    cameraTarget: varchar({ length: 60 }),
    credit: text(),
    sortOrder: integer().notNull().default(0),
    isActive: boolean().notNull().default(true),
    ...timestamps,
  },
  (t) => [index().on(t.propertyId, t.sortOrder)],
);

export const employeeProperty = pgTable(
  "employee_property",
  {
    id: serial().primaryKey(),
    propertyId: integer()
      .notNull()
      .references(() => properties.id, { onDelete: "cascade" }),
    employeeId: integer()
      .notNull()
      .references(() => employees.id, { onDelete: "cascade" }),
    ...timestamps,
  },
  (t) => [uniqueIndex().on(t.propertyId, t.employeeId), index().on(t.employeeId)],
);

export const amenityProperty = pgTable(
  "amenity_property",
  {
    id: serial().primaryKey(),
    propertyId: integer()
      .notNull()
      .references(() => properties.id, { onDelete: "cascade" }),
    amenityId: integer()
      .notNull()
      .references(() => amenities.id, { onDelete: "cascade" }),
    ...timestamps,
  },
  (t) => [uniqueIndex().on(t.propertyId, t.amenityId), index().on(t.amenityId)],
);

export const featuredProperties = pgTable(
  "featured_properties",
  {
    id: serial().primaryKey(),
    propertyId: integer()
      .notNull()
      .unique()
      .references(() => properties.id, { onDelete: "cascade" }),
    sortOrder: integer().notNull().default(0),
    isActive: boolean().notNull().default(true),
    ...timestamps,
  },
  (t) => [index("featured_properties_active_order_idx").on(t.isActive, t.sortOrder)],
);

export const inspectionTimes = pgTable(
  "inspection_times",
  {
    id: serial().primaryKey(),
    propertyId: integer()
      .notNull()
      .references(() => properties.id, { onDelete: "cascade" }),
    startsAt: ts().notNull(),
    endsAt: ts(),
    isActive: boolean().notNull().default(true),
    createdBy: integer(),
    updatedBy: integer(),
    ...timestamps,
  },
  (t) => [index().on(t.startsAt, t.isActive), index().on(t.propertyId)],
);

export const auctionTimes = pgTable(
  "auction_times",
  {
    id: serial().primaryKey(),
    propertyId: integer()
      .notNull()
      .references(() => properties.id, { onDelete: "cascade" }),
    auctionAt: ts().notNull(),
    venue: varchar({ length: 255 }),
    isActive: boolean().notNull().default(true),
    createdBy: integer(),
    updatedBy: integer(),
    ...timestamps,
  },
  (t) => [index().on(t.auctionAt, t.isActive), index().on(t.propertyId)],
);

// ---------- form submissions ----------
export const propertyInquiries = pgTable(
  "property_inquiries",
  {
    id: serial().primaryKey(),
    propertyId: integer()
      .notNull()
      .references(() => properties.id, { onDelete: "cascade" }),
    name: varchar({ length: 255 }).notNull(),
    email: varchar({ length: 255 }),
    phone: varchar({ length: 255 }).notNull(),
    message: text().notNull(),
    sourcePage: varchar({ length: 500 }),
    status: varchar({ length: 255 }).notNull().default("new"),
    isRead: boolean().notNull().default(false),
    notes: text(),
    ipAddress: varchar({ length: 45 }),
    userAgent: text(),
    submittedAt: ts().notNull().defaultNow(),
    ...timestamps,
  },
  (t) => [
    index().on(t.email),
    index().on(t.status),
    index().on(t.submittedAt),
    index("property_inquiries_property_status_idx").on(t.propertyId, t.status),
  ],
);

export const appraisalRequests = pgTable(
  "appraisal_requests",
  {
    id: serial().primaryKey(),
    propertyTypeId: integer(),
    appraisalType: listingType().notNull().default("sale"),
    firstName: varchar({ length: 255 }),
    lastName: varchar({ length: 255 }),
    email: varchar({ length: 255 }),
    phone: varchar({ length: 255 }),
    address: varchar({ length: 255 }),
    suburb: varchar({ length: 255 }),
    otherInformation: text(),
    communicationMethod: communicationMethod().notNull().default("email"),
    status: varchar({ length: 255 }).notNull().default("new"),
    isRead: boolean().notNull().default(false),
    notes: text(),
    ipAddress: varchar({ length: 45 }),
    userAgent: text(),
    submittedAt: ts().notNull().defaultNow(),
    ...timestamps,
  },
  (t) => [
    index().on(t.phone),
    index().on(t.email),
    index().on(t.status),
    index().on(t.submittedAt),
    index("appraisal_status_idx").on(t.propertyTypeId, t.status),
  ],
);

export const maintenanceRequests = pgTable(
  "maintenance_requests",
  {
    id: serial().primaryKey(),
    tenantName: varchar({ length: 255 }),
    email: varchar({ length: 255 }),
    phone: varchar({ length: 255 }),
    tenantAddress: varchar({ length: 255 }),
    date: varchar({ length: 255 }),
    managerName: varchar({ length: 255 }),
    officeAddress: varchar({ length: 255 }),
    requestedRepair: text(),
    status: varchar({ length: 255 }).notNull().default("new"),
    isRead: boolean().notNull().default(false),
    notes: text(),
    ipAddress: varchar({ length: 45 }),
    userAgent: text(),
    submittedAt: ts().notNull().defaultNow(),
    ...timestamps,
  },
  (t) => [index().on(t.phone), index().on(t.email), index().on(t.status), index().on(t.submittedAt)],
);

// "Get In Touch" form on /contact-us (new — the old form wasn't connected to anything)
export const contactMessages = pgTable(
  "contact_messages",
  {
    id: serial().primaryKey(),
    firstName: varchar({ length: 255 }).notNull(),
    lastName: varchar({ length: 255 }),
    email: varchar({ length: 255 }).notNull(),
    phone: varchar({ length: 50 }),
    message: text().notNull(),
    status: varchar({ length: 255 }).notNull().default("new"),
    isRead: boolean().notNull().default(false),
    notes: text(),
    ipAddress: varchar({ length: 45 }),
    userAgent: text(),
    submittedAt: ts().notNull().defaultNow(),
    ...timestamps,
  },
  (t) => [index().on(t.status), index().on(t.submittedAt)],
);

// ---------- VaultRE ----------
export const vaultReSyncLogs = pgTable(
  "vault_re_sync_logs",
  {
    id: serial().primaryKey(),
    status: syncStatus().notNull(),
    propertiesCreated: integer().notNull().default(0),
    propertiesUpdated: integer().notNull().default(0),
    propertiesSkipped: integer().notNull().default(0),
    imagesDownloaded: integer().notNull().default(0),
    durationSeconds: numeric({ precision: 8, scale: 2 }).notNull().default("0"),
    errorMessage: text(),
    syncedAt: ts().notNull().defaultNow(),
    ...timestamps,
  },
  (t) => [index().on(t.syncedAt)],
);