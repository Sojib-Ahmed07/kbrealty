// src/components/forms/form-kit.jsx
"use client";
// Building blocks for the public forms (appraisal, maintenance, contact). <FormShell> runs the server action,
// shows the green success box / red errors under each field, keeps what the visitor typed after an error, adds
// reCAPTCHA and the submit button. Fields read their error and old value from the shell.
import { createContext, useActionState, useContext, useEffect, useId, useRef, useState } from "react";
import { BtnArrows } from "@/components/ui/svg";
import Recaptcha from "@/components/ui/recaptcha";

const Ctx = createContext({ errors: {}, values: {}, version: 0 });

/** plain = the theme's contact form look (inputs inside .input-area, no visible labels) */
export function FormShell({ action, submitText = "Submit", className = "", rowClass = "row g-4", children, ariaLabel, plain = false }) {
  const [state, formAction, pending] = useActionState(action, null);
  const [closed, setClosed] = useState(false);
  const [version, setVersion] = useState(0);
  const form = useRef(null);
  const captcha = useRef(null);
  const errors = state && !state.ok ? state.errors ?? {} : {};

  // Every result remounts the fields (version bump) so they pick up the kept values — React 19 resets the form
  // after an action, and a <select> would otherwise fall back to its first option.
  useEffect(() => {
    if (!state) return;
    setClosed(false);
    captcha.current?.reset();
    setVersion((v) => v + 1);
  }, [state]);

  useEffect(() => {
    if (!version || !state) return;
    if (state.ok) form.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    else {
      const first = Object.keys(state.errors ?? {})[0];
      form.current?.querySelector(`[name="${first}"]`)?.focus();
    }
  }, [version]); // eslint-disable-line react-hooks/exhaustive-deps

  const values = state ? (state.ok ? state.keep ?? {} : state.values ?? {}) : {};
  return (
    <Ctx.Provider value={{ errors, values, version }}>
      {state?.ok && !closed ? (
        <div className="success-box" role="status">
          {state.message}
          <button type="button" className="success-close" aria-label="Close" onClick={() => setClosed(true)}>
            &times;
          </button>
        </div>
      ) : null}
      {errors.form ? (
        <div className="alert alert-danger" role="alert">
          {errors.form}
        </div>
      ) : null}
      <form ref={form} action={formAction} noValidate className={className} aria-label={ariaLabel}>
        <div className={rowClass}>
          {children}
          <div className={plain ? "col-lg-12 input-area" : "col-12"}>
            <Recaptcha ref={captcha} formRef={form} invalid={Boolean(errors.captcha)} />
            {errors.captcha ? (
              <div className="error-text" role="alert">
                {errors.captcha}
              </div>
            ) : null}
          </div>
          <div className={plain ? "col-lg-12" : "col-12"}>
            {plain ? (
              <div className="input-area">
                <button type="submit" className="theme-btn1" disabled={pending} aria-busy={pending || undefined}>
                  {pending ? "Sending…" : submitText} <BtnArrows />
                </button>
              </div>
            ) : (
            <button type="submit" className="theme-btn1" disabled={pending} aria-busy={pending || undefined}>
              {pending ? "Sending…" : submitText} <BtnArrows />
            </button>
            )}
          </div>
        </div>
      </form>
    </Ctx.Provider>
  );
}

/** Text / email / date / textarea / select field with label + error, like the old Bootstrap forms.
 *  plain = theme contact-form look: placeholder only (label kept for screen readers). */
export function Field({ name, label, type = "text", required = false, col = "col-12", options, placeholder, autoComplete, defaultValue = "", min, inputMode, plain = false }) {
  const { errors, values, version } = useContext(Ctx);
  const id = `f-${name}`;
  const err = errors[name];
  const common = {
    id,
    name,
    defaultValue: values[name] ?? defaultValue,
    "aria-invalid": err ? true : undefined,
    "aria-describedby": err ? `${id}-err` : undefined,
    "aria-required": required || undefined,
    autoComplete,
    placeholder,
  };
  if (plain) {
    return (
      <div className={col} key={`${name}-${version}`}>
        <div className="input-area">
          <label htmlFor={id} className="visually-hidden">
            {label}
          </label>
          {type === "textarea" ? <textarea {...common} placeholder={placeholder ?? label} /> : <input type={type} inputMode={inputMode} {...common} placeholder={placeholder ?? label} />}
          {err ? (
            <div className="error-text" id={`${id}-err`}>
              {err}
            </div>
          ) : null}
        </div>
      </div>
    );
  }
  return (
    <div className={col} key={`${name}-${version}`}>
      <label htmlFor={id} className="form-label">
        {label} {required ? <span className="text-danger" aria-hidden="true">*</span> : null}
      </label>
      {type === "textarea" ? (
        <textarea className="form-control" {...common} />
      ) : type === "select" ? (
        <select className="form-select" {...common}>
          {options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      ) : (
        <input type={type} className="form-control" min={min} inputMode={inputMode} {...common} />
      )}
      {err ? (
        <div className="error-text" id={`${id}-err`}>
          {err}
        </div>
      ) : null}
    </div>
  );
}

/** Radio buttons in a row (appraisal type, contact method). */
export function Radios({ name, legend, options, required = false, col = "col-12", defaultValue }) {
  const { errors, values, version } = useContext(Ctx);
  const gid = useId();
  const current = values[name] ?? defaultValue;
  const err = errors[name];
  return (
    <fieldset className={col} key={`${name}-${version}-${current}`} aria-describedby={err ? `${gid}-err` : undefined}>
      <legend className="form-label d-block fs-6">
        {legend} {required ? <span className="text-danger" aria-hidden="true">*</span> : null}
      </legend>
      <div className="radio-group">
        {options.map((o) => (
          <div className="form-check" key={o.value}>
            <input className="form-check-input" type="radio" name={name} id={`${gid}-${o.value}`} value={o.value} defaultChecked={current === o.value} />
            <label className="form-check-label" htmlFor={`${gid}-${o.value}`}>
              {o.label}
            </label>
          </div>
        ))}
      </div>
      {err ? (
        <div className="error-text" id={`${gid}-err`}>
          {err}
        </div>
      ) : null}
    </fieldset>
  );
}
