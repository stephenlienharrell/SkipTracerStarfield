// FIXTURE (cloud only, never run on bor): a fake of tools\pc\sktr_game.ps1 plus the game, for
// tools/gates/wp-008/check-runner.mjs. It takes the same arguments wp008.mjs passes to sktr_game.ps1 and plays a
// made-up world in which every console line works and lines after coc/load land after the load, so the runner's
// collection and tools/gates/wp-008/derive.mjs can be tested end to end. Its log lines copy the harness formats of
// tests/gates/WP-008/bor/papyrus/SkTrProto/*.psc; the values are invented. Paths come from SKTR_DEV_ROOT,
// SKTR_MYGAMES and SKTR_PROFILE (the runner's own variables).
// FAKE_WORLD=broken-seq drops the sequence END line (a control for the unattended-start check).
import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

const a = process.argv.slice(2);
const opt = (name) => { const i = a.indexOf(name); return i >= 0 ? a[i + 1] : undefined; };
const all = (name) => a.flatMap((x, i) => (x === name ? [a[i + 1]] : []));
const id = opt("-Id"), out = opt("-Out"), userLog = opt("-UserLog");
const plugins = [opt("-Plugin"), ...all("--plugin")];
const ini = all("--ini");
const bat = readFileSync(opt("-BatFile"), "utf8").split(/\r?\n/).filter(Boolean);
const dev = process.env.SKTR_DEV_ROOT, mg = process.env.SKTR_MYGAMES, prof = process.env.SKTR_PROFILE || "SkTr-dev";
const logs = path.join(mg, "Logs", "Script");
const ul = path.join(logs, "User", `${userLog}.0.log`);
const pap = path.join(logs, "Papyrus.0.log");
mkdirSync(path.dirname(ul), { recursive: true });
writeFileSync(ul, "");
writeFileSync(pap, "[00:00:00] Papyrus log opened (PC-64)\n");
const U = (s) => { appendFileSync(ul, `[00:00:01] ${s}\n`); appendFileSync(pap, `[00:00:01] SkTr_W08 ${s}\n`); };
const P = (s) => appendFileSync(pap, `[00:00:01] ${s}\n`);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const sel = (n) => plugins.some((p) => p && p.includes(`_${n}.esm`));
const mode = sel("LOAD") ? "LOAD" : sel("C") ? "C" : sel("W") ? "W" : "MAIN";
const base = { credits: 0, level: 1, cw: 150, hour: 8.0, days: 0.3333 };
const snap = (m, tag, v) => U(`SKTR|W08|${m}|snap|tag=${tag}|credits=${v.credits}|level=${v.level}|carryweight=${v.cw}|hour=${v.hour}|dayspassed=${v.days}|gametime=${v.days}|timescale=${v.ts ?? 20}|precoc=${v.precoc ?? 0}|poststart=${v.post ?? 0}|marker=0|order=0|echo=0|seqrequest=0|seqstarter=0|cell=[Cell <QASmoke (0000ABCD)>]|loc=None|rt=60`);
const T = (m, b, aft, req, gt, note = "fake") => U(`SKTR|W08|time|${m}|days_before=${b}|days_after=${aft}|hours=${(aft - b) * 24}|requested=${req}|gttimer=${gt}|note=${note}`);
const seq = (n, starter) => {
  U(`SKTR|SEQ|W08|BEGIN|steps=${n}|starter=${starter}|rt=61`);
  for (let k = 1; k <= n; k++) U(`SKTR|SEQ|W08|step=${k}|starter=${starter}|settled=TRUE|rt=${61 + k / 4}`);
  if (process.env.FAKE_WORLD !== "broken-seq") U(`SKTR|SEQ|W08|END|steps=${n}|starter=${starter}|real_s=${n / 4}`);
  U(`SKTR|W08|${mode}|seq|ended=${process.env.FAKE_WORLD === "broken-seq" ? 0 : 1}|starter=${starter}|waited=1`);
};
const echoLines = (b) => {
  for (const l of b) {
    const m = /^cgf "SkTrProto:Echo\.Run"\s+(.*)$/.exec(l);
    if (m) {
      const args = [...m[1].matchAll(/"([^"]*)"|(\S+)/g)].map((x) => x[1] ?? x[2]);
      P(`SKTR|ECHO|run|a=${args[0] || ""}|b=${args[1] || ""}|c=${args[2] || ""}|order=0|count=1|rt=55|gametime=0.33`);
    }
    if (/^cgf "SkTrProto_EchoFlat\.Run"/.test(l)) P("SKTR|ECHO|flat|a=flat-hy-phen|b=|c=|rt=55");
    const v = /^cgf "Debug\.Trace" "([^"]+)"/.exec(l);
    if (v) P(v[1]);
    if (/^cgf "SkTrProto:Echo\.StartSeq"/.test(l)) P("SKTR|ECHO|startseq|name=W08|steps=20|request_global=[GlobalVariable < (FE000805)>]|rt=55");
    if (/^DumpPapyrusStacks$/i.test(l)) P("Dumping stacks (fake): 0 stacks");
  }
};
const savesDir = path.join(dev, "MO2", "profiles", prof, "saves");
const game = path.join(dev, "Stock Game");

U(`SKTR|W08|${mode}|start|via=${bat[0].startsWith("load") ? "load" : "coc"}|version=1.16.244.0|rt=50`);
U(`SKTR|W08|${mode}|loaded|3d=TRUE|waited=0.5|cell=[Cell <${mode === "W" ? bat[0].split(" ")[1] : "QASmoke"} (0000ABCD)>]|loc=None`);
if (mode === "MAIN") {
  echoLines(bat);
  if (bat.includes("save SkTr_WP008_Scratch")) { mkdirSync(savesDir, { recursive: true }); writeFileSync(path.join(savesDir, "SkTr_WP008_Scratch.sfs"), "fake save"); }
  if (ini.some((x) => /bEnableProfiling=1/.test(x))) { mkdirSync(path.join(logs, "Profiling"), { recursive: true }); writeFileSync(path.join(logs, "Profiling", "Script_SkTrProto_W08Main.0.log"), "fake profile\n"); }
  P("SKTR|W08|PROF|started|script=SkTrProto:W08Main|rt=51");
  const v = { credits: 5111, level: 7, cw: 157, hour: 10.1, days: 30.42, ts: 300, precoc: 0, post: 1 };
  snap("MAIN", "init", v);
  snap("MAIN", "settled", v);
  T("console-timescale", 30.42, 30.4547, 0.833, 1, "timescale_read=300 real_s=10 implied_timescale=300");
  T("papyrus-gamehour", 30.46, 30.5434, 2, 1);
  T("passtime-ontimer", 30.55, 30.6334, 2, 1, "called=1");
  T("passtime-direct", 30.64, 30.7234, 2, 1);
  seq(20, 1);
  snap("MAIN", "end", v);
  U("SKTR|W08|SHOT|main-end");
  await sleep(1500);
  P("SKTR|W08|PROF|stopped|script=SkTrProto:W08Main|waited=40|rt=95");
  U("SKTR|DONE|W08-MAIN|fail=0|loads=0");
  U("SKTR|W08|time|bed-script|activating|bed=[ObjectReference < (FF000B01)>]|base=[Furniture <FixtureBedSingle01 (000A0002)>]|gametime=30.73");
  U("SKTR|W08|SHOT|bed-after-activate");
  await sleep(1500);
} else if (mode === "W") {
  const tag = bat[0].includes("Lodge") ? "W1" : "W2";
  const dl = tag === "W1" ? 50 : 46;
  snap("W", "init", base);
  snap("W", "settled", base);
  P(`SKTR|FH12|${tag}-before|game_days=0.4|local=10.0|dayLength=${dl}|cell=[Cell <x>]|loc=[Location <y>]|real=60`);
  P(`SKTR|FH12|${tag}-after|game_days=${0.4 + 1 / 24}|local=${10 + 24 / dl}|dayLength=${dl}|cell=[Cell <x>]|loc=[Location <y>]|real=62`);
  P(`SKTR|W08|RATIO|tag=${tag}|cell=[Cell <x>]|loc=[Location <y>]|method=papyrus-gamehour|hours_set=1|universal_h=1`);
  U("SKTR|W08|W|ratio-done=1|waited=8");
  snap("W", "end", base);
  U("SKTR|W08|SHOT|wait-place");
  await sleep(1500);
  U("SKTR|DONE|W08-W|fail=0|loads=0");
} else if (mode === "LOAD") {
  echoLines(bat.slice(1));
  snap("LOAD", "init", { ...base, credits: 222, post: 2 });
  snap("LOAD", "settled", { ...base, credits: 222, post: 2 });
  seq(50, 1);
  snap("LOAD", "end", { ...base, credits: 222, post: 2 });
  U("SKTR|W08|SHOT|load-end");
  await sleep(1500);
  U("SKTR|DONE|W08-LOAD|fail=0|loads=1");
} else {
  snap("C", "init", base);
  snap("C", "settled", base);
  snap("C", "before-visit", base);
  U("SKTR|W08|C|npc|ref=[Actor < (FF00A1B2)>]|credits=0");
  U("SKTR|W08|C|READY1|hour=8.000000|days=0.3333|gametime=0.3333|npc=[Actor < (FF00A1B2)>]");
  const wait = async (f) => { for (let i = 0; i < 200 && !existsSync(f); i++) await sleep(100); return existsSync(f) ? readFileSync(f, "utf8").split(/\r?\n/).filter(Boolean) : null; };
  const c1 = await wait(path.join(game, "sktr_W08-C1.txt"));
  if (c1) {
    echoLines(c1);
    if (c1.includes("save SkTr_WP008_Scratch")) { mkdirSync(savesDir, { recursive: true }); writeFileSync(path.join(savesDir, "SkTr_WP008_Scratch.sfs"), "fake save from C"); }
    snap("C", "after-visit-1", { ...base, credits: 111, level: 9, cw: 157, hour: 11 });
    U("SKTR|W08|C|npc-after|ref=[Actor < (FF00A1B2)>]|credits=5000");
    T("console-gamehour", 0.3333, 0.4583, 3, 1, "set GameHour to <hour+3> in console visit 1");
    U("SKTR|W08|C|READY2|days=0.4583|gametime=0.4583");
    const c2 = await wait(path.join(game, "sktr_W08-C2.txt"));
    if (c2) T("console-gamedays", 0.4583, 1.4583, 24, 1, "set GameDaysPassed to <days+1> in console visit 2");
    snap("C", "after-visit-2", base);
    U("SKTR|W08|C|READY3|waitmenu|gametime=1.4583");
    U("SKTR|W08|time|waitmenu-stephen|NOTRUN|no wait within 180 s");
    snap("C", "end", base);
    U("SKTR|W08|SHOT|console-end");
    await sleep(1500);
    U("SKTR|DONE|W08-C|fail=0|loads=0");
  }
}
mkdirSync(out, { recursive: true });
writeFileSync(path.join(out, `${userLog}.user.log`), readFileSync(ul));
writeFileSync(path.join(out, "exit.txt"), `bat=${bat.join(" | ")}\nEXIT_REASON=${mode === "MAIN" ? "KILLED_AFTER_DONE" : "SELF"}\n`);
process.exit(mode === "MAIN" ? 7 : 0);
