// WP-008 gate: the save-library rows (docs/parts/WP-008/save-library.md) are honest.
//   node tools/gates/wp-008/check-save-index.mjs [--doc FILE] [--listing FILE] [--require-made CODE[,CODE]] [--must-flag CODE]
// Always (cloud): one row per code NEW, TUT-1, TUT-2, NEW-BASE (E_NO_ROW); a "not made" row has no file and no hash
// (E_FAKE: nothing is recorded for a save nobody made); a "made" row has a .sfs file, a 64-hex hash, a game
// version, a plugin list, How made "natural on <profile>" (SkTr-vanilla, or SkTr-base for NEW-BASE) and Made by Stephen (E_ROW; N25: these saves are made by play).
// With --listing (bor): the listing is `node tools/gates/wp-002/list-tree.mjs --hash` of E:\SkipTracerDev\SaveLibrary
// (sktr-listing v1); every made row's <code>\<file> is in it with the same SHA-256 (E_HASH).
// With --require-made: those codes must be made (the bor gates; they stay unmet until Stephen has made the saves).
// Controls: fixtures/save-library/bad-hash (E_HASH), fixtures/save-library/missing-row.md (E_NO_ROW).
// Prints SAVE LIBRARY ROWS OK made=<codes or none>
import path from "node:path";
import { PARTS_DIR, mdTable, readText, repoPath, run } from "./lib08.mjs";
import { parseListing } from "../wp-002/lib.mjs";
import { LIB_PROFILE } from "../../../tests/gates/WP-008/bor/wp008.mjs";

const CODES = ["NEW", "TUT-1", "TUT-2", "NEW-BASE"];
const COLS = ["Code", "File", "File hash (SHA-256)", "Game version", "Plugin list", "How made", "Made by", "Console lines", "Status"];

run("SAVE LIBRARY ROWS OK", ({ opt, flag }) => {
  const doc = repoPath(opt.doc || path.join(PARTS_DIR, "save-library.md"));
  const rows = mdTable(readText(doc), COLS);
  if (!rows) { flag("E_NO_ROW", "no save-library table"); return; }
  const listing = opt.listing ? parseListing(readText(repoPath(opt.listing)), "listing") : null;
  if (listing) for (const p of listing.problems) flag("E_LISTING", p);
  if (listing && listing.meta.hashes !== "yes") flag("E_LISTING", "the listing has no hashes");
  const made = [];
  for (const code of CODES) {
    const r = rows.filter((x) => x.Code.replace(/`/g, "") === code);
    if (r.length !== 1) { flag("E_NO_ROW", `${code}: ${r.length} rows`); continue; }
    const row = r[0];
    const hash = row["File hash (SHA-256)"];
    if (row.Status === "not made") {
      if (row.File !== "-" || hash !== "-") flag("E_FAKE", `${code}: not made, yet it has a file or a hash`);
      continue;
    }
    if (row.Status !== "made") { flag("E_ROW", `${code}: status "${row.Status}" (made or not made)`); continue; }
    if (!/\.sfs$/i.test(row.File)) flag("E_ROW", `${code}: file ${row.File} is not a .sfs`);
    if (!/^[0-9a-f]{64}$/i.test(hash)) flag("E_ROW", `${code}: hash ${hash}`);
    if (!row["Game version"] || row["Game version"] === "-" || row["Game version"] === "unknown") flag("E_ROW", `${code}: no game version`);
    if (!row["Plugin list"] || row["Plugin list"] === "-") flag("E_ROW", `${code}: no plugin list`);
    if (!/^natural\b/i.test(row["How made"])) flag("E_ROW", `${code}: How made "${row["How made"]}" (N25: by play only)`);
    if (!row["How made"].includes(` on ${LIB_PROFILE[code]}`)) flag("E_ROW", `${code}: How made does not say the ${LIB_PROFILE[code]} profile (plan/03 section 7.3)`);
    if (!/stephen/i.test(row["Made by"])) flag("E_ROW", `${code}: Made by "${row["Made by"]}" (N25: Stephen makes it)`);
    if (listing) {
      const e = listing.entries.get(`${code}\\${row.File}`.toLowerCase());
      if (!e) flag("E_HASH", `${code}: ${code}\\${row.File} is not in the listing`);
      else if (e.sha !== hash.toLowerCase()) flag("E_HASH", `${code}: listing ${e.sha ? e.sha.slice(0, 12) : "-"}, row ${hash.slice(0, 12)}`);
    }
    made.push(code);
  }
  const req = opt["require-made"] ? String(opt["require-made"]).split(",") : [];
  for (const c of req) if (!made.includes(c)) flag("E_NOT_MADE", `${c}: not made yet (Stephen makes it by play, N25)`);
  if (req.length && !listing) flag("E_LISTING", "--require-made needs --listing");
  return `made=${made.length ? made.join(",") : "none"}`;
});
