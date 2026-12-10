// WP-002 clause (final audit P-02): "`CreationKitCustom.ini` as `plan/03` §3.3 gives it and CKPE are installed and
// recorded (runnable on evidence files)".
// §3.3: the ini holds the Papyrus script source folder and compiled folder, multiple-master loading and FaceGen
// export, sits in the dev copy's root, and its exact text is written into the toolchain part with its location.
// §3.3 names no key names ([Inferred: exact keys confirmed by WP-002 on bor]) and no path format, so folder values may use
// \ or / (the CK's own default ini uses /), and any key whose section or name contains FaceGen counts as the FaceGen
// export setting; when no CK ini on bor has one, ckpe.md records facegen_ini_key: none (searched: <files>) instead of an
// invented key (docs/parts/WP-002/gate-decisions.md, G25).
// Evidence: creationkitcustom-ini.txt (byte copy of the file), ckpe.md (KV: version, path, files, patches,
// allowsaveesm, ini_location; facegen_ini_key when the ini has no FaceGen key), dev-listing.txt, toolchain.md (the PC ledger passes --toolchain docs/parts/WP-002/toolchain.md).
//   node tools/gates/wp-002/check-ck-ini-ckpe.mjs [--evidence DIR] [--toolchain FILE] [--must-flag CODE]   prints CK INI AND CKPE RECORDED
import path from "node:path";
import { listingHas, need, parseIni, readTextFile, run, stockGame, winKey } from "./lib.mjs";

const W = path.win32;

run("CK INI AND CKPE RECORDED", ({ ev, args, flag }) => {
  const iniText = ev.text("creationkitcustom-ini.txt");
  const ini = parseIni(iniText);
  const all = [...ini].flatMap(([sec, m]) => [...m].map(([k, v]) => ({ sec, k, v })));
  const has = (re, label) => { if (!all.some(re)) flag("E_INI", `CreationKitCustom.ini has no ${label}`); };
  has((x) => x.sec === "papyrus" && /source/.test(x.k) && /scripts[\\/]source/i.test(x.v), "[Papyrus] script source folder (…Scripts\\Source or …Scripts/Source)");
  has((x) => x.sec === "papyrus" && /(output|compiled)/.test(x.k) && /scripts/i.test(x.v), "[Papyrus] compiled (output) folder");
  has((x) => /multiple.*master|master.*multiple/.test(x.k) && x.v === "1", "multiple-master loading key set to 1");
  const kv = ev.kv("ckpe.md");
  // FaceGen export: §3.3 lists it but its key is [Inferred]; WP-002 either puts a FaceGen key in the ini or records in
  // ckpe.md that no CK ini on bor has one (facegen_ini_key: none (searched: ...), naming the dev copy's CreationKit.ini).
  if (!all.some((x) => /facegen/i.test(x.sec + x.k))) {
    // Also accept the PC's split form: facegen_key: no key found + facegen_searched: <files> (bor, 2026-12-10).
    let fg = (kv.facegen_ini_key ?? "").trim();
    if (!fg && /^no key found\b/i.test((kv.facegen_key ?? "").trim()) && (kv.facegen_searched ?? "").trim())
      fg = `none (searched: ${kv.facegen_searched.trim()})`;
    if (!fg) flag("E_INI", "CreationKitCustom.ini has no FaceGen export setting, and ckpe.md records no facegen_ini_key: none (searched: ...) finding");
    else if (!/^none\b/i.test(fg) || !/searched:[^)]*\bCreationKit\.ini\b/i.test(fg)) flag("E_INI", `ckpe.md facegen_ini_key "${fg}" is not "none (searched: ...)" naming the dev copy's CreationKit.ini`);
  }
  if (!need(kv, ["version", "path", "files", "patches", "allowsaveesm", "ini_location"], "ckpe.md", flag)) return;
  const dev = ev.listing("dev-listing.txt");
  if (winKey(kv.ini_location) !== winKey(W.join(stockGame(), "CreationKitCustom.ini"))) flag("E_INI", `ini_location ${kv.ini_location} is not the dev copy's root`);
  else if (!listingHas(dev, kv.ini_location)) flag("E_INI", "CreationKitCustom.ini is not in dev-listing.txt");
  if (winKey(W.dirname(kv.path)) !== winKey(stockGame())) flag("E_CKPE", `CKPE path ${kv.path} is not in the dev copy's root`);
  for (const f of kv.files.split(/\s*[,;]\s*/).filter(Boolean)) if (!listingHas(dev, W.join(stockGame(), f))) flag("E_CKPE", `CKPE file ${f} is not in the dev copy's root`);
  if (!/^(on|off|absent)$/i.test(kv.allowsaveesm)) flag("E_CKPE", "allowsaveesm must be on, off or absent (P-04 needs it recorded)");
  if (kv.patches.split(/\s*[,;]\s*/).filter(Boolean).length < 2) flag("E_CKPE", "patches: the CKPE patch list is not recorded");
  // The exact ini text is in the toolchain part (§3.3: "written into docs/toolchain.md by WP-002 with the exact text").
  const tc = args.toolchain ? readTextFile(path.resolve(process.cwd(), args.toolchain)) : ev.text("toolchain.md");
  const norm = (s) => s.split("\n").map((l) => l.trim()).filter(Boolean).join("\n");
  const fences = [...tc.matchAll(/```[^\n]*\n([\s\S]*?)```/g)].map((m) => norm(m[1]));
  if (!fences.includes(norm(iniText))) flag("E_TOOLCHAIN", "the toolchain part has no fenced block equal to CreationKitCustom.ini");
});
