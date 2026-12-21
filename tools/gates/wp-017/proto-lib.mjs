// WP-017: the rules of the two prototype plugins, applied to their plans (check-proto.mjs) and to the .esm files
// read back after a build (check-cloud-build.mjs, the bor evidence). One function, so plan and read-back are judged
// alike. judgeProto(planA, planB, harnessPsc, posterPsc, children) -> {findings: [[code, text]], facts}.
import { properties } from "./lib.mjs";

// Vanilla script properties, any flag order ("int Property X = -1 Mandatory Const Auto"): [{name, mandatory, hasDefault}]
export function vanillaProps(text) {
  const out = [];
  for (const line of text.split(/\r?\n/)) {
    const m = line.replace(/;.*$/, "").match(/^\s*[A-Za-z0-9_:]+(?:\[\])?\s+Property\s+([A-Za-z0-9_]+)(\s*=\s*\S+)?((?:\s+[A-Za-z]+)*)\s*$/i);
    if (m && /\bAuto(ReadOnly)?\b/i.test(m[3])) out.push({ name: m[1], mandatory: /\bMandatory\b/i.test(m[3]), hasDefault: !!m[2] });
  }
  return out;
}

const local = (fk) => (fk || "").split(":")[0].toUpperCase();
const plugin = (fk) => ((fk || "").split(":")[1] || "").toLowerCase();
const isVanilla = (fk) => /^(starfield|sfbgs003)\.esm$/.test(plugin(fk));

// The last child of a branch among the given masters, from the xEdit export fixture.
export function lastChild(children, branch, masters = ["Starfield.esm", "SFBGS003.esm"]) {
  const b = Object.values(children.branches).find((x) => x.formId.slice(-6) === branch || x.formId === branch);
  if (!b) return null;
  const ms = masters.map((m) => m.toLowerCase());
  const kids = b.children.filter((k) => ms.includes(String(k.master).toLowerCase()));
  const named = new Set(kids.map((k) => k.previous));
  const ends = kids.filter((k) => !named.has(k.formId));
  return ends.length === 1 ? ends[0].formId.slice(-6) : null;
}

export function judgeProto(A, B, harnessPsc, posterPsc, children, { readback = false, posterOptional = false } = {}) {
  const F = [];
  const add = (c, t) => F.push([c, t]);
  const facts = { nodes: 0, copies: 0 };
  for (const [tag, plan] of [["A", A], ["B", B]]) {
    if (!plan) { add("E_PLAN", `plan ${tag} missing`); continue; }
    const own = new Map(plan.records.map((r) => [r.formId.toUpperCase(), r]));
    const ownRef = (fk) => !!fk && !isVanilla(fk) && own.has(local(fk));
    for (const r of plan.records) {
      const id = parseInt(r.formId, 16);
      if (!(id >= 0x001300 && id <= 0x0013ff)) add("E_BLOCK", `${tag} ${r.editorId} ${r.formId} outside 001300-0013FF`);
      if (!/^SkTr_Proto017b?_/.test(r.editorId)) add("E_EDID", `${tag} ${r.editorId} lacks the prototype prefix`);
      if (r.kind === "Copy") {
        facts.copies++;
        if (!readback && !isVanilla(r.copyFrom)) add("E_COPY", `${tag} ${r.editorId} copies ${r.copyFrom}, not a Starfield.esm/SFBGS003.esm record`);
      }
      if (r.kind === "Copy" && r.recordType === "StoryManagerQuestNode") {
        facts.nodes++;
        const want = lastChild(children, local(r.parent));
        const prev = local(r.previousSibling);
        const prevOwn = isVanilla(r.previousSibling) ? null : own.get(prev);
        if (!isVanilla(r.parent)) add("E_PARENT", `${tag} ${r.editorId} parent ${r.parent} is not a vanilla branch`);
        else if (!want) add("E_PARENT", `${tag} ${r.editorId} parent ${r.parent} is not a branch of the export fixture`);
        else if (isVanilla(r.previousSibling) ? prev !== want
          : !(prevOwn && prevOwn.recordType === "StoryManagerQuestNode" && local(prevOwn.parent) === local(r.parent))) {
          add("E_LAST", `${tag} ${r.editorId} previous sibling ${r.previousSibling} is not the last child ${want} of ${r.parent} (nor our node under it)`);
        }
        if (!(r.quests || []).length || (r.quests || []).some((q) => !ownRef(q))) add("E_NODEQUEST", `${tag} ${r.editorId} starts a quest that is not ours`);
        if (!readback && r.eventKeyword && !ownRef(r.eventKeyword)) add("E_KW", `${tag} ${r.editorId} event keyword ${r.eventKeyword} is not ours`);
      }
    }
    // One own-keyword node per branch in each plugin (A also one shared-keyword node per branch).
    for (const br of ["000057", "015302"]) {
      const ns = plan.records.filter((r) => r.recordType === "StoryManagerQuestNode" && local(r.parent) === br);
      // read back, a shared node shows the vanilla keyword of its condition; planned, it has none
      const withKw = ns.filter((r) => ownRef(r.eventKeyword)).length;
      const shared = ns.length - withKw;
      if (withKw !== 1) add("E_KW", `${tag} branch ${br}: ${withKw} own-keyword node(s), want 1`);
      if (tag === "A" && shared !== 1) add("E_KW", `A branch ${br}: ${shared} shared-keyword node(s), want 1`);
      if (tag === "B" && shared !== 0) add("E_KW", `B branch ${br}: ${shared} shared-keyword node(s), want 0`);
    }
  }
  if (A && B) {
    // Both plugins append at the same place (the second-plugin test, both load orders).
    for (const br of ["000057", "015302"]) {
      const first = (p) => (p.records.find((r) => r.recordType === "StoryManagerQuestNode" && local(r.parent) === br && isVanilla(r.previousSibling)) || {}).previousSibling;
      if (local(first(A)) !== local(first(B))) add("E_AB", `branch ${br}: A appends after ${first(A)}, B after ${first(B)}`);
    }
    const ha = A.records.find((r) => r.editorId === "SkTr_Proto017_Harness");
    if (!ha) add("E_HARNESS", "A has no SkTr_Proto017_Harness");
    else {
      if (!(ha.flags || []).includes("StartGameEnabled")) add("E_HARNESS", "harness quest is not start-game enabled");
      const sc = (ha.scripts || []).find((s) => s.name === "SkTr_Proto017");
      const props = sc ? sc.properties : [];
      const names = props.map((p) => p.name);
      const sorted = [...names].sort((a, b) => a.toLowerCase() < b.toLowerCase() ? -1 : a.toLowerCase() > b.toLowerCase() ? 1 : 0);
      if (names.join() !== sorted.join()) add("E_ORDER", "harness properties are not in name order");
      const declared = properties(harnessPsc).filter((p) => p.kind === "auto").map((p) => p.name);
      const miss = declared.filter((n) => !names.includes(n));
      const extra = names.filter((n) => !declared.includes(n));
      if (miss.length || extra.length) add("E_PROPS", `harness properties differ from the script: missing ${miss.join(",") || "-"} undeclared ${extra.join(",") || "-"}`);
      const bLock = Object.fromEntries(B.records.map((r) => [r.editorId, parseInt(r.formId, 16)]));
      for (const [p, e] of [["BKwTAId", "SkTr_Proto017b_KW_TA"], ["BKwKeyId", "SkTr_Proto017b_KW_Key"], ["BMissionTAId", "SkTr_Proto017b_MissionTA"], ["BMissionKeyId", "SkTr_Proto017b_MissionKey"]]) {
        const v = (props.find((x) => x.name === p) || {}).value;
        if (v !== bLock[e]) add("E_BID", `${p}=${v}, B's ${e} is ${bLock[e]}`);
      }
      const pb = (props.find((x) => x.name === "PluginB") || {}).value;
      if (pb !== "SkTr_Proto_WP017b.esm") add("E_BID", `PluginB=${pb}`);
    }
    const pq = A.records.find((r) => r.editorId === "SkTr_Proto017_PosterQuest");
    const ps = pq && (pq.scripts || []).find((s) => s.name === "SFBGS003:SFBGS003_WantedPosterQuestScript");
    if (!ps) add("E_POSTER", "no poster quest with SFBGS003:SFBGS003_WantedPosterQuestScript");
    else if (!posterPsc && posterOptional) { /* bor read-back: the property rule is the cloud's (check-proto.mjs) */ }
    else if (!posterPsc) add("E_POSTER", "the vanilla poster script source is not available (node tools/papyrus-check/setup.mjs)");
    else {
      const have = new Map(ps.properties.map((p) => [p.name, p]));
      const vp = vanillaProps(posterPsc);
      if (vp.length < 6) add("E_POSTER", `read ${vp.length} properties from the vanilla poster script, want >= 6`);
      for (const p of vp) {
        if (p.mandatory && !p.hasDefault && !have.has(p.name)) add("E_POSTER", `poster quest does not set the Mandatory property ${p.name}`);
      }
      for (const p of ps.properties) if (!vp.some((d) => d.name.toLowerCase() === p.name.toLowerCase())) add("E_POSTER", `poster quest sets ${p.name}, which the vanilla script does not declare`);
      const stages = new Set((pq.stages || []).map((s) => s.index));
      for (const n of ["AddPosterStage", "BountyAcceptedStage", "BountyCompletedStage"]) {
        const v = (have.get(n) || {}).value;
        if (v !== undefined && !stages.has(v)) add("E_POSTER", `${n}=${v} is not a stage of the poster quest`);
      }
      for (const n of ["WantedPoster", "CompletedPoster"]) {
        const v = (have.get(n) || {}).value;
        const r = A.records.find((x) => x.formId.toUpperCase() === local(v));
        if (!r || r.recordType !== "MiscItem") add("E_POSTER", `${n} is not our MiscItem copy`);
      }
      if (local((have.get("SFBGS003_SQ_WantedPosters") || {}).value) !== "007A0E") add("E_POSTER", "SFBGS003_SQ_WantedPosters is not 007A0E:SFBGS003.esm");
    }
  }
  return { findings: F, facts };
}
