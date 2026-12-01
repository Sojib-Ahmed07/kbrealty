// src/components/property/inquiry-form.jsx
"use client";
// "Contact Seller" enquiry form (old property-details.blade.php): floating labels, red border on empty required
// fields and on a non-Australian phone number, reCAPTCHA, success / error message above the agents.
import { useActionState, useEffect, useRef, useState } from "react";
import { BtnArrows } from "@/components/ui/svg";
import Recaptcha from "@/components/ui/recaptcha";
import { looksLikeAuPhone } from "@/lib/forms";

const REQUIRED = ["name", "phone", "message"];

export default function InquiryForm({ action, sourcePage, children }) {
  const [state, formAction, pending] = useActionState(action, null);
  const [bad, setBad] = useState({});
  const [closed, setClosed] = useState(false);
  const form = useRef(null);
  const captcha = useRef(null);

  useEffect(() => {
    if (!state) return;
    setClosed(false);
    if (state.ok) {
      form.current?.reset();
      setBad({});
    } else if (state.fieldErrors) {
      setBad((b) => ({ ...b, ...Object.fromEntries(Object.keys(state.fieldErrors).map((k) => [k, true])) }));
    }
    captcha.current?.reset();
  }, [state]);

  const check = (el) => {
    const name = el.name;
    if (!REQUIRED.includes(name)) return true;
    let ok = el.value.trim().length > 0;
    if (ok && name === "phone") ok = looksLikeAuPhone(el.value);
    setBad((b) => ({ ...b, [name]: !ok }));
    return ok;
  };

  const onSubmit = (e) => {
    const els = form.current.elements;
    let ok = true;
    let first = null;
    for (const n of REQUIRED) {
      const el = els.namedItem(n);
      if (!check(el)) {
        ok = false;
        first ??= el;
      }
    }
    const token = captcha.current?.getResponse();
    if (process.env.NEXT_PUBLIC_RECAPTCHA_SITE_KEY && !token) {
      setBad((b) => ({ ...b, captcha: true }));
      ok = false;
    } else setBad((b) => ({ ...b, captcha: false }));
    if (!ok) {
      e.preventDefault();
      first?.focus();
    }
  };

  const v = state && !state.ok ? state.values ?? {} : {};
  const field = (name, label, type = "text", extra = {}) => (
    <div className="input-area floating-field">
      {type === "textarea" ? (
        <textarea
          id={`inq_${name}`}
          name={name}
          placeholder=" "
          defaultValue={v[name]}
          key={`${name}-${state?.ok ? "sent" : "edit"}`}
          className={bad[name] ? "field-error" : undefined}
          aria-invalid={bad[name] || undefined}
          onBlur={(e) => check(e.target)}
          onInput={(e) => bad[name] && check(e.target)}
          {...extra}
        />
      ) : (
        <input
          type={type}
          id={`inq_${name}`}
          name={name}
          placeholder=" "
          defaultValue={v[name]}
          key={`${name}-${state?.ok ? "sent" : "edit"}`}
          className={bad[name] ? "field-error" : undefined}
          aria-invalid={bad[name] || undefined}
          onBlur={(e) => check(e.target)}
          onInput={(e) => bad[name] && check(e.target)}
          {...extra}
        />
      )}
      <label htmlFor={`inq_${name}`}>{label}</label>
    </div>
  );

  return (
    <>
      {state?.ok && !closed ? (
        <>
          <div className="alert alert-success" role="status" style={{ position: "relative" }}>
            {state.message}
            <button type="button" className="success-close" aria-label="Close" onClick={() => setClosed(true)}>
              &times;
            </button>
          </div>
          <div className="space16" />
        </>
      ) : null}
      {state && !state.ok && state.errors?.length ? (
        <>
          <div className="alert alert-danger" role="alert">
            <ul className="mb-0">
              {state.errors.map((e) => (
                <li key={e}>{e}</li>
              ))}
            </ul>
          </div>
          <div className="space16" />
        </>
      ) : null}

      {children}

      <div className="space10" />
      <form ref={form} action={formAction} onSubmit={onSubmit} className="inquiry-form" noValidate aria-label="Contact the seller">
        <input type="hidden" name="source_page" value={sourcePage} />
        {field("name", "Full Name *", "text", { autoComplete: "name", required: true })}
        {field("phone", "Phone Number *", "tel", { autoComplete: "tel", required: true, inputMode: "tel" })}
        {field("email", "Email Address", "email", { autoComplete: "email" })}
        {field("message", "Your Message *", "textarea", { required: true })}
        <div className="input-area">
          <Recaptcha ref={captcha} formRef={form} invalid={bad.captcha} />
        </div>
        <div className="input-area">
          <button type="submit" className="theme-btn1" disabled={pending} aria-busy={pending || undefined}>
            {pending ? "Sending…" : "Send"} <BtnArrows />
          </button>
        </div>
      </form>
    </>
  );
}
