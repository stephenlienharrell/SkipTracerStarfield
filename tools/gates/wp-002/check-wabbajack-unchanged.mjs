// WP-002 clause (plan/03 group): "nothing written under `E:\Wabbajack\My Starfield List\` (runnable: a before/after
// listing of that folder's top level and its `profiles\`, equal)". Absence check; control: fixtures/bad-wabbajack-changed.
// Evidence: wabbajack-listing-before.txt and wabbajack-listing-after.txt (each read from the evidence folder, or from
// its raw\ subfolder when the top-level copy is absent), sf1edit-source.md (the one file read from that folder, §1.2
// N11), ck-launch.md. Listings carry names, sizes and times only, never hashes (plan/03 §2 rule 1 forbids reading files
// there). Two formats are read (orchestrator contract rev 6, 2026-12-10), so a "before" taken in the older format can be
// compared with an "after" taken with list-tree.mjs:
//   - "sktr-listing v1" (list-tree.mjs; recommended: --max-depth 2 --full MO2\profiles);
//   - the older PowerShell listing bor recorded on 2026-12-09: a "# Read-only listing of '<root>' ... Taken <time>."
//     header (or "same scope as wabbajack-listing-before.txt"), "## <folder> [top level] [(recursive)]" sections and
//     "\<relpath><TAB><size or <DIR>><TAB><mtime>" rows.
// Each listing is normalised to (type, size, mtime) per relative path plus the folders it lists; only entries whose
// parent folder BOTH listings cover are compared. Both must cover the instance's profiles folder in full (`profiles\`
// at the top level, or `MO2\profiles\`, where this instance keeps them) with something inside a profile. Times are
// compared to the millisecond (1 ms tolerance: the older format keeps 100 ns ticks, list-tree rounds to ms).
// The root must be the folder the §1.2 N11 row names; the "before" listing must predate the SF1Edit copy and the "after"
// listing must come after the CK launch.
//   node tools/gates/wp-002/check-wabbajack-unchanged.mjs [--evidence DIR] [--must-flag CODE]   prints WABBAJACK UNCHANGED
import { Fail, approvalRow, parseIso, parseListing, run, winKey, winNorm } from "./lib.mjs";

const rel = (p) => winNorm(p).replace(/^\\+/, "").replace(/\\+$/, "");
const parentOf = (p) => (p.includes("\\") ? p.slice(0, p.lastIndexOf("\\")) : "");
const inside = (p, dir) => dir === "" || p === dir || p.startsWith(dir + "\\");

// -> { format, root, recorded, entries: Map(lowerRel -> {type,path,size,mtime}), covers(dirLower), coversAll(dirLower) }
function normalise(text, name, beforeRoot) {
  const first = (text.split("\n").find((l) => l.trim()) ?? "").replace(/^\uFEFF/, "").trim();
  if (/^#\s*format:/m.test(text)) {
    const l = parseListing(text, name);
    if (l.problems.length) throw new Fail("E_FORMAT", l.problems.join("; "));
    const depth = /^\d+$/.test(l.meta.max_depth ?? "") ? Number(l.meta.max_depth) : Infinity;
    const full = (l.meta.full ?? "").split(/[;,]/).map((s) => rel(s.trim()).toLowerCase()).filter((s) => s && s !== "-");
    const entries = new Map();
    for (const e of l.entries.values()) entries.set(rel(e.path).toLowerCase(), { type: e.type, path: rel(e.path), size: e.size, mtime: e.mtime });
    const coversAll = (d) => depth === Infinity || full.some((f) => inside(d, f));
    const covers = (d) => coversAll(d) || (d === "" ? 0 : d.split("\\").length) < depth;
    return { format: "sktr-listing v1", root: l.root, recorded: l.meta.recorded_utc, entries, covers, coversAll, full: l.meta.full ?? "" };
  }
  const head = /^#\s*Read-only listing(?: of '([^']+)')?(.*?)Taken\s+(\S+?)\.?(?:\s|$)/i.exec(first);
  if (!head) throw new Fail("E_FORMAT", `${name}: neither "# format: sktr-listing v1" nor the older "# Read-only listing of '<root>' ... Taken <time>." header`);
  let root = head[1];
  if (!root && /same scope as wabbajack-listing-before\.txt/i.test(head[2])) root = beforeRoot;
  if (!root) throw new Fail("E_FORMAT", `${name}: the header names no root`);
  const flat = [], deep = [];
  const entries = new Map();
  let section = null;
  for (const raw of text.split("\n").slice(text.split("\n").findIndex((l) => l.trim()) + 1)) {
    const line = raw.replace(/\r$/, "");
    if (!line.trim()) continue;
    const s = /^##\s+(.*?)\s*$/.exec(line);
    if (s) {
      const recursive = /\(recursive\)\s*$/i.test(s[1]);
      const name_ = s[1].replace(/\(recursive\)\s*$/i, "").trim();
      const dir = /^top level$/i.test(name_) ? "" : rel(name_.replace(/\s+top level$/i, "")).toLowerCase();
      (recursive ? deep : flat).push(dir);
      section = dir;
      continue;
    }
    if (line.startsWith("#")) continue;
    const c = line.split("\t");
    if (section === null || c.length !== 3 || !c[0].startsWith("\\")) throw new Fail("E_FORMAT", `${name}: bad row "${line.slice(0, 80)}"`);
    const p = rel(c[0]);
    const dir = c[1] === "<DIR>";
    if (!dir && !/^\d+$/.test(c[1])) throw new Fail("E_FORMAT", `${name}: bad size in "${line.slice(0, 80)}"`);
    entries.set(p.toLowerCase(), { type: dir ? "D" : "F", path: p, size: dir ? null : Number(c[1]), mtime: c[2] });
  }
  const coversAll = (d) => deep.some((f) => inside(d, f));
  const covers = (d) => coversAll(d) || flat.includes(d);
  return { format: "older PowerShell listing", root: winNorm(root), recorded: head[3], entries, covers, coversAll, full: deep.join(";") };
}

run("WABBAJACK UNCHANGED", ({ ev, flag }) => {
  const root = /`(E:\\Wabbajack\\[^`\\]+)\\tools\\xEdit\\`/.exec(approvalRow("N11"))?.[1];
  if (!root) throw new Error("approvals-snapshot.md N11: no Wabbajack tools\\xEdit path");
  const pick = (n) => (ev.has(n) ? n : ev.has(`raw/${n}`) ? `raw/${n}` : n);
  const fa = pick("wabbajack-listing-before.txt"), fb = pick("wabbajack-listing-after.txt");
  const a = normalise(ev.text(fa), fa, null);
  const b = normalise(ev.text(fb), fb, a.root);
  const both = (d) => a.covers(d) && b.covers(d);
  // The profiles folder: profiles\ at the top level, or MO2\profiles\ (this instance's layout); it must hold something
  // inside a profile in both listings and be listed in full by both.
  const profIn = (l) => ["profiles", "mo2\\profiles"].filter((d) => [...l.entries.keys()].some((k) => k.startsWith(d + "\\") && k.slice(d.length + 1).includes("\\")));
  for (const [n, l] of [["before", a], ["after", b]]) {
    if (winKey(l.root) !== winKey(root)) flag("E_ROOT", `${n} listing root ${l.root} is not ${root}`);
    if (!profIn(l).length) flag("E_FORMAT", `${n} listing ${n === "before" ? fa : fb} (${l.format}, full: ${l.full || "-"}) holds nothing inside a profile under profiles\\ or MO2\\profiles\\; take it with list-tree.mjs --max-depth 2 --full MO2\\profiles`);
  }
  const shared = profIn(a).filter((d) => profIn(b).includes(d));
  if (profIn(a).length && profIn(b).length && !shared.some((d) => a.coversAll(d) && b.coversAll(d)))
    flag("E_FORMAT", "no profiles folder is listed in full by both listings");
  const ta = parseIso(a.recorded), tb = parseIso(b.recorded);
  const tCopy = parseIso(ev.kv("sf1edit-source.md").copied_utc), tCk = parseIso(ev.kv("ck-launch.md").recorded_utc);
  if (!(ta < tCopy)) flag("E_ORDER", `the before listing (${a.recorded}) was not taken before SF1Edit was copied from that folder`);
  if (!(tb > tCk && tb > tCopy)) flag("E_ORDER", `the after listing (${b.recorded}) was not taken after the SF1Edit copy and the CK launch`);
  const keys = new Set([...a.entries.keys(), ...b.entries.keys()].filter((k) => both(parentOf(k))));
  if (!keys.size) flag("E_FORMAT", "the two listings share no listed folder");
  let diffs = 0;
  for (const k of keys) {
    const x = a.entries.get(k), y = b.entries.get(k);
    let why = null;
    if (!x) why = "added";
    else if (!y) why = "removed";
    else if (x.type !== y.type) why = "type changed";
    else if (x.type === "F" && (x.size !== y.size || !(Math.abs(Date.parse(x.mtime) - Date.parse(y.mtime)) <= 1))) why = "size or time changed";
    if (why && diffs++ < 20) flag("E_CHANGED", `${(x ?? y).path}: ${why}`);
  }
});
