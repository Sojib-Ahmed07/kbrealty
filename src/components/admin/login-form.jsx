// src/components/admin/login-form.jsx
"use client";
// The login form: email, password with show/hide, error box. Sends to the `login` server action.
import { useActionState, useState } from "react";
import { faCircleExclamation, faEye, faEyeSlash } from "fa6-solid";
import Icon from "@/components/ui/icon";
import { login } from "@/app/kb-admin/actions";

export default function LoginForm({ next }) {
  const [state, action, pending] = useActionState(login, null);
  const [show, setShow] = useState(false);
  return (
    <>
      {state?.error ? (
        <div className="alert alert-danger" role="alert">
          <Icon icon={faCircleExclamation} /> <strong>Error!</strong> {state.error}
        </div>
      ) : null}
      <form action={action} noValidate>
        <input type="hidden" name="next" value={next} />
        <div className="form-group">
          <label htmlFor="email">Email Address</label>
          <input
            type="email"
            id="email"
            name="email"
            placeholder="Enter email"
            required
            autoComplete="username"
            defaultValue={state?.email ?? ""}
            key={state?.email ?? ""}
            aria-invalid={state?.error ? true : undefined}
          />
        </div>
        <div className="form-group">
          <label htmlFor="password">Password</label>
          <div className="password-container">
            <input type={show ? "text" : "password"} id="password" name="password" placeholder="Enter password" required autoComplete="current-password" />
            <button
              type="button"
              className="toggle-password"
              onClick={() => setShow((s) => !s)}
              aria-label={show ? "Hide password" : "Show password"}
              aria-pressed={show}
            >
              <Icon icon={show ? faEyeSlash : faEye} />
            </button>
          </div>
        </div>
        <button type="submit" className={`login-btn${pending ? " btn-loading" : ""}`} disabled={pending} aria-busy={pending || undefined}>
          {pending ? <span className="visually-hidden">Signing in…</span> : "Sign In"}
        </button>
      </form>
    </>
  );
}
