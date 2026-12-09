// Collector (run on bor by the PC session; read-only): writes a listing in the "sktr-listing v1" format the
// WP-002 gate scripts read (tests/gates/WP-002/EVIDENCE-SPEC.md, "Listings").
//   node tools/gates/wp-002/list-tree.mjs --root <dir> --out <file> [--hash] [--max-depth N] [--full <rel>]... [--csv]
// --max-depth N   descend at most N levels below the root (default: unlimited); 1 = the root's own entries.
// --full <rel>    a subfolder (relative to the root) listed completely whatever --max-depth says; repeatable.
// --hash          SHA-256 of every file listed (streamed; a file that cannot be read gets "ERR:<code>").
// --csv           write "path,size,sha256" CSV instead (used for owned-creations-hashes.csv; implies --hash).
// Never follows symlinks or junctions. Paths are written with backslashes, relative to the root.
// Writes UTF-8 without BOM and LF line ends, and never writes anywhere but --out (which it leaves out of the listing).
import { closeSync, lstatSync, mkdirSync, openSync, readSync, readdirSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import path from "node:path";

const argv = process.argv.slice(2);
const opt = { full: [], hash: false, csv: false, maxDepth: Infinity };
for (let i = 0; i < argv.length; i++) {
  const a = argv[i];
  if (a === "--root") opt.root = argv[++i];
  else if (a === "--out") opt.out = argv[++i];
  else if (a === "--hash") opt.hash = true;
  else if (a === "--csv") { opt.csv = true; opt.hash = true; }
  else if (a === "--max-depth") opt.maxDepth = Number(argv[++i]);
  else if (a === "--full") opt.full.push(argv[++i]);
  else { console.error(`unknown option ${a}`); process.exit(2); }
}
if (!opt.root || !opt.out || !(opt.maxDepth >= 1)) {
  console.error("usage: list-tree.mjs --root <dir> --out <file> [--hash] [--max-depth N] [--full <rel>]... [--csv]");
  process.exit(2);
}
const root = path.resolve(opt.root);
const out = path.resolve(opt.out);
if (out === root) {
  console.error("--out cannot be the root itself");
  process.exit(2);
}
// The output may sit inside the root (dev-listing.txt lives in E:\SkipTracerDev\evidence\WP-002\); it is skipped.
const outKey = process.platform === "win32" ? out.toLowerCase() : out;
const fullKeys = opt.full.map((f) => f.replace(/[\\/]+/g, "\\").replace(/\\$/, "").toLowerCase());

function sha(file) {
  const h = createHash("sha256");
  let fd;
  try {
    fd = openSync(file, "r");
    const buf = Buffer.alloc(1 << 20);
    let n;
    while ((n = readSync(fd, buf, 0, buf.length, null)) > 0) h.update(buf.subarray(0, n));
    return h.digest("hex");
  } catch (e) {
    return "ERR:" + (e.code || "READ");
  } finally {
    if (fd !== undefined) closeSync(fd);
  }
}

const rows = [];
function walk(abs, rel, depth, full) {
  let ents;
  try {
    ents = readdirSync(abs, { withFileTypes: true });
  } catch (e) {
    rows.push(["D", rel || ".", "-", "-", "ERR:" + (e.code || "READ")]);
    return;
  }
  ents.sort((a, b) => (a.name.toLowerCase() < b.name.toLowerCase() ? -1 : a.name.toLowerCase() > b.name.toLowerCase() ? 1 : 0));
  for (const d of ents) {
    const r = rel ? rel + "\\" + d.name : d.name;
    const p = path.join(abs, d.name);
    if ((process.platform === "win32" ? p.toLowerCase() : p) === outKey) continue;
    let st;
    try { st = lstatSync(p); } catch (e) { rows.push(["F", r, "-", "-", "ERR:" + (e.code || "STAT")]); continue; }
    const mtime = st.mtime.toISOString();
    if (st.isSymbolicLink()) { rows.push(["F", r, String(st.size), mtime, "LINK"]); continue; }
    if (st.isDirectory()) {
      rows.push(["D", r, "-", mtime, "-"]);
      const isFull = full || fullKeys.includes(r.toLowerCase());
      if (isFull || depth + 1 < opt.maxDepth || fullKeys.some((k) => k.startsWith(r.toLowerCase() + "\\"))) walk(p, r, depth + 1, isFull);
    } else if (st.isFile()) {
      rows.push(["F", r, String(st.size), mtime, opt.hash ? sha(p) : "-"]);
    }
  }
}
walk(root, "", 0, false);

let text;
if (opt.csv) {
  const q = (s) => (/[",]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s);
  text = `# recorded_utc: ${new Date().toISOString()}\n# root: ${root}\npath,size,sha256\n` + rows.filter((r) => r[0] === "F").map((r) => [q(r[1]), r[2], r[4]].join(",")).join("\n") + "\n";
} else {
  const head = [
    "# format: sktr-listing v1",
    `# root: ${root}`,
    `# recorded_utc: ${new Date().toISOString()}`,
    `# hashes: ${opt.hash ? "yes" : "no"}`,
    `# max_depth: ${opt.maxDepth === Infinity ? "all" : opt.maxDepth}`,
    `# full: ${opt.full.join(";") || "-"}`,
    `# host: ${process.platform}`,
  ];
  text = head.join("\n") + "\n" + rows.map((r) => r.join("\t")).join("\n") + "\n";
}
mkdirSync(path.dirname(out), { recursive: true });
writeFileSync(out, text, "utf8");
console.log(`LISTED ${rows.length} entries`);
