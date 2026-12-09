// leaf-wp-037.1:G25. tools/pc/requirements.txt pins every package with == (CRLF file, one name==version per
// line), covers every third-party import under tools/pc (found by an AST walk; the standard library and our own
// modules are left out), and the venv the gates run in has exactly the pinned versions installed.
import path from "node:path";
import { py, readText, finish, positional, REPO_ROOT } from "./lib.mjs";

const dir = path.resolve(REPO_ROOT, positional()[0] || "tools/pc");
const IMPORT_TO_DIST = { numpy: "numpy", soundfile: "soundfile", soundcard: "soundcard", mss: "mss", cffi: "cffi", pycparser: "pycparser" };
const failures = [];
const req = path.join(dir, "requirements.txt");
const raw = readText(req);
if (/\n/.test(raw) && (raw.match(/\r\n/g) || []).length !== (raw.match(/\n/g) || []).length) failures.push("requirements.txt is not CRLF throughout");
if (/[^\x00-\x7f]/.test(raw)) failures.push("requirements.txt is not ASCII (pip on Windows reads the ANSI code page)");
const pins = {};
for (const line of raw.split(/\r?\n/)) {
  const s = line.replace(/#.*/, "").trim();
  if (!s) continue;
  const m = s.match(/^([A-Za-z0-9][A-Za-z0-9._-]*)==([0-9][0-9A-Za-z.+!-]*)$/);
  if (!m) failures.push("not pinned with ==: " + s);
  else pins[m[1].toLowerCase()] = m[2];
}
if (!Object.keys(pins).length) failures.push("no pins");

const probe = `
import ast, json, sys
from pathlib import Path
from importlib import metadata
root = Path(sys.argv[1])
local = {p.stem for p in root.rglob("*.py")}
mods = set()
for p in root.rglob("*.py"):
    if "__pycache__" in p.parts:
        continue
    for n in ast.walk(ast.parse(p.read_text(encoding="utf-8-sig"))):
        if isinstance(n, ast.Import):
            mods.update(a.name.split(".")[0] for a in n.names)
        elif isinstance(n, ast.ImportFrom) and n.module and n.level == 0:
            mods.add(n.module.split(".")[0])
third = sorted(m for m in mods if m not in sys.stdlib_module_names and m not in local and m != "__future__")
installed = {}
for d in json.loads(sys.argv[2]):
    try:
        installed[d] = metadata.version(d)
    except metadata.PackageNotFoundError:
        installed[d] = None
print(json.dumps({"third": third, "installed": installed}))
`;
const r = py(["-c", probe, dir, JSON.stringify(Object.keys(pins))]);
if (r.code !== 0) failures.push("import scan failed: " + r.all);
else {
  const { third, installed } = JSON.parse(r.out);
  if (!third.length) failures.push("no third-party import found (the scan is broken)");
  for (const m of third) {
    const dist = IMPORT_TO_DIST[m] || m;
    if (!(dist.toLowerCase() in pins)) failures.push("import " + m + " is not pinned in requirements.txt");
  }
  for (const [d, v] of Object.entries(pins)) if (installed[d] !== v) failures.push(d + ": pinned " + v + ", installed " + installed[d] + " (rebuild the venv from requirements.txt)");
}
finish(failures, "REQUIREMENTS PINNED");
