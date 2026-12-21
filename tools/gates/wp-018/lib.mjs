// WP-018: helpers shared by the gate scripts of leaf-wp-018.1 (cloud) and leaf-wp-018.2 (bor).
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const HERE = path.dirname(fileURLToPath(import.meta.url));
export const REPO = path.resolve(HERE, "..", "..", "..");
export const WP = path.join(REPO, "tests", "gates", "WP-018");
export const PROTO = path.join(WP, "bor", "proto");
export const SPEC = path.join(PROTO, "records", "proto018.yaml");
export const HARNESS = path.join(PROTO, "SkTr_Proto018_Harness.psc");
export const repo = (p) => (path.isAbsolute(String(p)) || /^[A-Za-z]:[\\/]/.test(String(p)) ? path.resolve(String(p)) : path.resolve(REPO, ...String(p).split(/[\\/]/)));
export const read = (p) => fs.readFileSync(p, "utf8");

export function args(argv = process.argv.slice(2)) {
  const opt = (name, dflt = null) => { const i = argv.indexOf(name); return i >= 0 && i + 1 < argv.length ? argv[i + 1] : dflt; };
  const has = (name) => argv.includes(name);
  return { argv, opt, has };
}

/** Collects findings; finish() prints the success token, or with --must-flag the control token. */
export function reporter(okToken, controlToken, mustFlag) {
  const errors = [];
  return {
    errors,
    flag(code, msg) { errors.push(`${code}: ${msg}`); },
    finish(extra = "") {
      if (mustFlag) {
        if (!errors.length) { console.error("FAIL control: nothing was flagged"); process.exit(1); }
        for (const e of errors) console.log("flagged " + e);
        console.log(`${controlToken} findings=${errors.length}`);
        process.exit(0);
      }
      if (errors.length) { for (const e of errors) console.error("FAIL " + e); process.exit(1); }
      console.log(okToken + (extra ? " " + extra : ""));
      process.exit(0);
    },
  };
}

// ------------------------------------------------------------------ the harness log
// Lines look like "[time] SKTR|H018|<kind>|k=v k=v" (the user log adds a time prefix; the Papyrus log adds the script
// name). Papyrus prints Bools as True/False and the harness's own words as yes/no: compare without case.
export const kv = (s) => Object.fromEntries([...s.matchAll(/(\w+)=(\S*)/g)].map((m) => [m[1], m[2]]));
export const yes = (v) => typeof v === "string" && /^(yes|true)$/i.test(v);
export const no = (v) => typeof v === "string" && /^(no|false)$/i.test(v);
export const num = (v) => (v === undefined || v === "" ? NaN : Number(v));

export function parseLog(text) {
  const ev = { start: false, ready: null, forms: null, done: null, bounty: {}, city: {}, guard: [], guards: {}, phase: {},
    linger: {}, scanactor: {}, scanned: {}, scananswer: {}, scandetail: null, scanstate: {} };
  for (const line of text.split(/\r?\n/)) {
    if (/SKTR\|H018\|START\b/.test(line)) ev.start = true;
    const d = /SKTR\|DONE\|H018\|(.*)$/.exec(line);
    if (d) { ev.done = kv(d[1]); continue; }
    const m = /SKTR\|H018\|(\w+)\|(.*)$/.exec(line);
    if (!m) continue;
    const f = kv(m[2]);
    switch (m[1]) {
      case "ready": ev.ready = f; break;
      case "forms": ev.forms = f; break;
      case "bounty": (ev.bounty[f.case] ||= {})[f.step] = f; break;
      case "city": ev.city[f.name] = f; break;
      case "guard": ev.guard.push(f); break;
      case "guards": ev.guards[f.city] = f; break;
      case "phase": (ev.phase[f.city] ||= {})[f.name] = f; break;
      case "linger": (ev.linger[f.city] ||= {})[f.after] = f; break;
      case "scanactor": ev.scanactor[f.label] = f; break;
      case "scanned": ev.scanned[f.label] = (ev.scanned[f.label] || 0) + 1; break;
      case "scananswer": ev.scananswer[f.label] = f; break;
      case "scandetail": ev.scandetail = f; break;
      case "scanstate": ev.scanstate[f.label] = f; break;
      default: break;
    }
  }
  return ev;
}

// ------------------------------------------------------------------ decisions (the gate rules, one place)
// Each decide*() returns {answer: Yes|Partial|No, findings: [why not Yes], incomplete: [what the evidence lacks]}.
// A complete log gives a well-evidenced answer (a No meets a gate-check gate, MASTER-PLAN 1.1); an incomplete one
// (lines missing, the test's own setup or control not as designed) decides nothing and the gate stays unmet.
export const BOUNTY_AMOUNTS = { alive: 1234, dead: 2345, control: 3456 };

/** G-25: the vanilla SFBGS003_SQ_Bounty_QuestScript on our contract quests. */
export function decideBounty(ev) {
  const f = [], inc = [], facts = {};
  const need = (cond, msg, list = f) => { if (!cond) list.push(msg); };
  if (!ev.done || ev.done.mode !== "sec") inc.push("no DONE line of the sec session");
  for (const c of ["alive", "dead", "control"]) {
    const b = ev.bounty[c] || {};
    const s = b.setup;
    need(s, `${c}: no setup line`, inc);
    if (!s) continue;
    need(yes(s.started), `${c}: the contract quest did not start (started=${s.started})`, inc);
    need(yes(s.filled), `${c}: BountyTarget alias not filled by ForceRefTo`, inc);
    need(Math.round(num(s.amount)) === BOUNTY_AMOUNTS[c], `${c}: amount AV ${s.amount}, expected ${BOUNTY_AMOUNTS[c]}`, inc);
    const wantAv = c === "dead" ? 2 : 3;
    need(Math.round(num(s.wantedav)) === wantAv, `${c}: SetBountyWantedAV gave wantedav=${s.wantedav}, expected ${wantAv}`);
    need(c === "dead" ? yes(s.kwdead) && no(s.kwalive) : yes(s.kwalive) && no(s.kwdead), `${c}: wanted keywords kwdead=${s.kwdead} kwalive=${s.kwalive}`);
    const r = b.reward;
    need(r, `${c}: no reward line`, inc);
    if (r) {
      const want = c === "control" ? 0 : BOUNTY_AMOUNTS[c];
      need(Math.round(num(r.delta)) === want, `${c}: reward delta ${r.delta}, expected ${want}`);
      need(Math.round(num(r.wantedav)) === 4, `${c}: wanted AV after the reward ${r.wantedav}, expected 4 (Bounty Completed)`);
    }
  }
  const sur = (ev.bounty.alive || {}).surrender;
  const cmb = (ev.bounty.alive || {}).combat;
  need(cmb && yes(cmb.incombat), "alive: the target was not in combat before the surrender (the test did not start a fight)", inc);
  need(sur, "alive: no surrender line", inc);
  if (sur) {
    need(no(sur.incombat), `alive: still in combat after NPCSurrendered (incombat=${sur.incombat})`);
    need(no(sur.enemyfac), "alive: still in PlayerEnemyFaction after NPCSurrendered");
    need(yes(sur.kwsurr), "alive: no Surrendered keyword after NPCSurrendered");
    need(yes(sur.furn) && yes(sur.furnbase), `alive: the captive furniture was not placed into the ArrestFurniture alias (furn=${sur.furn} furnbase=${sur.furnbase})`);
    need(yes(sur.stage600), "alive: stage 600 (Surrendered) not done");
    facts.kneels = yes(sur.using) ? "yes" : "no";
    facts.sitstate = sur.sitstate;
  }
  for (const c of ["dead", "control"]) {
    const k = (ev.bounty[c] || {}).kill;
    need(k, `${c}: no kill line`, inc);
    if (!k) continue;
    need(yes(k.dead), `${c}: the target is not dead after Kill(player)`, inc);
    if (c === "dead") need(yes(k.stage700) && no(k.stage950), `dead: OnDeath gave stage700=${k.stage700} stage950=${k.stage950}, expected 700 only`);
    else need(yes(k.stage950) && no(k.stage700), `control: OnDeath gave stage700=${k.stage700} stage950=${k.stage950}, expected 950 only`);
  }
  const surrenderOk = sur && !f.some((x) => x.startsWith("alive:"));
  const answer = f.length === 0 ? "Yes" : surrenderOk || f.length < 4 ? "Partial" : "No";
  return { answer, findings: f, incomplete: inc, facts };
}

const PHASES = ["baseline", "ally", "ally_restored", "enemy", "enemy_restored"];

/** G-07 for one city: Yes when guards join only under the alliance and stop after the restore, on both sides. */
export function decideCity(ev, city, faction) {
  const f = [], inc = [];
  const g = ev.guards[city];
  const ph = ev.phase[city] || {};
  if (!ev.city[city]) return { answer: "No", findings: [], incomplete: [`${city}: no city line (the session did not reach it)`], sides: {} };
  if (!yes(ev.city[city].moved)) inc.push(`${city}: the player was not moved to the landing marker`);
  if (!g || !(num(g.total) >= 1)) return { answer: "No", findings: [], incomplete: [...inc, `${city}: no ${faction} actor found or spawned (guards line ${g ? "total=" + g.total : "missing"})`], sides: {} };
  if (ev.guard.filter((x) => x.city === city && yes(x.fac)).length < 1) inc.push(`${city}: no guard is in ${faction}`);
  for (const p of PHASES) if (!ph[p]) inc.push(`${city}: phase ${p} missing`);
  const j = (p) => num((ph[p] || {}).joined);
  const base = ph.baseline || {};
  if (ph.baseline && j("baseline") !== 0) inc.push(`${city} baseline: ${j("baseline")} guards joined with no relation written, so the test cannot credit the alliance`);
  const allyF = [], enemyF = [];
  if (!(j("ally") >= 1)) allyF.push(`ally: no guard fought the quarry beside the hunter (joined=${(ph.ally || {}).joined})`);
  if (!(num((ph.ally || {}).react_gh) >= 2)) allyF.push(`ally: guard reaction to the hunter ${(ph.ally || {}).react_gh}, expected 2 (ally) or 3 (friend)`);
  if (!(j("ally_restored") === 0)) allyF.push(`ally_restored: ${(ph.ally_restored || {}).joined} guards still joined a new fight after the restore`);
  if ((ph.ally_restored || {}).react_gh !== base.react_gh) allyF.push(`ally_restored: reaction ${(ph.ally_restored || {}).react_gh} is not the baseline's ${base.react_gh}`);
  if (!(j("enemy") >= 1)) enemyF.push(`enemy: no guard attacked the hunter (joined=${(ph.enemy || {}).joined})`);
  if (!(num((ph.enemy || {}).react_gh) === 1)) enemyF.push(`enemy: guard reaction to the hunter ${(ph.enemy || {}).react_gh}, expected 1 (enemy)`);
  if (!(j("enemy_restored") === 0)) enemyF.push(`enemy_restored: ${(ph.enemy_restored || {}).joined} guards still attacked a new hunter after the restore`);
  if ((ph.enemy_restored || {}).react_gh !== base.react_gh) enemyF.push(`enemy_restored: reaction ${(ph.enemy_restored || {}).react_gh} is not the baseline's ${base.react_gh}`);
  f.push(...allyF.map((x) => `${city} ${x}`), ...enemyF.map((x) => `${city} ${x}`));
  const sides = { ally: allyF.length ? "no" : "yes", enemy: enemyF.length ? "no" : "yes" };
  const answer = sides.ally === "yes" && sides.enemy === "yes" ? "Yes" : sides.ally === "yes" || sides.enemy === "yes" ? "Partial" : "No";
  return { answer, findings: f, incomplete: inc, sides };
}

export function decideSecurity(ev) {
  const na = decideCity(ev, "na", "UCSecurityFaction");
  const akila = decideCity(ev, "akila", "FreestarSecurityFaction");
  const inc = [...na.incomplete, ...akila.incomplete];
  if (!ev.done || ev.done.mode !== "sec") inc.push("no DONE line of the sec session");
  const both = [na.answer, akila.answer];
  const answer = both.every((a) => a === "Yes") ? "Yes" : both.some((a) => a !== "No") ? "Partial" : "No";
  return { answer, na, akila, findings: [...na.findings, ...akila.findings], incomplete: inc };
}

export const SCAN_SETUPS = { A: "control", B: "crimes", C: "crimes_wanted", D: "wanted" };

/** G-24: which setups the hand scanner shows as a red silhouette (the in-game answers), and the scan events. */
export function decideScan(ev) {
  const f = [], inc = [];
  if (!ev.done || ev.done.mode !== "scan") inc.push("no DONE line of the scan session");
  for (const [l, s] of Object.entries(SCAN_SETUPS)) {
    const a = ev.scanactor[l];
    if (!a) { inc.push(`${l}: no scanactor line`); continue; }
    if (a.setup !== s) inc.push(`${l}: setup ${a.setup}, expected ${s}`);
    if (!ev.scananswer[l]) inc.push(`${l}: no answer`);
  }
  if (!ev.scandetail) inc.push("no scandetail answer");
  const ans = (l) => (ev.scananswer[l] || {}).answer;
  if (ans("A") === "red") inc.push("A (the control, nothing set) was answered red: the test cannot tell what makes the silhouette red");
  const red = ["B", "C", "D"].filter((l) => ans(l) === "red");
  const unsure = Object.keys(SCAN_SETUPS).filter((l) => ans(l) === "unsure");
  const scanned = Object.keys(SCAN_SETUPS).filter((l) => (ev.scanned[l] || 0) > 0);
  const facts = { red: red.map((l) => `${l}:${SCAN_SETUPS[l]}`), unsure, scanned, detail: (ev.scandetail || {}).answer || "none",
    sfta00done: (ev.scanactor.A || {}).sfta00done };
  if (!red.length) f.push("no test actor was answered red");
  if (unsure.length) f.push(`answered not sure: ${unsure.join(",")}`);
  if (scanned.length < 4) f.push(`OnScanned reached the harness for ${scanned.length} of 4 actors (${scanned.join(",") || "none"})`);
  const answer = red.length && !unsure.length && scanned.length === 4 ? "Yes" : red.length || scanned.length ? "Partial" : "No";
  return { answer, findings: f, incomplete: inc, facts };
}

// ------------------------------------------------------------------ the test plugin's plan
/** Plans tests/gates/WP-018/bor/proto with the frozen lock; returns {plan} or {error}. Python: SKTR_PYTHON, else the
 *  repo's .venv\Scripts\python.exe on Windows (bor: the only Python the run sheets use), else python3. */
export async function planProto() {
  const { spawnSync } = await import("node:child_process");
  const os = await import("node:os");
  const out = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "wp018-plan-")), "plan.json");
  const venv = path.join(REPO, ".venv", "Scripts", "python.exe");
  const py = process.env.SKTR_PYTHON || (process.platform === "win32" && fs.existsSync(venv) ? venv : "python3");
  const p = spawnSync(py, [path.join(REPO, "tools", "records", "sktr_records.py"), "--config", path.join(PROTO, "records.config.json"), "plan", "--frozen", "--out", out], { cwd: REPO, encoding: "utf8" });
  if (p.status !== 0) return { error: (p.stdout + p.stderr).trim() };
  return { plan: JSON.parse(fs.readFileSync(out, "utf8")) };
}
