// scripts/import-mysql.mjs
// Copies the old site's data from a MySQL dump into Neon.
//
//   npm run db:import -- path\to\kbrealty.sql            → shows what it found, changes nothing
//   npm run db:import -- path\to\kbrealty.sql --yes      → EMPTIES the website tables in Neon, then imports
//
// Run `npm run db:push` first (creates the tables). Safe to run again: every run starts from empty tables.
// Column types come from Neon itself, so 0/1 become true/false, "0000-00-00" dates become empty, "" in a number
// column becomes empty, and links to rows that don't exist are emptied (or the row is skipped if the link is required).

import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { parseDump } from "./lib/mysql-dump.mjs";

// Parents before children.
const ORDER = [
  "users",
  "categories",
  "types",
  "amenities",
  "suburbs",
  "designations",
  "employees",
  "reviews",
  "companies",
  "settings",
  "hero_sliders",
  "about_sections",
  "property_sell_steps",
  "footer_ctas",
  "best_featured_items",
  "community_sections",
  "community_items",
  "mission_visions",
  "about_us",
  "what_we_offers",
  "faqs",
  "properties",
  "property_images",
  "employee_property",
  "amenity_property",
  "featured_properties",
  "inspection_times",
  "auction_times",
  "property_inquiries",
  "appraisal_requests",
  "maintenance_requests",
  "vault_re_sync_logs",
];
const SKIP = new Set([
  "migrations",
  "cache",
  "cache_locks",
  "jobs",
  "job_batches",
  "failed_jobs",
  "sessions",
  "password_reset_tokens",
  "personal_access_tokens",
]);
// Old column names that were renamed by later migrations (in case the dump is from an older database).
const RENAMES = {
  companies: { address: "address_line_1" },
  vault_re_sync_logs: { properties_deactivated: "properties_skipped" },
};

const q = (name) => `"${name.replace(/"/g, '""')}"`;

async function columnsOf(sql, table) {
  const rows = await sql.query(
    `select column_name, data_type, is_nullable, is_generated from information_schema.columns
     where table_schema = 'public' and table_name = $1 order by ordinal_position`,
    [table],
  );
  return rows.filter((r) => r.is_generated !== "ALWAYS");
}

async function foreignKeys(sql) {
  return sql.query(`
    select tc.table_name, kcu.column_name, ccu.table_name as ref_table
    from information_schema.table_constraints tc
    join information_schema.key_column_usage kcu on tc.constraint_name = kcu.constraint_name and tc.table_schema = kcu.table_schema
    join information_schema.constraint_column_usage ccu on tc.constraint_name = ccu.constraint_name and tc.table_schema = ccu.table_schema
    where tc.constraint_type = 'FOREIGN KEY' and tc.table_schema = 'public'`);
}

function convert(value, col) {
  if (value === null || value === undefined) return null;
  const t = col.data_type;
  const v = String(value);
  if (t === "boolean") return v === "1" || v.toLowerCase() === "true";
  if (t === "integer" || t === "bigint" || t === "smallint") {
    if (v.trim() === "") return null;
    const num = Number(v);
    return Number.isFinite(num) ? Math.trunc(num) : null;
  }
  if (t === "numeric") return v.trim() === "" ? null : v;
  if (t.startsWith("timestamp") || t === "date") {
    if (!v.trim() || v.startsWith("0000-00-00")) return null;
    return v;
  }
  if (t === "USER-DEFINED") return v === "" ? null : v; // enum
  return v;
}

/** sql = a function-like object with .query(text, params) → rows (Neon's neon(), or a test double). */
export async function runImport({ sql, file, really }) {
  console.log(`Reading ${file} …`);
  const dump = parseDump(readFileSync(file, "utf8"));

  const broken = ORDER.filter((t) => dump.get(t) instanceof Error);
  if (broken.length) {
    for (const t of broken) console.error(`  ✗ ${t}: ${dump.get(t).message}`);
    throw new Error("Some tables in the dump can't be read (see above). Export again from phpMyAdmin: Export → Quick → SQL.");
  }
  const found = [...dump.keys()];
  const unknown = found.filter((t) => !ORDER.includes(t) && !SKIP.has(t));
  console.log("\nTables in the dump:");
  for (const t of ORDER) if (dump.has(t)) console.log(`  ${t.padEnd(24)} ${dump.get(t).length} rows`);
  if (unknown.length) console.log(`\nNot copied (not part of the new site): ${unknown.join(", ")}`);
  const missing = ORDER.filter((t) => !dump.has(t));
  if (missing.length) console.log(`No data in the dump for: ${missing.join(", ")}`);

  if (!really) {
    console.log("\nNothing changed. Run again with --yes to empty the Neon tables and import.");
    return;
  }

  const fks = await foreignKeys(sql);
  const ids = new Map(); // table → Set of imported ids

  console.log("\nEmptying tables in Neon …");
  await sql.query(`truncate ${ORDER.map(q).join(", ")} restart identity cascade`);

  for (const table of ORDER) {
    const rows = dump.get(table);
    const cols = await columnsOf(sql, table);
    if (!cols.length) {
      console.warn(`  ! ${table}: table not found in Neon — did you run npm run db:push?`);
      continue;
    }
    if (!rows?.length) {
      ids.set(table, new Set());
      continue;
    }

    const rename = RENAMES[table] || {};
    const byName = new Map(cols.map((c) => [c.column_name, c]));
    const dumpCols = Object.keys(rows[0]).map((c) => rename[c] || c);
    const ignored = dumpCols.filter((c) => !byName.has(c));
    if (ignored.length) console.log(`  ${table}: ignoring old columns ${ignored.join(", ")}`);
    const use = cols.filter((c) => dumpCols.includes(c.column_name));
    const myFks = fks.filter((f) => f.table_name === table);

    let skipped = 0;
    const values = [];
    for (const raw of rows) {
      const r = {};
      for (const [k, v] of Object.entries(raw)) r[rename[k] || k] = v;
      const out = use.map((c) => convert(r[c.column_name], c));
      let ok = true;
      for (const fk of myFks) {
        const k = use.findIndex((c) => c.column_name === fk.column_name);
        if (k === -1 || out[k] === null) continue;
        const parent = ids.get(fk.ref_table);
        if (parent && !parent.has(Number(out[k]))) {
          if (use[k].is_nullable === "YES") out[k] = null;
          else ok = false;
        }
      }
      if (ok) values.push(out);
      else skipped++;
    }

    const idIdx = use.findIndex((c) => c.column_name === "id");
    ids.set(table, new Set(idIdx === -1 ? [] : values.map((v) => Number(v[idIdx]))));

    const perBatch = Math.max(1, Math.floor(8000 / use.length));
    for (let i = 0; i < values.length; i += perBatch) {
      const part = values.slice(i, i + perBatch);
      const params = [];
      const tuples = part.map((row) => `(${row.map((v) => (params.push(v), `$${params.length}`)).join(",")})`);
      await sql.query(
        `insert into ${q(table)} (${use.map((c) => q(c.column_name)).join(",")}) values ${tuples.join(",")}`,
        params,
      );
    }
    if (idIdx !== -1) {
      await sql.query(
        `select setval(pg_get_serial_sequence($1, 'id'), coalesce((select max(id) from ${q(table)}), 1), (select count(*) > 0 from ${q(table)}))`,
        [table],
      );
    }
    console.log(`  ✓ ${table.padEnd(24)} ${values.length} rows${skipped ? ` (${skipped} skipped: linked row missing)` : ""}`);
  }
  console.log("\nDone. Start the site (npm run dev) and open /api/health to see the counts.");
}

// Command line: npm run db:import -- <dump.sql> [--yes]
if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { config } = await import("dotenv");
  const { neon } = await import("@neondatabase/serverless");
  config({ path: ".env.local" });
  const args = process.argv.slice(2);
  const file = args.find((a) => !a.startsWith("--"));
  const url = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;
  if (!file) {
    console.error("Usage: npm run db:import -- <dump.sql> [--yes]");
    process.exit(1);
  }
  if (!url) {
    console.error("DATABASE_URL is missing in .env.local");
    process.exit(1);
  }
  runImport({ sql: neon(url), file, really: args.includes("--yes") }).catch((err) => {
    console.error("\nImport failed:", err.message || err);
    process.exit(1);
  });
}
