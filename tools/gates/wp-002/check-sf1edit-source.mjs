// WP-002 clause (final audit N11): "SF1Edit is the one file Stephen named (§1.2 N11), its SHA-256 recorded".
// Evidence: sf1edit-source.md (KV: source_path, dest_path, source_sha256, dest_sha256, file_version, copied_utc),
// tool-versions.json, dev-listing.txt. The source must be SF1Edit64.exe in the folder the §1.2 N11 row names
// (parsed from approvals-snapshot.md); the destination the dev folder's Tools\SF1Edit\SF1Edit64.exe; both hashes equal
// and equal to the SF1Edit entry in tool-versions.json; and Tools\SF1Edit\ holds no other program file (.exe/.dll),
// so only the one file was copied.
//   node tools/gates/wp-002/check-sf1edit-source.mjs [--evidence DIR] [--must-flag CODE]   prints SF1EDIT IS THE NAMED FILE
import path from "node:path";
import { HEX64, approvalRow, devRoot, listingHas, need, run, toolByName, winKey } from "./lib.mjs";

const W = path.win32;

run("SF1EDIT IS THE NAMED FILE", ({ ev, flag }) => {
  const row = approvalRow("N11");
  const folder = /`(E:\\Wabbajack\\[^`]+\\tools\\xEdit\\)`/.exec(row)?.[1];
  const file = /`(SF1Edit64\.exe)`/.exec(row)?.[1];
  if (!folder || !file) throw new Error("approvals-snapshot.md N11: folder or file name not found");
  const kv = ev.kv("sf1edit-source.md");
  if (!need(kv, ["source_path", "dest_path", "source_sha256", "dest_sha256", "file_version", "copied_utc"], "sf1edit-source.md", flag)) return;
  if (winKey(kv.source_path) !== winKey(W.join(folder, file))) flag("E_SOURCE", `source ${kv.source_path} is not ${W.join(folder, file)} (§1.2 N11)`);
  const dest = W.join(devRoot(), "Tools", "SF1Edit", file);
  if (winKey(kv.dest_path) !== winKey(dest)) flag("E_DEST", `dest ${kv.dest_path} is not ${dest}`);
  if (!HEX64.test(kv.source_sha256) || !HEX64.test(kv.dest_sha256)) flag("E_HASH", "a sha256 is not 64 hex digits");
  else if (kv.source_sha256.toLowerCase() !== kv.dest_sha256.toLowerCase()) flag("E_HASH", "the copy's SHA-256 differs from the source's");
  const t = toolByName(ev, /^sf1edit/i);
  if (!t || (t.sha256 ?? "").toLowerCase() !== kv.dest_sha256.toLowerCase()) flag("E_HASH", "tool-versions.json's SF1Edit sha256 is not the copied file's");
  if (t && t.version !== kv.file_version) flag("E_VERSION", `tool-versions.json records SF1Edit ${t.version}, sf1edit-source.md ${kv.file_version}`);
  const dev = ev.listing("dev-listing.txt");
  if (!listingHas(dev, dest)) flag("E_DEST", `${dest} is not in dev-listing.txt`);
  const pre = winKey(W.relative(dev.root, W.join(devRoot(), "Tools", "SF1Edit"))) + "\\";
  for (const e of dev.entries.values()) {
    if (e.type === "F" && e.path.toLowerCase().startsWith(pre) && /\.(exe|dll)$/i.test(e.path) && W.basename(e.path).toLowerCase() !== file.toLowerCase())
      flag("E_EXTRA", `Tools\\SF1Edit holds another program file: ${e.path}`);
  }
});
