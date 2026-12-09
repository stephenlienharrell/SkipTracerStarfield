// leaf-wp-037.1:G23. summary reads its bad-pattern list from tools/pc/sktr_log_badpatterns.txt; the list holds
// the five plan/03 §4.1 classes; each class is flagged by its own fixture (and by no other class); each fixture
// is marked SYNTHETIC with the note that leaf-wp-037.2 replaces it with bor captures.
import path from "node:path";
import { existsSync } from "node:fs";
import { py, tool, tmpDir, rmTree, writeText, readText, readLines, finish, positional, REPO_ROOT, PC } from "./lib.mjs";

const dir = path.resolve(REPO_ROOT, positional()[0] || "tests/gates/WP-037/fixtures/badpatterns");
const LOG = tool("sktr_log.py");
const LIST = path.join(PC, "sktr_log_badpatterns.txt");
const CLASSES = ["cannot-bind", "script-missing", "missing-property", "none-object", "stack-dump"];
const failures = [];
const expect = (c, m) => { if (!c) failures.push(m); };

const src = readText(LOG);
expect(/DEFAULT_PATTERNS\s*=\s*Path\(__file__\)\.resolve\(\)\.parent\s*\/\s*"sktr_log_badpatterns\.txt"/.test(src),
  "sktr_log.py's default pattern list must be tools/pc/sktr_log_badpatterns.txt");
const listed = readLines(LIST).map((l) => l.trim()).filter((l) => l && !l.startsWith("#")).map((l) => l.split("|")[0]);
for (const c of CLASSES) expect(listed.includes(c), "class missing from the pattern list: " + c);
expect(/SYNTHETIC/.test(readText(LIST)) && /leaf-wp-037\.2/.test(readText(LIST)), "the pattern list must say its fixtures are synthetic until leaf-wp-037.2");
const readme = path.join(dir, "README.md");
expect(existsSync(readme) && /SYNTHETIC/.test(readText(readme)) && /leaf-wp-037\.2 replaces/.test(readText(readme)), "README must mark the fixtures synthetic");

for (const c of CLASSES) {
  const f = path.join(dir, c + ".log");
  if (!existsSync(f)) { failures.push("no fixture " + c + ".log"); continue; }
  const first = readLines(f)[0];
  expect(/SYNTHETIC/.test(first) && /leaf-wp-037\.2 replaces it with lines captured on bor/.test(first), c + ".log first line must mark it synthetic");
  const r = py([LOG, "summary", "--log", f, "--no-baseline"]);
  const hits = (r.out.match(/^HIT (\S+)/gm) || []).map((h) => h.slice(4));
  expect(r.code === 1 && hits.length === 1 && hits[0] === c, c + ".log must give exactly one HIT " + c + ", got " + JSON.stringify(hits) + ": " + r.all);
}

// The list is really read: without the none-object class that fixture falls to other-error.
const tmp = tmpDir();
try {
  const alt = path.join(tmp, "patterns.txt");
  writeText(alt, readLines(LIST).filter((l) => !l.startsWith("none-object|")).join("\r\n"));
  const r = py([LOG, "summary", "--log", path.join(dir, "none-object.log"), "--no-baseline", "--patterns", alt]);
  expect(/^HIT other-error /m.test(r.out) && !/^HIT none-object/m.test(r.out), "summary must classify by the list it reads: " + r.all);
} finally { rmTree(tmp); }
finish(failures, "BAD PATTERNS OK");
