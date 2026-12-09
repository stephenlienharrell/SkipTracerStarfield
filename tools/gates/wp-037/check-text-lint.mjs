// leaf-wp-037.1:G11. text_lint.py --all flags each must-flag fixture by its own rule and by no other rule,
// once per fixture at least, and passes the clean fixtures. banned-word.md is decoded from
// banned-word.rot13.md into a temp folder, so the banned word itself never sits in the repo.
import path from "node:path";
import { existsSync } from "node:fs";
import { py, tool, tmpDir, rmTree, writeText, readText, copyFile, finish, positional, rot13, REPO_ROOT } from "./lib.mjs";

const dir = path.resolve(REPO_ROOT, positional()[0] || "tests/gates/WP-037/fixtures/text-lint");
const spec = JSON.parse(readText(path.join(dir, "expected.json")));
const RULES = ["typos", "banned-word", "title", "d24", "hindsight", "mantis-lore", "cite"];
const failures = [];
const tmp = tmpDir();
try {
  for (const f of [...Object.keys(spec.mustFlag), ...spec.clean]) {
    const src = f === "banned-word.md" ? path.join(dir, "banned-word.rot13.md") : path.join(dir, f);
    if (!existsSync(src)) { failures.push("missing fixture " + f); continue; }
    if (f === "banned-word.md") writeText(path.join(tmp, f), rot13(readText(src)));
    else copyFile(src, path.join(tmp, f));
  }
  const covered = new Set(Object.values(spec.mustFlag));
  for (const r of RULES) if (!covered.has(r)) failures.push("no must-flag fixture for rule " + r);
  for (const [f, rule] of Object.entries(spec.mustFlag)) {
    const r = py([tool("text_lint.py"), "--all", path.join(tmp, f)]);
    const rules = [...r.out.matchAll(/^FLAG (\S+) /gm)].map((m) => m[1]);
    if (r.code !== 1 || !rules.length) failures.push(f + ": not flagged (exit " + r.code + "): " + r.all);
    else if (rules.some((x) => x !== rule)) failures.push(f + ": flagged by other rules than " + rule + ": " + JSON.stringify(rules));
    // and the single rule alone flags it too
    const one = py([tool("text_lint.py"), rule === "banned-word" ? "--banned-word" : "--" + rule, path.join(tmp, f)]);
    if (one.code !== 1) failures.push(f + ": --" + rule + " alone does not flag it: " + one.all);
  }
  for (const f of spec.clean) {
    const r = py([tool("text_lint.py"), "--all", path.join(tmp, f)]);
    if (r.code !== 0 || /^FLAG /m.test(r.out)) failures.push(f + ": clean fixture flagged: " + r.all);
  }
} finally { rmTree(tmp); }
finish(failures, "TEXT LINT RULES OK");
