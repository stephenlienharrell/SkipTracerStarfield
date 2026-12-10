// leaf-wp-005.1: check-sessions.mjs passes a good evidence set and fails each bad one (fixtures written to a temp
// folder in the shape wp005_runs.py writes: runs.json, sessions/<id>/SkTr_Harness005.user.log and papyrus.log, with
// retail "[hh:mm:ss]" timestamps and the case folding seen on bor).
import path from "node:path";
import { node, tmpDir, rmTree, writeText, finish, fromRoot } from "./lib.mjs";

const gate = fromRoot("tools", "gates", "wp-005", "check-sessions.mjs");
const failures = [];
function evidence(dir, sessions) {
  const runs = { format: "sktr-wp005-runs/1", sessions: {} };
  for (const s of sessions) {
    runs.sessions[s.id] = { exit: s.exit ?? 0, mode: s.mode };
    const d = path.join(dir, "sessions", s.id);
    const start = `SKTR|H005|START session=${s.startId ?? s.id} mode=${s.mode} when=load save= method=byname`;
    const user = [`[10:00:01] ${start}`, "[10:00:05] SKTR|H005|3d|PASS waited=0.5", ...(s.userExtra || []),
      s.noDone ? "" : `[10:00:40] SKTR|DONE|H005|mode=${s.mode} when=load pass=4 fail=${s.failCount ?? 0}`];
    writeText(path.join(d, "SkTr_Harness005.user.log"), user.join("\r\n") + "\r\n");
    if (!s.noPapyrus) writeText(path.join(d, "papyrus.log"), ["[10:00:00] Papyrus log opened (PC-64)",
      `[10:00:01] SkTr_Harness005 ${s.papStart ?? start}`, ...(s.papExtra || [])].join("\r\n") + "\r\n");
  }
  writeText(path.join(dir, "runs.json"), JSON.stringify(runs));
}
const tmp = tmpDir();
const cases = [
  ["good", [{ id: "shot", mode: "SHOT", papExtra: ["[10:00:02] [CORE] Debug Message Shown On Load"] }, { id: "quitb", mode: "CHECK_SETDEBUG_SAVE" }],
    ["--expect", "shot:\\[core\\] debug message shown on load", "--absent", "quitb:\\[core\\] debug message shown on load", "--mode", "shot:SHOT"], true],
  ["exit-nonzero", [{ id: "shot", mode: "SHOT", exit: 8 }], [], false],
  ["fail-line", [{ id: "shot", mode: "SHOT", userExtra: ["[10:00:06] SKTR|H005|core-ready|FAIL waited=300"] }], [], false],
  ["fail-count", [{ id: "shot", mode: "SHOT", failCount: 1 }], [], false],
  ["no-done", [{ id: "shot", mode: "SHOT", noDone: true }], [], false],
  ["no-papyrus", [{ id: "shot", mode: "SHOT", noPapyrus: true }], [], false],
  ["old-papyrus", [{ id: "shot", mode: "SHOT", papStart: "SKTR|H005|START session=reload4 mode=CHECK" }], [], false],
  ["wrong-session", [{ id: "shot", mode: "SHOT", startId: "reload1" }], [], false],
  ["wrong-mode", [{ id: "shot", mode: "CHECK" }], ["--mode", "shot:SHOT"], false],
  ["expect-missing", [{ id: "shot", mode: "SHOT" }], ["--expect", "shot:debug message shown on load"], false],
  ["absent-present", [{ id: "quitb", mode: "CHECK", papExtra: ["[10:00:02] [Core] debug message shown on load"] }], ["--absent", "quitb:debug message shown on load"], false],
];
try {
  for (const [name, sessions, extra, pass] of cases) {
    const d = path.join(tmp, name);
    evidence(d, sessions);
    const r = node([gate, "--evidence", d, "--sessions", sessions.map((s) => s.id).join(","), ...extra]);
    const passed = r.code === 0 && /SESSIONS OK/.test(r.out);
    console.log(`${name}: ${passed ? "pass" : "fail"} (want ${pass ? "pass" : "fail"})`);
    if (passed !== pass) failures.push(`${name} should ${pass ? "pass" : "fail"}: ${r.all.trim()}`);
  }
} finally { rmTree(tmp); }
finish(failures, "SESSIONS CHECK PROVEN");
