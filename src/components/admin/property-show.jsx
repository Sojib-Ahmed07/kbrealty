// src/components/admin/property-show.jsx
// The old property page (admin/property/show.blade.php): title + Back, messages, tabs Details / Employees / Amenities /
// Images / Video / Delete, plus the new 3D Tour tab (components/admin/model-forms.jsx).
import Link from "next/link";
import { asc, eq } from "drizzle-orm";
import { faArrowLeft } from "fa6-solid";
import Icon from "@/components/ui/icon";
import { db } from "@/db";
import * as t from "@/db/schema";
import specs from "@/lib/admin/specs.json";
import { byKey } from "@/lib/admin/resources";
import { media } from "@/lib/media";
import { canEdit } from "@/lib/auth/roles";
import { fieldNames, markRich, optionLists } from "@/components/admin/resource-pages";
import SpecForm from "@/components/admin/spec-form";
import PropertyTabs from "@/components/admin/property-tabs";
import { CheckList, DeletePane, ImagesForm, VideoForm } from "@/components/admin/property-forms";
import { DismissibleAlert } from "@/components/admin/alerts";
import { saveResource } from "@/lib/actions/admin/resource";
import { saveAmenities, saveEmployees, saveImages, saveVideoAction } from "@/lib/actions/admin/property";
import { ModelsPane } from "@/components/admin/model-forms";
import { modelsConfigured } from "@/lib/model-storage";

const camel = (s) => s.replace(/_(\w)/g, (_, c) => c.toUpperCase());
const OK = {
  created: ["success", "Property created successfully! Now assign employees, amenities, and upload images.", "details"],
  details: ["success", "Property updated successfully!", "details"],
  employees: ["success", "Employees assigned successfully!", "employees"],
  amenities: ["success", "Amenities assigned successfully!", "amenities"],
  images: ["success", "Images uploaded successfully!", "images"],
  "image-deleted": ["success", "Image deleted successfully!", "images"],
  "image-missing": ["danger", "Image not found", "images"],
  video: ["success", "Video uploaded successfully!", "video"],
  "video-deleted": ["success", "Video deleted successfully!", "video"],
  "no-video": ["danger", "No video file uploaded", "video"],
  "model-added": ["success", "3D model uploaded successfully!", "models"],
  "model-saved": ["success", "3D tab updated successfully!", "models"],
  "model-deleted": ["success", "3D model deleted successfully!", "models"],
};

export default async function PropertyShow({ id, user, search }) {
  const res = byKey("property");
  const [row] = await db.select().from(t.properties).where(eq(t.properties.id, id)).limit(1);
  if (!row) return null;
  const [employees, amenities, links, alinks, images, featured, options, models] = await Promise.all([
    db.select({ id: t.employees.id, f: t.employees.firstName, l: t.employees.lastName }).from(t.employees).where(eq(t.employees.isActive, true)).orderBy(asc(t.employees.firstName)),
    db.select({ id: t.amenities.id, label: t.amenities.name }).from(t.amenities).where(eq(t.amenities.isActive, true)).orderBy(asc(t.amenities.sortOrder)),
    db.select({ id: t.employeeProperty.employeeId }).from(t.employeeProperty).where(eq(t.employeeProperty.propertyId, id)),
    db.select({ id: t.amenityProperty.amenityId }).from(t.amenityProperty).where(eq(t.amenityProperty.propertyId, id)),
    db.select().from(t.propertyImages).where(eq(t.propertyImages.propertyId, id)).orderBy(asc(t.propertyImages.sortOrder), asc(t.propertyImages.id)),
    db.select({ id: t.featuredProperties.id }).from(t.featuredProperties).where(eq(t.featuredProperties.propertyId, id)).limit(1),
    optionLists(res),
    db.select().from(t.propertyModels).where(eq(t.propertyModels.propertyId, id)).orderBy(asc(t.propertyModels.sortOrder), asc(t.propertyModels.id)),
  ]);

  // Details form = the first form of the old page
  const layout = markRich(specs["property/show"].layout, res.richtext);
  const values = {};
  const current = {};
  for (const f of fieldNames(layout)) {
    if (f.type === "image") {
      const m = media(row.featuredImagePath, row.featuredImageCdn);
      if (m) current[f.name] = m.src;
      continue;
    }
    if (f.name === "is_featured") values[f.name] = featured.length > 0;
    else if (f.type === "switch") values[f.name] = Boolean(row[camel(f.name)]);
    else if (row[camel(f.name)] != null) values[f.name] = String(row[camel(f.name)]);
    if (f.group?.unit) values[f.group.unit.name] = row[camel(f.group.unit.name)] ?? undefined;
  }
  const editable = canEdit(user);
  const msg = OK[search.ok];
  const pics = images
    .filter((i) => i.type !== "video")
    .map((i) => ({ id: i.id, type: i.type, src: media(i.imagePath, i.imageCdn)?.src }))
    .filter((i) => i.src);
  const vid = images.find((i) => i.type === "video" && (i.videoCdn || i.videoPath));
  const video = vid ? { id: vid.id, src: vid.videoCdn?.startsWith("http") || vid.videoCdn?.startsWith("/") ? vid.videoCdn : "/" + vid.videoPath } : null;

  return (
    <div className="p-2 p-md-4">
      <div className="d-flex flex-column flex-md-row justify-content-between align-items-start align-items-md-center mb-4 gap-3">
        <div>
          <h1 className="fs-3 fw-bold text-dark m-0">{row.title}</h1>
        </div>
        <div className="d-flex gap-2">
          <Link href="/admin/property" className="btn btn-secondary">
            <Icon icon={faArrowLeft} /> Back
          </Link>
        </div>
      </div>
      {msg ? <DismissibleAlert type={msg[0]}>{msg[1]}</DismissibleAlert> : null}
      <div className="card shadow-sm border-0">
        <PropertyTabs
          initial={msg?.[2] ?? "details"}
          panes={{
            details: (
              <>
                <h5 className="fw-bold text-secondary mb-3">Property Details</h5>
                <SpecForm
                  bare
                  layout={layout}
                  values={values}
                  current={current}
                  options={options}
                  action={saveResource.bind(null, "property", id)}
                  readOnly={!editable}
                  autoComplete={specs["property/show"].formAttrs?.autocomplete}
                />
              </>
            ),
            employees: (
              <>
                <h5 className="fw-bold text-secondary mb-3">Assign Employees</h5>
                <p className="text-muted small mb-3">Select employees responsible for this property</p>
                <CheckList
                  action={saveEmployees.bind(null, id)}
                  name="employees"
                  items={employees.map((e) => ({ id: e.id, label: `${e.f} ${e.l}` }))}
                  checked={links.map((l) => l.id)}
                  empty="No employees available"
                  submit="Save Employees"
                  readOnly={!editable}
                />
              </>
            ),
            amenities: (
              <>
                <h5 className="fw-bold text-secondary mb-3">Select Amenities</h5>
                <p className="text-muted small mb-3">Choose amenities available in this property</p>
                <CheckList
                  action={saveAmenities.bind(null, id)}
                  name="amenities"
                  items={amenities}
                  checked={alinks.map((l) => l.id)}
                  empty="No amenities available"
                  submit="Save Amenities"
                  readOnly={!editable}
                />
              </>
            ),
            images: (
              <>
                <h5 className="fw-bold text-secondary mb-3">Property Images</h5>
                <ImagesForm action={saveImages.bind(null, id)} propertyId={id} images={pics} readOnly={!editable} />
              </>
            ),
            video: (
              <>
                <h5 className="fw-bold text-dark mb-3">Video</h5>
                <p className="text-muted small">Upload a video for this property</p>
                <VideoForm action={saveVideoAction.bind(null, id)} propertyId={id} video={video} readOnly={!editable} />
              </>
            ),
            models: (
              <ModelsPane
                propertyId={id}
                readOnly={!editable}
                configured={modelsConfigured()}
                models={models.map((m) => ({
                  id: m.id,
                  title: m.title,
                  credit: m.credit ?? "",
                  cameraOrbit: m.cameraOrbit ?? "",
                  cameraTarget: m.cameraTarget ?? "",
                  isActive: m.isActive,
                  fileSize: m.fileSize,
                  url: m.modelCdn,
                }))}
              />
            ),
            delete: <DeletePane propertyId={id} readOnly={!editable} />,
          }}
        />
      </div>
    </div>
  );
}