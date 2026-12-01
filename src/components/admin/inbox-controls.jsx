// src/components/admin/inbox-controls.jsx
"use client";
// Buttons of the request inboxes: envelope read / unread toggle, "Mark as Read", update form, delete with confirm().
import { useActionState, useTransition } from "react";
import { faEnvelope, faEnvelopeOpen } from "fa6-solid";
import Icon from "@/components/ui/icon";
import { deleteRequest, toggleRead, updateRequest } from "@/lib/actions/admin/inbox";

export function ReadIcon({ kind, id, isRead, readOnly }) {
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      className="btn btn-sm btn-link"
      title={isRead ? "Mark as unread" : "Mark as read"}
      aria-label={isRead ? "Mark as unread" : "Mark as read"}
      disabled={readOnly || pending}
      onClick={() => start(() => toggleRead(kind, id, !isRead, "list"))}
    >
      <Icon icon={isRead ? faEnvelopeOpen : faEnvelope} className={isRead ? "text-success" : "text-secondary"} />
    </button>
  );
}

export function ReadButton({ kind, id, isRead, readOnly }) {
  const [pending, start] = useTransition();
  return (
    <button type="button" className="btn btn-outline-primary w-100" disabled={readOnly || pending} onClick={() => start(() => toggleRead(kind, id, !isRead))}>
      {isRead ? "Mark as Unread" : "Mark as Read"}
    </button>
  );
}

export function DeleteButton({ kind, id, text, confirm, readOnly }) {
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      className="btn btn-outline-danger w-100"
      disabled={readOnly || pending}
      onClick={() => window.confirm(confirm) && start(() => deleteRequest(kind, id))}
    >
      {text}
    </button>
  );
}

export function UpdateForm({ kind, id, status, notes, statuses, readOnly }) {
  const [state, action, pending] = useActionState(updateRequest.bind(null, kind, id), null);
  return (
    <form action={action}>
      {state?.ok === false ? <div className="alert alert-danger">{state.message}</div> : null}
      <fieldset disabled={readOnly || pending} style={{ display: "contents" }}>
        <div className="mb-3">
          <label className="form-label" htmlFor="status">
            Status
          </label>
          <select name="status" id="status" className="form-select" required defaultValue={status}>
            {statuses.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
        </div>
        <div className="mb-3">
          <label className="form-label" htmlFor="notes">
            Notes
          </label>
          <textarea name="notes" id="notes" className="form-control" rows={4} placeholder="Add notes for your team..." defaultValue={notes ?? ""} />
        </div>
        <button type="submit" className="btn btn-primary w-100">
          Save Changes
        </button>
      </fieldset>
    </form>
  );
}
