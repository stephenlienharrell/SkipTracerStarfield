// WP-008 cloud gate: the throwaway harness scripts are safe to compile and run unattended.
//   node tools/gates/wp-008/check-papyrus.mjs [--psc-dir DIR] [--must-flag CODE]
// Checks (on code with comments removed):
//   E_PLACE     the harness lives under tests/gates/WP-008/bor/papyrus/ and no SkTrProto script is under scripts/
//   E_NAME      each file's ScriptName matches its path (SkTrProto/Echo.psc -> SkTrProto:Echo)
//   E_UI        no Debug.Notification, Debug.MessageBox or Debug.ExecuteConsole (a box stops an unattended run;
//               ExecuteConsole does nothing in retail, WP-205 P2c)
//   E_WAIT      no Utility.Wait (or other latent call listed below) inside a Global function: cgf-called globals
//               never resume after a wait (FH-9)
//   E_SIGNATURE SkTrProto:Echo has Run(String, String = "", String = "") Global and StartSeq(String, String = "20") Global,
//               the signatures the bats call with trailing arguments left out (TP-34)
// Control: fixtures/papyrus-bad-wait-global (E_WAIT).
// Prints PAPYRUS SAFE <n> scripts
import { existsSync } from "node:fs";
import path from "node:path";
import { GATE_DIR, REPO_ROOT, listFiles, readText, repoPath, run } from "./lib08.mjs";

const LATENT = /\b(Utility\.Wait|Utility\.WaitMenuPause|Wait\s*\(|WaitFor3DLoad|Quest\.Start|\.Start\s*\(\s*\))/i;

export function stripComments(text) {
  return text.replace(/\{[\s\S]*?\}/g, (m) => m.replace(/[^\n]/g, " ")).replace(/;[^\n]*/g, "");
}

run("PAPYRUS SAFE", ({ opt, flag }) => {
  const dir = repoPath(opt["psc-dir"] || path.join(GATE_DIR, "bor", "papyrus"));
  const files = listFiles(dir).filter((f) => /\.psc$/i.test(f));
  if (!files.length) flag("E_PLACE", `no .psc under ${path.relative(REPO_ROOT, dir)}`);
  if (!opt["psc-dir"]) {
    const shipped = listFiles(path.join(REPO_ROOT, "scripts")).filter((f) => /\.psc$/i.test(f) && /SkTrProto|ScriptName\s+SkTrProto/i.test(f + readText(f).slice(0, 300)));
    for (const f of shipped) flag("E_PLACE", `${path.relative(REPO_ROOT, f)}: a WP-008 throwaway script under scripts/`);
  }
  for (const f of files) {
    const rel = path.relative(dir, f).replace(/\\/g, "/");
    const code = stripComments(readText(f));
    const sn = /^\s*ScriptName\s+([\w:]+)/im.exec(code);
    const want = rel.replace(/\.psc$/i, "").replace(/\//g, ":");
    if (!sn || sn[1].toLowerCase() !== want.toLowerCase()) flag("E_NAME", `${rel}: ScriptName ${sn ? sn[1] : "missing"}, path says ${want}`);
    const ui = /\b(Debug\.Notification|Debug\.MessageBox|Debug\.ExecuteConsole|ExecuteConsole)\b/.exec(code);
    if (ui) flag("E_UI", `${rel}: ${ui[1]}`);
    // Global functions and their bodies
    const re = /^\s*(?:\w+\s+)?Function\s+(\w+)\s*\(([^)]*)\)([^\n]*)\n([\s\S]*?)^\s*EndFunction/gim;
    for (const m of code.matchAll(re)) {
      if (!/\bGlobal\b/i.test(m[3])) continue;
      const l = LATENT.exec(m[4]);
      if (l) flag("E_WAIT", `${rel}: Global ${m[1]} calls ${l[1].trim()} (a cgf-called global never resumes, FH-9)`);
    }
    if (want === "SkTrProto:Echo") {
      const norm = code.replace(/\s+/g, " ");
      if (!/Function Run\(String \w+, String \w+ = "", String \w+ = ""\) Global/i.test(norm)) flag("E_SIGNATURE", "SkTrProto:Echo.Run is not (String, String = \"\", String = \"\") Global");
      if (!/Function StartSeq\(String \w+, String \w+ = "20"\) Global/i.test(norm)) flag("E_SIGNATURE", "SkTrProto:Echo.StartSeq is not (String, String = \"20\") Global");
    }
  }
  if (!opt["psc-dir"] && !existsSync(path.join(dir, "SkTrProto", "Echo.psc"))) flag("E_SIGNATURE", "SkTrProto/Echo.psc is missing");
  return `${files.length} scripts`;
});
