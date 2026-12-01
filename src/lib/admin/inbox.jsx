// src/lib/admin/inbox.jsx
// The four request inboxes (old admin/property-inquiry, appraisal-request, maintenance-request + the new contact
// messages): list with search / filters, details page with status, notes, read / unread and delete.
import "server-only";
import { sql } from "drizzle-orm";
import * as t from "@/db/schema";

export const STATUSES = ["new", "in_progress", "contacted", "closed", "cancelled"];
export const statusLabel = (s) => String(s ?? "").replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());

/** "28 Oct 2026 04:13 PM" (old 'd M Y h:i A') */
export function stamp(v) {
  if (!v) return "-";
  const [d, tm = "00:00"] = String(v).split(/[ T]/);
  const [y, m, day] = d.split("-");
  const [hh, mm] = tm.split(":").map(Number);
  const mon = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][Number(m) - 1];
  return `${day} ${mon} ${y} ${String(((hh + 11) % 12) + 1).padStart(2, "0")}:${String(mm).padStart(2, "0")} ${hh < 12 ? "AM" : "PM"}`;
}
const dash = (v) => (v == null || v === "" ? "-" : v);
const limit = (s, n = 100) => {
  const v = String(s ?? "");
  return v.length > n ? v.slice(0, n) + "..." : v;
};

export const INBOXES = {
  "property-inquiry": {
    table: t.propertyInquiries,
    title: "Property Inquiries",
    singular: "Property inquiry",
    filterTitle: "Filter Inquiries",
    listTitle: "All Inquiries",
    searchCls: "col-lg-7 col-md-6",
    searchPh: "Name, email, phone, property title...",
    search: ["name", "email", "phone", "message", "sourcePage"],
    searchJoinTitle: true,
    join: true,
    ths: ["Client", "Property", "Message"],
    empty: "No property inquiries found",
    row: (r) => [
      <td key="c" className="align-middle">
        <div className="fw-semibold">{dash(r.name)}</div>
        <div className="small text-muted">{dash(r.phone)}</div>
        <div className="small text-muted">{dash(r.email)}</div>
      </td>,
      <td key="p" className="align-middle">
        {r.pTitle ? (
          <>
            <div className="fw-semibold">{r.pTitle}</div>
            <div className="small text-muted">
              <a target="_blank" href={`/property/${r.pSlug}`}>
                Property Details
              </a>
            </div>
          </>
        ) : (
          "-"
        )}
      </td>,
      <td key="m" className="align-middle">
        {limit(r.message)}
      </td>,
    ],
    detailTitle: "Property Inquiry Details",
    infoTitle: "Inquiry Information",
    metaTitle: "Meta",
    updateTitle: "Update Inquiry",
    deleteText: "Delete Inquiry",
    deleteConfirm: "Are you sure you want to delete this property inquiry?",
    info: (r) => [
      ["col-md-6", "Name", dash(r.name)],
      ["col-md-6", "Phone", dash(r.phone)],
      ["col-md-6", "Email", dash(r.email)],
      ["col-md-6", "Status", statusLabel(r.status)],
      ["col-md-12", "Property", r.pTitle ? `${r.pTitle} (${r.pSlug})` : "-"],
      ["col-md-12", "Source Page", dash(r.sourcePage)],
      ["col-md-12", "Message", r.message || "-", true],
      ["col-md-12", "Notes", r.notes || "-", true],
    ],
    updateMsg: "Property inquiry updated successfully.",
  },
  "appraisal-request": {
    table: t.appraisalRequests,
    title: "Appraisal Requests",
    singular: "Appraisal request",
    banner: "/admin/appraisal-request/banner",
    filterTitle: "Filter Requests",
    listTitle: "All Requests",
    searchCls: "col-lg-3 col-md-6",
    searchPh: "Name, email, phone...",
    search: ["firstName", "lastName", "email", "phone", "address", "suburb"],
    extraFilters: [
      ["appraisal_type", "Appraisal Type", [["sale", "Sale"], ["rent", "Rent"]]],
      ["communication_method", "Communication", [["email", "Email"], ["phone", "Phone"]]],
    ],
    typeJoin: true,
    ths: ["Client", "Address", "Appraisal Type", "Property Type", "Contact"],
    empty: "No appraisal requests found",
    row: (r) => [
      <td key="c" className="align-middle">
        {`${r.firstName ?? ""} ${r.lastName ?? ""}`.trim() || "-"}
      </td>,
      <td key="a">{dash(r.address)}</td>,
      <td key="t" className="align-middle text-uppercase">
        {dash(r.appraisalType)}
      </td>,
      <td key="pt" className="align-middle">
        {dash(r.typeName)}
      </td>,
      <td key="ct" className="align-middle">
        <div>{dash(r.phone)}</div>
        <div className="text-muted small">{dash(r.email)}</div>
      </td>,
    ],
    detailTitle: "Appraisal Request Details",
    infoTitle: "Client Information",
    metaTitle: "Request Meta",
    updateTitle: "Update Status",
    deleteText: "Delete Request",
    deleteConfirm: "Are you sure you want to delete this appraisal request?",
    info: (r) => [
      ["col-md-6", "First Name", dash(r.firstName)],
      ["col-md-6", "Last Name", dash(r.lastName)],
      ["col-md-6", "Email", dash(r.email)],
      ["col-md-6", "Phone", dash(r.phone)],
      ["col-md-6", "Preferred Contact", r.communicationMethod ? r.communicationMethod[0].toUpperCase() + r.communicationMethod.slice(1) : "-"],
      ["col-md-6", "Appraisal Type", r.appraisalType ? r.appraisalType.toUpperCase() : "-"],
      ["col-md-12", "Property Type", dash(r.typeName)],
      ["col-md-12", "Address", dash(r.address)],
      ["col-md-12", "Suburb", dash(r.suburb)],
      ["col-md-12", "Other Information", r.otherInformation || "-", true],
      ["col-md-12", "Notes", r.notes || "-", true],
    ],
    updateMsg: "Appraisal request status updated successfully.",
  },
  "maintenance-request": {
    table: t.maintenanceRequests,
    title: "Maintenance Requests",
    singular: "Maintenance request",
    banner: "/admin/maintenance-request/banner",
    filterTitle: "Filter Requests",
    listTitle: "All Requests",
    searchCls: "col-lg-7 col-md-6",
    searchPh: "Tenant, email, phone, manager...",
    search: ["tenantName", "email", "phone", "tenantAddress", "managerName", "officeAddress", "requestedRepair"],
    ths: ["Tenant", "Property Address", "Manager", "Request Date"],
    empty: "No maintenance requests found",
    row: (r) => [
      <td key="c" className="align-middle">
        <div className="fw-semibold">{dash(r.tenantName)}</div>
        <div className="small text-muted">{dash(r.phone)}</div>
        <div className="small text-muted">{dash(r.email)}</div>
      </td>,
      <td key="a" className="align-middle">
        {dash(r.tenantAddress)}
      </td>,
      <td key="m" className="align-middle">
        <div>{dash(r.managerName)}</div>
        <div className="small text-muted">{dash(r.officeAddress)}</div>
      </td>,
      <td key="d" className="align-middle">
        {dash(r.date)}
      </td>,
    ],
    detailTitle: "Maintenance Request Details",
    infoTitle: "Tenant Information",
    metaTitle: "Request Meta",
    updateTitle: "Update Status",
    deleteText: "Delete Request",
    deleteConfirm: "Are you sure you want to delete this maintenance request?",
    info: (r) => [
      ["col-md-6", "Tenant Name", dash(r.tenantName)],
      ["col-md-6", "Phone", dash(r.phone)],
      ["col-md-6", "Email", dash(r.email)],
      ["col-md-6", "Requested Date", dash(r.date)],
      ["col-md-12", "Tenant Address", dash(r.tenantAddress)],
      ["col-md-6", "Manager Name", dash(r.managerName)],
      ["col-md-6", "Office Address", dash(r.officeAddress)],
      ["col-md-12", "Requested Repair", r.requestedRepair || "-", true],
      ["col-md-12", "Notes", r.notes || "-", true],
    ],
    updateMsg: "Maintenance request updated successfully.",
  },
  "contact-messages": {
    table: t.contactMessages,
    title: "Contact Messages",
    singular: "Contact message",
    filterTitle: "Filter Messages",
    listTitle: "All Messages",
    searchCls: "col-lg-7 col-md-6",
    searchPh: "Name, email, phone, message...",
    search: ["firstName", "lastName", "email", "phone", "message"],
    ths: ["Client", "Message"],
    empty: "No contact messages found",
    row: (r) => [
      <td key="c" className="align-middle">
        <div className="fw-semibold">{`${r.firstName ?? ""} ${r.lastName ?? ""}`.trim() || "-"}</div>
        <div className="small text-muted">{dash(r.phone)}</div>
        <div className="small text-muted">{dash(r.email)}</div>
      </td>,
      <td key="m" className="align-middle">
        {limit(r.message)}
      </td>,
    ],
    detailTitle: "Contact Message Details",
    infoTitle: "Message Information",
    metaTitle: "Meta",
    updateTitle: "Update Message",
    deleteText: "Delete Message",
    deleteConfirm: "Are you sure you want to delete this contact message?",
    info: (r) => [
      ["col-md-6", "First Name", dash(r.firstName)],
      ["col-md-6", "Last Name", dash(r.lastName)],
      ["col-md-6", "Email", dash(r.email)],
      ["col-md-6", "Phone", dash(r.phone)],
      ["col-md-6", "Status", statusLabel(r.status)],
      ["col-md-12", "Message", r.message || "-", true],
      ["col-md-12", "Notes", r.notes || "-", true],
    ],
    updateMsg: "Contact message updated successfully.",
  },
};

export const like = (col, q) => sql`${col} ilike ${"%" + q.replace(/[%_\\]/g, "\\$&") + "%"}`;
