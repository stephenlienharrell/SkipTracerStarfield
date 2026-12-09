#!/usr/bin/env node
// leaf-wp-031.1 roster checks. One rule per run:
//   node tools/gates/wp-031/check-roster.mjs --rule <rule> [--roster docs/roster.md] [--index docs/dialogue-index.csv]
//        [--project /mnt/project-files] [--must-flag key1,key2]
// Every expected value is read at run time from the project files (story/content, story/dialogue/README.md,
// story/decisions.md) and the repo's docs/dialogue-index.csv; no name, voice or number of the brief is held here.
// Rules: count, extras, voices, sources, slice, weakness, closing, protected, recruit, buyoff, faces, mantis,
// juno, repo, slots, seats. Each prints its success token, or with --must-flag its control token when every planted
// fault key is flagged.
import path from "node:path";
import {
  run, argValue, decide, projectDir, readText, repoFile, norm, loadRoster, loadMinors, loadDossiers, loadClosing,
  loadReadmeVoices, loadDecisions, parseCsv, stripParen, surname, isHunter, isRosterHunter, isAwaiting, tableAfter, markedTables,
} from "./lib.mjs";

const TOKENS = {
  count: "ROSTER COUNT OK",
  extras: "ROSTER EXTRAS OK",
  voices: "ROSTER VOICES MATCH SOURCES",
  sources: "ROSTER MATCHES SOURCES",
  slice: "FIRST SLICE OK",
  weakness: "ONE WEAKNESS EACH",
  closing: "CLOSING BEAT EACH",
  protected: "PROTECTED MARKED",
  recruit: "RECRUITABLE MARKED",
  buyoff: "MERRIDAY BUYABLE",
  faces: "FACES OK",
  mantis: "MANTIS POOL OK",
  juno: "JUNO OK",
  repo: "REPO KIDNAPPER OK",
  slots: "FIXED SLOTS OK",
  seats: "SEAT MAP OK",
};

// The D233 decided draft gives the ships dossiers.md leaves open (Plumb, Mags): its table row names the slot.
const SHIP_DRAFT = ["story", "content", "tuning-and-ship-drafts.md"];
function draftShip(project, slot) {
  const text = readText(path.join(project, ...SHIP_DRAFT));
  const status = (text.match(/^status:\s*(.+)$/m) || [])[1] || "";
  const rows = tableAfter(text, /^## The table/).rows.filter((r) => String(r["Cell"]).includes("`" + slot + "`"));
  if (rows.length !== 1) return { status, value: null };
  const value = rows[0]["Proposed value"];
  return { status, value, name: (value.match(/^\*\*\*([^*]+)\*\*\*/) || [])[1] || null };
}

const fail = (out, key, msg) => out.push({ key, msg });
const keyOf = (s) => String(s).replace(/[^A-Za-z0-9]+/g, "_").replace(/^_|_$/g, "");
const words = (s) => stripParen(s).split(/\s+/).filter(Boolean);
const headingHas = (heading, name) => words(name).every((w) => heading.includes(w));
const codename = (r) => (r.Codename && r.Codename !== "-" ? r.Codename : null);
const tierNum = (r) => Number(String(r.Tier).trim()[0]);
const startsYes = (cell) => /^yes\b/i.test(String(cell).trim());
const startsNo = (cell) => /^no\b/i.test(String(cell).trim());

function namedKey(r) {
  // how the closing-beats and weakness summary tables name a character: codename or surname
  return [codename(r), surname(r.Name)].filter(Boolean);
}

function summaryRow(rows, r) {
  const keys = namedKey(r);
  const hit = rows.filter((x) => keys.includes(String(x["Hunter"]).trim()));
  return hit;
}

function dossierEntry(dossiers, r) {
  return dossiers.entries.filter((e) => e.group !== "How to read an entry" && headingHas(e.heading, r.Name));
}

function minorOf(minors, r) {
  return minors.minors.filter((m) => m.name === stripParen(r.Name));
}

function textHasWord(text, w) {
  return new RegExp("(^|[^A-Za-z])" + w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "([^A-Za-z]|$)").test(text);
}

const rules = {
  count(ctx, out) {
    const { rows, minors, dossiers } = ctx;
    const roster = rows.filter(isRosterHunter);
    const bosses = dossiers.entries.filter((e) => e.group === "Tier bosses");
    const total = bosses.length + minors.minors.length;
    if (roster.length !== total) fail(out, "count:total", "roster hunters " + roster.length + ", sources give " + total);
    const tiers = [...new Set([...bosses.map((b) => b.tier), ...minors.minors.map((m) => m.tier)])].sort();
    for (const t of tiers) {
      const wantBoss = bosses.filter((b) => b.tier === t).length;
      const wantMinor = minors.minors.filter((m) => m.tier === t).length;
      const gotBoss = roster.filter((r) => r.Kind === "tier boss" && tierNum(r) === t).length;
      const gotMinor = roster.filter((r) => r.Kind === "minor" && tierNum(r) === t).length;
      if (gotBoss !== wantBoss || gotMinor !== wantMinor) fail(out, "count:tier" + t, "tier " + t + ": " + gotBoss + " boss / " + gotMinor + " minors, sources give " + wantBoss + " / " + wantMinor);
    }
    for (const b of bosses) {
      const hit = roster.filter((r) => r.Kind === "tier boss" && headingHas(b.heading, r.Name) && tierNum(r) === b.tier);
      if (hit.length !== 1) fail(out, "count:boss:" + keyOf(b.heading), "tier boss not listed once at tier " + b.tier);
    }
    for (const m of minors.minors) {
      const hit = roster.filter((r) => r.Kind === "minor" && stripParen(r.Name) === m.name && r.Codename === m.codename && tierNum(r) === m.tier);
      if (hit.length !== 1) fail(out, "count:minor:" + keyOf(m.name), "minor not listed once with codename " + m.codename + " at tier " + m.tier);
    }
    for (const r of roster) {
      const sourced = r.Kind === "minor" ? minorOf(minors, r).length === 1 : bosses.some((b) => headingHas(b.heading, r.Name));
      if (!sourced) fail(out, "count:unsourced:" + r.Slot, r.Name + " is not in the source files");
    }
    ctx.notes.push("roster hunters: " + roster.length + " (" + roster.filter((r) => r.Kind === "tier boss").length + " tier bosses, " + roster.filter((r) => r.Kind === "minor").length + " minors) over tiers " + tiers.join(","));
  },

  extras(ctx, out) {
    const { rows, dossiers, project } = ctx;
    const extras = dossiers.entries.filter((e) => e.group === "Rivals" || e.group === "Story hunters");
    for (const e of extras) {
      const kind = e.group === "Rivals" ? "rival" : "story hunter";
      const hit = rows.filter((r) => r.Kind === kind && headingHas(e.heading, r.Name));
      if (hit.length !== 1) fail(out, "extras:" + keyOf(e.heading), "not listed once as " + kind);
      else if (!/outside the 20/.test(hit[0].Tier)) fail(out, "extras:" + keyOf(e.heading), "tier cell does not say outside the 20 (D129)");
    }
    for (const r of rows.filter((x) => x.Kind === "rival" || x.Kind === "story hunter")) {
      if (!extras.some((e) => headingHas(e.heading, r.Name))) fail(out, "extras:unsourced:" + r.Slot, r.Name + " is not a rival or story hunter in dossiers.md");
    }
    const juno = readText(path.join(project, "story", "content", "juno-sayle.md"));
    const title = (juno.match(/^# (.+)$/m) || [])[1] || "";
    const leaders = rows.filter((r) => /^leader/.test(r.Kind));
    if (leaders.length !== 1 || !headingHas(title, leaders[0].Name)) fail(out, "extras:juno", "exactly one leader row naming the character of juno-sayle.md (" + title + ") is required");
    else {
      const j = leaders[0];
      if (!/not a hunter/.test(j.Kind)) fail(out, "extras:juno", "Juno's kind must say not a hunter");
      if (!/not a placeholder/.test(j["Story role"]) || !/D212/.test(j["Story role"])) fail(out, "extras:juno", "Juno's story role must say an authored character, not a placeholder (D212)");
    }
    ctx.notes.push("extras from dossiers.md: " + extras.length + "; leader rows: " + leaders.length);
  },

  voices(ctx, out) {
    const { rows, minors, readme, index } = ctx;
    const used = new Map();
    for (const r of rows) {
      const v = (String(r["Voice type"]).match(/^`([a-z0-9_]+)`$/) || [])[1];
      if (!v) {
        fail(out, "voices:" + r.Slot, "voice type cell is not one `voicetype`");
        continue;
      }
      used.set(v, [...(used.get(v) || []), r.Slot]);
      let source = null;
      if (r.Kind === "minor") {
        const m = minorOf(minors, r)[0];
        source = m ? m.voice : null;
        if (m && m.sex !== r.Sex) fail(out, "voices:" + r.Slot, "sex " + r.Sex + " but minor-hunters.md gives " + m.sex);
      } else {
        const keys = [surname(r.Name), codename(r)].filter(Boolean);
        const hit = readme.filter((x) => keys.some((k) => textHasWord(x.character, k)));
        if (hit.length !== 1) fail(out, "voices-readme:" + r.Slot, "not found once in the README voice table");
        else source = hit[0].voice;
      }
      if (source !== v) fail(out, "voices:" + r.Slot, "roster " + v + ", source " + source);
      const lines = index.filter((x) => x.speaker === r["Index speaker"]);
      const vts = [...new Set(lines.map((x) => x.voice_type).filter(Boolean))];
      if (!lines.length) fail(out, "voices-index:" + r.Slot, "speaker '" + r["Index speaker"] + "' has no row in the dialogue index");
      else if (vts.length !== 1 || vts[0] !== v) fail(out, "voices-index:" + r.Slot, "dialogue index gives " + vts.join("+") + " for " + r["Index speaker"]);
    }
    for (const [v, slots] of used) if (slots.length > 1) fail(out, "voices-dup:" + v, "voice type used by " + slots.join(", "));
    // no roster voice may be a voice the README gives to someone not on the roster (vanilla characters, kidnapper)
    for (const x of readme) {
      if (!x.voice) continue;
      const onRoster = rows.some((r) => [surname(r.Name), codename(r)].filter(Boolean).some((k) => textHasWord(x.character, k)));
      if (!onRoster && used.has(x.voice)) fail(out, "voices-dup:" + x.voice, "also the README voice of " + x.character);
    }
    ctx.notes.push("voice types checked: " + used.size + " distinct over " + rows.length + " rows; README rows " + readme.length + "; index rows " + index.length);
  },

  sources(ctx, out) {
    const { rows, minors, dossiers, project } = ctx;
    const broker = readText(path.join(project, "story", "dialogue", "broker.md"));
    const junoText = readText(path.join(project, "story", "content", "juno-sayle.md"));
    for (const r of rows) {
      const k = (f) => "sources:" + r.Slot + ":" + f;
      if (r.Kind === "minor") {
        const m = minorOf(minors, r)[0];
        if (!m) {
          fail(out, k("name"), "no minor of that name in minor-hunters.md");
          continue;
        }
        if (r.Codename !== m.codename) fail(out, k("codename"), r.Codename + " vs " + m.codename);
        if (tierNum(r) !== m.tier) fail(out, k("tier"), "tier " + r.Tier + " vs " + m.tier);
        if (!String(r.Ship).includes("*" + m.ship + "*") || !String(r.Ship).includes("tier-" + m.tier + " design")) fail(out, k("ship"), "ship cell must name *" + m.ship + "* and its tier-" + m.tier + " design");
        if (norm(r["Weakness (one, fixed)"]) !== norm(m.weaknesses[0] || "")) fail(out, k("weakness"), "differs from minor-hunters.md");
        if (norm(r.Reason) !== norm(m.reason || "")) fail(out, k("reason"), "differs from minor-hunters.md");
        if (norm(r["Closing beat"]) !== norm(m.closing || "")) fail(out, k("closing"), "differs from minor-hunters.md");
        const tactic = (m.body.match(/\*\*Tactic:\*\* ([^\n]+)/) || [])[1] || "";
        const said = (String(r.Archetype).match(/tactic: (.+)$/) || [])[1];
        if (!said) fail(out, k("archetype"), "minor archetype cell must quote the tactic");
        else for (const part of said.split(/[;,] /)) if (!norm(tactic).includes(norm(part).replace(/\.$/, ""))) fail(out, k("archetype"), "tactic text not in minor-hunters.md: " + part);
        continue;
      }
      if (/^leader/.test(r.Kind)) {
        const ship = (junoText.match(/\*\*Ship:\*\* (.+?)\.?\s*$/m) || [])[1];
        if (!ship || !norm(r.Ship).startsWith(norm(ship))) fail(out, k("ship"), "differs from juno-sayle.md: " + ship);
        continue;
      }
      const ents = dossierEntry(dossiers, r);
      if (ents.length !== 1) {
        fail(out, k("dossier"), "not found once in dossiers.md");
        continue;
      }
      const e = ents[0];
      const quoteShip = (e.body.match(/^> .*?Ship: ([^\n]+?)\.(?:\s|$)/m) || [])[1];
      if (quoteShip) {
        if (isAwaiting(r.Ship) || !norm(r.Ship).startsWith(norm(quoteShip))) fail(out, k("ship"), "dossiers.md gives the ship as: " + quoteShip);
      } else {
        // dossiers.md gives no ship: the decided D233 draft must, else the cell reads awaiting D217 draft
        const d = draftShip(project, r.Slot);
        if (!d.name) {
          if (!isAwaiting(r.Ship)) fail(out, k("ship"), "neither dossiers.md nor the D233 draft gives a ship, so the cell must read awaiting D217 draft");
        } else if (!/^decided\b/i.test(d.status)) {
          if (!isAwaiting(r.Ship)) fail(out, k("ship"), "the ship draft is not decided (" + d.status + "), so the cell must read awaiting D217 draft");
        } else {
          const cell = String(r.Ship);
          if (!norm(cell).startsWith(norm("*" + d.name + "*")) || !/\bD233\b/.test(cell)) fail(out, k("ship"), "cell must start with *" + d.name + "* (the decided draft) and cite D233");
          const body = cell.replace(/^\*[^*]+\*,?\s*/, "").replace(/\s*\((?:D\d+(?:, )?)+\)\s*$/, "");
          for (const part of body.split(/[;,] /)) if (part.trim() && !norm(d.value).includes(norm(part).replace(/\.$/, ""))) fail(out, k("ship"), "design text not in the D233 draft: " + part);
        }
      }
      if (norm(r.Reason) !== norm(e.reason || "")) fail(out, k("reason"), "differs from the dossiers.md Contract line");
      const tokens = [...String(r.Client).matchAll(/`([^`]+)`/g)].map((m) => m[1]);
      const pool = norm(e.body + "\n" + broker);
      for (const t of tokens) if (!pool.includes(norm(t))) fail(out, k("client"), "client text not in dossiers.md or broker.md: " + t);
    }
    // a cell may read "awaiting D217 draft" only in a column this rule checks against a missing source value
    for (const r of rows) for (const [col, cell] of Object.entries(r)) if (isAwaiting(cell) && col !== "Ship") fail(out, "sources:" + r.Slot + ":" + col, "awaiting marker in a column whose source value exists");
  },

  slice(ctx, out) {
    const { rows } = ctx;
    const yes = rows.filter((r) => startsYes(r["First slice"]));
    for (const r of rows) if (!startsYes(r["First slice"]) && !startsNo(r["First slice"])) fail(out, "slice:" + r.Slot, "first-slice cell must start yes or no");
    const tiers = [...new Set(rows.filter(isRosterHunter).map(tierNum))];
    for (const t of tiers) {
      const b = yes.filter((r) => r.Kind === "tier boss" && tierNum(r) === t).length;
      const m = yes.filter((r) => r.Kind === "minor" && tierNum(r) === t).length;
      if (b !== 1 || m !== 1) fail(out, "slice:tier" + t, "tier " + t + " first slice has " + b + " boss and " + m + " minor (D91: one each)");
    }
    for (const r of yes) if (!isRosterHunter(r)) fail(out, "slice:" + r.Slot, "only roster hunters are in the first slice");
    if (yes.length !== tiers.length * 2) fail(out, "slice:count", "first slice has " + yes.length + " actors, D91 gives one minor and one boss per tier");
    ctx.notes.push("first slice: " + yes.map((r) => stripParen(r.Name)).join(", "));
  },

  weakness(ctx, out) {
    const { rows, minors, dossiers } = ctx;
    for (const r of rows.filter(isHunter)) {
      const cell = r["Weakness (one, fixed)"];
      const key = "weakness:" + r.Slot;
      if (!cell || isAwaiting(cell) || /^n\/a/.test(cell)) {
        fail(out, key, "no authored weakness");
        continue;
      }
      if (r.Kind === "minor") {
        const m = minorOf(minors, r)[0];
        if (!m || m.weaknesses.length !== 1) fail(out, key, "minor-hunters.md must hold exactly one fixed weakness");
        else if (norm(cell) !== norm(m.weaknesses[0])) fail(out, key, "differs from minor-hunters.md");
      } else {
        const e = dossierEntry(dossiers, r);
        const sum = summaryRow(dossiers.weaknessRows, r);
        if (e.length !== 1 || e[0].weaknessHeads !== 1) fail(out, key, "dossiers.md must hold exactly one Fixed weakness for this hunter");
        if (sum.length !== 1) fail(out, key, "dossiers.md weakness summary must have exactly one row");
        else if (norm(cell) !== norm(sum[0]["Fixed weakness (one line)"])) fail(out, key, "differs from the dossiers.md weakness summary");
      }
    }
    const bosses = rows.filter((r) => r.Kind === "tier boss");
    ctx.notes.push("tier bosses with one weakness each: " + bosses.filter((r) => !out.some((f) => f.key === "weakness:" + r.Slot)).length + " of " + bosses.length);
  },

  closing(ctx, out) {
    const { rows, minors, closing } = ctx;
    for (const r of rows.filter(isHunter)) {
      const cell = r["Closing beat"];
      const key = "closing:" + r.Slot;
      if (!cell || isAwaiting(cell) || /^n\/a/.test(cell)) {
        fail(out, key, "no closing beat");
        continue;
      }
      if (r.Kind === "minor") {
        const m = minorOf(minors, r)[0];
        if (!m || norm(cell) !== norm(m.closing || "")) fail(out, key, "differs from the minor-hunters.md closing beat");
      } else {
        const s = summaryRow(closing.rows, r);
        if (s.length !== 1) {
          fail(out, key, "closing-beats.md summary must have exactly one row");
          continue;
        }
        const x = s[0];
        let want = "Closes at: " + x["Closes at"] + ". Dead: " + x["Dead"] + ". Broken: " + x["Broken"] + ". Converted: " + x["Converted"] + ".";
        if (x["Special"] && x["Special"].trim() !== "-") want += " Special: " + x["Special"] + ".";
        if (norm(cell) !== norm(want)) fail(out, key, "differs from the closing-beats.md summary row: " + want);
      }
    }
    ctx.notes.push("named hunters with a closing beat: " + rows.filter(isHunter).filter((r) => !out.some((f) => f.key === "closing:" + r.Slot)).length + " of " + rows.filter(isHunter).length);
  },

  protected(ctx, out) {
    const { rows, decisions } = ctx;
    const d = decisions.get("D145");
    if (!d || d.status !== "Decided") return fail(out, "protected:D145", "D145 not Decided");
    const text = d.text;
    const expect = (r) => isHunter(r) && ((r.Kind === "rival" && /rivals/.test(text)) || [codename(r), surname(r.Name)].filter(Boolean).some((w) => textHasWord(text.split("(")[0] + text, w)));
    for (const r of rows) {
      const cell = r["Story-protected (D145)"];
      if (expect(r) !== startsYes(cell)) fail(out, "protected:" + r.Slot, "cell '" + cell + "' but D145 says " + (expect(r) ? "protected" : "not protected"));
      if (!startsYes(cell) && !startsNo(cell)) fail(out, "protected:" + r.Slot, "cell must start yes or no");
    }
    ctx.notes.push("protected (from D145): " + rows.filter(expect).map((r) => stripParen(r.Name)).join(", "));
  },

  recruit(ctx, out) {
    const { rows, decisions } = ctx;
    const d = decisions.get("D192");
    if (!d || d.status !== "Decided") return fail(out, "recruit:D192", "D192 not Decided");
    const [yesPart, noPart = ""] = d.text.split(/Never/);
    const expectYes = (r) => (r.Kind === "tier boss" && /tier bosses/.test(yesPart)) || (r.Kind === "rival" && /rivals/.test(yesPart));
    const expectNamedNo = (r) => [codename(r), surname(r.Name)].filter(Boolean).some((w) => textHasWord(noPart, w));
    for (const r of rows) {
      const cell = r["Recruitable (D192)"];
      if (expectYes(r) !== startsYes(cell)) fail(out, "recruit:" + r.Slot, "cell '" + cell + "' but D192 gives " + (expectYes(r) ? "yes" : "no"));
      if (!startsYes(cell) && !startsNo(cell)) fail(out, "recruit:" + r.Slot, "cell must start yes or no");
      if (expectNamedNo(r) && !startsNo(cell)) fail(out, "recruit:" + r.Slot, "D192 names this character as never recruitable");
    }
    ctx.notes.push("recruitable (from D192): " + rows.filter(expectYes).map((r) => stripParen(r.Name)).join(", ") + "; named never: " + rows.filter(expectNamedNo).map((r) => stripParen(r.Name)).join(", "));
  },

  buyoff(ctx, out) {
    const { rows, decisions } = ctx;
    const d = decisions.get("D168");
    if (!d || d.status !== "Decided" || !/bought off/.test(d.text)) return fail(out, "buyoff:D168", "D168 not Decided or no longer says bought off");
    const hit = rows.filter((r) => isHunter(r) && textHasWord(d.text, surname(r.Name)));
    if (hit.length !== 1) return fail(out, "buyoff:D168", "D168 names " + hit.length + " roster characters");
    const cell = hit[0]["Buy-off (D19, D168)"];
    if (!startsYes(cell) || !/D168/.test(cell)) fail(out, "buyoff:" + hit[0].Slot, "buy-off cell must start yes and cite D168: " + cell);
    for (const r of rows.filter(isHunter)) if (!r["Buy-off (D19, D168)"]) fail(out, "buyoff:" + r.Slot, "empty buy-off cell");
    ctx.notes.push("buyable per D168: " + stripParen(hit[0].Name));
  },

  faces(ctx, out) {
    const { rows, minors } = ctx;
    const per = new Map();
    for (const r of rows) {
      const face = String(r.Face);
      if (r.Kind !== "minor") {
        if (!/^unique\b/.test(face)) fail(out, "faces:" + r.Slot, "bosses, story characters and Juno keep a unique face (D78, D220)");
        continue;
      }
      const t = tierNum(r);
      const pair = minors.facePairs.get(t);
      const sex = (face.match(/,\s*(male|female)\s*$/) || [])[1];
      const wantSex = r.Sex === "M" ? "male" : r.Sex === "F" ? "female" : null;
      if (!pair || !face.includes('tier ' + t + ' "' + pair + '"')) fail(out, "faces:" + r.Slot, "minor face must be the tier " + t + " shared preset \"" + pair + "\"");
      if (!sex || sex !== wantSex) fail(out, "faces:" + r.Slot, "preset sex " + sex + " does not match body sex " + r.Sex);
      const k = t + ":" + sex;
      per.set(k, (per.get(k) || 0) + 1);
    }
    const tiers = [...minors.facePairs.keys()];
    for (const t of tiers) for (const s of ["male", "female"]) if ((per.get(t + ":" + s) || 0) !== 2) fail(out, "faces:tier" + t + s, "tier " + t + " " + s + " preset worn by " + (per.get(t + ":" + s) || 0) + " minors (one preset per sex, two minors each)");
    ctx.notes.push("shared minor presets: " + per.size + " (" + [...per].map(([k, v]) => k + "x" + v).join(" ") + ")");
  },

  mantis(ctx, out) {
    const { rows, minors } = ctx;
    const owner = (minors.text.match(/that pool is Spacer template crews plus (\w+)/) || [])[1];
    if (!owner) return fail(out, "mantis:source", "minor-hunters.md no longer names the Mantis pool");
    if (!/None is in the Mantis pool/.test(minors.text)) fail(out, "mantis:source", "minor-hunters.md no longer says no minor is in the Mantis pool");
    for (const r of rows) {
      const inPool = norm(r.Pool).includes("mantis pool (");
      const isOwner = surname(r.Name) === owner;
      if (inPool !== isOwner) fail(out, "mantis:" + r.Slot, isOwner ? "the Mantis pool owner must be marked in the pool" : "only " + owner + " is in the Mantis pool");
      if (isRosterHunter(r) && !norm(r.Pool).includes("not in the mantis pool")) fail(out, "mantis:" + r.Slot, "roster hunters must be marked not in the Mantis pool");
    }
    ctx.notes.push("Mantis pool (minor-hunters.md): Spacer template crews plus " + owner);
  },

  juno(ctx, out) {
    const { rows, readme, index, decisions } = ctx;
    const j = rows.filter((r) => /^leader/.test(r.Kind));
    if (j.length !== 1) return fail(out, "juno:row", "exactly one leader row expected");
    const r = j[0];
    const d220 = decisions.get("D220");
    const dVoice = d220 && (d220.text.match(/Juno voice ([a-z0-9_]+)/) || [])[1];
    const rVoice = (readme.find((x) => textHasWord(x.character, surname(r.Name))) || {}).voice;
    if (!dVoice || r["Voice type"] !== "`" + dVoice + "`") fail(out, "juno:voice", "voice " + r["Voice type"] + ", D220 gives " + dVoice);
    if (rVoice !== dVoice) fail(out, "juno:voice", "README gives " + rVoice);
    if (!/WHOLE lines only/.test(r["Voice plan"])) fail(out, "juno:whole", "voice plan must say WHOLE lines only");
    const lines = index.filter((x) => x.speaker === r["Index speaker"] && ["WHOLE", "TRIM", "SPLICE"].includes(x.tag));
    if (!lines.length) fail(out, "juno:index", "no voiced Juno rows in the dialogue index");
    for (const x of lines) if (x.tag !== "WHOLE") fail(out, "juno:index", x.line_key + " is " + x.tag);
    if (!/not a placeholder/.test(r["Story role"])) fail(out, "juno:role", "must say not a placeholder");
    ctx.notes.push("Juno voiced index rows: " + lines.length + ", all WHOLE: " + lines.every((x) => x.tag === "WHOLE"));
  },

  repo(ctx, out) {
    const { rows, project } = ctx;
    const gaps = readText(path.join(project, "story", "content", "misc-gaps.md"));
    const m = gaps.match(/## G-6[^\n]*\n[\s\S]*?the named one is ([A-Z][a-z]+ [A-Z][a-z]+) "(\w+)"/);
    if (!m) return fail(out, "repo:source", "misc-gaps.md G-6 no longer names the Fleet-side kidnapper");
    const hit = rows.filter((r) => stripParen(r.Name) === m[1] && r.Codename === m[2]);
    if (hit.length !== 1) return fail(out, "repo:row", m[1] + " \"" + m[2] + "\" not listed once");
    const role = norm(hit[0]["Story role"]);
    if (!role.includes("fleet-side kidnapper") || !role.includes("wp-110")) fail(out, "repo:row", "story role must mark the Fleet-side kidnapper (WP-110)");
    for (const r of rows) if (r !== hit[0] && norm(r["Story role"]).includes("fleet-side kidnapper")) fail(out, "repo:other:" + r.Slot, "only " + m[1] + " is the Fleet-side kidnapper");
    ctx.notes.push("Fleet-side kidnapper (misc-gaps G-6): " + m[1] + " \"" + m[2] + "\", tier " + hit[0].Tier);
  },

  slots(ctx, out) {
    const { rows, joinErrors, rosterText, tuningText } = ctx;
    for (const e of joinErrors) out.push(e);
    const seen = new Set();
    for (const r of rows) {
      const want = isHunter(r) ? /^SkTr_Slot_[A-Za-z0-9_]+$/ : /^SkTr_Cast_[A-Za-z0-9_]+$/;
      if (!want.test(r.Slot)) fail(out, "slots:" + r.Slot, "slot ID must match " + want);
      if (!r.Slot.endsWith("_" + surname(r.Name))) fail(out, "slots:" + r.Slot, "slot ID must end with the character's surname " + surname(r.Name));
      if (seen.has(r.Slot)) fail(out, "slots:" + r.Slot, "duplicate slot ID");
      seen.add(r.Slot);
    }
    // DR-1: no ordering of hunters, no wording that lets one hunter take another's place
    const bad = [/priorit/i, /next in line/i, /in (his|her|their|its) place/i, /takes? (over )?(the|a) (slot|seat|place) of/i, /move[sd]? up/i];
    for (const [name, text] of [["roster", rosterText], ["tuning", tuningText]]) {
      text.split("\n").forEach((l, i) => {
        for (const re of bad) if (re.test(l)) fail(out, "slots:wording", name + " line " + (i + 1) + " matches " + re);
      });
    }
    if (!/filled by a template crew, never by another named hunter/.test(rosterText)) fail(out, "slots:rule", "the roster must state that a slot whose hunter is not Active is filled by a template crew, never by another named hunter");
    ctx.notes.push("fixed slot IDs: " + rows.filter(isHunter).length + " named hunters, all unique: " + (seen.size === rows.length));
  },
};

rules.seats = function seats(ctx, out) {
  const { rows, rosterText, decisions } = ctx;
  const d63 = decisions.get("D63");
  const d104 = decisions.get("D104");
  const d229 = decisions.get("D229");
  for (const [id, d] of [["D63", d63], ["D104", d104], ["D229", d229]]) if (!d || d.status !== "Decided") return fail(out, "seats:source", id + " not Decided");
  const seatsPer = new Map([...norm(d63.text).matchAll(/(\d+) at band (\d)/g)].map((m) => [Number(m[2]), Number(m[1])]));
  const low = Number((norm(d104.text).match(/band (\d) and up/) || [])[1]);
  const bands = [...seatsPer.keys()].filter((b) => b >= low).sort();
  if (!bands.length || !low) return fail(out, "seats:source", "could not read seats per band from D63 or the lowest band from D104");
  const t = markedTables(rosterText).get("seat-map");
  if (!t) return fail(out, "seats:table", "no seat-map table in the roster");
  const cols = t.header.filter((h) => /^Band \d seat$/.test(h)).map((h) => Number(h.match(/\d/)[0]));
  if (cols.join() !== bands.join()) fail(out, "seats:table", "seat columns for bands " + cols.join(",") + ", D63/D104 give " + bands.join(","));
  const hunters = rows.filter(isHunter);
  const bySlot = new Map();
  for (const r of t.rows) {
    if (bySlot.has(r.Slot)) fail(out, "seats:twice:" + r.Slot, "slot listed twice in the seat map");
    bySlot.set(r.Slot, r);
    if (!hunters.some((h) => h.Slot === r.Slot)) fail(out, "seats:unknown:" + r.Slot, "not a named hunter of the roster table (Juno and non-hunters have no seat)");
    if (r["Director slot"] !== r.Slot) fail(out, "seats:slot:" + r.Slot, "director slot must be the hunter's own fixed slot ID");
  }
  for (const h of hunters) if (!bySlot.has(h.Slot)) fail(out, "seats:missing:" + h.Slot, "named hunter has no seat-map row");
  const notes = [];
  for (const b of bands) {
    const used = new Map();
    let maxR = 0;
    for (const r of t.rows) {
      const m = String(r["Band " + b + " seat"]).match(/^`B(\d)-R(\d+)-S(\d+)`$/);
      if (!m || Number(m[1]) !== b) {
        fail(out, "seats:format:" + r.Slot, "band " + b + " seat '" + r["Band " + b + " seat"] + "' is not `B" + b + "-R<n>-S<n>`");
        continue;
      }
      const R = Number(m[2]), S = Number(m[3]);
      if (S < 1 || S > seatsPer.get(b) || R < 1) fail(out, "seats:range:" + r.Slot, "seat " + m[0] + " outside band " + b + "'s " + seatsPer.get(b) + " seats (D63)");
      const key = b + "-" + R + "-" + S;
      if (used.has(key)) fail(out, "seats:dup:B" + key.replace(/^(\d)-(\d+)-(\d+)$/, "$1-R$2-S$3"), r.Slot + " shares a seat with " + used.get(key));
      used.set(key, r.Slot);
      maxR = Math.max(maxR, R);
    }
    const empty = [];
    for (let R = 1; R <= maxR; R++) {
      const named = [...used.keys()].filter((k) => k.startsWith(b + "-" + R + "-")).length;
      if (!named) fail(out, "seats:rotation:B" + b + "-R" + R, "rotation " + R + " of band " + b + " has no named hunter (rotations run 1.." + maxR + ")");
      for (let S = 1; S <= seatsPer.get(b); S++) if (!used.has(b + "-" + R + "-" + S)) empty.push("B" + b + "-R" + R + "-S" + S);
    }
    for (const e of empty) if (!rosterText.includes("`" + e + "`")) fail(out, "seats:empty:" + e, "template-only cell not named in the seat-map text");
    notes.push("band " + b + ": " + seatsPer.get(b) + " seats x " + maxR + " rotations, " + used.size + " named, template-only " + (empty.join(" ") || "none"));
  }
  if (!/\*\*Rotation:\*\*[^\n]*`SkTr_G_[A-Za-z0-9_]+`[^\n]*player-side counter/.test(rosterText)) fail(out, "seats:rotation", "the seat map must name its rotation counter (a SkTr_G_ global) as a player-side counter");
  if (!/never another named hunter/.test(rosterText)) fail(out, "seats:rule", "the seat map must say a seat holds its own hunter or a template crew, never another named hunter");
  ctx.notes.push(...notes, "named hunters with a seat row: " + hunters.filter((h) => bySlot.has(h.Slot)).length + " of " + hunters.length);
};

run(async () => {
  const argv = process.argv.slice(2);
  const rule = argValue(argv, "--rule", "");
  if (!rules[rule]) throw new Error("--rule must be one of " + Object.keys(rules).join(", "));
  const project = projectDir(argv);
  const rosterFile = repoFile(argValue(argv, "--roster", path.join("docs", "roster.md")));
  const tuningFile = repoFile(argValue(argv, "--tuning", path.join("docs", "tuning.md")));
  const indexFile = repoFile(argValue(argv, "--index", path.join("docs", "dialogue-index.csv")));
  const { rows, joinErrors } = loadRoster(rosterFile);
  const ctx = {
    project,
    rows,
    joinErrors,
    rosterText: readText(rosterFile),
    tuningText: readText(tuningFile),
    minors: loadMinors(project),
    dossiers: loadDossiers(project),
    closing: loadClosing(project),
    readme: loadReadmeVoices(project),
    decisions: loadDecisions(project),
    index: parseCsv(readText(indexFile)),
    notes: [],
  };
  if (ctx.minors.minors.length === 0 || ctx.dossiers.entries.length === 0) throw new Error("source files parsed empty");
  const out = [];
  rules[rule](ctx, out);
  decide(argv, out, TOKENS[rule], "CONTROL FLAGGED " + rule.toUpperCase(), ctx.notes);
});
