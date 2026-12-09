// WP-002 clause: "AgentCreationKit is absent (dropped, §1.2 N8, D220)". Absence check; its positive control is
// fixtures/bad-ack-present (a dev listing that holds Tools\AgentCreationKit\), which must be flagged.
// Scans dev-listing.txt (every path under the dev folder), tool-versions.json and the MO2 executables in
// dev-config/ModOrganizer.ini for any AgentCreationKit name.
//   node tools/gates/wp-002/check-no-ack.mjs [--evidence DIR] [--must-flag CODE]     prints NO AGENTCREATIONKIT
import { mo2Executables, parseIni, run } from "./lib.mjs";

const ACK = /agent[\s_-]*creation[\s_-]*kit/i;

run("NO AGENTCREATIONKIT", ({ ev, flag }) => {
  const dev = ev.listing("dev-listing.txt");
  if (dev.rows < 50) flag("E_LISTING", `dev-listing.txt has only ${dev.rows} rows; too small to show an absence`);
  for (const e of dev.entries.values()) if (ACK.test(e.path)) flag("E_ACK_PRESENT", `dev folder holds ${e.path}`);
  for (const t of ev.json("tool-versions.json").tools ?? []) if (ACK.test(JSON.stringify(t))) flag("E_ACK_PRESENT", `tool-versions.json lists ${t.name}`);
  for (const x of mo2Executables(parseIni(ev.text("dev-config/ModOrganizer.ini")))) if (ACK.test(`${x.title} ${x.binary}`)) flag("E_ACK_PRESENT", `MO2 executable ${x.title} -> ${x.binary}`);
});
