// plan/03 §3.3 (named there as a WP-002 gate): "with CKPE installed, `Starfield.exe` started from the dev copy loads
// no CKPE module (module list of the running process)". Absence check; control: fixtures/bad-ckpe-in-game.
// Evidence: starfield-modules.txt (one module FileName per line, from
// (Get-Process Starfield).Modules | ForEach-Object FileName, while the game runs from the dev copy), ckpe.md (files).
//   node tools/gates/wp-002/check-ckpe-not-in-game.mjs [--evidence DIR] [--must-flag CODE]   prints NO CKPE MODULE IN GAME
import path from "node:path";
import { run, stockGame, winKey, winNorm } from "./lib.mjs";

const W = path.win32;

run("NO CKPE MODULE IN GAME", ({ ev, flag }) => {
  const mods = ev.text("starfield-modules.txt").split("\n").map((l) => l.trim()).filter((l) => /^[A-Za-z]:\\/.test(l)).map(winNorm);
  const exe = mods.find((m) => /\\starfield\.exe$/i.test(m));
  if (!exe) return flag("E_MODULES", "starfield-modules.txt holds no Starfield.exe module: not the game's module list");
  if (winKey(exe) !== winKey(W.join(stockGame(), "Starfield.exe"))) flag("E_MODULES", `the listed game is ${exe}, not the dev copy`);
  if (mods.length < 20) flag("E_MODULES", `only ${mods.length} modules listed; a running Starfield.exe loads far more`);
  const files = new Set((ev.kv("ckpe.md").files ?? "").split(/\s*[,;]\s*/).filter(Boolean).map((f) => f.toLowerCase()));
  if (!files.size) flag("E_CKPE", "ckpe.md lists no CKPE files to look for");
  for (const m of mods) {
    const base = W.basename(m).toLowerCase();
    const inRoot = winKey(W.dirname(m)) === winKey(stockGame());
    if ((inRoot && files.has(base)) || /ckpe|creationkitplatformextended/i.test(base)) flag("E_CKPE_LOADED", `Starfield.exe loaded ${m}`);
  }
});
