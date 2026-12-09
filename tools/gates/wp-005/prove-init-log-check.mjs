// leaf-prep-b1.1 G11: the draft PC gate check-init-log.mjs passes a good scenario log and fails three bad ones.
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

const tmp = tmpDir();
try {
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
