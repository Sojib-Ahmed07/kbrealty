// src/db/index.js
// Server only. Neon over HTTP: no open connections, ideal for serverless (Vercel / Cloudflare).
// The connection is made on first use, so `npm run build` works even before DATABASE_URL is set.
// DB_DRIVER=pg (optional) uses a normal Postgres connection instead — for a local Postgres, not needed with Neon.
import "server-only";
import { neon } from "@neondatabase/serverless";
import { drizzle as drizzleNeon } from "drizzle-orm/neon-http";
import { drizzle as drizzlePg } from "drizzle-orm/node-postgres";
import pg from "pg";
import * as schema from "./schema";

let instance;

function connect() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is missing. Copy .env.example to .env.local and fill it in.");
  if (process.env.DB_DRIVER === "pg") {
    return drizzlePg({ client: new pg.Pool({ connectionString: url, max: 5 }), schema, casing: "snake_case" });
  }
  return drizzleNeon({ client: neon(url), schema, casing: "snake_case" });
}

/** Drizzle database. Use like `db.select().from(schema.properties)`. */
export const db = new Proxy(
  {},
  {
    get(_, key) {
      instance ??= connect();
      const value = instance[key];
      return typeof value === "function" ? value.bind(instance) : value;
    },
  },
);

export { schema };
