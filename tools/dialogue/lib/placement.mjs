// Scene placement and record layout for every dialogue row (WP-033, F-76).
//
// Story placement (which quest, which beat) comes from the character files themselves: the section heading,
// the **Quest:** line where the file has one, and the bold block lead in vanilla-characters.md. Where a file
// has no **Quest:** line, the quest is the one v1-narrative.md places the beat in (section cited per rule).
// Record names (quest, scene and topic EditorIDs) are this WP's draft record layout (docs/dialogue-records.md,
// a DRAFT until WP-023 has its G-26a/b/c and G-38 result); numbers for stages are assigned by the record WPs
// (WP-088 and later), so stages are named by the beat here.
import { slug } from "./model.mjs";

// mode: scene   = lines in an authored scene; each line its own topic with one INFO; branching lives on the
//                 scene's phases and actions, so the INFO carries only the speaker condition.
//       select  = a topic with several INFOs the engine picks from by condition, started from a scene phase
//                 (return-encounter callbacks, tip-offs, NG+ variants, minor slot lines).
//       combat  = combat barks: a Combat/Taunt-subtype topic in the character's dialogue quest (non-scene).
//       crew    = convert crew set: follower and hello/idle topics (non-scene).
//       hello   = a Hello-subtype topic on an actor (non-scene).
// byId: per row-id prefix overrides inside a mixed section (capture k*, defeat d*, return r*, talk-down p*).
const ENC = (who) => "SkTr_DLG_" + who; // the named hunter's own dialogue quest (runs while that hunter is in play)

function hunterSections(who, extra = []) {
  const q = ENC(who);
  return [
    ...extra,
    { section: /\b[Tt]aunts\b/, quest: q, stage: "in combat (band from the director)", mode: "combat", scene: "-", purpose: "Combat" },
    { section: /Return encounters/, quest: q, stage: "return encounter: opening hail", mode: "select", scene: "ReturnHail", purpose: "Return" },
    { section: /Crew set/, quest: "SkTr_Crew_" + who, stage: "converted (crew)", mode: "crew", scene: "-", purpose: "Crew" },
    {
      section: /Capture|Defeat|defeat|Talked down|talk-down|bought off|buy-off|break|recruit|escape|Lose:|Win:/,
      quest: q,
      byId: {
        k: { stage: "capture: the player wakes in the hunter's cell", mode: "scene", scene: "Capture" },
        d: { stage: "defeat: the hunter escapes (D60)", mode: "scene", scene: "Defeat" },
        r: { stage: "return encounter: opening hail", mode: "select", scene: "ReturnHail", purpose: "Return" },
        p: { stage: "mid-fight dialogue: talk-down, buy-off, break, recruit (D19, D20, D31)", mode: "scene", scene: "TalkDown" },
        y: { stage: "the player yields (her code, D31, D42)", mode: "scene", scene: "Yield" },
        b: { stage: "buy-off negotiation (D19)", mode: "scene", scene: "Price" },
        x: { stage: "NG+ defeat or capture", mode: "scene", scene: "NGPlusEnd" },
      },
    },
  ];
}

export const RULES = {
  "juno-sayle.md": [
    { section: /^SJ-1\./, quest: "SkTr_Story_TrackerFinale", stage: "SysDef save: the Open Season wave before the finale (D212)", mode: "scene", scene: "OpenSeasonHail" },
    { section: /^SJ-2\./, quest: "SkTr_Story_TrackerFinale", stage: "SysDef save: Ridgeback Relay table (D212)", mode: "scene", scene: "RidgebackFinale" },
  ],
  "patience-varrick.md": hunterSections("Patience", [
    { section: /^1\. Big Score/, quest: "SkTr_Story_BigScore", stageFromQuestLine: true, mode: "scene", scene: "StagingMoon" },
    { section: /^7\. The parley/, quest: "SkTr_Story_BigScore", stageFromQuestLine: true, mode: "scene", scene: "Parley" },
    { section: /^8\. Top of the Board/, quest: "SkTr_Story_TopOfTheBoard", stage: "Stillwater Listening Post hunt (narrative §7 Quest 3)", mode: "scene", scene: "Stillwater" },
    { section: /^9\. Relay hall/, quest: "SkTr_Story_TopOfTheBoard", stage: "relay hall: her ending (narrative §7 Quest 3, D31, D110)", mode: "scene", scene: "Ending" },
  ]),
  "tally-brask.md": hunterSections("Brask", [
    { section: /^1\. Counter-Contract/, quest: "SkTr_Story_CounterContract", stageFromQuestLine: true, mode: "scene", scene: "Ambush" },
    { section: /^7\. The parley/, quest: "SkTr_Story_FollowTheMoney", stageFromQuestLine: true, mode: "scene", scene: "Parley" },
    { section: /^8\. Follow the Money/, quest: "SkTr_Story_FollowTheMoney", stageFromQuestLine: true, mode: "scene", scene: "RidgebackPA" },
    { section: /^9\. Last pressurised ring/, quest: "SkTr_Story_FollowTheMoney", stage: "last pressurised ring: his ending (narrative §6 Quest 3, D31, D110)", mode: "scene", scene: "Ending" },
  ]),
  "plumb-and-mags.md": [
    { section: /^Plumb 1\./, quest: "SkTr_Story_Sworn", stage: "contract in progress: Plumb on comms (narrative §6 Quest 1)", mode: "scene", scene: "SwornBriefing" },
    { section: /^Plumb 2\./, quest: "SkTr_Story_Sworn", stage: "collection scored at HQ", mode: "scene", scene: "SwornScore" },
    { section: /^Plumb 3\./, quest: ENC("Plumb"), stage: "first contact after the Tracker-to-Fleet betrayal stage (D124)", mode: "scene", scene: "FirstContact" },
    { section: /^Mags 1\./, quest: "SkTr_Story_BuyIn", stageFromQuestLine: true, mode: "scene", scene: "DeadMoon" },
    { section: /^Mags 2\./, quest: "SkTr_Story_BuyIn", stage: "the Due Process heist (comms)", mode: "scene", scene: "HeistComms" },
    { section: /^Mags 3\./, quest: "SkTr_Story_KeyAccess", stage: "locked Key door before Rook Meets King (D132)", mode: "scene", scene: "LockedDoor" },
    { section: /^Mags 4\./, quest: ENC("Mags"), stage: "first contact after the Fleet-to-Tracker betrayal stage (D124)", mode: "scene", scene: "FirstContact" },
    { section: /^Mags 8\./, quest: "SkTr_Story_FleetJobs", stage: "job offers at the dock before Rook Meets King (D142, D147)", mode: "scene", scene: "JobGiver" },
    { section: /^Mags 9\./, quest: "SkTr_Story_TrackerFinale", stage: "save without Rook Meets King: Mags at Delgado's desk (D152, D171, D220)", mode: "scene", scene: "DeskFinale" },
    ...hunterSections("Plumb").map((r) => ({ ...r, section: new RegExp("^Plumb \\d+\\. .*(" + r.section.source + ")"), quest: r.quest })),
    ...hunterSections("Mags").map((r) => ({ ...r, section: new RegExp("^Mags \\d+\\. .*(" + r.section.source + ")"), quest: r.quest })),
  ],
  "marrick.md": hunterSections("Marrick", [
    { section: /^1\. First contact/, quest: ENC("Marrick"), stage: "first contact: Mantis set worn or transponder on (D45)", mode: "scene", scene: "FirstContact" },
    { section: /^3\. The suit comes off/, quest: ENC("Marrick"), stage: "the player takes off the Mantis set (D45 pool swap)", mode: "scene", scene: "SuitOff" },
    { section: /^6\. Last message/, block: /^Last message/, quest: ENC("Marrick"), stage: "spared: last message, a day later (D166)", mode: "scene", scene: "LastMessage" },
    { section: /^6\. Last message/, block: /^Tip-offs/, quest: ENC("Marrick"), stage: "tip-off for a strike the director has scheduled (D166)", mode: "select", scene: "TipOff", purpose: "TipOff" },
  ]),
  "merriday.md": hunterSections("Merriday", [
    {
      section: /^1\. Run 1/,
      quest: ENC("Merriday"),
      byId: {
        a: { stage: "run 1: first contact (Artifacts held >= 7, D137)", mode: "scene", scene: "FirstContact" },
        c: { stage: "in combat or yielding (generic barks only)", mode: "combat", scene: "-", purpose: "Combat" },
      },
    },
    { section: /^3\. NG\+/, quest: ENC("Merriday"), stage: "NG+: first contact, same scene as run 1 (D103, D122)", mode: "scene", scene: "FirstContact" },
    { section: /^4\. NG\+/, quest: ENC("Merriday"), stage: "NG+ defeat or capture (D94, D156)", mode: "scene", scene: "NGPlusEnd" },
  ]),
  "boss-hunters.md": [
    { section: /^Tick 1\./, quest: ENC("Tick"), stage: "first contact (tier 1)", mode: "scene", scene: "FirstContact" },
    { section: /^Harrow 1\./, quest: ENC("Harrow"), stage: "the scan sweep and the hail (band 2, D42, D58)", mode: "scene", scene: "FirstContact" },
    { section: /^Pell 1\./, quest: ENC("Pell"), stage: "first contact: a wing and a boarding attempt (band 3, D42)", mode: "scene", scene: "FirstContact" },
    { section: /^Rhee 1\./, quest: ENC("Rhee"), stage: "the flagship drops in (band 4)", mode: "scene", scene: "FirstContact" },
    { section: /^Harrow 3\./, quest: ENC("Harrow"), stage: "the player yields: her code and one trophy (D31, D42)", mode: "scene", scene: "Yield" },
    ...["Tick", "Harrow", "Pell", "Rhee"].flatMap((who) => hunterSections(who).map((r) => ({ ...r, section: new RegExp("^" + who + " \\d+\\. .*(" + r.section.source + ")") }))),
  ],
  "vanilla-characters.md": [
    { section: /^1\. /, block: /^Joining/, quest: "SkTr_Story_Sworn", stage: "offered at HQ and turned in (D133)", mode: "scene", scene: "AgentNo1_Sworn", owner: "AgentNo1" },
    { section: /^1\. /, block: /^Fleet arc finale/, quest: "SkTr_Story_FleetFinale", stage: "Trackers HQ: the invoice and the choice (D153, D165, D169)", mode: "scene", scene: "AgentNo1_Finale", owner: "AgentNo1" },
    { section: /^1\. /, block: /^Betrayal, Fleet to Trackers/, quest: "SkTr_Story_Betrayal", stage: "Fleet to Trackers: the player surrenders (D29, D119, D221)", mode: "scene", scene: "AgentNo1_Surrender", owner: "AgentNo1" },
    { section: /^1\. /, block: /^Probation job "Cache"/, quest: "SkTr_Story_ProbationCache", stage: "probation briefing and pass (D124)", mode: "scene", scene: "AgentNo1_Cache", owner: "AgentNo1" },
    { section: /^1\. /, block: /^Tracker arc ending T4/, quest: "SkTr_Story_TrackerFinale", stage: "T4 Brought In: Agent No. 1 files the collection", mode: "scene", scene: "AgentNo1_BroughtIn", owner: "AgentNo1" },
    { section: /^2\. /, block: /^Burned beat/, quest: "SkTr_Story_Burned", stage: "Burned, way back = Trackers (D111, D174)", mode: "scene", scene: "Inevitable_Burned", owner: "Inevitable" },
    { section: /^2\. /, block: /^SysDef mid-arc/, quest: "SkTr_Story_SysDefOffer", stage: "SysDef mid-arc: the one-time offer (D92)", mode: "scene", scene: "Inevitable_Offer", owner: "Inevitable" },
    { section: /^3\. /, block: /^Burned beat/, quest: "SkTr_Story_Burned", stage: "Burned, way back = Fleet (D111, D174)", mode: "scene", scene: "Shinya_Burned", owner: "Shinya" },
    { section: /^3\. /, block: /^"No way back"/, quest: "SkTr_Story_Burned", stage: "Burned, no way back (D174)", mode: "scene", scene: "Shinya_NoWayBack", owner: "Shinya" },
    { section: /^3\. /, block: /^The Key's bounty board/, quest: "SkTr_Boards", stage: "the player browses our board at The Key (D130)", mode: "hello", scene: "-", owner: "Shinya", purpose: "BoardHello" },
    { section: /^4\. /, block: /^Fleet jobs after RMK/, quest: "SkTr_Story_FleetJobs", stage: "job briefings after Rook Meets King (D147)", mode: "scene", scene: "Delgado_Jobs", owner: "Delgado" },
    { section: /^4\. /, block: /^Tracker arc finale/, quest: "SkTr_Story_TrackerFinale", stage: "Delgado's office: the invoice and the choice (D165, D169)", mode: "scene", scene: "Delgado_Finale", owner: "Delgado" },
    { section: /^4\. /, block: /^Betrayal, Tracker to Fleet/, quest: "SkTr_Story_Betrayal", stage: "Tracker to Fleet: the player's own contract (D29, D119; T5)", mode: "scene", scene: "Delgado_Collect", owner: "Delgado" },
    { section: /^4\. /, block: /^Probation job "Delivery"/, quest: "SkTr_Story_ProbationDelivery", stage: "probation briefing, handoff and pass (D124)", mode: "scene", scene: "Delgado_Delivery", owner: "Delgado" },
    { section: /^6\. /, block: /^The demand/, quest: "SkTr_Story_Kidnap", stage: "the Lodge: the ransom insurance (D107, D120)", mode: "scene", scene: "Lodge", owner: "Kidnap" },
    { section: /^6\. /, block: /^The handoff/, quest: "SkTr_Story_Kidnap", stage: "the handoff: a companion pays (D120)", mode: "scene", scene: "Handoff", owner: "Kidnap" },
    { section: /^6\. /, block: /^Barrett as hostage/, quest: "SkTr_Story_Kidnap", stage: "after Barrett's release, at the Lodge (D107)", mode: "scene", scene: "BarrettHome", owner: "Kidnap" },
    { section: /^6\. /, block: /^Template kidnapper/, quest: "SkTr_Story_Kidnap", stage: "the handoff: the kidnap crew's demand", mode: "scene", scene: "Handoff", owner: "Kidnap" },
    { section: /^7\. Roach/, quest: "SkTr_Story_Sworn", stage: "Plumb introduced at HQ (D133)", mode: "scene", scene: "Roach_Cameo", owner: "Roach" },
    {
      section: /^8\. Betty/,
      quest: "SkTr_Alerts",
      byId: {
        b1: { stage: "band-2+ hunt foreshadowed, informant tell (D36, D57, D75)", mode: "scene", scene: "Betty_Warning" },
        b2: { stage: "the player talks to Betty after the tell", mode: "hello", scene: "-", purpose: "BettyHello" },
        b3: { stage: "band-2+ hunt foreshadowed: cockpit note", mode: "scene", scene: "Betty_Warning" },
      },
      owner: "Betty",
    },
  ],
};

// Minor hunters (story/content/minor-hunters.md): their 5 slots play in the tier's encounter quest.
export function minorPlacement(row) {
  const tier = Math.floor((row.minor.num - 1) / 4) + 1;
  const q = "SkTr_Enc_Ground_T" + tier + "|SkTr_Enc_Space_T" + tier;
  const slotStage = {
    first: "first contact",
    buyoff: "buy-off accepted (D19)",
    talkdown: "talk-down accepted (D19)",
    defeat: "defeat: escape after the 1st and 2nd defeat (D60, Q-M2)",
    closing: "closing beat: break (D156)",
  };
  return { quest: q, stage: slotStage[row.id], mode: "select", scene: "SkTr_SCN_Enc_T" + tier + "_" + row.id, topic: "SkTr_TOP_Minor_T" + tier + "_" + row.id };
}

export function findRule(row) {
  const rules = RULES[row.file] || [];
  for (const rule of rules) {
    if (!rule.section.test(row.section)) continue;
    if (rule.block && !rule.block.test(row.block || "")) continue;
    let r = { ...rule };
    if (rule.byId) {
      const prefix = /^[a-z]+/.exec(row.id)[0];
      const sub = rule.byId[row.id] || rule.byId[prefix];
      if (!sub) continue;
      r = { ...rule, ...sub };
    }
    if (r.stageFromQuestLine) {
      const q = row.questLine || "";
      const m = /stage (.+)$/.exec(q) || /^[^,]+, (.+)$/.exec(q);
      r.stage = m ? m[1].replace(/^"|"$/g, "") : q;
    }
    return r;
  }
  return null;
}

// ---------- conditions (symbolic scheme; the CK mapping is in docs/dialogue-records.md) ----------

const OUTCOME_PATTERNS = [
  [/won or fled/i, "LastOutcome(PlayerWon|PlayerFled)"],
  [/beat him badly/i, "LastOutcome(PlayerWon) AND ScarStage>=2"],
  [/tried to buy him off/i, "LastOutcome(PlayerOfferedBuyOff)"],
  [/escaped (his|her) (brig|cell)/i, "LastOutcome(PlayerEscapedCapture)"],
  [/surrendered last time/i, "LastOutcome(PlayerYielded)"],
  [/(bought (him|her) off|paid him last time|player paid him)/i, "LastOutcome(PlayerBoughtOff)"],
  [/(player (won|beat)|won last time|beat him last time)/i, "LastOutcome(PlayerWon)"],
  [/fled/i, "LastOutcome(PlayerFled)"],
  [/same location/i, "SamePlace"],
];

export function selectionConditions(row, placement) {
  const n = row.notes || "";
  const out = [];
  const band = /\bBand (\d)(?:-(\d))?/.exec(n);
  if (band) out.push("Band(" + band[1] + (band[2] ? ".." + band[2] : "") + ")");
  if (placement.purpose === "Combat") {
    if (/\b(space|Space)\b/.test(n)) out.push("InSpace");
    if (/\b(ground|Ground|boarding)\b/.test(n)) out.push("OnGround");
    if (/lost contact|loses the player|breaks (contact|line of sight)/i.test(n)) out.push("Event(LostTarget)");
  }
  if (placement.purpose === "Return") {
    if (/(any return|return, any)/i.test(n)) out.push("Callback(Any) [lowest priority]");
    else {
      for (const [re, cond] of OUTCOME_PATTERNS) {
        if (re.test(n)) {
          out.push(cond);
          break;
        }
      }
      if (/tries again|on the repeat|refuses now/i.test(n)) out.push("BoughtOffCount>=1 AND BuyOffOffered");
      const follows = /Follows (r\d+[a-z]?)/.exec(n);
      if (follows) out.push("After(" + follows[1] + ")");
    }
  }
  if (placement.purpose === "TipOff") out.push("StrikeScheduled");
  if (/\bNG\+/.test(row.section)) out.push("NGPlus");
  else if (/^\d+\. Run 1/.test(row.section)) out.push("NOT NGPlus");
  if (/RMK only|\*\*Gate: \*The Starjacker\* done\*\*|needs RMK/.test(n)) out.push("RMK");
  if (row.file === "vanilla-characters.md" && /^4\. /.test(row.section)) out.push("RMK");
  if (/Resolved only|\(Resolved only\)|if Resolved/i.test(n)) out.push("Resolved");
  if (/\*The Starjacker\* done/.test(n)) out.push("StarjackerDone");
  if (/Fleet captain/.test(n)) out.push("WasFleetCaptain");
  if (/Only while the Trackers door is open|Only while the Trackers door is open/.test(row.block + " " + n)) out.push("TrackersDoorOpen");
  if (/Only while the Fleet door is open/.test(n)) out.push("FleetDoorOpen");
  if (/Tracker-made gear/.test(n)) out.push("PlayerWearsTrackerGear");
  if (/only at The Key/.test(n)) out.push("InLocation(TheKey)");
  return [...new Set(out)];
}

export function crewSlot(row) {
  const n = row.notes || "";
  if (/recruit/i.test(n)) return "Recruit";
  if (/greeting/i.test(n)) return "Greeting";
  if (/^follow/i.test(n)) return "Follow";
  if (/^wait/i.test(n)) return "Wait";
  if (/assigned/i.test(n)) return "Assigned";
  if (/idle|after a space fight/i.test(n)) return "Idle";
  if (/dismiss/i.test(n)) return "Dismiss";
  return "Other";
}

export function ownerSlug(row) {
  return slug(row.character && row.file !== "vanilla-characters.md" ? row.speaker : row.speaker);
}
