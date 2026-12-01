// src/components/admin/resource-pages.jsx
// Server side of every page in src/lib/admin/resources.jsx: list page, add / edit form, single "Edit …" page —
// drawn from the old Blade views (specs.json) so they look exactly like the PHP admin.
import Link from "next/link";
import { count, eq, inArray } from "drizzle-orm";
import * as fa from "fa6-solid";
import { faArrowLeft, faEdit, faEye, faPlus } from "fa6-solid";
import Icon from "@/components/ui/icon";
import { db } from "@/db";
import * as t from "@/db/schema";
import specs from "@/lib/admin/specs.json";
import { OPTION_SOURCES, byKey } from "@/lib/admin/resources";
import { media } from "@/lib/media";
import { canEdit } from "@/lib/auth/roles";
import SpecForm from "@/components/admin/spec-form";
import { DismissibleAlert, DismissibleHtml } from "@/components/admin/alerts";
import ResourceDelete from "@/components/admin/resource-delete";
import Pagination from "@/components/admin/pagination";
import { saveResource } from "@/lib/actions/admin/resource";

const camel = (s) => s.replace(/_(\w)/g, (_, c) => c.toUpperCase());

/** "[[fa:lightbulb]]" in parsed Blade → the same icon as inline SVG */
function withIcons(html) {
  return html.replace(/\[\[fa:([a-z0-9-]+)\]\]/g, (_, name) => {
    const key = "fa" + name.replace(/(^|-)(\w)/g, (__, ___, c) => c.toUpperCase());
    const def = fa[key];
    if (!def) return "";
    const [w, h, , , path] = def.icon;
    return `<svg class="svg-inline--fa fa-${name}" viewBox="0 0 ${w} ${h}" aria-hidden="true" focusable="false"><path fill="currentColor" d="${Array.isArray(path) ? path.join(" ") : path}"/></svg>`;
  });
}

function Tips({ spec }) {
  if (!spec.tips) return null;
  return <DismissibleHtml className={spec.tipsCls} html={withIcons(spec.tips)} />;
}

const MESSAGES = { created: "created", saved: "updated", deleted: "deleted" };
function Success({ res, ok }) {
  if (!MESSAGES[ok]) return null;
  return <DismissibleAlert type="success">{`${res.name} ${MESSAGES[ok]} successfully.`}</DismissibleAlert>;
}

// ---------- list page ----------
async function listRows(res, page) {
  const l = res.list;
  const perPage = res.perPage ?? 20;
  let q = db.select({ ...tableCols(res.table), ...(l.select ?? {}) }).from(res.table);
  if (l.join) q = q.innerJoin(l.join[0], l.join[1]);
  if (l.leftJoin) q = q.leftJoin(l.leftJoin[0], l.leftJoin[1]);
  if (l.leftJoin2) q = q.leftJoin(l.leftJoin2[0], l.leftJoin2[1]);
  q = q.orderBy(...l.orderBy);
  if (l.all) return { rows: await q, total: 0, perPage, page: 1 };
  const [{ n }] = await db.select({ n: count() }).from(res.table);
  const rows = await q.limit(perPage).offset((page - 1) * perPage);
  return { rows, total: n, perPage, page };
}
const tableCols = (table) => Object.fromEntries(Object.entries(table).filter(([, v]) => v && typeof v === "object" && "columnType" in v));

export function ListTable({ res, spec, data, editable }) {
  const l = spec.list;
  const first = (data.page - 1) * data.perPage;
  const span = Number(/colspan="(\d+)"/.exec(l.emptyAttrs ?? "")?.[1] ?? l.ths.length);
  return (
    <div className="card shadow-sm border-0">
      <div className="card-header bg-white border-bottom border-warning border-3">
        <h5 className="m-0 text-dark fw-bold">{l.cardTitle}</h5>
      </div>
      <div className="table-responsive">
        <table className={l.tableCls}>
          <thead className={l.theadCls || undefined}>
            <tr>
              {l.ths.map((th, i) => (
                <th key={i} className={th.cls || undefined} style={cssObj(th.style)} dangerouslySetInnerHTML={{ __html: th.html }} />
              ))}
            </tr>
          </thead>
          <tbody>
            {data.rows.length ? (
              data.rows.map((r, i) => (
                <tr key={r.id}>
                  {res.list.cols.map((c, j) => (
                    <td key={j} className={c.cls ?? "align-middle"}>
                      {c.cell(r, first + i + 1)}
                    </td>
                  ))}
                  <td className="align-middle">
                    {res.list.actions === "view" ? (
                      <div className="d-flex gap-2">
                        <Link className="btn btn-sm btn-link" title="View Details" href={`${res.base}/${r.id}`} aria-label="View details">
                          <Icon icon={faEye} />
                        </Link>
                      </div>
                    ) : (
                    <div className="d-flex gap-2">
                      <Link href={`${res.base}/${r.id}/edit`} className="btn btn-sm btn-link" title="Edit" aria-label="Edit">
                        <Icon icon={faEdit} className="text-warning" />
                      </Link>
                      {editable ? <ResourceDelete resKey={res.key} id={r.id} /> : null}
                    </div>
                    )}
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={span} className="text-center text-muted py-4">
                  {l.empty}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      {l.footer ? (
        <div className="card-footer bg-white">
          <Pagination page={data.page} total={data.total} perPage={data.perPage} base={res.base} />
        </div>
      ) : null}
    </div>
  );
}

function cssObj(style) {
  if (!style) return undefined;
  return Object.fromEntries(
    style
      .split(";")
      .map((d) => d.split(":").map((x) => x.trim()))
      .filter(([k, v]) => k && v)
      .map(([k, v]) => [k.replace(/-(\w)/g, (_, c) => c.toUpperCase()), v]),
  );
}

export async function ResourceIndex({ res, user, search }) {
  const spec = specs[res.views.index];
  const page = Math.max(1, Number(search.page) || 1);
  const data = await listRows(res, page);
  const editable = canEdit(user);
  return (
    <div className="p-2 p-md-4">
      <div className="d-flex flex-column flex-md-row justify-content-between align-items-start align-items-md-center mb-4 gap-3">
        <h1 className="fs-3 fw-bold text-dark m-0">{spec.h1}</h1>
        {editable ? (
          <Link href={`${res.base}/create`} className="btn btn-primary">
            <Icon icon={faPlus} /> {spec.list.addText?.replace(/^\s*/, "")}
          </Link>
        ) : null}
      </div>
      {search.r === res.key ? <Success res={res} ok={search.ok} /> : null}
      <ListTable res={res} spec={spec} data={data} editable={editable} />
    </div>
  );
}

// ---------- forms ----------
export async function optionLists(res) {
  const out = {};
  for (const [field, src] of Object.entries(res.options ?? {})) {
    const o = OPTION_SOURCES[src];
    let q = db.select({ value: o.table.id, label: o.label, ...(o.parent ? { parent: o.parent } : {}) }).from(o.table);
    if (o.where) q = q.where(eq(o.where, true));
    out[field] = (await q.orderBy(...o.order)).map((r) => ({ value: String(r.value), label: r.label, parent: r.parent != null ? String(r.parent) : undefined }));
  }
  return out;
}

/** fields that were TinyMCE editors in the old page (the Blade can't say it — the script did) */
export function markRich(layout, names) {
  return layout.map((it) => {
    if (it.t === "field" && names.includes(it.name)) return { ...it, type: "richtext", id: it.id ?? it.name };
    if (it.cols) return { ...it, cols: it.cols.map((c) => ({ ...c, items: markRich(c.items, names) })) };
    if (it.items) return { ...it, items: markRich(it.items, names) };
    return it;
  });
}

export function fieldNames(layout, out = []) {
  for (const it of layout) {
    if (it.t === "field") out.push(it);
    it.cols?.forEach((c) => fieldNames(c.items, out));
    if (it.items) fieldNames(it.items, out);
  }
  return out;
}

export async function ResourceForm({ res, mode, id, user, search, bare = false, layoutOverride }) {
  const view = mode === "create" ? res.views?.create : res.views?.edit;
  const spec = view ? specs[view] : { h1: res.h1, layout: res.layout };
  let row = null;
  let jsonValues = null;
  if (res.single?.json) {
    const [r] = await db.select().from(t.settings).where(eq(t.settings.key, res.single.json)).limit(1);
    let saved = null;
    try {
      saved = r?.value ? JSON.parse(r.value) : null;
    } catch {}
    jsonValues = res.toValues(saved);
  } else if (res.single?.settings) {
    const p = res.single.settings;
    const rows = await db.select().from(t.settings).where(inArray(t.settings.key, [`${p}_title`, `${p}_path`, `${p}_cdn`]));
    const s = Object.fromEntries(rows.map((r) => [r.key, r.value]));
    row = { title: s[`${p}_title`], imagePath: s[`${p}_path`], imageCdn: s[`${p}_cdn`] };
  } else if (res.single) {
    row = (await db.select().from(res.table).orderBy(res.table.id).limit(1))[0] ?? null;
  } else if (mode === "edit") {
    row = (await db.select().from(res.table).where(eq(res.table.id, id)).limit(1))[0];
    if (!row) return null;
  }
  const layout = res.richtext ? markRich(spec.layout, res.richtext) : spec.layout;
  const fields = fieldNames(layout);
  const values = {};
  const current = {};
  for (const f of fields) {
    if (f.type === "image") {
      const u = res.uploads?.[f.name] ?? {};
      const m = row ? media(row[u.path ?? `${camel(f.name)}Path`], row[u.cdn ?? `${camel(f.name)}Cdn`]) : null;
      if (m) current[f.name] = m.src;
      continue;
    }
    const v = row?.[camel(f.name)];
    if (f.type === "switch") values[f.name] = row ? Boolean(v) : undefined;
    else if (f.type === "datetime-local" && v) values[f.name] = String(v).slice(0, 16).replace(" ", "T");
    else if (v != null) values[f.name] = String(v);
  }
  if (mode === "create" && "sort_order" in (res.rules ?? {}) && res.table) {
    const [{ n }] = await db.select({ n: count() }).from(res.table);
    values.sort_order = String(n + 1);
  }
  if (jsonValues) Object.assign(values, jsonValues);
  const options = await optionLists(res);
  const action = saveResource.bind(null, res.key, mode === "edit" ? id : null);
  const single = Boolean(res.single);
  const editable = canEdit(user);
  const child = res.children ? byKey(res.children) : null;
  return (
    <div className="p-2 p-md-4">
      {single && (!search.r || search.r === res.key) ? <Success res={res} ok={search.ok} /> : null}
      {spec.head ? (
        <div className={spec.head.cls}>
          <h1 className={spec.head.h1cls}>{spec.h1}</h1>
          {spec.head.back ? (
            <Link href={res.back ?? res.base} className="btn btn-secondary">
              <Icon icon={faArrowLeft} /> {spec.head.back}
            </Link>
          ) : null}
        </div>
      ) : (
        <h1 className="fs-3 fw-bold text-dark mb-4">{spec.h1}</h1>
      )}
      <Tips spec={spec} />
      <SpecForm
        layout={layout}
        values={values}
        current={current}
        options={options}
        action={action}
        cancelHref={res.back ?? res.base}
        readOnly={!editable}
        autoComplete={spec.formAttrs?.autocomplete}
      />
      {child ? <ChildList res={child} user={user} search={search} /> : null}
    </div>
  );
}

/** the "Giving Priorities" table under Edit Community Section */
async function ChildList({ res, user, search }) {
  const spec = specs[res.views.index];
  const data = await listRows(res, 1);
  const editable = canEdit(user);
  return (
    <>
      <div className="d-flex flex-column flex-md-row justify-content-between align-items-start align-items-md-center mt-5 mb-4 gap-3">
        <h2 className="fs-4 fw-bold text-dark m-0">Giving Priorities</h2>
        {editable ? (
          <Link href={`${res.base}/create`} className="btn btn-primary">
            <Icon icon={faPlus} /> {spec.list.addText}
          </Link>
        ) : null}
      </div>
      {search.r === res.key ? <Success res={res} ok={search.ok} /> : null}
      <ListTable res={res} spec={spec} data={data} editable={editable} />
    </>
  );
}

