// WP-015: shared helpers of the leaf-wp-015.x checkers (paths, the harness log parser, small number helpers).
// The harness (tests/gates/WP-015/bor/proto/SkTr_Proto015_Harness.psc) prints one fact per line:
//   SKTR|H015|<topic>|k=v k=v ...          facts (bools are the words yes/no; the game prints Papyrus floats as
//                                          "12.000000" and Bools as true/false, so every compare ignores case)
//   SKTR|DONE|H015|program=<p> session=<n> next=<save|end>
// A session folder holds the user log SkTr_Harness015.user.log (sktr_game.py copies it there).
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const HERE = path.dirname(fileURLToPath(import.meta.url));
export const REPO = path.resolve(HERE, "..", "..", "..");
export const WP = path.join(REPO, "tests", "gates", "WP-015");
export const EVIDENCE = path.join(WP, "evidence");
export const FIXTURES = path.join(WP, "fixtures");
export const HARNESS = path.join(WP, "bor", "proto", "SkTr_Proto015_Harness.psc");
export const SPEC = path.join(WP, "bor", "proto", "records", "proto015.yaml");
export const PROTO_CONFIG = path.join(WP, "bor", "proto", "records.config.json");
export const PROTO_LOCK = path.join(WP, "bor", "proto", "formids.lock.json");
export const SHIPS_PLAN = path.join(WP, "bor", "ships", "ships.plan.json");
export const USER_LOG = "SkTr_Harness015.user.log";

export const rel = (p) => path.relative(REPO, p).split(path.sep).join("/");
export const readText = (p) => fs.readFileSync(p, "utf8");
export const readJson = (p) => JSON.parse(readText(p));
export const opt = (argv, k, d) => { const i = argv.indexOf(k); return i >= 0 && i + 1 < argv.length ? argv[i + 1] : d; };

// The game logs a string literal in the case it first met anywhere in the Papyrus VM ("ref" printed as "Ref", bor b22,
// WP-016/WP-018), so log tokens are read without regard to case: topics and keys are lower-cased, and so is every word
// value (one with a letter outside a-f); FormIDs and numbers stay as printed.
const word = (v) => (/[g-z_]/i.test(v) ? v.toLowerCase() : v);
export function kv(s) {
  return Object.fromEntries([...s.matchAll(/(\w+)=(\S*)/g)].map((m) => [m[1].toLowerCase(), word(m[2])]));
}

/** One log text -> { lines: [{topic, f}], done: [{...}], start: n }. */
export function parseLog(text) {
  const out = { lines: [], done: [], start: 0 };
  for (const raw of text.split(/\r?\n/)) {
    const d = /SKTR\|DONE\|H015\|(.*)$/i.exec(raw);
    if (d) { out.done.push(kv(d[1])); continue; }
    const m = /SKTR\|H015\|(\w+)[| ](.*)$/i.exec(raw);
    if (!m) continue;
    const topic = m[1].toLowerCase();
    if (topic === "start") out.start++;
    out.lines.push({ topic, f: kv(m[2]), text: m[2].toLowerCase() });
  }
  return out;
}

/** Session folders under a program folder, in session order (session-1, session-2, ...), each parsed. */
export function readSessions(dir) {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir).filter((n) => /^session-\d+$/.test(n)).sort((a, b) => Number(a.slice(8)) - Number(b.slice(8)))
    .map((n) => {
      const p = path.join(dir, n, USER_LOG);
      return { name: n, path: p, log: fs.existsSync(p) ? parseLog(readText(p)) : null };
    });
}

export const is = (v, w) => typeof v === "string" && v.toLowerCase() === w.toLowerCase();
export const yes = (v) => is(v, "yes") || is(v, "true");
export const num = (v) => (v === undefined || v === "" ? NaN : Number(v));
export const hexOk = (v) => typeof v === "string" && /^[0-9A-Fa-f]{1,8}$/.test(v);

export function sha256(p) {
  return import("node:crypto").then((c) => c.createHash("sha256").update(fs.readFileSync(p)).digest("hex"));
}

export function finish(fails, okLine, argv = []) {
  if (argv.includes("--must-flag")) {
    if (!fails.length) { console.error("FAIL control: nothing flagged"); process.exit(1); }
    for (const f of fails) console.log("FLAGGED " + f);
    console.log(okLine.replace(/ OK\b.*$/, "") + " CONTROL FLAGGED findings=" + fails.length);
    process.exit(0);
  }
  if (fails.length) { for (const f of fails) console.error("FAIL " + f); process.exit(1); }
  console.log(okLine);
}
