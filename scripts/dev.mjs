// scripts/dev.mjs
// `npm run dev`: builds the theme CSS + image sizes, starts `next dev`, and rebuilds the theme CSS whenever a file in
// src/ changes (new pages / new class names), so styles are never missing while you work. Ctrl+C stops everything.
import { spawn } from "node:child_process";
import { watch } from "node:fs";

const run = (script) =>
  new Promise((resolve) => {
    const p = spawn(process.execPath, [script], { stdio: "inherit" });
    p.on("exit", resolve);
  });

await run("scripts/build-css.mjs");
await run("scripts/build-media.mjs");

const next = spawn(process.execPath, ["node_modules/next/dist/bin/next", "dev", ...process.argv.slice(2)], { stdio: "inherit" });
next.on("exit", (code) => process.exit(code ?? 0));

let timer;
let busy = false;
let again = false;
const rebuild = async () => {
  if (busy) {
    again = true;
    return;
  }
  busy = true;
  await run("scripts/build-css.mjs");
  busy = false;
  if (again) {
    again = false;
    rebuild();
  }
};

watch("src", { recursive: true }, (_event, file) => {
  const f = String(file || "").replace(/\\/g, "/");
  if (!/\.(jsx?|mjs)$/.test(f) || f.startsWith("styles/")) return;
  clearTimeout(timer);
  timer = setTimeout(rebuild, 300);
});
watch("theme", () => {
  clearTimeout(timer);
  timer = setTimeout(rebuild, 300);
});

const stop = () => {
  next.kill("SIGINT");
  process.exit(0);
};
process.on("SIGINT", stop);
process.on("SIGTERM", stop);
