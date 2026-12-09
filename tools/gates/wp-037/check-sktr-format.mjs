// leaf-wp-037.1:G4. sktr_log.py reads the SKTR| lines exactly as plan/03 §8.1 writes them: SKTR|MARK|<ID>,
// SKTR|STATE|BEGIN|id=n, key=value lines (a value may hold = and |; a key may repeat; the prefix is matched
// without case), SKTR|STATE|END|id=n|lines=k; it refuses a dump whose END count differs or that has no END.
import path from "node:path";
import { py, tool, tmpDir, rmTree, writeText, readText, finish, positional, REPO_ROOT } from "./lib.mjs";

const dir = path.resolve(REPO_ROOT, positional()[0] || "tests/gates/WP-037/fixtures/sktr-format");
const LOG = tool("sktr_log.py");
const failures = [];
const expect = (c, m) => { if (!c) failures.push(m); };
const spec = path.join(dir, "spec.log"), bad = path.join(dir, "bad-count.log");

let r = py([LOG, "state", "--log", spec]);
expect(r.code === 0 && /STATE id=7 lines=9 complete/.test(r.out), "spec dump must read complete with 9 lines: " + r.all);
for (const want of ["ledger_uc=14999", "director=phase=quiet|timer=3.5", "debug_mode=1", "game_days=12.25", "test_quests_running=0"])
  expect(r.out.split(/\r?\n/).includes(want), "state output lacks the exact line " + want);
expect((r.out.match(/^roster=/gm) || []).length === 2, "the repeated key roster must be kept twice");

// Each SKTR| kind of §8.1, through the tool's own parser.
const probe = `
import json, sys
sys.path.insert(0, sys.argv[1])
import sktr_log
out = [sktr_log.parse_sktr(e.text) for e in sktr_log.read_entries(sktr_log.Path(sys.argv[2]))]
d = sktr_log.extract_dumps(sktr_log.read_entries(sktr_log.Path(sys.argv[2])))[0].as_dict()
print(json.dumps({"parsed": [p for p in out if p], "dict": d}))
`;
r = py(["-c", probe, path.dirname(LOG), spec]);
if (r.code !== 0) failures.push("parser probe failed: " + r.all);
else {
  const { parsed, dict } = JSON.parse(r.out);
  const kinds = parsed.map((p) => p[0]);
  for (const k of ["MARK", "STATE", "AUDIT", "SEQ", "PROBE", "SAY", "HB", "DBG"]) expect(kinds.includes(k), "kind not parsed: " + k);
  expect(JSON.stringify(parsed[0]) === JSON.stringify(["MARK", ["E1-F02"]]), "MARK parse: " + JSON.stringify(parsed[0]));
  expect(JSON.stringify(parsed[1]) === JSON.stringify(["STATE", ["BEGIN", "id=7"]]), "BEGIN parse: " + JSON.stringify(parsed[1]));
  expect(parsed.some((p) => JSON.stringify(p) === JSON.stringify(["STATE", ["END", "id=7", "lines=9"]])), "END parse");
  expect(parsed.some((p) => JSON.stringify(p) === JSON.stringify(["STATE", ["KV", "debug_mode", "1"]])), "lower-case sktr|state| line");
  expect(parsed.some((p) => JSON.stringify(p) === JSON.stringify(["SAY", ["MAR-m2"]])), "SAY parse");
  expect(dict["director"] === "phase=quiet|timer=3.5", "value with = and |: " + dict["director"]);
  expect(dict["roster[1]"] === "03:Active" && dict["roster[2]"] === "07:Parked", "repeated key indexing: " + JSON.stringify(dict));
}

// The mark is found from the SKTR|MARK line itself when no mark file exists.
const tmp = tmpDir();
try {
  writeText(path.join(tmp, "Logs", "Papyrus.0.log"), readText(spec));
  r = py([LOG, "count", "SKTR|", "--from", "E1-F02", "--log-dir", path.join(tmp, "Logs"), "--state-dir", path.join(tmp, "marks")]);
  expect(r.code === 0 && /COUNT 18\b/.test(r.out), "18 SKTR| lines follow SKTR|MARK|E1-F02: " + r.all);
} finally { rmTree(tmp); }

r = py([LOG, "state", "--log", bad]);
expect(r.code === 3 && /STATE none complete/.test(r.out), "bad-count log must give no complete dump: " + r.all);
expect(/INCOMPLETE dump id=8: END says lines=4 but 3 key=value lines were read/.test(r.out), "END count mismatch not reported: " + r.out);
expect(/INCOMPLETE dump id=9: no END line yet/.test(r.out), "missing END not reported: " + r.out);
finish(failures, "SKTR FORMAT OK");
