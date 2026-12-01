// src/components/admin/spec-form.jsx
"use client";
// Draws an old admin Blade form from its parsed layout (src/lib/admin/specs.json) with exactly the old markup:
// card → validation box → card-body p-4 → fields / rows / <hr> → buttons. Also does what the old page scripts did:
// image drop zone with preview, TinyMCE for rich text. Values typed before an error are kept.
import { startTransition, useActionState, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { faCloudUploadAlt, faExclamationCircle, faSave, faTimes } from "fa6-solid";
import Icon from "@/components/ui/icon";
import MapPicker from "@/components/admin/map-picker";
import { shrinkFormData } from "@/lib/client/shrink";

function ErrorBox({ errors, message }) {
  const [open, setOpen] = useState(true);
  const list = Object.values(errors);
  if (!open || (!list.length && !message)) return null;
  return (
    <div className="alert alert-danger alert-dismissible fade show m-4 mb-0" role="alert">
      <Icon icon={faExclamationCircle} /> {message ?? "Please fix the errors below"}
      {list.length ? (
        <ul className="mt-2 mb-0">
          {list.map((e, i) => (
            <li key={i}>{e}</li>
          ))}
        </ul>
      ) : null}
      <button type="button" className="btn-close" aria-label="Close" onClick={() => setOpen(false)} />
    </div>
  );
}

function ImageField({ f, err, current }) {
  const input = useRef(null);
  const [preview, setPreview] = useState(null);
  const [over, setOver] = useState(false);
  const show = (file) => {
    if (!file) return;
    const r = new FileReader();
    r.onload = (e) => setPreview(e.target.result);
    r.readAsDataURL(file);
  };
  const create = f.variant === "create";
  return (
    <>
      <label className="form-label fw-500" htmlFor={`${f.name}Input`}>
        {f.label} {f.req ? <span className="text-danger">*</span> : null}
      </label>
      {!create && current ? (
        <div className="mb-3">
          <p className="text-muted small mb-2">Current Image:</p>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={current} alt="current" className="img-thumbnail" style={{ maxWidth: 200, maxHeight: 200 }} />
        </div>
      ) : null}
      <div
        className={`image-drop-zone${over ? " dragover" : ""}`}
        role="button"
        tabIndex={0}
        aria-label={`${f.label}: ${f.dropText}`}
        onClick={() => input.current?.click()}
        onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), input.current?.click())}
        onDragOver={(e) => {
          e.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setOver(false);
          if (e.dataTransfer.files.length) {
            input.current.files = e.dataTransfer.files;
            show(e.dataTransfer.files[0]);
          }
        }}
      >
        {create ? (
          <i className="text-primary" style={{ fontSize: 30, display: "block", marginBottom: 10 }}>
            <Icon icon={faCloudUploadAlt} />
          </i>
        ) : (
          <i>
            <Icon icon={faCloudUploadAlt} />
          </i>
        )}
        <p className="text-muted small mb-0">{f.dropText}</p>
        <input
          type="file"
          name={f.name}
          id={`${f.name}Input`}
          ref={input}
          accept={f.accept}
          className="d-none"
          onChange={(e) => show(e.target.files[0])}
        />
      </div>
      {create ? (
        <div className={`mt-3${preview ? "" : " d-none"}`}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={preview ?? undefined} alt="preview" className="img-thumbnail" style={{ maxWidth: 200, maxHeight: 200 }} />
        </div>
      ) : (
        <div className="image-preview" style={{ display: preview ? "block" : "none" }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={preview ?? undefined} alt="preview" className="img-thumbnail" />
        </div>
      )}
      {err ? <div className="text-danger small mt-2">{err}</div> : null}
    </>
  );
}

let tinyLoading = null;
function loadTiny() {
  if (window.tinymce) return Promise.resolve(window.tinymce);
  tinyLoading ??= new Promise((ok, fail) => {
    const s = document.createElement("script");
    s.src = "/admin/js/tinymce/tinymce.min.js";
    s.onload = () => ok(window.tinymce);
    s.onerror = fail;
    document.head.appendChild(s);
  });
  return tinyLoading;
}

function RichText({ f, value, err }) {
  const id = f.id ?? `${f.name}Id`;
  useEffect(() => {
    let editor;
    loadTiny().then((tinymce) => {
      tinymce
        .init({
          selector: `#${id}`,
          license_key: "gpl",
          height: 400,
          font_size_formats: "8px 10px 12px 13px 14px 15px 16px 17px 18px 19px 20px 24px 28px 32px 36px 48px 60px",
          line_height_formats: "1 1.2 1.4 1.5 1.6 1.7 1.8 2 2.5 3",
          plugins: "lists table code fullscreen",
          toolbar:
            "undo redo | styles | fontsize lineheight | bold italic underline | forecolor backcolor | alignleft aligncenter alignright alignjustify | bullist numlist outdent indent | table | code | fullscreen",
          branding: false,
          promotion: false,
          statusbar: false,
          setup: (ed) => ed.on("change input undo redo", () => ed.save()),
        })
        .then((eds) => (editor = eds[0]));
    });
    return () => editor?.remove();
  }, [id]);
  return (
    <>
      <label htmlFor={id} className="form-label fw-500">
        {f.label} {f.req ? <span className="text-danger">*</span> : null}
      </label>
      <textarea className={`form-control${err ? " is-invalid" : ""}`} id={id} name={f.name} rows={f.rows} defaultValue={value ?? ""} />
      {err ? <div className="invalid-feedback d-block">{err}</div> : null}
    </>
  );
}

function Field({ f, ctx }) {
  const { values, errors, current, options } = ctx;
  const err = errors[f.name];
  const v = values[f.name];
  const id = f.id ?? (f.type === "switch" ? f.name.replace(/_(\w)/g, (_, c) => c.toUpperCase()) : f.name);
  const inv = err ? " is-invalid" : "";
  let body;
  if (f.type === "image") body = <ImageField f={f} err={err} current={current[f.name]} />;
  else if (f.type === "richtext") body = <RichText f={f} value={v} err={err} />;
  else if (f.type === "switch" && f.bare)
    body = (
      <>
        <input className="form-check-input" type="checkbox" id={id} name={f.name} value="1" defaultChecked={v === undefined ? f.defaultOn : v === true || v === "1"} />
        <label className="form-check-label" htmlFor={id}>
          {f.switchLabel}
        </label>
      </>
    );
  else if (f.type === "switch")
    body = (
      <>
        <label className="form-label fw-500">{f.label}</label>
        <div className="form-check form-switch pt-2">
          <input className="form-check-input" type="checkbox" name={f.name} value="1" id={id} defaultChecked={v === undefined ? f.defaultOn : v === true || v === "1"} />
          <label className="form-check-label" htmlFor={id}>
            {f.switchLabel}
          </label>
        </div>
      </>
    );
  else {
    const common = {
      id,
      name: f.name,
      placeholder: f.ph,
      required: f.req || undefined,
      autoComplete: f.ac,
      "aria-invalid": err ? true : undefined,
    };
    const control =
      f.type === "textarea" ? (
        <textarea className={`${f.cls ?? "form-control"}${inv}`} rows={f.rows} defaultValue={v ?? ""} {...common} />
      ) : f.type === "select" ? (
        <select
          className={`${f.cls ?? "form-select"}${inv}`}
          defaultValue={v == null ? "" : String(v)}
          {...common}
          onChange={f.name === "category_id" ? (e) => ctx.setParent(e.target.value) : undefined}
        >
          {f.placeholderOption != null ? <option value="">{f.placeholderOption}</option> : null}
          {(options[f.name] ?? f.options ?? [])
            .filter((o) => o.parent === undefined || o.parent === ctx.parent)
            .map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
        </select>
      ) : (
        <input type={f.type} className={`${f.cls ?? "form-control"}${inv}`} defaultValue={v ?? ""} min={f.min} max={f.max} step={f.step} {...common} />
      );
    const grouped = f.group ? (
      <div className="input-group">
        {f.group.prefix ? <span className="input-group-text">{f.group.prefix}</span> : null}
        {control}
        {f.group.unit ? (
          <select className="form-select" name={f.group.unit.name} style={{ maxWidth: 100 }} defaultValue={values[f.group.unit.name] ?? undefined} aria-label={`${f.label} unit`}>
            {f.group.unit.options.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        ) : null}
      </div>
    ) : (
      control
    );
    body = (
      <>
        <label htmlFor={id} className="form-label fw-500">
          {f.label} {f.req ? <span className="text-danger">*</span> : null}
        </label>
        {grouped}
        {f.help ? <small className="text-muted">{f.help}</small> : null}
        {err ? <div className="invalid-feedback d-block">{err}</div> : null}
      </>
    );
  }
  return f.wrap ? <div className={f.wrap}>{body}</div> : body;
}

function Items({ items, ctx }) {
  return items.map((it, i) => {
    switch (it.t) {
      case "field":
        return <Field key={i} f={it} ctx={ctx} />;
      case "hr":
        return <hr key={i} className={it.cls || undefined} />;
      case "map":
        return <MapPicker key={i} wrap={it.wrap} values={ctx.values} />;
      case "row":
        return (
          <div key={i} className={it.cls}>
            {it.cols.map((c, j) => (
              <div key={j} className={c.cls}>
                <Items items={c.items} ctx={ctx} />
              </div>
            ))}
          </div>
        );
      case "box": {
        const Tag = it.tag;
        return (
          <Tag key={i} className={it.cls || undefined}>
            <Items items={it.items} ctx={ctx} />
          </Tag>
        );
      }
      case "buttons": {
        const submit = (
          <button type="submit" className="btn btn-primary" style={it.submitStyle ? { backgroundColor: "#1A47FB" } : undefined} disabled={ctx.readOnly}>
            <Icon icon={faSave} /> {ctx.pending ? "Saving…" : it.submit}
          </button>
        );
        if (!it.cls) return <span key={i}>{submit}</span>;
        return (
          <div key={i} className={it.cls}>
            {submit}
            {it.cancel && ctx.cancelHref ? (
              <Link href={ctx.cancelHref} className="btn btn-secondary">
                <Icon icon={faTimes} /> {it.cancel}
              </Link>
            ) : null}
          </div>
        );
      }
      case "html": {
        const Tag = it.tag;
        return <Tag key={i} className={it.cls || undefined} dangerouslySetInnerHTML={{ __html: it.html }} />;
      }
      default:
        return null;
    }
  });
}

/**
 * @param {{ layout: any[], values: object, current: object, options: object, action: Function, cancelHref?: string,
 *           readOnly?: boolean, autoComplete?: string }} props
 */
export default function SpecForm({ layout, values, current, options, action, cancelHref, readOnly = false, autoComplete, bare = false }) {
  const [state, formAction, pending] = useActionState(action, null);
  const [version, setVersion] = useState(0);
  const [parent, setParent] = useState(values.category_id ?? "");
  useEffect(() => {
    if (state) setVersion((n) => n + 1);
  }, [state]);
  const failed = state && !state.ok;
  const ctx = {
    values: failed ? { ...values, ...(state.values ?? {}), ...switchesOff(layout, state.values) } : values,
    errors: failed ? (state.errors ?? {}) : {},
    current,
    options,
    cancelHref,
    readOnly,
    pending,
    parent,
    setParent,
  };
  const form = (
    <form
      action={formAction}
      encType="multipart/form-data"
      autoComplete={autoComplete}
      key={version}
      onSubmit={async (e) => {
        // big photos are shrunk in the browser first (Vercel accepts at most 4.5 MB per request)
        const files = [...new FormData(e.currentTarget).values()].filter((v) => typeof v !== "string" && v.size > 3.5 * 1024 * 1024);
        if (!files.length) return;
        e.preventDefault();
        const fd = await shrinkFormData(new FormData(e.currentTarget));
        startTransition(() => formAction(fd));
      }}
    >
      <fieldset disabled={readOnly} style={{ display: "contents" }}>
        <Items items={layout} ctx={ctx} />
      </fieldset>
    </form>
  );
  if (bare)
    return (
      <>
        {failed ? <ErrorBox key={version} errors={state.errors ?? {}} message={state.message} /> : null}
        {form}
      </>
    );
  return (
    <div className="card shadow-sm border-0">
      {failed ? <ErrorBox key={version} errors={state.errors ?? {}} message={state.message} /> : null}
      <div className="card-body p-4">{form}</div>
    </div>
  );
}

/** a switch that was off isn't sent with the form — remember it as off */
function switchesOff(layout, sent = {}) {
  const out = {};
  const walk = (items) =>
    items.forEach((it) => {
      if (it.t === "field" && it.type === "switch" && !(it.name in sent)) out[it.name] = false;
      it.cols?.forEach((c) => walk(c.items));
      if (it.items) walk(it.items);
    });
  walk(layout);
  return out;
}
