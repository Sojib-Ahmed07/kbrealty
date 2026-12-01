// src/app/admin/[...slug]/page.jsx
// All simple admin pages (src/lib/admin/resources.jsx): lists, add / edit forms and single "Edit …" pages.
// Menu pages that later batches build show "arrives in Batch N".
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth/session";
import { findMenuItem } from "@/lib/admin/menu";
import { resolveAdminPath } from "@/lib/admin/resources";
import specs from "@/lib/admin/specs.json";
import { ResourceForm, ResourceIndex } from "@/components/admin/resource-pages";
import { AdminPage, Card } from "@/components/admin/ui";
import PropertyShow from "@/components/admin/property-show";
import ApiLog from "@/components/admin/api-log";
import { InboxList, InboxShow } from "@/components/admin/inbox-pages";
import { INBOXES } from "@/lib/admin/inbox";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const path = "/admin/" + slug.join("/");
  if (/^\/admin\/property\/\d+$/.test(path)) return { title: "Property Details" };
  const ib = /^\/admin\/(property-inquiry|appraisal-request|maintenance-request|contact-messages)(\/\d+)?$/.exec(path);
  if (ib) return { title: ib[2] ? INBOXES[ib[1]].detailTitle : INBOXES[ib[1]].title };
  const hit = resolveAdminPath(path);
  if (hit) {
    if (hit.res.pageTitle) return { title: hit.res.pageTitle };
    const v = hit.mode === "index" ? hit.res.views.index : hit.mode === "create" ? hit.res.views.create : hit.res.views.edit;
    return { title: specs[v]?.pageTitle };
  }
  return { title: findMenuItem(path)?.label ?? "Not found" };
}

export default async function AdminCatchAll({ params, searchParams }) {
  const user = await requireUser();
  const { slug } = await params;
  const search = await searchParams;
  const path = "/admin/" + slug.join("/");
  const show = /^\/admin\/property\/(\d+)$/.exec(path);
  if (show) {
    const page = await PropertyShow({ id: Number(show[1]), user, search });
    if (!page) notFound();
    return page;
  }
  const hit = resolveAdminPath(path);
  if (hit) {
    if (hit.mode === "index") return <ResourceIndex res={hit.res} user={user} search={search} />;
    if (hit.mode === "create" && user.role === "viewer") notFound();
    const page = await ResourceForm({ res: hit.res, mode: hit.mode, id: hit.id, user, search });
    if (!page) notFound();
    return page;
  }
  if (path === "/admin/vault-re/logs") return <ApiLog />;
  const inbox = /^\/admin\/(property-inquiry|appraisal-request|maintenance-request|contact-messages)(?:\/(\d+))?$/.exec(path);
  if (inbox) {
    if (!inbox[2]) return <InboxList kind={inbox[1]} user={user} search={search} />;
    const page = await InboxShow({ kind: inbox[1], id: Number(inbox[2]), user, search });
    if (!page) notFound();
    return page;
  }
  const item = findMenuItem(path);
  if (!item?.batch) notFound();
  return (
    <AdminPage title={item.label}>
      <Card>
        <div className="card-body p-4 coming-soon">
          <p className="mb-0 text-muted">This page is being rebuilt and arrives in Batch {item.batch}.</p>
        </div>
      </Card>
    </AdminPage>
  );
}
