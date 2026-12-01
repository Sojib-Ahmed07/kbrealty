// src/components/admin/form.jsx
"use client";
// Admin forms with the old Blade markup: card → red "Please fix the errors below" box → card-body p-4 → fields
// (div.mb-3, label.form-label.fw-500, .is-invalid + .invalid-feedback) → <hr class="my-4"> → Save / Cancel.
// Typed values stay after an error. Viewers see the form greyed out.
//
// A server action receives (prevState, formData) and returns one of:
//   { ok: true, message }                                  → green message above the card (or redirect())
//   { ok: false, message?, errors: {field: msg}, values }  → red box + messages under the fields
import { createContext, useActionState, useContext, useEffect, useRef, useState } from "react";
import { faFloppyDisk } from "fa6-solid";
import Icon from "@/components/ui/icon";
import { CancelLinkClient } from "@/components/admin/cancel-link";
import { DismissibleAlert } from "@/components/admin/alerts";

const Ctx = createContext({ errors: {}, values: {}, version: 0 });

export function AdminForm({ action, children, submitText = "Save", cancelHref, readOnly = false, title }) {
  const [state, formAction, pending] = useActionState(action, null);
  const [version, setVersion] = useState(0);
  const box = useRef(null);
  const errors = state && !state.ok ? (state.errors ?? {}) : {};
  const values = state && !state.ok ? (state.values ?? {}) : {};

  // remount fields after every result so they show the kept values (React resets forms after an action)
  useEffect(() => {
    if (state) setVersion((v) => v + 1);
  }, [state]);
  useEffect(() => {
    if (!version || !state) return;
    if (state.ok) box.current?.scrollIntoView({ block: "nearest" });
    else {
      const first = Object.keys(state.errors ?? {})[0];
      const el = first && box.current?.querySelector(`[name="${first}"]`);
      if (el) el.focus();
    }
  }, [version]); // eslint-disable-line react-hooks/exhaustive-deps

  const list = Object.values(errors);
  return (
    <Ctx.Provider value={{ errors, values, version }}>
      <div ref={box}>
        {state?.ok && state.message ? (
          <DismissibleAlert key={version} type="success">
            {state.message}
          </DismissibleAlert>
        ) : null}
        <div className="card shadow-sm border-0">
          {title ? (
            <div className="card-header bg-white border-bottom border-warning border-3">
              <h5 className="m-0 text-dark fw-bold">{title}</h5>
            </div>
          ) : null}
          {state && !state.ok && (list.length || state.message) ? (
            <DismissibleAlert key={version} type="danger" className="m-4 mb-0">
              {state.message ?? "Please fix the errors below"}
              {list.length ? (
                <ul className="mt-2 mb-0">
                  {list.map((e, i) => (
                    <li key={i}>{e}</li>
                  ))}
                </ul>
              ) : null}
            </DismissibleAlert>
          ) : null}
          <div className="card-body p-4">
            <form action={formAction} noValidate>
              <fieldset disabled={readOnly || pending} className="border-0 p-0 m-0 min-w-0">
                {children}
                {readOnly ? null : (
                  <>
                    <hr className="my-4" />
                    <div className="d-flex gap-2">
                      <button type="submit" className="btn btn-primary" aria-busy={pending || undefined}>
                        <Icon icon={faFloppyDisk} /> {submitText}
                      </button>
                      {cancelHref ? <CancelLinkClient href={cancelHref} /> : null}
                    </div>
                  </>
                )}
              </fieldset>
            </form>
          </div>
        </div>
      </div>
    </Ctx.Provider>
  );
}

/** two fields side by side: <Row><Field col …/><Field col …/></Row> */
export function Row({ children }) {
  return <div className="row">{children}</div>;
}

/**
 * text / email / password / number / date / textarea / select / switch
 * col → wraps it in <div class="col-md-6"> (use inside <Row>)
 */
export function Field({
  name,
  label,
  type = "text",
  required = false,
  col = false,
  options,
  help,
  defaultValue = "",
  autoComplete,
  placeholder,
  rows = 4,
  min,
  max,
  step,
  switchLabel = "Active",
}) {
  const { errors, values, version } = useContext(Ctx);
  const id = `af-${name}`;
  const err = errors[name];
  const kept = values[name];
  const describedBy = [err ? `${id}-err` : null, help ? `${id}-help` : null].filter(Boolean).join(" ") || undefined;
  const common = {
    id,
    name,
    "aria-invalid": err ? true : undefined,
    "aria-describedby": describedBy,
    required: required || undefined,
    autoComplete,
    placeholder,
  };
  const after = (
    <>
      {help ? (
        <small className="text-muted" id={`${id}-help`}>
          {help}
        </small>
      ) : null}
      {err ? (
        <div className="invalid-feedback d-block" id={`${id}-err`}>
          {err}
        </div>
      ) : null}
    </>
  );

  let body;
  if (type === "switch") {
    const checked = kept !== undefined ? kept === "1" || kept === "on" : Boolean(defaultValue);
    body = (
      <div className="mb-3">
        <span className="form-label fw-500 d-block">{label}</span>
        <div className="form-check form-switch pt-2">
          <input className={`form-check-input${err ? " is-invalid" : ""}`} type="checkbox" value="1" defaultChecked={checked} {...common} />
          <label className="form-check-label" htmlFor={id}>
            {switchLabel}
          </label>
        </div>
        {after}
      </div>
    );
  } else {
    const value = kept !== undefined ? kept : (defaultValue ?? "");
    const cls = (base) => `${base}${err ? " is-invalid" : ""}`;
    body = (
      <div className="mb-3">
        <label htmlFor={id} className="form-label fw-500">
          {label} {required ? <span className="text-danger">*</span> : null}
        </label>
        {type === "textarea" ? (
          <textarea className={cls("form-control")} rows={rows} defaultValue={value} {...common} />
        ) : type === "select" ? (
          <select className={cls("form-select")} defaultValue={String(value)} {...common}>
            {options.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        ) : (
          <input
            type={type}
            className={cls("form-control")}
            defaultValue={type === "password" ? undefined : value}
            min={min}
            max={max}
            step={step}
            {...common}
          />
        )}
        {after}
      </div>
    );
  }
  return (
    <div className={col ? "col-md-6" : undefined} key={`${name}-${version}`}>
      {body}
    </div>
  );
}
