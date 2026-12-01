// src/lib/admin/menu.js
// The admin sidebar: same items, order, names and icons as the old one (components/admin/layouts/sidebar.blade.php).
// New, in the same style: "Contact Messages" (the contact form now saves messages) and Settings → "Admin Users".
// `batch` = which batch builds that page (until then it shows a "coming soon" screen). `min` = lowest role that sees it.
// Pages the old sidebar didn't list (appraisal / maintenance banners, selling / leasing text, offices) are opened
// from buttons on their related pages, like the old admin.
export const MENU = [
  { label: "Dashboard", href: "/admin/dashboard", icon: "home" },
  {
    label: "Property",
    icon: "home",
    children: [
      { label: "Category", href: "/admin/categories" },
      { label: "Type", href: "/admin/types" },
      { label: "Amenity", href: "/admin/amenity" },
      { label: "Suburb", href: "/admin/suburb" },
      { label: "All Property", href: "/admin/property" },
      { label: "Inspection Times", href: "/admin/inspection-times" },
      { label: "Auction Times", href: "/admin/auction-times" },
      { label: "Property Listing Page Banner", href: "/admin/listing/banner" },
    ],
  },
  {
    label: "Home Page",
    icon: "building",
    children: [
      { label: "Hero Slider", href: "/admin/home/hero-slider" },
      { label: "About Section", href: "/admin/home/about-section" },
      { label: "Featured Property", href: "/admin/home/featured-property" },
      { label: "Property Sell Steps", href: "/admin/home/property-sell-step" },
      { label: "Best Featured Item", href: "/admin/home/best-featured-item" },
      { label: "Community Section", href: "/admin/home/community-section" },
      { label: "Footer CTA", href: "/admin/home/footer-cta" },
    ],
  },
  {
    label: "About Us Page",
    icon: "info",
    children: [
      { label: "Banner", href: "/admin/about-us/banner" },
      { label: "Mission & Vision", href: "/admin/about-us/mission" },
      { label: "About Us", href: "/admin/about-us/about" },
      { label: "What We Offer", href: "/admin/about-us/offer" },
    ],
  },
  {
    label: "Contact Us Page",
    icon: "info",
    children: [
      { label: "Banner", href: "/admin/contact-us/banner" },
      { label: "FAQ", href: "/admin/contact-us/faq" },
    ],
  },
  {
    label: "Employee",
    icon: "users",
    children: [
      { label: "Designation", href: "/admin/employee/designation" },
      { label: "All Employee", href: "/admin/employee" },
    ],
  },
  { label: "Property Inquiry", href: "/admin/property-inquiry", icon: "envelope" },
  { label: "Maintenance Request", href: "/admin/maintenance-request", icon: "tools" },
  { label: "Appraisal Request", href: "/admin/appraisal-request", icon: "clipboard" },
  { label: "Contact Messages", href: "/admin/contact-messages", icon: "inbox" },
  { label: "Customer Review", href: "/admin/customer/review", icon: "users" },
  { label: "API Log", href: "/admin/vault-re/logs", icon: "history" },
  {
    label: "Settings",
    icon: "cog",
    children: [
      { label: "Company Setup", href: "/admin/company" },
      { label: "Admin Users", href: "/admin/users", min: "super_admin" },
    ],
  },
];

/** The menu entry for an address (for page titles and the "coming soon" screen). */
// Pages not in the sidebar (opened from buttons on other pages) — for titles and the "coming soon" screen.
const EXTRA = [
  { label: "Appraisal Page Banner", href: "/admin/appraisal-request/banner", group: "Appraisal Request" },
  { label: "Maintenance Page Banner", href: "/admin/maintenance-request/banner", group: "Maintenance Request" },
  { label: "Selling with KB", href: "/admin/pages/selling", group: "Pages" },
  { label: "Leasing with KB", href: "/admin/pages/leasing", group: "Pages" },
  { label: "Maintenance Offices", href: "/admin/pages/offices", group: "Pages" },
];

export function findMenuItem(path) {
  let best = null;
  for (const item of MENU) {
    for (const leaf of item.children ?? [item]) {
      if (leaf.href && (path === leaf.href || path.startsWith(leaf.href + "/")) && (!best || leaf.href.length > best.href.length)) {
        best = { ...leaf, group: item.children ? item.label : null };
      }
    }
  }
  for (const leaf of EXTRA) {
    if ((path === leaf.href || path.startsWith(leaf.href + "/")) && (!best || leaf.href.length > best.href.length)) best = leaf;
  }
  return best;
}
