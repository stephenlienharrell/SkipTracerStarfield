// leaf-prep-b1.1 G12: the draft PC gate check-debug-log.mjs passes a good fixture log and fails a bad one in each mode.
// Every fixture line is rendered from SkTr:Log's own formats (sktr-render.mjs), so the PC gate and the scripts agree.
import path from "node:path";
import { node, tmpDir, rmTree, writeText, logFile, finish, fromRoot, readLines } from "../wp-005/lib.mjs";
import { cells } from "../wp-005/records-lib.mjs";
import { render, uniqueKeys, dumpLines } from "./sktr-render.mjs";

const CHECK = fromRoot("tools", "gates", "wp-006", "check-debug-log.mjs");
let section = "";
const verbs = [];
for (const line of readLines(fromRoot("docs", "parts", "WP-006", "console-cheatsheet.md"))) {
  const h = line.match(/^##\s+(.*)$/);
  if (h) { section = h[1]; continue; }
  const c = cells(line);
  if (section === "Verbs" && c && c.length === 5 && !/^(-+|Verb)$/.test(c[0])) verbs.push(c[0]);
}
const keys = uniqueKeys();
const line = (v) => {
  switch (v) {
    case "mark": return [render("Mark", ["T-01"])];
    case "dump": return dumpLines(1, keys);
    case "audit": return [render("Audit", [0, 0, 0])];
    case "dump-refs": return [render("RefsBegin", []), render("RefsEnd", [0])];
    case "probe": return [render("Probe", ["FF000A3C"])];
    case "say": return [render("DbgResult", ["say", "unknown", "id=Patience_t1"])];
    case "seq": return [render("SeqStep", ["selftest50", 1]), render("SeqEnd", ["selftest50"])];
    case "flag": return [render("DbgResult", ["flag", "ok|space=1", ""])];
    default: return [render("DbgResult", [v, "stub", "owner=SkTr_Director"])];
  }
};
const cmdRun = (n, v) => [render("CmdRun", [n]), ...line(v), render("CmdReady", [])];
const seqLines = (k, failAt = 0) => {
  const out = [];
  for (let i = 1; i <= k; i++) { if (i === failAt) { out.push(render("SeqFail", ["selftest50", i, "not_settled"])); return out; } out.push(render("SeqStep", ["selftest50", i])); }
  return out.concat([render("SeqEnd", ["selftest50"])]);
};
const brokenDump = dumpLines(2, keys); brokenDump.splice(3, 1, render("StateLine", ["brokenkey"]));

const cases = [
  ["verbs", [], verbs.flatMap(line), verbs.filter((v) => v !== "probe").flatMap(line)],
  ["refused", [], verbs.map((v) => render("DbgRefused", [v])), [...verbs.map((v) => render("DbgRefused", [v])), render("DbgRefused", ["band"]), render("StateBegin", [9])]],
  ["mark", ["--id", "E1-W06"], [render("Mark", ["E1-W06"])], [render("Mark", ["E1-W06-extra"])]],
  ["dump", [], [...dumpLines(1, keys), ...dumpLines(2, keys, { game_days: "12.5" })], [...dumpLines(1, keys), ...brokenDump]],
  ["cmd", ["--stage", "50"], [...cmdRun(50, "band"), ...cmdRun(50, "band")], cmdRun(50, "band")],
  ["seq", ["--name", "selftest50", "--steps", "50"], seqLines(50), seqLines(50, 17)],
  ["audit-control", [], [render("Audit", [0, 0, 0]), render("DbgResult", ["audit-control", "ok", "placed=1"]), render("Audit", [1, 0, 0])],
    [render("Audit", [0, 0, 0]), render("DbgResult", ["audit-control", "ok", "placed=1"]), render("Audit", [0, 0, 0])]],
];
const failures = [];
const tmp = tmpDir();
try {
  for (const [mode, opts, good, bad] of cases) {
    for (const [kind, lines, want] of [["good", good, true], ["bad", bad, false]]) {
      const f = path.join(tmp, `${mode}-${kind}.log`);
      writeText(f, logFile(lines));
      const r = node([CHECK, mode, ...opts, f]);
      const passed = r.code === 0 && r.out.includes("DEBUG LOG OK " + mode);
      console.log(`${mode} ${kind}: ${passed ? "pass" : "fail"} (want ${want ? "pass" : "fail"})`);
      if (passed !== want) failures.push(`${mode} ${kind} should ${want ? "pass" : "fail"}: ${r.all.trim()}`);
    }
  }
} finally { rmTree(tmp); }
finish(failures, "DEBUG LOG CHECK PROVEN");
