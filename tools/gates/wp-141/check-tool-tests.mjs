// leaf-wp-141.2:G1, G7, G8. The WP-141 text-only tools and their tests.
//   (no option)      every tool file of brief §4 leaf 141.2 exists (a .ps1 wrapper forwards to its .py), and the
//                    unit tests of sktr_game, sktr_mo2, sktr_wwise, sktr_shot and sktr_uia all run and pass, none skipped
//   --p10 <file>     the bor P10 evidence: sktr_mo2.py order, fed the WANTED list, prints the SF1EDIT LOADED list
//   --p9 <file>      the bor P9 MO2 dump: sktr_uia.py find --from-dump finds exactly one Run button by its automation
//                    id, and the read-only unit tests (no input method called by dump or find) pass
import { existsSync, writeFileSync } from "node:fs";
import path from "node:path";
import { py, rmTree, tmpDir } from "../wp-037/lib.mjs";
import { REPO_ROOT, readText, run } from "./lib.mjs";

const PC = path.join(REPO_ROOT, "tools", "pc");
const TOOLS = ["sktr_game.py", "sktr_game.ps1", "sktr_mo2.py", "sktr_mo2.ps1", "sktr_wwise.py", "sktr_wwise.ps1", "sktr_shot.py",
  "sktr_capture_window.ps1", "sktr_uia.py", "requirements-uia.txt", "harness/SkTr_HarnessCase.psc", "harness/SkTr_HarnessSmoke.psc"];
const MODULES = ["test_sktr_game", "test_sktr_mo2", "test_sktr_wwise", "test_sktr_shot", "test_sktr_uia"];
const MIN_TESTS = { test_sktr_game: 10, test_sktr_mo2: 10, test_sktr_wwise: 8, test_sktr_shot: 5, test_sktr_uia: 5 };
const RUN_ID = "MainWindow.centralWidget.categoriesSplitter.splitter.layoutWidget_2.startGroup.startButton";

function unittest(mods, flag) {
  const r = py(["-m", "unittest", "-v", ...mods], { cwd: path.join(PC, "tests"), timeout: 115000 });
  const ran = Number((r.err.match(/^Ran (\d+) tests? in /m) || [])[1] || 0);
  if (!(r.code === 0 && /^OK$/m.test(r.err))) flag("E_TESTS", "unit tests failed:\n" + r.err.split(/\r?\n/).slice(-30).join("\n"));
  if (/ \.\.\. skipped/.test(r.err) || /skipped=/.test(r.err)) flag("E_SKIPPED", "a test was skipped");
  if (!ran) flag("E_TESTS", "no test ran");
  return r.err;
}

function block(text, header) {
  const out = [];
  let on = false;
  for (const line of text.split("\n")) {
    if (line.startsWith("  ")) { if (on) out.push(line.trim()); continue; }
    on = line.startsWith(header);
  }
  return out;
}

run((a) => a.p10 ? "P10 LOAD ORDER REPRODUCED" : a.p9 ? "P9 MO2 RUN BUTTON FOUND" : "WP-141 TOOL TESTS OK", ({ args, flag }) => {
  if (args.p10) {
    const text = readText(path.resolve(REPO_ROOT, args.p10));
    const wanted = block(text, "WANTED (");
    const loaded = block(text, "SF1EDIT LOADED");
    if (wanted.length < 5 || loaded.length < 5) { flag("E_EVIDENCE", `P10 file: WANTED ${wanted.length}, LOADED ${loaded.length} entries`); return; }
    if (!/^LOADORDER_EQUAL$/m.test(text)) flag("E_EVIDENCE", "the P10 evidence does not end in LOADORDER_EQUAL");
    const d = tmpDir("sktr-p10-");
    try {
      const f = path.join(d, "plugins.txt");
      writeFileSync(f, wanted.join("\r\n") + "\r\n");
      const r = py([path.join(PC, "sktr_mo2.py"), "order", "--plugins-file", f], { env: { SKTR_DEV_ROOT: d } });
      const got = r.out.split(/\r?\n/).filter(Boolean);
      if (r.code !== 0) flag("E_TOOL", "sktr_mo2.py order exit " + r.code + ": " + r.err);
      else if (got.join("|") !== loaded.join("|")) flag("E_ORDER", `computed order differs from SF1Edit's:\n  got  ${got.join(", ")}\n  want ${loaded.join(", ")}`);
      else console.error(`order of ${wanted.length} wanted plugins -> ${got.length} loaded, equal to the bor list`);
    } finally { rmTree(d); }
    return;
  }
  if (args.p9) {
    const dump = path.resolve(REPO_ROOT, args.p9);
    const r = py([path.join(PC, "sktr_uia.py"), "find", "ModOrganizer", "--auto-id", RUN_ID, "--from-dump", dump]);
    if (r.code !== 0 || !/^MATCHES=1$/m.test(r.out) || !/FOUND Button name='Run'/.test(r.out)) flag("E_NOT_FOUND", "sktr_uia find: exit " + r.code + "\n" + r.out + r.err);
    else console.error(r.out.trim().split("\n")[0]);
    const log = unittest(["test_sktr_uia.ReadOnlyTests"], flag);
    if (!/test_dump_and_find_call_no_input_method .*ok$/m.test(log)) flag("E_TESTS", "the read-only test did not run and pass");
    return;
  }
  for (const t of TOOLS) if (!existsSync(path.join(PC, t))) flag("E_MISSING", "missing tools/pc/" + t);
  for (const w of ["sktr_game", "sktr_mo2", "sktr_wwise"]) {
    const p = path.join(PC, w + ".ps1");
    if (existsSync(p) && !readText(p).includes(`'${w}.py'`)) flag("E_WRAPPER", `${w}.ps1 does not forward to ${w}.py`);
  }
  for (const m of MODULES) if (!existsSync(path.join(PC, "tests", m + ".py"))) flag("E_MISSING", `no tools/pc/tests/${m}.py`);
  const log = unittest(MODULES, flag);
  for (const m of MODULES) {
    const n = (log.match(new RegExp(`\\(${m}\\.[^)]*\\) \\.\\.\\. ok$`, "gm")) || []).length;
    if (n < MIN_TESTS[m]) flag("E_TESTS", `${m}: ${n} passing test(s), want at least ${MIN_TESTS[m]}`);
    else console.error(`${m}: ${n} ok`);
  }
});
