// WP-019 (G-18 cruise exit, G-30 PCM overlays): parsers and decision rules shared by the wp-019 gate scripts.
// Every rule here is the one docs/parts/WP-019/bor-run.md states in words; the checkers only print what it decides.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const HERE = path.dirname(fileURLToPath(import.meta.url));
export const REPO = path.resolve(HERE, "..", "..", "..");
export const WP = path.join(REPO, "tests", "gates", "WP-019");
export const EV = path.join(WP, "evidence");
export const rel = (p) => path.relative(REPO, p).split(path.sep).join("/");
export const fromRepo = (p) => path.resolve(REPO, ...String(p).split(/[\\/]/));
export const readText = (p) => fs.readFileSync(p, "utf8").replace(/^\uFEFF/, "");

export function args(argv = process.argv.slice(2)) {
  const flags = {}, pos = [];
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith("--")) {
      if (i + 1 < argv.length && !argv[i + 1].startsWith("--")) flags[a] = argv[++i];
      else flags[a] = true;
    } else pos.push(a);
  }
  return { flags, pos };
}

export function finish(fails, okLine) {
  if (fails.length) { for (const f of fails) console.error("FAIL " + f); process.exit(1); }
  console.log(okLine);
  process.exit(0);
}

// key=value pairs of one log or report line (a value runs to the next space).
export const kv = (s) => Object.fromEntries([...String(s).matchAll(/(\w+)=(\S*)/g)].map((m) => [m[1], m[2]]));
// The game prints Papyrus Bools as true/false (WP-206 b13), the harness its own words as yes/no: compare without case.
export const isTrue = (v) => typeof v === "string" && /^(true|yes)$/i.test(v);

// ---- the harness user log (SkTr_Harness019) ----
// The game logs a string literal in the case it first met anywhere in the Papyrus VM ("ref" printed as "Ref", bor b22,
// WP-016/WP-018): topics, keys and word values (any with a letter outside a-f) are read in lower case; FormIDs and
// numbers stay as printed.
const word = (v) => (/[g-z_]/i.test(v) ? v.toLowerCase() : v);
const logKv = (s) => Object.fromEntries(Object.entries(kv(s)).map(([k, v]) => [k.toLowerCase(), word(v)]));
export function parseLog(text) {
  const ev = { start: false, ready: null, env: null, waits: 0, cruise: null, hold: null, exits: [], arrival: null,
    arrivalEnd: null, restore: null, reentry: null, locs: [], overlayEnd: null, overlays: [], unloads: 0, done: null };
  for (const line of String(text).split(/\r?\n/)) {
    if (/SKTR\|H019\|START\b/i.test(line)) ev.start = true;
    const d = /SKTR\|DONE\|H019\|(.*)$/i.exec(line);
    if (d) { ev.done = logKv(d[1]); continue; }
    const m = /SKTR\|H019\|(\w+)\|(.*)$/i.exec(line);
    if (!m) continue;
    const f = logKv(m[2]);
    switch (m[1].toLowerCase()) {
      case "ready": ev.ready = f; break;
      case "env": ev.env = f; break;
      case "wait": ev.waits++; break;
      case "cruise": ev.cruise = f; break;
      case "hold": ev.hold = f; break;
      case "exit": ev.exits.push(f); break;
      case "arrival": if ("placed" in f) ev.arrival = f; else ev.arrivalEnd = f; break;
      case "restore": ev.restore = f; break;
      case "reentry": ev.reentry = f; break;
      case "loc": ev.locs.push(f); break;
      case "overlay":
        if (/^loaded\b/i.test(m[2])) ev.overlays.push(f);
        else if (/^unloaded\b/i.test(m[2])) ev.unloads++;
        else ev.overlayEnd = f;
        break;
      default: break;
    }
  }
  return ev;
}

export const METHODS = ["layer", "fartravel", "moveto"];

// G-18: Yes = a scriptable call (layer or fartravel) ended an active cruise, the controls came back after the restore
// and the pilot could cruise again; Partial = cruise ended only by the moveto teleport, or ended but the controls or
// the re-entry did not come back; No = cruise was active and held (control) and no method ended it.
// A session in which cruise was never seen, or the hold control failed, answers nothing (returns valid=false).
export function decideG18(ev) {
  const why = [];
  if (!ev.start || !ev.done) why.push("the harness did not start and finish (START and DONE lines)");
  if (!ev.cruise || !isTrue(ev.cruise.seen)) why.push("cruise mode was never seen active (the pilot did not engage it)");
  if (ev.cruise && isTrue(ev.cruise.seen) && (!ev.hold || !isTrue(ev.hold.active))) why.push("hold control failed: cruise ended by itself before any method ran");
  if (why.length) return { valid: false, why };
  const order = ev.exits.map((e) => e.method);
  const expected = METHODS.slice(0, order.length);
  if (order.join(",") !== expected.join(",")) return { valid: false, why: [`methods ran out of order: ${order.join(",")}`] };
  const hit = ev.exits.find((e) => isTrue(e.exited));
  const later = hit ? ev.exits.slice(ev.exits.indexOf(hit) + 1) : [];
  if (later.length) return { valid: false, why: [`a method ran after ${hit.method} had ended cruise`] };
  const controls = ev.restore && isTrue(ev.restore.controls);
  const reentry = ev.reentry && isTrue(ev.reentry.active);
  const arrival = ev.arrival && isTrue(ev.arrival.enabled) && !/^none$/i.test(ev.arrival.placed || "none");
  let answer, branch;
  if (!hit) { answer = "No"; branch = "fallback: standard tier-2/3 interdiction only (G-18 row; no cruise exit)"; }
  else if (hit.method === "moveto") { answer = "Partial"; branch = "cruise ends only by teleporting the player's ship in place; WP-038 decides if that is acceptable"; }
  else if (!controls || !reentry) { answer = "Partial"; branch = `cruise ends by ${hit.method}, but the cruise controls ${controls ? "came back" : "did not come back"} and the re-entry ${reentry ? "worked" : "was not seen"}`; }
  else { answer = "Yes"; branch = `cruise interdiction as designed (D73): our quest ends cruise with ${hit.method === "layer" ? "InputEnableLayer.EnableCruiseMode(False)" : "the far-travel dependency on an InputEnableLayer"}, then restores the layer`; }
  return { valid: true, answer, method: hit ? hit.method : "none", after: hit ? Number(hit.after) : null, controls: !!controls,
    reentry: !!reentry, arrival: !!arrival, branch };
}

// ---- the SF1Edit lookups report (tools/pc/xedit/SkTr_WP019Lookups.pas) ----
export function parseLookups(text) {
  const r = { header: false, end: null, files: [], nodes: [], quests: [], qleaf: [], qlink: [], named: [] };
  for (const line of String(text).split(/\r?\n/)) {
    if (/^SKTR_WP019_LOOKUPS v1\s*$/.test(line)) r.header = true;
    const e = /^SKTR_WP019_END (.*)$/.exec(line);
    if (e) { r.end = Object.fromEntries(Object.entries(kv(e[1])).map(([k, v]) => [k, Number(v)])); continue; }
    const m = /^(FILE|NODE|QUEST|QLEAF|QLINK|NAMED) (.*)$/.exec(line);
    if (!m) continue;
    const f = kv(m[2]);
    ({ FILE: r.files, NODE: r.nodes, QUEST: r.quests, QLEAF: r.qleaf, QLINK: r.qlink, NAMED: r.named })[m[1]].push(f);
  }
  return r;
}

const fileOf = (ref) => (ref && ref !== "-" ? ref.split(":")[1] : "");
const list = (s) => (!s || s === "-" ? [] : s.split(";"));

// How plugins hang their own PCM nodes under another file's branch (the G-30 insertion question):
//   cross             nodes whose parent belongs to another file (a DLC node under a Starfield.esm branch)
//   parentOverridden  of those, the parent is overridden by the child's own file
//   listed            of those, the child is in the parent's winning node list (PCCB)
//   noOverride        cross nodes whose parent the child's file does not override
//   noOverrideListed  of those, the child is still in the parent's winning list (only possible if a third file lists it)
// route: prtn-only   some cross node is neither listed nor backed by a parent override: the engine must build the
//                    tree from each node's own parent field (PRTN), so a plugin can add a node with no override;
//        parent-list every cross node's file overrides the parent and lists the child: the pattern needs a parent
//                    override (D26 forbids it), the in-game test decides whether PRTN alone is enough;
//        none        no cross-file node at all (nothing to learn from the vanilla files).
export function pcmInsertion(r) {
  const key = (sig, file, edid) => `${sig}:${file}:${edid}`;
  const byKey = new Map(r.nodes.map((n) => [key(n.sig, n.master, n.edid), n]));
  const s = { cross: 0, parentOverridden: 0, listed: 0, noOverride: 0, noOverrideListed: 0, examples: [] };
  for (const n of r.nodes) {
    if (!n.parent || n.parent === "-" || n.sig === "PCMT") continue;
    const pf = fileOf(n.parent);
    if (!pf || pf === n.master) continue;
    s.cross++;
    const p = byKey.get(n.parent);
    const me = key(n.sig, n.master, n.edid);
    const ovr = p ? list(p.ovr).includes(n.master) : false;
    const inList = p ? list(p.kids).includes(me) : false;
    if (ovr) s.parentOverridden++;
    if (inList) s.listed++;
    if (!ovr) { s.noOverride++; if (inList) s.noOverrideListed++; }
    if (!ovr && !inList && s.examples.length < 5) s.examples.push(`${me} under ${n.parent}`);
  }
  const unbacked = s.noOverride - s.noOverrideListed;
  s.route = s.cross === 0 ? "none" : unbacked > 0 ? "prtn-only" : s.parentOverridden === s.cross && s.listed === s.cross ? "parent-list" : "mixed";
  return s;
}

// The interdiction alias that names the satellite (Alias_InterdictionSat in SFFL_SE_JG04_B_CF_Interdiction) and the
// record its leaves point to.
export function interdictionSat(r) {
  const links = r.qlink.filter((l) => /interdiction/i.test(l.edid) && /InterdictionSat/i.test(l.path));
  return links.length ? links.map((l) => `${l.to}[kw=${l.kw}]`).join(",") : "none";
}

// ---- the CK test plugin's text dump (tools/xedit/SkTr_DumpRecords.pas stream, SKTR_DUMP v1) ----
export function parsePluginDump(text, plugin) {
  const out = { found: false, masters: [], records: [] };
  let inFile = false, rec = null;
  for (const line of String(text).split(/\r?\n/)) {
    const f = /^@@FILE NAME=(\S+) MASTERS=(\S*) /.exec(line);
    if (f) { inFile = f[1].toLowerCase() === plugin.toLowerCase(); if (inFile) { out.found = true; out.masters = f[2] ? f[2].split(",") : []; } rec = null; continue; }
    if (!inFile) continue;
    if (/^@@ENDFILE/.test(line)) { inFile = false; rec = null; continue; }
    const r = /^@@RECORD SIG=(\w+) OBJ=(\w+) FID=(\w+) OWN=([01]) DELETED=([01]) MASTERFILE=(\S*) EDID=(.*)$/.exec(line);
    if (r) { rec = { sig: r[1], own: r[4] === "1", masterFile: r[6], edid: r[7].trim(), lines: [] }; out.records.push(rec); continue; }
    if (rec) rec.lines.push(line);
  }
  return out;
}

// G-30 static half: the dev-only PCM test plugin holds a new content node under a vanilla branch, a location with
// LocTypeOverlay and our test keyword, the probe activator with its script, and no override of any vanilla record.
export function checkPcmPlugin(d) {
  const fails = [];
  if (!d.found) return { fails: ["the plugin is not in the dump"], facts: {} };
  const own = d.records.filter((r) => r.own), ovr = d.records.filter((r) => !r.own);
  for (const r of ovr) fails.push(`override of ${r.sig} ${r.edid} (${r.masterFile}): D26 forbids it; remove it in SF1Edit and dump again`);
  const bad = d.masters.filter((m) => !["Starfield.esm", "SFBGS003.esm"].includes(m));
  if (bad.length) fails.push(`masters outside Starfield.esm and SFBGS003.esm: ${bad.join(",")}`);
  const pccn = own.filter((r) => r.sig === "PCCN");
  const under = pccn.map((r) => ({ r, p: r.lines.map((l) => /PRTN[^=]*= @REF (PCBN):(\S+):([0-9A-Fa-f]{6}) ?(\S*)/.exec(l)).find(Boolean) }))
    .filter((x) => x.p && /^(Starfield\.esm|SFBGS003\.esm)$/i.test(x.p[2]));
  if (!under.length) fails.push("no content node (PCCN) of ours whose parent (PRTN) is a vanilla branch (PCBN of Starfield.esm or SFBGS003.esm)");
  const content = under.map((x) => x.r.lines.map((l) => /PCCC[^=]*= @REF (WRLD|PKIN|LVLP):(\S+):/.exec(l)).find(Boolean)).filter(Boolean);
  if (!content.length) fails.push("the content node has no content (PCCC: an overlay worldspace or a pack-in)");
  const lctn = own.filter((r) => r.sig === "LCTN" && r.lines.some((l) => / LocTypeOverlay\s*$/.test(l)) && r.lines.some((l) => / SkTr_Proto019_OverlayKW\s*$/.test(l)));
  if (!lctn.length) fails.push("no location of ours with the keywords LocTypeOverlay and SkTr_Proto019_OverlayKW");
  const acti = own.filter((r) => r.sig === "ACTI" && r.lines.some((l) => /= SkTr_Proto019_OverlayProbe\s*$/.test(l)));
  if (!acti.length) fails.push("no activator of ours carrying the script SkTr_Proto019_OverlayProbe");
  return { fails, facts: { own: own.length, overrides: ovr.length, pccn: pccn.length, parent: under.length ? `${under[0].p[1]}:${under[0].p[2]}:${under[0].p[4] || under[0].p[3]}` : "none",
    content: content.length ? content[0][1] : "none", lctn: lctn.length, acti: acti.length } };
}

// G-30 in-game half: Yes = the probe inside our overlay loaded during a landing on a planet, in a location that has
// our test keyword; Partial = the probe loaded but its location lacks our keyword (the content was placed, not as our
// location); No = the pilot landed at least LANDINGS_MIN times on planet surfaces and the probe never loaded.
// A session with fewer landings and no overlay answers nothing.
export const LANDINGS_MIN = 5;
export function decideG30(ev) {
  if (!ev.done || !isTrue(ev.done.pcm)) return { valid: false, why: ["the PCM test plugin was not loaded in the session (DONE pcm=no)"] };
  const landings = Number(ev.done.landings || 0);
  const seen = ev.overlays;
  if (!seen.length && landings < LANDINGS_MIN) return { valid: false, why: [`only ${landings} landing(s) and no overlay; ${LANDINGS_MIN} are needed for a No`] };
  if (!seen.length) return { valid: true, answer: "No", landings, overlays: 0, branch: "fallback: hideouts as interiors reached from our own map markers (G-30 row)" };
  const ours = seen.filter((o) => isTrue(o.test_kw));
  if (ours.length) return { valid: true, answer: "Yes", landings, overlays: seen.length, planet: ours[0].planet, branch: "hideouts as PCM-placed overlays (F-27, F-68), added with no vanilla override" };
  return { valid: true, answer: "Partial", landings, overlays: seen.length, planet: seen[0].planet, branch: "our content is placed, but not inside our own location; WP-038 decides" };
}
