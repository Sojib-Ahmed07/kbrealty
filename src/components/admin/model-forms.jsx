// src/components/admin/model-forms.jsx
"use client";
// 3D Tour tab of the admin property page (new — the old admin had no 3D). Same Bootstrap markup and buttons as the
// other tabs (property-forms.jsx). The .glb goes straight from the browser to Supabase Storage with a % bar, so big
// files don't hit Vercel's 4.5 MB request limit. Actions: src/lib/actions/admin/models.js.
import { useActionState, useState, useTransition } from "react";
import { faArrowDown, faArrowUp, faCube, faSave, faTrash, faUpload } from "fa6-solid";
import Icon from "@/components/ui/icon";
import { attachModel, deleteModelAction, modelUploadTarget, moveModel, saveModel } from "@/lib/actions/admin/models";

const MAX_MB = 50;
const mb = (n) => `${(n / 1024 / 1024).toFixed(1)} MB`;

function Feedback({ msg }) {
    return msg ? <div className="invalid-feedback d-block">{msg}</div> : null;
}

/** title / credit / start-view inputs, shared by the add form and each tab's edit form */
function ModelFields({ idp, values = {}, errors = {}, disabled }) {
    const f = (name) => `${idp}_${name}`;
    return (
        <>
            <div className="row">
                <div className="col-md-6 mb-3">
                    <label htmlFor={f("title")} className="form-label">
                        Tab Title <span className="text-danger">*</span>
                    </label>
                    <input
                        type="text"
                        className={`form-control${errors.title ? " is-invalid" : ""}`}
                        id={f("title")}
                        name="title"
                        maxLength={60}
                        placeholder="e.g. Whole House, Ground Floor, First Floor"
                        defaultValue={values.title ?? ""}
                        disabled={disabled}
                    />
                    <Feedback msg={errors.title} />
                </div>
                <div className="col-md-6 mb-3">
                    <label htmlFor={f("credit")} className="form-label">
                        Credit Line <span className="text-muted small">(optional)</span>
                    </label>
                    <input
                        type="text"
                        className={`form-control${errors.credit ? " is-invalid" : ""}`}
                        id={f("credit")}
                        name="credit"
                        maxLength={500}
                        placeholder="Licence text some models need, shown under the viewer"
                        defaultValue={values.credit ?? ""}
                        disabled={disabled}
                    />
                    <Feedback msg={errors.credit} />
                </div>
            </div>
            <div className="row">
                <div className="col-md-6 mb-3">
                    <label htmlFor={f("cameraOrbit")} className="form-label">
                        Start Angle <span className="text-muted small">(optional)</span>
                    </label>
                    <input
                        type="text"
                        className={`form-control${errors.cameraOrbit ? " is-invalid" : ""}`}
                        id={f("cameraOrbit")}
                        name="cameraOrbit"
                        maxLength={60}
                        placeholder="e.g. -20deg 75deg 34m"
                        defaultValue={values.cameraOrbit ?? ""}
                        disabled={disabled}
                    />
                    <Feedback msg={errors.cameraOrbit} />
                </div>
                <div className="col-md-6 mb-3">
                    <label htmlFor={f("cameraTarget")} className="form-label">
                        Look-at Point <span className="text-muted small">(optional)</span>
                    </label>
                    <input
                        type="text"
                        className={`form-control${errors.cameraTarget ? " is-invalid" : ""}`}
                        id={f("cameraTarget")}
                        name="cameraTarget"
                        maxLength={60}
                        placeholder="e.g. 5m 3m -6m"
                        defaultValue={values.cameraTarget ?? ""}
                        disabled={disabled}
                    />
                    <Feedback msg={errors.cameraTarget} />
                </div>
            </div>
            <p className="text-muted small mb-3">Leave the start angle and look-at point empty and the viewer frames the whole model by itself.</p>
        </>
    );
}

/** "Add 3D Tab": checks the file, uploads it straight to Supabase (with %), then saves the tab. */
function AddModel({ propertyId, models = 0 }) {
    const [state, setState] = useState(null); // { errors } | { message }
    const [pct, setPct] = useState(null);
    const errors = state?.errors ?? {};

    async function submit(e) {
        e.preventDefault();
        const form = e.currentTarget;
        const file = form.elements.model.files?.[0];
        const values = {
            title: form.elements.title.value,
            credit: form.elements.credit.value,
            cameraOrbit: form.elements.cameraOrbit.value,
            cameraTarget: form.elements.cameraTarget.value,
        };
        setState(null);
        // quick checks in the browser (the server checks again)
        if (!file) return setState({ errors: { model: "Please choose a .glb file." } });
        if (!/\.glb$/i.test(file.name)) return setState({ errors: { model: "The model must be a .glb file (binary glTF)." } });
        if (file.size > MAX_MB * 1024 * 1024)
            return setState({ errors: { model: `The model may not be bigger than ${MAX_MB} MB (this one is ${mb(file.size)}). Run npm run model:optimize on it first.` } });
        const magic = new TextDecoder().decode(await file.slice(0, 4).arrayBuffer());
        if (magic !== "glTF") return setState({ errors: { model: "This file is not a binary glTF model (.glb)." } });

        setPct(0);
        const target = await modelUploadTarget(propertyId, { ...values, size: file.size });
        if (!target.ok) {
            setPct(null);
            return setState(target);
        }
        const sent = await new Promise((resolve) => {
            const xhr = new XMLHttpRequest();
            xhr.open("PUT", target.uploadUrl);
            xhr.setRequestHeader("content-type", "model/gltf-binary");
            xhr.setRequestHeader("cache-control", "max-age=31536000");
            xhr.upload.onprogress = (ev) => ev.lengthComputable && setPct(Math.round((ev.loaded / ev.total) * 100));
            xhr.onload = () => resolve(xhr.status >= 200 && xhr.status < 300);
            xhr.onerror = () => resolve(false);
            xhr.send(file);
        });
        if (!sent) {
            setPct(null);
            return setState({ message: "Upload failed. Please check your connection and try again." });
        }
        const res = await attachModel(propertyId, { key: target.key, ...values }); // success → page reloads with a message
        if (res && res.ok === false) {
            setPct(null);
            setState(res);
        }
    }

    const busy = pct !== null;
    return (
        <form onSubmit={submit} noValidate>
            {state?.message ? (
                <div className="alert alert-danger" role="alert">
                    {state.message}
                </div>
            ) : null}
            <fieldset disabled={busy} style={{ display: "contents" }}>
                <div className="mb-3">
                    <label htmlFor="model" className="form-label">
                        3D Model File (.glb) <span className="text-danger">*</span>
                    </label>
                    <input type="file" className={`form-control${errors.model ? " is-invalid" : ""}`} id="model" name="model" accept=".glb,model/gltf-binary" />
                    <Feedback msg={errors.model} />
                    <div className="form-text">Up to {MAX_MB} MB. Shrink big models first with: npm run model:optimize -- &quot;path\to\model.glb&quot;</div>
                </div>
                <ModelFields idp="new" errors={errors} />
            </fieldset>
            {busy ? (
                <div className="progress mb-3" role="progressbar" aria-label="Upload progress" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
                    <div className="progress-bar bg-warning text-dark" style={{ width: `${pct}%` }}>
                        {pct}%
                    </div>
                </div>
            ) : null}
            <div className="d-flex gap-2 mt-2">
                <button type="submit" className="btn btn-primary" disabled={busy}>
                    <Icon icon={faUpload} /> {busy ? (pct < 100 ? `Uploading ${pct}%…` : "Checking…") : models ? "Add Another 3D Tab" : "Upload 3D Model"}
                </button>
            </div>
        </form>
    );
}

/** One existing tab: edit form + order + delete */
function ModelCard({ propertyId, m, index, count, readOnly }) {
    const [state, formAction, saving] = useActionState(saveModel.bind(null, propertyId, m.id), null);
    const [busy, start] = useTransition();
    const errors = state?.errors ?? {};
    const disabled = readOnly || saving || busy;
    const shown = state?.ok === false && state.values ? { ...m, ...state.values } : m;
    return (
        <div className="card mb-3">
            <div className="card-header bg-white d-flex flex-wrap align-items-center gap-2">
                <Icon icon={faCube} className="text-warning" />
                <strong>
                    {index + 1}. {m.title}
                </strong>
                {m.isActive ? <span className="badge bg-success">Shown</span> : <span className="badge bg-secondary">Hidden</span>}
                <span className="text-muted small">{m.fileSize ? mb(m.fileSize) : ""}</span>
                <a href={m.url} className="small" target="_blank" rel="noopener noreferrer">
                    Download file
                </a>
                {readOnly ? null : (
                    <div className="ms-auto d-flex gap-1">
                        <button
                            type="button"
                            className="btn btn-sm btn-outline-secondary"
                            aria-label={`Move ${m.title} up`}
                            disabled={disabled || index === 0}
                            onClick={() => start(() => moveModel(propertyId, m.id, -1))}
                        >
                            <Icon icon={faArrowUp} />
                        </button>
                        <button
                            type="button"
                            className="btn btn-sm btn-outline-secondary"
                            aria-label={`Move ${m.title} down`}
                            disabled={disabled || index === count - 1}
                            onClick={() => start(() => moveModel(propertyId, m.id, 1))}
                        >
                            <Icon icon={faArrowDown} />
                        </button>
                    </div>
                )}
            </div>
            <div className="card-body">
                <form action={formAction} noValidate>
                    {state?.message ? (
                        <div className="alert alert-danger" role="alert">
                            {state.message}
                        </div>
                    ) : null}
                    <ModelFields key={JSON.stringify(shown)} idp={`m${m.id}`} values={shown} errors={errors} disabled={disabled} />
                    <div className="form-check form-switch mb-3">
                        <input className="form-check-input" type="checkbox" role="switch" id={`m${m.id}_active`} name="isActive" value="1" defaultChecked={shown.isActive} key={String(shown.isActive)} disabled={disabled} />
                        <label className="form-check-label" htmlFor={`m${m.id}_active`}>
                            Show this tab on the website
                        </label>
                    </div>
                    {readOnly ? null : (
                        <div className="d-flex gap-2">
                            <button type="submit" className="btn btn-primary btn-sm" disabled={disabled}>
                                <Icon icon={faSave} /> Save
                            </button>
                            <button
                                type="button"
                                className="btn btn-danger btn-sm ms-auto"
                                disabled={disabled}
                                onClick={() => window.confirm(`Delete the "${m.title}" 3D tab? The model file is removed too.`) && start(() => deleteModelAction(propertyId, m.id))}
                            >
                                <Icon icon={faTrash} /> Delete
                            </button>
                        </div>
                    )}
                </form>
            </div>
        </div>
    );
}

export function ModelsPane({ propertyId, models, readOnly, configured }) {
    return (
        <>
            <h5 className="fw-bold text-dark mb-3">3D Tour</h5>
            <p className="text-muted small">
                Each 3D model becomes a tab on the property page (for example Whole House, Ground Floor, First Floor). Visitors can spin, zoom and walk around it.
            </p>
            <p className="text-muted small">
                <strong>Several models?</strong> Add them one at a time: upload the first, and this form is ready again for the next. They appear below in the order the
                website shows them (change it with the arrows).
            </p>
            {readOnly ? null : configured ? (
                <AddModel propertyId={propertyId} models={models.length} />
            ) : (
                <div className="alert alert-warning" role="alert">
                    3D storage is not set up yet: add SUPABASE_URL and SUPABASE_SECRET_KEY to the environment and run npm run model:setup.
                </div>
            )}
            <hr />
            <label className="form-label">Current 3D Tabs</label>
            {models.length ? (
                models.map((m, i) => <ModelCard key={m.id} propertyId={propertyId} m={m} index={i} count={models.length} readOnly={readOnly} />)
            ) : (
                <div className="alert alert-info">No 3D models yet</div>
            )}
        </>
    );
}