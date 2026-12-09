// Fixed facts the dialogue tools need that are not tables in the story files: which file belongs to whom,
// the voice type of each speaker (cross-checked against the README voice table by
// tools/gates/wp-033/check-voice-table.mjs, so a drift fails a gate), and which characters are hunters.
// Every entry cites its story source.

export const CHARACTER_FILES = [
  "juno-sayle.md",
  "patience-varrick.md",
  "tally-brask.md",
  "plumb-and-mags.md",
  "marrick.md",
  "merriday.md",
  "boss-hunters.md",
  "vanilla-characters.md",
];

export const FILE_OWNER = {
  "juno-sayle.md": "Juno",
  "patience-varrick.md": "Patience",
  "tally-brask.md": "Brask",
  "marrick.md": "Marrick",
  "merriday.md": "Merriday",
};

export const SHEET_DEFAULT = {
  "patience-varrick.md": "Patience",
  "tally-brask.md": "Brask",
  "marrick.md": "Marrick",
  "merriday.md": "Merriday",
  "juno-sayle.md": "Juno",
};

export const VANILLA_SECTION_OWNER = {
  1: "Agent No. 1",
  2: "Inevitable",
  3: "Shinya",
  4: "Delgado",
  5: "Juno",
  6: "Companions",
  7: "Roach",
  8: "Betty",
};

// Speaker (as written in the Speaker column) -> voice type. Source: story/dialogue/README.md "Voice
// assignment" (backticked types) and the section headings of vanilla-characters.md; companions' own voice
// types are the ones the ransom CSV names (research/vanilla-voices/story-lines/kidnap-ransom-lines.csv).
export const VOICE_TYPE = {
  Juno: "crimsonfleetfemale03",
  Patience: "genericfemale10",
  Brask: "crimsonfleetmale01",
  Plumb: "genericmale02",
  Mags: "crimsonfleetfemale01",
  Marrick: "genericmalerough",
  Merriday: "genericmale03",
  Tick: "spacermale01",
  Harrow: "eclipticfemale01",
  Pell: "marinemale01",
  Rhee: "eclipticmale01",
  "Agent No. 1": "sfbgs003_npcxagentno1",
  Inevitable: "sfbgs003_npcfinevitable",
  Shinya: "npcmshinyavoss",
  Delgado: "npcmdelgado",
  Sarah: "npcfsarahmorgan",
  Walter: "npcmwalterstroud",
  Andreja: "npcfandreja",
  Sam: "npcmsamcoe",
  Barrett: "npcmbarrett",
  Kidnapper: "crimsonfleetmale04",
  Roach: "sfbgs003_npcmroach",
  Betty: "npcfbettyhowser",
};

// README voice-table label -> Speaker column value (for the cross-check).
export const README_CHARACTER = {
  "Patience (Odile Varrick)": ["Patience"],
  "Tally Brask": ["Brask"],
  Plumb: ["Plumb"],
  "Mags Coyle": ["Mags"],
  "Joss Marrick": ["Marrick"],
  "Hollis Merriday": ["Merriday"],
  "Tick Tolliver": ["Tick"],
  "Ines Harrow": ["Harrow"],
  "Augustin Pell": ["Pell"],
  "Lasko Rhee": ["Rhee"],
  "Captain Juno Sayle": ["Juno"],
  "Agent No. 1": ["Agent No. 1"],
  Inevitable: ["Inevitable"],
  "Shinya Voss": ["Shinya"],
  Delgado: ["Delgado"],
  "Sarah, Andreja, Sam, Barrett, Walter": ["Sarah", "Andreja", "Sam", "Barrett", "Walter"],
  Roach: ["Roach"],
  "Betty Howser": ["Betty"],
  "Template kidnapper": ["Kidnapper"],
  "The Broker": [],
};

// The ten named hunters of story/dialogue/ (README "Files": rivals, betrayed allies, Marrick, Merriday,
// tier bosses) and the name tokens each is known by in the story files (file headings and the narrative
// cast, §2). The 16 minors are read from story/content/minor-hunters.md at run time.
export const NAMED_HUNTERS = {
  Patience: ["Patience", "Odile", "Varrick"],
  Brask: ["Brask", "Tally", "Teodor"],
  Plumb: ["Plumb"],
  Mags: ["Mags", "Marguerite", "Coyle"],
  Marrick: ["Marrick", "Joss"],
  Merriday: ["Merriday", "Hollis"],
  Tick: ["Tick", "Tolliver", "Bram"],
  Harrow: ["Harrow", "Ines"],
  Pell: ["Pell", "Augustin"],
  Rhee: ["Rhee", "Lasko"],
};

export const VOICED_KINDS = new Set(["WHOLE", "TRIM", "SPLICE"]);
export const FILTERED_STAGINGS = new Set(["helmet", "hail", "comms", "PA", "after-escape"]);
export const REMOTE_STAGINGS = new Set(["hail", "comms", "PA", "after-escape"]);
export const STAGINGS = ["in-person", "helmet", "hail", "comms", "PA", "after-escape", "prop"];

// Speaker source per staging (README "Staging and speaker model").
export const SPEAKER_SOURCE = {
  "in-person": "own ref",
  helmet: "own ref",
  hail: "speaker actor",
  comms: "speaker actor",
  "after-escape": "speaker actor",
  PA: "talking activator",
  prop: "-",
};

export function speakerSource(staging) {
  if (!staging) return "";
  return [...new Set(staging.split("/").map((s) => SPEAKER_SOURCE[s] || "?"))].join("/");
}

export function slug(name) {
  if (name === "Agent No. 1") return "AgentNo1";
  return name.replace(/[ .]/g, "");
}

export function voiceTypeOf(speaker) {
  return VOICE_TYPE[speaker] || "";
}

export function isNamedHunter(speaker) {
  return Object.prototype.hasOwnProperty.call(NAMED_HUNTERS, speaker);
}
