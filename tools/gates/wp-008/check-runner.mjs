// WP-008 cloud gate: the bor tool tests/gates/WP-008/bor/wp008.mjs works end to end on a fake layout before it runs
// on bor. A temporary dev root, My Games and LocalAppData are made; lookup-pick, make-spec and make-bats run on the
// fixture SF1Edit report; then every run of RUNS (lib08.mjs) goes through `wp008.mjs run` with the fake game
// (tests/gates/WP-008/fixtures/fake/fake-sktr-game.mjs, which takes sktr_game.ps1's arguments) and the fake
// capture. Checked: the lookups picked by the fixed rules, the bats as lib08 defines them (CRLF), the old harness
// log moved aside, SHOT lines captured with a SHA-256, the C run's console-visit bats written from the READY lines
// (prid with the logged NPC id, GameHour + 3) and removed from the game root afterwards, new saves and profiling
// files found, the scof search done, and derive.mjs reading the collected evidence as the fake world played it.
//   node tools/gates/wp-008/check-runner.mjs [--keep DIR]      prints RUNNER OK <n> runs
import { spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { derive } from "./derive.mjs";
import { FIXTURES, GATE_DIR, RUNS, c1Bat, mainBat, run } from "./lib08.mjs";

const TOOL = path.join(GATE_DIR, "bor", "wp008.mjs");

run("RUNNER OK", ({ opt, flag }) => {
  const tmp = mkdtempSync(path.join(os.tmpdir(), "wp008-runner-"));
  const dev = path.join(tmp, "dev"), mg = path.join(tmp, "mygames"), lad = path.join(tmp, "lad");
  const ev = path.join(tmp, "evidence"), bats = path.join(tmp, "bats"), specs = path.join(tmp, "specs");
  for (const d of [path.join(dev, "Stock Game", "Data"), path.join(dev, "MO2", "profiles", "SkTr-dev", "saves"), path.join(dev, "MO2", "overwrite"), path.join(mg, "Logs", "Script", "User"), lad]) mkdirSync(d, { recursive: true });
  writeFileSync(path.join(mg, "Logs", "Script", "User", "SkTr_W08.0.log"), "an old session's log\n");
  writeFileSync(path.join(lad, "ContentCatalog.txt"), "fake catalog\n");
  const env = { ...process.env, SKTR_DEV_ROOT: dev, SKTR_MYGAMES: mg, SKTR_LOCALAPPDATA: lad, SKTR_PROFILE: "SkTr-dev", SKTR_FAKE_DOCUMENTS: tmp };
  delete env.USERPROFILE;
  const node = (args, extraEnv = {}) => spawnSync(process.execPath, [TOOL, ...args], { env: { ...env, ...extraEnv }, encoding: "utf8", timeout: 120000 });
  const fakeGame = `"${process.execPath}" "${path.join(FIXTURES, "fake", "fake-sktr-game.mjs")}"`;
  const fakeShot = `"${process.execPath}" "${path.join(FIXTURES, "fake", "fake-shot.mjs")}"`;
  try {
    let r = node(["lookup-pick", "--report", path.join(FIXTURES, "lookup-report.txt"), "--out", path.join(tmp, "lookups.json")]);
    if (r.status !== 0) flag("E_LOOKUP", `lookup-pick exit ${r.status}: ${r.stdout}${r.stderr}`);
    const lk = JSON.parse(readFileSync(path.join(tmp, "lookups.json"), "utf8"));
    if (lk.bed.edid !== "FixtureBedSingle01" || lk.w1.edid !== "FixtureLodge01" || lk.w2.edid !== "FixtureAkilaRock01") flag("E_LOOKUP", `picked bed=${lk.bed.edid} w1=${lk.w1.edid} w2=${lk.w2.edid}`);
    r = node(["make-spec", "--lookups", path.join(tmp, "lookups.json"), "--out", specs]);
    if (r.status !== 0 || !existsSync(path.join(specs, "main", "wp008.json"))) flag("E_SPEC", `make-spec: ${r.stdout}${r.stderr}`);
    r = node(["make-bats", "--lookups", path.join(tmp, "lookups.json"), "--out", bats]);
    if (r.status !== 0) flag("E_BATS", `make-bats: ${r.stdout}${r.stderr}`);
    const mainTxt = readFileSync(path.join(bats, "W08-MAIN.txt"), "latin1");
    if (mainTxt !== mainBat().join("\r\n") + "\r\n") flag("E_BATS", "W08-MAIN.txt is not mainBat() with CRLF line ends");
    if (readFileSync(path.join(bats, "W08-W1.txt"), "utf8").trim() !== "coc FixtureLodge01") flag("E_BATS", "W08-W1.txt does not coc into the picked W1 cell");

    for (const def of RUNS) {
      r = node(["run", "--run", def.id, "--bats", bats, "--ev", ev, "--game-cmd", fakeGame, "--shot-cmd", fakeShot]);
      if (r.status !== 0) flag("E_RUN", `${def.id}: exit ${r.status}: ${(r.stdout + r.stderr).slice(-600)}`);
    }
    const rec = (id) => JSON.parse(readFileSync(path.join(ev, "runs", id, "run.json"), "utf8"));
    const m = rec("W08-MAIN");
    if (!m.scratch_made) flag("E_COLLECT", "MAIN: the scratch save was not found among the new saves");
    if ((m.profiling_files || []).length !== 1) flag("E_COLLECT", `MAIN: ${(m.profiling_files || []).length} profiling files collected, want 1`);
    if (!m.shots.some((s) => s.name === "W08-MAIN-main-end" && /^[0-9a-f]{64}$/.test(s.sha256))) flag("E_SHOT", "MAIN: the main-end capture is not recorded with a SHA-256");
    if (!m.scof || m.scof.found !== false || m.scof.searched.length !== 5) flag("E_COLLECT", "MAIN: the scof search did not cover the five folders");
    if (m.input !== "none" || m.exit_code !== 7 || !/SKTR\|DONE\|W08-MAIN/.test(m.done_line)) flag("E_COLLECT", `MAIN: input=${m.input} exit=${m.exit_code} done=${m.done_line}`);
    if (!m.command.includes("--plugin") && RUNS[0].plugins.length > 1) flag("E_CMD", "extra plugins not passed through --");
    const w1 = rec("W08-W1");
    if (!/--plugin SkTr_Proto_WP008_W\.esm/.test(w1.command)) flag("E_CMD", "W1: the selector plugin is not passed as --plugin after --");
    if (!existsSync(path.join(ev, "runs", "W08-MAIN", "user-log-before-run.log"))) flag("E_COLLECT", "the old harness log was not moved aside before the first run");
    const c1 = path.join(ev, "runs", "W08-C", "sktr_W08-C1.txt");
    const want = c1Bat({ npcHex: "FF00A1B2", hour: 8, makeScratch: false }).join("\r\n") + "\r\n";
    if (!existsSync(c1) || readFileSync(c1, "latin1") !== want) flag("E_CONSOLE_BAT", "W08-C: sktr_W08-C1.txt missing or not c1Bat() of the READY1 line");
    if (!/^prid ff00a1b2$/m.test(want) || !/^set GameHour to 11$/m.test(want)) flag("E_CONSOLE_BAT", "c1Bat lacks prid <npc> or GameHour + 3");
    for (const n of ["sktr_W08-C1.txt", "sktr_W08-C2.txt"]) if (existsSync(path.join(dev, "Stock Game", n))) flag("E_GAME_ROOT", `${n} left in the game root`);

    const d = derive(ev);
    const yes = ["bat", "coc", "cgf-vanilla", "cgf-namespaced", "cgf-timing", "player.additem-f", "prid", "player.modav", "player.setlevel", "save", "load", "dumppapyrusstacks", "benableprofiling", "bat-after-start"];
    for (const k of yes) if (!d.facts[k] || d.facts[k].works !== "yes") flag("E_DERIVE", `${k}: derived ${d.facts[k] ? d.facts[k].works : "nothing"}, the fake world says yes`);
    if (d.facts.scof.works !== "no") flag("E_DERIVE", "scof: derived yes, the fake world wrote no file");
    for (const k of ["papyrus-gamehour", "passtime-ontimer", "console-timescale", "console-gamehour", "console-gamedays"]) if (!d.time[k] || d.time[k].works !== "yes") flag("E_DERIVE", `time ${k}: ${d.time[k] ? d.time[k].works : "missing"}`);
    if (!d.time["bed-script"] || d.time["bed-script"].works !== "no") flag("E_DERIVE", "time bed-script: the fake world never returned from Activate, want no");
    if (!d.time["waitmenu-stephen"] || d.time["waitmenu-stephen"].works !== "not run") flag("E_DERIVE", "time waitmenu-stephen: want not run");
    if (!d.ratio.W1 || Math.abs(d.ratio.W1.ratio - 50 / 24) > 0.001 || !d.ratio.W2 || Math.abs(d.ratio.W2.ratio - 46 / 24) > 0.001) flag("E_DERIVE", `ratios ${JSON.stringify(d.ratio)}`);
    if (opt.keep) {
      cpSync(ev, path.resolve(opt.keep), { recursive: true });
    }
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
  return `${RUNS.length} runs`;
});
