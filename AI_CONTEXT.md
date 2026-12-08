# AI_CONTEXT.md — KB Realty (kbrealty.com.au) rebuild: Laravel → Next.js

> **For any AI assistant:** this file is the single source of truth for this project. Read all of it before writing code.
> The owner attaches it (with `START-HERE.md` and a zip of the project) at the start of every new chat.
> **Never guess what an existing file contains** — ask for it.

Last updated: **8 Dec 2026** — Batch 12c (3D tours: website). Before: Batch 12b (admin tab), Batch 12a (3D tours: storage foundation). Before: Batch 11 (uploads on Vercel, performance), Batch 10 (VaultRE sync + API log). Before: Batch 9 (requests inbox), Batch 8 (admin properties), Batch 7 (admin content pages), Batch 6 (admin login, roles, admin frame, dashboard, users). Before: Batch 5 (other public pages + forms), Batch 4 (property details), Batch 3 (listings + search), Batch 2 (layout + home page), Batch 1 (foundation: schema, Neon, MySQL import).

---

## 0. Quick facts

| Item | Value |
| --- | --- |
| Product | Public website + admin panel of **Kieler Brown Realty** (kbrealty.com.au), Melton VIC, Australia. |
| Old site | Laravel 13 / PHP 8.4 / MariaDB on GoDaddy cPanel (`public_html/kbrealty.com.au`, database `kieler_brown`). |
| Goal | **Same design and features**, rebuilt in Next.js; Lighthouse performance / SEO / best practices / accessibility as close to 100 as possible. |
| Stack | Next.js **16.4.6 (pinned)** App Router · React **19.3.1** · **JavaScript only** (no TypeScript) · Drizzle ORM **0.45.4** + `@neondatabase/serverless` (HTTP driver) · Neon Postgres · zod v4. Styling = the old theme's own CSS (Bootstrap 5 + `main.css`), not Tailwind. |
| Hosting | Not decided (owner: "decide later"). Code must run on **Vercel** and on **Cloudflare (OpenNext)**. Note told to owner: Vercel Hobby is for non-commercial use only; a business site needs Pro, or Cloudflare's free plan. |
| Owner's machine | Windows, PowerShell, Node 24. Project folder to be chosen by owner (suggested `D:\projects\kbrealty`). |
| Timezone of data | **Australia/Melbourne** wall-clock, stored without zone (see §4). |

## 1. How the owner wants to work

1. **Batches.** One batch at a time, fully working, then stop.
2. Deliver **files to paste** (every file starts with a comment giving its path) — or write straight into the project folder when the desktop app has it connected. Say NEW or REPLACES for each file.
3. **Full files**, not snippets.
4. End every batch with **numbered setup steps** (installs, `npm run db:push`, env vars, restart dev).
5. **Short, plain explanations.** The owner is not a full-time developer.
6. Add a row to the **Progress log (§8)** after each batch.

## 2. Golden rules

1. JavaScript only (`.js` / `.jsx` / `.mjs`).
2. **Keep the design exactly — pixel-perfect**: same HTML structure and CSS classes as the Blade views, same theme CSS.
   This includes the **admin panel**: same markup as the old admin Blade views, old `public/admin/css` unchanged, Font
   Awesome **6.4.0** icons (`fa6-solid` package). Check new admin screens against the old Blade rendered with the old
   CSS (pixel diff) — the owner rejected an admin that only "looked similar". New admin screens (no old version) reuse the
   old pages' markup (`components/admin/ui.jsx`, `form.jsx`). Improve only what
   hurts performance or accessibility (alt texts, labels, contrast, heading order, image sizes, lazy loading, no render-blocking jQuery).
3. Server Components by default; `"use client"` only where needed (sliders, search bar, maps, forms). Never import
   `src/db/**` in a client file.
4. Every form action validates with zod (same rules as Laravel, incl. the Australian phone regex) and checks reCAPTCHA v2.
5. Keep URLs identical to the old site (SEO): see §5.
6. Keep `npm run build` green.

## 3. Run the project

```bash
npm install
copy .env.example .env.local        # fill in DATABASE_URL (+ reCAPTCHA / VaultRE keys from the old .env)
npm run db:push                     # creates all tables in Neon from src/db/schema.js
npm run db:import -- D:\Downloads\kieler_brown.sql          # dry run: shows what it found
npm run db:import -- D:\Downloads\kieler_brown.sql --yes    # empties the tables in Neon and imports
npm run dev                         # http://localhost:3000  — /api/health shows row counts. Rebuilds the trimmed CSS
                                    # whenever a file in src/ or theme/ changes (scripts/dev.mjs)
npm run admin:password -- you@example.com   # new admin password (or new Super Admin), asked twice, hidden
npm run build
```

## 4. Tech notes

- **Next 16:** `params` / `searchParams` are Promises (`const { slug } = await params`).
- **Drizzle casing:** `casing: "snake_case"` in both `drizzle.config.js` and `src/db/index.js`. JS names are camelCase, DB names
  snake_case. **Columns with a digit need an explicit name** (`addressLine1: text("address_line_1")`, `image1Path`), because
  the automatic mapping gives `address_line1`. (A bug caught by the import test.)
- **`db` is lazy** (Proxy in `src/db/index.js`): connects on first use, so builds work without `DATABASE_URL`.
- **Dates:** `timestamp` without time zone, `mode: "string"` ("2026-03-03 10:00:00" = Melbourne time, as the old site stored
  it). Never `new Date(str)` on these on the server (Vercel runs in UTC). Format with string parts or `Intl` with
  `timeZone: "Australia/Melbourne"` only for real instants (`now()`).
- **Search:** MySQL FULLTEXT replaced by generated `tsvector` columns + GIN indexes:
  `properties.search` (english; title A, address B, description C) → `search @@ websearch_to_tsquery('english', q)`, rank with
  `ts_rank`; `suburbs.search` ('simple') → prefix search `to_tsquery('simple', 'word:*')` (old: `MATCH … AGAINST('q*' IN BOOLEAN MODE)`).
- **Images:** DB rows have both `*_path` (old local file, `uploads/<folder>/<uuid>.<ext>`) and `*_cdn` (full URL:
  `https://propertyphotos.vaultre.com.au/...` for VaultRE listings, `https://img.kielerbrown.com.au/...` for admin uploads;
  some old rows have a relative cdn like `/logo/<uuid>.png`). The old `public/uploads` (283 MB, 557 property files) is
  saved; where it will live on the new host is decided in the media batch.
- **Import** (`scripts/import-mysql.mjs` + `scripts/lib/mysql-dump.mjs`): parses phpMyAdmin / mysqldump SQL without MySQL;
  types come from Neon's `information_schema` (0/1 → boolean, zero dates → null, "" → null for numbers / enums), rows
  linking to missing parents are emptied or skipped, sequences reset. Laravel tables (cache, jobs, sessions, migrations…)
  skipped. Tested on the real dump (in-memory Postgres) and a tricky sample (escapes, emoji, orphans, renamed columns).
- **Theme CSS pipeline (Batch 2):** the old CSS files live in `/theme` (bootstrap.min, nice-select, mobile, sidebar,
  main — NOT aos, fontawesome, owl, slick, swiper, magnific). `npm run assets` (runs before dev and build) →
  `scripts/build-css.mjs` concatenates them, removes the Google-Fonts @import, rewrites `url(../img/…)` to
  `/website/assets/img/…`, rewrites `span.submenu-button` → `.submenu-button`, and **PurgeCSS** keeps only selectors whose
  class names appear in `src/**/*.{js,jsx}` (854 KB → ~93 KB, ~14 KB gzip) → `src/styles/theme.css` (generated, gitignored).
  **A class that is only added by JavaScript must be in SAFELIST** in build-css.mjs or written as a literal string in a .jsx.
  **Batch 11b:** `inlineCss` is now **false** — Next 16 copied the inlined CSS 3× into every page (758 KB HTML, 450 ms
  JS busy). site.css is appended into theme.css by build-css (`append`), so the website loads one cached CSS file.
  `scripts/build-media.mjs` → `src/lib/media-sizes.json` (width/height of every file in public/uploads + theme img, for next/image).
- **No jQuery.** `components/layout/site-behaviors.jsx` (client, ~3 KB) does: sticky header (`.header-area.sticky`), search
  pop-up (`.header-search-form-wrapper.open`, Esc), mobile sidebar (`.mobile-menu-active`) + sub-menus (`.open-sub`), AOS
  (`[data-aos]` → `.aos-animate` via IntersectionObserver; only when `html.aos-on`), `.text-anime-style-3` (splits letters
  into `.ta-word > .ta-char`, aria-label on the heading, `.ta-ready` → `.ta-play`), `.reveal` (→ `.is-revealed`, CSS keyframes)
  and `.counter` count-up. An inline script in `<head>` (layout.jsx) adds `js-anim` (+ `aos-on` on non-phones) unless the
  visitor prefers reduced motion — content is never hidden without JS. Sliders: `home/hero-slider.jsx` (fade, 2 s + 1.5 s,
  arrows only with 2+ slides), `ui/testimonial-slider.jsx` (5 s, swipe, pauses on hover/focus). Dropdowns:
  `ui/nice-select.jsx` = same markup as the plugin + ARIA select-only combobox + hidden input. Suburb box: `ui/search-bar.jsx`
  (combobox; GET `/search-locations?query=`, `/location-search-by-id?id=`; Enter picks the first result like the old site).
- **Icons:** `ui/icon.jsx` renders Font Awesome icons as inline SVG from `@fortawesome/free-*-svg-icons` (no icon font);
  `ui/svg.jsx` has the theme's inline Remix icons (`<Svg name="phone|mail|pin|search|close|arrow|menu|globe" />`),
  `BtnArrows` and `ThemeBtn` (the `.theme-btn1` with two arrows).
- **Images:** `lib/media.js` `media(path, cdn)` → `{ src, width, height }`: local `/uploads/...` when the file is shipped
  (all non-property uploads, 31 files / 14 MB in `public/uploads`), else the full `*_cdn` URL (VaultRE property photos).
  Always render with `next/image`. Hero image `priority` + `fetchPriority="high"`.
- **Accessibility choices:** decorative `h5` "eyebrow" labels keep the tag (theme CSS) but get `role="presentation"` (heading
  order); old `<div>` toggles are `<button>`s (reset with zero-specificity `:where()` in site.css); dropdowns open on
  `:focus-within`; skip link; visible focus outline. **Open question for the owner:** the brand gold (#C6A96B / #AD8844)
  with white text fails WCAG contrast (Lighthouse accessibility 96–97, not 100). Darkening is the owner's call.
- **Listings (Batch 3):** `lib/queries/listings.js` (`listing`, `filterSearch`, `textSearch`, `recentlySold`,
  `getCategoryBySlug` (cached), `pageNumber`, PAGE_SIZE 6 / SOLD_PAGE_SIZE 12). Same rules as the old controllers:
  /property-list, /buy/[category], /rent/[category] show **every** property (any status) of that listing type;
  filter + text search show only available + active. Text search = `properties.search @@ to_tsquery('english', 'w1 & w2:*')`
  ordered by `ts_rank`. `/property-filter-search` without a valid listing_type and `/property-text-search` without q →
  redirect to /property-list (old site: back with errors); other invalid filter values are ignored. Search result pages are
  `noindex, follow`. Page numbers: `ui/pagination.jsx` (old custom.blade.php rule; keeps the filters in every link).
  Layout: `listing/listing-page.jsx` (`ListingPage`, `SoldListingPage`, `ListingBanner` — banner from settings
  `property_listing_banner_path` / `_title`, none in the current data → grey band). Cards carry `data-lat/-lng/-title`.
- **Map:** `listing/property-map.jsx` — Leaflet 1.9.4 (npm, imported only when the map is within 300 px of the screen) +
  OpenStreetMap tiles; marker images in `public/website/assets/img/map/` (blue / red 2x from leaflet-color-markers, shadow
  from leaflet). Behaviour copied from the old page: card hover → red marker + popup + pan, card click → zoom 15, marker click →
  scroll to card + `.active` glow, Ctrl+wheel zoom with "Use Ctrl + Scroll to zoom" hint, phones: two fingers. A small
  "© OpenStreetMap" credit is shown (the old site hid it; OSM's tile policy requires it).
- **404:** `app/not-found.jsx` (banner + links).
- **Property details (Batch 4):** `app/property/[slug]/page.jsx` + `lib/queries/property.js` (`getPropertyBySlug`, cached:
  property + type name + suburb + images split by type + amenities + agents (employee_property) + inspection / auction
  times from today 00:00 Melbourne). 404 when missing or inactive. `revalidate 600`. Metadata (description from the text,
  OG image = first photo) + **JSON-LD RealEstateListing**. Carousels: `ui/owl-carousel.jsx` (same Owl markup; banner
  `.img2-carousel` 1 per view + nav + dots, 5 s; extra photos `.property-details-slider` 1/2/3 per view, margin 30).
  Description HTML → `lib/sanitize.js` `descriptionHtml()` (allow-list of simple tags, attributes stripped, safe links only,
  stray `<` escaped; plain text → <p>/<br> like the old page). Amenity icons stored as FA classes → `lib/fa-lookup.js`
  (server only, unknown → no icon; current data has junk names like "fas fa-Modern Kitchen"). Video:
  `property/video-block.jsx` (YouTube thumbnail → IFrame API on click, "Watch on YouTube" when embedding is blocked;
  Facebook iframe; uploaded files only once they live on a full URL — media batch). Map = Google Maps embed iframe (lazy).
  `property/interactive.jsx`: `Rotate360`, `FloorPlans` (accordion), `AgentSlider` (4 s). Times: `lib/dates.js`
  (`dayMonth` 'jS M', `weekday`, `time12`, `melbourneToday`, `melbourneNow`, `isoLocal`) — string based, no TZ shifts.
- **Enquiry form:** `property/inquiry-form.jsx` (client, `useActionState`, floating labels, red borders like the old JS,
  focus first bad field, keeps values after an error) → server action `app/property/[slug]/actions.js` `sendInquiry(slug)`:
  zod (old Laravel rules, `lib/forms.js` AU_PHONE), property must be available + active, `lib/recaptcha.js`
  `verifyRecaptcha` (Google siteverify; "Captcha is not configured" when RECAPTCHA_SECRET_KEY is empty), insert into
  property_inquiries with ip / user agent / Melbourne time. `ui/recaptcha.jsx` loads Google's script only when the form is
  near the screen or focused (explicit render, scales on narrow phones). **No e-mail notification** (old site had none).
- **Route groups (Batch 6):** website pages live in `src/app/(site)/` (no URL change) with `(site)/layout.jsx` →
  `components/layout/site-chrome.jsx` (header, footer, CTA, website CSS). The root `app/layout.jsx` only has
  <html>/<body>/font/metadata, so the admin doesn't load website CSS. `app/not-found.jsx` draws the site chrome itself;
  `(site)/not-found.jsx` is for notFound() inside the site. Both use `components/pages/not-found-content.jsx`.
- **Gold colours = exactly the old site (owner, 1 Dec):** the Batch 6 deeper gold was reverted — buttons #AD8844,
  stickers / radios #C6A96B, as on the PHP site. Accessibility is 96 (not 100) only because of white-on-gold contrast;
  the owner chose the identical look.
- **Admin login (Batch 6):** `/kb-admin` (old design, pixel-identical) → server action `app/kb-admin/actions.js`. Old
  bcrypt `$2y$` hashes work with bcryptjs. Sessions: `lib/auth/session.js` — random token in http-only cookie `kb_admin`,
  SHA-256 in `admin_sessions`; 12 h idle, 30 days max; `getCurrentUser()`, `requireUser(minRole)` for pages (redirects to
  login / `dashboard?denied=1`), `authorize(minRole)` for actions (returns `{user}` or `{error}`) — **every admin page and
  action must call one of them** (layouts don't re-run between pages). Lock: `lib/auth/throttle.js` + table
  `admin_login_attempts` (5 tries/min per email+IP, 20/min per IP, Laravel messages). `src/proxy.js` (Next 16 "middleware")
  only checks the cookie exists. Admin + login send `X-Robots-Tag: noindex` and `no-store`.
- **Roles:** `lib/auth/roles.js`: viewer = look only (old site: dashboard only), admin = edit everything, super_admin = also
  Admin Users. `hasRole(role, min)`.
- **Admin frame:** `app/admin/layout.jsx` → `components/admin/admin-shell.jsx` (old sidebar.blade.php + topnav.blade.php
  markup, behaviour of old admin/js/script.js). Menu: `lib/admin/menu.js` (old order; new: Contact Messages, Settings →
  Admin Users). Pages not built yet → `app/admin/[...slug]/page.jsx` "arrives in Batch N". Avatar = initials (old used a
  random stock photo from pravatar.cc).
- **Admin CSS:** `scripts/build-css.mjs` builds two files: theme.css (website, scans src except admin dirs) and
  `src/styles/admin.css` (theme/admin/bootstrap.min.css 5.3.0 + theme/admin/style.css, scans src/app/admin,
  src/app/kb-admin, src/components/admin). `src/styles/admin-ui.css`: only the old login page's inline styles + SVG icon
  sizing. Classes built from variables need the admin SAFELIST.
- **Admin UI kit:** `components/admin/ui.jsx` (AdminPage = `p-2 p-md-4` + `fs-3` title, Card with `border-warning border-3`
  header, Notice `?ok=created|saved|deleted`, AddButton, EditLink, StatusBadge, When), `form.jsx` (AdminForm: old
  validation box + `div.mb-3` fields + `hr.my-4` + Save/Cancel; Field types text/email/password/number/date/textarea/select/
  switch; Row + `col` for two columns; actions return `{ok,message}` or `{ok:false,errors,values}`), `delete-button.jsx`
  ("Are you sure?"), `alerts.jsx`. Validation helpers `lib/admin/validate.js`.
- **Admin pages engine (Batch 7):** the old Blade forms are parsed once by `scripts/dev-tools/blade-specs.py` (needs the
  old `resources/views/admin`, Python + bs4) into `src/lib/admin/specs.json` (titles, tips box, every field's label /
  placeholder / row / column / help, button texts, list headers, empty texts). `src/lib/admin/resources.jsx` lists every
  page: table, old validation rules (`lib/admin/rules.js` = Laravel rules + messages), upload folders, list cells.
  `app/admin/[...slug]/page.jsx` routes `/admin/<base>`, `/create`, `/<id>/edit` → `components/admin/resource-pages.jsx`
  (server) + `spec-form.jsx` (client: drop zone, preview, TinyMCE from `public/admin/js/tinymce`). Save / delete:
  `lib/actions/admin/resource.js` (unique / exists checks, replaced pictures deleted, `revalidatePath("/", "layout")`).
  Banner pages save to settings `<prefix>_title/_path/_cdn`; Selling / Leasing / offices save JSON settings
  (`page_selling_with_kb`, `page_leasing_with_kb`, `maintenance_offices`). Pixel check: every Add page vs old Blade ≤ 3 px.
  Admin CSS scans `src/lib/admin` (incl. specs.json) too.
- **Properties admin (Batch 8):** list + Add use the engine (`resources.jsx` key `property`: rules from the old
  controller, `richtext: ["description"]`, types filtered by category, `is_featured` → featured_properties, unique slug
  like the old model). `/admin/property/<id>` = `components/admin/property-show.jsx` + `property-tabs.jsx` +
  `property-forms.jsx` (old show.blade.php tabs: Details / Employees / Amenities / Images / Video / Delete), actions in
  `lib/actions/admin/property.js`. Map picker `components/admin/map-picker.jsx` (Leaflet + Nominatim search, like the old
  page). Videos: `storage.saveVideo` (mp4/webm/mov/avi/mpeg/mkv, ≤ 50 MB; server-action limit raised to 50 MB in
  next.config — on Vercel a request can't exceed 4.5 MB, so big videos need direct-to-bucket upload, Launch batch).
  Inspection / auction times = engine (`date`, `after_or_equal` rules). `media()` keeps new local property uploads.
- **Requests inbox (Batch 9):** `lib/admin/inbox.jsx` (one config per inbox: table, search columns, filters, list cells,
  details fields, old texts), `components/admin/inbox-pages.jsx` (list with search / Status / Read filters + details page:
  information, meta, status + notes form, read / unread, delete), `inbox-controls.jsx`, actions `lib/actions/admin/inbox.js`.
  Routes `/admin/property-inquiry|appraisal-request|maintenance-request|contact-messages[/<id>]` in the catch-all.
  Opening a request marks it read (old show()); "Mark as Unread" on the details page goes back to the list (the old page
  re-marked it read at once). List tops + filters pixel-identical to the old Blade.
- **VaultRE sync (Batch 10):** `lib/vaultre/sync.js` = port of the old app/Services/VaultRe (same 8 endpoints, paging
  via `urls.next`, 3 retries, create / update when VaultRE "modified" changed / skip, firstOrCreate of category, type,
  suburb, agents by email, auction (stored as Melbourne time), video links, new available listings → featured, old
  messages in vault_re_sync_logs). Photos are **linked** (image_cdn = VaultRE URL, image_path null) instead of downloaded.
  Overlap lock: settings key `vaultre_sync_lock` (15 min). Trigger: `GET /api/cron/vaultre` with
  `Authorization: Bearer <CRON_SECRET>` or `?secret=` (`maxDuration` 300). `vercel.json` cron = daily (Vercel Hobby
  allows daily only) → every 30 min via cron-job.org (free). By hand: `npm run vaultre:sync`. Admin → API Log =
  `components/admin/api-log.jsx` (last 15, synced_at UTC → Melbourne, pixel-identical header). Uploaded videos stored
  locally (`/uploads/property/videos/…`) now also play on the website.
- **Performance (Batch 11b):** mobile Lighthouse (local, simulated slow 4G) 92–99 on all page types, accessibility /
  SEO 100. Done: CSS not inlined + one file; `ListingBanner` in its own file (`components/listing/listing-banner.jsx`)
  so Leaflet CSS only loads on map pages; favicon 915 px / 32 KB → 64 px / 2.4 KB. Left on purpose: Next's own
  polyfill chunk (can't remove), banner image quality (would soften photos). Final check on the live Vercel address.
- **Uploads on Vercel (Batch 11a):** storage driver `blob` = **Vercel Blob** (free on Hobby, no card: 1 GB, 10 GB
  transfer/month; env `STORAGE_DRIVER=blob` + `BLOB_READ_WRITE_TOKEN`, added by Vercel when the Blob store is created).
  Cloudflare R2 dropped: it needs a card. Photos: the browser shrinks any photo > 3.5 MB (`lib/client/shrink.js`, PNG →
  JPEG → smaller sizes) and the Images tab sends one photo per request, so nothing hits Vercel's 4.5 MB request limit.
  Videos: browser → Vercel Blob directly (`@vercel/blob/client` upload, multipart over 20 MB, progress %), permission
  from `/api/admin/blob-upload` (admin session + `property/videos/<uuid>.<ext>` + video types + ≤ 2 GB), then
  `attachVideo` saves it. Tested with a mock Blob API (`VERCEL_BLOB_API_URL`).
- **Uploads (ready for Batches 7–8):** `lib/storage.js` `checkImage(file)`, `saveUpload(file, folder)` →
  `{path, cdn, width, height}`, `deleteUpload(path)` (only files it created). `STORAGE_DRIVER=local` (public/uploads, dev
  only) or `s3` (Cloudflare R2 / any S3; env S3_*). File names `<uuid>_<w>x<h>.<ext>`; `media()` reads the size from the name.
- **3D tours (Batch 12, new feature — no old version):** each property can have several 3D tabs ("Whole house",
  "Ground floor", "First floor"…). Table `property_models` (title, model_path = key in the bucket
  `property/<id>/<uuid>.glb`, model_cdn = public URL, file_size, camera_orbit / camera_target (optional
  model-viewer start view), credit (licence line, e.g. CC BY furniture), sort_order, is_active). Files live in
  **Supabase Storage** (free: 1 GB, 5 GB + 5 GB cached egress/month, 50 MB per file) — photos/videos stay on Vercel Blob.
  `src/lib/model-storage.js` (server only, plain fetch to the Storage REST API, no package): `createModelUpload(key)`
  → one-time signed upload URL (browser PUTs straight to Supabase, so Vercel's 4.5 MB limit doesn't apply),
  `checkUploadedModel(key)` (Range GET of the public URL, checks "glTF" magic, size from the GLB header; deletes
  non-models), `deleteModel(key)`, `modelPublicUrl`, `newModelKey`, `isModelKey`, `keepAlive()` (the VaultRE cron
  pings the bucket so the free project isn't paused after 7 idle days). Env `SUPABASE_URL`, `SUPABASE_SECRET_KEY`
  (secret / service_role — server only), `SUPABASE_MODELS_BUCKET` (default kb-models). `npm run model:setup` creates
  the public bucket (50 MB, MIME model/gltf-binary + application/octet-stream) and tests sign → PUT → public read →
  delete. `npm run model:optimize -- file.glb` (devDependency @gltf-transform/cli 4.5.1): meshopt + WebP textures
  ≤ 2048 px, **`--palette false`** (palette merge recoloured the garage door in testing) → `<name>.web.glb`, ~3.5×
  smaller (16 Featherbrook: 11.5 → 3.3 MB, renders identical). Viewer (Batch 12c): Google `<model-viewer>` from npm,
  imported only after the visitor clicks, so Lighthouse is unchanged; meshopt needs
  `meshoptDecoderLocation` set (model-viewer uses its bundled decoder once that script URL loads).
  **Supabase keys:** new `sb_secret_…` keys go in the `apikey` header ONLY (as Bearer they fail with "Invalid Compact
  JWS"); legacy service_role JWTs get apikey + Bearer — `auth()` in model-storage.js and model-setup.mjs. Owner uses an
  sb_secret key; `npm run model:setup` passed on his real project (8 Dec).
  **Admin (12b):** property page tab "3D Tour" (`property-tabs.jsx` key `models`, icon faCube) →
  `components/admin/model-forms.jsx` (`ModelsPane`: add form = .glb file + title + credit + start angle + look-at point;
  browser checks .glb / ≤ 50 MB / "glTF" magic → `modelUploadTarget` (zod) → XHR PUT with % bar → `attachModel`
  (server re-checks the file; appended at the end). Each tab = card with the same fields + "Show this tab on the
  website" switch, Save, ↑ / ↓, Delete (confirm). Messages `?ok=model-added|model-saved|model-deleted` open the tab.
  Actions `lib/actions/admin/models.js` (admin role; viewer read-only). Camera fields validated against model-viewer
  syntax (orbit "<angle> <angle> <distance>", target "<x> <y> <z>", "auto" allowed). Deleting a property also deletes
  its model files (`property.js` deleteProperty). Tested in a browser against a Supabase mock: errors, 3 uploads, reorder,
  edit error keeps typed values, hide, delete.
  **Website (12c):** `lib/queries/property.js` adds `models3d` (active tabs, sort order: id, title, src, orbit, target,
  credit). Property page: section "Explore in 3D" (`div.bg1` + h3, after Play Video, before Map) →
  `components/property/tour-3d.jsx` (client): ARIA tabs (arrows / Home / End), cover = first banner photo (next/image,
  lazy) + dark "Explore in 3D" button; on click sets `self.ModelViewerElement = { meshoptDecoderLocation:
  "data:text/javascript," }` and `import("@google/model-viewer")` (4.4.0 + peer three 0.183.2, pinned) → one
  `<model-viewer>` (camera-controls, touch-action pan-y, tone-mapping neutral, shadow 0, orbit/target from the tab,
  fov 35deg when an orbit is set) whose src changes per tab; "Loading …" note, error note, fullscreen button, credits
  (unique) under the viewer. Styles: `.tour3d*` at the end of `src/styles/site.css` (dark text / white on #1a1a1a;
  gold only as borders → contrast OK). Checked in a production build: before the click no 3D code or model is
  downloaded (viewer chunk ~1 MB + .glb only after the click); Lighthouse of a property page with and without the 3D
  section identical (local test data). Floor models look best with start angle `-20deg 50deg 26m`, look-at
  `5m 1m -6m` (ground; first floor ~`5m 4m -6m`).
  **iPhone full screen (8 Dec fix):** iOS browsers (all WebKit) have no Fullscreen API for non-video elements, so the
  button falls back to "stretched" mode: `.tour3d-stage.is-full` (position fixed, 100dvh, z-index 10000, safe-area
  insets for the button), `body.tour3d-lock` (no page scroll; also lifts `.properties-details2-area` — theme z-index 1
  — above the fixed mobile header), Esc / same button closes, icon + aria-label switch. Real API still used where it
  exists (Android, desktop, iPad), with `webkit*` prefixes and fullscreenchange tracking.
- **Bug fixed vs the old site:** footer copyright text was #1A1A1A on #1A1A1A (invisible) → white.
- **Price rule:** `lib/format.js` `priceText` = price label, else "$N", else "Contact Agent" (old site showed "$0").
- **Links in the database** point at kbrealty.com.au — `siteLink()` makes them relative.
- **Caching:** pages use ISR (`export const revalidate = 600`); queries in `src/lib/queries/*` (React `cache`).
- **Local testing without Neon:** `DB_DRIVER=pg` in .env.local uses node-postgres (any Postgres).
- **Old theme files** (from `public.zip`): `public/website/assets/{css,js,img,fonts}` (Bootstrap 5, AOS, Swiper, Owl,
  Slick, Magnific Popup, nice-select, GSAP, jQuery 3.7.1, Font Awesome), `public/admin/{css,js}`.

## 5. Routes to rebuild (same URLs)

Public: `/` · `/buy/[category]` · `/rent/[category]` · `/property-list?type=sale|rent` · `/recently-sold` ·
`/property/[slug]` (+ inquiry POST) · `/search-locations?query=` (JSON) · `/location-search-by-id?id=` (JSON) ·
`/property-filter-search?listing_type&suburb_id&type_id&bedrooms&bathrooms` · `/property-text-search?q=` ·
`/inspection-times` · `/auction-times` · `/selling-with-kb` · `/leasing-with-kb` · `/about-us` · `/contact-us` ·
`/request-an-appraisal?type=sale|rent` (+ POST) · `/maintenance-request` (+ POST).
Listing order everywhere: sale → rent → sold → rented, then newest id. Page size 6 (listings), 12 (sold, inspection/auction).
Admin: login at `/kb-admin`, everything under `/admin/...` (roles super_admin / admin / viewer). Old bcrypt hashes ($2y$) kept.

## 6. File map (Batch 1)

```
package.json · next.config.mjs · jsconfig.json · drizzle.config.js · .env.example · .gitignore
AI_CONTEXT.md · START-HERE.md
src/db/schema.js            all tables (see §7)
src/db/index.js             lazy Drizzle + Neon HTTP client (server only)
theme/*.css                 old theme CSS (source for scripts/build-css.mjs)
public/website/assets/img/  theme images · public/uploads/ old uploads (non-property)
src/app/layout.jsx          header, mobile menu, search pop-up, CTA, footer, SiteBehaviors, chat widget (lazyOnload)
src/app/page.jsx            home page (revalidate 600)
src/app/fonts.js            Inter (next/font/local, @fontsource-variable/inter)
src/app/icon.png            favicon (old kbicon.png)
src/app/api/health/route.js GET → { ok, db, counts }
src/app/search-locations/route.js · src/app/location-search-by-id/route.js   suburb JSON for the search bar
src/components/layout/      header.jsx (Header, HeaderSearch, MobileHeader), footer.jsx (Cta, Footer), site-behaviors.jsx
src/components/home/        hero-slider.jsx
src/components/ui/          icon, svg, nice-select, search-bar, property-card, testimonial-slider,
                            sections.jsx (AboutSection, CustomerReview, TeamSection, CommunitySection)
src/lib/                    media.js, format.js, media-sizes.json (generated), queries/site.js, queries/home.js
src/styles/                 theme.css (generated), site.css
scripts/build-css.mjs · scripts/build-media.mjs
src/app/property-list · buy/[category] · rent/[category] · property-filter-search · property-text-search · recently-sold
src/app/not-found.jsx
src/components/listing/     listing-page.jsx, property-map.jsx · src/components/ui/pagination.jsx
src/lib/queries/listings.js
src/app/property/[slug]/page.jsx · actions.js
src/components/property/   video-block.jsx, interactive.jsx, inquiry-form.jsx
src/components/ui/         owl-carousel.jsx, recaptcha.jsx
src/lib/                   queries/property.js, dates.js, forms.js, recaptcha.js, sanitize.js, fa-lookup.js
theme/owlcarousel.min.css  (added to the CSS build)
src/app/inspection-times · auction-times · selling-with-kb · leasing-with-kb · about-us · contact-us
src/app/request-an-appraisal · maintenance-request · sitemap.js · robots.js
src/components/forms/form-kit.jsx   FormShell / Field / Radios (errors under fields, kept values, reCAPTCHA)
src/components/pages/      schedule-page.jsx, info-page.jsx · src/components/ui/accordion.jsx, page-banner.jsx
src/app/(site)/…           all website pages (route group, URLs unchanged) · (site)/layout.jsx · (site)/not-found.jsx
src/components/layout/site-chrome.jsx · src/components/pages/not-found-content.jsx
src/proxy.js               /admin → login page when there's no session cookie
src/app/kb-admin/          page.jsx (login), actions.js (login action)
src/app/admin/             layout.jsx, page.jsx (→ dashboard), dashboard/, account/, users/ (+ new, [id]), [...slug]/ (coming soon)
src/components/admin/      admin-shell, ui, form, alerts, cancel-link, delete-button, login-form, user-form, account-forms
src/lib/auth/              session.js, password.js, roles.js, throttle.js · src/lib/actions/auth.js (logout)
src/lib/actions/admin/     account.js, users.js · src/lib/admin/menu.js, validate.js · src/lib/storage.js
src/lib/queries/admin-dashboard.js · src/styles/admin-ui.css · src/styles/admin.css (generated) · theme/admin/*.css
src/lib/actions/forms.js   server actions: submitAppraisal, submitMaintenance, submitContact
src/lib/queries/pages.js   getSchedule, getAboutData, getFaqs · src/lib/content.js  selling/leasing text + offices (settings override)
scripts/dev.mjs            npm run dev: builds CSS + media, starts next dev, rebuilds CSS on change
scripts/import-mysql.mjs    npm run db:import -- <dump.sql> [--yes]
scripts/lib/mysql-dump.mjs  dump parser
```

## 7. Database

Same tables/columns as MySQL (ids kept): users (+ new `admin_sessions`), hero_sliders, about_sections, property_sell_steps,
footer_ctas, best_featured_items, community_sections, community_items, companies, settings (key/value), mission_visions,
about_us, what_we_offers, faqs, designations, employees (`designation_id` now a real integer FK), reviews, categories, types,
amenities, suburbs, properties (+ `search`), property_images (type: banner_slider | mini_slider | video | 360_view |
floor_plan), employee_property, amenity_property, featured_properties, inspection_times, auction_times, property_inquiries,
appraisal_requests, maintenance_requests, vault_re_sync_logs, **admin_login_attempts** (Batch 6), **contact_messages** (new in Batch 5: the old contact form saved nothing), **property_models** (Batch 12a: 3D tour tabs). Enums: user_role, listing_type, property_status,
rental_period, property_image_type, communication_method, sync_status.

Real data (29 Nov 2026 dump): 12 properties (2 sale, 2 rent available, 8 rented), 181 property images (178 banner, 3 video),
10 employees, 10 designations, 43 amenities, 9 suburbs, 1 category, 1 type, 7 FAQs, 2 reviews, 11 featured, 1 admin user,
403 VaultRE sync logs. Settings keys present: about_us_banner_cdn, about_us_banner_path, contact_us_banner_title.

## 8. Progress log (newest first)

| Date | Change | Next |
| --- | --- | --- |
| 2026-12-08 | **Fix: 3D full screen on iPhone.** iPhones can't put a non-video element in full screen, so the button now stretches the viewer over the whole screen there (scroll locked, same button closes it). Android / desktop unchanged. Files: tour-3d.jsx, site.css. | Launch |
| 2026-12-08 | **Batch 12c: 3D tours — website.** "Explore in 3D" on the property page: one tab per 3D model, photo cover + button, viewer (Google model-viewer) downloads only after the click, fullscreen, credit line. Lighthouse unchanged (same scores with and without the section). New packages `@google/model-viewer` 4.4.0 + `three` 0.183.2 → **`npm install`**. No DB change, no new env. | Launch |
| 2026-12-08 | **Batch 12b: 3D tours — admin.** New "3D Tour" tab on Admin → Properties → (property): upload a .glb straight to Supabase with a % bar, tab title, credit line, optional start view; each tab can be renamed, moved up / down, hidden, deleted. Deleting a property removes its 3D files. Website unchanged. No new packages, no DB change, no new env. | Batch 12c: website "Explore in 3D" |
| 2026-12-08 | **Batch 12a: 3D tours — foundation.** New table `property_models` (one row per 3D tab of a property) → **`npm run db:push`**. 3D files go to **Supabase Storage** (free): `src/lib/model-storage.js` (one-time upload addresses so big files go straight from the browser, file check, delete, keep-awake ping in the VaultRE cron). `npm run model:setup` creates + tests the bucket; `npm run model:optimize` shrinks models ~3.5× (owner's 3 models already optimized: 11.5 / 11.5 / 9.5 MB → 3.3 / 3.3 / 3.0 MB). `/api/health` shows `models3d`. New env: `SUPABASE_URL`, `SUPABASE_SECRET_KEY`, `SUPABASE_MODELS_BUCKET`. New dev package `@gltf-transform/cli` → **`npm install`**. Website and admin look unchanged. | Batch 12b: admin "3D Tour" tab |
| 2026-12-01 | **Gold colours back to the old site's** (buttons #AD8844, stickers #C6A96B). Accessibility 96 (white text on gold), performance unchanged. | Launch |
| 2026-12-01 | **Batch 11b: performance.** Mobile Lighthouse 92–99 (was 81–94) on home, listings, property, about, contact, appraisal, sold, inspection; accessibility 100 and SEO 100 everywhere. Page HTML 758 KB → 286 KB, JavaScript busy time 450 ms → 90 ms, one CSS file, map CSS only on map pages, favicon 32 KB → 2.4 KB. Design unchanged. No new packages. | Launch: GitHub → Vercel → Blob → env → cron-job.org |
| 2026-12-01 | **Batch 11a: uploads that work on Vercel.** Uploaded files go to **Vercel Blob** (free, no card). Videos upload straight from the browser to Blob — any size, like the old site, with a % progress. Big photos are shrunk in the browser; photos upload one by one. Fix: uploaded videos show on the website. New package: `@vercel/blob` → **`npm install`**. | Batch 11b: mobile performance 100, then launch guide |
| 2026-12-01 | **Batch 10: VaultRE sync + API log.** VaultRE listings sync like the old Laravel job (new / changed / unchanged, photos, agents, auction, videos, featured), protected address `/api/cron/vaultre`, `npm run vaultre:sync`, Admin → API Log (same look). Tested against a fake VaultRE API. Fix: videos uploaded on your PC now show on the property page. New env: `CRON_SECRET`. No new packages, no DB change. | Batch 11: launch + 100 performance |
| 2026-12-01 | **Batch 9: requests inbox.** Property inquiries, appraisal requests, maintenance requests and the new contact messages: search, status / read / type filters, 20 per page, details page with status + team notes, mark read / unread, delete — same look as the old admin (filters and headings pixel-identical). Appraisal and maintenance lists have the old "Banner Update" button. No new packages, no DB change. | Batch 10: VaultRE sync + API log |
| 2026-12-01 | **Batch 8: admin properties.** Property list, Add Property (TinyMCE description, map picker with address search, category → type, featured switch), property page with the old tabs (details, employees, amenities, banner / mini / 360° / floor-plan photos, video, delete), inspection times, auction times. Checked against the old Blade pixel by pixel (Add pages ≤ 0.014 %), full create → edit → photos → video → times → delete test; the website updates at once. No new packages, no DB change. | Batch 9: requests inbox |
| 2026-12-01 | **Batch 7: admin content pages.** Hero slider, about section, featured properties, sell steps, best featured, community section + giving priorities, footer CTA, About Us (banner, mission & vision with TinyMCE, about, what we offer), Contact Us (banner, FAQ), designations, employees, customer reviews, company setup, categories, types, amenities, suburbs, listing / appraisal / maintenance banners — built from the old Blade views (pixel diff vs old ≤ 3 px). New editors: Selling with KB, Leasing with KB, maintenance offices. Saving updates the website at once. Viewer = read-only. No new packages, no DB change. | Batch 8: properties, inspection & auction times |
| 2026-12-01 | **Batch 6: admin login, roles, admin frame.** `/kb-admin` login exactly like the old one (old passwords work, 5 tries a minute lock, safe sessions, logout). Admin frame = old sidebar + top bar, checked pixel by pixel against the old Blade + CSS (login 0.00 % different; dashboard: only the real numbers and the initials avatar differ). Dashboard shows real numbers. New: My Profile + Change Password, Admin Users (Super Admin: add / edit / deactivate / delete, can't lock yourself out). Every menu link works (pages of Batches 7–10 show "arrives in Batch N"). Website pages moved into the `(site)` folder (URLs unchanged) so the admin has its own look. Deeper gold for text and buttons → Lighthouse accessibility 100 on all tested pages. Upload helper for later batches (local or Cloudflare R2). New table `admin_login_attempts` → **`npm run db:push`**. New packages: bcryptjs, aws4fetch, fa6-solid (Font Awesome 6.4.0 like the old admin); image-size moved to dependencies → **`npm install`**. | Batch 7: admin content pages |
| 2026-11-30 | **Batch 5: other public pages + forms.** /inspection-times and /auction-times (grouped by day, 12 per page), /about-us (mission, about + accordion, what we offer, team, reviews), /contact-us (form + FAQ accordion), /selling-with-kb and /leasing-with-kb (old text; can be changed later from settings), /request-an-appraisal (`?type=sale\|rent` preselects) and /maintenance-request (date can't be in the past, office list). Forms: same rules and messages as Laravel, errors under each field, typed values kept after an error, reCAPTCHA. New table `contact_messages` → **run `npm run db:push`**. sitemap.xml + robots.txt. Fix for unstyled pages in dev: `npm run dev` now rebuilds the trimmed CSS on every change (scripts/dev.mjs). Empty buttons hidden on About; page banners load first. Crawl: 33 pages, no broken links, no console errors. Lighthouse (local, mobile): about 81, contact 89, appraisal 90, inspection 90, selling 92 performance; 96–100 accessibility (only the gold text contrast left); SEO 100. No new packages. | Batch 6: admin login + roles, media hosting |
| 2026-11-30 | **Batch 4: property details.** `/property/<slug>` like the live page: full-width photo carousel (arrows, dots, swipe, keyboard), sale/rent ribbon, price, features, address, extra-photo slider, description, amenities, YouTube / Facebook / file video, Google map + address table, 360° viewer, floor-plan accordion, agents (slider when several), **Contact Seller form** (same checks + reCAPTCHA, saves to property_inquiries), inspection and auction times. Google's reCAPTCHA and YouTube scripts load only when needed. JSON-LD for Google. Footer copyright made visible. Leaflet copied into the owner's node_modules (he hadn't run npm install). No new packages, no DB change. Lighthouse (local, mobile) property page: 98 / 96 / 96* / 100. | Batch 5: other public pages + forms |
| 2026-11-30 | **Batch 3: listings + search.** /property-list, /buy/residential, /rent/residential, the search bar results (/property-filter-search), the header search results (/property-text-search) and /recently-sold: banner + search bar, "Properties (N)", cards, sticky map with the same card ↔ marker behaviour, page numbers. Same data and order as the live site (checked: 12 properties, 2 pages). Styled 404 page. Fixes from the owner's run: React key warning on the hero, logo LCP warning (`loading="eager"`), `data-scroll-behavior="smooth"`, jsconfig `baseUrl` removed, `priority` → `preload` (Next 16). New package: leaflet 1.9.4. No DB change. Lighthouse (local, mobile) listing page: 94 / 96 / 96* / 100. | Batch 4: property details page |
| 2026-11-30 | **Batch 2: layout + home page.** Header (top bar, menu with dropdowns, search pop-up), mobile menu, CTA band, footer, and the full home page (hero, search bar with suburb autocomplete, about + counters, featured properties, "See how we can help", reviews slider, team, community) — same look as the live site, checked side by side at 1440 px and 390 px. No jQuery: small React parts instead; theme CSS trimmed 854 KB → 93 KB and inlined; Inter self-hosted; Font Awesome as SVG; images via next/image. Local Lighthouse: desktop 100 / 97 / 96* / 100, mobile 84–91 / 96 / 96* / 100 (*console errors only because VaultRE photos can't load in the test sandbox and later-batch pages don't exist yet). New packages: pg, @fortawesome/free-solid-svg-icons, @fortawesome/free-brands-svg-icons, @fontsource-variable/inter; dev: purgecss, image-size. No DB change. | Batch 3: listings + search pages |
| 2026-11-30 | **Batch 1: foundation.** Next.js 16 project, full Drizzle schema of the old database for Neon, search via Postgres full-text, `npm run db:import` copies the phpMyAdmin dump into Neon (tested on the real `kieler_brown.sql`), `/api/health`. Owner supplied `public.zip` (theme + uploads) and `kieler_brown.sql`. | Batch 2: layout (header, mobile menu, footer, CTA, search overlay), theme CSS, home page |

### Batch plan

1. ✅ Foundation (schema, Neon, import)
2. ✅ Layout + home page (hero slider, about, featured properties, sell steps, best featured, community, team, reviews, CTA, footer)
3. ✅ Listings (buy/rent/category, property list, filter search, text search, suburb autocomplete, recently sold, pagination)
4. ✅ Property details (gallery, video, 360, floor plans, map, agents, amenities, inquiry form + reCAPTCHA)
5. ✅ Other pages (inspection & auction times, about, contact + FAQ, selling/leasing with KB, appraisal & maintenance forms, sitemap, robots)
6. ✅ Admin login + roles (`/kb-admin`, super_admin / admin / viewer), admin layout, dashboard, users, upload helper
7. ✅ Admin content pages (home sections, about, contact, FAQs, team, reviews, banners, selling/leasing text, offices, company)
8. ✅ Admin properties (photos, video, agents, amenities), categories/types/suburbs/amenities, inspection & auction times
9. ✅ Admin inbox (enquiries, appraisals, maintenance, contact messages), users · 10. ✅ VaultRE sync (cron) + logs · 11. Launch
12. 3D tours: ✅ 12a storage foundation (Supabase, table, optimizer) · ✅ 12b admin "3D Tour" tab on the property page (add
    tab = title + .glb straight to Supabase with %, rename, order, show/hide, start view, credit, delete; deleting a
    property deletes its files) · 12c website: "Explore in 3D" section with one tab per floor, photo cover, viewer loads
    only on click (Lighthouse unchanged), fullscreen, credits; Lighthouse re-check — ✅ 12c done