// WP-017: parse and judge the harness user log (tests/gates/WP-017/bor/proto/SkTr_Proto017.psc; line formats in
// docs/parts/WP-017/prototype.md "Log lines"). The harness prints facts; every decision is here. Word compares ignore
// case (the game prints Papyrus Bools as True/False, and logs every string literal in the case it first met anywhere
// in the Papyrus VM, "ref" as "Ref", bor b22): each log line is lower-cased before it is read.
export const TAGS = ["ready", "forms", "poster", "posterboard", "reg", "board", "place", "placecount", "keydisplay",
  "anchoroff", "cyclecheck", "cycle", "slot", "probe", "move", "skip", "save"];
// parts by session: s1 = fresh start, plugins A then B; s2 = the S1 save loaded; s3 = fresh start, B then A.
export const PARTS = {
  s1: ["fresh", "poster", "board-ta", "board-key", "place"],
  s2: ["loaded", "persist", "registration", "board-ta", "board-key", "reset"],
  s3: ["fresh", "board-ta", "board-key"],
};
export const REFRESHES = { s1: 20, s2: 5, s3: 20 };

const T = (v) => typeof v === "string" && v.toLowerCase() === "true";
const N = (v) => (v === undefined || v === null || v === "" ? NaN : Number(v));
const kv = (s) => Object.fromEntries([...s.matchAll(/(\w+)=((?:\[[^\]]*\])|\S*)/g)].map((m) => [m[1], m[2]]));
const isNone = (v) => v === undefined || /^none$/i.test(v);

export function parseLog(text) {
  const ev = { start: null, done: null, lines: [], shots: [] };
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.replace(/^\[[^\]]*\]\s*/, "").toLowerCase();
    let m;
    if ((m = /sktr\|p017\|start (.*)$/.exec(line))) { ev.start = kv(m[1]); continue; }
    if ((m = /sktr\|done\|p017\|(.*)$/.exec(line))) { ev.done = kv(m[1]); continue; }
    if ((m = /sktr\|shot\|(\S+)/.exec(line))) { ev.shots.push(m[1]); continue; }
    if ((m = /sktr\|p017\|board\|(\w+)\|(.*)$/.exec(line))) { ev.lines.push({ ...kv(m[2]), _t: "board", board: m[1], skipped: /skipped/.test(m[2]) }); continue; }
    if ((m = /sktr\|p017\|(\w+)\|(.*)$/.exec(line))) ev.lines.push({ ...kv(m[2]), _t: m[1] });
  }
  return ev;
}

const all = (ev, t, pred = () => true) => ev.lines.filter((l) => l._t === t && pred(l));
const one = (ev, tag, pred) => all(ev, tag, pred)[0];

// judge(ev, session, part) -> {findings: [string], token}
export function judge(ev, session, part) {
  const f = [];
  let token = "";
  const phase = session === "s2" ? "loaded" : "fresh";
  if (part === "fresh" || part === "loaded") {
    if (!ev.start || ev.start.phase !== phase) f.push(`no START phase=${phase}`);
    if (!ev.done || ev.done.phase !== phase) f.push(`no DONE phase=${phase} (the session did not finish)`);
    const r = one(ev, "ready");
    if (!r || !T(r.p3d)) f.push("the player's 3D was not loaded (ready p3d)");
    if (ev.start && !T(ev.start.pluginb)) f.push("plugin B is not loaded (START pluginb)");
    if (part === "fresh") {
      const fm = one(ev, "forms");
      if (!fm) f.push("no forms line");
      else for (const [k, v] of Object.entries(fm)) if (k !== "_t" && isNone(v)) f.push(`form ${k} did not resolve (None)`);
      if (!one(ev, "save")) f.push("no save line");
    } else if (ev.start && T(ev.start.fallback)) f.push("RunLoaded ran from the fallback timer, not OnPlayerLoadGame (the load event did not reach the harness)");
    token = part === "fresh" ? `SESSION ${session.toUpperCase()} FRESH DONE` : `SESSION S2 LOADED DONE`;
  } else if (part === "poster") {
    const pre = one(ev, "poster", (l) => l.stage === "pre");
    const syn = one(ev, "poster", (l) => l.stage === "synthetic");
    const post = one(ev, "poster", (l) => l.stage === "post");
    if (!pre || !post) f.push("no pre/post poster lines");
    else {
      if (T(pre.sfta00)) f.push("SFTA00 was already done at the start: the 'not before SFTA00' half is untested");
      if (T(pre.started) || N(pre.count) !== 0) f.push(`before SFTA00: started=${pre.started} count=${pre.count} (want false, 0)`);
      if (!syn || !T(syn.sfta00)) f.push("SFTA00 could not be completed synthetically");
      if (!T(post.started)) f.push("the poster quest's AddPosterStage was not set after SFTA00");
      if (!(N(post.count) >= 1)) f.push(`after SFTA00 the HQ display holds ${post.count} of our poster (want >= 1)`);
      if (!T(post.running)) f.push("the poster quest is not running");
    }
    for (const s of ["poster_front", "poster_back"]) if (!ev.shots.includes(s)) f.push(`no SHOT ${s}`);
    token = `POSTER OK pre=0 post=${post && post.count} route=${syn ? syn.route : "-"}`;
  } else if (part === "board-ta" || part === "board-key") {
    const b = part.slice(6);
    const want = REFRESHES[session];
    const reg = one(ev, "reg", (l) => l.board === b && l.when === "registered");
    if (!reg) f.push(`no registration line for ${b}`);
    else {
      if (reg.own !== "types1/quests1") f.push(`our quest is not registered on ${b}: own=${reg.own}`);
      if (reg.b !== "types1/quests1") f.push(`plugin B's quest is not registered on ${b}: b=${reg.b}`);
      if (reg.vanilla !== "types1/quests1") f.push(`the vanilla entry is missing on ${b}: vanilla=${reg.vanilla}`);
    }
    // the last `want` refresh lines of this board in this session (S2 runs each board once)
    const rs = all(ev, "board", (l) => l.board === b && !l.skipped);
    if (all(ev, "board", (l) => l.board === b && l.skipped).length) f.push(`board ${b} skipped (no MissionParent)`);
    if (rs.length !== want) f.push(`${rs.length} refreshes on ${b}, want ${want}`);
    const noV = rs.filter((l) => !(N(l.vanilla) >= 1)).map((l) => l.i);
    if (noV.length) f.push(`no vanilla job ready on ${b} at refresh ${noV.join(",")}`);
    const own = rs.filter((l) => l.own === "1").length;
    const bb = rs.filter((l) => l.b === "1").length;
    const sh = rs.filter((l) => l.shared === "1").length;
    if (!own) f.push(`our own-keyword job (plugin A) never ready on ${b}`);
    if (!bb) f.push(`plugin B's job never ready on ${b}`);
    token = `BOARD ${b.toUpperCase()} OK ${session} refreshes=${rs.length} vanilla_every=yes own=${own} b=${bb} shared=${sh}`;
  } else if (part === "place") {
    const pl = (tag) => one(ev, "place", (l) => l.tag === tag);
    const want = { hq: "placed", "hq-again": "kept", key: "placed", "key-again": "kept", btnleft: "placed", btnright: "placed", anchoroff: "anchor_off" };
    for (const [t, r] of Object.entries(want)) { const l = pl(t); if (!l || l.result !== r) f.push(`place ${t}: result=${l ? l.result : "missing"}, want ${r}`); }
    for (const t of ["hq", "key"]) { const c = one(ev, "placecount", (l) => l.tag === t); if (!c || N(c.count) !== 1) f.push(`${t}: ${c ? c.count : "no"} display copies near the anchor after placing twice, want 1`); }
    const kd = one(ev, "keydisplay");
    if (!kd || N(kd.items) !== 3 || !T(kd.left) || !T(kd.right)) f.push(`Key display: items=${kd && kd.items} left=${kd && kd.left} right=${kd && kd.right} (want 3, true, true)`);
    const cyc = all(ev, "cycle");
    if (cyc.length < 2 || cyc.some((c) => !T(c.linked) || !T(c.samedisplay))) f.push(`cycling: ${cyc.length} cycle line(s), linked/samedisplay must all be true`);
    for (const s of ["3", "2"]) { const c = one(ev, "cyclecheck", (l) => l.when === "s1" && l.slot === s); if (!c || N(c.fired) !== 1) f.push(`button slot ${s} activation fired ${c ? c.fired : "no line"} cycle(s), want 1`); }
    const ao = one(ev, "anchoroff");
    if (!ao || !isNone(ao.slot) || !T(ao.anchorenabled)) f.push(`anchor disabled: slot=${ao && ao.slot} anchorenabled=${ao && ao.anchorenabled} (want None, true)`);
    for (const c of ["hq", "key"]) { const p = one(ev, "probe", (l) => l.cell === c && l.when === "placed"); if (!p || !(N(p.count) >= 1)) f.push(`probe at ${c} not placed (count=${p && p.count})`); }
    for (const s of ["key_before", "key_after"]) if (!ev.shots.includes(s)) f.push(`no SHOT ${s}`);
    token = "PLACEMENT OK once=hq,key kept=2 anchor_off=nothing buttons=linked cycles=2";
  } else if (part === "persist") {
    const sl = (when, s) => one(ev, "slot", (l) => l.when === when && l.slot === String(s));
    const okSlot = (when, s, linked) => {
      const l = sl(when, s);
      if (!l || isNone(l.ref)) return `${when} slot ${s}: no object`;
      if (T(l.deleted) || T(l.disabled) || !T(l.samecell) || !(N(l.moved) < 0.5)) return `${when} slot ${s}: deleted=${l.deleted} disabled=${l.disabled} samecell=${l.samecell} moved=${l.moved}`;
      if (linked && !T(l.linked)) return `${when} slot ${s}: the button lost its link (linked=${l.linked})`;
      return null;
    };
    for (const [s, lk] of [[1, false], [2, true], [3, true]]) { const e = okSlot("afterload", s, lk); if (e) f.push(e); }
    const s4 = sl("afterload", 4);
    if (!s4 || !isNone(s4.ref)) f.push("slot 4 (anchor disabled) holds an object after load");
    const e0 = okSlot("hq1", 0, false); if (e0) f.push(e0);
    const pk = one(ev, "placecount", (l) => l.tag === "afterload");
    if (!pk || N(pk.key) !== 1 || N(pk.buttons) !== 2) f.push(`after load near the Key anchor: displays=${pk && pk.key} buttons=${pk && pk.buttons} (want 1, 2)`);
    const ph = one(ev, "placecount", (l) => l.tag === "hq1");
    if (!ph || N(ph.hq) !== 1) f.push(`after load at HQ: displays=${ph && ph.hq} (want 1)`);
    const kd = sl("afterload", 1);
    if (kd && !(N(kd.items) === 3)) f.push(`the Key display holds ${kd.items} items after load, want 3`);
    const cc = one(ev, "cyclecheck", (l) => l.when === "afterload");
    if (!cc || N(cc.fired) !== 1) f.push(`cycling after load fired ${cc ? cc.fired : "no line"}, want 1 (the remote OnActivate registration did not survive)`);
    const pb = one(ev, "posterboard", (l) => l.when === "afterload");
    if (!pb || !(N(pb.count) >= 1)) f.push(`the HQ poster after load: count=${pb && pb.count}`);
    token = "PERSIST OK slots=4 links=2 cycling=yes poster=yes";
  } else if (part === "registration") {
    const r = ["ta", "key"].map((b) => one(ev, "reg", (l) => l.board === b && l.when === "afterload"));
    if (r.some((x) => !x || x.mp === "none")) f.push("no afterload registration line for both boards");
    const ans = r.map((x) => (x && x.own === "types1/quests1" ? "kept" : "lost"));
    if (r.some((x) => x && x.vanilla !== "types1/quests1")) f.push("the vanilla entry is missing after load");
    token = `REGISTRATION AFTER LOAD ta=${ans[0]} key=${ans[1]}`;
  } else if (part === "reset") {
    const sk = ["reset-key", "reset-hq"].map((t) => one(ev, "skip", (l) => l.tag === t));
    sk.forEach((s, i) => { if (!s || !(N(s.moved) >= 30)) f.push(`${["reset-key", "reset-hq"][i]}: game time moved ${s ? s.moved : "-"} days, want >= 30`); });
    const pr = { key: one(ev, "probe", (l) => l.cell === "key" && l.when === "key2"), hq: one(ev, "probe", (l) => l.cell === "hq" && l.when === "hq2") };
    for (const [c, p] of Object.entries(pr)) {
      if (!p) f.push(`no probe line at ${c} after the reset`);
      else if (N(p.count) !== 0) f.push(`${c}: the probe is still there (count=${p.count}): the cell did not reset, so persistence across a reset is not shown`);
    }
    const sl = (when, s) => one(ev, "slot", (l) => l.when === when && l.slot === String(s));
    for (const [when, s, lk] of [["key2", 1, false], ["key2", 2, true], ["key2", 3, true], ["hq2", 0, false]]) {
      const l = sl(when, s);
      if (!l || isNone(l.ref) || T(l.deleted) || T(l.disabled) || !T(l.samecell) || !(N(l.moved) < 0.5) || (lk && !T(l.linked))) f.push(`${when} slot ${s} after the reset: ${l ? `ref=${l.ref} deleted=${l.deleted} samecell=${l.samecell} moved=${l.moved} linked=${l.linked}` : "no line"}`);
    }
    const cc = one(ev, "cyclecheck", (l) => l.when === "key2");
    if (!cc || N(cc.fired) !== 1) f.push(`cycling after the reset fired ${cc ? cc.fired : "no line"}, want 1`);
    const pb = one(ev, "posterboard", (l) => l.when === "hq2");
    token = `RESET OK probes=gone slots=kept cycling=yes hqposter=${pb ? pb.count : "-"}`;
  } else f.push(`unknown part ${part}`);
  return { findings: f, token };
}
