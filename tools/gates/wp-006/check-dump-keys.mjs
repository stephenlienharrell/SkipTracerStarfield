// leaf-prep-b1.1 G8: the keys the drafts write in "dbg dump" (every GetStateLines) cover every key group plan/03 §8.1
// names, every key is legal for sktr_log.py (non-empty, no "|" and no "="), and no key is written twice.
// "capture and kidnap state" needs both a capture.* and a kidnap.* key; "director phase and timers" both of its keys.
// Usage: node check-dump-keys.mjs <plan03-8.1-snapshot.md>
import { positional, finish, readText, fromRoot } from "../wp-005/lib.mjs";
import { dumpKeys } from "./sktr-render.mjs";

const snap = readText(fromRoot(positional()[0] || "tests/gates/WP-006/plan03-8.1-snapshot.md"));
const map = JSON.parse(readText(fromRoot("tests", "gates", "WP-006", "dump-key-groups.json")));
const problems = [];
const m = snap.match(/`SKTR\|STATE\|key=value` lines: ([^;]*);/);
if (!m) { console.error("FAIL: no key group list in the snapshot"); process.exit(1); }
const groups = m[1].split(",").map((g) => g.trim().replace(/`/g, ""));
const keys = dumpKeys();
const names = keys.map((k) => k.key);

for (const k of keys) if (!k.key || /[|=]/.test(k.key) || /\s/.test(k.key)) problems.push(`illegal key "${k.key}" in ${k.script}`);
const dup = names.filter((n, i) => names.indexOf(n) !== i);
for (const d of new Set(dup)) problems.push(`key ${d} is written more than once (${keys.filter((k) => k.key === d).map((k) => k.script).join(", ")})`);
const startsWith = (key, pre) => key === pre || key.startsWith(pre.endsWith(".") ? pre : pre + ".") || (pre.endsWith(".") && key.startsWith(pre));
for (const g of groups) {
  const pres = map[g];
  if (!pres) { problems.push(`group "${g}" has no prefix in dump-key-groups.json`); continue; }
  const all = /\band\b/.test(g) && pres.length > 1;
  const hits = pres.map((p) => names.filter((n) => startsWith(n, p)));
  const ok = all ? hits.every((h) => h.length) : hits.some((h) => h.length);
  console.log(`${ok ? "ok     " : "MISSING"} ${g}: ${hits.flat().join(", ") || "-"}`);
  if (!ok) problems.push(`group "${g}" has no key (${pres.join(" / ")})`);
}
console.log(`groups=${groups.length} keys=${names.length}`);
finish(problems, "DUMP KEY GROUPS COMPLETE");
