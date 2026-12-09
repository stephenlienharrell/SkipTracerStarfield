// WP-002 clause: "Spriggit CLI prints its version".
// Evidence: spriggit-version.txt = the raw console output of the Spriggit CLI's version command, preceded by
// "# command: <the command line>"; the version it prints must be the one tool-versions.json records for Spriggit,
// and the command must run the CLI under Tools\Spriggit\.
//   node tools/gates/wp-002/check-spriggit.mjs [--evidence DIR] [--must-flag CODE]     prints SPRIGGIT PRINTS VERSION
import path from "node:path";
import { devRoot, run, toolByName, winInside } from "./lib.mjs";

run("SPRIGGIT PRINTS VERSION", ({ ev, flag }) => {
  const text = ev.text("spriggit-version.txt");
  const cmd = /^#\s*command:\s*(.+)$/m.exec(text)?.[1]?.trim();
  if (!cmd) return flag("E_FORMAT", 'spriggit-version.txt: first line "# command: ..." missing');
  const exe = /^"?([^"]+?\.exe)"?/i.exec(cmd)?.[1];
  if (!exe || !winInside(exe, path.win32.join(devRoot(), "Tools", "Spriggit"))) flag("E_PATH", `the command does not run a Spriggit exe under Tools\\Spriggit: ${cmd}`);
  const out = text.split("\n").filter((l) => !l.startsWith("#")).join("\n");
  const m = /\b(\d+\.\d+\.\d+(?:\.\d+)?(?:-[\w.]+)?)\b/.exec(out);
  if (!m) return flag("E_NO_VERSION", "spriggit-version.txt output holds no version number");
  const t = toolByName(ev, /spriggit/i);
  if (!t) flag("E_MISSING_TOOL", "tool-versions.json has no Spriggit entry");
  else if (t.version !== m[1]) flag("E_MISMATCH", `Spriggit printed ${m[1]} but tool-versions.json records ${t.version}`);
});
