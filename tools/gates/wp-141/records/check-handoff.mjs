#!/usr/bin/env node
// G13: the leaf-wp-141.5 handoff lists every live bor run with a command and a pass rule.
// usage: node check-handoff.mjs --doc docs/parts/WP-141/records-generator.md
import { args, readText, repoPath, reporter } from "./lib.mjs";

const { opt } = args();
const r = reporter("RECORDS HANDOFF LISTED");
const text = readText(repoPath(opt("--doc", "docs/parts/WP-141/records-generator.md")));
const sec = text.split(/^## /m).find((s) => s.startsWith("Handoff to leaf-wp-141.5"));
if (!sec) r.flag("E_NO_SECTION", 'no "## Handoff to leaf-wp-141.5" section');
else {
  const items = sec.split(/\r?\n/).filter((l) => /^- \*\*H\d+/.test(l));
  const need = [["dotnet", /run_dotnet_tests\.py/], ["build", /sktr_records\.py build/], ["SF1Edit", /SF1Edit/], ["Spriggit", /Spriggit/],
    ["harness", /harness/i], ["PapyrusCompiler", /PapyrusCompiler/], ["templated NPC", /templated NPC/i], ["voiced INFO", /voiced INFO/i]];
  for (const [name, re] of need) if (!items.some((l) => re.test(l))) r.flag("E_ITEM_MISSING", `no handoff item for ${name}`);
  for (const l of items) if (!/Command:/.test(l) || !/Pass:/.test(l)) r.flag("E_ITEM_INCOMPLETE", `item lacks Command: or Pass: ${l.slice(0, 60)}`);
  if (!r.errors.length) console.log(`items=${items.length}`);
}
r.finish();
