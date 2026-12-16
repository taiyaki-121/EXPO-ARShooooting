// Converts the teachers' Blender files in model/ into the .glb files the game loads
// (public/models/<id>.glb), using scripts/blend-to-glb.py inside Blender.
//
//   node scripts/build-models.mjs            all teachers
//   node scripts/build-models.mjs yagi       just one
//
// Needs Blender 4.4+ (5.x tested). Set BLENDER=<path to blender.exe> if it isn't installed
// in the usual place. After a model changes, re-check it in the 図鑑 3D view.
import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, statSync } from "node:fs";
import { join, resolve } from "node:path";

// model/<folder> -> game id (BossDef.id in app/game-data.ts)
const TEACHERS = { 鈴木先生: "suzuki", 大澤先生: "osawa", 八木先生: "yagi", 大橋先生: "ohashi" };

const root = resolve(import.meta.dirname, "..");
const blender =
  process.env.BLENDER ||
  [
    "C:/Program Files/Blender Foundation/Blender 5.3/blender.exe",
    "C:/Program Files/Blender Foundation/Blender 5.2/blender.exe",
    "C:/Program Files/Blender Foundation/Blender 5.1/blender.exe",
    "C:/Program Files/Blender Foundation/Blender 5.0/blender.exe",
    "C:/Program Files/Blender Foundation/Blender 4.5/blender.exe",
    "/Applications/Blender.app/Contents/MacOS/Blender",
    "blender",
  ].find((p) => p === "blender" || existsSync(p));

// The .blend somewhere under model/<folder>/ (folders may be nested, e.g. 八木先生/八木先生/)
function findBlend(dir) {
  for (const f of readdirSync(dir)) {
    const p = join(dir, f);
    if (statSync(p).isDirectory()) {
      const found = findBlend(p);
      if (found) return found;
    } else if (f.endsWith(".blend")) return p;
  }
  return null;
}

const only = process.argv[2];
let failed = 0;
for (const [folder, id] of Object.entries(TEACHERS)) {
  if (only && only !== id) continue;
  const dir = join(root, "model", folder);
  const blend = existsSync(dir) && findBlend(dir);
  if (!blend) {
    console.log(`- ${id}: no .blend in model/${folder}, skipped`);
    continue;
  }
  const out = join(root, "public", "models", `${id}.glb`);
  process.stdout.write(`- ${id}: ${blend.slice(root.length + 1)} -> public/models/${id}.glb ... `);
  try {
    // --disable-autoexec: never run scripts embedded in the .blend
    const log = execFileSync(
      blender,
      ["-b", "--disable-autoexec", blend, "--python", join(root, "scripts", "blend-to-glb.py"), "--", id, out],
      { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }
    );
    if (!log.includes("EXPORTED")) throw new Error(log.split("\n").slice(-15).join("\n"));
    console.log("ok");
  } catch (e) {
    failed++;
    console.log("FAILED");
    console.error(String(e.stdout || e.message).split("\n").filter((l) => /Error|Traceback|line \d/.test(l)).join("\n"));
  }
}
process.exit(failed ? 1 : 0);
