// WP-002 clause: "the owned Creations snapshot exists and its hash list matches the files (runnable on evidence files)".
// Evidence: owned-creations.md (KV: mod_folder, source_folder, recorded_utc), owned-creations-hashes.csv
// (list-tree.mjs --csv of the mod folder: path,size,sha256), dev-listing.txt. The mod folder must be
// MO2\mods\Owned-Creations-<YYYY-MM-DD>; every sfta plugin named by §1.2 A4 ("sfta01-06") must be in the list;
// every listed file must be in dev-listing.txt with the same size, and the mod folder may hold no unlisted file.
// With --live (on bor) every file is re-hashed from the mod folder itself and must equal the list.
//   node tools/gates/wp-002/check-owned-snapshot.mjs [--evidence DIR] [--live] [--must-flag CODE]   prints OWNED SNAPSHOT MATCHES
import { existsSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { HEX64, listingHas, mo2Dir, need, ownedRequired, parseCsv, run, sha256File, winKey, winNorm } from "./lib.mjs";

run("OWNED SNAPSHOT MATCHES", ({ ev, args, flag }) => {
  const kv = ev.kv("owned-creations.md");
  if (!need(kv, ["mod_folder", "source_folder", "recorded_utc"], "owned-creations.md", flag)) return;
  const mod = winNorm(kv.mod_folder);
  const name = path.win32.basename(mod);
  if (!/^Owned-Creations-\d{4}-\d{2}-\d{2}$/.test(name) || winKey(path.win32.dirname(mod)) !== winKey(path.win32.join(mo2Dir(), "mods")))
    flag("E_FOLDER", `mod_folder ${mod} is not MO2\\mods\\Owned-Creations-<YYYY-MM-DD>`);
  const rows = parseCsv(ev.text("owned-creations-hashes.csv"));
  const head = rows.shift() ?? [];
  if (head.join(",").toLowerCase() !== "path,size,sha256") return flag("E_FORMAT", 'owned-creations-hashes.csv: header must be "path,size,sha256"');
  if (!rows.length) return flag("E_EMPTY", "owned-creations-hashes.csv lists no file");
  const listed = new Map();
  for (const r of rows) {
    if (r.length !== 3 || !/^\d+$/.test(r[1]) || !HEX64.test(r[2])) { flag("E_FORMAT", `bad row: ${r.join(",")}`); continue; }
    listed.set(winNorm(r[0]).toLowerCase(), { path: winNorm(r[0]), size: Number(r[1]), sha: r[2].toLowerCase() });
  }
  const names = new Set([...listed.values()].map((e) => path.win32.basename(e.path).toLowerCase()));
  for (const req of ownedRequired()) if (!names.has(req)) flag("E_REQUIRED", `${req} (§1.2 A4) is not in the snapshot`);
  const dev = ev.listing("dev-listing.txt");
  for (const e of listed.values()) {
    const d = listingHas(dev, path.win32.join(mod, e.path));
    if (!d || d.type !== "F") flag("E_HASH_LIST", `${e.path} is in the hash list but not in the mod folder (dev-listing.txt)`);
    else if (d.size !== e.size) flag("E_HASH_LIST", `${e.path}: size ${d.size} in the mod folder, ${e.size} in the hash list`);
  }
  const modRel = winKey(path.win32.relative(dev.root, mod));
  for (const d of dev.entries.values()) {
    if (d.type !== "F" || !d.path.toLowerCase().startsWith(modRel + "\\")) continue;
    const rel = d.path.slice(modRel.length + 1).toLowerCase();
    if (!listed.has(rel)) flag("E_HASH_LIST", `${d.path} is in the mod folder but not in the hash list`);
  }
  if (args.flags.has("live")) {
    // --live-root reads the files from another folder (cloud self-test only); on bor it is the recorded mod_folder.
    const live = args["live-root"] ? path.resolve(args["live-root"]) : mod;
    if (!existsSync(live)) return flag("E_LIVE", `${live} not found on this machine`);
    const seen = new Set();
    const walk = (abs, rel) => {
      for (const ent of readdirSync(abs, { withFileTypes: true })) {
        const r = rel ? rel + "\\" + ent.name : ent.name;
        const p = path.join(abs, ent.name);
        if (ent.isDirectory()) walk(p, r);
        else if (ent.isFile()) {
          seen.add(r.toLowerCase());
          const e = listed.get(r.toLowerCase());
          if (!e) flag("E_LIVE", `${r} is in the mod folder but not in the hash list`);
          else if (statSync(p).size !== e.size || sha256File(p) !== e.sha) flag("E_LIVE", `${r} differs from its hash-list entry`);
        }
      }
    };
    walk(live, "");
    for (const k of listed.keys()) if (!seen.has(k)) flag("E_LIVE", `${listed.get(k).path} is listed but missing from ${live}`);
  }
});
