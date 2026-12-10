// leaf-wp-005.1 (was leaf-prep-b1.1 G11): the PC gate check-init-log.mjs passes good scenario logs and fails bad ones,
// in both timestamp forms (retail "[hh:mm:ss] text" and the older date form), with case folded the way the Papyrus
// string table folds it, per check (--only) and per log (--per-log-loads).
// The fixture lines are rendered from the drafts themselves: SkTr:Log.Info's format with the literals SkTr:CoreQuest logs
// ("init SkTr_Core", "init " + ManagerName(i), the version-check text), so a format change in the scripts shows here.
import path from "node:path";
import { node, tmpDir, rmTree, writeText, logFile, finish, readText, blocks, SRC_SKTR, fromRoot } from "./lib.mjs";
import { evalExpr } from "../wp-006/sktr-render.mjs";

const failures = [];
const logPsc = readText(path.join(SRC_SKTR, "Log.psc"));
const infoExpr = (() => {
  const b = blocks(logPsc).find((x) => x.name === "Info");
  const l = b.body.find((x) => /Debug\.Trace\(/.test(x.code));
  return l.code.match(/Debug\.Trace\((.*)\)\s*$/)[1];
})();
const info = (tag, text) => evalExpr(infoExpr, { asTag: tag, asText: text });
const core = readText(path.join(SRC_SKTR, "CoreQuest.psc"));
const names = [...core.matchAll(/aiIndex == (\d+)\s*\r?\n\s*Return "([^"]+)"/g)].map((m) => m[2]);
const coreInit = (core.match(/Log\.Info\("Core", "(init SkTr_Core)"\)/) || [])[1];
const initPrefix = (core.match(/Log\.Info\("Core", "(init )" \+ ManagerName\(i\)\)/) || [])[1];
if (!coreInit || !initPrefix || names.length !== 10) { console.error("FAIL: cannot read the init literals from CoreQuest.psc"); process.exit(1); }
const versionLoad = info("Core", "version check when=load data=1 target=1 plugin=1 action=none");

const good = [info("Core", coreInit), info("Core", "waiting for the player's home ship before init"), ...names.map((n) => info("Core", initPrefix + n)),
  info("Core", "all systems initialised"), info("Core", "version check when=init data=0 target=1 plugin=1 action=migrated"),
  ...Array(5).fill(versionLoad)];
const dup = [...good, info("Core", initPrefix + names[3])];
const missing = good.filter((l) => !l.endsWith(" " + names[6]));
const swapped = good.slice();
const a = swapped.indexOf(info("Core", initPrefix + names[1])), b = swapped.indexOf(info("Core", initPrefix + names[2]));
[swapped[a], swapped[b]] = [swapped[b], swapped[a]];
const migratedOnLoad = good.map((l) => (l === versionLoad ? versionLoad.replace("action=none", "action=migrated") : l));

// Retail Starfield form "[hh:mm:ss] text" (PROVEN on bor, run 141.5).
const retail = (lines) => ["[22:20:10] Papyrus log opened (PC-64)", ...lines.map((t, i) => `[22:20:${String(11 + (i % 40)).padStart(2, "0")}] ${t}`)].join("\r\n") + "\r\n";
const gate = fromRoot("tools", "gates", "wp-005", "check-init-log.mjs");
const expect = (label, argsList, pass) => {
  const r = node([gate, ...argsList]);
  const passed = r.code === 0 && /INIT LOG OK/.test(r.out);
  console.log(`${label}: ${passed ? "pass" : "fail"} (want ${pass ? "pass" : "fail"})`);
  if (passed !== pass) failures.push(`${label} should ${pass ? "pass" : "fail"}: ${r.all}`);
};
const tmp = tmpDir();
try {
  // retail timestamps, case folded ("SkTr_Core" logged as "sktr_core"), still one scenario
  const folded = good.map((l) => l.replace("init SkTr_Core", "init sktr_core").replace("[Core]", "[CORE]"));
  writeText(path.join(tmp, "retail.log"), retail(folded));
  expect("retail-folded", ["--loads", "5", path.join(tmp, "retail.log")], true);
  writeText(path.join(tmp, "retail-dup.log"), retail([...folded, info("Core", initPrefix + names[3])]));
  expect("retail-duplicate", ["--loads", "5", path.join(tmp, "retail-dup.log")], false);
  // a stop line fails the count check
  writeText(path.join(tmp, "stopped.log"), retail([...good, info("Core", "forms missing (plugin and scripts out of step); systems stopped")]));
  expect("forms-missing", ["--only", "count", path.join(tmp, "stopped.log")], false);
  // --only: a log with a duplicate passes "order" alone and fails "count"; a swapped log passes "count" and fails "order"
  writeText(path.join(tmp, "only-dup.log"), retail(dup));
  expect("only-order-on-duplicate", ["--only", "order", path.join(tmp, "only-dup.log")], true);
  expect("only-count-on-duplicate", ["--only", "count", path.join(tmp, "only-dup.log")], false);
  writeText(path.join(tmp, "only-swap.log"), retail(swapped));
  expect("only-count-on-swapped", ["--only", "count", path.join(tmp, "only-swap.log")], true);
  expect("only-order-on-swapped", ["--only", "order", path.join(tmp, "only-swap.log")], false);
  // --per-log-loads: five reload logs with one load check each pass; one log with two fails; one with none fails
  const reloads = [1, 2, 3, 4, 5].map((k) => { const f = path.join(tmp, `reload${k}.log`); writeText(f, retail([versionLoad])); return f; });
  expect("per-log-five", ["--only", "loads", "--per-log-loads", "1", ...reloads], true);
  const two = path.join(tmp, "reload-two.log"); writeText(two, retail([versionLoad, versionLoad]));
  expect("per-log-two", ["--only", "loads", "--per-log-loads", "1", ...reloads.slice(0, 4), two], false);
  const none = path.join(tmp, "reload-none.log"); writeText(none, retail([info("Core", "systems resumed")]));
  expect("per-log-none", ["--only", "loads", "--per-log-loads", "1", ...reloads.slice(0, 4), none], false);
  const cases = [["good", good, true], ["duplicate", dup, false], ["missing", missing, false], ["out-of-order", swapped, false], ["load-did-something", migratedOnLoad, false]];
  // a quit-and-load scenario split over two logs must pass as one scenario
  const split = Math.floor(good.length / 2);
  writeText(path.join(tmp, "quit-a.log"), logFile(good.slice(0, split)));
  writeText(path.join(tmp, "quit-b.log"), logFile(good.slice(split)));
  let r = node([fromRoot("tools", "gates", "wp-005", "check-init-log.mjs"), "--loads", "5", path.join(tmp, "quit-a.log"), path.join(tmp, "quit-b.log")]);
  if (r.code !== 0 || !/INIT LOG OK/.test(r.out)) failures.push("two-log scenario should pass: " + r.all);
  for (const [name, lines, pass] of cases) {
    const f = path.join(tmp, name + ".log");
    writeText(f, logFile(lines));
    r = node([fromRoot("tools", "gates", "wp-005", "check-init-log.mjs"), "--loads", "5", f]);
    const passed = r.code === 0 && /INIT LOG OK/.test(r.out);
    console.log(`${name}: ${passed ? "pass" : "fail"} (want ${pass ? "pass" : "fail"})`);
    if (passed !== pass) failures.push(`${name} should ${pass ? "pass" : "fail"}: ${r.all}`);
  }
} finally { rmTree(tmp); }
finish(failures, "INIT LOG CHECK PROVEN");
