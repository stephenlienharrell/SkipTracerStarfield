// Parser for story/dialogue/*.md, story/content/minor-hunters.md and story/dialogue/README.md.
// Reads only; never writes a story file. The line keys are the ones the research parser
// (research/vanilla-voices/tools/cutlist/parse.py, audit P-45 / VO-06) writes, so the repo index and
// research/vanilla-voices/08-line-index.csv share one key per line.
import path from "node:path";
import { existsSync } from "node:fs";
import { readLines, readText } from "./util.mjs";
import { CHARACTER_FILES, FILE_OWNER, SHEET_DEFAULT, VANILLA_SECTION_OWNER, slug, voiceTypeOf, VOICED_KINDS } from "./model.mjs";

export function kindOf(tag) {
  if (tag.startsWith("[WHOLE")) return "WHOLE";
  if (tag.startsWith("[TRIM")) return "TRIM";
  if (tag.startsWith("[SPLICE]")) return "SPLICE";
  if (tag.startsWith("[PLAYER")) return "PLAYER";
  if (tag.startsWith("[SILENT")) return "SILENT";
  if (tag.startsWith("[TEXT")) return "TEXT";
  if (tag.startsWith("[GAP")) return "GAP";
  return "?";
}

function cutCount(tag) {
  const m = /(\d+) cuts?\b/.exec(tag);
  return m ? Number(m[1]) : null;
}

function ownerOf(row) {
  if (VOICED_KINDS.has(row.kind)) return row.speaker;
  if (FILE_OWNER[row.file]) return FILE_OWNER[row.file];
  if (row.file === "vanilla-characters.md") return VANILLA_SECTION_OWNER[row.section.split(".")[0]] || "Vanilla";
  return row.section.split(" ")[0];
}

export function lineKey(row) {
  const o = slug(ownerOf(row));
  if (VOICED_KINDS.has(row.kind)) return o + "_" + row.id;
  return (row.kind === "TEXT" ? "TEXT" : "PLAYER") + "_" + o + "_" + row.id;
}

const ROW_ID = /^[a-z]{1,3}\d+[a-z]?$/;
const TAG_CELL = /^\[(WHOLE|TRIM|SPLICE|PLAYER|SILENT|TEXT|GAP)\b/;
const GENERIC_LABEL = /^(Quest|Beat|Situation|Trigger|Voice notes|Patent guard|Role)\b/i;

// Parse every character file. Returns { rows, sheets, problems }.
// rows: one per dialogue table row; sheets: Map "<file>|<speaker>|<id>" -> build sheet entry.
export function parseDialogue(dialogueDir, opts = {}) {
  const rows = [];
  const sheets = new Map();
  const problems = [];
  for (const file of CHARACTER_FILES) {
    if (opts.allowMissing && !existsSync(path.join(dialogueDir, file))) continue;
    const lines = readLines(path.join(dialogueDir, file));
    let sheetOwner = null;
    let section = "";
    let questLine = "";
    let block = "";
    let character = "";
    let inFence = false;
    lines.forEach((l, idx) => {
      const ln = idx + 1;
      if (/^\s*```/.test(l)) inFence = !inFence;
      if (inFence) return;
      if (l.startsWith("## ")) {
        const m = /^## Build sheet(?:: ([\w. ]+))?/.exec(l);
        if (m) {
          sheetOwner = (m[1] || SHEET_DEFAULT[file] || "?").trim();
          return;
        }
        sheetOwner = null;
        section = l.slice(3).trim();
        questLine = "";
        block = "";
        // A "## Name" heading with no number starts a character part (plumb-and-mags.md, boss-hunters.md).
        if (!/^[A-Za-z]+ \d+\.|^\d+\.|^SJ-\d+\./.test(section)) character = section;
        return;
      }
      if (sheetOwner === null && /^\*\*/.test(l)) {
        const q = /\*\*Quest:\*\*\s*([^*]+?)(?:\s*\*\*|$)/.exec(l);
        if (q) questLine = q[1].trim().replace(/\.$/, "");
        const b = /^\*\*([^*]+?)\*\*/.exec(l);
        if (b && !GENERIC_LABEL.test(b[1])) block = b[1].trim().replace(/[.:]$/, "");
        return;
      }
      if (l.startsWith("|") && sheetOwner === null) {
        const c = l.trim().replace(/^\|/, "").replace(/\|$/, "").split("|").map((x) => x.trim());
        if (c.length >= 4 && ROW_ID.test(c[0])) {
          const row = {
            file,
            ln,
            section,
            block,
            character,
            questLine,
            id: c[0],
            speaker: c[1],
            text: c[2],
            tag: c[3],
            notes: c[4] || "",
            staging: c[5] || "",
            kind: kindOf(c[3]),
            cuts: cutCount(c[3]),
          };
          row.key = lineKey(row);
          rows.push(row);
        } else if (c.length >= 4 && TAG_CELL.test(c[3])) {
          problems.push(file + ":" + ln + " dialogue row with a malformed id '" + c[0] + "'");
        }
        return;
      }
      if (sheetOwner !== null && l.startsWith("- **")) {
        const m = /^- \*\*(\w+)\*\* (.*?) -> (.*)$/.exec(l);
        if (!m) {
          problems.push(file + ":" + ln + " build sheet line not understood");
          return;
        }
        const [, sid, text, rhs] = m;
        let frags = [...rhs.matchAll(/\[([^\]]+)\]([0-9A-F]{8})(?:#(\d+))?/g)].map((x) => ({ frag: x[1], info: x[2], resp: x[3] || "" }));
        if (!frags.length) {
          const m2 = /cut from ([0-9A-F]{8})(?:#(\d+))?/.exec(rhs);
          if (m2) frags = [{ frag: text, info: m2[1], resp: m2[2] || "", whole: true }];
        }
        const key = file + "|" + sheetOwner + "|" + sid;
        if (sheets.has(key)) problems.push(file + ":" + ln + " duplicate build sheet entry " + key);
        sheets.set(key, { file, ln, speaker: sheetOwner, id: sid, text, frags, raw: rhs });
      }
    });
  }
  // Parsed details from the tags.
  for (const r of rows) {
    r.voiceType = VOICED_KINDS.has(r.kind) ? voiceTypeOf(r.speaker) : r.kind === "PLAYER" ? "playervoicefemale01+playervoicemale01" : "";
    r.info = "";
    r.resp = "";
    if (r.kind === "WHOLE") r.info = (/\[WHOLE ([0-9A-F]{8})\]/.exec(r.tag) || [])[1] || "";
    if (r.kind === "PLAYER") r.info = (/\[PLAYER ([0-9A-F]{8})\]/.exec(r.tag) || [])[1] || "";
    if (r.kind === "TRIM") {
      const m = /\[TRIM ([0-9A-F]{8})(?: r(\d+))?\]/.exec(r.tag) || [];
      r.info = m[1] || "";
      r.resp = m[2] || "";
    }
    if (r.kind === "SPLICE") {
      r.sheet = sheets.get(r.file + "|" + r.speaker + "|" + r.id) || null;
      const one = /1 cut from ([0-9A-F]{8})(?:#(\d+))?/.exec(r.tag);
      r.oneCutInfo = one ? one[1] : "";
    }
  }
  return { rows, sheets, problems };
}

// The 80 picked minor-hunter lines (story/content/minor-hunters.md), keyed MIN<nn>_<slot>.
const SLOT = { "First contact": "first", "Buy-off accepted": "buyoff", "Talk-down accepted": "talkdown", "Defeat / escape": "defeat", "Closing (break)": "closing" };

export function parseMinors(contentDir, opts = {}) {
  const file = path.join(contentDir, "minor-hunters.md");
  if (opts.allowMissing && !existsSync(file)) return { rows: [], hunters: [] };
  const out = [];
  const hunters = [];
  let cur = null;
  readLines(file).forEach((l, idx) => {
    let m = /^### (\d+)\. (.*)$/.exec(l);
    if (m) {
      const nm = /^(.*?), "(.*)"$/.exec(m[2].trim());
      cur = { num: Number(m[1]), heading: m[2].trim(), name: nm ? nm[1] : m[2].trim(), codename: nm ? nm[2] : "", voiceType: "", sex: "" };
      hunters.push(cur);
      return;
    }
    m = /^- \*\*Sex \/ voice:\*\* ([MF]), `([^`]+)`/.exec(l);
    if (m && cur) {
      cur.sex = m[1];
      cur.voiceType = m[2];
      return;
    }
    m = /^\| ([A-Z][^|]*?) \| ([^|]*?) \| ([0-9A-F]{8})\b([^|]*)\|/.exec(l);
    if (m && cur) {
      const label = m[1].startsWith("Closing") ? "Closing (break)" : m[1].replace(/ \([^)]*\)$/, "");
      const slot = SLOT[label];
      if (!slot) throw new Error("minor-hunters.md:" + (idx + 1) + " unknown slot '" + m[1] + "'");
      const nn = String(cur.num).padStart(2, "0");
      out.push({
        file: "../content/minor-hunters.md",
        ln: idx + 1,
        section: cur.heading,
        block: m[1],
        character: cur.name,
        questLine: "",
        id: slot,
        speaker: cur.name,
        minor: cur,
        text: m[2].trim(),
        tag: "[WHOLE " + m[3] + "]",
        notes: m[4].trim(),
        staging: slot === "first" || slot === "defeat" ? "in-person/hail" : "in-person",
        kind: "WHOLE",
        cuts: null,
        info: m[3],
        resp: "",
        voiceType: cur.voiceType,
        key: "MIN" + nn + "_" + slot,
      });
    }
  });
  return { rows: out, hunters };
}

// The Broker's text (broker.md): every printed unit becomes a TEXT row. broker.md has no row ids, so the
// keys are positional inside each B-section: TEXT_Broker_B<nn>_<k>.
export function parseBroker(dialogueDir, opts = {}) {
  if (opts.allowMissing && !existsSync(path.join(dialogueDir, "broker.md"))) return [];
  const lines = readLines(path.join(dialogueDir, "broker.md"));
  const out = [];
  let sec = null;
  let k = 0;
  let quote = null;
  let fence = null;
  const push = (text, ln, how) => {
    if (!sec) return;
    k++;
    out.push({
      file: "broker.md",
      ln,
      section: sec.title,
      block: how,
      character: "Broker",
      questLine: "",
      id: "B" + sec.num + "_" + k,
      speaker: sec.num === "12" ? "Brask (slate)" : "Broker",
      text: text.trim(),
      tag: "[TEXT]",
      notes: "",
      staging: "prop",
      kind: "TEXT",
      cuts: null,
      info: "",
      resp: "",
      voiceType: "",
      key: "TEXT_Broker_B" + sec.num + "_" + k,
    });
  };
  const flushQuote = () => {
    if (quote) push(quote.text, quote.ln, "printed card");
    quote = null;
  };
  lines.forEach((l, idx) => {
    const ln = idx + 1;
    if (fence) {
      if (/^\s*```/.test(l)) {
        push(fence.text.join("\n"), fence.ln, "printed slate");
        fence = null;
      } else fence.text.push(l);
      return;
    }
    if (/^\s*```/.test(l)) {
      flushQuote();
      fence = { ln, text: [] };
      return;
    }
    const h = /^## B-(\d+)\. (.*)$/.exec(l);
    if (h) {
      flushQuote();
      sec = { num: h[1].padStart(2, "0"), title: "B-" + h[1] + ". " + h[2].trim() };
      k = 0;
      return;
    }
    if (l.startsWith("> ")) {
      if (quote) quote.text += "\n" + l.slice(2);
      else quote = { ln, text: l.slice(2) };
      return;
    }
    flushQuote();
    if (!sec) return;
    const dev = /^\*\*Device line:\*\* `([^`]+)`/.exec(l);
    if (dev) {
      push(dev[1], ln, "device line");
      return;
    }
    if (l.startsWith("|") && !/^\|\s*-/.test(l)) {
      const c = l.trim().replace(/^\|/, "").replace(/\|$/, "").split("|").map((x) => x.trim());
      if (c.length >= 2 && !/^(Band|Ending)$/.test(c[0]) && !/^\(B-\d+\)$/.test(c[1])) push(c[1], ln, "table: " + c[0]);
    }
  });
  flushQuote();
  return out;
}

// ---------- README totals (parsed at run time; the gate never holds a literal number) ----------

function num(s) {
  return Number(String(s).replace(/\*/g, "").trim());
}

export function parseReadme(dialogueDir, readmePath) {
  const file = readmePath || path.join(dialogueDir, "README.md");
  const text = readText(file);
  const lines = text.split(/\r?\n/);
  const facts = []; // { name, value, where }
  const add = (name, value, where) => facts.push({ name, value: num(value), where });
  const missing = [];
  // Totals table: | Character | Voiced | WHOLE | TRIM | SPLICE | Before ... |
  const start = lines.findIndex((l) => /^\| Character \| Voiced \| WHOLE \| TRIM \| SPLICE \|/.test(l));
  if (start < 0) missing.push("the totals table (| Character | Voiced | WHOLE | TRIM | SPLICE |)");
  else {
    for (let i = start + 2; i < lines.length && lines[i].startsWith("|"); i++) {
      const c = lines[i].replace(/^\|/, "").replace(/\|$/, "").split("|").map((x) => x.trim());
      const label = c[0].replace(/\*/g, "");
      const where = "README.md:" + (i + 1);
      let who = label;
      const vm = /^Vanilla characters \((.*)\)$/.exec(label);
      if (vm) {
        who = "@vanilla";
        for (const part of vm[1].split(",")) {
          const pm = /^\s*(.*?)\s+(\d+)\s*$/.exec(part);
          if (!pm) missing.push("vanilla breakdown entry '" + part + "' at " + where);
          else add("voiced:" + pm[1].toLowerCase(), pm[2], where);
        }
      } else if (/^All voiced$/i.test(label)) who = "@all";
      add("voiced:" + who.toLowerCase(), c[1], where);
      add("WHOLE:" + who.toLowerCase(), c[2], where);
      add("TRIM:" + who.toLowerCase(), c[3], where);
      add("SPLICE:" + who.toLowerCase(), c[4], where);
    }
  }
  const sentence = (name, re, groups) => {
    const i = lines.findIndex((l) => re.test(l));
    if (i < 0) {
      missing.push(name + " (pattern " + re + ")");
      return;
    }
    const m = re.exec(lines[i]);
    groups.forEach((g, k) => add(g, m[k + 1], "README.md:" + (i + 1)));
  };
  sentence("player choices", /^\*\*Player:\*\* (\d+) choices\. (\d+) cite an existing player line and (\d+) are silent choices\./, ["player:all", "player:PLAYER", "player:SILENT"]);
  sentence("text rows", /^\*\*Text:\*\* (\d+) prop rows in the character files/, ["text:character-files"]);
  sentence(
    "splice sizes",
    /^\*\*Splices by size:\*\* (\d+) one-cut, (\d+) two-cut, (\d+) three-cut, (\d+) four-cut and (\d+) five-cut/,
    ["splice-size:1", "splice-size:2", "splice-size:3", "splice-size:4", "splice-size:5"],
  );
  sentence("distinct masters", /^\*\*Distinct audio files to build:\*\* the (\d+) SPLICE and TRIM rows need \*\*(\d+) distinct audio masters\*\*/, ["built-rows", "distinct-masters"]);
  sentence("minor lines", /^\*\*Not in the (\d+):\*\* the (\d+) minor-hunter lines .*?\((\d+) hunters x (\d+),/, ["voiced:@all-again", "minor:lines", "minor:hunters", "minor:per-hunter"]);
  sentence("filtered WHOLE rows", /Today that is \*\*(\d+) WHOLE rows\*\*/, ["whole-filtered"]);
  sentence("remote lines", /\*\*(\d+) voiced lines can play remotely\*\*/, ["remote"]);
  // Counts by staging and by speaker source.
  const si = lines.findIndex((l) => /^Counts by staging \(voiced lines/.test(l));
  if (si < 0) missing.push("the 'Counts by staging' paragraph");
  else {
    const body = lines[si].replace(/^Counts by staging \([^)]*\):\s*/, "");
    const [stagingPart, rest] = body.split(/\. \*\*\d+ voiced lines can play remotely\*\*/);
    for (const part of stagingPart.split(",")) {
      const m = /^\s*([A-Za-z/-]+(?:\/[A-Za-z-]+)?)\s+(\d+)\s*$/.exec(part);
      if (!m) missing.push("staging count '" + part + "'");
      else add("staging:" + m[1], m[2], "README.md:" + (si + 1));
    }
    const sp = /Speaker source: (.*)\.\s*$/.exec(rest || "");
    if (!sp) missing.push("the 'Speaker source:' list");
    else {
      for (const part of sp[1].split(";")) {
        const m = /^\s*(.*?)\s+(?:\([^)]*\)\s+)?(\d+)\s*$/.exec(part);
        if (!m) missing.push("speaker source '" + part + "'");
        else add("source:" + m[1], m[2], "README.md:" + (si + 1));
      }
    }
  }
  return { facts, missing, file };
}

// Voice-type table of the README: character -> voice type (backticked) or note.
export function parseReadmeVoiceTable(dialogueDir) {
  const lines = readLines(path.join(dialogueDir, "README.md"));
  const start = lines.findIndex((l) => /^\| Character \| Voice type \|/.test(l));
  if (start < 0) throw new Error("README.md has no voice assignment table");
  const out = [];
  for (let i = start + 2; i < lines.length && lines[i].startsWith("|"); i++) {
    const c = lines[i].replace(/^\|/, "").replace(/\|$/, "").split("|").map((x) => x.trim());
    const vt = (/`([^`]+)`/.exec(c[1]) || [])[1] || "";
    out.push({ character: c[0], voiceType: vt, raw: c[1], ln: i + 1 });
  }
  return out;
}
