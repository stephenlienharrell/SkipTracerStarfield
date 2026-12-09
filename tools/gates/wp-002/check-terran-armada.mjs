// WP-002 clause (final audit N13): "`SFBGS050.esm` (Terran Armada) is present in the dev copy and listed in the owned
// snapshot (§1.2 N13)". The plugin name is parsed from the §1.2 N13 row (approvals-snapshot.md).
// Evidence: dev-listing.txt (the plugin under Stock Game\Data\ or in the Owned-Creations mod), owned-creations.md,
// owned-creations-hashes.csv.
//   node tools/gates/wp-002/check-terran-armada.mjs [--evidence DIR] [--must-flag CODE]     prints TERRAN ARMADA PRESENT
import path from "node:path";
import { approvalRow, parseCsv, run } from "./lib.mjs";

run("TERRAN ARMADA PRESENT", ({ ev, flag }) => {
  const name = /`(SFBGS\d+\.esm)`/.exec(approvalRow("N13"))?.[1]?.toLowerCase();
  if (!name) throw new Error("approvals-snapshot.md N13: no SFBGSnnn.esm");
  const dev = ev.listing("dev-listing.txt");
  const mod = path.win32.basename(ev.kv("owned-creations.md").mod_folder ?? "").toLowerCase();
  const hits = [...dev.entries.values()].filter((e) => e.type === "F" && path.win32.basename(e.path).toLowerCase() === name);
  const inDev = hits.some((e) => /^stock game\\data\\[^\\]+$/i.test(e.path) || (mod && e.path.toLowerCase().startsWith(`mo2\\mods\\${mod}\\`)));
  if (!inDev) flag("E_NOT_IN_DEV", `${name} is not in the dev copy's Data or in the owned snapshot mod`);
  const rows = parseCsv(ev.text("owned-creations-hashes.csv")).slice(1);
  if (!rows.some((r) => path.win32.basename(r[0] ?? "").toLowerCase() === name)) flag("E_NOT_IN_SNAPSHOT", `${name} is not in owned-creations-hashes.csv`);
});
