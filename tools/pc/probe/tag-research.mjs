// WP-205: write the bor results into the bor copy of the research file.
// Adds "bor: <RESULT> (<probe>): <note>" to the Evidence cell of every §2 row a probe covers,
// and "[bor WP-205: <probe> <RESULT>, ...]" to every §4 check. Results are read from result.json,
// never typed by hand. Idempotent: an existing bor tag is replaced.
// usage: node tools/pc/probe/tag-research.mjs
import fs from "node:fs";
import path from "node:path";

const doc = "docs/parts/WP-205/text-only-alternatives.bor.md";
const ev = "tests/gates/WP-205/evidence";
const res = (p) => JSON.parse(fs.readFileSync(path.join(ev, p, "result.json"), "utf8").replace(/^﻿/, "")).result;
const ROWS = {
  "CK-02": ["P5", "Mutagen wrote QUST/MESG/NPC_/CELL/ACHR, Spriggit round trip byte-identical, SF1Edit read them, quest ran in game"],
  "CK-03": ["P6", "PapyrusCompiler from the shell with the flags file compiled the harness and a QF_ fragment"],
  "CK-04": ["P5", "Mutagen DIAL + INFO with WEM File 0x0031BBE8 written and found in game; scenes untested"],
  "CK-05": ["P5", "Mutagen TMLM terminal written, read by SF1Edit and found in game"],
  "CK-07": ["P4", "both navmesh switches accepted but never exited (killed at 305 s)"],
  "CK-09": ["P4", "-ExportFaceGenData ran and exited 0 but wrote no FaceGen files"],
  "CK-10": ["P8", "LipGenerator.exe wrote a .ffxanim headless; -CompileFaceFXAnims wrote nothing; in-game playback untested"],
  "CK-11": ["P5", "Mutagen wrote a medium master .esm directly (header Master, Medium)"],
  "CK-12": ["P11", "SF1Edit -script readback, exit 0, no input"],
  "GM-01": ["P2", "sStartingConsoleCommand=bat started the cell with no input; load of a save still queued (P2b)"],
  "GM-02": ["P2c", "Debug.ExecuteConsole did nothing in retail; use bat files"],
  "GM-03": ["P2", "harness PASS line in the user log, game quit by itself"],
  "GM-07": ["P2d", "GameHour +2 from Papyrus moved game time +2.0 h"],
  "GM-08": ["P3", "PrintWindow capture of the windowed game is a real frame (OCR not tried)"],
  "GM-09": ["P3", "PrintWindow capture of the windowed game is a real frame, no card"],
  "GM-12": ["P2", "Debug.QuitGame() quit the retail game"],
  "MO-01": ["P10", "packed install + load-order compare queued (needs PC free)"],
  "MO-02": ["P10", "file edits with MO2 closed used for every P2/P4 launch; compare queued"],
  "MO-03": ["P10", "run -e with MO2 closed started game and CK under the profile (P2, P4)"],
  "XE-01": ["P11", "-autoexit exited 0 in 28 s, -R log written, timeout wrapper not needed"],
  "WW-01": ["P7", "convert-external-source worked unregistered, 250 files, no cap"],
  "WW-02": ["P7", "1 and 250 WAVs converted; Vorbis mono 44100 Hz like vanilla"],
};
const SEC4 = { 1: ["P1"], 2: ["P4"], 3: ["P2", "P2d"], 4: ["P7"], 5: ["P8"], 6: ["P5"], 7: ["P5"], 8: ["P9"] };

const src = fs.readFileSync(doc, "utf8"); const eol = src.includes("\r\n") ? "\r\n" : "\n";
let lines = src.split(/\r?\n/);
lines = lines.map((l) => {
  for (const [id, [p, note]] of Object.entries(ROWS)) {
    if (!l.startsWith(`| ${id} |`)) continue;
    const cells = l.split("|");
    // cells: ["", " id ", " step ", " route ", " evidence ", " needs screen ", ""]
    cells[4] = " " + cells[4].trim().replace(/\s*\*\*bor: [^*]*\*\*/g, "") + ` **bor: ${res(p)} (${p}): ${note}** `;
    return cells.join("|");
  }
  return l;
});
let inSec4 = false;
lines = lines.map((l) => {
  if (/^## 4\./.test(l)) inSec4 = true; else if (/^## /.test(l)) inSec4 = false;
  const m = inSec4 && l.match(/^(\d+)\.\s/);
  if (!m || !SEC4[m[1]]) return l;
  const tag = `[bor WP-205: ${SEC4[m[1]].map((p) => `${p} ${res(p)}`).join(", ")}]`;
  return l.replace(/\s*\[bor WP-205:[^\]]*\]/, "") + " " + tag;
});
fs.writeFileSync(doc, lines.join(eol));
console.log("tagged", Object.keys(ROWS).length, "rows and", Object.keys(SEC4).length, "checks");
