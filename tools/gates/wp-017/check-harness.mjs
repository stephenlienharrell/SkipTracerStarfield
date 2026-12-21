#!/usr/bin/env node
// WP-017 leaf-wp-017.1 G10/G10c: static rules of the dev-only harness tests/gates/WP-017/bor/proto/SkTr_Proto017.psc
// before it goes to bor (its properties against the spec are check-proto.mjs E_PROPS/E_ORDER/E_BID).
//   E_UI         no Debug.Notification or Debug.MessageBox (console-safe, no window input)
//   E_FAIL_WORD  the word FAIL appears nowhere (tools/pc/sktr_game.py reads it as a harness failure)
//   E_DONE       both DONE lines (phase=fresh, phase=loaded) match the runner's DONE_RE and the fresh one follows
//                Game.RequestSaveByName(SaveName) and comes before Debug.QuitGame
//   E_SHOTS      the SHOT names are exactly the runner's SHOTS (each gets one window capture)
//   E_PLACE      PlaceSlot keeps a live handle (returns it before placing), places nothing when the anchor is
//                disabled or moved, places with PlaceAtMe(akBase, 1, True, ...) (forced persistent) once, and stores
//                the handle in Slots[]
//   E_PROBE      the reset probes are placed not persistent (PlaceAtMe(ProbeBase, 1, False, ...)) and never stored
//   E_REG        RunLoaded reports the registration of both boards (afterload) before any BoardTest re-registers;
//                Register adds to MissionTypes and missionQuests; BoardTest calls ResetMissions
//   E_INIT       one-time setup in OnQuestInit (no OnInit), arrays new X[n] with n <= 128
//   E_LENGTH     no variable or property named Length
//   E_METRES     no offset of 100 or more in a MoveTo/PlaceAtMe/PlaceActorAtMe/PlaceSlot/MovePlayer line: Starfield
//                positions are metres, not Skyrim units (bor b22, WP-016/WP-018)
//   E_TAGS       every SKTR|P017|<tag>| line tag of the script is one the session checker reads (session-lib TAGS)
//                and every TAGS entry is printed; docs/parts/WP-017/prototype.md "Log lines" names each
// (default) -> "HARNESS STATIC OK tags=<n> shots=<n>"
// --controls: tests/gates/WP-017/fixtures/harness-mutations.json, one committed edit each; each must be flagged with
//             its code; a comment edit passes -> "HARNESS CONTROLS <id>=<code> ... comment=pass"
import { readText, fromRoot, has, finish, papyrusLines, blocks, loadJson, lf, rp, exists, HARNESS_PSC } from "./lib.mjs";
import { TAGS } from "./session-lib.mjs";

const runner = lf(readText(fromRoot("tests", "gates", "WP-017", "bor", "wp017_runs.py")));
const DONE_RE = new RegExp(JSON.parse('"' + /^DONE_RE = r"(.*)"$/m.exec(runner)[1].replace(/\\/g, "\\\\") + '"'));
const SHOTS = /^SHOTS = \(([^)]*)\)/m.exec(runner)[1].match(/"(\w+)"/g).map((s) => s.slice(1, -1));
const DOC = "docs/parts/WP-017/prototype.md";

export function judgeHarness(text, docText) {
  const F = [];
  const add = (c, t) => F.push([c, t]);
  const L = papyrusLines(text);
  const code = L.map((l) => l.code).join("\n");
  const masked = L.map((l) => l.masked).join("\n");
  const B = Object.fromEntries(blocks(text).map((b) => [b.name.toLowerCase(), b]));
  const body = (n) => (B[n.toLowerCase()] ? B[n.toLowerCase()].body.map((l) => l.code).join("\n") : "");
  if (/Debug\.(Notification|MessageBox)\b/i.test(masked)) add("E_UI", "Debug.Notification/MessageBox used");
  if (/\bFAIL\b/.test(text)) add("E_FAIL_WORD", "the word FAIL appears in the harness");
  const dones = [...code.matchAll(/"(SKTR\|DONE\|P017\|phase=(\w+)[^"]*)"/g)];
  for (const ph of ["fresh", "loaded"]) {
    const d = dones.find((m) => m[2] === ph);
    if (!d || !DONE_RE.test(d[1])) add("E_DONE", `no DONE line phase=${ph} matching the runner's DONE_RE`);
  }
  const rf = body("RunFresh");
  const iSave = rf.search(/Game\.RequestSaveByName\(SaveName\)/), iDone = rf.indexOf("SKTR|DONE|P017|phase=fresh"), iQuit = rf.search(/Debug\.QuitGame\(\)/);
  if (iSave < 0 || iDone < iSave || iQuit < iDone) add("E_DONE", "RunFresh does not save, then print DONE, then quit");
  const shots = [...code.matchAll(/Shot\([^,]+,[^,]+,\s*"(\w+)"/g)].map((m) => m[1]);
  if ([...shots].sort().join() !== [...SHOTS].sort().join()) add("E_SHOTS", `SHOT names ${shots.join(",")} differ from the runner's ${SHOTS.join(",")}`);
  const ps = body("PlaceSlot");
  const iKept = ps.search(/If had != None && !had\.IsDeleted\(\)[\s\S]*?Return had/), iOff = ps.search(/akAnchor\.IsDisabled\(\)[\s\S]*?Return None/);
  const iMoved = ps.search(/> ANCHOR_TOLERANCE[\s\S]*?Return None/), places = [...ps.matchAll(/PlaceAtMe\(/g)];
  const iPlace = ps.search(/akAnchor\.PlaceAtMe\(akBase, 1, True,/);
  if (iKept < 0 || iOff < 0 || iMoved < 0 || iPlace < 0 || places.length !== 1 || !(iKept < iOff && iOff < iMoved && iMoved < iPlace) || !/Slots\[aiSlot\] = placed/.test(ps)) {
    add("E_PLACE", `PlaceSlot: kept=${iKept >= 0} anchor_off=${iOff >= 0} moved=${iMoved >= 0} persistent PlaceAtMe=${iPlace >= 0} placeatme=${places.length} order/handle`);
  }
  const probes = [...code.matchAll(/PlaceAtMe\(ProbeBase,\s*1,\s*(\w+)/g)];
  if (probes.length !== 2 || probes.some((m) => !/^false$/i.test(m[1])) || /=\s*\w+\.PlaceAtMe\(ProbeBase/.test(code)) add("E_PROBE", "the probes are not two plain non-persistent placements that nothing holds");
  const rl = body("RunLoaded");
  const iReg = rl.indexOf('ReportRegistration("ta", "afterload")'), iReg2 = rl.indexOf('ReportRegistration("key", "afterload")'), iBoard = rl.search(/BoardTest\(/);
  if (iReg < 0 || iReg2 < 0 || iBoard < 0 || iBoard < Math.max(iReg, iReg2)) add("E_REG", "RunLoaded does not report both registrations before re-registering");
  const reg = body("Register");
  if (!/MissionTypes\.Add\(/.test(reg) || !/missionQuests\.Add\(/.test(reg)) add("E_REG", "Register does not add to MissionTypes and missionQuests");
  if (!/\.ResetMissions\(/.test(body("BoardTest"))) add("E_REG", "BoardTest does not call ResetMissions");
  if (B.oninit) add("E_INIT", "OnInit used (one-time setup belongs in OnQuestInit)");
  if (!/new \w+\[\d+\]/.test(body("OnQuestInit"))) add("E_INIT", "OnQuestInit does not create the slot arrays");
  for (const m of masked.matchAll(/new \w+\[(\d+)\]/g)) if (Number(m[1]) > 128) add("E_INIT", `array of ${m[1]} > 128`);
  if (/^\s*[A-Za-z0-9_:]+(?:\[\])?\s+(?:Property\s+)?Length\b/im.test(masked)) add("E_LENGTH", "a variable or property named Length");
  for (const ln of code.split("\n").filter((l) => /\b(MoveTo|PlaceAtMe|PlaceActorAtMe|PlaceSlot|MovePlayer)\(/.test(l))) {
    const big = [...ln.matchAll(/(?<![\w.])(\d+\.\d+)/g)].map((m) => Number(m[1])).filter((n) => n >= 100);
    if (big.length) add("E_METRES", `offset ${big[0]} is not metres: ${ln.trim().slice(0, 80)}`);
  }
  const tags = new Set([...code.matchAll(/"SKTR\|P017\|(\w+)\|/g)].map((m) => m[1]));
  for (const t of tags) if (!TAGS.includes(t)) add("E_TAGS", `line tag ${t} is not read by the session checker`);
  for (const t of TAGS) if (!tags.has(t)) add("E_TAGS", `the session checker reads ${t}, which the harness never prints`);
  if (docText === null) add("E_TAGS", `${DOC} missing`);
  else {
    const sec = (docText.split(/^## Log lines/m)[1] || "").split(/^## /m)[0];
    for (const t of tags) if (!sec.includes(`SKTR|P017|${t}|`)) add("E_TAGS", `${DOC} "Log lines" does not show SKTR|P017|${t}|`);
  }
  return { findings: F, tags: tags.size, shots: shots.length };
}

const docText = exists(DOC) ? lf(readText(rp(DOC))) : null;
const real = lf(readText(rp(HARNESS_PSC)));
if (has("--controls")) {
  const out = [];
  const fails = [];
  for (const m of loadJson("tests/gates/WP-017/fixtures/harness-mutations.json").mutations) {
    if (!real.includes(m.find)) { fails.push(`${m.id}: text not in the harness: ${m.find.slice(0, 60)}`); continue; }
    const codes = [...new Set(judgeHarness(real.replace(m.find, m.replace), docText).findings.map((x) => x[0]))];
    const ok = m.expect === "pass" ? codes.length === 0 : codes.includes(m.expect);
    out.push(`${m.id}=${ok ? m.expect : "[" + codes.join(",") + "]"}`);
    if (!ok) fails.push(`${m.id}: want ${m.expect}, got ${codes.join(",") || "nothing"}`);
  }
  finish(fails, "HARNESS CONTROLS " + out.join(" "));
} else {
  const j = judgeHarness(real, docText);
  finish(j.findings.map((x) => x.join(" ")), `HARNESS STATIC OK tags=${j.tags} shots=${j.shots}`);
}
