// WP-008 cloud gate: the per-case bat files try every console command the acceptance lists.
//   node tools/gates/wp-008/check-bats.mjs [--bats DIR] [--must-flag CODE]
// Without --bats it runs `wp008.mjs make-bats` on the fixture lookups into a temporary folder (as bor does with the
// real lookups) and adds the two console-visit bats (c1Bat, c2Bat) with sample values. With --bats DIR it reads
// W08-*.txt and C1.txt / C2.txt from DIR (the controls).
// Checks:
//   E_VERB   every cheat-sheet key that is a console command (requiredKeys from the snapshots, plus the WP-008
//            extras and the console time methods) has at least one bat line that uses it
//   E_CRLF   every bat file is CRLF with no blank line (the game reads a bat line by line)
//   E_PIPE   no line holds "|" (the harness log separator)
//   E_INPUT  c1Bat refuses a bad NPC ref id and an hour out of range, waitBat a bad cell EditorID
// Control: fixtures/bats-missing-prid (E_VERB).
// Prints BATS COVER <n> commands in <m> files
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { FIXTURES, GATE_DIR, c1Bat, c2Bat, repoPath, run, waitBat } from "./lib08.mjs";
import { requiredKeys } from "./sheet08.mjs";

// key -> the bat line that tries it
const VERB = {
  "cgf-vanilla": /^cgf "Debug\.Trace" /,
  "cgf-namespaced": /^cgf "SkTrProto:Echo\.Run" /,
  "cgf-timing": /^cgf "SkTrProto:Echo\.Run" "console-open"$/,
  getglobalvalue: /^getglobalvalue \S+$/,
  "player.additem-f": /^player\.additem f \d+$/,
  "player.modav": /^player\.modav CarryWeight \d+$/,
  "player.setlevel": /^player\.setlevel \d+$/,
  prid: /^prid [0-9a-f]+$/,
  showinventory: /^(player\.)?showinventory$/,
  getfactionrelation: /^(player\.)?getfactionrelation \S+$/,
  save: /^save SkTr_WP008_Scratch$/,
  load: /^load SkTr_WP008_Scratch$/,
  dumppapyrusstacks: /^DumpPapyrusStacks$/,
  "console-timescale": /^set timescale to \d+$/,
  "console-gamehour": /^set GameHour to [\d.]+$/,
  "console-gamedays": /^set GameDaysPassed to [\d.]+$/,
};
// keys that are not a console line: bat is how every file runs (sStartingConsoleCommand=bat sktr_<id>, and the typed
// `bat sktr_W08-C1`), benableprofiling is an INI line of the MAIN run, time is the table below the main one
const NOT_A_LINE = new Set(["bat", "benableprofiling", "time"]);

run("BATS COVER", ({ opt, flag }) => {
  let dir = opt.bats ? repoPath(opt.bats) : null, tmp = null;
  if (!dir) {
    tmp = mkdtempSync(path.join(os.tmpdir(), "wp008-bats-"));
    const lk = path.join(tmp, "lookups.json"), out = path.join(tmp, "bats");
    const wp = path.join(GATE_DIR, "bor", "wp008.mjs");
    for (const args of [["lookup-pick", "--report", path.join(FIXTURES, "lookup-report.txt"), "--out", lk], ["make-bats", "--lookups", lk, "--out", out]]) {
      const r = spawnSync(process.execPath, [wp, ...args], { encoding: "utf8" });
      if (r.status !== 0) throw new Error(`wp008.mjs ${args[0]}: ${r.stdout}${r.stderr}`);
    }
    writeFileSync(path.join(out, "C1.txt"), c1Bat({ npcHex: "FF001234", hour: 9.5, makeScratch: true }).join("\r\n") + "\r\n");
    writeFileSync(path.join(out, "C2.txt"), c2Bat({ days: 30.4 }).join("\r\n") + "\r\n");
    dir = out;
  }
  try {
    const files = readdirSync(dir).filter((f) => /\.txt$/i.test(f)).sort();
    const lines = [];
    for (const f of files) {
      const raw = readFileSync(path.join(dir, f), "latin1");
      if (/[^\r]\n/.test(raw) || /\r(?!\n)/.test(raw) || !raw.endsWith("\r\n")) flag("E_CRLF", `${f}: not CRLF throughout`);
      const ls = raw.replace(/\r\n$/, "").split("\r\n");
      ls.forEach((l, i) => {
        if (!l.trim()) flag("E_CRLF", `${f}:${i + 1}: blank line`);
        if (l.includes("|")) flag("E_PIPE", `${f}:${i + 1}: ${l}`);
        lines.push(l.trim());
      });
    }
    const keys = new Set([...requiredKeys(flag), "cgf-namespaced", "cgf-timing", "dumppapyrusstacks", "console-timescale", "console-gamehour", "console-gamedays"]);
    let n = 0;
    for (const k of [...keys].sort()) {
      if (NOT_A_LINE.has(k)) continue;
      const re = VERB[k];
      if (!re) { flag("E_VERB", `${k}: no bat-line pattern for this key`); continue; }
      if (!lines.some((l) => re.test(l))) flag("E_VERB", `${k}: no bat line tries it`);
      else n++;
    }
    const refuses = (fn) => { try { fn(); return false; } catch { return true; } };
    if (!refuses(() => c1Bat({ npcHex: "14 ; qqq", hour: 9 }))) flag("E_INPUT", "c1Bat took a bad NPC ref id");
    if (!refuses(() => c1Bat({ npcHex: "FF001234", hour: 23 }))) flag("E_INPUT", "c1Bat took hour 23");
    if (!refuses(() => waitBat("Lodge; qqq"))) flag("E_INPUT", "waitBat took a bad cell EditorID");
    return `${n} commands in ${files.length} files`;
  } finally {
    if (tmp) rmSync(tmp, { recursive: true, force: true });
  }
});
