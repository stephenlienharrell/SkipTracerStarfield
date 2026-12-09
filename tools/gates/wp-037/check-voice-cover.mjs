// leaf-wp-037.1:G19. sktr_voice_cover.py counts a voiced line as fired only from SKTR|SAY|<line ID> or from
// SKTR|SCENE|<scene>|<phase> joined to line IDs through the voice manifest (a line ID in any other log line does
// not count), and checks that each lip file exists and is newer than its WAV.
import path from "node:path";
import { utimesSync, rmSync } from "node:fs";
import { py, tool, tmpDir, rmTree, writeText, readText, finish, positional, REPO_ROOT } from "./lib.mjs";

const dir = path.resolve(REPO_ROOT, positional()[0] || "tests/gates/WP-037/fixtures/voice");
const spec = JSON.parse(readText(path.join(dir, "expected.json")));
const failures = [];
const expect = (c, m) => { if (!c) failures.push(m); };
const tmp = tmpDir();
try {
  const rows = readText(path.join(dir, "manifest.csv")).split(/\r?\n/).filter(Boolean).slice(1).map((l) => l.split(","));
  const now = Date.now() / 1000;
  for (const r of rows) {
    const wav = path.join(tmp, r[4]), lip = path.join(tmp, r[5]);
    writeText(wav, "RIFF"); writeText(lip, "lip");
    utimesSync(wav, now - 100, now - 100); utimesSync(lip, now - 50, now - 50);
  }
  utimesSync(path.join(tmp, "lip", "MER-a5.ffxanim"), now - 200, now - 200);
  rmSync(path.join(tmp, "lip", "MER-d1.ffxanim"));
  const out = path.join(tmp, "cover.csv");
  const args = [tool("sktr_voice_cover.py"), "--manifest", path.join(dir, "manifest.csv"), "--log", path.join(dir, "session.log"), "--asset-root", tmp];
  let r = py([...args, "--out", out]);
  expect(r.code === 0 && /VOICE-COVER voiced=7 fired=3 not_fired=4 lip_problems=2/.test(r.out), "summary line: " + r.all);
  const got = {};
  for (const l of readText(out).split(/\r?\n/).filter(Boolean).slice(1)) { const [id, fired, via, lip] = l.split(","); got[id] = { fired, via, lip }; }
  for (const [id, via] of Object.entries(spec.fired)) expect(got[id] && got[id].fired === "yes" && got[id].via === via, id + " must be fired via " + via + ": " + JSON.stringify(got[id]));
  for (const id of spec.notFired) expect(got[id] && got[id].fired === "no", id + " must not be fired: " + JSON.stringify(got[id]));
  for (const [id, lip] of Object.entries(spec.lip)) expect(got[id] && got[id].lip === lip, id + " lip must be " + lip + ": " + JSON.stringify(got[id]));
  r = py([...args, "--require-all"]);
  expect(r.code === 1, "--require-all must fail while lines are unfired or lips bad: " + r.code);
} finally { rmTree(tmp); }
finish(failures, "VOICE COVER OK");
