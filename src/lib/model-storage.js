// src/lib/model-storage.js
// 3D tour files (.glb) live in Supabase Storage (free plan: 1 GB storage, 5 GB + 5 GB cached downloads a month,
// 50 MB per file). Photos and videos stay where they are (src/lib/storage.js).
//
// Why the browser uploads straight to Supabase: a model is 3–15 MB and Vercel refuses requests over 4.5 MB. The admin
// asks the server for a one-time upload address (createModelUpload), the browser PUTs the file there, then the server
// checks the file really is a .glb in the bucket (checkUploadedModel) before saving it to the database.
//
// Env (.env.local and Vercel):
//   SUPABASE_URL          https://<project-ref>.supabase.co
//   SUPABASE_SECRET_KEY   Project Settings → API Keys → secret key (sb_secret_…) or the legacy service_role key.
//                         Server only — never put it in a NEXT_PUBLIC_ variable.
//   SUPABASE_MODELS_BUCKET  bucket name (default "kb-models"); `npm run model:setup` creates it.
import "server-only";

export const MAX_MODEL_MB = 50; // Supabase free plan limit per file
const KEY_RE = /^property\/\d+\/[0-9a-f-]{36}\.glb$/;

function cfg() {
    const url = (process.env.SUPABASE_URL || "").replace(/\/+$/, "");
    const key = process.env.SUPABASE_SECRET_KEY || "";
    const bucket = process.env.SUPABASE_MODELS_BUCKET || "kb-models";
    return { url, key, bucket, api: `${url}/storage/v1` };
}

/** true when SUPABASE_URL and SUPABASE_SECRET_KEY are set */
export const modelsConfigured = () => {
    const c = cfg();
    return Boolean(c.url && c.key);
};

// New Supabase keys (sb_secret_…) go in the apikey header only — Supabase turns them into a token itself; sending one
// as "Authorization: Bearer" fails with "Invalid Compact JWS". Legacy service_role keys are JWTs and need both headers.
const auth = () => {
    const { key } = cfg();
    return key.startsWith("sb_") ? { apikey: key } : { apikey: key, Authorization: `Bearer ${key}` };
};

/** the public address of a file in the bucket */
export function modelPublicUrl(key) {
    const { api, bucket } = cfg();
    return `${api}/object/public/${bucket}/${key}`;
}

/** a new, unguessable file name for a property's model: "property/<id>/<uuid>.glb" */
export const newModelKey = (propertyId) => `property/${Number(propertyId)}/${crypto.randomUUID()}.glb`;
export const isModelKey = (key, propertyId) =>
    typeof key === "string" && KEY_RE.test(key) && (propertyId == null || key.startsWith(`property/${Number(propertyId)}/`));

/**
 * Step 1 of an upload: a one-time address (valid 2 hours) the browser can PUT the file to.
 * @returns {{ uploadUrl: string, key: string, publicUrl: string }}
 */
export async function createModelUpload(key) {
    if (!isModelKey(key)) throw new Error("Bad model key");
    const { api, bucket } = cfg();
    const res = await fetch(`${api}/object/upload/sign/${bucket}/${key}`, {
        method: "POST",
        headers: { ...auth(), "content-type": "application/json" },
        body: "{}",
        cache: "no-store",
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.url) throw new Error(`Supabase: ${data.message || data.error || res.status}`);
    return { uploadUrl: `${api}${data.url}`, key, publicUrl: modelPublicUrl(key) };
}

/**
 * Step 2: the browser says it's done — check the file is in the bucket and starts with the glTF signature.
 * @returns {{ ok: true, size: number } | { ok: false, message: string }}
 */
export async function checkUploadedModel(key) {
    if (!isModelKey(key)) return { ok: false, message: "Upload failed." };
    try {
        const res = await fetch(modelPublicUrl(key), { headers: { Range: "bytes=0-11" }, cache: "no-store" });
        if (!res.ok) return { ok: false, message: "The file did not arrive in storage. Please try again." };
        const head = new Uint8Array(await res.arrayBuffer());
        const magic = String.fromCharCode(...head.slice(0, 4));
        // GLB header: "glTF", version (2), total length — the length tells the size without downloading the file
        const size = head.length >= 12 ? new DataView(head.buffer).getUint32(8, true) : 0;
        if (magic !== "glTF") {
            await deleteModel(key);
            return { ok: false, message: "The file must be a binary glTF model (.glb)." };
        }
        return { ok: true, size };
    } catch {
        return { ok: false, message: "Could not reach Supabase Storage. Please try again." };
    }
}

/** Removes a model file this system uploaded (silently ignores anything else). */
export async function deleteModel(key) {
    if (!isModelKey(key) || !modelsConfigured()) return;
    const { api, bucket } = cfg();
    try {
        await fetch(`${api}/object/${bucket}`, {
            method: "DELETE",
            headers: { ...auth(), "content-type": "application/json" },
            body: JSON.stringify({ prefixes: [key] }),
            cache: "no-store",
        });
    } catch {
        // already gone or storage unreachable — the database row is removed anyway
    }
}

/**
 * Free Supabase projects are paused after 7 days without activity. The VaultRE cron (every 30 min) calls this so the
 * project stays awake. Never throws.
 */
export async function keepAlive() {
    if (!modelsConfigured()) return false;
    const { api, bucket } = cfg();
    try {
        const res = await fetch(`${api}/bucket/${bucket}`, { headers: auth(), cache: "no-store" });
        return res.ok;
    } catch {
        return false;
    }
}