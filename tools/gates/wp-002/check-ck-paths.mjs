// WP-002 clause (final audit P-02, B2): "the CK under MO2: the `SkTr-ck` profile (only Starfield.esm, SFBGS003.esm
// and SkipTracer.esm) and the work mod `SkipTracer-work` exist; through MO2 the CK saves a throwaway plugin with one
// quest-stage fragment and compiles one script, and where each file landed (plugin, `.pex`, fragment `.psc`,
// FaceGen and voice output paths) is recorded in `docs/parts/WP-002/ck-paths.md` (runnable on evidence files: the
// `overwrite` listing after the session); whether the CK should be started from MO2 at all is settled here".
// Evidence: ck-paths.md (KV; the PC ledger passes --doc docs/parts/WP-002/ck-paths.md), overwrite-after-ck.txt
// (listing of MO2\overwrite after the CK session, before the harvest), dev-listing.txt, starfield-ccc.txt (copy
// of the dev copy's Starfield.ccc: plugins the game always loads, which MO2 may list), dev-config/profiles/SkTr-ck/plugins.txt.
//   node tools/gates/wp-002/check-ck-paths.mjs [--evidence DIR] [--doc FILE] [--must-flag CODE]   prints CK PATHS RECORDED
import path from "node:path";
import { listingHas, mo2Dir, parseKV, readTextFile, run, snapshotText, winInside, winKey, winNorm } from "./lib.mjs";

const W = path.win32;

run("CK PATHS RECORDED", ({ ev, args, flag }) => {
  const kv = args.doc ? parseKV(readTextFile(path.resolve(process.cwd(), args.doc))) : ev.kv("ck-paths.md");
  const dev = ev.listing("dev-listing.txt");
  // profile and work mod exist
  if (!listingHas(dev, W.join(mo2Dir(), "profiles", "SkTr-ck"))) flag("E_PROFILE", "MO2\\profiles\\SkTr-ck missing");
  if (!listingHas(dev, W.join(mo2Dir(), "mods", "SkipTracer-work"))) flag("E_WORK_MOD", "MO2\\mods\\SkipTracer-work missing");
  // SkTr-ck enables only the plugins §3.1 names (plus the game's own .ccc list, which loads regardless).
  const line = /profiles\\SkTr-ck\\\s+.*?plugins\.txt holds ([^(]+?)\s*\(/.exec(snapshotText("plan03-3.1-3.3.md"))?.[1];
  if (!line) throw new Error("plan03-3.1-3.3.md: SkTr-ck plugin list missing");
  const allowed = new Set(line.split(/,\s*|\s+and\s+/).map((s) => s.trim().toLowerCase()).filter(Boolean));
  const ccc = new Set(ev.text("starfield-ccc.txt").split("\n").map((l) => l.trim().toLowerCase()).filter(Boolean));
  const enabled = ev.text("dev-config/profiles/SkTr-ck/plugins.txt").split("\n").map((l) => l.trim()).filter((l) => l.startsWith("*")).map((l) => l.slice(1).toLowerCase());
  for (const p of enabled) if (!allowed.has(p) && !ccc.has(p)) flag("E_CK_PLUGINS", `SkTr-ck enables ${p}; §3.1 allows only ${[...allowed].join(", ")}`);
  for (const p of ["starfield.esm", "sfbgs003.esm"]) if (!enabled.includes(p) && !ccc.has(p)) flag("E_CK_PLUGINS", `SkTr-ck does not load ${p}`);
  // where each file landed
  const ow = ev.listing("overwrite-after-ck.txt");
  const owRoot = W.join(mo2Dir(), "overwrite");
  if (winKey(ow.root) !== winKey(owRoot)) flag("E_LISTING", `overwrite-after-ck.txt lists ${ow.root}, not MO2\\overwrite`);
  const landed = (key, test, label) => {
    const v = kv[key];
    if (!v) return flag("E_FIELD", `ck-paths.md: "${key}:" missing`);
    const p = winNorm(v);
    if (!test(p)) flag("E_PATH", `${key} ${p} is not ${label}`);
    if (winInside(p, owRoot)) {
      const e = listingHas(ow, p);
      if (!e || e.type !== "F") flag("E_NOT_LANDED", `${key} ${p} is not in the overwrite listing`);
    } else if (!listingHas(dev, p)) flag("E_NOT_LANDED", `${key} ${p} is neither in MO2\\overwrite nor in dev-listing.txt`);
  };
  landed("plugin", (p) => /^SkTr_Proto_WP002\.(esm|esp)$/i.test(W.basename(p)), "a SkTr_Proto_WP002 plugin (§1.1 rule 4)");
  landed("pex", (p) => /\\Scripts\\[^\\]+\.pex$/i.test(p) || /\\Scripts\\.+\.pex$/i.test(p), "a .pex under Scripts\\");
  landed("fragment_psc", (p) => /\\Scripts\\Source\\.+\.psc$/i.test(p), "a .psc under Scripts\\Source\\");
  // FaceGen and voice: no NPC or line is made in this test, so the CK's output folder is recorded (observed if
  // the session produced one, else configured, read from the CK's settings).
  for (const k of ["facegen", "voice"]) {
    if (!kv[k] || !/^[A-Za-z]:\\/.test(winNorm(kv[k]))) flag("E_FIELD", `ck-paths.md: "${k}:" is not an absolute path`);
    if (!/^(observed|configured)$/i.test(kv[`${k}_basis`] ?? "")) flag("E_FIELD", `ck-paths.md: "${k}_basis:" must be observed or configured`);
  }
  // settled: start the CK from MO2 or not
  if (!/^(yes|no)$/i.test(kv.ck_start_via_mo2 ?? "")) flag("E_SETTLED", 'ck-paths.md: "ck_start_via_mo2:" must be yes or no');
  if (!kv.ck_start_basis) flag("E_SETTLED", 'ck-paths.md: "ck_start_basis:" (what the session saw) missing');
});
