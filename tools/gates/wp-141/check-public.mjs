// leaf-wp-141.1:G16/G17 and leaf-wp-141.2:G18. The repo is public: a scan of the given files and folders for
//   E_TITLE      the word the project never uses (AGENTS.md 2026-12-09, D131); built from parts below so this
//                file does not hold it
//   E_USER_PATH  a Windows user folder (X:\Users\<name>) other than the USER placeholder, Public or Default
//   E_EMAIL      an e-mail address (the commit-trailer noreply@anthropic.com is allowed)
//   E_STEAM_ID   a 64-bit Steam ID (7656119 followed by 10 digits)
// A file named *.rot13.txt is ROT13-decoded before the scan: the positive-control fixture holds the title word
// that way, so the word itself is never committed.
//   node tools/gates/wp-141/check-public.mjs <path>... [--must-flag CODE[,CODE...]]
import { existsSync } from "node:fs";
import path from "node:path";
import { REPO_ROOT, listFiles, readText, rel, run } from "./lib.mjs";

const TITLE = new RegExp(["n", "e", "m", "e", "s", "i", "s"].join(""), "i");
const USER_PATH = /\b[A-Za-z]:[\\/]+Users[\\/]+(?!(?:USER|Public|Default|<[^>]*>|%[A-Z]+%)(?:[\\/\s`'")]|$))[^\\/\s`'")]+/i;
const EMAIL = /[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}/g;
const STEAM = /\b7656119\d{10}\b/;
const BINARY = /\.(png|jpg|gz|zip|esm|pex|wem|ba2)$/i;

const rot13 = (s) => s.replace(/[a-z]/gi, (c) => String.fromCharCode((c <= "Z" ? 90 : 122) >= (c = c.charCodeAt(0) + 13) ? c : c - 26));

run("PUBLIC SAFE", ({ args, flag }) => {
  if (!args._.length) return flag("E_USAGE", "give files or folders to scan");
  let n = 0;
  for (const t of args._) {
    const abs = path.resolve(REPO_ROOT, t);
    if (!existsSync(abs)) { flag("E_MISSING", `${t} does not exist`); continue; }
    for (const f of listFiles(abs)) {
      if (BINARY.test(f)) continue;
      n++;
      let text = readText(f);
      if (/\.rot13\.txt$/i.test(f)) text = rot13(text);
      text.split("\n").forEach((line, i) => {
        const at = `${rel(f)}:${i + 1}`;
        if (TITLE.test(line)) flag("E_TITLE", `${at}: the forbidden title word`);
        const u = USER_PATH.exec(line);
        if (u) flag("E_USER_PATH", `${at}: user folder ${u[0].replace(/[^\\/]+$/, "<name>")}`);
        for (const m of line.matchAll(EMAIL)) if (m[0].toLowerCase() !== "noreply@anthropic.com") flag("E_EMAIL", `${at}: an e-mail address`);
        if (STEAM.test(line)) flag("E_STEAM_ID", `${at}: a Steam ID`);
      });
    }
  }
  console.log(`${n} text file(s) scanned`);
});
