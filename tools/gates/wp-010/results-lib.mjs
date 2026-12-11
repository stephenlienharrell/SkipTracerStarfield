// WP-010 results: the SF1Edit report format "SKTR_WP010 v1" (tools/xedit/make-wp010-lookups.mjs) and the results
// CSV both leaves write (cloud answers, then the bor run), with the plugin-local FormID rule of the WP-010
// Acceptance line: 4 hex digits for a medium plugin (FD slot), 3 for a small one (FE slot), 6 for a full master.
import { Fail } from "./lib.mjs";

export const RESULT_HEAD = ["id", "status", "sig", "editor_id", "formid", "local_id", "plugin", "plugin_kind", "detail", "search", "source"];
export const STAGE_HEAD = ["id", "quest", "quest_local_id", "plugin", "stage", "flags", "note", "log_entry"];
export const DIGITS = { full: 6, medium: 4, small: 3 };
export const STATUSES = ["found", "not-found", "info"];

// Plugin kind from a FILE line: the flag names SF1Edit gives (bor 2026-12-10: SFBGS003.esm "Master;Localized;Medium",
// flags 0x00000481), else the bits (Medium 0x400 seen on bor; Light/small 0x100 [Inferred]).
export function pluginKind(flagsHex, flagNames) {
  const names = (flagNames || "").toLowerCase();
  if (/medium/.test(names)) return "medium";
  if (/light|small|esl/.test(names)) return "small";
  const bits = parseInt(String(flagsHex || "0").replace(/^0x/i, ""), 16) || 0;
  if (bits & 0x400) return "medium";
  if (bits & 0x100) return "small";
  return "full";
}

// Plugin-local ID from a load-order FormID (8 hex digits) and the plugin kind.
export function localId(formid, kind) {
  const v = parseInt(formid, 16);
  if (!/^[0-9A-Fa-f]{8}$/.test(formid) || Number.isNaN(v)) throw new Fail("E_FORMID", `bad FormID ${formid}`);
  const d = DIGITS[kind];
  if (!d) throw new Fail("E_KIND", `bad plugin kind ${kind}`);
  const mask = d === 6 ? 0xffffff : d === 4 ? 0xffff : 0xfff;
  return (v & mask).toString(16).toUpperCase().padStart(d, "0");
}

export function parseReport(text, label) {
  const lines = text.split("\n").filter((l) => l.length);
  if (!lines.length || !lines[0].startsWith("SKTR_WP010 v1\t")) throw new Fail("E_REPORT", `${label}: first line is not "SKTR_WP010 v1<TAB><script>"`);
  const out = { script: lines[0].split("\t")[1], files: new Map(), queries: new Map(), hits: [], refs: [], bys: [], dumps: [], done: new Map(), end: null };
  for (const l of lines.slice(1)) {
    const c = l.split("\t");
    switch (c[0]) {
      case "FILE": out.files.set(c[1].toLowerCase(), { name: c[1], flags: c[2], names: c[3] || "", masters: c[4] || "", kind: pluginKind(c[2], c[3]) }); break;
      case "Q": out.queries.set(c[1], { id: c[1], kind: c[2], sig: c[3], target: c[4], cell: c[5] || "", dump: c[6] || "", limit: c[7] }); break;
      case "HIT": out.hits.push({ id: c[1], sig: c[2], fid: c[3], file: c[4], win: c[5], edid: c[6] || "", full: c.slice(7).join("\t") }); break;
      case "REF": out.refs.push({ id: c[1], role: c[2], fid: c[3], sig: c[4], file: c[5], edid: c[6] || "", bsig: c[7], bfid: c[8], bedid: c[9] || "", cfid: c[10] || "", cedid: c[11] || "" }); break;
      case "BY": out.bys.push({ id: c[1], tfid: c[2], tedid: c[3], sig: c[4], fid: c[5], file: c[6], edid: c[7] || "", name: c.slice(8).join("\t") }); break;
      case "D": out.dumps.push({ id: c[1], fid: c[2], path: c[3], value: c.slice(4).join("\t") }); break;
      case "DONE": out.done.set(c[1], { hits: Number(c[2]), capped: c[3] === "1" }); break;
      case "SKTR_WP010_END": out.end = l; break;
      default: throw new Fail("E_REPORT", `${label}: unknown line "${l.slice(0, 60)}"`);
    }
  }
  if (!out.end) throw new Fail("E_REPORT", `${label}: no SKTR_WP010_END line (run cut short?)`);
  return out;
}

// Validation of one results table (objects keyed by RESULT_HEAD). Returns problems as [code, message].
// Rules (WP-010 Acceptance): every listed item has a "found" row with sig, EditorID, plugin, plugin kind and a
// plugin-local ID of the kind's digit count (and, when the load-order FormID is given, the same low digits), or
// else a "not-found" row that names the search used. One plugin has one kind throughout.
export function validateResults(rows, listIds, { complete }) {
  const probs = [];
  const known = new Set(listIds);
  const kinds = new Map();
  const byId = new Map();
  for (const r of rows) {
    const where = `${r.id || "?"} (line ${r.__line})`;
    if (!known.has(r.id)) probs.push(["E_UNKNOWN_ID", `${where}: id not in the lookup list`]);
    if (!STATUSES.includes(r.status)) probs.push(["E_STATUS", `${where}: status ${r.status}`]);
    if (!r.source) probs.push(["E_SOURCE", `${where}: no source`]);
    if (r.status === "found") {
      if (!/^[A-Z_][A-Z0-9_]{3}$/.test(r.sig)) probs.push(["E_SIG", `${where}: signature ${r.sig}`]);
      if (!r.editor_id || /\s/.test(r.editor_id)) probs.push(["E_EDID", `${where}: EditorID "${r.editor_id}"`]);
      if (!/\.(esm|esp|esl)$/i.test(r.plugin)) probs.push(["E_PLUGIN", `${where}: plugin "${r.plugin}"`]);
      const d = DIGITS[r.plugin_kind];
      if (!d) probs.push(["E_KIND", `${where}: plugin kind "${r.plugin_kind}"`]);
      else {
        if (!new RegExp(`^[0-9A-F]{${d}}$`).test(r.local_id)) probs.push(["E_DIGITS", `${where}: local ID "${r.local_id}" is not ${d} hex digits for a ${r.plugin_kind} plugin`]);
        if (r.formid) {
          if (!/^[0-9A-F]{8}$/.test(r.formid)) probs.push(["E_FORMID", `${where}: FormID "${r.formid}"`]);
          else if (r.formid.slice(8 - d) !== r.local_id) probs.push(["E_LOCALMISMATCH", `${where}: FormID ${r.formid} does not end in local ID ${r.local_id}`]);
          if (r.plugin_kind === "medium" && /^[0-9A-F]{8}$/.test(r.formid) && !r.formid.startsWith("FD")) probs.push(["E_SLOT", `${where}: medium plugin FormID ${r.formid} is not in an FD slot`]);
          if (r.plugin_kind === "small" && /^[0-9A-F]{8}$/.test(r.formid) && !r.formid.startsWith("FE")) probs.push(["E_SLOT", `${where}: small plugin FormID ${r.formid} is not in an FE slot`]);
        }
        const k = r.plugin.toLowerCase();
        if (kinds.has(k) && kinds.get(k) !== r.plugin_kind) probs.push(["E_KINDCLASH", `${where}: ${r.plugin} is ${r.plugin_kind} here, ${kinds.get(k)} elsewhere`]);
        else kinds.set(k, r.plugin_kind);
      }
    }
    if (r.status === "not-found" && !r.search.trim()) probs.push(["E_NOSEARCH", `${where}: "not found" without the search used`]);
    if (!byId.has(r.id)) byId.set(r.id, []);
    byId.get(r.id).push(r);
  }
  if (complete) {
    for (const id of listIds) {
      const rs = byId.get(id) || [];
      if (!rs.some((r) => r.status === "found" || r.status === "not-found")) probs.push(["E_MISSING_ITEM", `${id}: no found row and no not-found row`]);
    }
  }
  return probs;
}
