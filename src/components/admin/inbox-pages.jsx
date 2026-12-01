// src/components/admin/inbox-pages.jsx
// List and details pages of the request inboxes, with the old markup (admin/property-inquiry/index + show).
import Link from "next/link";
import { and, count, desc, eq, or } from "drizzle-orm";
import { faArrowLeft, faEye } from "fa6-solid";
import Icon from "@/components/ui/icon";
import { db } from "@/db";
import * as t from "@/db/schema";
import { INBOXES, STATUSES, like, stamp, statusLabel } from "@/lib/admin/inbox";
import { canEdit } from "@/lib/auth/roles";
import Pagination from "@/components/admin/pagination";
import { DismissibleAlert } from "@/components/admin/alerts";
import { DeleteButton, ReadButton, ReadIcon, UpdateForm } from "@/components/admin/inbox-controls";

const BADGE = { new: "bg-primary", in_progress: "bg-warning text-dark", contacted: "bg-info text-dark", closed: "bg-success", cancelled: "bg-danger" };
const PER_PAGE = 20;

function selectFor(box) {
  const s = { ...Object.fromEntries(Object.entries(box.table).filter(([, v]) => v && typeof v === "object" && "columnType" in v)) };
  if (box.join) Object.assign(s, { pTitle: t.properties.title, pSlug: t.properties.slug });
  if (box.typeJoin) s.typeName = t.types.name;
  return s;
}
function withJoins(q, box) {
  if (box.join) q = q.leftJoin(t.properties, eq(t.properties.id, box.table.propertyId));
  if (box.typeJoin) q = q.leftJoin(t.types, eq(t.types.id, box.table.propertyTypeId));
  return q;
}

export async function InboxList({ kind, user, search }) {
  const box = INBOXES[kind];
  const editable = canEdit(user);
  const q = String(search.q ?? "").trim();
  const conds = [];
  if (q) {
    const cols = box.search.map((c) => like(box.table[c], q));
    if (box.searchJoinTitle) cols.push(like(t.properties.title, q));
    conds.push(or(...cols));
  }
  if (STATUSES.includes(search.status)) conds.push(eq(box.table.status, search.status));
  if (search.is_read === "1" || search.is_read === "0") conds.push(eq(box.table.isRead, search.is_read === "1"));
  for (const [name] of box.extraFilters ?? []) if (search[name]) conds.push(eq(box.table[name.replace(/_(\w)/g, (_, c) => c.toUpperCase())], search[name]));
  const where = conds.length ? and(...conds) : undefined;
  const page = Math.max(1, Number(search.page) || 1);
  const [{ n }] = await withJoins(db.select({ n: count() }).from(box.table), box).where(where);
  const rows = await withJoins(db.select(selectFor(box)).from(box.table), box)
    .where(where)
    .orderBy(desc(box.table.submittedAt), desc(box.table.id))
    .limit(PER_PAGE)
    .offset((page - 1) * PER_PAGE);
  const keep = new URLSearchParams(Object.entries(search).filter(([k, v]) => k !== "page" && k !== "ok" && v));
  const MSG = { read: `${box.singular} read status updated successfully.`, deleted: `${box.singular} deleted successfully.` };
  const sel = (name, label, opts) => (
    <div className="col-lg-2 col-md-6" key={name}>
      <label className="form-label" htmlFor={`f-${name}`}>
        {label}
      </label>
      <select name={name} id={`f-${name}`} className="form-select" defaultValue={search[name] ?? ""}>
        <option value="">All</option>
        {opts.map(([v, l]) => (
          <option key={v} value={v}>
            {l}
          </option>
        ))}
      </select>
    </div>
  );
  return (
    <div className="p-2 p-md-4">
      <div className="d-flex flex-column flex-md-row justify-content-between align-items-start align-items-md-center mb-4 gap-3">
        <h1 className="fs-3 fw-bold text-dark m-0">{box.title}</h1>
        {box.banner && editable ? (
          <Link href={box.banner} className="btn btn-primary float-right">
            Banner Update
          </Link>
        ) : null}
      </div>
      {MSG[search.ok] ? <DismissibleAlert type="success">{MSG[search.ok]}</DismissibleAlert> : null}
      <div className="card shadow-sm border-0 mb-4">
        <div className="card-header bg-white border-bottom border-warning border-3">
          <h5 className="m-0 text-dark fw-bold">{box.filterTitle}</h5>
        </div>
        <div className="card-body">
          <form method="GET" action={`/admin/${kind}`}>
            <div className="row g-3">
              <div className={box.searchCls}>
                <label className="form-label" htmlFor="f-q">
                  Search
                </label>
                <input type="text" name="q" id="f-q" defaultValue={q} className="form-control" autoComplete="off" placeholder={box.searchPh} />
              </div>
              {sel("status", "Status", STATUSES.map((s) => [s, statusLabel(s)]))}
              {(box.extraFilters ?? []).map(([name, label, opts]) => sel(name, label, opts))}
              {sel("is_read", "Read", [["1", "Read"], ["0", "Unread"]])}
              <div className="col-lg-1 col-md-6 d-flex align-items-end">
                <button type="submit" className="btn btn-primary w-100">
                  Go
                </button>
              </div>
            </div>
          </form>
        </div>
      </div>
      <div className="card shadow-sm border-0">
        <div className="card-header bg-white border-bottom border-warning border-3">
          <h5 className="m-0 text-dark fw-bold">{box.listTitle}</h5>
        </div>
        <div className="table-responsive">
          <table className="table table-bordered mb-0">
            <thead className="table-light">
              <tr>
                <th style={{ width: 60 }}>SL</th>
                {box.ths.map((h) => (
                  <th key={h}>{h}</th>
                ))}
                <th>Status</th>
                <th>Read</th>
                <th>Submitted</th>
                <th style={{ width: 140 }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {rows.length ? (
                rows.map((r, i) => (
                  <tr key={r.id}>
                    <td className="align-middle">{(page - 1) * PER_PAGE + i + 1}</td>
                    {box.row(r)}
                    <td className="align-middle">
                      <span className={`badge ${BADGE[r.status] ?? "bg-secondary"}`}>{statusLabel(r.status)}</span>
                    </td>
                    <td className="align-middle">
                      <span className={`badge ${r.isRead ? "bg-success" : "bg-secondary"}`}>{r.isRead ? "Read" : "Unread"}</span>
                    </td>
                    <td className="align-middle">{stamp(r.submittedAt)}</td>
                    <td className="align-middle">
                      <div className="d-flex gap-2">
                        <Link href={`/admin/${kind}/${r.id}`} className="btn btn-sm btn-link" title="View" aria-label="View">
                          <Icon icon={faEye} />
                        </Link>
                        <ReadIcon kind={kind} id={r.id} isRead={r.isRead} readOnly={!editable} />
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={box.ths.length + 5} className="text-center text-muted py-4">
                    {box.empty}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <div className="card-footer bg-white">
          <Pagination page={page} total={n} perPage={PER_PAGE} base={`/admin/${kind}${keep.size ? "?" + keep : ""}`} />
        </div>
      </div>
    </div>
  );
}

export async function InboxShow({ kind, id, user, search }) {
  const box = INBOXES[kind];
  const [row] = await withJoins(db.select(selectFor(box)).from(box.table), box).where(eq(box.table.id, id)).limit(1);
  if (!row) return null;
  // opening a request marks it as read (old show())
  if (!row.isRead && canEdit(user)) await db.update(box.table).set({ isRead: true }).where(eq(box.table.id, id));
  const isRead = row.isRead || canEdit(user);
  const editable = canEdit(user);
  const MSG = { updated: box.updateMsg, read: `${box.singular} read status updated successfully.` };
  return (
    <div className="p-2 p-md-4">
      <div className="d-flex flex-column flex-md-row justify-content-between align-items-start align-items-md-center mb-4 gap-3">
        <h1 className="fs-3 fw-bold text-dark m-0">{box.detailTitle}</h1>
        <Link href={`/admin/${kind}`} className="btn btn-outline-secondary">
          <Icon icon={faArrowLeft} /> Back
        </Link>
      </div>
      {MSG[search.ok] ? <DismissibleAlert type="success">{MSG[search.ok]}</DismissibleAlert> : null}
      <div className="row g-4">
        <div className="col-lg-8">
          <div className="card shadow-sm border-0 h-100">
            <div className="card-header bg-white border-bottom border-warning border-3">
              <h5 className="m-0 text-dark fw-bold">{box.infoTitle}</h5>
            </div>
            <div className="card-body">
              <div className="row g-3">
                {box.info(row).map(([cls, label, value, block]) => (
                  <div key={label} className={cls}>
                    <strong>{label}:</strong> {block ? <div className="mt-1 text-muted" style={{ whiteSpace: "pre-line" }}>{value}</div> : value}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
        <div className="col-lg-4">
          <div className="card shadow-sm border-0 mb-4">
            <div className="card-header bg-white border-bottom border-warning border-3">
              <h5 className="m-0 text-dark fw-bold">{box.metaTitle}</h5>
            </div>
            <div className="card-body">
              <p className="mb-2">
                <strong>Read:</strong> {isRead ? "Yes" : "No"}
              </p>
              <p className="mb-2">
                <strong>Submitted:</strong> {stamp(row.submittedAt)}
              </p>
              <p className="mb-2">
                <strong>IP:</strong> {row.ipAddress ?? "-"}
              </p>
              <p className="mb-0">
                <strong>User Agent:</strong> <span className="text-muted">{row.userAgent ?? "-"}</span>
              </p>
            </div>
          </div>
          <div className="card shadow-sm border-0 mb-4">
            <div className="card-header bg-white border-bottom border-warning border-3">
              <h5 className="m-0 text-dark fw-bold">{box.updateTitle}</h5>
            </div>
            <div className="card-body">
              <UpdateForm kind={kind} id={id} status={row.status} notes={row.notes} statuses={STATUSES.map((s) => ({ value: s, label: statusLabel(s) }))} readOnly={!editable} />
            </div>
          </div>
          <div className="card shadow-sm border-0">
            <div className="card-header bg-white border-bottom border-warning border-3">
              <h5 className="m-0 text-dark fw-bold">Actions</h5>
            </div>
            <div className="card-body d-grid gap-2">
              <ReadButton kind={kind} id={id} isRead={isRead} readOnly={!editable} />
              <DeleteButton kind={kind} id={id} text={box.deleteText} confirm={box.deleteConfirm} readOnly={!editable} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
