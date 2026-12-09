// WP-002 clause (final audit P-55, §1.2 N17): "saves and INIs are profile-local: a listing with hashes of Stephen's
// real `Saves` folder and INIs is equal before and after one full dev session (runnable on evidence files)".
// Absence-of-change check; control: fixtures/bad-real-ini-changed.
// Evidence: real-saves-ini-hashes-before.txt / -after.txt (list-tree.mjs --hash --max-depth 1 --full Saves on
// Documents\My Games\Starfield), dev-session.md (KV: profile, started_utc, finished_utc), profile-saves-after.txt
// (listing of MO2\profiles\<profile>\saves after the session). The before listing must predate the session and the
// after listing follow it; every Saves file and every top-level .ini must be equal (size, SHA-256); and the
// session's own save must have landed in the profile's saves folder (so saves really were profile-local).
//   node tools/gates/wp-002/check-real-saves.mjs [--evidence DIR] [--must-flag CODE]     prints REAL SAVES AND INIS UNCHANGED
import path from "node:path";
import { mo2Dir, need, parseIso, run, winKey } from "./lib.mjs";

run("REAL SAVES AND INIS UNCHANGED", ({ ev, flag }) => {
  const a = ev.listing("real-saves-ini-hashes-before.txt");
  const b = ev.listing("real-saves-ini-hashes-after.txt");
  const s = ev.kv("dev-session.md");
  if (!need(s, ["profile", "started_utc", "finished_utc"], "dev-session.md", flag)) return;
  for (const [n, l] of [["before", a], ["after", b]]) {
    if (!/\\Documents\\My Games\\Starfield$/i.test(l.root) && !/\\My Games\\Starfield$/i.test(l.root)) flag("E_ROOT", `${n} listing root ${l.root} is not ...\\My Games\\Starfield`);
    if (l.meta.hashes !== "yes") flag("E_FORMAT", `${n} listing has no hashes`);
    if (![...l.entries.values()].some((e) => e.type === "F" && /\.ini$/i.test(e.path) && !e.path.includes("\\"))) flag("E_FORMAT", `${n} listing holds no top-level .ini`);
    if (!l.entries.has("saves")) flag("E_FORMAT", `${n} listing has no Saves folder`);
  }
  if (winKey(a.root) !== winKey(b.root)) flag("E_ROOT", "the two listings have different roots");
  const ta = parseIso(a.meta.recorded_utc), tb = parseIso(b.meta.recorded_utc), t0 = parseIso(s.started_utc), t1 = parseIso(s.finished_utc);
  if (!(ta < t0 && t0 < t1 && t1 < tb)) flag("E_ORDER", "the listings do not bracket the dev session (before < started < finished < after)");
  const inScope = (e) => e.type === "F" && (/^saves\\/i.test(e.path) || (!e.path.includes("\\") && /\.ini$/i.test(e.path)));
  const keys = new Set([...a.entries.keys(), ...b.entries.keys()]);
  for (const k of keys) {
    const x = a.entries.get(k), y = b.entries.get(k);
    if (!(x && inScope(x)) && !(y && inScope(y))) continue;
    if (!x) flag("E_CHANGED", `${y.path} appeared during the dev session`);
    else if (!y) flag("E_CHANGED", `${x.path} disappeared during the dev session`);
    else if (x.size !== y.size || x.sha !== y.sha || !x.sha) flag("E_CHANGED", `${x.path} changed during the dev session`);
  }
  const ps = ev.listing("profile-saves-after.txt");
  const want = path.win32.join(mo2Dir(), "profiles", s.profile, "saves");
  if (winKey(ps.root) !== winKey(want)) flag("E_LOCAL", `profile-saves-after.txt lists ${ps.root}, not ${want}`);
  const fresh = [...ps.entries.values()].filter((e) => e.type === "F" && /\.sfs$/i.test(e.path) && Date.parse(e.mtime) >= t0 && Date.parse(e.mtime) <= t1 + 60000);
  if (!fresh.length) flag("E_LOCAL", `no .sfs written during the session in ${want}: saves were not shown to be profile-local`);
});
