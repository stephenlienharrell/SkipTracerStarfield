// leaf-wp-006.1 (from leaf-prep-b1.1 G12): the PC gate check-debug-log.mjs passes a good fixture log and fails a bad one in
// each mode. Every fixture line is rendered from SkTr:Log's own formats (sktr-render.mjs), so the PC gate and the scripts
// agree. Each good log is also checked in the retail form "[hh:mm:ss] text" (WP-005 evidence) with the variable part of
// its lines (verb, mark ID, sequence name) upper-cased, since Papyrus may hand back a string it has seen before in another
// case (WP-005 evidence: Mode "FIRST" logged as "First"); it must still pass.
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
    case "wait": return [render("TimePassed", [2, 3.5, 3.5833])];
    default: return [render("DbgResult", [v, "stub", "owner=SkTr_Director"])];
  }
};
const cmdRun = (n, v) => [render("CmdRun", [n]), ...line(v), render("CmdReady", [])];
const seqLines = (k, failAt = 0) => {
  const out = [];
  for (let i = 1; i <= k; i++) { if (i === failAt) { out.push(render("SeqFail", ["selftest50", i, "not_settled"])); return out; } out.push(render("SeqStep", ["selftest50", i])); }
  return out.concat([render("SeqEnd", ["selftest50"])]);
};
const filler = (k) => Array.from({ length: k }, (_, i) => `[Core] other line ${i + 1}`);
const brokenDump = dumpLines(2, keys); brokenDump.splice(3, 1, render("StateLine", ["brokenkey"]));

const cases = [
  ["verbs", [], verbs.flatMap(line), verbs.filter((v) => v !== "probe").flatMap(line)],
  ["refused", [], verbs.map((v) => render("DbgRefused", [v])), [...verbs.map((v) => render("DbgRefused", [v])), render("DbgRefused", ["band"]), render("StateBegin", [9])]],
  ["mark", ["--id", "E1-W06"], [render("Mark", ["E1-W06"])], [render("Mark", ["E1-W06-extra"])]],
  ["dump", [], [...dumpLines(1, keys), ...dumpLines(2, keys, { game_days: "12.5" })], [...dumpLines(1, keys), ...brokenDump]],
  ["cmd", ["--stage", "50"], [...cmdRun(50, "band"), ...cmdRun(50, "band")], cmdRun(50, "band")],
  // WP-006 b11 shape: a ready at quest start before the first run, both audits and readies after the second run
  ["cmd", ["--stage", "20", "--within", "5"], [...cmdRun(20, "audit"), ...cmdRun(20, "audit")],
    [render("CmdReady", []), render("CmdRun", [20]), render("CmdRun", [20]), render("Mark", ["WP006-CON"]), ...line("audit"), render("CmdReady", []), ...line("audit"), render("CmdReady", [])]],
  // in order, but the first ready comes 10 s after its run line (40 other lines in between, four per second)
  ["cmd", ["--stage", "20", "--within", "5"], [...cmdRun(20, "audit"), ...filler(40), ...cmdRun(20, "audit")],
    [render("CmdRun", [20]), ...filler(40), ...line("audit"), render("CmdReady", []), ...cmdRun(20, "audit")]],
  ["seq", ["--name", "selftest50", "--steps", "50"], seqLines(50), seqLines(50, 17)],
  ["term", ["--items", "1,13,23"], [render("TermItem", [1]), ...line("dump"), render("TermItem", [13]), render("DbgResult", ["force", "stub", "owner=SkTr_Director"]), render("TermItem", [23]), render("TermLater", [23]), render("DbgResult", ["audit-control", "ok", "placed=1"])],
    [render("TermItem", [1]), ...line("dump"), render("TermItem", [13]), render("TermItem", [23]), render("DbgResult", ["audit-control", "ok", "placed=1"]), render("DbgResult", ["force", "stub", "owner=SkTr_Director"])]],
  // later code 4 (probe): its later line comes at once, the verb line after the terminal closes (after later items)
  ["term", ["--items", "1,4,13"], [render("TermItem", [1]), ...line("dump"), render("TermItem", [4]), render("TermLater", [4]), render("TermItem", [13]), render("DbgResult", ["force", "stub", "owner=SkTr_Director"]), ...line("probe")],
    [render("TermItem", [1]), ...line("dump"), render("TermItem", [4]), render("TermItem", [13]), render("DbgResult", ["force", "stub", "owner=SkTr_Director"]), ...line("probe")]],
  // a code that is not a later code must not be queued
  ["term", ["--items", "1,13"], [render("TermItem", [1]), ...line("dump"), render("TermItem", [13]), render("DbgResult", ["force", "stub", "owner=SkTr_Director"])],
    [render("TermItem", [1]), ...line("dump"), render("TermItem", [13]), render("TermLater", [13]), render("DbgResult", ["force", "stub", "owner=SkTr_Director"])]],
  ["refs", [], [render("RefsBegin", []), render("RefsLine", ["SkTr_Roster", "FF000A3C"]), render("RefsEnd", [1])],
    [render("RefsBegin", []), render("RefsLine", ["SkTr_Roster", "FF000A3C"]), render("RefsEnd", [2])]],
  ["say", ["--id", "Patience_t1"], [render("Say", ["Patience_t1"])], [render("DbgResult", ["say", "unknown", "id=Patience_t1"])]],
  ["wait", ["--hours", "2"], [render("TimePassed", [2, 3.5, 3.5834])], [render("TimePassed", [2, 3.5, 3.5])]],
  ["audit-control", [], [render("Audit", [0, 0, 0]), render("DbgResult", ["audit-control", "ok", "placed=1"]), render("Audit", [1, 0, 0])],
    [render("Audit", [0, 0, 0]), render("DbgResult", ["audit-control", "ok", "placed=1"]), render("Audit", [0, 0, 0])]],
];
const failures = [];
const tmp = tmpDir();
let n = 0;
try {
  for (const [mode, opts, good, bad] of cases) {
    for (const [kind, lines, want] of [["good", good, true], ["bad", bad, false]]) {
      n += 1;
      const f = path.join(tmp, `${mode}-${n}-${kind}.log`);
      writeText(f, logFile(lines));
      const r = node([CHECK, mode, ...opts, f]);
      const passed = r.code === 0 && r.out.includes("DEBUG LOG OK " + mode);
      console.log(`${mode} ${kind}: ${passed ? "pass" : "fail"} (want ${want ? "pass" : "fail"})`);
      if (passed !== want) failures.push(`${mode} ${kind} should ${want ? "pass" : "fail"}: ${r.all.trim()}`);
      if (want) {
        const g = path.join(tmp, `${mode}-retail.log`);
        const fold = (t) => t.replace(/(verb=)(.+)$/, (m, a, b) => a + b.toUpperCase()).replace(/^(SKTR\|MARK\|)(.+)$/, (m, a, b) => a + b.toUpperCase())
          .replace(/^(SKTR\|SEQ\|)([^|]+)/, (m, a, b) => a + b.toUpperCase()).replace(/^(SKTR\|DBG\|)([^|]+)/, (m, a, b) => a + (b === "refused" ? b : b.toUpperCase()));
        writeText(g, ["[16:36:51] Papyrus log opened (PC-64)", ...lines.map((t) => "[16:37:29] " + fold(t))].join("\r\n") + "\r\n");
        const rr = node([CHECK, mode, ...opts, g]);
        const ok = rr.code === 0 && rr.out.includes("DEBUG LOG OK " + mode);
        console.log(`${mode} retail+case: ${ok ? "pass" : "fail"} (want pass)`);
        if (!ok) failures.push(`${mode} retail-form upper-case log should pass: ${rr.all.trim()}`);
      }
    }
  }
} finally { rmTree(tmp); }
finish(failures, "DEBUG LOG CHECK PROVEN");
