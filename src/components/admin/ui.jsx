// src/components/admin/ui.jsx
// Admin page building blocks — the same markup as the old Blade views (admin/category/index.blade.php,
// components/admin/ui/*.blade.php), so pages look exactly like the PHP admin.
import Link from "next/link";
import { faPenToSquare, faPlus, faXmark } from "fa6-solid";
import Icon from "@/components/ui/icon";
import { DismissibleAlert } from "@/components/admin/alerts";

/** <div class="p-2 p-md-4"> + page title (+ "Add …" button on the right, like the list pages) */
export function AdminPage({ title, action, children }) {
  return (
    <div className="p-2 p-md-4">
      {action ? (
        <div className="d-flex flex-column flex-md-row justify-content-between align-items-start align-items-md-center mb-4 gap-3">
          <h1 className="fs-3 fw-bold text-dark m-0">{title}</h1>
          {action}
        </div>
      ) : (
        <h1 className="fs-3 fw-bold text-dark mb-4">{title}</h1>
      )}
      {children}
    </div>
  );
}

/** card with the gold (border-warning) header line */
export function Card({ title, children, footer, className = "" }) {
  return (
    <div className={`card shadow-sm border-0 ${className}`.trim()}>
      {title ? (
        <div className="card-header bg-white border-bottom border-warning border-3">
          <h5 className="m-0 text-dark fw-bold">{title}</h5>
        </div>
      ) : null}
      {children}
      {footer ? <div className="card-footer bg-white">{footer}</div> : null}
    </div>
  );
}

const NOTICES = {
  created: ["success", "Created successfully."],
  saved: ["success", "Updated successfully."],
  deleted: ["success", "Deleted successfully."],
  denied: ["danger", "You don't have permission to open that page."],
};
/** x-admin.ui.success-message / error-message after a redirect, e.g. ?ok=created */
export function Notice({ code }) {
  const n = NOTICES[code];
  return n ? <DismissibleAlert type={n[0]}>{n[1]}</DismissibleAlert> : null;
}

/** x-admin.ui.primary-button style link: "+ Add Category" */
export function AddButton({ href, children }) {
  return (
    <Link href={href} className="btn btn-primary">
      <Icon icon={faPlus} /> {children}
    </Link>
  );
}

/** x-admin.ui.secondary-button */
export function CancelLink({ href, children = "Cancel" }) {
  return (
    <Link href={href} className="btn btn-secondary">
      <Icon icon={faXmark} /> {children}
    </Link>
  );
}

/** the yellow pencil in table rows */
export function EditLink({ href, label = "Edit" }) {
  return (
    <Link href={href} className="btn btn-sm btn-link" title="Edit" aria-label={label}>
      <Icon icon={faPenToSquare} className="text-warning" />
    </Link>
  );
}

export function StatusBadge({ active }) {
  return active ? <span className="badge bg-warning text-dark">Active</span> : <span className="badge bg-secondary">Inactive</span>;
}

/** "2026-03-03 10:00:00" (Melbourne) → "03 Mar 2026, 10:00 AM" */
export function When({ value }) {
  if (!value) return <span className="text-muted">—</span>;
  const [d, t = "00:00"] = String(value).split(/[ T]/);
  const [y, m, day] = d.split("-").map(Number);
  const [hh, mm] = t.split(":").map(Number);
  const mon = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][m - 1];
  const h12 = ((hh + 11) % 12) + 1;
  return (
    <time dateTime={`${d}T${t.slice(0, 5)}`}>
      {String(day).padStart(2, "0")} {mon} {y}, {String(h12).padStart(2, "0")}:{String(mm).padStart(2, "0")} {hh < 12 ? "AM" : "PM"}
    </time>
  );
}
