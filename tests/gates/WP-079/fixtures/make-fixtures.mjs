#!/usr/bin/env node
// Regenerate the WP-079 positive-control fixtures from the real text data: each fixture folder holds a few real
// rows that must pass and planted faults (ids SkTr_TXT_FX_*, or a mutated copy of a real row) that must be flagged.
// The fixtures are committed; run this only when the data or the rules change:
//   node tests/gates/WP-079/fixtures/make-fixtures.mjs
import { readFileSync, writeFileSync, mkdirSync, rmSync, readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseCsv } from "../../../../tools/gates/wp-079/lib.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "..", "..", "..", "..");
const read = (p) => readFileSync(path.join(ROOT, ...p.split("/")), "utf8").replace(/\r\n/g, "\n");
const DATA = path.join(ROOT, "docs", "text", "data");
const rows = readdirSync(DATA).filter((f) => f.endsWith(".json")).sort().flatMap((f) => JSON.parse(readFileSync(path.join(DATA, f), "utf8")));
const real = (id) => {
  const r = rows.find((x) => x.id === id);
  if (!r) throw new Error("no real row " + id);
  return structuredClone(r);
};
const maps = JSON.parse(read("docs/text/stage-maps.json"));
const indexText = read("docs/dialogue-index.csv");
const indexHead = indexText.split("\n")[0].split(",");
const index = parseCsv(indexText);
const idx = (k) => structuredClone(index.find((x) => x.line_key === k));
const cell = (v) => (/[",\n]/.test(v) ? '"' + String(v).replace(/"/g, '""') + '"' : String(v ?? ""));
const csv = (list) => [indexHead.join(","), ...list.map((o) => indexHead.map((h) => cell(o[h] ?? "")).join(","))].join("\n") + "\n";
const fx = (id, extra) => ({ id, cat: "misc", record: "BOOK.DESC", text: "Fixture text.", d: ["D220"], src: ["story/content/misc-gaps.md:89"],
  quote: "One more chance", basis: "derived", speaker: "system", edid: "SkTr_BOOK_Fixture", ...extra });

function write(name, files) {
  const dir = path.join(HERE, name);
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(path.join(dir, "data"), { recursive: true });
  for (const [f, body] of Object.entries(files)) {
    const p = path.join(dir, ...f.split("/"));
    mkdirSync(path.dirname(p), { recursive: true });
    writeFileSync(p, typeof body === "string" ? body : JSON.stringify(body, null, 1) + "\n");
  }
}
const mapOf = (quest, stages, extra = {}) => ({ quest, title: null, journal: false, giver: "fixture", d: ["D220"], src: "story/content/misc-gaps.md:89",
  quote: "One more chance", notes: "", stages, ...extra });

// schema
write("schema", { "data/rows.json": [
  real("SkTr_TXT_Probation_Retry"),
  fx("SkTr_TEXT_FX_BadId"),
  fx("SkTr_TXT_FX_Dup"), fx("SkTr_TXT_FX_Dup"),
  fx("SkTr_TXT_FX_Cat", { cat: "lore" }),
  fx("SkTr_TXT_FX_Record", { record: "INFO.NAM1" }),
  fx("SkTr_TXT_FX_Basis", { basis: "invented" }),
  fx("SkTr_TXT_FX_Empty", { text: "  " }),
  fx("SkTr_TXT_FX_Edid", { edid: "Fixture Book" }),
] });

// cite
write("cite", { "data/rows.json": [
  real("SkTr_TXT_Probation_Retry"),
  fx("SkTr_TXT_FX_NoD", { d: [] }),
  fx("SkTr_TXT_FX_UnknownD", { d: ["D999"] }),
  fx("SkTr_TXT_FX_SupersededD", { d: ["D02"] }),
  fx("SkTr_TXT_FX_ProposedD", { d: ["D50"] }),
  fx("SkTr_TXT_FX_NoSrc", { src: [] }),
  fx("SkTr_TXT_FX_MissingFile", { src: ["story/content/no-such-file.md:1"] }),
  fx("SkTr_TXT_FX_LineRange", { src: ["story/content/misc-gaps.md:99999"] }),
  fx("SkTr_TXT_FX_WrongQuote", { quote: "a sentence the source never says" }),
] });

// verbatim
const vb = real("SkTr_TXT_Named_Tick_Log1");
vb.id = "SkTr_TXT_FX_VerbatimChanged";
vb.text = vb.text.replace("Crooked", "Straight");
const av = real("SkTr_TXT_Item_ShortLeash_Flavour");
av.id = "SkTr_TXT_FX_ApprovedChanged";
av.text = av.text.replace("arm's length", "leg's length");
write("verbatim", { "data/rows.json": [real("SkTr_TXT_Named_Tick_Log2"), vb, real("SkTr_TXT_Item_ShortLeash_Flavour"), av] });

// status
write("status", { "data/rows.json": [
  real("SkTr_TXT_Deal_DS1_BrokerCard"),
  fx("SkTr_TXT_FX_StatusQ07", { status: "question:Q-07" }),
  fx("SkTr_TXT_FX_StatusQ99", { status: "question:Q-99" }),
  fx("SkTr_TXT_FX_StatusUnknown", { status: "maybe" }),
] });

// broker (D135)
write("broker", {
  "data/rows.json": [
    real("SkTr_TXT_Deal_DS1_BrokerCard"),
    real("SkTr_TXT_Burned_NoWayBack"),
    fx("SkTr_TXT_FX_BrokerHe", { speaker: "Broker", text: "Sold before the ink dried. He never misses a sale. - B." }),
    fx("SkTr_TXT_FX_BrokerBeside", { text: "The Broker keeps her ledger closed." }),
    fx("SkTr_TXT_FX_BrokerTitle", { text: "A card.", title: "The Broker, a quiet man" }),
  ],
  "stage-maps.json": [mapOf("SkTr_Story_FX", [{ stage: 10, beat: "the Broker sends his card", lines: [], texts: [] }])],
  "allow.json": [
    { id: "SkTr_TXT_Deal_DS1_BrokerCard", phrase: "He paid with my money.", about: "Delgado", src: "story/content/deal-scenes.md:60" },
    { id: "SkTr_TXT_Deal_DS1_BrokerCard", phrase: "I'll take it out of his.", about: "Delgado's", src: "story/content/deal-scenes.md:60" },
    { id: "SkTr_TXT_Burned_NoWayBack", phrase: "She left the door open.", about: "stale entry", src: "story/content/deal-scenes.md:60" },
  ],
});

// d139
write("d139", { "data/rows.json": [
  real("SkTr_TXT_Named_Tick_Log1"),
  real("SkTr_TXT_Minor_M01_Callow_Dossier"),
  fx("SkTr_TXT_FX_OwnedNamesOther", { hunter: "SkTr_Slot_T1_M01_Callow", text: "Marsh still owes me for the turrets." }),
  fx("SkTr_TXT_FX_SpeakerNamesOther", { speaker: "Tick", text: "Saw Harrow's ship at the depot." }),
  fx("SkTr_TXT_FX_Promoted", { text: "Tinder was promoted to the top of the board." }),
  fx("SkTr_TXT_FX_Replaced", { text: "Scrapjack has been replaced on the board." }),
] });

// listing
write("listing", {
  "data/rows.json": [real("SkTr_TXT_Juno_Invoice"), fx("SkTr_TXT_FX_ReplacementFee", { text: "Hunters killed [amount] (replacement fees)" })],
  "index.csv": csv([idx("Mags_m9"), { ...idx("TEXT_Broker_B13_1"), line_key: "FX_idx_replacement", text: idx("TEXT_Broker_B13_1").text.replace("listing fees", "replacement fees") }]),
  "stage-maps.json": [mapOf("SkTr_Story_FX", [{ stage: 10, beat: "invoice with replacement fee", lines: [], texts: [] }])],
});

// d220
const d220ids = ["SkTr_TXT_Callsign_Pick", "SkTr_TXT_Callsign_Unknown", "SkTr_TXT_Merriday_ClientDefault", "SkTr_TXT_Deal_DS1_Panel",
  "SkTr_TXT_Deal_DS1_CounterWin", "SkTr_TXT_Deal_DS1_CounterFail", "SkTr_TXT_Deal_DS2_Panel", "SkTr_TXT_Deal_DS2_PanelT5", "SkTr_TXT_Deal_DS3_Panel",
  "SkTr_TXT_Marrick_TipProbe", "SkTr_TXT_Marrick_TipLanding", "SkTr_TXT_Probation_Retry"];
const d220 = d220ids.map(real);
const mut = (id, f) => f(d220.find((r) => r.id === id));
mut("SkTr_TXT_Callsign_Pick", (r) => r.buttons.pop());
mut("SkTr_TXT_Callsign_Unknown", (r) => (r.text = "Unknown captain"));
mut("SkTr_TXT_Merriday_ClientDefault", (r) => (r.text = "CLIENT: Hephaestus"));
mut("SkTr_TXT_Deal_DS1_CounterFail", (r) => (r.text = "He laughs and doubles the offer."));
mut("SkTr_TXT_Deal_DS2_Panel", (r) => (r.text = r.text.replace(" This doesn't square you with Mags.", "")));
mut("SkTr_TXT_Deal_DS3_Panel", (r) => (r.text = r.text.replace("30 days", "60 days")));
mut("SkTr_TXT_Marrick_TipProbe", (r) => (r.text = "Patience is two jumps behind Tick. - J.M."));
mut("SkTr_TXT_Probation_Retry", (r) => (r.text = "Last chance."));
const d220maps = structuredClone(maps.filter((m) => ["SkTr_Story_TrackerFinale", "SkTr_Story_Burned", "SkTr_Story_DeadLetter"].includes(m.quest)));
d220maps.find((m) => m.quest === "SkTr_Story_TrackerFinale").stages.find((s) => s.stage === 52).lines.push("Mags_m1");
d220maps.find((m) => m.quest === "SkTr_Story_Burned").stages.find((s) => s.stage === 25).lines = [];
write("d220", { "data/rows.json": d220, "stage-maps.json": d220maps });

// d232
write("d232", { "data/rows.json": [
  real("SkTr_TXT_FirstMark_Client1"), real("SkTr_TXT_FirstMark_Client2"),
  { ...real("SkTr_TXT_FirstMark_ClientTracker"), text: "CLIENT: Trackers Alliance file: Marcus Vell" },
  { ...real("SkTr_TXT_FirstMark_Dossier"), text: "FILE OPENED. The hunter comes on the normal schedule." },
  { ...real("SkTr_TXT_FirstMark_Client3"), id: "SkTr_TXT_FirstMark_FXVictim", text: "CLIENT: UC warrant: the victim was a clerk" },
] });

// d230
write("d230", { "data/rows.json": [
  real("SkTr_TXT_FirstMark_Client1"), real("SkTr_TXT_SideClient_1"), real("SkTr_TXT_Merriday_ClientDefault"),
  real("SkTr_TXT_FleetOutcome_RakeKilled_Client"), real("SkTr_TXT_FleetOutcome_MathisKept_Client"),
  fx("SkTr_TXT_FX_CrewJoin", { save_keyed: true, text: "CLIENT: Rake's old crew; their crews join the hunt" }),
  fx("SkTr_TXT_FX_TwoLines", { save_keyed: true, text: "CLIENT: Crimson Fleet (private)\nREASON: Debt." }),
  fx("SkTr_TXT_FX_NoLabel", { save_keyed: true, text: "Crimson Fleet (private)" }),
  fx("SkTr_TXT_FX_Crews", { save_keyed: true, text: "CLIENT: Crimson Fleet; associate crews join the hunt" }),
] });

// merriday
write("merriday", { "data/rows.json": [
  real("SkTr_TXT_Merriday_ClientDefault"), real("SkTr_TXT_Merriday_Slate"), real("SkTr_TXT_Closing_Merriday"),
  fx("SkTr_TXT_FX_MerridayStarborn", { cat: "merriday", text: "CLIENT: a Starborn survey" }),
  fx("SkTr_TXT_FX_MerridayArtifact", { speaker: "Merriday", text: "Wants the artifacts. Paid well." }),
] });

// lines
const whole = { ...idx("Mags_m9"), line_key: "FX_whole_noinfo", source_infos: "" };
const splice = { ...idx("Brask_c1"), line_key: "FX_splice_wrongref", source_ref: "story/dialogue/tally-brask.md:1" };
const vsplice = { ...idx("Brask_c1"), line_key: "FX_vanilla_splice", speaker: "Delgado" };
const splice2 = { ...idx("Brask_c1"), line_key: "FX_splice_notdialogue", source_ref: "story/content/misc-gaps.md:89" };
write("lines", {
  "data/rows.json": [real("SkTr_TXT_Probation_Retry"), fx("Mags_m9")],
  "index.csv": csv([idx("Mags_m9"), idx("Brask_c1"), whole, splice, splice2, vsplice]),
  "stage-maps.json": [mapOf("SkTr_Story_FX", [{ stage: 10, beat: "fixture", lines: ["Mags_m9", "Brask_c1", "Nope_x1", "FX_whole_noinfo", "FX_splice_wrongref", "FX_splice_notdialogue", "FX_vanilla_splice"], texts: [] }])],
});

// stagemaps
write("stagemaps", {
  "data/rows.json": [
    { ...real("SkTr_TXT_Probation_Retry"), quest: "SkTr_Story_FX", stage: 10 },
    fx("SkTr_TXT_FX_Unplaced", { quest: "SkTr_Story_FX", stage: 20 }),
    fx("SkTr_TXT_FX_WrongStage", { quest: "SkTr_Story_FX", stage: 30 }),
    fx("SkTr_TXT_FX_NoMap", { quest: "SkTr_Story_Nowhere", stage: 10 }),
  ],
  "stage-maps.json": [
    mapOf("SkTr_Story_FX", [
      { stage: 10, beat: "ok", lines: [], texts: ["SkTr_TXT_Probation_Retry", "SkTr_TXT_FX_Missing"] },
      { stage: 20, beat: "dup a", lines: [], texts: [] },
      { stage: 40, beat: "wrong stage home", lines: [], texts: ["SkTr_TXT_FX_WrongStage"] },
    ]),
    mapOf("SkTr_Story_FXNoTitle", [{ stage: 10, beat: "journal quest with no title", lines: [], texts: [] }], { journal: true }),
    mapOf("SkTr_Story_FXDup", [{ stage: 10, beat: "a", lines: [], texts: [] }, { stage: 10, beat: "b", lines: [], texts: [] }]),
  ],
});

// limits
const limits = JSON.parse(read("docs/text/limits.json"));
limits.fields["QUST.FULL"].measured += 1;
limits.fields["QUST.NNAM"].limit = 80;
write("limits", {
  "data/rows.json": [
    real("SkTr_TXT_Story_Sworn_S030_Obj1"),
    real("SkTr_TXT_Settings_Layer_Cityshadows"),
    real("SkTr_TXT_Callsign_Pick"),
    fx("SkTr_TXT_FX_LongObjective", { record: "QUST.NNAM", text: "Find the hunter who sold your landing, then follow the trail all the way to the end of the line" }),
    fx("SkTr_TXT_FX_TokenObjective", { record: "QUST.NNAM", text: "Meet [hunter] at [location] in [system]" }),
    fx("SkTr_TXT_FX_LongButton", { record: "MESG.DESC", text: "Pick.", buttons: ["[Tell them you will think about it and come back later]"] }),
    fx("SkTr_TXT_FX_UnknownToken", { text: "Bring it to [secret]." }),
    fx("SkTr_TXT_FX_LongTitle", { record: "BOOK.DESC", title: "A slate title far too long for any book name" }),
  ],
  "limits.json": limits,
});

// d227: the debt slate is broken, the receipt is clean
const debt = real("SkTr_TXT_D227_DebtSlate");
debt.text = "Your debt is paid in full. I buy my own paper back. - B.";
write("d227", {
  "data/rows.json": [debt, real("SkTr_TXT_D227_Receipt")],
  "stage-maps.json": maps.filter((m) => m.quest === "SkTr_Story_Betrayal"),
});
const rec = real("SkTr_TXT_D227_Receipt");
rec.text = "PAID IN-FULL. Account: [codename]. - B.";
rec.when = "when the betrayal applies";
write("d227-receipt", {
  "data/rows.json": [real("SkTr_TXT_D227_DebtSlate"), rec],
  "stage-maps.json": maps.filter((m) => m.quest === "SkTr_Story_Betrayal").map((m) => ({ ...m, stages: m.stages.map((s) => ({ ...s, texts: (s.texts || []).filter((t) => t !== "SkTr_TXT_D227_Receipt") })) })),
});

// d227-pending: the debt slate still waits for review (drafted, for-review, no approval cited); the receipt is clean
const pend = real("SkTr_TXT_D227_DebtSlate");
pend.status = "for-review";
pend.basis = "drafted";
pend.src = pend.src.filter((c) => !c.startsWith("plan/asks/"));
write("d227-pending", {
  "data/rows.json": [pend, real("SkTr_TXT_D227_Receipt")],
  "stage-maps.json": maps.filter((m) => m.quest === "SkTr_Story_Betrayal"),
});

// coverage
const cov = JSON.parse(read("docs/text/coverage.json"));
cov.items = cov.items.filter((i) => i.phrase !== "board-contract postings");
cov.items.find((i) => i.phrase === "rank-up messages").covers.push("id:SkTr_TXT_RankUp_Trackers_1");
cov.items.find((i) => i.phrase === "Commendation lines").covers.push("id:SkTr_TXT_FX_NoSuchRow");
cov.items.push({ phrase: "a phantom output the plan never lists", covers: ["cat:quest"] });
write("coverage", { "coverage.json": cov });

console.log("fixtures written under tests/gates/WP-079/fixtures/");
