// leaf-prep-b1.1 G14: the WP-005 save-rules part states each rule §2.4 and §2.8 give WP-005 to write, with its audit id.
// Each requirement is a set of terms that must all appear in one bullet (a line starting "- "), so a rule cannot be met
// by words scattered over the file.
// Usage: node check-save-rules-part.mjs <docs/parts/WP-005/save-rules.md>
import path from "node:path";
import { positional, readText, finish, REPO_ROOT } from "./lib.mjs";

const file = path.resolve(REPO_ROOT, positional()[0] || "docs/parts/WP-005/save-rules.md");
const text = readText(file);
const bullets = text.split(/\r?\n(?=- )/).map((b) => b.replace(/\s+/g, " "));
const sections = text.split(/\r?\n(?=## )/);
const RULES = [
  ["one bootstrap", ["Only `SkTr_Core` acts at game start", "Init()", "Settings, Compat, Ledger, Memory, Roster, Sides, Director, Device, Alerts, Debug"], "P-12"],
  ["OnQuestInit not OnInit", ["OnQuestInit", "never in `OnInit`"], "P-12"],
  ["load event registered once by Core", ["OnPlayerLoadGame", "registered once, by Core"], "P-12"],
  ["DataVersion on SkTr_Memory", ["DataVersion", "SkTr_Memory"], "P-10"],
  ["stepwise migration", ["Migrate(v)", "SetDataVersion(v + 1)"], null],
  ["raise DataVersion on update", ["raises `DataVersion`", "properties, structs, aliases or quest start flags"], "P-13"],
  ["aliases filled in Migrate", ["filled by script in `Migrate()`"], "P-10"],
  ["version global", ["SkTr_G_PluginVersion", "SCRIPT_VERSION", "SkTr_MSG_VersionMismatch"], "RT-30"],
  ["guard rule a", ["**(a)**", "own variables", "no latent call"], null],
  ["guard rule b", ["**(b)**", "Ledger, Memory, Roster, Director"], null],
  ["guard rule c", ["**(c)**", "Copy out, unlock, then act"], null],
  ["guard rule d", ["**(d)**", "TryLockGuard"], null],
  ["due times", ["absolute due time", "only wake-ups"], "P-28"],
  ["never restart a running window", ["never restarts a running window"], "P-28"],
  ["array cap", ["100 entries", "128"], "E-07"],
  ["no stray refs", ["outside aliases", "encounter script"], "RT-34"],
  ["SetLinkedRef promote false", ["SetLinkedRef", "promote flag false"], "RT-34"],
  ["Unity carry-over", ["survive the Unity", "actor value or perk"], null],
  ["log level check", ["cached level", "If Log.<Level>On()"], "P-01"],
];
const problems = [];
for (const [name, terms, id] of RULES) {
  const b = bullets.find((x) => terms.every((t) => x.includes(t)));
  if (!b) { problems.push(`no bullet states "${name}" (${terms.join(" + ")})`); continue; }
  if (id) {
    const sec = sections.find((s) => s.replace(/\s+/g, " ").includes(b.slice(0, 60)));
    if (!(b.includes(id) || (sec && sec.split(/\r?\n/)[0].includes(id)))) problems.push(`"${name}" does not cite ${id} in its bullet or section heading`);
  }
}
console.log(`rules=${RULES.length} bullets=${bullets.length}`);
finish(problems, "SAVE RULES PART OK");
