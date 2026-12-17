// WP-206: parsers shared by check-session.mjs and check-harness.mjs (the test spec and the harness user log).

// The spec is the generator's YAML; its quests use one flow mapping per alias, so a line parser is enough here
// (and it refuses anything it does not understand).
export function parseSpec(text) {
  const quests = [];
  let q = null;
  for (const line of text.split(/\r?\n/)) {
    const e = /^\s+editorId: (SkTr_Proto206_\w+)\s*$/.exec(line);
    if (e) { q = { edid: e[1], tag: e[1].replace(/^SkTr_Proto206_/, ""), aliases: [] }; quests.push(q); continue; }
    const a = /^\s+- \{id: (\d+), name: (\w+)(.*)\}\s*$/.exec(line);
    if (a && q) {
      const rest = a[3];
      const type = /type: location/.test(rest) ? "location" : "reference";
      const lp = /layoutProbe: (\w+)/.exec(rest);
      q.aliases.push({ id: Number(a[1]), name: a[2], type, layout: lp ? lp[1] : "vanilla" });
    }
  }
  return quests.filter((x) => x.aliases.length);
}

export function parseLog(text) {
  const kv = (s) => Object.fromEntries([...s.matchAll(/(\w+)=((?:\[[^\]]*\])|\S+)/g)].map((m) => [m[1], m[2]]));
  const ev = { start: false, done: null, quest: {}, get: {}, ref: {}, loc: {}, stop: {} };
  for (const line of text.split(/\r?\n/)) {
    if (/SKTR\|H206\|START\b/.test(line)) ev.start = true;
    const d = /SKTR\|DONE\|H206\|(.*)$/.exec(line);
    if (d) ev.done = kv(d[1]);
    const m = /SKTR\|H206\|(quest|get|ref|loc|stop)\|(.*)$/.exec(line);
    if (!m) continue;
    const f = kv(m[2]);
    const key = m[1] === "quest" || m[1] === "stop" ? f.tag : `${f.tag}#${f.i}`;
    ev[m[1]][key] = f;
  }
  return ev;
}

// The game prints Papyrus Bools as "true"/"false" and the harness's own words as written ("Yes"), so every word
// compare here ignores case (b13: the real log had started=true and same=Yes; the fixtures had True and yes).
const is = (v, w) => typeof v === "string" && v.toLowerCase() === w.toLowerCase();

export function judge(q, ev, aliasCount) {
  const notes = [];
  const qs = ev.quest[q.tag];
  if (!qs) notes.push("no quest line");
  else if (!is(qs.started, "true")) notes.push(`started=${qs.started}`);
  let resolved = 0;
  for (const a of q.aliases) {
    const g = ev.get[`${q.tag}#${a.id}`];
    if (!g) { notes.push(`no get line for i=${a.id}`); continue; }
    const own = (g.alias || "").includes(`<alias ${a.name} on quest ${q.edid}`);
    const cast = a.type === "reference" ? /^\[ReferenceAlias </.test(g.ref || "") : /^\[LocationAlias </.test(g.loc || "");
    if (own && cast) resolved++;
    else notes.push(`GetAlias(${a.id}) gave ${g.alias}`);
    if (a.type === "reference") {
      const r = ev.ref[`${q.tag}#${a.id}`];
      if (own && cast && (!r || !is(r.same, "yes"))) notes.push(`alias ${a.id} ForceRefTo/GetReference: ${r ? `forced=${r.forced} got=${r.got}` : "no ref line"}`);
    } else {
      const l = ev.loc[`${q.tag}#${a.id}`];
      if (own && cast && l && !is(l.forced, "None") && !is(l.same, "yes")) notes.push(`alias ${a.id} ForceLocationTo/GetLocation: forced=${l.forced} got=${l.got}`);
    }
  }
  const beyond = Math.max(...q.aliases.map((a) => a.id)) + 1;
  const gb = ev.get[`${q.tag}#${beyond}`];
  if (beyond !== aliasCount) notes.push(`spec IDs end at ${beyond - 1} but the harness AliasCount is ${aliasCount}`);
  if (!gb) notes.push(`no get line for the None control i=${beyond}`);
  else if (!is(gb.alias, "None")) notes.push(`GetAlias(${beyond}) (no such ID) gave ${gb.alias}`);
  return { ok: notes.length === 0, resolved, n: q.aliases.length, notes };
}

