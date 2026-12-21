#!/usr/bin/env node
// WP-023: the throwaway test plugin builds from its committed spec with the frozen lock (tools/records, no game data),
// the INFO patches of the G-26b reference variants apply (tests/gates/WP-023/bor/wp023_esm.py), the patched bytes hold
// every DNAM/TROI/strip and every WEM File number of proto/voice-files.csv, every NPC INFO names its speaker (ANAM), the
// harness mode Global can be set in a copy (what a session does), and Mutagen still reads the patched file.
// Nothing is written into the repo: the plugin goes to a temp folder and is deleted (never committed, MASTER-PLAN 1.1 rule 4).
//   [--control]  positive control: the unpatched build must be flagged for E_NO_DNAM, E_NO_TROI, E_RESPONSE_LEFT and
//                E_NO_HEIGHT (the speaker NPCs keep the generator's 0.0 height until patched; bor b17: no Traits from the template)
// Prints PROTO PLUGIN OK records=<n> (or PROTO CONTROL FLAGGED).
import path from "node:path";
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, copyFileSync } from "node:fs";
import { REPO_ROOT, fromRoot, parseArgs, finish, tmpDir, rmTree, python } from "./lib.mjs";

const { flags } = parseArgs();
const PY = python();
const ESM = fromRoot("tests/gates/WP-023/bor/wp023_esm.py");
const CONFIG = fromRoot("tests/gates/WP-023/bor/proto/records.config.json");
const PLUGIN = "SkTr_Proto_WP023.esm";
const tmp = tmpDir("sktr-wp023-");
const fails = [], notes = [];
const py = (args) => {
  const r = spawnSync(PY[0], [...PY.slice(1), "-X", "utf8", ...args], { encoding: "utf8", cwd: REPO_ROOT, maxBuffer: 64 << 20 });
  return { code: r.status, out: (r.stdout || "") + (r.stderr || "") + (r.error ? r.error.message : "") };
};
const last = (s, n = 6) => s.trim().split(/\r?\n/).slice(-n).join(" | ");
try {
  const out = path.join(tmp, "out");
  const b = py([fromRoot("tools/records/sktr_records.py"), "--config", CONFIG, "build", "--frozen", "--out", out, "--data", "none"]);
  const built = path.join(out, PLUGIN);
  if (b.code !== 0 || !existsSync(built) || !/BUILD OK/.test(b.out)) throw new Error("generator build failed: " + last(b.out, 12));
  const recs = (/records=(\d+)/.exec(b.out) || [])[1];
  notes.push("build: " + (b.out.split(/\r?\n/).find((l) => /BUILD OK/.test(l)) || "").trim());
  if (/lockChanged=true/.test(b.out)) fails.push("the frozen build changed the lock");
  if (flags["--control"]) {
    const v = py([ESM, "verify", "--plugin", built, "--must-flag", "E_NO_DNAM,E_NO_TROI,E_RESPONSE_LEFT,E_NO_HEIGHT"]);
    notes.push(...v.out.trim().split(/\r?\n/).filter((l) => /^E_/.test(l)).slice(0, 6));
    if (v.code !== 0 || !/PATCH CONTROL FLAGGED/.test(v.out)) fails.push("unpatched build not flagged: " + last(v.out));
    finish(fails, "PROTO CONTROL FLAGGED", notes);
  } else {
    const patched = path.join(tmp, "patched", PLUGIN);
    const p = py([ESM, "patch", "--in", built, "--out", patched]);
    if (p.code !== 0) throw new Error("patch failed: " + last(p.out));
    notes.push(p.out.trim());
    const v = py([ESM, "verify", "--plugin", patched]);
    if (v.code !== 0 || !/PATCHED PLUGIN OK/.test(v.out)) fails.push("patched plugin check: " + last(v.out, 20));
    else notes.push(v.out.trim());
    // the session mode (b16 finding 6): wp023_voice.py run writes it into the deployed plugin's Global; prove the
    // patched build holds the Global and that a copy takes mode 1 and reads back
    const mcopy = path.join(tmp, "mode", PLUGIN);
    mkdirSync(path.dirname(mcopy), { recursive: true });
    copyFileSync(patched, mcopy);
    const ms = py([ESM, "setmode", "--plugin", mcopy, "--value", "1"]);
    if (ms.code !== 0 || !/MODE SET 7\.0 -> 1\.0/.test(ms.out)) fails.push("the mode Global could not be set in a copy: " + last(ms.out));
    else notes.push(ms.out.trim());
    const planFile = existsSync(path.join(out, "plan.json")) ? path.join(out, "plan.json") : null;
    if (!planFile) fails.push("the build wrote no plan.json for the Mutagen read-back");
    else {
      const d = py([fromRoot("tools/records/sktr_records.py"), "--config", CONFIG, "dump", "--plugin", patched, "--out", path.join(tmp, "dump.json"), "--plan", planFile, "--data", "none"]);
      if (d.code !== 0 || !/DUMP OK/.test(d.out)) fails.push("Mutagen could not read the patched plugin: " + last(d.out));
      else notes.push("mutagen: " + (d.out.split(/\r?\n/).find((l) => /DUMP OK/.test(l)) || "").trim());
    }
    finish(fails, `PROTO PLUGIN OK records=${recs || "?"}`, notes);
  }
} catch (e) {
  finish([String(e.message || e)], "PROTO PLUGIN OK", notes);
} finally {
  rmTree(tmp);
}
