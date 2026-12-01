// scripts/admin-password.mjs
// Set a new password for an admin user, or create a Super Admin if the email isn't in the database yet.
//   npm run admin:password -- you@example.com
// It asks for the password (hidden while you type) twice. It also logs that user out everywhere and clears the
// "too many login attempts" lock. Uses DATABASE_URL from .env.local.
import { createInterface } from "node:readline";
import { config } from "dotenv";
import { neon } from "@neondatabase/serverless";
import bcrypt from "bcryptjs";

config({ path: ".env.local" });
const url = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;
const email = (process.argv[2] || "").trim().toLowerCase();
if (!url) fail("DATABASE_URL is missing in .env.local");
if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) fail("Usage: npm run admin:password -- you@example.com");

function fail(msg) {
  console.error(msg);
  process.exit(1);
}

/** asks a question; hidden = don't show what is typed */
function ask(question, hidden = false) {
  return new Promise((resolve) => {
    const rl = createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    if (hidden) {
      rl._writeToOutput = (s) => {
        if (s.includes(question)) rl.output.write(s);
        else if (s === "\r\n" || s === "\n") rl.output.write(s);
        else rl.output.write("*");
      };
    }
    rl.question(question, (answer) => {
      rl.close();
      if (hidden) process.stdout.write("\n");
      resolve(answer);
    });
  });
}

// Neon by default; any Postgres when DB_DRIVER=pg (same switch as src/db/index.js)
let sql = neon(url);
let pool = null;
if (process.env.DB_DRIVER === "pg") {
  const { default: pg } = await import("pg");
  pool = new pg.Pool({ connectionString: url });
  sql = { query: async (text, params) => (await pool.query(text, params)).rows };
}
const [user] = await sql.query("select id, name, role from users where lower(email) = $1 limit 1", [email]);

let name = user?.name;
if (!user) {
  console.log(`No admin user with ${email} yet — a new Super Admin will be created.`);
  name = (await ask("Name: ")).trim();
  if (!name) fail("Name is required.");
}

const pw = await ask("New password (at least 8 characters): ", true);
if (pw.length < 8) fail("The password must be at least 8 characters.");
if ((await ask("Type it again: ", true)) !== pw) fail("The two passwords don't match. Nothing was changed.");

const hash = await bcrypt.hash(pw, 12);
const now = new Intl.DateTimeFormat("sv-SE", {
  timeZone: "Australia/Melbourne",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hourCycle: "h23",
}).format(new Date());

if (user) {
  await sql.query("update users set password = $1, is_active = true, updated_at = $2 where id = $3", [hash, now, user.id]);
  await sql.query("delete from admin_sessions where user_id = $1", [user.id]);
  console.log(`Password changed for ${name} (${user.role}).`);
} else {
  await sql.query(
    "insert into users (name, email, password, role, is_active, created_at, updated_at) values ($1, $2, $3, 'super_admin', true, $4, $4)",
    [name, email, hash, now],
  );
  console.log(`Super Admin ${name} created.`);
}
await sql.query("delete from admin_login_attempts where key like $1", [`${email}|%`]);
console.log("Log in at /kb-admin with this email and the new password.");
await pool?.end();
