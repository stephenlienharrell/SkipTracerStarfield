// WP-010 (leaf 010.2, run on bor after the SF1Edit runs; also used on the cloud fixtures): turns the three
// SF1Edit reports (SKTR_WP010 v1) into the results CSV, merged with the cloud answers, plus a stage table.
//   node tools/gates/wp-010/parse-report.mjs --records R1 --refs R2 --refby R3 [--cloud CSV] --out RESULTS.csv
//        [--stages-out STAGES.csv] [--list tools/xedit/wp010-lookups.csv]
// Each report is optional on the command line, but every list item must end up with a row (check-results.mjs
// --complete decides). Rows:
//   HIT        -> found   (the record; plugin-local ID from the defining file's header kind)
//   REF        -> found   (the placed reference; EditorID, or "base:<base EditorID>" for a ref without one)
//   BY         -> info    (a record that references the item's record; INFO and other records often lack an EditorID)
//   DONE 0 hit -> not-found, naming the search (kind, signature, target, cell filter, files loaded, script)
// Prints PARSED <n> rows. Writes UTF-8, LF.
import { writeFileSync, mkdirSync } from "node:fs";
import path from "node:path";
import { Fail, LIST_CSV, csvObjects, loadList, readText, repoPath, run, toCsv } from "./lib.mjs";
import { RESULT_HEAD, STAGE_HEAD, localId, parseReport } from "./results-lib.mjs";

function kindOf(rep, file) {
  const f = rep.files.get(String(file).toLowerCase());
  if (!f) throw new Fail("E_REPORT", `${rep.script}: no FILE line for ${file}`);
  return f.kind;
}

function stageRows(rep, hitsByFid) {
  const out = [];
  const groups = new Map();
  for (const d of rep.dumps) {
    const m = /^Stages\\(Stage(?:\[\d+\])?)\\(.*)$/.exec(d.path);
    if (!m) continue;
    const key = `${d.id}|${d.fid}|${m[1]}`;
    if (!groups.has(key)) groups.set(key, { id: d.id, fid: d.fid, stage: "", flags: [], notes: [], logs: [] });
    const g = groups.get(key);
    const rest = m[2];
    if (/(^|\\)Stage Index$/.test(rest)) g.stage = d.value;
    else if (/\\NAM2[^\\]*$/.test(rest)) g.notes.push(d.value);
    else if (/\\CNAM[^\\]*$/.test(rest)) g.logs.push(d.value);
    else if (/(Flags|QSDT[^\\]*)\\[^\\]+$/.test(rest) && d.value.trim() !== "0" && d.value.trim() !== "") g.flags.push(rest.split("\\").pop());
  }
  for (const g of groups.values()) {
    const h = hitsByFid.get(g.fid);
    if (!h) continue;
    out.push({ id: g.id, quest: h.edid, quest_local_id: h.local, plugin: h.file, stage: g.stage, flags: [...new Set(g.flags)].join(";"), note: g.notes.join(" | "), log_entry: g.logs.join(" | ") });
  }
  return out.sort((a, b) => (a.quest + a.id).localeCompare(b.quest + b.id) || Number(a.stage) - Number(b.stage));
}

run("PARSED", (args) => {
  const list = loadList(args.list ? repoPath(args.list) : LIST_CSV);
  const rows = [];
  const stages = [];
  for (const which of ["records", "refs", "refby"]) {
    if (!args[which]) continue;
    const rep = parseReport(readText(repoPath(args[which])), which);
    const files = [...rep.files.values()].map((f) => f.name).join(";");
    const hitsByFid = new Map();
    for (const h of rep.hits) {
      const kind = kindOf(rep, h.file);
      const local = localId(h.fid, kind);
      hitsByFid.set(h.fid, { edid: h.edid, file: h.file, local });
      rows.push({ id: h.id, status: "found", sig: h.sig, editor_id: h.edid, formid: h.fid.toUpperCase(), local_id: local, plugin: h.file, plugin_kind: kind,
        detail: [h.full && `name: ${h.full}`, h.win && h.win !== h.file && `winning override: ${h.win}`].filter(Boolean).join("; "), search: "", source: `pc:${rep.script}` });
    }
    for (const r of rep.refs) {
      const kind = kindOf(rep, r.file);
      rows.push({ id: r.id, status: "found", sig: r.sig, editor_id: r.edid || `base:${r.bedid}`, formid: r.fid.toUpperCase(), local_id: localId(r.fid, kind), plugin: r.file, plugin_kind: kind,
        detail: `${r.role}; base ${r.bsig}:${r.bfid} ${r.bedid}; cell ${r.cfid} ${r.cedid}`, search: "", source: `pc:${rep.script}` });
    }
    for (const b of rep.bys) {
      rows.push({ id: b.id, status: "info", sig: b.sig, editor_id: b.edid, formid: b.fid.toUpperCase(), local_id: "", plugin: b.file, plugin_kind: "",
        detail: `references ${b.tedid} ${b.tfid}: ${b.name}`, search: "", source: `pc:${rep.script}` });
    }
    for (const [id, q] of rep.queries) {
      const done = rep.done.get(id);
      if (!done) throw new Fail("E_REPORT", `${which}: query ${id} has no DONE line`);
      if (done.hits === 0) {
        rows.push({ id, status: "not-found", sig: "", editor_id: "", formid: "", local_id: "", plugin: "", plugin_kind: "", detail: "",
          search: `SF1Edit ${rep.script}: ${q.kind} ${q.sig} "${q.target}"${q.cell ? ` in cells "${q.cell}"` : ""} over ${files}`, source: `pc:${rep.script}` });
      }
    }
    stages.push(...stageRows(rep, hitsByFid));
  }
  if (args.cloud) {
    for (const r of csvObjects(readText(repoPath(args.cloud)), "cloud answers")) {
      const o = {};
      for (const h of RESULT_HEAD) o[h] = r[h] ?? "";
      rows.push(o);
    }
  }
  const ids = new Set(list.map((r) => r.id));
  for (const r of rows) if (!ids.has(r.id)) throw new Fail("E_UNKNOWN_ID", `row for ${r.id}, which is not in the lookup list`);
  if (!args.out) throw new Fail("E_USAGE", "--out is required");
  const out = repoPath(args.out);
  mkdirSync(path.dirname(out), { recursive: true });
  writeFileSync(out, toCsv(RESULT_HEAD, rows));
  if (args["stages-out"]) writeFileSync(repoPath(args["stages-out"]), toCsv(STAGE_HEAD, stages));
  console.log(`rows=${rows.length} stages=${stages.length}`);
});
