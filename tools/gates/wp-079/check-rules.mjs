#!/usr/bin/env node
// leaf-wp-079.1 content rules on docs/text/data/*.json and docs/text/stage-maps.json.
//
//   --rule broker     D135: no text gives the Broker a gender. A Broker card (speaker Broker) carries no gendered
//                     word unless docs/text/d135-allow.json lists that exact phrase as being about someone else
//                     (an allow entry whose phrase is no longer in its row fails, so the list cannot go stale);
//                     any other text never puts a gendered word in the same sentence as "Broker".
//   --rule d139       D61/D139: a hunter's own text names no other hunter; no text names a hunter next to a
//                     changed-state word (replaced, promoted, took over, successor, vacancy, in place of, ...).
//   --rule listing    D220 "listing fees": no text says "replacement fee"; the index's Broker invoice says "listing fees".
//   --rule d220       the other D220 build rules (callsign pick, Unknown, Merriday's default client, Delgado's
//                     counter-offer, the DS-2 panels, Mags's T3 line, Shinya's line, Marrick's tip-offs, the
//                     probation retry slate, Dead Letter's giver and place).
//   --rule d232       first-mark texts name the warrant, never a victim.
//   --rule d230       save-keyed texts (the Fleet-outcome and client slate lines) carry one CLIENT or REASON line only,
//                     and never speak of crews joining, spawning or switching (a crew named as the client is allowed).
//   --rule merriday   Merriday's texts carry no Starborn hint (D90, D168: ordinary in run 1).
//   --rule lines      every spoken line a stage map uses is in docs/dialogue-index.csv; vanilla-voice lines (WHOLE,
//                     TRIM) carry a vanilla INFO; new characters' lines (SPLICE, TEXT) are in their story/dialogue
//                     file at the line the index cites.
//   --rule stagemaps  every row with a quest is placed on that quest's stage map (and stage, if it names one); every
//                     text a stage map lists exists; every journal quest has a title row or a question.
//   --rule limits     every text, title and button fits docs/text/limits.json (tokens counted at their width), and
//                     every measured value there matches a fresh measurement of the xEdit dumps.
// Controls: --data/--stage-maps/--index/--allow <fixture> --must-flag k1,k2 --must-pass k3.
import path from "node:path";
import { run, argValue, projectDir, loadRows, loadStageMaps, readText, readJson, citeLines, norm, decide, rowStrings, parseCsv, REPO_ROOT } from "./lib.mjs";
import { measure } from "../../text/measure-limits.mjs";

const GENDERED = /\b(he|him|his|himself|she|her|hers|herself|man|woman|sir|ma'am|madam|lady|gentleman|mister|mr|mrs|ms|miss)\b/i;
const CHANGED = /\b(replac\w*|promot\w*|took over|taken over|takes over|successor|vacan\w*|in place of|stepped up|moved up|new boss|now leads|took (his|her|their) (seat|place|slot))\b/i;

// D230: save-keyed text never switches, adds or spawns crews (a crew named as the client is fine).
const CREW_CHANGE = /\b(spawn\w*|enabl\w*|buff\w*|associate\w*|wing(s|man|men)?|reinforc\w*)\b|\bcrews?\b[^.]*\b(join|joins|joined|ride|rides|arrive|arrives|come|comes|added|switch\w*|sent|send|sends|hunt|hunts)\b/i;

function loadIndex(argv) {
  const file = path.resolve(REPO_ROOT, argValue(argv, "--index", "docs/dialogue-index.csv"));
  return new Map(parseCsv(readText(file)).map((r) => [r.line_key, r]));
}

// The 26 hunters with a fixed slot (and the Fleet leader) from docs/roster.md, with the words that name them.
function loadRoster() {
  const text = readText(path.join(REPO_ROOT, "docs", "roster.md"));
  const at = text.indexOf("<!-- wp031:table roster -->");
  if (at < 0) throw new Error("roster table marker not found");
  const out = [];
  for (const l of text.slice(at).split("\n").slice(3)) {
    if (!l.startsWith("|")) break;
    const c = l.split("|").map((s) => s.trim());
    const slot = c[1];
    const name = c[2].replace(/\(.*?\)/g, "").trim();
    const parts = name.split(/\s+/);
    const words = new Set([name, parts[parts.length - 1]]);
    if (parts.length > 1) words.add(parts[0]);
    const code = c[3];
    if (code && code !== "-") words.add(code.replace(/^Captain /, ""));
    out.push({ slot, name, words: [...words] });
  }
  if (out.length < 27) throw new Error("roster table has " + out.length + " rows, expected 27");
  return out;
}

const hasWord = (text, w) => new RegExp("(^|[^A-Za-z'])" + w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "(?![A-Za-z])").test(text);

function owner(r, roster) {
  if (r.hunter) return roster.find((h) => h.slot === r.hunter) || null;
  return roster.find((h) => h.words.includes(r.speaker)) || null;
}

function sentences(s) {
  return String(s).split(/(?<=[.!?])\s+|\n/).filter(Boolean);
}

run(async () => {
  const argv = process.argv.slice(2);
  const rule = argValue(argv, "--rule", "");
  const project = projectDir(argv);
  const rows = loadRows(argv);
  const byId = new Map(rows.map((r) => [r.id, r]));
  const failures = [];
  const fail = (key, msg) => failures.push({ key, msg });
  const notes = [];

  if (rule === "broker") {
    const allowFile = path.resolve(REPO_ROOT, argValue(argv, "--allow", "docs/text/d135-allow.json"));
    const allow = readJson(allowFile);
    const used = new Set();
    let cards = 0;
    for (const r of rows) {
      const strings = rowStrings(r);
      if (r.speaker === "Broker") {
        cards++;
        for (const s of strings)
          for (const sen of sentences(s)) {
            if (!GENDERED.test(sen)) continue;
            const a = allow.findIndex((e) => e.id === r.id && sen.includes(e.phrase));
            if (a >= 0) used.add(a);
            else fail(r.id, "gendered word in a Broker card: " + sen);
          }
      } else {
        for (const s of strings)
          for (const sen of sentences(s)) if (/\bBroker\b/.test(sen) && GENDERED.test(sen)) {
            const a = allow.findIndex((e) => e.id === r.id && sen.includes(e.phrase));
            if (a >= 0) used.add(a);
            else fail(r.id, "gendered word beside the Broker: " + sen);
          }
      }
    }
    allow.forEach((e, i) => {
      if (!e.about || !e.src) fail("allow:" + i, "allow entry has no 'about' or 'src'");
      else {
        const res = citeLines(project, e.src);
        if (res.error || res.line === null) fail("allow:" + i, res.error || "allow source has no line: " + e.src);
        else if (!norm(res.lines[res.line - 1]).includes(norm(e.phrase))) fail("allow:" + i, "allow phrase not on its source line " + e.src);
      }
      if (!used.has(i)) fail("allow:" + i, "stale allow entry (phrase not found in " + e.id + "): " + e.phrase);
    });
    // The stage maps' notes and beats are build text too.
    for (const q of loadStageMaps(argv))
      for (const s of q.stages)
        for (const sen of sentences(s.beat || "")) if (/\bBroker\b/.test(sen) && GENDERED.test(sen)) fail(q.quest + ":" + s.stage, "gendered word beside the Broker: " + sen);
    notes.push("Broker cards checked: " + cards + "; allow entries: " + allow.length);
    return decide(argv, failures, "D135 BROKER UNGENDERED", "CONTROL FLAGGED BROKER", notes);
  }

  if (rule === "d139") {
    const roster = loadRoster();
    let owned = 0;
    for (const r of rows) {
      const own = owner(r, roster);
      if (own) owned++;
      for (const s of rowStrings(r))
        for (const h of roster) {
          if (own && h.slot === own.slot) continue;
          const w = h.words.find((x) => hasWord(s, x));
          if (!w) continue;
          if (own) fail(r.id, own.name + "'s text names another hunter (" + w + ")");
          for (const sen of sentences(s)) if (hasWord(sen, w) && CHANGED.test(sen)) fail(r.id, "names " + w + " beside a changed-state word: " + sen);
        }
    }
    notes.push("rows checked: " + rows.length + "; rows owned by a hunter: " + owned + "; roster entries: " + roster.length);
    return decide(argv, failures, "D139 NO CROSS-HUNTER STATE", "CONTROL FLAGGED D139", notes);
  }

  if (rule === "listing") {
    const index = loadIndex(argv);
    for (const r of rows) for (const s of rowStrings(r)) if (/replacement\s+fees?/i.test(s)) fail(r.id, "says replacement fee");
    for (const [k, x] of index) if (/replacement\s+fees?/i.test(x.text)) fail(k, "index line says replacement fee");
    for (const q of loadStageMaps(argv)) for (const s of q.stages) if (/replacement\s+fees?/i.test(s.beat || "")) fail(q.quest + ":" + s.stage, "beat says replacement fee");
    const inv = [...index.values()].filter((x) => /listing fees/.test(x.text));
    if (!inv.length) fail("index", "no index line says listing fees (the Broker invoice)");
    notes.push("index lines saying listing fees: " + inv.map((x) => x.line_key).join(", "));
    return decide(argv, failures, "LISTING FEES ONLY", "CONTROL FLAGGED LISTING", notes);
  }

  if (rule === "d220") {
    const index = loadIndex(argv);
    const maps = loadStageMaps(argv);
    const stage = (q, n) => (maps.find((m) => m.quest === q) || { stages: [] }).stages.find((s) => s.stage === n);
    const need = (id, test, msg) => {
      const r = byId.get(id);
      if (!r) return fail(id, "row missing");
      if (!test(r)) fail(id, msg);
    };
    need("SkTr_TXT_Callsign_Pick", (r) => r.quest === "SkTr_Story_BuyIn" && (r.buttons || []).length === 10 && r.buttons.every((b) => /^\[callsign \d+\]$/.test(b)), "callsign pick is not 10 vanilla-callsign buttons at Buy-In");
    need("SkTr_TXT_Callsign_Unknown", (r) => r.text === "Unknown", "independent players' codename is not exactly Unknown");
    need("SkTr_TXT_Merriday_ClientDefault", (r) => r.text === "CLIENT: Private survey firm", "Merriday's default client is not Private survey firm");
    need("SkTr_TXT_Deal_DS1_Panel", (r) => (r.buttons || []).includes("[Push for more]") && /30 days/.test(r.text), "DS-1 panel lacks the one counter-offer button or the 30-day truce");
    need("SkTr_TXT_Deal_DS1_CounterWin", (r) => /\+15,000/.test(r.text) && r.speaker === "system", "counter-offer win is not the +15,000 text panel");
    need("SkTr_TXT_Deal_DS1_CounterFail", (r) => r.text === "He doesn't move on the price." && r.speaker === "system", "counter-offer fail is not the one text line");
    for (const id of ["SkTr_TXT_Deal_DS2_Panel", "SkTr_TXT_Deal_DS2_PanelT5"])
      need(id, (r) => r.text.includes("This doesn't square you with Mags.") && /30 days/.test(r.text), "DS-2 panel does not say it doesn't square you with Mags, or lacks 30 days");
    need("SkTr_TXT_Deal_DS3_Panel", (r) => /30 days/.test(r.text), "DS-3 truce is not 30 days");
    const s52 = stage("SkTr_Story_TrackerFinale", 52);
    if (!s52 || JSON.stringify(s52.lines) !== JSON.stringify(["Mags_m9"]) || s52.texts.length) fail("Mags_T3", "TrackerFinale stage 52 is not Mags_m9 alone");
    if (!index.get("Mags_m9") || index.get("Mags_m9").text !== "Don't come back.") fail("Mags_T3", "index line Mags_m9 is not exactly \"Don't come back.\"");
    for (const r of rows) if (r.quest === "SkTr_Story_TrackerFinale" && r.stage === 52) fail(r.id, "a text row sits beside Mags's only line");
    const s25 = stage("SkTr_Story_Burned", 25);
    if (!s25 || JSON.stringify(s25.lines) !== JSON.stringify(["Shinya_s4"]) || s25.texts.length) fail("Shinya", "Burned stage 25 is not Shinya_s4 alone");
    const sh = index.get("Shinya_s4");
    if (!sh || !/^If there was another way\b.*Forget it\. I'm done\.$/.test(sh.text)) fail("Shinya", "index line Shinya_s4 is not the no-way-back line");
    const roster = loadRoster();
    for (const r of rows.filter((x) => /^SkTr_TXT_Marrick_Tip/.test(x.id))) {
      for (const h of roster) if (h.slot !== "SkTr_Slot_Mantis_Marrick" && h.words.some((w) => hasWord(r.text, w))) fail(r.id, "Marrick tip-off names a hunter");
      if (!/\byour?\b/i.test(r.text)) fail(r.id, "Marrick tip-off is not about the player's own danger");
    }
    if (rows.filter((x) => /^SkTr_TXT_Marrick_Tip/.test(x.id)).length < 1) fail("SkTr_TXT_Marrick_Tip", "no Marrick tip-off rows");
    need("SkTr_TXT_Probation_Retry", (r) => r.text === "One more chance. Don't make me sorry." && /^SkTr_Story_Probation/.test(r.quest), "probation retry slate missing or changed");
    const dl = rows.filter((r) => r.quest === "SkTr_Story_DeadLetter");
    if (!dl.some((r) => /Abram Lusk/.test(r.text) && /The Well/.test(r.text))) fail("DeadLetter", "Dead Letter does not name Abram Lusk at The Well");
    if (!dl.some((r) => /\bKryx\b/.test(r.text))) fail("DeadLetter", "Dead Letter does not happen in Kryx");
    notes.push("D220 rules checked on " + rows.length + " rows and " + maps.length + " stage maps");
    return decide(argv, failures, "D220 RULES MET", "CONTROL FLAGGED D220", notes);
  }

  if (rule === "d232") {
    // Words a first-mark text may carry: organisations, places and slate labels; any other capitalised word is
    // treated as a possible personal name.
    const OK = new Set(["CLIENT", "FILE", "OPENED", "Warrant", "The", "Freestar", "Collective", "Akila", "City", "UC", "New", "Atlantis",
      "Crimson", "Fleet", "Wanted", "Act", "Trackers", "Alliance", "Ryujin", "Industries", "R", "Hope"]);
    const fm = rows.filter((r) => r.cat === "firstmark" && /^SkTr_TXT_FirstMark_/.test(r.id));
    if (fm.length < 2) fail("firstmark", "fewer than 2 first-mark rows");
    for (const r of fm) {
      const t = r.text.replace(/\[[^\]]+\]/g, "");
      for (const w of t.match(/\b[A-Z][A-Za-z']*/g) || []) if (!OK.has(w)) fail(r.id, "possible personal name in a first-mark text: " + w);
      if (/\b(victim|murder(ed)? of [A-Z]|killed [A-Z])/i.test(r.text)) fail(r.id, "first-mark text names a victim");
    }
    const tr = byId.get("SkTr_TXT_FirstMark_ClientTracker");
    if (!tr || !tr.text.includes("killing of an Alliance agent")) fail("SkTr_TXT_FirstMark_ClientTracker", "Tracker first mark does not name the warrant (killing of an Alliance agent)");
    const dos = byId.get("SkTr_TXT_FirstMark_Dossier");
    if (!dos || !/\[warrant\]/.test(dos.text) || !/normal schedule/.test(dos.text)) fail("SkTr_TXT_FirstMark_Dossier", "first-mark dossier does not name the warrant token and the normal schedule");
    notes.push("first-mark rows checked: " + fm.length);
    return decide(argv, failures, "D232 WARRANT NOT VICTIM", "CONTROL FLAGGED D232", notes);
  }

  if (rule === "d230") {
    const sk = rows.filter((r) => r.save_keyed);
    if (sk.length < 5) fail("save_keyed", "fewer than 5 save-keyed rows");
    for (const r of sk) {
      if (/\n/.test(r.text)) fail(r.id, "save-keyed text has more than one line");
      if (!/^(CLIENT|REASON): \S/.test(r.text)) fail(r.id, "save-keyed text is not a CLIENT or REASON line");
      if (r.buttons || r.title) fail(r.id, "save-keyed text carries a title or buttons");
      // A client may be a crew ("Rake's old crew"); what D230 forbids is a slate that changes who spawns or joins.
      if (CREW_CHANGE.test(r.text)) fail(r.id, "save-keyed text speaks of crews or spawns");
    }
    notes.push("save-keyed rows: " + sk.length);
    return decide(argv, failures, "D230 SLATE TEXT ONLY", "CONTROL FLAGGED D230", notes);
  }

  if (rule === "merriday") {
    const bad = /\b(starborn|unity|universe|universes|go(ing)? through|artifacts?|powers?|temple|hunter of hunters)\b/i;
    const mr = rows.filter((r) => r.cat === "merriday" || r.hunter === "SkTr_Slot_Starborn_Merriday" || r.speaker === "Merriday" || /\bMerriday\b/.test(r.text));
    for (const r of mr) for (const s of rowStrings(r)) if (bad.test(s)) fail(r.id, "Starborn hint in a Merriday text: " + s.match(bad)[0]);
    if (mr.length < 3) fail("merriday", "fewer than 3 Merriday rows");
    notes.push("Merriday rows checked: " + mr.length);
    return decide(argv, failures, "MERRIDAY RUN-1 PLAIN", "CONTROL FLAGGED MERRIDAY", notes);
  }

  if (rule === "lines") {
    const index = loadIndex(argv);
    // Our own characters (the roster hunters and Juno Sayle) may have spliced lines; anyone else is a vanilla NPC.
    const own = new Set(loadRoster().flatMap((h) => h.words));
    let n = 0;
    for (const q of loadStageMaps(argv))
      for (const s of q.stages)
        for (const k of s.lines || []) {
          n++;
          const x = index.get(k);
          const key = q.quest + ":" + s.stage + ":" + k;
          if (!x) {
            fail(key, "line key not in docs/dialogue-index.csv");
            continue;
          }
          if (!["WHOLE", "TRIM", "SPLICE", "PLAYER", "SILENT", "TEXT"].includes(x.tag)) fail(key, "unknown tag " + x.tag);
          if (["WHOLE", "TRIM"].includes(x.tag) && !/^[0-9A-F]{8}/.test(x.source_infos)) fail(key, "vanilla-voice line has no vanilla INFO");
          if (x.tag === "SPLICE" && !own.has(x.speaker)) fail(key, "vanilla NPC " + x.speaker + " speaks a spliced line, not a whole or trimmed one");
          if (["SPLICE", "TEXT"].includes(x.tag)) {
            if (!/^story\/dialogue\//.test(x.source_ref)) fail(key, "new character's line is not from a story/dialogue file: " + x.source_ref);
            const res = citeLines(project, x.source_ref);
            if (res.error) fail(key, res.error);
            else {
              const win = norm(res.lines.slice(res.line - 1, res.line + 3).join(" "));
              if (!win.includes(norm(x.text).slice(0, 40))) fail(key, "line text not at " + x.source_ref);
            }
          }
        }
    // No text row is a spoken line: every record field is a text field (schema rule), and no row speaks for a vanilla NPC.
    for (const r of rows) if (index.has(r.id)) fail(r.id, "text row reuses a dialogue line key");
    notes.push("stage-map line references checked: " + n);
    return decide(argv, failures, "STAGE MAP LINES RESOLVE", "CONTROL FLAGGED LINES", notes);
  }

  if (rule === "stagemaps") {
    const maps = loadStageMaps(argv);
    const qfile = path.resolve(REPO_ROOT, argValue(argv, "--questions", "docs/parts/WP-079/questions-for-stephen.md"));
    const questions = readText(qfile);
    const placed = new Map();
    let stages = 0;
    for (const q of maps) {
      if (!/^SkTr_(Story|Contract)_[A-Za-z0-9_]+$/.test(q.quest)) fail(q.quest, "bad quest EditorID");
      if (!Array.isArray(q.d) || !q.d.length || !q.src) fail(q.quest, "stage map has no D-ID or source");
      else {
        const res = citeLines(project, q.src);
        if (res.error) fail(q.quest, res.error);
        else if (!norm(res.lines[res.line - 1]).includes(norm(q.quote || ""))) fail(q.quest, "stage map quote not at " + q.src);
      }
      if (q.journal) {
        if (q.title && !byId.has(q.title)) fail(q.quest, "title row missing: " + q.title);
        if (!q.title) {
          const m = /\b(Q-\d\d)\b/.exec(q.notes || "");
          if (!m || !questions.includes("## " + m[1])) fail(q.quest, "journal quest has neither a title row nor a question");
        }
      }
      const seenStage = new Set();
      for (const s of q.stages) {
        stages++;
        if (!Number.isInteger(s.stage) || s.stage < 0 || s.stage > 65535) fail(q.quest, "bad stage index " + s.stage);
        if (seenStage.has(s.stage)) fail(q.quest, "duplicate stage " + s.stage);
        seenStage.add(s.stage);
        for (const t of s.texts || []) {
          if (!byId.has(t)) fail(q.quest + ":" + s.stage, "text row missing: " + t);
          placed.set(t + "@" + q.quest, s.stage);
        }
      }
      if (q.title) placed.set(q.title + "@" + q.quest, null);
    }
    for (const r of rows) {
      if (!r.quest) continue;
      const k = r.id + "@" + r.quest;
      const q = maps.find((m) => m.quest === r.quest);
      if (!q) fail(r.id, "quest " + r.quest + " has no stage map");
      else if (!placed.has(k)) fail(r.id, "row not placed on the " + r.quest + " stage map");
      else if (r.stage !== undefined && r.stage !== null && placed.get(k) !== r.stage) fail(r.id, "row says stage " + r.stage + ", stage map places it at " + placed.get(k));
    }
    notes.push("stage maps: " + maps.length + "; stages: " + stages + "; rows placed: " + placed.size);
    return decide(argv, failures, "STAGE MAPS COMPLETE", "CONTROL FLAGGED STAGEMAPS", notes);
  }

  if (rule === "limits") {
    const lim = readJson(path.resolve(REPO_ROOT, argValue(argv, "--limits", "docs/text/limits.json")));
    if (!argv.includes("--skip-measure")) {
      const fresh = measure(project);
      for (const [k, f] of Object.entries(lim.fields)) {
        const m = fresh[f.source];
        if (!m) fail("limits:" + k, "no measurement for " + f.source);
        else if (m.max !== f.measured || m.n !== f.n) fail("limits:" + k, "limits.json says " + f.source + " max " + f.measured + " n " + f.n + ", the dumps say max " + m.max + " n " + m.n);
        if (f.limit > f.measured && !f.house) fail("limits:" + k, "limit above the measured vanilla maximum without a cited house cap");
        if (f.house && citeLines(project, f.house).error) fail("limits:" + k, "house cap source missing: " + f.house);
      }
    }
    const width = (s) => String(s).replace(/\[([^\]\n]+)\]/g, (_, t) => "x".repeat(lim.token_width[t] ?? lim.token_width.default)).length;
    const cap = (field) => (lim.fields[field] || {}).limit;
    const known = new Set(lim.tokens || []);
    let n = 0;
    for (const r of rows) {
      for (const s of [r.text, r.title || ""])
        for (const m of s.matchAll(/\[([^\]\n]+)\]/g)) if (!known.has(m[1])) fail(r.id, "unknown token [" + m[1] + "]");
      const checks = [["text", r.text, lim.row_text[r.record]], ["title", r.title, lim.row_title[r.record]]];
      // A button written whole in brackets is its label; [callsign N] is a token.
      for (const b of r.buttons || []) checks.push(["button", /^\[callsign \d+\]$/.test(b) ? b : b.replace(/^\[(.*)\]$/, "$1"), lim.row_button]);
      for (const [what, s, field] of checks) {
        if (s === undefined) continue;
        n++;
        const c = cap(field);
        if (!c) fail(r.id, "no limit for " + r.record + " " + what);
        else if (width(s) > c) fail(r.id, what + " is " + width(s) + " characters, over the " + field + " limit of " + c);
      }
    }
    notes.push("strings measured: " + n);
    return decide(argv, failures, "TEXT FITS LIMITS", "CONTROL FLAGGED LIMITS", notes);
  }

  throw new Error("--rule must be broker, d139, listing, d220, d232, d230, merriday, lines, stagemaps or limits");
});
