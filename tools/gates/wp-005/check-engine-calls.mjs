// leaf-prep-b1.1 G9 / G9n: every engine call the drafts make is cited in docs/parts/WP-005/engine-calls.md.
// Offline (G9): collect every "name(" call in scripts/Source/SkTr (comments and strings stripped); drop our own functions
// (any Function/Event a draft defines) and language words; each remaining name must have a table row, and each call's
// argument count must lie in the row's Min..Max. Events the drafts handle (OnQuestInit, OnTimer, Actor.OnPlayerLoadGame)
// and the guard statements must have rows too. Rows nobody uses are reported (a stale table fails).
// Network (G9n, --network, cloud only): each row's declaration line is fetched from the mirror at the pinned commit
// (raw.githubusercontent.com through curl, which honours the proxy) and must appear in the cited file at the cited line
// (whitespace-normalised).
import { spawnSync } from "node:child_process";
import { walk, isPsc, readText, papyrusLines, blocks, callArgs, splitTop, fromRoot, finish, flag, SRC_SKTR, rel } from "./lib.mjs";
import { cells } from "./records-lib.mjs";

const DOC = fromRoot("docs", "parts", "WP-005", "engine-calls.md");
const doc = readText(DOC);
const commit = (doc.match(/commit `([0-9a-f]{40})`/) || [])[1];
const rows = {};
for (const line of doc.split(/\r?\n/)) {
  const c = cells(line);
  if (!c || c.length !== 7 || /^Call$/.test(c[0]) || /^-+$/.test(c[0])) continue;
  rows[c[0]] = { file: c[1], line: Number(c[2]), decl: c[3].replace(/^`|`$/g, ""), min: Number(c[4]), max: Number(c[5]) };
}
const problems = [];

if (flag("--network")) {
  if (!commit) { console.error("FAIL: no pinned commit in engine-calls.md"); process.exit(1); }
  const cache = {};
  const norm = (s) => s.replace(/\s+/g, " ").trim().toLowerCase();
  for (const [name, r] of Object.entries(rows)) {
    if (!cache[r.file]) {
      const url = `https://raw.githubusercontent.com/rux616/modding-sf1-scripts-vanilla/${commit}/Scripts/Source/${r.file}`;
      let res = null;
      for (let attempt = 0; attempt < 4; attempt++) {
        res = spawnSync("curl", ["-fsSL", "--max-time", "60", url], { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
        if (res.status === 0) break;
      }
      if (!res || res.status !== 0) { problems.push(`cannot fetch ${url}: ${res && res.stderr}`); cache[r.file] = []; continue; }
      cache[r.file] = res.stdout.split(/\r?\n/);
    }
    const got = cache[r.file][r.line - 1];
    if (got === undefined || norm(got) !== norm(r.decl)) problems.push(`${name}: ${r.file}:${r.line} reads "${(got || "").trim()}", not the cited declaration`);
  }
  console.log(`rows=${Object.keys(rows).length} files=${Object.keys(cache).length} commit=${commit}`);
  finish(problems, "ENGINE SIGNATURES MATCH MIRROR");
} else {
  const files = walk(SRC_SKTR, isPsc);
  const ours = new Set();
  for (const f of files) for (const b of blocks(readText(f))) ours.add(b.name.toLowerCase().replace(/^.*\./, ""));
  const used = new Set();
  for (const f of files) {
    const text = readText(f);
    for (const b of blocks(text)) if (b.kind === "event") {
      const ev = b.name.includes(".") ? b.name.split(".")[1] : b.name;
      used.add(ev);
      if (!rows[ev]) problems.push(`${rel(f)}:${b.start} handles event ${b.name}, which has no row`);
    }
    for (const l of papyrusLines(text)) {
      const t = l.masked.trim();
      for (const g of ["TryLockGuard", "LockGuard", "Guard"]) if (new RegExp("^" + g + "\\b").test(t)) { used.add(g); if (!rows[g]) problems.push(`${rel(f)}:${l.n} uses ${g} with no row`); break; }
      if (/^(?:[A-Za-z0-9_:\[\]]+\s+)?(Function|Event)\b/i.test(t)) continue;
      // masked: string literals emptied, so words inside a log text are never taken for calls
      for (const m of l.masked.matchAll(/(?:([A-Za-z0-9_:\]\)]+)\s*\.\s*)?([A-Za-z_][A-Za-z0-9_]*)\s*\(/g)) {
        const name = m[2];
        if (/^(If|ElseIf|While|Return|new|as|Not)$/i.test(name)) continue;
        if (ours.has(name.toLowerCase())) continue;
        const { args } = callArgs(l.masked, m.index + m[0].length - 1);
        const n = args.trim() ? splitTop(args, ",").length : 0;
        used.add(name);
        const r = rows[name];
        if (!r) { problems.push(`${rel(f)}:${l.n} calls ${name}, which has no row in engine-calls.md`); continue; }
        if (n < r.min || n > r.max) problems.push(`${rel(f)}:${l.n} calls ${name} with ${n} arguments; the declaration takes ${r.min}..${r.max}`);
      }
    }
  }
  const support = new Set(["Actor.OnHomeShipSet", "XMarker"]);
  for (const name of Object.keys(rows)) if (!used.has(name) && !support.has(name)) problems.push(`row ${name} is not used by any draft (stale table)`);
  console.log(`engine names used=${used.size} rows=${Object.keys(rows).length}`);
  finish(problems, "ENGINE CALLS CITED");
}
