#!/usr/bin/env node
// WP-018: the vanilla FormKeys the test plugin names, each re-read from the WP-010 research lookups (never from
// memory): research/xedit-lookups/raw/dumps.txt.gz, alias_hits.txt.gz and sfta_quests.txt.gz (SF1Edit dumps, 2026-12-08: "EditorID ["NAME"] [SIG:XXXXXXXX]";
// an FD prefix is SFBGS003.esm at medium index 00, so its local ID is the low 16 bits) and 7_second_pass.csv (the WP-010
// PC run). Writes tests/gates/WP-018/vanilla/vanilla-keys.txt (FormKey, signature, EditorID, source), which
// check-spec.mjs compares with the spec and check-vanilla-keys.mjs re-reads from the game files on bor.
//   --research <dir>  default /mnt/project-files/research/xedit-lookups (the project files mount; cloud only)
//   --check           compare with the committed file instead of writing (prints VANILLA KEYS FRESH keys=<n>)
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { WP, args } from "./lib.mjs";

const { opt, has } = args();
const RES = opt("--research", "/mnt/project-files/research/xedit-lookups");
const OUT = path.join(WP, "vanilla", "vanilla-keys.txt");
const WANT = [
  ["Aggression", "AVIF"], ["Credits", "MISC"], ["NPCSitFloorCaptive_Kneeling", "FURN"], ["PlayerEnemyFaction", "FACT"],
  ["SFBGS003_Keyword_WantedDead", "KYWD"], ["SFBGS003_Keyword_WantedAlive", "KYWD"], ["SFBGS003_BountyWantedAliveAV", "AVIF"],
  ["SFBGS003_SQ_Bounty_AmountAV", "AVIF"], ["SFBGS003_SQ_BGS003_Actor_Surrendered_Keyword", "KYWD"],
  ["SFBGS003_SQ_BGS003_Actor_Flee_Keyword", "KYWD"], ["SFBGS003_SQ_Bounty_isScannedAV", "AVIF"],
  ["SFBGS003_BountyCrimes_Common", "FLST"], ["SFTA00", "QUST"], ["HumanRace", "RACE"], ["LvlHumanHostile_Assault", "NPC_"],
  ["LvlSpacer_Recruit_Aggro", "NPC_"], ["NewAtlantisShipLandingMarker", "REFR"], ["AkilaCityShipLandingMarker", "REFR"],
];
const CSV = [["UCSecurityFaction", "FACT"], ["FreestarSecurityFaction", "FACT"]];
const ALLOW_SECOND = { SFBGS003_SQ_Bounty_AmountAV: "FD00F56B" }; // a second ID FD061BC6 appears once (a later plugin's copy); the vanilla script's own property names FD00F56B

function key(hex) {
  const v = parseInt(hex, 16);
  return (v >>> 24) === 0xfd ? `${(v & 0xffff).toString(16).toUpperCase().padStart(6, "0")}:SFBGS003.esm`
    : (v >>> 24) === 0 ? `${(v & 0xffffff).toString(16).toUpperCase().padStart(6, "0")}:Starfield.esm` : null;
}
const SOURCES = ["dumps.txt.gz", "alias_hits.txt.gz", "sfta_quests.txt.gz"]; // the landing markers are quest property and alias refs
const texts = SOURCES.map((n) => [n, zlib.gunzipSync(fs.readFileSync(path.join(RES, "raw", n))).toString("utf8")]);
const rows = [];
const fails = [];
for (const [edid, sig] of WANT) {
  const re = new RegExp(`(?:^|[\\s=(])${edid}(?: "[^"\\n]*")? \\[${sig}:([0-9A-F]{8})\\]`, "gm");
  const hits = texts.flatMap(([n, t]) => [...t.matchAll(re)].map((m) => [n, m[1]]));
  const ids = [...new Set(hits.map((h) => h[1]))];
  const pick = ALLOW_SECOND[edid] && ids.includes(ALLOW_SECOND[edid]) ? ALLOW_SECOND[edid] : ids.length === 1 ? ids[0] : null;
  if (!pick) { fails.push(`${edid} [${sig}]: ${ids.length} distinct IDs in ${SOURCES.join(" + ")} (${ids.join(",")})`); continue; }
  const src = hits.find((h) => h[1] === pick)[0];
  const k = key(pick);
  if (!k) { fails.push(`${edid}: ${pick} is neither Starfield.esm nor SFBGS003.esm`); continue; }
  rows.push([k, sig, edid, `raw/${src} ${edid} [${sig}:${pick}]`]);
}
const csv = fs.readFileSync(path.join(RES, "7_second_pass.csv"), "utf8");
for (const [edid, sig] of CSV) {
  const m = new RegExp(`^[^,]*,found,${sig},${edid},([0-9A-F]{8}),`, "m").exec(csv);
  if (!m) { fails.push(`${edid}: not in 7_second_pass.csv`); continue; }
  rows.push([key(m[1]), sig, edid, `7_second_pass.csv ${edid},${m[1]}`]);
}
rows.sort((a, b) => a[2].localeCompare(b[2]));
const body = ["# WP-018 vanilla FormKeys of the test plugin (tools/gates/wp-018/make-vanilla-keys.mjs; READ from the WP-010 lookups)",
  "# formkey\tsig\teditorId\tsource", ...rows.map((r) => r.join("\t"))].join("\r\n") + "\r\n";
if (fails.length) { for (const f of fails) console.error("FAIL " + f); process.exit(1); }
if (has("--check")) {
  const cur = fs.existsSync(OUT) ? fs.readFileSync(OUT, "utf8").replace(/\r\n/g, "\n") : "";
  if (cur !== body.replace(/\r\n/g, "\n")) { console.error("FAIL vanilla-keys.txt differs from the research lookups (run make-vanilla-keys.mjs)"); process.exit(1); }
  console.log(`VANILLA KEYS FRESH keys=${rows.length}`);
} else {
  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  fs.writeFileSync(OUT, body);
  console.log(`VANILLA KEYS WRITTEN keys=${rows.length}`);
}
