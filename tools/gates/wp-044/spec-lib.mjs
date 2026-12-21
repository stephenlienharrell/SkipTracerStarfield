// WP-044 leaf-wp-044.1: the rules of the grunt records, judged on a records plan (tools/records planner output) and
// the slot script's source. Used by check-spec.mjs on the real plan and on the positive-control fixtures. (The SkTr_
// prefix of every EditorID is the planner's own rule, E_PREFIX, so it is not repeated here.)
// Every finding is [code, text]. The rules (codes):
//   E_KW_SPAWNED       P-29: every NPC template of the plan carries SkTr_KW_Spawned (dbg audit counts spawned refs by it)
//   E_TEMPLATE_FLAGS   a template-driven NPC that sets its own Keywords or Factions takes that field from its template
//                      (then ours would be dropped)
//   E_TIER_KW          a SkTr_Grunt_T<n>_* template does not carry exactly its tier keyword SkTr_KW_GruntTier<n>
//   E_POOL_FAC         a SkTr_Grunt_*_<Pool> template is not in exactly its pool's faction (Tracker/Fleet hunters)
//   E_TEMPLATE_LIST    a grunt template is not templated on our own list SkTr_LL_Grunt_<same suffix>
//   E_LIST_ENTRY       one of our grunt lists is empty, or holds one of our own records (D24: fixed templates over vanilla
//                      leveled actors; no named hunter, no promotion), or something other than a FormKey
//   E_GRUNT_SET        tiers 1 and 2 do not both exist for both pools (four templates, four lists)
//   E_FACTIONS         one of the five F-23 factions is missing
//   E_FAC_RELATION     a faction relation names something other than our own factions (PlayerFaction included:
//                      hostility to the player is set at run time by the encounter, WP-048)
//   E_D64              the Tracker-side and Fleet-side hunter factions are not mutual enemies (D64 crossfire)
//   E_QUEST_START      the slot test quest is start-game enabled (release gate, section 2.6)
//   E_SLOTS            the slot quest's aliases are not Optional reference slots with IDs 0..N-1 in the vanilla layout,
//                      or SlotCount / FirstSlotAliasId do not match them
//   E_PROPS            the slot quest's script properties are not in name order, differ from the script's declared
//                      properties, or do not point at the grunt templates, outfits and SkTr_KW_Spawned
//   E_OUTFIT           a grunt outfit is missing, empty, or holds one of our own records
import { byEdid, ownEdid, properties } from "./lib.mjs";

export const FACTIONS = ["SkTr_Fac_TrackerHunters", "SkTr_Fac_FleetHunters", "SkTr_Fac_Freelancers", "SkTr_Fac_MantisPool", "SkTr_Fac_Recruited"];
export const POOL_FAC = { Tracker: "SkTr_Fac_TrackerHunters", Fleet: "SkTr_Fac_FleetHunters" };
export const SLOT_QUEST = "SkTr_Test_GruntSlots";
export const SLOT_SCRIPT = "SkTr:Encounters:GruntSlots";
const GRUNT_RE = /^SkTr_Grunt_T(\d+)_(\w+)$/;

export function judgeSpec(plan, slotPsc) {
  const f = [];
  const E = byEdid(plan);
  const own = (ref) => ownEdid(plan, ref);
  const npcs = plan.records.filter((r) => r.kind === "Npc");
  let spawnedKw = 0;
  for (const n of npcs) {
    const kws = (n.keywords || []).map(own);
    if (kws.includes("SkTr_KW_Spawned")) spawnedKw++;
    else f.push(["E_KW_SPAWNED", `${n.editorId} does not carry SkTr_KW_Spawned (P-29)`]);
    // Only a field the NPC sets itself can be dropped by its template: an NPC with own keywords must not take Keywords,
    // one with own factions must not take Factions (WP-006's SkTr_Debug_AuditProbe has no factions and takes them).
    if (n.template) for (const [fl, own] of [["Keywords", n.keywords], ["Factions", n.factions]])
      if ((own || []).length && (n.useTemplateActors || []).includes(fl)) f.push(["E_TEMPLATE_FLAGS", `${n.editorId} takes ${fl} from its template`]);
  }
  const grunts = npcs.filter((n) => GRUNT_RE.test(n.editorId));
  const seen = new Set();
  for (const g of grunts) {
    const [, tier, pool] = GRUNT_RE.exec(g.editorId);
    seen.add(`${tier}/${pool}`);
    const kws = (g.keywords || []).map(own);
    const tierKws = kws.filter((k) => /^SkTr_KW_GruntTier\d+$/.test(k || ""));
    if (tierKws.length !== 1 || tierKws[0] !== `SkTr_KW_GruntTier${tier}`) f.push(["E_TIER_KW", `${g.editorId} tier keywords ${JSON.stringify(tierKws)}, want SkTr_KW_GruntTier${tier}`]);
    const facs = (g.factions || []).map((x) => own(x.faction));
    if (!POOL_FAC[pool] || facs.length !== 1 || facs[0] !== POOL_FAC[pool]) f.push(["E_POOL_FAC", `${g.editorId} factions ${JSON.stringify(facs)}, want [${POOL_FAC[pool]}]`]);
    const listName = `SkTr_LL_Grunt_T${tier}_${pool}`;
    if (own(g.template) !== listName || !E[listName] || E[listName].kind !== "LeveledNpc") f.push(["E_TEMPLATE_LIST", `${g.editorId} template ${g.template} is not our ${listName}`]);
  }
  for (const want of ["1/Tracker", "1/Fleet", "2/Tracker", "2/Fleet"]) if (!seen.has(want)) f.push(["E_GRUNT_SET", `no tier ${want.replace("/", " ")} grunt template`]);
  const lists = plan.records.filter((r) => r.kind === "LeveledNpc" && /^SkTr_LL_Grunt_/.test(r.editorId));
  if (lists.length < 4) f.push(["E_GRUNT_SET", `${lists.length} grunt lists, want 4`]);
  for (const l of lists) {
    if (!(l.entries || []).length) f.push(["E_LIST_ENTRY", `${l.editorId} is empty`]);
    for (const e of l.entries || []) {
      if (!/^[0-9A-F]{6}:\S+\.esm$/i.test(e.reference || "")) f.push(["E_LIST_ENTRY", `${l.editorId} entry ${e.reference} is not a FormKey`]);
      else if (own(e.reference) || e.reference.endsWith(":" + plan.plugin)) f.push(["E_LIST_ENTRY", `${l.editorId} holds our own record ${own(e.reference) || e.reference}`]);
    }
  }
  for (const name of FACTIONS) if (!E[name] || E[name].kind !== "Faction") f.push(["E_FACTIONS", `no faction ${name}`]);
  for (const fac of plan.records.filter((r) => r.kind === "Faction")) {
    for (const rel of fac.relations || []) {
      const t = own(rel.target);
      if (!t || !E[t] || E[t].kind !== "Faction") f.push(["E_FAC_RELATION", `${fac.editorId} has a relation to ${rel.target}, not one of our factions`]);
    }
  }
  const rel = (a, b) => ((E[a] || {}).relations || []).find((x) => own(x.target) === b);
  for (const [a, b] of [[POOL_FAC.Tracker, POOL_FAC.Fleet], [POOL_FAC.Fleet, POOL_FAC.Tracker]]) {
    const x = rel(a, b);
    if (!x || x.reaction !== "Enemy") f.push(["E_D64", `${a} -> ${b} is ${x ? x.reaction : "unset"}, want Enemy (D64)`]);
  }
  const q = E[SLOT_QUEST];
  if (!q) f.push(["E_SLOTS", `no quest ${SLOT_QUEST}`]);
  else {
    if ((q.flags || []).includes("StartGameEnabled")) f.push(["E_QUEST_START", `${SLOT_QUEST} is start-game enabled`]);
    const al = q.aliases || [];
    const ids = al.map((a) => a.id).sort((x, y) => x - y);
    if (!al.length || ids.join() !== ids.map((_, i) => i).join()) f.push(["E_SLOTS", `alias IDs ${ids} are not 0..N-1`]);
    for (const a of al) {
      if (a.type !== "reference" || !(a.flags || []).includes("Optional")) f.push(["E_SLOTS", `alias ${a.id} ${a.name} is not an Optional reference alias`]);
      if (a.layout !== "vanilla") f.push(["E_SLOTS", `alias ${a.id} ${a.name} layout ${a.layout} (ALFG/VTCK must be written)`]);
      if (a.forcedReference || a.uniqueActor) f.push(["E_SLOTS", `alias ${a.id} ${a.name} is pre-filled (slots are filled only by spawns)`]);
    }
    const sc = (q.scripts || []).find((s) => s.name === SLOT_SCRIPT);
    if (!sc) f.push(["E_PROPS", `${SLOT_QUEST} does not carry ${SLOT_SCRIPT}`]);
    else {
      const P = Object.fromEntries(sc.properties.map((p) => [p.name, p]));
      const names = sc.properties.map((p) => p.name);
      if (names.join() !== [...names].sort((x, y) => (x.toLowerCase() < y.toLowerCase() ? -1 : x.toLowerCase() > y.toLowerCase() ? 1 : 0)).join()) f.push(["E_PROPS", "properties are not in name order (PE-3)"]);
      if (!P.SlotCount || P.SlotCount.value !== al.length) f.push(["E_SLOTS", `SlotCount ${P.SlotCount && P.SlotCount.value} is not the alias count ${al.length}`]);
      if (!P.FirstSlotAliasId || P.FirstSlotAliasId.value !== 0) f.push(["E_SLOTS", "FirstSlotAliasId is not 0"]);
      for (const t of ["T1_Tracker", "T1_Fleet", "T2_Tracker", "T2_Fleet"]) if (!P["Grunt_" + t] || own(P["Grunt_" + t].value) !== "SkTr_Grunt_" + t) f.push(["E_PROPS", `Grunt_${t} does not point at SkTr_Grunt_${t}`]);
      for (const t of ["Tracker", "Fleet"]) if (!P["Outfit_" + t] || own(P["Outfit_" + t].value) !== "SkTr_Outfit_Grunt_" + t) f.push(["E_PROPS", `Outfit_${t} does not point at SkTr_Outfit_Grunt_${t}`]);
      if (!P.SkTr_KW_Spawned || own(P.SkTr_KW_Spawned.value) !== "SkTr_KW_Spawned") f.push(["E_PROPS", "SkTr_KW_Spawned does not point at the keyword"]);
      if (slotPsc !== null) {
        const declared = properties(slotPsc).filter((p) => p.kind === "auto").map((p) => p.name).sort();
        const given = [...names].sort();
        const missing = declared.filter((n) => !given.includes(n));
        const extra = given.filter((n) => !declared.includes(n));
        if (missing.length || extra.length) f.push(["E_PROPS", `script and record differ: not set ${JSON.stringify(missing)}, not declared ${JSON.stringify(extra)}`]);
      }
    }
  }
  for (const t of ["Tracker", "Fleet"]) {
    const o = E["SkTr_Outfit_Grunt_" + t];
    if (!o || o.kind !== "Outfit" || !(o.items || []).length) f.push(["E_OUTFIT", `SkTr_Outfit_Grunt_${t} missing or empty`]);
    else for (const it of o.items) if (own(it) || it.endsWith(":" + plan.plugin)) f.push(["E_OUTFIT", `SkTr_Outfit_Grunt_${t} holds our own record ${it}`]);
  }
  return { findings: f, counts: { records: plan.records.length, npcs: npcs.length, spawnedKw, grunts: grunts.length, lists: lists.length,
    factions: plan.records.filter((r) => r.kind === "Faction").length, slots: q ? (q.aliases || []).length : 0 } };
}
