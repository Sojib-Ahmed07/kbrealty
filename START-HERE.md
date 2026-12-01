# START-HERE.md — opening a new chat for KB Realty

1. Attach **AI_CONTEXT.md** and this file.
2. Attach a zip of the project **without** `node_modules`, `.next` and `.env.local`.
3. Paste:

```
I'm continuing "KB Realty" (Laravel site rebuilt in Next.js 16, JavaScript only, Drizzle + Neon).
AI_CONTEXT.md is the full context; follow §1 (how I work) and §2 (golden rules).
The zip is my current project. Old Laravel code: <attach app.zip if the batch needs Blade views>.

Task: the next batch in AI_CONTEXT.md §8 "Batch plan".

Before writing code: list the files you'll create/change, any installs / env vars / db:push.
When done: separate files (path comment on line 1, NEW or REPLACES), numbered setup steps, Progress-log row.
```

## Next batch

**Batch 11 — launch on a test address + 100 performance:** Vercel project + env vars, Cloudflare R2 for uploads (with
direct-to-bucket video upload), cron-job.org every 30 min for VaultRE, then Lighthouse every page on the live address and
fix until mobile performance is 100. Owner needs: Vercel account, Cloudflare account, the old VaultRE + reCAPTCHA keys.

## If something breaks

- **"relation … does not exist"**: run `npm run db:push`.
- **Import says a table can't be read**: export again in phpMyAdmin (Export → Quick → SQL).
- **`/api/health` shows `ok: false`**: check `DATABASE_URL` in `.env.local`, then restart `npm run dev`.
- **Admin login**: `/kb-admin` with the old admin email + password. Forgot it? `npm run admin:password -- you@example.com`
  sets a new one (or creates a Super Admin if that email isn't an admin yet).
- **Page looks unstyled in dev**: stop `npm run dev` and start it again (it rebuilds the CSS).
- After pasting files, stop `npm run dev` (Ctrl+C) and start it again.
