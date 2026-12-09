// Bark policy (docs/bark-policy.md, final audit P-38, VO-12): for every voice type in the cast and every
// minor hunter's voice type, and for every vanilla bark subtype that voice type recorded, decide whether our
// actor inherits the vanilla barks, masks them with an INFO of ours, or goes without (accepts silence).
// Evidence is the transcripts' CATEGORY, SUBTYPE and CONDITIONS columns.
import { allowedVoicedRow } from "./transcripts.mjs";

export const BARK_CATEGORIES = new Set(["Combat", "Detection", "Miscellaneous"]);
// Not barks: Shared Info rows are response pools other INFOs point at; Player rows are the player's own.
export const NON_BARK_SUBTYPES = new Set(["Shared Info"]);

// Condition functions an actor of ours meets the same way a vanilla actor of that voice type does
// (voice type, combat state, health, ship damage, player gender forms, random rolls). Anything else
// (faction, alias, quest stage, location, cell, keyword, specific actor, script variable) is "gated": our actor
// does not satisfy it unless we put it in that faction or alias, which we do not do for dialogue.
const GENERIC_FUNCTIONS = new Set([
  "GetIsVoiceType",
  "GetGroupMembersInRadiusCount",
  "GetGroupMemberCount",
  "GetHealthPercentage",
  "GetRandomPercent",
  "IsSneaking",
  "GetCombatDialogueDataInt",
  "GetIsPronoun",
  "IsWeaponOut",
  "GetDead",
  "IsSpaceshipEngineDestroyed",
  "IsSpaceshipShieldsDestroyed",
  "IsSpaceshipGravDriveDestroyed",
  "GetNumberOfSpaceshipWeaponsDestroyed",
  "HasVisualDetection",
  "IsMeleeAttacking",
  "GetPlayerGravityScale",
  "IsCombatTarget",
  "IsSpaceship",
  "IsInInterior",
  "IsInSpace",
  "IsInSpaceship",
  "GetDistance",
  "GetValuePercent",
  "GetTrespassWarningLevel",
  "IsTimeSpanAnyDay",
  "IsTimeSpanMorning",
  "IsTimeSpanAfternoon",
  "IsTimeSpanNight",
  "IsTimeSpanAnyNight",
  "IsActorAVictim",
]);

export function conditionFunctions(conditions) {
  return String(conditions || "")
    .split(/;\s*/)
    .map((c) => c.trim())
    .filter(Boolean)
    .map((c) => {
      const m = /^([A-Za-z]+)\((.*)$/.exec(c);
      return m ? { fn: m[1], args: m[2] } : { fn: c, args: "" };
    });
}

export function isGenericCondition({ fn, args }) {
  if (GENERIC_FUNCTIONS.has(fn)) return true;
  if (fn === "IsTrueForConditionForm") return /DialoguePlayerGender/.test(args);
  if (fn === "GetGlobalValue") return /TrueGlobal/.test(args);
  return false;
}

export function inheritable(row) {
  return conditionFunctions(row.CONDITIONS).every(isGenericCondition);
}

// D24 guard for inherited barks (F-78 lint scope): subtypes whose vanilla lines react to another NPC's death
// or fate are masked on every actor of ours.
export const GUARD_SUBTYPES = new Map([
  ["Ally Killed", "reacts to another NPC's death (D24 guard, F-78)"],
  ["Detect Friend Die", "reacts to another NPC's death (D24 guard, F-78)"],
  ["Notice Corpse", "reacts to another NPC's body (D24 guard, F-78)"],
]);

// Hello-type subtypes: a story character speaks only its authored greetings and crew set.
export const HELLO_SUBTYPES = new Set(["Hello", "Goodbye", "Idle", "Blocking Hellos", "Waiting For Player Input"]);

// Takes a character's file excludes (README "Voice assignment" notes).
export const EXCLUDED_TAKES = {
  genericfemale10: { re: /\bdarlin'?|\breckon\b|\bsugar\b|\bhon\b/i, why: "Patience uses only her flat or stern takes, never the folksy ones (README voice table; voice review M2)" },
};

export function decide({ vt, sub, cat, rows, role, hasTauntSet, hunterNameRe }) {
  const allowed = rows.filter(allowedVoicedRow);
  const inh = allowed.filter(inheritable);
  const gated = allowed.length - inh.length;
  const base = { lines: allowed.length, inheritable: inh.length, gated };
  if (GUARD_SUBTYPES.has(sub)) return { ...base, decision: "mask", reason: GUARD_SUBTYPES.get(sub) };
  if (hasTauntSet && cat === "Combat" && sub === "Taunt") return { ...base, decision: "mask", reason: "our own band taunt set owns this subtype (README: band sets hold only if vanilla taunts do not also fire)" };
  if (role === "story" && cat === "Miscellaneous" && HELLO_SUBTYPES.has(sub)) return { ...base, decision: "mask", reason: "story character: only authored greetings, scene lines and the crew set" };
  const ex = EXCLUDED_TAKES[vt];
  if (ex && inh.some((r) => ex.re.test(r.RESPONSE_TEXT))) return { ...base, decision: "mask", reason: ex.why };
  if (hunterNameRe && inh.some((r) => hunterNameRe.test(r.RESPONSE_TEXT))) return { ...base, decision: "mask", reason: "an inheritable line names one of our hunters (D139)" };
  if (!inh.length) return { ...base, decision: "accept silence", reason: allowed.length ? "every vanilla line here is gated by conditions our actor does not meet" : "no base-game or SFBGS003 line" };
  return { ...base, decision: "inherit", reason: "generic conditions only" };
}

// Group bark rows of one voice type by (category, subtype).
export function subtypesOf(rows) {
  const groups = new Map();
  for (const r of rows) {
    if (!BARK_CATEGORIES.has(r.CATEGORY) || NON_BARK_SUBTYPES.has(r.SUBTYPE)) continue;
    if (!allowedVoicedRow(r)) continue;
    const k = r.CATEGORY + "|" + r.SUBTYPE;
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k).push(r);
  }
  // include the paid/DLC-only rows of a subtype too, so a subtype with no allowed line is still listed
  for (const r of rows) {
    if (!BARK_CATEGORIES.has(r.CATEGORY) || NON_BARK_SUBTYPES.has(r.SUBTYPE)) continue;
    const k = r.CATEGORY + "|" + r.SUBTYPE;
    if (!groups.has(k)) groups.set(k, []);
  }
  return groups;
}
