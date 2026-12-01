// scripts/vaultre-sync.mjs
// Run the VaultRE sync by hand against the site: npm run vaultre:sync  (uses NEXT_PUBLIC_SITE_URL + CRON_SECRET from .env.local)
import { config } from "dotenv";

config({ path: ".env.local" });
const site = (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, "");
if (!process.env.CRON_SECRET) {
  console.error("Set CRON_SECRET in .env.local first (any long random text).");
  process.exit(1);
}
console.log(`Syncing VaultRE through ${site} … (can take a few minutes)`);
const res = await fetch(`${site}/api/cron/vaultre`, { headers: { Authorization: `Bearer ${process.env.CRON_SECRET}` } });
console.log(res.status, JSON.stringify(await res.json(), null, 2));
