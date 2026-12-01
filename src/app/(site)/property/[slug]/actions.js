// src/app/property/[slug]/actions.js
"use server";
// "Contact Seller" form → property_inquiries (old InquiryController@storePropertyInquiry).
// Only for available, active properties. Same validation messages as the old site.
import { headers } from "next/headers";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/db";
import { AU_PHONE, AU_PHONE_MESSAGE } from "@/lib/forms";
import { requestInfo, verifyRecaptcha } from "@/lib/recaptcha";
import { melbourneNow } from "@/lib/dates";

const { properties, propertyInquiries } = schema;

const Inquiry = z.object({
  name: z.string().trim().min(1, "The name field is required.").max(255),
  email: z
    .string()
    .trim()
    .max(255)
    .refine((v) => v === "" || z.email().safeParse(v).success, "The email field must be a valid email address."),
  phone: z.string().trim().min(1, "The phone field is required.").max(50).regex(AU_PHONE, AU_PHONE_MESSAGE),
  message: z.string().trim().min(1, "The message field is required.").max(5000),
  source_page: z.string().trim().max(500).optional(),
});

/** @returns {Promise<{ ok: boolean, message?: string, errors?: string[], fieldErrors?: Record<string,string> }>} */
export async function sendInquiry(slug, _prev, formData) {
  const raw = {
    name: String(formData.get("name") ?? ""),
    email: String(formData.get("email") ?? ""),
    phone: String(formData.get("phone") ?? ""),
    message: String(formData.get("message") ?? ""),
    source_page: String(formData.get("source_page") ?? ""),
  };
  const parsed = Inquiry.safeParse(raw);
  const token = String(formData.get("g-recaptcha-response") ?? "");
  if (!parsed.success || !token) {
    const fieldErrors = {};
    for (const issue of parsed.success ? [] : parsed.error.issues) fieldErrors[issue.path[0]] ??= issue.message;
    if (!token) fieldErrors.captcha = "Please verify that you are not a robot.";
    return { ok: false, errors: Object.values(fieldErrors), fieldErrors, values: raw };
  }

  try {
    const [property] = await db
      .select({ id: properties.id })
      .from(properties)
      .where(and(eq(properties.slug, String(slug)), eq(properties.status, "available"), eq(properties.isActive, true)))
      .limit(1);
    if (!property) return { ok: false, errors: ["This property is no longer taking enquiries."], values: raw };

    const h = await headers();
    const { ip, userAgent } = requestInfo(h);
    const captcha = await verifyRecaptcha(token, ip);
    if (!captcha.ok) return { ok: false, errors: [captcha.error], fieldErrors: { captcha: captcha.error }, values: raw };

    const d = parsed.data;
    const now = melbourneNow();
    await db.insert(propertyInquiries).values({
      propertyId: property.id,
      name: d.name,
      email: d.email || null,
      phone: d.phone,
      message: d.message,
      sourcePage: d.source_page || null,
      status: "new",
      isRead: false,
      ipAddress: ip,
      userAgent,
      submittedAt: now,
      createdAt: now,
      updatedAt: now,
    });
    return { ok: true, message: "Your inquiry has been sent successfully." };
  } catch (err) {
    console.error("[sendInquiry]", err);
    return { ok: false, errors: ["Sorry, we couldn't send your enquiry right now. Please try again or call us."], values: raw };
  }
}
