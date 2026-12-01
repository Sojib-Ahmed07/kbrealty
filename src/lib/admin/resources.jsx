// src/lib/admin/resources.jsx
// Every simple admin page (list / add / edit, or a single "Edit …" page) in one place.
// The look comes from the old Blade view named in `views` (parsed into specs.json); this file adds what the view
// can't say: which table, the old controller's validation rules, upload folders, list columns and order.
//
//   base      admin address. Lists: base, base/create, base/<id>/edit. Single pages: base.
//   single    one row (the first row of the table, created on first save) — or settings: "<prefix>" for banners
//   rules     the old controller's rules (src/lib/admin/rules.js)
//   uploads   image field → { folder, path?, cdn? } (DB columns, default <field>Path / <field>Cdn)
//   list      { cols: [{ cls, cell(row, n) }], orderBy, perPage }
//   name      for the old success messages: "<name> created / updated / deleted successfully."
import "server-only";
import { asc, desc, sql } from "drizzle-orm";
import * as t from "@/db/schema";
import { media } from "@/lib/media";
import { DEFAULT_OFFICES, DEFAULT_PAGES } from "@/lib/content";

// ---- cells, same markup as the old <td>s ----
const td = (cls = "align-middle") => cls;
const trunc = (v) => <span className="text-truncate d-block">{v}</span>;
const limit = (s, n = 100) => {
  const v = String(s ?? "");
  return v.length > n ? v.slice(0, n) + "..." : v;
};
const thumb = (path, cdn, alt, w = 80, h = 60, fit = "cover", none = "No image") => {
  const m = media(path, cdn);
  return m ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={m.src} alt={alt} className="img-thumbnail" style={{ width: w, height: h, objectFit: fit }} loading="lazy" />
  ) : (
    <span className="text-muted small">{none}</span>
  );
};
const status = (on, onCls = "bg-warning text-dark") =>
  on ? <span className={`badge ${onCls}`}>Active</span> : <span className="badge bg-secondary">Inactive</span>;
const num = (r, n) => n;

const BUTTON = { button_text: "nullable|string|max:255", button_link: "nullable|url|max:255" };
const SORT = { sort_order: "nullable|integer", is_active: "nullable|boolean" };

// banner pages: title + image kept in the settings table (<prefix>_banner_title / _path / _cdn)
const banner = (key, base, view, prefix, folder) => ({
  key,
  base,
  views: { edit: view },
  single: { settings: prefix },
  rules: { title: "nullable|string|max:255", image: "nullable|image|mimes:jpeg,png,jpg,gif,webp" },
  uploads: { image: { folder } },
  name: "Banner",
});

// "Tue, 03 Mar 2026 10:00 AM" / "10:00 AM" (old Carbon formats 'D, d M Y g:i A' / 'g:i A')
const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const clock = (s) => {
  const [hh, mm] = String(s).slice(11, 16).split(":").map(Number);
  return `${((hh + 11) % 12) + 1}:${String(mm).padStart(2, "0")} ${hh < 12 ? "AM" : "PM"}`;
};
const longDate = (s) => {
  const [y, m, d] = String(s).slice(0, 10).split("-").map(Number);
  return `${DAYS[new Date(Date.UTC(y, m - 1, d)).getUTCDay()]}, ${String(d).padStart(2, "0")} ${MONS[m - 1]} ${y} ${clock(s)}`;
};
const firstAgent = (propCol) =>
  sql`(select e.first_name || ' ' || e.last_name from employee_property ep join employees e on e.id = ep.employee_id where ep.property_id = ${propCol} order by ep.id limit 1)`;

// inspection / auction times
function schedule(key, base, view, table, name, rules) {
  const auction = key === "auction-times";
  return {
    key,
    base,
    table,
    views: { index: `${view}/index`, create: `${view}/create`, edit: `${view}/edit` },
    rules,
    options: { property_id: "properties" },
    name,
    list: {
      select: { pTitle: t.properties.title, pAddress: t.properties.address, pType: t.types.name, agent: firstAgent(t.properties.id) },
      leftJoin: [t.properties, sql`${t.properties.id} = ${table.propertyId}`],
      leftJoin2: [t.types, sql`${t.types.id} = ${t.properties.typeId}`],
      orderBy: [asc(auction ? table.auctionAt : table.startsAt)],
      cols: [
        { cell: num },
        { cell: (r) => r.pTitle ?? "N/A" },
        auction
          ? { cell: (r) => longDate(r.auctionAt) }
          : {
              cell: (r) => (
                <>
                  {longDate(r.startsAt)}
                  {r.endsAt ? (
                    <>
                      <br /> to {clock(r.endsAt)}
                    </>
                  ) : null}
                </>
              ),
            },
        ...(auction ? [{ cell: (r) => r.venue ?? "N/A" }] : []),
        { cell: (r) => r.pAddress ?? "N/A" },
        { cell: (r) => r.pType ?? "N/A" },
        { cell: (r) => r.agent ?? "N/A" },
        { cell: (r) => status(r.isActive, "bg-success") },
      ],
    },
  };
}

// ---- new pages (the old site had this text written into its page files) — saved as JSON in settings ----
const f = (name, label, type = "text", extra = {}) => ({ t: "field", name, label, type, wrap: "mb-3", ...extra });
const half = (a, b) => ({ t: "row", cls: "row", cols: [{ cls: "col-md-6", items: [a] }, { cls: "col-md-6", items: [b] }] });
const BTN = (text) => ({ t: "buttons", cls: "d-flex gap-2 flex-wrap", submit: text, cancel: null });
const infoPage = (which, label) => ({
  key: `page-${which}`,
  base: `/admin/pages/${which}`,
  single: { json: `page_${which}_with_kb` },
  name: label,
  h1: `Edit ${label} Page`,
  pageTitle: `${label} Update`,
  layout: [
    f("title", "Title", "text", { req: true, ph: "Enter page title" }),
    f("intro", "Introduction", "textarea", { req: true, rows: 8, help: "One paragraph per block of text — leave an empty line between paragraphs." }),
    half(f("button_text", "Button Text", "text", { ph: "e.g. Request an Appraisal" }), f("button_link", "Button Link", "text", { ph: "/request-an-appraisal?type=sale" })),
    { t: "hr", cls: "my-4" },
    ...[0, 1, 2, 3, 4, 5].flatMap((i) => [
      f(`block_${i}_title`, `Box ${i + 1} Title`, "text", { ph: "e.g. Marketing" }),
      f(`block_${i}_text`, `Box ${i + 1} Text`, "textarea", { rows: 3 }),
    ]),
    { t: "hr", cls: "my-4" },
    BTN("Save Changes"),
  ],
  rules: {
    title: "required|string|max:255",
    intro: "required|string",
    button_text: "nullable|string|max:255",
    button_link: "nullable|string|max:255",
    ...Object.fromEntries([0, 1, 2, 3, 4, 5].flatMap((i) => [[`block_${i}_title`, "nullable|string|max:255"], [`block_${i}_text`, "nullable|string"]])),
  },
  toValues: (saved) => {
    const p = saved ?? DEFAULT_PAGES[which];
    const v = { title: p.title, intro: (p.intro ?? []).join("\n\n"), button_text: p.button?.text ?? "", button_link: p.button?.href ?? "" };
    (p.blocks ?? []).forEach(([h, txt], i) => {
      v[`block_${i}_title`] = h;
      v[`block_${i}_text`] = txt;
    });
    return v;
  },
  fromData: (d) => ({
    title: d.title,
    intro: d.intro.split(/\n\s*\n/).map((x) => x.trim()).filter(Boolean),
    button: d.button_text ? { text: d.button_text, href: d.button_link || "/request-an-appraisal" } : null,
    blocks: [0, 1, 2, 3, 4, 5].map((i) => [d[`block_${i}_title`], d[`block_${i}_text`]]).filter(([h, x]) => h || x),
  }),
});

export const RESOURCES = [
  infoPage("selling", "Selling with KB"),
  infoPage("leasing", "Leasing with KB"),
  {
    key: "offices",
    base: "/admin/pages/offices",
    single: { json: "maintenance_offices" },
    name: "Offices",
    h1: "Edit Maintenance Request Offices",
    pageTitle: "Offices Update",
    layout: [
      f("offices", "Offices", "textarea", { req: true, rows: 5, help: "One office per line. These are the choices in the maintenance request form." }),
      { t: "hr", cls: "my-4" },
      BTN("Save Changes"),
    ],
    rules: { offices: "required|string" },
    toValues: (saved) => ({ offices: (Array.isArray(saved) && saved.length ? saved : DEFAULT_OFFICES).join("\n") }),
    fromData: (d) => d.offices.split("\n").map((x) => x.trim()).filter(Boolean),
  },

  // ---------------- Home page ----------------
  {
    key: "hero-slider",
    base: "/admin/home/hero-slider",
    table: t.heroSliders,
    views: { index: "home/hero-slider-index", create: "home/hero-slider-create", edit: "home/hero-slider-edit" },
    rules: {
      title: "required|string|max:255",
      subtitle: "required|string|max:255",
      image: "required|image|mimes:jpg,jpeg,png,webp",
      primary_button_text: "nullable|string|max:255",
      primary_button_link: "nullable|url|max:255",
      secondary_button_text: "nullable|string|max:255",
      secondary_button_link: "nullable|url|max:255",
      ...SORT,
    },
    imageOptionalOnEdit: true,
    uploads: { image: { folder: "home", cdn: "cdnPath" } },
    name: "Hero slider",
    list: {
      orderBy: [asc(t.heroSliders.sortOrder)],
      cols: [
        { cell: num },
        { cell: (r) => trunc(r.title) },
        { cell: (r) => thumb(r.imagePath, r.cdnPath, "slider") },
        { cell: (r) => status(r.isActive) },
        { cls: "align-middle text-center", cell: (r) => r.sortOrder },
      ],
    },
  },
  {
    key: "about-section",
    base: "/admin/home/about-section",
    table: t.aboutSections,
    views: { edit: "home/about-section-edit" },
    single: true,
    rules: {
      title: "required|string|max:255",
      subtitle: "required|string|max:255",
      description: "required|string",
      background_image: "nullable|image|mimes:jpg,jpeg,png,webp",
      overlay_image: "nullable|image|mimes:jpg,jpeg,png,webp",
      no_of_property_sold: "nullable|integer",
      no_of_happy_client: "nullable|integer",
      satisfaction_rate: "nullable|integer",
      ...BUTTON,
    },
    uploads: { background_image: { folder: "home" }, overlay_image: { folder: "home" } },
    name: "About section",
  },
  {
    key: "featured-property",
    base: "/admin/home/featured-property",
    table: t.featuredProperties,
    views: { index: "home/featured-property-index", create: "home/featured-property-create", edit: "home/featured-property-edit" },
    rules: { property_id: "required|exists:properties,id", sort_order: "nullable|integer|min:0", is_active: "nullable|boolean" },
    unique: ["property_id"],
    options: { property_id: "properties" },
    name: "Featured property",
    list: {
      select: { title: t.properties.title, listingType: t.properties.listingType, price: t.properties.price },
      join: [t.properties, sql`${t.properties.id} = ${t.featuredProperties.propertyId}`],
      orderBy: [asc(t.featuredProperties.sortOrder), desc(t.featuredProperties.id)],
      cols: [
        { cell: num },
        { cell: (r) => r.title ?? "Property not found" },
        { cls: "align-middle text-uppercase", cell: (r) => r.listingType ?? "-" },
        {
          cell: (r) =>
            r.title ? "$" + Number(r.price ?? 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : "-",
        },
        { cls: "align-middle text-center", cell: (r) => r.sortOrder },
        { cell: (r) => status(r.isActive, "bg-success") },
      ],
    },
  },
  {
    key: "property-sell-step",
    base: "/admin/home/property-sell-step",
    table: t.propertySellSteps,
    views: { edit: "home/property-sell-step-edit" },
    single: true,
    rules: {
      title: "required|string|max:255",
      subtitle: "required|string|max:255",
      ...Object.fromEntries(
        ["first", "second", "third"].flatMap((n) => [
          [`${n}_image`, "nullable|image|mimes:jpg,jpeg,png,webp"],
          [`${n}_image_button_text`, "nullable|string|max:255"],
          [`${n}_image_button_link`, "nullable|url|max:255"],
        ]),
      ),
    },
    uploads: { first_image: { folder: "home" }, second_image: { folder: "home" }, third_image: { folder: "home" } },
    name: "Property sell steps",
  },
  {
    key: "best-featured-item",
    base: "/admin/home/best-featured-item",
    table: t.bestFeaturedItems,
    views: { edit: "home/best-featured-item-edit" },
    single: true,
    rules: {
      title: "required|string|max:255",
      subtitle: "required|string|max:255",
      description: "required|string",
      image: "nullable|image|mimes:jpg,jpeg,png,webp",
      ...BUTTON,
    },
    uploads: { image: { folder: "home" } },
    name: "Best featured item",
  },
  {
    key: "community-section",
    base: "/admin/home/community-section",
    table: t.communitySections,
    views: { edit: "home/community-section-edit" },
    single: true,
    children: "community-item",
    rules: {
      eyebrow: "nullable|string|max:255",
      title: "required|string|max:255",
      subtitle: "nullable|string|max:255",
      description: "nullable|string",
      items_heading: "nullable|string|max:255",
      is_active: "nullable|boolean",
    },
    name: "Community section",
  },
  {
    key: "community-item",
    base: "/admin/home/community-section/items",
    back: "/admin/home/community-section",
    table: t.communityItems,
    views: { index: "home/community-section-edit", create: "home/community-item-create", edit: "home/community-item-edit" },
    rules: { title: "nullable|string|max:255", image: "required|image|mimes:jpg,jpeg,png,webp", link: "nullable|url|max:255", ...SORT },
    imageOptionalOnEdit: true,
    uploads: { image: { folder: "community" } },
    name: "Giving priority",
    list: {
      orderBy: [asc(t.communityItems.sortOrder), asc(t.communityItems.id)],
      all: true,
      cols: [
        { cell: num },
        { cell: (r) => thumb(r.imagePath, r.imageCdn, "logo", 100, 60, "contain", "No logo") },
        { cell: (r) => trunc(r.title || "—") },
        {
          cell: (r) =>
            r.link ? (
              <a href={r.link} target="_blank" rel="noopener noreferrer" className="text-truncate d-block small">
                {r.link}
              </a>
            ) : (
              <span className="text-muted small">No link</span>
            ),
        },
        { cell: (r) => status(r.isActive) },
        { cls: "align-middle text-center", cell: (r) => r.sortOrder },
      ],
    },
  },
  {
    key: "footer-cta",
    base: "/admin/home/footer-cta",
    table: t.footerCtas,
    views: { edit: "home/footer-cta-edit" },
    single: true,
    rules: { title: "required|string|max:255", description: "required|string", image: "nullable|image|mimes:jpg,jpeg,png,webp", ...BUTTON },
    uploads: { image: { folder: "home" } },
    name: "Footer CTA",
  },

  // ---------------- About Us page ----------------
  banner("about-banner", "/admin/about-us/banner", "about-us/banner-edit", "about_us_banner", "banner"),
  {
    key: "mission",
    base: "/admin/about-us/mission",
    table: t.missionVisions,
    views: { edit: "about-us/mission-edit" },
    single: true,
    rules: {
      title: "required|string|max:255",
      subtitle: "required|string|max:255",
      image: "nullable|image|mimes:jpg,jpeg,png,webp",
      content: "required|string",
      ...BUTTON,
    },
    uploads: { image: { folder: "about-us" } },
    name: "Mission & vision",
  },
  {
    key: "about",
    base: "/admin/about-us/about",
    table: t.aboutUs,
    views: { edit: "about-us/edit" },
    single: true,
    rules: {
      title: "required|string|max:255",
      subtitle: "required|string|max:255",
      description: "required|string",
      image1: "nullable|image|mimes:jpg,jpeg,png,webp",
      image2: "nullable|image|mimes:jpg,jpeg,png,webp",
      image3: "nullable|image|mimes:jpg,jpeg,png,webp",
      market_expertise: "required|string",
      technology_expertise: "required|string",
      commitment_excellence: "required|string",
      ...BUTTON,
    },
    uploads: { image1: { folder: "about-us" }, image2: { folder: "about-us" }, image3: { folder: "about-us" } },
    name: "About us",
  },
  {
    key: "offer",
    base: "/admin/about-us/offer",
    table: t.whatWeOffers,
    views: { edit: "about-us/offer-edit" },
    single: true,
    rules: {
      title: "required|string|max:255",
      subtitle: "required|string|max:255",
      image: "nullable|image|mimes:jpg,jpeg,png,webp",
      ...Object.fromEntries(
        ["buying", "selling", "renting", "property"].flatMap((n) => [
          [`${n}_description`, "required|string"],
          [`${n}_button_text`, "nullable|string|max:255"],
          [`${n}_button_link`, "nullable|url|max:255"],
        ]),
      ),
    },
    uploads: { image: { folder: "about-us" } },
    name: "What we offer",
  },

  // ---------------- Contact Us page ----------------
  banner("contact-banner", "/admin/contact-us/banner", "contact-us/banner-edit", "contact_us_banner", "banner"),
  {
    key: "faq",
    base: "/admin/contact-us/faq",
    table: t.faqs,
    views: { index: "contact-us/faq", create: "contact-us/faq-create", edit: "contact-us/faq-edit" },
    rules: { question: "required|string", answer: "required|string", sort_order: "required|integer|min:0" },
    name: "FAQ",
    list: {
      orderBy: [asc(t.faqs.sortOrder)],
      cols: [
        { cell: num },
        { cell: (r) => trunc(limit(r.question)) },
        { cell: (r) => trunc(limit(r.answer)) },
        { cls: "align-middle text-center", cell: (r) => r.sortOrder },
      ],
    },
  },

  // ---------------- Employees ----------------
  {
    key: "designation",
    base: "/admin/employee/designation",
    table: t.designations,
    views: { index: "employee/designation-index", create: "employee/designation-create", edit: "employee/designation-edit" },
    rules: { title: "required|string|max:255", sort_order: "nullable|integer", is_active: "nullable|boolean" },
    unique: ["title"],
    name: "Designation",
    list: {
      orderBy: [asc(t.designations.sortOrder)],
      cols: [
        { cell: num },
        { cell: (r) => trunc(r.title) },
        { cell: (r) => status(r.isActive) },
        { cls: "align-middle text-center", cell: (r) => r.sortOrder },
      ],
    },
  },
  {
    key: "employee",
    base: "/admin/employee",
    table: t.employees,
    views: { index: "employee/employee-index", create: "employee/employee-create", edit: "employee/employee-edit" },
    rules: {
      first_name: "required|string|max:255",
      last_name: "required|string|max:255",
      email: "nullable|email",
      phone: "nullable|string|max:20",
      designation_id: "required|exists:designations,id",
      bio: "nullable|string",
      license_number: "nullable|string|max:255",
      image: "nullable|image",
      is_active: "nullable|boolean",
      is_featured: "nullable|boolean",
    },
    unique: ["email"],
    options: { designation_id: "designations" },
    uploads: { image: { folder: "employees" } },
    name: "Employee",
    list: {
      select: { designation: t.designations.title, dOrder: t.designations.sortOrder },
      leftJoin: [t.designations, sql`${t.designations.id} = ${t.employees.designationId}`],
      orderBy: [asc(t.designations.sortOrder), asc(t.employees.id)],
      cols: [
        { cell: num },
        { cell: (r) => thumb(r.imagePath, r.imageCdn, "slider") },
        { cell: (r) => trunc(`${r.firstName} ${r.lastName}`) },
        { cell: (r) => r.designation ?? "N/A" },
        { cell: (r) => r.phone },
        { cell: (r) => r.email },
        { cell: (r) => status(r.isActive) },
      ],
    },
  },

  // ---------------- Customer reviews ----------------
  {
    key: "review",
    base: "/admin/customer/review",
    table: t.reviews,
    views: { index: "review/index", create: "review/create", edit: "review/edit" },
    rules: {
      name: "required|string|max:255",
      designation: "required|string|max:255",
      institution_name: "nullable|string|max:255",
      message: "required|string",
      image: "nullable|image",
    },
    uploads: { image: { folder: "review", cdn: "cdnPath" } },
    name: "Review",
    list: {
      orderBy: [desc(t.reviews.createdAt)],
      cols: [{ cell: num }, { cell: (r) => trunc(r.name) }, { cell: (r) => trunc(r.designation) }, { cell: (r) => limit(r.message) }],
    },
  },

  // ---------------- Settings ----------------
  {
    key: "company",
    base: "/admin/company",
    table: t.companies,
    views: { edit: "company/edit" },
    single: true,
    rules: {
      name: "required|string|max:255",
      about: "nullable|string",
      description: "nullable|string",
      email: "nullable|email|max:255",
      phone: "nullable|string|max:50",
      website: "nullable|url|max:255",
      logo: "nullable|image|mimes:jpeg,png,jpg,gif,webp",
      footer_logo: "nullable|image|mimes:jpeg,png,jpg,gif,webp",
      address_line_1: "nullable|string",
      address_line_2: "nullable|string",
      city: "nullable|string|max:255",
      state: "nullable|string|max:255",
      postcode: "nullable|string|max:20",
      latitude: "nullable|numeric",
      longitude: "nullable|numeric",
      abn: "nullable|string|max:20",
      founded_year: `nullable|integer|min:1800|max:${new Date().getFullYear()}`,
      facebook_link: "nullable|url|max:255",
      linkedin_link: "nullable|url|max:255",
      instagram_link: "nullable|url|max:255",
      youtube_link: "nullable|url|max:255",
    },
    uploads: { logo: { folder: "logo" }, footer_logo: { folder: "logo" } },
    name: "Company information",
  },

  // ---------------- Property group (simple lists) ----------------
  {
    key: "category",
    base: "/admin/categories",
    table: t.categories,
    views: { index: "category/index", create: "category/create", edit: "category/edit" },
    rules: { name: "required|string|max:255", sort_order: "nullable|integer|min:0", is_active: "nullable|boolean" },
    unique: ["name"],
    slugFrom: "name",
    name: "Category",
    list: {
      orderBy: [asc(t.categories.sortOrder)],
      cols: [{ cell: num }, { cell: (r) => trunc(r.name) }, { cls: "align-middle text-center", cell: (r) => r.sortOrder }, { cell: (r) => status(r.isActive) }],
    },
  },
  {
    key: "type",
    base: "/admin/types",
    table: t.types,
    views: { index: "type/index", create: "type/create", edit: "type/edit" },
    rules: { name: "required|string|max:255", category_id: "required|exists:categories,id", sort_order: "nullable|integer|min:0", is_active: "nullable|boolean" },
    unique: ["name"],
    slugFrom: "name",
    options: { category_id: "categories" },
    name: "Property type",
    perPage: 15,
    list: {
      select: { category: t.categories.name },
      leftJoin: [t.categories, sql`${t.categories.id} = ${t.types.categoryId}`],
      orderBy: [asc(t.types.sortOrder)],
      cols: [
        { cell: num },
        { cell: (r) => trunc(r.name) },
        { cell: (r) => trunc(r.category ?? "N/A") },
        { cls: "align-middle text-center", cell: (r) => r.sortOrder },
        { cell: (r) => status(r.isActive) },
      ],
    },
  },
  {
    key: "amenity",
    base: "/admin/amenity",
    table: t.amenities,
    views: { index: "amenity/index", create: "amenity/create", edit: "amenity/edit" },
    rules: { name: "required|string|max:255", icon: "nullable|string|max:255", sort_order: "nullable|integer|min:0", is_active: "nullable|boolean" },
    unique: ["name"],
    name: "Amenity",
    list: {
      orderBy: [asc(t.amenities.sortOrder)],
      cols: [{ cell: num }, { cell: (r) => trunc(r.name) }, { cls: "align-middle text-center", cell: (r) => r.sortOrder }, { cell: (r) => status(r.isActive) }],
    },
  },
  {
    key: "suburb",
    base: "/admin/suburb",
    table: t.suburbs,
    views: { index: "suburb/index", create: "suburb/create", edit: "suburb/edit" },
    rules: {
      name: "required|string|max:255",
      city: "nullable|string|max:255",
      state_code: "required|string|max:3",
      state_name: "required|string|max:255",
      postcode: "required|string|max:4",
      latitude: "nullable|numeric|between:-90,90",
      longitude: "nullable|numeric|between:-180,180",
    },
    name: "Suburb",
    list: {
      orderBy: [asc(t.suburbs.name)],
      cols: [
        { cell: num },
        { cell: (r) => trunc(r.name) },
        { cell: (r) => r.city },
        { cell: (r) => r.stateName },
        { cell: (r) => r.stateCode },
        { cell: (r) => r.postcode },
      ],
    },
  },
  // ---------------- Properties (Batch 8) ----------------
  {
    key: "property",
    base: "/admin/property",
    table: t.properties,
    views: { index: "property/index", create: "property/create", edit: "property/show" },
    richtext: ["description"],
    rules: {
      title: "required|string|max:255",
      description: "required|string",
      category_id: "required|exists:categories,id",
      type_id: "required|exists:types,id",
      listing_type: "required|in:sale,rent",
      status: "required|in:available,sold,rented",
      price: "required|numeric|min:0",
      price_label: "nullable|string|max:255",
      rental_period: "nullable|in:weekly,monthly,yearly",
      address: "required|string",
      suburb_id: "required|exists:suburbs,id",
      latitude: "required|numeric|between:-90,90",
      longitude: "required|numeric|between:-180,180",
      bedrooms: "nullable|integer|min:0",
      bathrooms: "nullable|integer|min:0",
      garages: "nullable|integer|min:0",
      land_area: "nullable|numeric|min:0",
      building_area: "nullable|numeric|min:0",
      land_area_unit: "nullable|string|max:20",
      building_area_unit: "nullable|string|max:20",
      image: "required|image|mimes:jpeg,png,jpg,gif,webp",
      is_active: "nullable|boolean",
      is_featured: "nullable|boolean",
    },
    imageOptionalOnEdit: true,
    notColumns: ["is_featured"],
    uploads: { image: { folder: "property", path: "featuredImagePath", cdn: "featuredImageCdn" } },
    options: { category_id: "categories", type_id: "types", suburb_id: "suburbs" },
    name: "Property",
    list: {
      orderBy: [desc(t.properties.id)],
      actions: "view",
      cols: [
        { cell: num },
        { cell: (r) => thumb(r.featuredImagePath, r.featuredImageCdn, "property") },
        { cell: (r) => trunc(r.title) },
        { cls: "align-middle text-uppercase", cell: (r) => r.listingType ?? "-" },
        { cell: (r) => <span>${Number(r.price ?? 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span> },
        {
          cell: (r) =>
            r.status === "available" ? (
              <span className="badge bg-success">Available</span>
            ) : r.status === "sold" ? (
              <span className="badge bg-danger">Sold</span>
            ) : (
              <span className="badge bg-warning">Rented</span>
            ),
        },
        { cell: (r) => (r.isVaultRe ? <span className="badge bg-primary">VaultRE</span> : <span className="badge bg-secondary">Admin</span>) },
      ],
    },
  },
  schedule("inspection-times", "/admin/inspection-times", "inspection-time", t.inspectionTimes, "Inspection time", {
    property_id: "required|exists:properties,id",
    starts_at: "required|date",
    ends_at: "required|date|after_or_equal:starts_at",
    is_active: "nullable|boolean",
  }),
  schedule("auction-times", "/admin/auction-times", "auction-time", t.auctionTimes, "Auction time", {
    property_id: "required|exists:properties,id",
    auction_at: "required|date",
    venue: "required|string|max:255",
    is_active: "nullable|boolean",
  }),
  banner("listing-banner", "/admin/listing/banner", "property/banner-edit", "property_listing_banner", "property"),
  banner("appraisal-banner", "/admin/appraisal-request/banner", "appraisal-request/banner-edit", "appraisal_request_banner", "appraisal-request"),
  banner("maintenance-banner", "/admin/maintenance-request/banner", "maintenance-request/banner-edit", "maintenance_request_banner", "maintenance-request"),
];

export const byKey = (key) => RESOURCES.find((r) => r.key === key);

/** "/admin/home/hero-slider/3/edit" → { res, mode: "edit", id: 3 } */
export function resolveAdminPath(path) {
  for (const res of [...RESOURCES].sort((a, b) => b.base.length - a.base.length)) {
    if (path === res.base) return { res, mode: res.single ? "single" : "index" };
    if (!path.startsWith(res.base + "/")) continue;
    const rest = path.slice(res.base.length + 1).split("/");
    if (res.single) continue;
    if (rest.length === 1 && rest[0] === "create") return { res, mode: "create" };
    if (rest.length === 2 && rest[1] === "edit" && /^\d+$/.test(rest[0])) return { res, mode: "edit", id: Number(rest[0]) };
  }
  return null;
}

/** options for <select> fields */
export const OPTION_SOURCES = {
  properties: { table: t.properties, label: t.properties.title, order: [asc(t.properties.title)] },
  types: { table: t.types, label: t.types.name, order: [asc(t.types.sortOrder)], parent: t.types.categoryId },
  suburbs: {
    table: t.suburbs,
    label: sql`${t.suburbs.name} || ' ' || coalesce(${t.suburbs.stateCode}, '') || ' ' || coalesce(${t.suburbs.postcode}, '')`,
    order: [asc(t.suburbs.name)],
  },
  designations: { table: t.designations, label: t.designations.title, order: [asc(t.designations.sortOrder)], where: t.designations.isActive },
  categories: { table: t.categories, label: t.categories.name, order: [asc(t.categories.sortOrder)] },
};
