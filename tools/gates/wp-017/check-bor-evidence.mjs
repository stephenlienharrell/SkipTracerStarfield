#!/usr/bin/env node
// WP-017 leaf-wp-017.2: decides the bor evidence that tests/gates/WP-017/bor/wp017_runs.py writes into
// tests/gates/WP-017/evidence/ (the session logs themselves are decided by check-session.mjs).
//   --sources   sources.json: every file of the G-35 hash table was found in the CK's extracted sources and hashes
//               (LF) as the table says (the installed game's scripts are the ones the summary read)  -> "SOURCES MATCH files=<n>"
//   --build     build-a/b.json exit 0 with a hash; build-a/b.txt BUILD OK, two VERIFY OK, HEADER OK, ESM OK with
//               own == records; the Mutagen read-backs readback-a/b.json pass the check-proto rules (proto-lib.mjs,
//               read-back mode; on bor the poster-script property rule is the cloud's G2)  -> "BUILD EVIDENCE OK A=<n> B=<n> readback=clean"
//   --compile   compile.json exit 0, release_flag false, a .pex hash; compile.txt has no -release/-final -> "COMPILE EVIDENCE OK"
//   --deploy    deploy.json: both plugins and the .pex in SkTr-Proto017 with the hashes build/compile recorded, no
//               prototype plugin listed in plugins.txt before                                       -> "DEPLOY EVIDENCE OK files=3"
//   --xedit     headergate.txt (SF1Edit): both prototype plugins with masters exactly Starfield.esm,SFBGS003.esm,
//               RECORDS == OWN, OVERRIDES=0, HITME=0, OUTOFRANGE=0, own IDs inside 001300-0013FF, SMQN 4 / 2; xedit-console.txt EXIT=0 and
//               MODLIST_RESTORED=True                                                   -> "XEDIT EVIDENCE OK overrides=0 smqn=4,2"
//   --session s1|s2|s3  run.json exit 0 and order; session-<s>/exit.txt EXIT_REASON=SELF, restore_ok=yes,
//               overwrite_after=EMPTY; s1: every SHOT captured (shots_ok == 4) and the save written
//               -> "SESSION EVIDENCE OK <s> exit=SELF restore=yes [shots=4 save=yes]"
//   --dir <folder>  another evidence folder (the fixtures)
//   --controls  every mode passes on tests/gates/WP-017/fixtures/bor-evidence/good and each entry of
//               fixtures/bor-evidence-mutations.json (one edit of one good file) is flagged in exactly its mode
import path from "node:path";
import { readFileSync, writeFileSync, mkdirSync, readdirSync, copyFileSync, existsSync, statSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { readText, fromRoot, opt, has, finish, loadJson, lf, rp, tmpDir, rmTree, HARNESS_PSC, CHILDREN, G35_DOC } from "./lib.mjs";
import { judgeProto } from "./proto-lib.mjs";

const MODES = ["sources", "build", "compile", "deploy", "xedit", "s1", "s2", "s3"];
const PLUG = { a: "SkTr_Proto_WP017.esm", b: "SkTr_Proto_WP017b.esm" };

export function judgeMode(dir, mode) {
  const f = [];
  const P = (n) => path.join(dir, ...n.split("/"));
  const J = (n) => { try { return JSON.parse(readFileSync(P(n), "utf8")); } catch { f.push(`${n} missing or not JSON`); return null; } };
  const TX = (n) => { try { return lf(readFileSync(P(n), "utf8")); } catch { f.push(`${n} missing`); return ""; } };
  let token = "";
  if (mode === "sources") {
    const s = J("sources.json");
    const table = [...lf(readText(rp(G35_DOC))).matchAll(/^\| `([^`]+\.psc)` \| `([0-9a-f]{64})` \|$/gm)];
    if (s) for (const [, file, sha] of table) {
      const got = (s.files || {})[file];
      if (got !== sha) f.push(`${file}: ${got === "MISSING" ? "not found in the CK sources" : got ? "hash differs (another game version)" : "not hashed"}`);
    }
    token = `SOURCES MATCH files=${table.length}`;
  } else if (mode === "build") {
    const n = {};
    const rb = {};
    for (const w of ["a", "b"]) {
      const j = J(`build-${w}.json`);
      if (j && (j.exit !== 0 || !/^[0-9a-f]{64}$/.test(j.sha256 || "") || j.esm !== PLUG[w])) f.push(`build-${w}.json: exit=${j.exit} esm=${j.esm} sha256=${j.sha256}`);
      const t = TX(`build-${w}.txt`);
      if (!/^BUILD OK /m.test(t) || (t.match(/^VERIFY OK /gm) || []).length < 2 || !/^HEADER OK /m.test(t)) f.push(`build-${w}.txt lacks BUILD OK, two VERIFY OK, HEADER OK`);
      const e = /^ESM OK .* records=(\d+) own=(\d+) /m.exec(t);
      if (!e || e[1] !== e[2]) f.push(`build-${w}.txt: ESM records/own ${e ? e[1] + "/" + e[2] : "missing"} (overrides)`);
      n[w] = e ? e[1] : "?";
      rb[w] = J(`readback-${w}.json`);
    }
    if (rb.a && rb.b) {
      const j = judgeProto(rb.a, rb.b, lf(readText(rp(HARNESS_PSC))), null, loadJson(CHILDREN), { readback: true, posterOptional: true });
      for (const [c, x] of j.findings) f.push(`read-back ${c} ${x}`);
    }
    token = `BUILD EVIDENCE OK A=${n.a} B=${n.b} readback=clean`;
  } else if (mode === "compile") {
    const j = J("compile.json");
    if (j && (j.exit !== 0 || j.release_flag !== false || !/^[0-9a-f]{64}$/.test(j.pex || "") || j.script !== "SkTr_Proto017.psc")) f.push(`compile.json: exit=${j.exit} release_flag=${j.release_flag} pex=${j.pex}`);
    const t = TX("compile.txt");
    if (/(^|\s)-(release|final)\b/i.test(t.split("\n")[0] || "")) f.push("compile.txt: the command has -release or -final");
    token = "COMPILE EVIDENCE OK";
  } else if (mode === "deploy") {
    const d = J("deploy.json"), ba = J("build-a.json"), bb = J("build-b.json"), c = J("compile.json");
    if (d && ba && bb && c) {
      const want = { [`SkTr-Proto017/${PLUG.a}`]: ba.sha256, [`SkTr-Proto017/${PLUG.b}`]: bb.sha256, "SkTr-Proto017/Scripts/SkTr_Proto017.pex": c.pex };
      for (const [k, v] of Object.entries(want)) if ((d.files || {})[k] !== v) f.push(`deploy.json: ${k} is not the built file`);
      if (Object.keys(d.files || {}).length !== 3) f.push(`deploy.json lists ${Object.keys(d.files || {}).length} files, want 3`);
      if ((d.plugins_listed_before || []).length) f.push("a prototype plugin was listed in plugins.txt before the deploy");
    }
    token = "DEPLOY EVIDENCE OK files=3";
  } else if (mode === "xedit") {
    const t = TX("headergate.txt");
    const c = TX("xedit-console.txt");
    if (!/^EXIT=0$/m.test(c) || !/^MODLIST_RESTORED=True$/m.test(c)) f.push("xedit-console.txt: SF1Edit exit not 0 or modlist.txt not restored");
    const sm = {};
    for (const [w, want] of [["a", 4], ["b", 2]]) {
      const blk = (t.split(/^FILE=/m).find((b) => b.startsWith(PLUG[w] + "\n")) || "");
      if (!blk) { f.push(`headergate.txt has no block for ${PLUG[w]}`); continue; }
      if (!/^MASTERS=Starfield\.esm,SFBGS003\.esm$/im.test(blk)) f.push(`${PLUG[w]}: masters are not exactly Starfield.esm,SFBGS003.esm`);
      const m = /^COUNTS RECORDS=(\d+) OWN=(\d+) OVERRIDES=(\d+) HITME=(\d+) OUTOFRANGE=(\d+)/m.exec(blk);
      if (!m || m[1] !== m[2] || m[3] !== "0" || m[4] !== "0" || m[5] !== "0") f.push(`${PLUG[w]}: ${m ? m[0] : "no COUNTS line"}`);
      const ob = /MINOBJ=([0-9A-F]{6}) MAXOBJ=([0-9A-F]{6})/.exec(blk);
      if (!ob || parseInt(ob[1], 16) < 0x1300 || parseInt(ob[2], 16) > 0x13ff || parseInt(ob[1], 16) > parseInt(ob[2], 16))
        f.push(`${PLUG[w]}: own object IDs ${ob ? ob[1] + "-" + ob[2] : "missing"} are not inside WP-017's block 001300-0013FF`);
      sm[w] = Number((/^SIG SMQN (\d+)$/m.exec(blk) || [])[1]);
      if (sm[w] !== want) f.push(`${PLUG[w]}: SMQN ${sm[w]}, want ${want}`);
      if (/^OVERRIDE /m.test(blk)) f.push(`${PLUG[w]}: OVERRIDE line(s)`);
    }
    token = `XEDIT EVIDENCE OK overrides=0 smqn=${sm.a},${sm.b}`;
  } else if (/^s[123]$/.test(mode)) {
    const r = J(`session-${mode}/run.json`);
    const ex = TX(`session-${mode}/exit.txt`);
    const want = mode === "s3" ? [PLUG.b, PLUG.a] : [PLUG.a, PLUG.b];
    if (r && (r.exit !== 0 || (r.order || []).join() !== want.join())) f.push(`run.json: exit=${r.exit} order=${(r.order || []).join(",")}`);
    if (!/^EXIT_REASON=SELF$/m.test(ex)) f.push("exit.txt: the game did not quit by itself after DONE");
    if (!/^restore_ok=yes$/m.test(ex)) f.push("exit.txt: the profile/AppData restore is not ok");
    if (!/^overwrite_after=EMPTY$/m.test(ex)) f.push("exit.txt: MO2 overwrite not empty after the session");
    if (mode === "s1" && r) {
      if (r.shots_ok !== 4) f.push(`window captures ok=${r.shots_ok}, want 4`);
      if (r.save_written !== true) f.push("the save SkTr_WP017_S1 was not written");
    }
    token = `SESSION EVIDENCE OK ${mode} exit=SELF restore=yes` + (mode === "s1" ? " shots=4 save=yes" : "");
  } else f.push(`unknown mode ${mode}`);
  return { findings: f, token };
}

function copyTree(src, dst) {
  mkdirSync(dst, { recursive: true });
  for (const n of readdirSync(src)) {
    const p = path.join(src, n);
    if (statSync(p).isDirectory()) copyTree(p, path.join(dst, n)); else copyFileSync(p, path.join(dst, n));
  }
}

const GOOD = fromRoot("tests", "gates", "WP-017", "fixtures", "bor-evidence", "good");
if (has("--controls")) {
  const fails = [];
  const out = [];
  for (const m of MODES) { const r = judgeMode(GOOD, m); if (r.findings.length) fails.push(`good ${m}: ${r.findings.join("; ")}`); }
  out.push("good=pass");
  for (const m of loadJson("tests/gates/WP-017/fixtures/bor-evidence-mutations.json").mutations) {
    const d = tmpDir("sktr-wp017-ev-");
    try {
      copyTree(GOOD, d);
      const file = path.join(d, ...m.file.split("/"));
      const t = readFileSync(file, "utf8");
      if (!t.includes(m.find)) { fails.push(`${m.id}: text not in ${m.file}`); continue; }
      writeFileSync(file, t.replace(m.find, m.replace));
      const flagged = MODES.filter((x) => judgeMode(d, x).findings.length);
      const ok = flagged.join() === m.mode;
      out.push(`${m.id}=${ok ? m.mode : "[" + flagged.join(",") + "]"}`);
      if (!ok) fails.push(`${m.id}: flagged in [${flagged.join(",")}], want exactly ${m.mode}`);
    } finally { rmTree(d); }
  }
  finish(fails, "BOR EVIDENCE CONTROLS " + out.join(" "));
} else {
  const dir = path.resolve(opt("--dir", fromRoot("tests", "gates", "WP-017", "evidence")));
  const mode = MODES.find((m) => has("--" + m)) || (has("--session") ? opt("--session") : null);
  if (!mode) finish(["give one mode: --sources --build --compile --deploy --xedit --session s1|s2|s3"], "");
  else { const r = judgeMode(dir, mode); finish(r.findings, r.token); }
}
