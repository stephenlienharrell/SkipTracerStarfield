// leaf-wp-006.1 (from leaf-prep-b1.1 G6): every SKTR| format SkTr:Log writes, rendered with sample values into a fixture Papyrus log, is read
// by tools/pc/sktr_log.py as intended. G7 (--malformed-control): one malformed SKTR|STATE line (a key=value entry
// without "=") makes sktr_log.py refuse the dump (state and diff-state exit 3), as WP-006's dump clause wants.
//
// Checks (G6): every SKTR writer in Log.psc has a sample here (a new format cannot skip this gate); each rendered line
// whose kind plan/03 §8.1 (or F-02 / dialogue-records §6) gives a template matches that template exactly (SKTR|DBG|refused
// may carry |verb=<verb> after it); parse_sktr returns the line's kind and fields; the mark is found from the
// SKTR|MARK line; two dumps built from the drafts' own keys read complete and diff-state reports exactly one change;
// hb reads late_ms.
import path from "node:path";
import { py, SKTR_LOG, tmpDir, rmTree, writeText, logFile, finish, flag } from "../wp-005/lib.mjs";
import { sktrWriters, render, uniqueKeys, dumpLines, templates } from "./sktr-render.mjs";

const failures = [];
const expect = (c, m) => { if (!c) failures.push(m); };
const keys = uniqueKeys();
const changedKey = keys.find((k) => k.key === "game_days") || keys[0];

// One sample call per SKTR writer: [function, args, branch]
const SAMPLES = [
  ["Mark", ["E1-F02"]],
  ["Audit", [1, 0, 0]],
  ["SeqStep", ["selftest50", 1]],
  ["SeqStep", ["selftest50", 2]],
  ["SeqEnd", ["selftest50"]],
  ["SeqFail", ["selftest50", 3, "not_settled"]],
  ["Say", ["Patience_t1"]],
  ["Scene", ["SkTr_SCN_AgentNo1_Cache", "begin"]],
  ["Probe", ["FF000A3C"]],
  ["Heartbeat", [37]],
  ["DbgRefused", ["band"]],
  ["DbgResult", ["probe", "ok", ""], 0],
  ["DbgResult", ["band", "stub", "owner=SkTr_Ledger"], 1],
  ["CmdReady", []],
  ["CmdRun", [50]],
  ["RefsBegin", []],
  ["RefsLine", ["SkTr_Roster", "FF000A3C"]],
  ["RefsEnd", [1]],
  ["NoDebugQuest", ["dump"]],
  ["TermItem", [13]],
  ["TermLater", [20]],
  ["TimePassed", [2, 3.5, 3.583333]],
];
const DUMP_WRITERS = ["StateBegin", "StateLine", "StateEnd"];

const writers = sktrWriters();
for (const name of Object.keys(writers))
  expect(DUMP_WRITERS.includes(name) || SAMPLES.some((s) => s[0] === name), `SkTr:Log writer ${name} has no sample in this gate`);

const malformed = flag("--malformed-control");
const dump1 = dumpLines(1, keys);
const dump2 = dumpLines(2, keys, { [changedKey.key]: changedKey.sample + "1" });
if (malformed) dump2.splice(2, 1, render("StateLine", ["brokenkey"]));
const singles = SAMPLES.map(([n, a, b]) => ({ name: n, text: render(n, a, b === undefined ? null : b) }));
const lines = [singles[0].text, "[Core] init SkTr_Core", ...dump1, ...dump2, ...singles.slice(1).map((s) => s.text)];

const tmp = tmpDir();
try {
  const logDir = path.join(tmp, "Logs");
  const log = path.join(logDir, "Papyrus.0.log");
  writeText(log, logFile(lines));

  if (malformed) {
    let r = py([SKTR_LOG, "state", "--log", log, "--id", "2"]);
    const stateRefused = r.code === 3 && /INCOMPLETE dump id=2/.test(r.out);
    r = py([SKTR_LOG, "diff-state", "--log", log]);
    const diffRefused = r.code === 3 && /INCOMPLETE dump id=2/.test(r.out);
    console.log(`state refused=${stateRefused} diff-state refused=${diffRefused}`);
    finish(stateRefused && diffRefused ? [] : ["malformed SKTR|STATE line not refused: " + r.all], "MALFORMED STATE FLAGGED");
  } else {
    // templates
    const tpl = templates().filter((t) => t.template !== "SKTR|STATE");
    for (const s of [...singles, { name: "dump", text: dump1[0] }, { name: "dump", text: dump1[1] }, { name: "dump", text: dump1[dump1.length - 1] }]) {
      const kind = s.text.split("|")[1];
      const own = tpl.filter((t) => t.kind === kind);
      if (!own.length) { console.log(`no plan template for ${kind}: ${s.text} (format defined by SkTr:Log)`); continue; }
      const ok = own.some((t) => t.regex.test(s.text)) || (kind === "DBG" && /^SKTR\|DBG\|refused\|/.test(s.text) && own.some((t) => t.prefix.test(s.text)));
      if (kind === "DBG" && !/refused/.test(s.text)) { console.log(`no plan template for DBG results: ${s.text} (format defined by SkTr:Log)`); continue; }
      if (kind === "SEQ" && /\|FAIL\|/.test(s.text)) { console.log(`no plan template for SEQ failures: ${s.text} (format defined by SkTr:Log)`); continue; }
      if (kind === "CMD" && !/ready/.test(s.text)) { console.log(`no plan template for CMD run: ${s.text} (format defined by SkTr:Log)`); continue; }
      expect(ok, `${s.text} does not match the plan template(s) ${own.map((t) => t.template).join(" / ")}`);
    }
    // parse_sktr on every line
    const probe = `
import json, sys
sys.path.insert(0, sys.argv[1])
import sktr_log
print(json.dumps([sktr_log.parse_sktr(e.text) for e in sktr_log.read_entries(sktr_log.Path(sys.argv[2]))]))
`;
    let r = py(["-c", probe, path.dirname(SKTR_LOG), log]);
    if (r.code !== 0) failures.push("parse_sktr probe failed: " + r.all);
    else {
      const parsed = JSON.parse(r.out).slice(1); // first entry is the "log opened" line
      lines.forEach((text, i) => {
        const p = parsed[i];
        if (!text.startsWith("SKTR|")) { expect(p === null, `non-SKTR line parsed as SKTR: ${text}`); return; }
        const segs = text.split("|");
        expect(p && p[0] === segs[1], `kind of ${text} read as ${JSON.stringify(p)}`);
        if (segs[1] === "STATE" && !/^(BEGIN|END)$/.test(segs[2])) {
          const [k, ...v] = text.slice("SKTR|STATE|".length).split("=");
          expect(p[1][0] === "KV" && p[1][1] === k && p[1][2] === v.join("="), `STATE line ${text} read as ${JSON.stringify(p)}`);
        } else if (segs[1] !== "STATE") {
          expect(JSON.stringify(p[1]) === JSON.stringify(segs.slice(2)), `fields of ${text} read as ${JSON.stringify(p[1])}`);
        }
      });
    }
    // dumps
    r = py([SKTR_LOG, "state", "--log", log]);
    expect(r.code === 0 && new RegExp(`STATE id=2 lines=${keys.length} complete`).test(r.out), `state must read dump 2 complete with ${keys.length} lines: ${r.all}`);
    r = py([SKTR_LOG, "diff-state", "--log", log]);
    expect(r.code === 0 && /DIFF a=1 b=2 changed=1 added=0 removed=0/.test(r.out), "diff-state of two dumps must exit 0 with one change: " + r.all);
    expect(r.out.includes(`~ ${changedKey.key}:`), "diff-state does not name the changed key " + changedKey.key);
    // mark from the SKTR|MARK line (no mark file)
    const sktrAfterMark = lines.slice(1).filter((t) => /^SKTR\|/i.test(t)).length;
    r = py([SKTR_LOG, "count", "SKTR|", "--from", "E1-F02", "--log-dir", logDir, "--state-dir", path.join(tmp, "marks")]);
    expect(r.code === 0 && new RegExp(`COUNT ${sktrAfterMark}\\b`).test(r.out), `count from the SKTR|MARK|E1-F02 line must see ${sktrAfterMark} SKTR lines: ${r.all}`);
    // heartbeat
    r = py([SKTR_LOG, "hb", "--log", log]);
    expect(r.code === 0 && /HB n=1 median=37 /.test(r.out), "hb must read late_ms=37: " + r.all);
    console.log(`writers=${Object.keys(writers).length} rendered=${lines.length} dump keys=${keys.length}`);
    finish(failures, "SKTR FORMATS MATCH PARSER");
  }
} finally { rmTree(tmp); }
