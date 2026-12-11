// WP-008 bor gates on evidence files (leaf-wp-008.2), one mode per acceptance clause. Evidence: the folder
// tests/gates/WP-008/evidence/ that docs/parts/WP-008/bor-run.md fills (runs/<ID>/... from wp008.mjs run,
// session-catalog-<S>.txt from wp008.mjs catalog). In the cloud the same modes run on the fixture folders as controls.
//   node tools/gates/wp-008/check-evidence.mjs --mode <mode> [--evidence DIR] [--sheet FILE] [--doc FILE] [--must-flag CODE]
// modes:
//   scratch     the scratch save was made with coc from the main menu: a run whose startup bat starts `coc QASmoke`
//               and saves SkTr_WP008_Scratch (in that bat, or in the C run's console visit) found the new .sfs, hashed
//   cgf-echo    TP-34: the MAIN bat called SkTrProto:Echo.Run with a hyphenated string and with the trailing
//               arguments left out (and with all three), the run reached DONE, and the cheat-sheet row cgf-namespaced
//               records the result the Papyrus log shows (derive.mjs)
//   cgf-timing  TP-17: console visit 1 held the Echo call before `set ... G_Order to 2`, and the cgf-timing row says
//               "at once" or "after" as the Echo line's order value shows
//   unattended  FH-10: a run with no input (run.json input=none) reached its state from `coc` (or `load`) in the
//               startup bat, its sequence logged steps and END, the run reached DONE, a shell capture is recorded
//               with its SHA-256, and the game ended by itself (EXIT_REASON SELF, or KILLED_AFTER_DONE after the bed)
//   stacks-prof TP-20: DumpPapyrusStacks was in the MAIN bat and bEnableProfiling=1 in its INI lines; dumpstacks.txt
//               and script-logs.txt exist; both cheat-sheet rows record what the evidence shows
//   time-tried  FH-12 recheck: every method has a time line with game days before and after and a timer value 0/1
//               (bed: "no" with the menu capture when Activate never returned; wait menu: "not run" when Stephen
//               was not there)
//   ratio       both wait places have a ratio from SkTr_FH12.Dump lines, and docs/parts/WP-008/travel-loop-ratios.md
//               gives the same numbers (within 0.01)
// Only the latest run of each run id is read (derive.mjs loadRuns): runs/<ID>-<ms> folders that `wp008.mjs run --again`
// left behind are history, named in the success line and otherwise ignored.
//   baseline    the MAIN-minus-base credit and CarryWeight deltas are numbers (W-run init snap as the base, MAIN
//               settled snap; tags without case) and the player.additem-f / player.modav rows agree with them
//   catalog     every run's ContentCatalog.txt records pass tools/gates/wp-002/check-contentcatalog.mjs, and each
//               session's start and end catalog hashes are equal (plan/03 section 2 rule 11)
import { spawnSync } from "node:child_process";
import { existsSync, readdirSync } from "node:fs";
import path from "node:path";
import { derive } from "./derive.mjs";
import { DEFAULT_EVIDENCE, PARTS_DIR, REPO_ROOT, SCRATCH, TIME_KEYS, mdTable, readMaybe, readText, repoPath, run } from "./lib08.mjs";

function sheetRows(file) {
  const rows = mdTable(readText(file), ["Key", "Command", "Exact syntax", "Works", "How tried", "Result", "Evidence"]) || [];
  return new Map(rows.map((r) => [r.Key.replace(/`/g, ""), r]));
}

run("EVIDENCE", ({ opt, flag }) => {
  const ev = repoPath(opt.evidence || DEFAULT_EVIDENCE);
  const mode = opt.mode;
  const d = derive(ev);
  const R = d.runs;
  const sheetFile = repoPath(opt.sheet || path.join(PARTS_DIR, "console-cheatsheet.md"));
  const doneOf = (r) => r && /SKTR\|DONE\|/.test(r.rec.done_line || "");
  switch (mode) {
    case "scratch": {
      const r = Object.values(R).find((x) => x.rec.scratch_made);
      if (!r) { flag("E_NO_SCRATCH", `no run found a new ${SCRATCH}.sfs in the profile`); return; }
      const lines = r.rec.bat_lines.concat(...(r.rec.console_bats || []).map((b) => b.lines));
      const coc = r.rec.bat_lines.findIndex((l) => /^coc QASmoke$/i.test(l.trim()));
      const sv = lines.findIndex((l) => l.trim() === `save ${SCRATCH}`);
      if (coc < 0) flag("E_NOT_COC", `${r.id}: the startup bat does not coc QASmoke (the scratch save must come from a coc start)`);
      if (sv < 0) flag("E_NO_SAVE_LINE", `${r.id}: no "save ${SCRATCH}" line`);
      if (r.rec.bat_lines.some((l) => /^load /i.test(l.trim()))) flag("E_NOT_COC", `${r.id}: the startup bat loads a save`);
      const s = r.rec.new_saves.find((x) => x.name.toLowerCase().startsWith(SCRATCH.toLowerCase()) && /\.sfs$/i.test(x.name));
      if (!s || !/^[0-9a-f]{64}$/.test(s.sha256)) flag("E_NO_HASH", `${r.id}: the scratch save has no SHA-256`);
      return `SCRATCH SAVE OK by ${r.id} sha256=${s ? s.sha256.slice(0, 12) : "-"}`;
    }
    case "cgf-echo": {
      const m = R["W08-MAIN"];
      if (!m) { flag("E_NO_RUN", "no W08-MAIN run"); return; }
      const need = ['cgf "SkTrProto:Echo.Run" "hy-phen-ated"', 'cgf "SkTrProto:Echo.Run" "three-args" "b-two" "c-three"'];
      for (const n of need) if (!m.rec.bat_lines.includes(n)) flag("E_NOT_TRIED", `the MAIN bat lacks ${n}`);
      if (!doneOf(m)) flag("E_NOT_DONE", "the MAIN run did not reach DONE");
      const row = sheetRows(sheetFile).get("cgf-namespaced");
      const f = d.facts["cgf-namespaced"];
      if (!row || !["yes", "no", "partial"].includes(row.Works)) flag("E_NOT_RECORDED", "cheat-sheet row cgf-namespaced has no result");
      else if (f && row.Works !== f.works) flag("E_DISAGREES", `cgf-namespaced: sheet ${row.Works}, evidence ${f.works} (${f.why})`);
      return `CGF ECHO RECORDED ${f ? f.works : "-"}`;
    }
    case "cgf-timing": {
      const c = R["W08-C"];
      const b = c && (c.rec.console_bats || []).find((x) => x.name === "sktr_W08-C1");
      if (!b) { flag("E_NO_VISIT", "no console visit 1 in the W08-C run"); return; }
      const i = b.lines.indexOf('cgf "SkTrProto:Echo.Run" "console-open"'), j = b.lines.findIndex((l) => /^set SkTr_Proto_W08_G_Order to 2$/.test(l));
      if (i < 0 || j < 0 || j < i) flag("E_NOT_TRIED", "console visit 1 lacks the Echo call followed by the Order line");
      const f = d.facts["cgf-timing"];
      const row = sheetRows(sheetFile).get("cgf-timing");
      if (!f || f.works !== "yes") flag("E_NO_ECHO", "no console-open Echo line in the C run's Papyrus log");
      else if (!row || !(f.when === "open" ? /at once/i : /after/i).test(row.Result || "")) flag("E_DISAGREES", `cgf-timing: the row must say ${f.when === "open" ? "at once" : "after"} (${f.why})`);
      return `CGF TIMING RECORDED ${f ? f.when : "-"}`;
    }
    case "unattended": {
      const ok = [];
      for (const r of Object.values(R)) {
        if (r.rec.input !== "none") continue;
        const first = (r.rec.bat_lines.find((l) => /^(coc|load) /i.test(l.trim())) || "").split(" ")[0].toLowerCase();
        if (!first) continue;
        const seqEnd = r.user.some((l) => l.parts[1] === "SEQ" && l.parts[3] === "END");
        const steps = r.user.filter((l) => l.parts[1] === "SEQ" && /^step=/.test(l.parts[3] || "")).length;
        const ended = r.user.some((l) => l.parts[3] === "seq" && l.kv.ended === "1");
        if (!seqEnd && !ended && steps === 0) continue; // a run without a sequence (W runs)
        const exit = /EXIT_REASON=(\w+)/.exec(r.exit);
        const probs = [];
        if (!seqEnd || !ended || steps < 1) probs.push(`sequence steps=${steps} END=${seqEnd} ended=${ended}`);
        if (!doneOf(r)) probs.push("no DONE line");
        if (!(r.rec.shots || []).some((s) => /^[0-9a-f]{64}$/.test(s.sha256 || ""))) probs.push("no capture with a SHA-256");
        if (!exit || !["SELF", "KILLED_AFTER_DONE"].includes(exit[1])) probs.push(`exit ${exit ? exit[1] : "unknown"}`);
        if (probs.length) flag("E_SEQ", `${r.id} (${first}): ${probs.join("; ")}`);
        else ok.push(`${r.id}:${first}`);
      }
      if (!ok.some((x) => x.endsWith(":coc"))) flag("E_SEQ", "no no-input run from a coc start finished its sequence");
      return `UNATTENDED START OK ${ok.join(" ")}; superseded runs ignored: ${R.history.map((h) => h.folder).join(" ") || "none"}`;
    }
    case "stacks-prof": {
      const m = R["W08-MAIN"];
      if (!m) { flag("E_NO_RUN", "no W08-MAIN run"); return; }
      if (!m.rec.bat_lines.some((l) => /^DumpPapyrusStacks$/i.test(l.trim()))) flag("E_NOT_TRIED", "DumpPapyrusStacks is not in the MAIN bat");
      if (!(m.rec.ini || []).some((l) => /^Papyrus:bEnableProfiling=1$/.test(l))) flag("E_NOT_TRIED", "bEnableProfiling=1 is not in the MAIN run's INI lines");
      for (const f of ["dumpstacks.txt", "script-logs.txt"]) if (!existsSync(path.join(m.dir, f))) flag("E_NO_FILE", `MAIN lacks ${f}`);
      const rows = sheetRows(sheetFile);
      for (const k of ["dumppapyrusstacks", "benableprofiling"]) {
        const row = rows.get(k), f = d.facts[k];
        if (!row || !["yes", "no", "partial"].includes(row.Works) || !row.Result || row.Result === "-") flag("E_NOT_RECORDED", `${k}: no result in the cheat sheet`);
        else if (f && row.Works !== f.works) flag("E_DISAGREES", `${k}: sheet ${row.Works}, evidence ${f.works} (${f.why})`);
      }
      return `STACKS AND PROFILING RECORDED dump=${d.facts.dumppapyrusstacks ? d.facts.dumppapyrusstacks.works : "-"} profiling=${d.facts.benableprofiling ? d.facts.benableprofiling.works : "-"}`;
    }
    case "time-tried": {
      for (const k of TIME_KEYS) {
        const t = d.time[k];
        if (!t) { flag("E_NOT_TRIED", `${k}: no time line`); continue; }
        if (t.works === "not run") { if (k !== "waitmenu-stephen") flag("E_NOT_TRIED", `${k}: not run`); continue; }
        if (k === "bed-script" && t.works === "no" && t.gttimer === "na") {
          if (!R[t.run] || !(R[t.run].rec.shots || []).some((s) => /bed-after-activate/.test(s.name) && s.sha256)) flag("E_NO_SHOT", "bed-script: Activate never returned and no bed-after-activate capture is recorded");
          continue;
        }
        if (!(t.before >= 0) || !(t.after >= 0)) flag("E_NO_DAYS", `${k}: game days before/after missing`);
        if (!["0", "1"].includes(t.gttimer)) flag("E_NO_TIMER", `${k}: timer value ${t.gttimer} (want 0 or 1; console methods are measured in the C run)`);
      }
      return `TIME METHODS RECORDED ${TIME_KEYS.map((k) => `${k}=${d.time[k] ? d.time[k].works : "-"}`).join(" ")}`;
    }
    case "ratio": {
      const doc = repoPath(opt.doc || path.join(PARTS_DIR, "travel-loop-ratios.md"));
      const rows = mdTable(readText(doc), ["Wait place", "Cell", "Planet day length (h)", "Local hours", "Universal hours", "Ratio", "Evidence"]) || [];
      for (const tag of ["W1", "W2"]) {
        const r = d.ratio[tag];
        if (!r || !(r.ratio > 0)) { flag("E_NO_RATIO", `${tag}: no SkTr_FH12.Dump before/after pair`); continue; }
        const row = rows.find((x) => x["Wait place"].replace(/`/g, "") === tag);
        if (!row) { flag("E_DOC", `${tag}: no row in ${path.relative(REPO_ROOT, doc)}`); continue; }
        if (!(Math.abs(Number(row.Ratio) - r.ratio) < 0.01)) flag("E_DOC", `${tag}: doc ratio ${row.Ratio}, evidence ${r.ratio.toFixed(4)}`);
      }
      return `RATIOS OK ${["W1", "W2"].map((t) => `${t}=${d.ratio[t] ? d.ratio[t].ratio.toFixed(4) : "-"}`).join(" ")}`;
    }
    case "baseline": {
      // the MAIN-minus-base deltas behind the player.additem-f and player.modav facts are numbers: the base is the
      // new-character snap of W08-W1 (or W08-W2) tagged init, the MAIN value its snap tagged settled (tags compare
      // without case; bor logs Init), and both cheat-sheet rows agree with the facts
      if (!d.base) flag("E_NO_BASE", "no init snap in W08-W1 or W08-W2 (the new-character baseline)");
      if (!d.mainSettled) flag("E_NO_BASE", "no settled snap in W08-MAIN");
      const cred = d.mainSettled && d.base ? Number(d.mainSettled.credits) - Number(d.base.credits) : NaN;
      const cw = d.mainSettled && d.base ? Number(d.mainSettled.carryweight) - Number(d.base.carryweight) : NaN;
      if (!Number.isFinite(cred) || !Number.isFinite(cw)) flag("E_NO_BASE", `MAIN-base credits=${cred} CarryWeight=${cw}`);
      const rows = sheetRows(sheetFile);
      for (const k of ["player.additem-f", "player.modav"]) {
        const row = rows.get(k), f = d.facts[k];
        if (!f) flag("E_NO_BASE", `${k}: no fact`);
        else if (!row || row.Works !== f.works) flag("E_DISAGREES", `${k}: sheet ${row ? row.Works : "-"}, evidence ${f.works} (${f.why})`);
      }
      return `BASELINE OK credits=${cred} CarryWeight=${cw}`;
    }
    case "catalog": {
      let n = 0;
      for (const r of Object.values(R)) {
        const g = path.join(r.dir, "game");
        if (!existsSync(path.join(g, "localappdata-session.md"))) { flag("E_NO_RECORD", `${r.id}: no localappdata-session.md`); continue; }
        const c = spawnSync(process.execPath, [path.join(REPO_ROOT, "tools", "gates", "wp-002", "check-contentcatalog.mjs"), "--evidence", g], { encoding: "utf8" });
        if (c.status !== 0 || !/CONTENTCATALOG BACKED UP AND RESTORED/.test(c.stdout)) flag("E_RUN_RESTORE", `${r.id}: ${(c.stdout + c.stderr).trim().split("\n").slice(-2).join(" ")}`);
        else n++;
      }
      const sessions = existsSync(ev) ? readdirSync(ev).filter((f) => /^session-catalog-.+\.txt$/.test(f)) : [];
      if (!sessions.length) flag("E_NO_SESSION", "no session-catalog-<S>.txt");
      for (const f of sessions) {
        const rows = readMaybe(path.join(ev, f)).split("\n").filter(Boolean).map((l) => l.split("\t"));
        const start = rows.find((x) => x[1] === "start"), end = rows.find((x) => x[1] === "end");
        if (!start || !end) flag("E_SESSION", `${f}: needs a start and an end line`);
        else if (start[3] !== end[3]) flag("E_SESSION", `${f}: ContentCatalog.txt ${start[3].slice(0, 12)} at the start, ${end[3].slice(0, 12)} at the end`);
      }
      for (const x of R.incomplete) flag("E_NO_RECORD", `${x.id}: the latest run folder ${x.folder} has no run.json (an older run of that id is not used in its place)`);
      return `CATALOG RESTORED ${n} runs ${sessions.length} sessions; superseded runs ignored: ${R.history.map((h) => h.folder).join(" ") || "none"}`;
    }
    default:
      flag("E_USAGE", `unknown --mode ${mode}`);
  }
});
