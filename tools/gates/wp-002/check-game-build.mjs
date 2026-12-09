// WP-002 clause (added 2026-12-09, D220): "the game build is recorded as the milestone pin (N9)".
// Evidence: game-build.txt (KV: starfield_exe, file_version, milestone, recorded_utc), tool-versions.json. The
// build must be the dev copy's Starfield.exe, at or above the §2.11 Starfield target (parsed from
// pins-2.11.md), equal to the Starfield entry in tool-versions.json, and pinned for a named milestone (M0..M4).
//   node tools/gates/wp-002/check-game-build.mjs [--evidence DIR] [--must-flag CODE]     prints GAME BUILD PINNED
import path from "node:path";
import { cmpVersion, need, parseVersion, pinRows, run, stockGame, toolByName, winKey } from "./lib.mjs";

run("GAME BUILD PINNED", ({ ev, flag }) => {
  const kv = ev.kv("game-build.txt");
  if (!need(kv, ["starfield_exe", "file_version", "milestone", "recorded_utc"], "game-build.txt", flag)) return;
  if (winKey(kv.starfield_exe) !== winKey(path.win32.join(stockGame(), "Starfield.exe"))) flag("E_PATH", `${kv.starfield_exe} is not the dev copy's Starfield.exe`);
  if (!/^M[0-4]$/.test(kv.milestone)) flag("E_MILESTONE", `milestone "${kv.milestone}" is not M0..M4`);
  const v = parseVersion(kv.file_version);
  if (!v || v.length < 3) return flag("E_VERSION", `file_version "${kv.file_version}" is not a file version`);
  const min = parseVersion(pinRows().find((r) => r.tool === "Starfield (dev copy)")?.target);
  if (!min) throw new Error("pins-2.11.md: Starfield target has no version");
  if (cmpVersion(v, min, min.length) < 0) flag("E_TARGET", `game build ${kv.file_version} is older than the §2.11 target ${min.join(".")}`);
  const t = toolByName(ev, /^starfield/i);
  if (!t || t.version !== kv.file_version) flag("E_MISMATCH", `tool-versions.json records Starfield ${t?.version}, game-build.txt ${kv.file_version}`);
});
