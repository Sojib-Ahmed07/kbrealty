// src/components/admin/property-forms.jsx
"use client";
// Employees / Amenities / Images / Video / Delete tabs of the property page — the old markup, with the old
// confirm() questions. Each form posts to its action in src/lib/actions/admin/property.js.
import { startTransition, useActionState, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { faExclamationTriangle, faSave, faTrash, faUpload } from "fa6-solid";
import Icon from "@/components/ui/icon";
import { attachVideo, deleteImage, deleteProperty, deleteVideoAction, videoUploadTarget } from "@/lib/actions/admin/property";
import { shrinkImage } from "@/lib/client/shrink";

function Errors({ state }) {
  if (!state || state.ok !== false) return null;
  const list = Object.values(state.errors ?? {});
  return (
    <div className="alert alert-danger" role="alert">
      {state.message ?? list.join(" ")}
    </div>
  );
}

export function CheckList({ action, name, items, checked, empty, submit, readOnly }) {
  const [state, formAction, pending] = useActionState(action, null);
  return (
    <form action={formAction}>
      <Errors state={state} />
      <fieldset disabled={readOnly || pending} style={{ display: "contents" }}>
        <div className="row">
          {items.length ? (
            items.map((it) => (
              <div key={it.id} className="col-md-6 col-lg-4 mb-3">
                <div className="form-check">
                  <input type="checkbox" name={`${name}[]`} value={it.id} id={`${name.replace(/s$/, "")}_${it.id}`} className="form-check-input" defaultChecked={checked.includes(it.id)} />
                  <label className="form-check-label" htmlFor={`${name.replace(/s$/, "")}_${it.id}`}>
                    <strong>{it.label}</strong>
                  </label>
                </div>
              </div>
            ))
          ) : (
            <div className="col-12">
              <div className="alert alert-info">{empty}</div>
            </div>
          )}
        </div>
        {readOnly ? null : (
          <div className="d-flex gap-2 mt-4">
            <button type="submit" className="btn btn-primary">
              <Icon icon={faSave} /> {submit}
            </button>
          </div>
        )}
      </fieldset>
    </form>
  );
}

function DeleteImg({ propertyId, imageId }) {
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      className="btn btn-sm btn-danger w-100"
      disabled={pending}
      onClick={() => window.confirm("Are you sure you want to delete this image?") && start(() => deleteImage(propertyId, imageId))}
    >
      <Icon icon={faTrash} /> Delete
    </button>
  );
}

const GROUPS = [
  ["banner_images", "Banner Slider Images", "Upload 2-5 banner images (recommended size: 1200x600px)", "Upload Banner Images", "Current Banner Images", "banner_slider", "Banner", true],
  ["mini_images", "Mini Slider Images", "Upload 3-4 mini images (recommended size: 250x350px)", "Upload Mini Slider Images", "Current Mini Slider Images", "mini_slider", "Mini", true],
  ["360_image", "360° Images", "Upload 360° images (recommended size: 700x400px)", "Upload 360° Images", "Current 360 View Images", "360_view", "360 View", false],
  ["floor_plan_images", "Floor Plans", "Upload Floor Plan images (recommended size: 700x500px)", "Upload Floor Plan Images", "Current Floor Plan Images", "floor_plan", "Gallery", true],
];

export function ImagesForm({ action, propertyId, images, readOnly }) {
  const [state, setState] = useState(null);
  const [progress, setProgress] = useState(null);
  const router = useRouter();
  const errs = state?.errors ?? {};
  // one photo per request (Vercel accepts at most 4.5 MB per request); big photos are shrunk first
  async function upload(e) {
    e.preventDefault();
    const form = e.currentTarget;
    const jobs = [];
    for (const [field, , , , , , , multi] of GROUPS) {
      const input = form.elements[field];
      for (const f of input?.files ?? []) jobs.push([multi ? `${field}[]` : field, f]);
    }
    if (!jobs.length) return;
    setState(null);
    for (const [i, [name, file]] of jobs.entries()) {
      setProgress(`${i + 1} / ${jobs.length}`);
      const fd = new FormData();
      fd.append(name, await shrinkImage(file));
      fd.append("_more", "1");
      const res = await new Promise((resolve) => startTransition(async () => resolve(await action(null, fd))));
      if (res && res.ok === false) {
        setState(res);
        setProgress(null);
        return;
      }
    }
    form.reset();
    setProgress(null);
    router.replace(`/admin/property/${propertyId}?ok=images`, { scroll: false });
    router.refresh();
  }
  const pending = progress !== null;
  return (
    <form onSubmit={upload} encType="multipart/form-data">
      {GROUPS.map(([field, title, hint, label, curLabel, type, alt, multi], gi) => {
        const list = images.filter((i) => i.type === type);
        return (
          <div key={field}>
            {gi ? <hr /> : null}
            <div className="mb-4">
              <h6 className="fw-bold text-dark">{title}</h6>
              <p className="text-muted small">{hint}</p>
              {readOnly ? null : (
                <div className="mb-3">
                  <label htmlFor={field} className="form-label">
                    {label}
                  </label>
                  <input
                    type="file"
                    className={`form-control${errs[field] ? " is-invalid" : ""}`}
                    id={field}
                    name={multi ? `${field}[]` : field}
                    multiple={multi}
                    accept="image/*"
                  />
                  {errs[field] ? <div className="invalid-feedback d-block">{errs[field]}</div> : null}
                </div>
              )}
              {list.length ? (
                <div className="mb-3">
                  <label className="form-label">{curLabel}</label>
                  <div className="row">
                    {(multi ? list : list.slice(0, 1)).map((img) => (
                      <div key={img.id} className="col-md-3 mb-3">
                        <div className="card">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={img.src} className="card-img-top" alt={alt} loading="lazy" />
                          {readOnly ? null : (
                            <div className="card-body p-2">
                              <DeleteImg propertyId={propertyId} imageId={img.id} />
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ) : null}
            </div>
          </div>
        );
      })}
      {readOnly ? null : (
        <div className="d-flex gap-2 mt-4">
          <button type="submit" className="btn btn-primary" disabled={pending}>
            <Icon icon={faUpload} /> {pending ? `Uploading ${progress}…` : "Upload Images"}
          </button>
        </div>
      )}
    </form>
  );
}

export function VideoForm({ action, propertyId, video, readOnly }) {
  const [state, formAction, formPending] = useActionState(action, null);
  const [deleting, start] = useTransition();
  const [direct, setDirect] = useState(null); // { pct } while sending straight to the bucket, or { error }
  const err = direct?.error ?? state?.errors?.video;
  const pending = formPending || (direct && direct.pct !== undefined);
  // With bucket storage (Vercel) the file goes straight from the browser to the bucket, any size, like the old site.
  async function submit(e) {
    const file = e.currentTarget.elements.video?.files?.[0];
    if (!file) return; // the action answers "No video file uploaded"
    e.preventDefault();
    const target = await videoUploadTarget(propertyId, file.name, file.type, file.size);
    if (target.error) return setDirect({ error: target.error });
    if (!target.direct) {
      const fd = new FormData();
      fd.append("video", file);
      return startTransition(() => formAction(fd));
    }
    setDirect({ pct: 0 });
    if (target.direct === "blob") {
      // Vercel Blob: the browser uploads in parts straight to the store (any size); /api/admin/blob-upload checks we're an admin
      try {
        const { upload } = await import("@vercel/blob/client");
        const blob = await upload(target.pathname, file, {
          access: "public",
          handleUploadUrl: "/api/admin/blob-upload",
          contentType: file.type,
          multipart: file.size > 20 * 1024 * 1024,
          onUploadProgress: (ev) => setDirect({ pct: Math.round(ev.percentage) }),
        });
        const res = await attachVideo(propertyId, target.path, blob.url);
        if (res && res.ok === false) return setDirect({ error: res.message });
        return;
      } catch {
        return setDirect({ error: "Upload failed. Please try again." });
      }
    }
    const ok = await new Promise((resolve) => {
      const xhr = new XMLHttpRequest();
      xhr.open("PUT", target.url);
      xhr.setRequestHeader("content-type", target.contentType);
      xhr.upload.onprogress = (ev) => ev.lengthComputable && setDirect({ pct: Math.round((ev.loaded / ev.total) * 100) });
      xhr.onload = () => resolve(xhr.status >= 200 && xhr.status < 300);
      xhr.onerror = () => resolve(false);
      xhr.send(file);
    });
    if (!ok) return setDirect({ error: "Upload failed. Please try again." });
    const res = await attachVideo(propertyId, target.path);
    if (res && res.ok === false) setDirect({ error: res.message });
  }
  return (
    <>
      {readOnly ? null : (
        <form onSubmit={submit} action={formAction} encType="multipart/form-data">
          <div className="mb-3">
            <label htmlFor="video" className="form-label">
              Upload Video File
            </label>
            <input type="file" className={`form-control${err ? " is-invalid" : ""}`} id="video" name="video" accept="video/*" />
            {err ? <div className="invalid-feedback d-block">{err}</div> : null}
          </div>
          <div className="d-flex gap-2 mt-4">
            <button type="submit" className="btn btn-primary" disabled={pending}>
              <Icon icon={faUpload} /> {pending ? `Uploading${direct?.pct !== undefined ? ` ${direct.pct}%` : ""}…` : "Upload Video"}
            </button>
          </div>
        </form>
      )}
      <hr />
      {video ? (
        <div className="mb-3">
          <label className="form-label">Current Video</label>
          <video width="100%" controls preload="none" playsInline style={{ maxHeight: 400, objectFit: "contain" }}>
            <source src={video.src} />
            Your browser does not support the video tag.
          </video>
          {readOnly ? null : (
            <div className="card-body p-2">
              <button
                type="button"
                className="btn btn-sm btn-danger w-100"
                disabled={deleting}
                onClick={() => window.confirm("Delete this video?") && start(() => deleteVideoAction(propertyId, video.id))}
              >
                <Icon icon={faTrash} /> Delete
              </button>
            </div>
          )}
        </div>
      ) : null}
    </>
  );
}

export function DeletePane({ propertyId, readOnly }) {
  const [pending, start] = useTransition();
  return (
    <>
      <h5 className="fw-bold text-danger mb-3">Delete Property</h5>
      <p className="text-muted mb-3">Once you delete a property, there is no going back. Please be certain. </p>
      <div className="alert alert-danger" role="alert">
        <Icon icon={faExclamationTriangle} /> <strong>Warning!</strong> Deleting this property will permanently remove it from the system. This action cannot be
        undone.
      </div>
      <div className="d-flex gap-2">
        <button
          type="button"
          className="btn btn-danger"
          disabled={readOnly || pending}
          onClick={() =>
            window.confirm("Are you absolutely sure you want to delete this property? This cannot be undone.") && start(() => deleteProperty(propertyId))
          }
        >
          <Icon icon={faTrash} /> Delete Property Permanently
        </button>
      </div>
    </>
  );
}
