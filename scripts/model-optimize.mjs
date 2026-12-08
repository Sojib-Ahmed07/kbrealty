// scripts/model-optimize.mjs
// npm run model:optimize -- "D:\models\house.glb" ["D:\models\house2.glb" …]
// Makes 3D models 3–4× smaller before you upload them (e.g. 11.5 MB → 3.3 MB) with no visible difference:
//   • meshes compressed with meshopt (the website's viewer decodes it)
//   • textures converted to WebP, at most 2048 px
//   • colour palettes NOT merged (that changed some colours in testing)
// Writes "<name>.web.glb" next to each file; the original is not touched. Smaller files = faster tours for buyers and
// more views inside Supabase's free 5 GB a month.
import { spawnSync } from "node:child_process";
import { existsSync, statSync } from "node:fs";
import { join } from "node:path";

const files = process.argv.slice(2);
if (!files.length) {
    console.log('Usage: npm run model:optimize -- "C:\\path\\to\\model.glb" ["another.glb" …]');
    process.exit(1);
}

const cli = join(process.cwd(), "node_modules", "@gltf-transform", "cli", "bin", "cli.js");
if (!existsSync(cli)) {
    console.error("Run `npm install` first (the optimizer is a dev dependency: @gltf-transform/cli).");
    process.exit(1);
}

const mb = (n) => (n / 1024 / 1024).toFixed(1) + " MB";
let failed = 0;
for (const input of files) {
    if (!existsSync(input) || !/\.glb$/i.test(input)) {
        console.error(`✗ ${input}: not a .glb file`);
        failed++;
        continue;
    }
    const output = input.replace(/\.glb$/i, ".web.glb");
    console.log(`… ${input}`);
    const r = spawnSync(
        process.execPath,
        [cli, "optimize", input, output, "--compress", "meshopt", "--texture-compress", "webp", "--texture-size", "2048", "--simplify", "false", "--palette", "false"],
        { stdio: ["ignore", "ignore", "pipe"], encoding: "utf8" },
    );
    if (r.status !== 0 || !existsSync(output)) {
        console.error(`✗ ${input}\n${r.stderr || "optimizer failed"}`);
        failed++;
        continue;
    }
    const a = statSync(input).size;
    const b = statSync(output).size;
    console.log(`✓ ${output}  ${mb(a)} → ${mb(b)}${b > 50 * 1024 * 1024 ? "  (still over 50 MB — Supabase's free plan won't take it)" : ""}`);
}
process.exit(failed ? 1 : 0);