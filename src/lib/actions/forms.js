// src/lib/actions/forms.js
"use server";
// Public forms: Request an Appraisal, Maintenance Request, Contact Us ("Get In Touch").
// Same rules and messages as the old Laravel controllers; every form needs reCAPTCHA.
// Each returns { ok, message } or { ok: false, errors: { field: message }, values } for the form to show.
import { headers } from "next/headers";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/db";
import { AU_PHONE, AU_PHONE_MESSAGE } from "@/lib/forms";
import { requestInfo, verifyRecaptcha } from "@/lib/recaptcha";
import { melbourneNow, melbourneToday } from "@/lib/dates";

const req = (label, max = 255) => z.string().trim().min(1, `The ${label} field is required.`).max(max, `The ${label} field must not be greater than ${max} characters.`);
const email = (label = "email") =>
  z
    .string()
    .trim()
    .min(1, `The ${label} field is required.`)
    .max(255)
    .refine((v) => z.email().safeParse(v).success, `The ${label} field must be a valid email address.`);
const phone = z.string().trim().min(1, "The phone field is required.").max(50).regex(AU_PHONE, AU_PHONE_MESSAGE);

function read(formData, names) {
  return Object.fromEntries(names.map((n) => [n, String(formData.get(n) ?? "")]));
}

/** zod + reCAPTCHA. Returns { data, ip, userAgent } or { fail } */
async function check(schemaObj, formData, names) {
  const values = read(formData, names);
  const parsed = schemaObj.safeParse(values);
  const token = String(formData.get("g-recaptcha-response") ?? "");
  const errors = {};
  if (!parsed.success) for (const i of parsed.error.issues) errors[i.path[0]] ??= i.message;
  if (!token) errors.captcha = "Please verify that you are not a robot.";
  if (Object.keys(errors).length) return { fail: { ok: false, errors, values } };
  const { ip, userAgent } = requestInfo(await headers());
  const captcha = await verifyRecaptcha(token, ip);
  if (!captcha.ok) return { fail: { ok: false, errors: { captcha: captcha.error }, values } };
  return { data: parsed.data, ip, userAgent, values };
}

const oops = (values) => ({ ok: false, errors: { form: "Sorry, something went wrong. Please try again or call us." }, values });

// ---------- Request an Appraisal ----------
const APPRAISAL_FIELDS = ["appraisal_type", "first_name", "last_name", "email", "phone", "property_type_id", "address", "suburb", "other_information", "communication_method"];
const Appraisal = z.object({
  appraisal_type: z.enum(["sale", "rent"], { error: "The appraisal type field is required." }),
  first_name: req("first name"),
  last_name: req("last name"),
  email: email(),
  phone,
  property_type_id: z.string().regex(/^\d+$/, "Please select a property type."),
  address: req("address"),
  suburb: req("suburb"),
  other_information: z.string().max(10000).optional(),
  communication_method: z.enum(["email", "phone"], { error: "The communication method field is required." }),
});

export async function submitAppraisal(_prev, formData) {
  const r = await check(Appraisal, formData, APPRAISAL_FIELDS);
  if (r.fail) return r.fail;
  const d = r.data;
  try {
    const [type] = await db.select({ id: schema.types.id }).from(schema.types).where(eq(schema.types.id, Number(d.property_type_id))).limit(1);
    if (!type) return { ok: false, errors: { property_type_id: "The selected property type is invalid." }, values: r.values };
    const now = melbourneNow();
    await db.insert(schema.appraisalRequests).values({
      propertyTypeId: type.id,
      appraisalType: d.appraisal_type,
      firstName: d.first_name,
      lastName: d.last_name,
      email: d.email,
      phone: d.phone,
      address: d.address,
      suburb: d.suburb,
      otherInformation: d.other_information?.trim() || null,
      communicationMethod: d.communication_method,
      status: "new",
      isRead: false,
      ipAddress: r.ip,
      userAgent: r.userAgent,
      submittedAt: now,
      createdAt: now,
      updatedAt: now,
    });
    return { ok: true, message: "Your appraisal request has been submitted successfully.", keep: { appraisal_type: d.appraisal_type } };
  } catch (err) {
    console.error("[submitAppraisal]", err);
    return oops(r.values);
  }
}

// ---------- Maintenance Request ----------
const MAINT_FIELDS = ["date", "tenant_name", "email", "phone", "tenant_address", "manager_name", "office_address", "requested_repair"];
const Maintenance = z.object({
  date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "The date field must be a valid date.")
    .refine((v) => v >= melbourneToday(), "The date field must be a date after or equal to today."),
  tenant_name: req("tenant name"),
  email: email(),
  phone,
  tenant_address: req("tenant address"),
  manager_name: req("manager name"),
  office_address: req("office address"),
  requested_repair: req("requested repair", 10000),
});

export async function submitMaintenance(_prev, formData) {
  const r = await check(Maintenance, formData, MAINT_FIELDS);
  if (r.fail) return r.fail;
  const d = r.data;
  try {
    const now = melbourneNow();
    await db.insert(schema.maintenanceRequests).values({
      tenantName: d.tenant_name,
      email: d.email,
      phone: d.phone,
      tenantAddress: d.tenant_address,
      date: d.date,
      managerName: d.manager_name,
      officeAddress: d.office_address,
      requestedRepair: d.requested_repair,
      status: "new",
      isRead: false,
      ipAddress: r.ip,
      userAgent: r.userAgent,
      submittedAt: now,
      createdAt: now,
      updatedAt: now,
    });
    return { ok: true, message: "Your maintenance request has been submitted successfully." };
  } catch (err) {
    console.error("[submitMaintenance]", err);
    return oops(r.values);
  }
}

// ---------- Contact Us ----------
const CONTACT_FIELDS = ["first_name", "last_name", "email", "phone", "message"];
const Contact = z.object({
  first_name: req("first name"),
  last_name: z.string().trim().max(255).optional(),
  email: email(),
  phone: z
    .string()
    .trim()
    .max(50)
    .refine((v) => v === "" || AU_PHONE.test(v), AU_PHONE_MESSAGE),
  message: req("message", 5000),
});

export async function submitContact(_prev, formData) {
  const r = await check(Contact, formData, CONTACT_FIELDS);
  if (r.fail) return r.fail;
  const d = r.data;
  try {
    const now = melbourneNow();
    await db.insert(schema.contactMessages).values({
      firstName: d.first_name,
      lastName: d.last_name || null,
      email: d.email,
      phone: d.phone || null,
      message: d.message,
      status: "new",
      isRead: false,
      ipAddress: r.ip,
      userAgent: r.userAgent,
      submittedAt: now,
      createdAt: now,
      updatedAt: now,
    });
    return { ok: true, message: "Thank you — your message has been sent. We'll be in touch soon." };
  } catch (err) {
    console.error("[submitContact]", err);
    return oops(r.values);
  }
}
