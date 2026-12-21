#!/usr/bin/env node
// WP-017 leaf-wp-017.2 (B-gates of the sessions) and leaf-wp-017.1 G11/G11c: decides the prototype sessions from the
// harness user log (tests/gates/WP-017/bor/proto/SkTr_Proto017.psc; sktr_game.py copies it to
// tests/gates/WP-017/evidence/session-<s>/SkTr_Proto017.user.log). Rules: session-lib.mjs judge().
//   --session s1|s2|s3   s1 = fresh start at Trackers Alliance HQ, plugins A then B; s2 = the S1 save loaded;
//                        s3 = fresh start, plugins B then A (the second load order).
//   --log <file>         default tests/gates/WP-017/evidence/session-<s>/SkTr_Proto017.user.log
//   --part <name>        one decision (default every part of the session, tokens joined):
//     s1/s3 fresh        START/DONE phase=fresh, player 3D, plugin B loaded, every form resolved, the save line
//     s1 poster          G-01: before SFTA00 no poster and none started; SFTA00 completed; after it the poster quest
//                        set AddPosterStage and the HQ display holds >= 1 of our poster; both SHOT lines
//     board-ta/-key      G-02: the vanilla entry, ours (A) and B's registered; 20 refreshes (S2: 5), a vanilla job
//                        ready at every refresh, A's and B's own-keyword job ready at least once each
//     s1 place           G-29: each slot placed once (second run kept, one object near each anchor), buttons placed,
//                        Key display holds 3 posters, both buttons linked and cycling once, anchor disabled -> nothing
//                        placed, both probes placed, both SHOT lines
//     s2 loaded          START/DONE phase=loaded, from OnPlayerLoadGame (not the fallback timer)
//     s2 persist         after load: every placed object, link and the Key display's posters, cycling, the HQ poster
//     s2 registration    fact line: our MissionTypes/missionQuests entries after load (kept or lost; G-02 question)
//     s2 reset           both cells reset (probe gone after 31 days away) and every placed object and link is still
//                        there and cycling works
//   --must-flag          positive control: exit 0 + "SESSION CONTROL FLAGGED" only when the chosen part(s) fail
//   --controls           good-s1/s2/s3 fixtures pass every part; each entry of fixtures/session-mutations.json (one line
//                        edit of a good log) is flagged in exactly its part; a log with no DONE fails every part
import path from "node:path";
import { readText, fromRoot, opt, has, finish, loadJson, lf } from "./lib.mjs";
import { parseLog, judge, PARTS } from "./session-lib.mjs";

const FX = "tests/gates/WP-017/fixtures/session";
function run(text, session, parts) {
  const ev = parseLog(text);
  const res = parts.map((p) => ({ part: p, ...judge(ev, session, p) }));
  return res;
}

if (has("--controls")) {
  const fails = [];
  const out = [];
  const good = {};
  for (const s of ["s1", "s2", "s3"]) {
    good[s] = lf(readText(fromRoot(...FX.split("/"), `good-${s}.user.log`)));
    const bad = run(good[s], s, PARTS[s]).filter((r) => r.findings.length);
    if (bad.length) fails.push(`good-${s}: ${bad.map((r) => r.part + ": " + r.findings.join("; ")).join(" | ")}`);
  }
  out.push(`good=pass`);
  for (const m of loadJson("tests/gates/WP-017/fixtures/session-mutations.json").mutations) {
    const re = new RegExp(m.find, "m");
    if (!re.test(good[m.session])) { fails.push(`${m.id}: pattern not in good-${m.session}`); continue; }
    const t = good[m.session].replace(re, m.replace);
    const flagged = run(t, m.session, PARTS[m.session]).filter((r) => r.findings.length).map((r) => r.part);
    const ok = flagged.join() === m.part;
    out.push(`${m.id}=${ok ? m.part : "[" + flagged.join(",") + "]"}`);
    if (!ok) fails.push(`${m.id}: flagged in [${flagged.join(",")}], want exactly ${m.part}`);
  }
  for (const s of ["s1", "s2"]) {
    const t = good[s].split("\n").filter((l) => !/SKTR\|DONE\|/.test(l)).join("\n");
    const ok = run(t, s, [s === "s1" ? "fresh" : "loaded"]).every((r) => r.findings.length);
    if (!ok) fails.push(`no-DONE ${s} not flagged`);
  }
  out.push("nodone=flagged");
  // bor b22: the game logs a literal in the case it first met anywhere. The good logs with their word values folded
  // to other cases must pass every part; a folded S1 log with one genuinely wrong value (result=Plazed) must be
  // flagged in exactly its part.
  const fold = (t) => t.replace(/board\|ta\|/g, "board|TA|").replace(/board=key/g, "board=Key").replace(/when=registered/g, "when=Registered")
    .replace(/when=afterload/g, "when=AfterLoad").replace(/result=placed/g, "result=Placed").replace(/result=kept/g, "result=KEPT")
    .replace(/phase=fresh/g, "phase=Fresh").replace(/phase=loaded/g, "phase=Loaded").replace(/cell=hq/g, "cell=HQ").replace(/SKTR\|SHOT\|poster_front/g, "SKTR|SHOT|Poster_Front");
  for (const s of ["s1", "s2", "s3"]) {
    const t = fold(good[s]);
    if (t === good[s]) fails.push(`casefold ${s}: nothing folded`);
    const bad = run(t, s, PARTS[s]).filter((r) => r.findings.length);
    if (bad.length) fails.push(`casefold-${s}: ${bad.map((r) => r.part + ": " + r.findings.join("; ")).join(" | ")}`);
  }
  out.push("casefold=pass");
  const wrong = fold(good.s1).replace(/tag=hq slot=0 result=Placed/, "tag=hq slot=0 result=Plazed");
  const wf = run(wrong, "s1", PARTS.s1).filter((r) => r.findings.length).map((r) => r.part);
  if (wrong === fold(good.s1) || wf.join() !== "place") fails.push(`casefold wrong token flagged in [${wf.join(",")}], want exactly place`);
  out.push(`casefold-wrong=${wf.join(",") || "none"}`);
  finish(fails, "SESSION CONTROLS " + out.join(" "));
} else {
  const s = opt("--session", "s1");
  if (!PARTS[s]) finish([`unknown session ${s}`], "");
  else {
    const log = path.resolve(opt("--log", fromRoot("tests", "gates", "WP-017", "evidence", `session-${s}`, "SkTr_Proto017.user.log")));
    const parts = opt("--part") ? [opt("--part")] : PARTS[s];
    const res = run(lf(readText(log)), s, parts);
    const f = res.flatMap((r) => r.findings.map((x) => `${s} ${r.part}: ${x}`));
    if (has("--must-flag")) finish(f.length ? [] : ["control: the log passes"], `SESSION CONTROL FLAGGED ${f.length}`);
    else finish(f, res.map((r) => r.token).join(" | "));
  }
}
