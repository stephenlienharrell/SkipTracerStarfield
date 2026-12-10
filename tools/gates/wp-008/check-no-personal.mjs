// WP-008 cloud gate: nothing WP-008 commits carries personal data or the banned name.
//   node tools/gates/wp-008/check-no-personal.mjs [--root DIR] [--must-flag CODE]
// Scans every text file under tools/gates/wp-008/, tests/gates/WP-008/ (fixtures/personal/ excepted: it is the
// planted control) and docs/parts/WP-008/, or under --root.
//   E_USER_PATH  a Windows user folder other than the placeholders USER, Public, Default (C:\Users\<name>), or a
//                OneDrive folder with an organisation name
//   E_STEAM_ID   a 17-digit Steam64 ID (7656119 + 10 digits)
//   E_EMAIL      an e-mail address other than the commit trailer's noreply@anthropic.com
//   E_BANNED     the word the project brief bans (built here from character codes so this file never holds it);
//                a self-test runs the matcher on a built sample every time, so a broken matcher cannot pass
// Control: fixtures/personal/planted.txt (E_USER_PATH, E_EMAIL, E_STEAM_ID).
// Prints NO PERSONAL DATA <n> files
import path from "node:path";
import { FIXTURES, GATE_DIR, PARTS_DIR, REPO_ROOT, listFiles, readMaybe, repoPath, run } from "./lib08.mjs";

const BANNED = String.fromCharCode(110, 101, 109, 101, 115, 105, 115);
const bannedRe = new RegExp(BANNED, "i");
const TEXT = /\.(mjs|js|json|md|txt|psc|pas|ps1|py|log|csv|yaml|yml)$/i;

export function scan(text) {
  const out = [];
  for (const m of text.matchAll(/[A-Za-z]:[\\/]+Users[\\/]+([^\\/\s"'`|<>]+)/gi)) if (!/^(USER|Public|Default|<[^>]*>)$/i.test(m[1].replace(/[.,;:)\]]+$/, ""))) out.push(["E_USER_PATH", m[0]]);
  for (const m of text.matchAll(/OneDrive - [A-Za-z][^\\/\n]*/g)) out.push(["E_USER_PATH", m[0]]);
  for (const m of text.matchAll(/\b7656119\d{10}\b/g)) out.push(["E_STEAM_ID", m[0]]);
  for (const m of text.matchAll(/\b[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}\b/g)) if (m[0].toLowerCase() !== "noreply@anthropic.com") out.push(["E_EMAIL", m[0]]);
  if (bannedRe.test(text)) out.push(["E_BANNED", "the banned name"]);
  return out;
}

run("NO PERSONAL DATA", ({ opt, flag }) => {
  // self-test of the banned-word matcher
  if (!scan(`a ${BANNED.toUpperCase()} b`).some(([c]) => c === "E_BANNED")) flag("E_SELFTEST", "the banned-name matcher does not match its own sample");
  const roots = opt.root ? [repoPath(opt.root)] : [path.join(REPO_ROOT, "tools", "gates", "wp-008"), GATE_DIR, PARTS_DIR];
  const skip = opt.root ? null : path.join(FIXTURES, "personal");
  let n = 0;
  for (const r of roots) {
    for (const f of listFiles(r)) {
      if (skip && f.startsWith(skip + path.sep)) continue;
      if (!TEXT.test(f) && path.basename(f) !== "README") continue;
      n++;
      for (const [code, what] of scan(readMaybe(f))) flag(code, `${path.relative(REPO_ROOT, f)}: ${what}`);
    }
  }
  return `${n} files`;
});
