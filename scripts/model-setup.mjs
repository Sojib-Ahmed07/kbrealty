// scripts/model-setup.mjs
// npm run model:setup — prepares Supabase Storage for the 3D tours and proves it works:
//   1. checks SUPABASE_URL + SUPABASE_SECRET_KEY in .env.local
//   2. creates the bucket (public, 50 MB per file, only .glb files) — or checks the existing one
//   3. uploads a tiny test model the same way the admin panel will (one-time upload address), reads it back
//      through the public address, and deletes it
// Safe to run again any time.
import { config } from "dotenv";

config({ path: ".env.local" });
const url = (process.env.SUPABASE_URL || "").replace(/\/+$/, "");
const key = process.env.SUPABASE_SECRET_KEY || "";
const bucket = process.env.SUPABASE_MODELS_BUCKET || "kb-models";
const api = `${url}/storage/v1`;
// new keys (sb_secret_…) only in the apikey header; legacy service_role JWTs also as Bearer
const auth = key.startsWith("sb_") ? { apikey: key } : { apikey: key, Authorization: `Bearer ${key}` };
const MIME = ["model/gltf-binary", "application/octet-stream"];

const fail = (msg) => {
    console.error(`\n✗ ${msg}\n`);
    process.exit(1);
};
const ok = (msg) => console.log(`✓ ${msg}`);

if (!/^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(url) && !process.env.SUPABASE_ALLOW_ANY_URL)
    fail('SUPABASE_URL must look like https://abcdefgh.supabase.co (Supabase → Project Settings → Data API → Project URL).');
if (!key) fail("SUPABASE_SECRET_KEY is empty (Supabase → Project Settings → API Keys → Secret keys).");
const jwtRole = (() => {
    try {
        return JSON.parse(Buffer.from(key.split(".")[1], "base64url").toString()).role;
    } catch {
        return null;
    }
})();
if (key.startsWith("sb_publishable_") || jwtRole === "anon")
    fail("That is the publishable / anon key. Use the SECRET key (sb_secret_…) or the legacy service_role key.");

// 1–2. bucket
let res = await fetch(`${api}/bucket/${bucket}`, { headers: auth });
if (res.status === 401 || res.status === 403) fail(`Supabase refused the key (${res.status}). Copy the secret key again.`);
if (res.ok) {
    const b = await res.json();
    if (!b.public) {
        res = await fetch(`${api}/bucket/${bucket}`, {
            method: "PUT",
            headers: { ...auth, "content-type": "application/json" },
            body: JSON.stringify({ public: true, file_size_limit: 50 * 1024 * 1024, allowed_mime_types: MIME }),
        });
        if (!res.ok) fail(`Bucket "${bucket}" is private and could not be made public: ${await res.text()}`);
        ok(`Bucket "${bucket}" made public`);
    } else ok(`Bucket "${bucket}" exists and is public`);
} else {
    res = await fetch(`${api}/bucket`, {
        method: "POST",
        headers: { ...auth, "content-type": "application/json" },
        body: JSON.stringify({ id: bucket, name: bucket, public: true, file_size_limit: 50 * 1024 * 1024, allowed_mime_types: MIME }),
    });
    if (!res.ok) fail(`Could not create bucket "${bucket}": ${await res.text()}`);
    ok(`Bucket "${bucket}" created (public, 50 MB per file, .glb only)`);
}

// 3. test upload exactly like the admin panel: one-time address → PUT → read back → delete
const testKey = `property/0/${crypto.randomUUID()}.glb`;
const glb = new Uint8Array(20);
glb.set([0x67, 0x6c, 0x54, 0x46]); // "glTF"
new DataView(glb.buffer).setUint32(4, 2, true);
new DataView(glb.buffer).setUint32(8, 20, true);

res = await fetch(`${api}/object/upload/sign/${bucket}/${testKey}`, { method: "POST", headers: { ...auth, "content-type": "application/json" }, body: "{}" });
const signed = await res.json().catch(() => ({}));
if (!res.ok || !signed.url) fail(`Could not get an upload address: ${JSON.stringify(signed)}`);
ok("One-time upload address works");

res = await fetch(`${api}${signed.url}`, { method: "PUT", headers: { "content-type": "model/gltf-binary", "cache-control": "max-age=31536000" }, body: glb });
if (!res.ok) fail(`Test upload failed (${res.status}): ${await res.text()}`);
ok("Test upload works");

res = await fetch(`${api}/object/public/${bucket}/${testKey}`, { headers: { Range: "bytes=0-11" } });
const back = new Uint8Array(await res.arrayBuffer());
if (!res.ok || String.fromCharCode(...back.slice(0, 4)) !== "glTF") fail(`The public address did not return the file (${res.status}).`);
ok("Public address works");

res = await fetch(`${api}/object/${bucket}`, { method: "DELETE", headers: { ...auth, "content-type": "application/json" }, body: JSON.stringify({ prefixes: [testKey] }) });
if (!res.ok) fail(`Could not delete the test file: ${await res.text()}`);
ok("Delete works");

console.log(`\nAll good — Supabase Storage is ready for 3D tours.\nFiles will be served from ${api}/object/public/${bucket}/…\n`);