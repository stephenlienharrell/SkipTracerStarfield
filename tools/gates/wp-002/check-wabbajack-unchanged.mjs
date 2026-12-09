// WP-002 clause (plan/03 group): "nothing written under `E:\Wabbajack\My Starfield List\` (runnable: a before/after
// listing of that folder's top level and its `profiles\`, equal)". Absence check; control: fixtures/bad-wabbajack-changed.
// Evidence: wabbajack-listing-before.txt and wabbajack-listing-after.txt (list-tree.mjs --max-depth 1 --full profiles,
// without --hash: plan/03 §2 rule 1 forbids reading files there, and a listing reads only names, sizes and times),
// sf1edit-source.md (the one file read from that folder, §1.2 N11), ck-launch.md. The root must be the folder the §1.2
// N11 row names; the "before" listing must predate the SF1Edit copy and the "after" listing must come after the CK
// launch; every entry must be equal (type; for files size and modification time, and SHA-256 where both carry one).
//   node tools/gates/wp-002/check-wabbajack-unchanged.mjs [--evidence DIR] [--must-flag CODE]   prints WABBAJACK UNCHANGED
import { approvalRow, parseIso, run, winKey } from "./lib.mjs";

run("WABBAJACK UNCHANGED", ({ ev, flag }) => {
  const root = /`(E:\\Wabbajack\\[^`\\]+)\\tools\\xEdit\\`/.exec(approvalRow("N11"))?.[1];
  if (!root) throw new Error("approvals-snapshot.md N11: no Wabbajack tools\\xEdit path");
  const a = ev.listing("wabbajack-listing-before.txt");
  const b = ev.listing("wabbajack-listing-after.txt");
  for (const [n, l] of [["before", a], ["after", b]]) {
    if (winKey(l.root) !== winKey(root)) flag("E_ROOT", `${n} listing root ${l.root} is not ${root}`);
    if (!/(^|;)profiles($|;)/i.test(l.meta.full ?? "")) flag("E_FORMAT", `${n} listing does not list profiles\\ in full`);
    if (![...l.entries.values()].some((e) => /^profiles\\[^\\]+\\/i.test(e.path))) flag("E_FORMAT", `${n} listing holds nothing inside profiles\\`);
  }
  const ta = parseIso(a.meta.recorded_utc), tb = parseIso(b.meta.recorded_utc);
  const tCopy = parseIso(ev.kv("sf1edit-source.md").copied_utc), tCk = parseIso(ev.kv("ck-launch.md").recorded_utc);
  if (!(ta < tCopy)) flag("E_ORDER", "the before listing was not taken before SF1Edit was copied from that folder");
  if (!(tb > tCk && tb > tCopy)) flag("E_ORDER", "the after listing was not taken after the SF1Edit copy and the CK launch");
  const keys = new Set([...a.entries.keys(), ...b.entries.keys()]);
  let diffs = 0;
  for (const k of keys) {
    const x = a.entries.get(k), y = b.entries.get(k);
    let why = null;
    if (!x) why = "added";
    else if (!y) why = "removed";
    else if (x.type !== y.type) why = "type changed";
    else if (x.type === "F" && (x.size !== y.size || x.mtime !== y.mtime || (x.sha && y.sha && x.sha !== y.sha))) why = "content or time changed";
    if (why && diffs++ < 20) flag("E_CHANGED", `${(x ?? y).path}: ${why}`);
  }
});
