// src/lib/content.js
// Text of the "Selling With KB" and "Leasing With KB" pages. The old site had it written into the page files; here it
// is data, so the admin (later batch) can edit it: a setting `page_selling_with_kb` / `page_leasing_with_kb` holding
// JSON in this same shape replaces the defaults below.
import "server-only";
import { getSettings } from "@/lib/queries/site";

export const DEFAULT_PAGES = {
  selling: {
    title: "Selling With kbrealty",
    intro: [
      "At KB Realty, we believe that every property entering the market presents an important opportunity—not just to sell, but to create meaningful outcomes for our clients. To make the most of this opportunity, our team is equipped with strong industry knowledge, proven systems, and ongoing training designed to achieve the best possible results.",
      "Our agents understand that every property and situation is different. By carefully listening, analyzing each scenario, and providing tailored guidance, we help clients move forward with clarity and confidence. Through this approach, we build lasting relationships with our clients, and many of our new opportunities come from referrals and repeat customers who trust our process.",
      "Selling a property can be complex, which is why we focus heavily on developing skilled professionals who can think strategically and solve challenges effectively. Our goal is to ensure that every client receives thoughtful advice, strong market insight, and reliable support throughout the entire process.",
    ],
    button: { text: "Request an Appraisal", href: "/request-an-appraisal?type=sale" },
    blocks: [
      ["Presentation", "Our agents are trained to identify the strongest features of your property and highlight them effectively. Professional photography, videography, and styling help present your home in a way that captures attention and creates strong buyer interest."],
      ["Marketing", "We carefully determine the right audience for your property and promote it across the platforms buyers use most—online listings, social media, print advertising, and local exposure—to ensure maximum visibility."],
      ["Database", "Our buyer database allows us to connect properties with active and interested buyers. In many cases, this network can create opportunities even before a property fully reaches the market."],
      ["Social Media", "Modern buyers actively engage on platforms like Instagram and Facebook. Through engaging visuals, property showcases, and targeted promotion, we expand your property’s reach to both active and passive buyers."],
      ["Eye-Catching Signage", "Eye-catching signage is essential for drawing attention to your property. Our team ensures that your property is properly signed and visible to potential buyers, increasing the likelihood of attracting interest and generating leads."],
      ["Method of Sale", "Whether your property is best suited for Auction, Private Sale, or another method, our experienced agents guide you toward the most effective strategy to achieve strong results.Our goal is to make selling your property a smooth, well-managed, and rewarding experience—supported by professional guidance every step of the way."],
    ],
  },
  leasing: {
    title: "Leasing With kbrealty",
    intro: [
      "At KB Realty, we believe every rental property represents an opportunity to create long-term value for owners while providing tenants with a place they can truly call home. Our property management team works with care, professionalism, and proven systems to ensure that every leasing experience is handled efficiently and responsibly.",
      "We recognize that every landlord and property has different needs. By understanding these needs and offering tailored solutions, our team builds strong relationships with both owners and tenants. This approach helps create stable tenancies and a reliable rental experience over time.",
    ],
    button: { text: "Request an Appraisal", href: "/request-an-appraisal?type=rent" },
    blocks: [
      ["Selecting Your Tenant", "Choosing the right tenant is one of the most important parts of leasing a property. Our property managers carefully review applications and assess suitability to ensure reliable tenants who respect and maintain the home."],
      ["Marketing", "To attract quality tenants, we present each property professionally and promote it across the most effective platforms. Strong visuals and targeted exposure help generate interest from the right renters."],
      ["Database", "Our tenant database allows us to connect properties with prospective renters quickly. In many cases, strong relationships with renters help properties secure tenants efficiently."],
      ["Systems", "We use organized systems to manage rent payments, inspections, and property updates. These systems help maintain transparency and keep landlord informed throughout the leasing process."],
      ["Maintenance", "Our network of trusted local tradespeople ensures that maintenance and repairs are handled quickly and reliably, helping keep both tenants and landlords satisfied."],
      ["Stress-Free Management", "From tenant communication to ongoing property care, our team manages the details while keeping you informed. Our focus is to provide a smooth and dependable property management experience."],
    ],
  },
};

/** Offices shown in the maintenance form (old page: Point Cook, Caroline Springs). Setting `maintenance_offices` (JSON array) overrides. */
export const DEFAULT_OFFICES = ["Point Cook", "Caroline Springs"];

const parse = (v) => {
  try {
    return v ? JSON.parse(v) : null;
  } catch {
    return null;
  }
};

/** @param {"selling"|"leasing"} which */
export async function getInfoPage(which) {
  const settings = await getSettings();
  const saved = parse(settings[`page_${which}_with_kb`]);
  return { ...DEFAULT_PAGES[which], ...(saved && typeof saved === "object" ? saved : {}) };
}

export async function getOffices() {
  const settings = await getSettings();
  const saved = parse(settings.maintenance_offices);
  return Array.isArray(saved) && saved.length ? saved.map(String) : DEFAULT_OFFICES;
}
