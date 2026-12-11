// dialogue-rows.mjs: the WHOLE and PLAYER rows of docs/dialogue-index.csv that reuse a vanilla INFO (final audit VO-26;
// WP-007). A small RFC 4180 CSV reader (quoted fields, doubled quotes, CRLF or LF) and the row keys the SF1Edit export
// and the voice reference-integrity check share. Node 16+, no dependencies.
import { readFileSync } from "node:fs";

export function parseCsv(text) {
  const rows = [];
  let row = [], field = "", i = 0, q = false;
  text = text.replace(/^﻿/, "");
  while (i < text.length) {
    const c = text[i];
    if (q) {
      if (c === '"' && text[i + 1] === '"') { field += '"'; i += 2; continue; }
      if (c === '"') { q = false; i++; continue; }
      field += c; i++; continue;
    }
    if (c === '"') { q = true; i++; continue; }
    if (c === ",") { row.push(field); field = ""; i++; continue; }
    if (c === "\r" && text[i + 1] === "\n") i++;
    if (c === "\n" || c === "\r") { row.push(field); rows.push(row); row = []; field = ""; i++; continue; }
    field += c; i++;
  }
  if (field !== "" || row.length) { row.push(field); rows.push(row); }
  const [head, ...body] = rows.filter((r) => r.length > 1 || r[0] !== "");
  return body.map((r) => Object.fromEntries(head.map((h, k) => [h, r[k] ?? ""])));
}

export const TAGS = ["WHOLE", "PLAYER"];

// Where a game FormID of the index lives: 00xxxxxx in Starfield.esm (load slot 00); FDxxxxxx in the medium master
// SFBGS003.esm (object ID = low 16 bits) [Inferred: the index's FD rows are SFBGS003 lines (Agent No. 1, Trackers
// Alliance); the SF1Edit export reports the file each INFO was found in, so a wrong guess shows as a missing INFO].
export function infoKey(formId) {
  const id = formId.toUpperCase();
  if (!/^[0-9A-F]{8}$/.test(id)) throw new Error("bad FormID " + formId);
  if (id.startsWith("00")) return { id, file: "Starfield.esm", match: id };
  if (id.startsWith("FD")) return { id, file: "SFBGS003.esm", match: id.slice(4) };
  throw new Error("FormID " + formId + " is in neither Starfield.esm (00) nor a medium master (FD)");
}

export function vo26Rows(file) {
  const rows = parseCsv(readFileSync(file, "utf8")).filter((r) => TAGS.includes(r.tag));
  for (const r of rows) {
    r.key = infoKey(r.source_infos);
    r.voiceTypes = r.voice_type.split("+").map((v) => v.trim().toLowerCase()).filter(Boolean);
  }
  return rows;
}

// The text compared across a patch: NFKC, lower case, letters, digits and single spaces only, so a punctuation or
// quote-style difference between the index and the record is not a rewrite.
export function normText(s) {
  return String(s).normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
}
