// WP-008 cheat-sheet helpers shared by check-cheatsheet.mjs and check-evidence.mjs.
import { existsSync } from "node:fs";
import path from "node:path";
import { EXTRA_KEYS, GATE_DIR, KEY_OF_TOKEN, readText } from "./lib08.mjs";

export function requiredKeys(flag) {
  const block = readText(path.join(GATE_DIR, "wp-008-block.md"));
  const m = /\(§8\.1-§8\.3:([^)]*)\)/.exec(block);
  if (!m) throw new Error("wp-008-block.md: the (§8.1-§8.3: ...) command list is missing");
  const tokens = [...m[1].matchAll(/`([^`]+)`/g)].map((x) => x[1]).filter((t) => t !== "f");
  const plan = readText(path.join(GATE_DIR, "plan03-snapshot.md"));
  // the command each [Unverified-SF] marker tags: a backticked token inside the marker, else the last backticked
  // token before it in the same table cell, else the first one of the row's command cell; prose lines without a
  // token inside the marker tag nothing
  const unverified = [];
  for (const ln of plan.split("\n")) {
    for (const mk of ln.matchAll(/\[Unverified-SF/g)) {
      const end = ln.indexOf("]", mk.index);
      const inside = /`([^`]+)`/.exec(ln.slice(mk.index, end < 0 ? undefined : end));
      let tok = inside ? inside[1] : null;
      if (!tok && ln.startsWith("|")) {
        const cellText = ln.slice(ln.lastIndexOf("|", mk.index) + 1, mk.index);
        const before = [...cellText.matchAll(/`([^`]+)`/g)];
        if (before.length) tok = before[before.length - 1][1];
        else {
          const cmdCell = ln.split("|")[2] || "";
          const first = /`([^`]+)`/.exec(cmdCell);
          tok = first ? first[1] : null;
        }
      }
      if (tok) unverified.push(tok.split(/\s+/)[0].replace(/^<ref>\./, ""));
    }
  }
  if (unverified.length < 5) flag("E_SNAPSHOT", `only ${unverified.length} [Unverified-SF] commands found in plan03-snapshot.md`);
  const keys = new Set();
  for (const t of tokens.concat(unverified)) {
    const k = KEY_OF_TOKEN[t];
    if (!k) { flag("E_UNMAPPED", `command ${t} from the snapshots has no cheat-sheet key`); continue; }
    keys.add(k);
  }
  // plan order of the time methods, measured from the plan/03 §8.3 Time row
  const timeLine = plan.split("\n").find((l) => l.startsWith("| Time |")) || "";
  const timeRow = timeLine.slice(Math.max(0, timeLine.indexOf("Methods, tried in this order")));
  const marks = ["(1) `GameHour.SetValue`", "(2) `dbg wait", "(3) `set timescale", "(4) `set GameHour", "`set GameDaysPassed", "(5) a bed sleep", "(6) the wait menu"];
  const pos = marks.map((s) => timeRow.indexOf(s));
  if (pos.some((p) => p < 0) || pos.some((p, i) => i && p <= pos[i - 1])) flag("E_PLAN_ORDER", `the plan/03 §8.3 Time row does not list the methods in the order ${marks.join(", ")}`);
  return [...keys, ...EXTRA_KEYS];
}

// A backticked evidence path tests/gates/WP-008/evidence/<rest> is looked up under the --evidence root (the real
// evidence folder on bor; a fixture folder in the cloud controls).
export function evidenceOk(cell, runs, ev) {
  const refs = [...cell.matchAll(/`([^`]+)`/g)].map((x) => x[1]);
  if (!refs.length) return "no backticked evidence path";
  for (const r of refs) {
    if (r.startsWith("tests/gates/WP-008/evidence/")) {
      if (!existsSync(path.join(ev, r.slice("tests/gates/WP-008/evidence/".length)))) return `${r} does not exist`;
    } else if (r.startsWith("shot:")) {
      const name = r.slice(5);
      const ok = Object.values(runs).some((x) => (x.rec.shots || []).some((s) => s.name === name && /^[0-9a-f]{64}$/.test(s.sha256 || "")));
      if (!ok) return `screenshot ${name} is not recorded with a SHA-256 in any run.json`;
    } else return `${r} is neither a tests/gates/WP-008/evidence/ path nor shot:<name>`;
  }
  return null;
}

