// leaf-wp-002.1: builds the synthetic evidence fixtures in tests/gates/WP-002/fixtures/ (cloud only).
//   node tools/gates/wp-002/make-fixtures.mjs --write    (re)write every fixture
//   node tools/gates/wp-002/make-fixtures.mjs --check    every committed fixture byte-equals what this script builds,
//                                                       and no other file is there; prints FIXTURES IN SYNC
// good/ is one complete, consistent evidence set laid out as tests/gates/WP-002/EVIDENCE-SPEC.md says, written the way
// bor writes it: some files UTF-16LE with BOM and CRLF (PowerShell 5.1 `>`), some UTF-8 with BOM, some CRLF.
// Every bad-*/ folder is an overlay (_overlay.json, base ../good) that changes one thing; fixtures.json lists, per
// bad fixture, the script that must flag it and the problem code it must raise (the cloud ledger has one gate each).
// The facts in the fixtures (versions, sizes, paths) are made up to fit the plan's targets; none is a bor measurement.
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { FIXTURE_DIR, REPO_ROOT, firstHourExempt, parseTables, pinRows, readTextFile, sha256Text, snapshotText } from "./lib.mjs";

const sha = (s) => createHash("sha256").update(s).digest("hex");
const crlf = (s) => s.replace(/\r?\n/g, "\r\n");
const utf16 = (s) => Buffer.concat([Buffer.from([0xff, 0xfe]), Buffer.from(crlf(s), "utf16le")]);
const utf8bom = (s) => Buffer.concat([Buffer.from([0xef, 0xbb, 0xbf]), Buffer.from(s, "utf8")]);
const T = (hhmm, day = 10) => `2026-12-${String(day).padStart(2, "0")}T${hhmm}:00Z`;

// Owned Creations: file contents are fixed so the cloud self-test can rebuild the same files for --live.
export function ownedFiles() {
  const out = {};
  for (let i = 1; i <= 6; i++) {
    out[`sfta0${i}.esm`] = `fixture plugin sfta0${i}\n`;
    out[`sfta0${i} - Main.ba2`] = `fixture archive sfta0${i}\n`.repeat(3);
  }
  out["SFBGS050.esm"] = "fixture plugin SFBGS050\n";
  out["SFBGS050 - Main.ba2"] = "fixture archive SFBGS050\n".repeat(4);
  return out;
}
export const OWNED_MOD = "Owned-Creations-2026-12-10";
const DEV = "E:\\SkipTracerDev";
const SG = DEV + "\\Stock Game";

function listing(root, rows, recorded, extra = {}) {
  const head = ["# format: sktr-listing v1", `# root: ${root}`, `# recorded_utc: ${recorded}`, `# hashes: ${extra.hashes ?? "no"}`, `# max_depth: ${extra.maxDepth ?? "all"}`, `# full: ${extra.full ?? "-"}`, "# host: win32"];
  return head.join("\n") + "\n" + rows.map((r) => r.join("\t")).join("\n") + "\n";
}
const F = (p, size, mtime = T("02:00"), h = "-") => ["F", p, String(size), mtime, h];
const D = (p, mtime = T("02:00")) => ["D", p, "-", mtime, "-"];

const PROFILES = ["SkTr-dev", "SkTr-vanilla", "SkTr-fresh", "SkTr-ck", "SkTr-base"];
const VERSIONS = { game: "1.16.244.0", ck: "1.16.244.0", sf1edit: "4.1.5.0", spriggit: "0.41.2", mo2: "2.5.2", fix: "1.2.0", node: "v22.12.0" };

function devRows() {
  const rows = [];
  rows.push(D("backup"), F("CHANGELOG-bor.md", 4096), D("evidence"), D("evidence\\WP-002"));
  rows.push(D("MO2"), F("MO2\\ModOrganizer.exe", 8123456), F("MO2\\ModOrganizer.ini", 2048), F("MO2\\portable.txt", 0), D("MO2\\plugins"), F("MO2\\plugins\\game_starfield.dll", 512000), F("MO2\\usvfs_x64.dll", 900000));
  rows.push(D("MO2\\downloads"), F("MO2\\downloads\\Mod.Organizer-2.5.2.7z", 60000000), F("MO2\\downloads\\starfield-plugin-fix-1.2.0.zip", 120000));
  rows.push(D("MO2\\mods"), D(`MO2\\mods\\${OWNED_MOD}`));
  for (const [n, c] of Object.entries(ownedFiles())) rows.push(F(`MO2\\mods\\${OWNED_MOD}\\${n}`, Buffer.byteLength(c)));
  rows.push(D("MO2\\mods\\SkipTracer-work"), D("MO2\\mods\\SkipTracer-work\\Scripts"), D("MO2\\overwrite"));
  rows.push(D("MO2\\profiles"));
  for (const p of PROFILES) {
    rows.push(D(`MO2\\profiles\\${p}`));
    for (const f of ["plugins.txt", "loadorder.txt", "lockedorder.txt", "settings.ini", "modlist.txt"]) rows.push(F(`MO2\\profiles\\${p}\\${f}`, 300));
    if (p !== "SkTr-ck") rows.push(F(`MO2\\profiles\\${p}\\StarfieldCustom.ini`, 120), F(`MO2\\profiles\\${p}\\StarfieldPrefs.ini`, 9000));
    rows.push(D(`MO2\\profiles\\${p}\\saves`));
  }
  rows.push(D("repo"), D("repo\\.venv"), D("repo\\.venv\\Scripts"), F("repo\\.venv\\Scripts\\python.exe", 270000), F("repo\\.venv\\pyvenv.cfg", 300));
  rows.push(D("SaveLibrary"));
  rows.push(D("Stock Game"), F("Stock Game\\Starfield.exe", 98000000), F("Stock Game\\CreationKit.exe", 120000000), F("Stock Game\\Starfield.ccc", 140));
  rows.push(F("Stock Game\\steam_api64.dll", 300000), F("Stock Game\\sl.interposer.dll", 700000), F("Stock Game\\CreationKitCustom.ini", 400));
  rows.push(F("Stock Game\\winhttp.dll", 90000), F("Stock Game\\CreationKitPlatformExtended.dll", 2500000), F("Stock Game\\CreationKitPlatformExtended.toml", 9000));
  rows.push(D("Stock Game\\Data"), F("Stock Game\\Data\\Starfield.esm", 600000000), F("Stock Game\\Data\\SFBGS003.esm", 9000000), F("Stock Game\\Data\\ShatteredSpace.esm", 300000000));
  for (let i = 1; i <= 120; i++) rows.push(F(`Stock Game\\Data\\Starfield - Textures${String(i).padStart(2, "0")}.ba2`, 1150000000 + i));
  rows.push(D("Stock Game\\Tools"), D("Stock Game\\Tools\\Papyrus Compiler"), F("Stock Game\\Tools\\Papyrus Compiler\\PapyrusCompiler.exe", 120000));
  rows.push(D("Stock Game\\Tools\\Archive2"), F("Stock Game\\Tools\\Archive2\\Archive2.exe", 3400000));
  rows.push(D("Tools"), D("Tools\\SF1Edit"), F("Tools\\SF1Edit\\SF1Edit64.exe", 21000000), F("Tools\\SF1Edit\\SF1Edit_log.txt", 4000));
  rows.push(D("Tools\\Spriggit"), F("Tools\\Spriggit\\Spriggit.CLI.exe", 150000), F("Tools\\Spriggit\\Mutagen.Bethesda.Core.dll", 4000000));
  rows.push(D("Tools\\PortableGit"), F("Tools\\PortableGit\\cmd\\git.exe", 45000), D("repo\\tools"), D("repo\\tools\\unlazy"), F("repo\\tools\\unlazy\\UPSTREAM", 2000));
  rows.push(D("Tools\\OBS"), F("Tools\\OBS\\bin\\64bit\\obs64.exe", 4000000), D("Tools\\PresentMon"), F("Tools\\PresentMon\\PresentMon.exe", 1500000));
  return rows;
}

const SF1EDIT_SHA = sha("fixture SF1Edit64.exe 4.1.5.0");
const CK_SHA = sha("fixture CreationKit.exe 1.16.244.0");
const CK_INI = "[General]\nbAllowMultipleMasterLoads=1\nbAllowMultipleEditors=1\n\n[Papyrus]\nsScriptSourceFolder=.\\Data\\Scripts\\Source\nsScriptCompiledFolder=.\\Data\\Scripts\\\nsAdditionalImports=$(source)\n\n[CreationKit_FaceGen]\nbExportFaceGenOnSave=1\n";

function toolVersions() {
  const pv = (row, o) => ({ row, status: "installed", ...o });
  return {
    recorded_utc: T("04:30"),
    tools: [
      pv("Starfield (dev copy)", { name: "Starfield", path: `${SG}\\Starfield.exe`, version: VERSIONS.game }),
      pv("Creation Kit", { name: "Creation Kit", path: `${SG}\\CreationKit.exe`, version: VERSIONS.ck, steam_buildid: "21234567" }),
      pv("Papyrus compiler, Archive2", { name: "Papyrus compiler", path: `${SG}\\Tools\\Papyrus Compiler\\PapyrusCompiler.exe`, version: "1.16.244.0" }),
      pv("Papyrus compiler, Archive2", { name: "Archive2", path: `${SG}\\Tools\\Archive2\\Archive2.exe`, version: "1.1.0.4" }),
      pv("CKPE", { name: "CKPE", path: `${SG}\\CreationKitPlatformExtended.dll`, version: "0.6.214", for_ck: "1.16.244", release_url: "https://github.com/Perchik71/Creation-Kit-Platform-Extended/releases/tag/0.6.214" }),
      pv("SF1Edit", { name: "SF1Edit", path: `${DEV}\\Tools\\SF1Edit\\SF1Edit64.exe`, version: VERSIONS.sf1edit, sha256: SF1EDIT_SHA }),
      pv("Spriggit CLI", { name: "Spriggit CLI", path: `${DEV}\\Tools\\Spriggit\\Spriggit.CLI.exe`, version: VERSIONS.spriggit }),
      pv("MO2", { name: "MO2", path: `${DEV}\\MO2\\ModOrganizer.exe`, version: "2.5.2.0" }),
      { row: "MO2", name: "MO2 Starfield plugin fix (drvictorvs)", status: "skipped (option a)", note: "Stephen option a, 2026-12-09: plugins.txt restored from a template instead" },
      pv("Node.js", { name: "Node.js", path: "C:\\Users\\bor\\AppData\\Local\\Programs\\node\\node.exe", version: VERSIONS.node }),
      pv("Python", { name: "Python", path: "C:\\Users\\bor\\AppData\\Local\\Programs\\Python\\Python312\\python.exe", version: "3.12.8", launcher: "py -3", venv: `${DEV}\\repo\\.venv\\` }),
      pv("git (no git-lfs, §1.2 O3)", { name: "git", path: `${DEV}\\Tools\\PortableGit\\cmd\\git.exe`, version: "2.47.1.windows.1", lfs: "absent" }),
      pv("OBS portable", { name: "OBS portable", path: `${DEV}\\Tools\\OBS\\bin\\64bit\\obs64.exe`, version: "31.0.2" }),
      pv("PresentMon CLI", { name: "PresentMon CLI", path: `${DEV}\\Tools\\PresentMon\\PresentMon.exe`, version: "2.3.0" }),
      { row: "unlazy", name: "unlazy", status: "installed", commit: "16671491f6679ad9378f52604d3bc2415b4120c7", version: "16671491f6679ad9378f52604d3bc2415b4120c7", path: `${DEV}\\repo\\tools\\unlazy` },
      pv("Wwise (added by the final audit, P-47, VO-10)", { name: "Wwise", path: "C:\\Audiokinetic\\Wwise2021.1.14.8108\\Authoring\\x64\\Release\\bin\\Wwise.exe", version: "2021.1.14.8108" }),
      { row: "FaceFX compiler (P-47)", name: "FaceFX compiler", status: "with-ck", version: VERSIONS.ck, path: `${SG}\\CreationKit.exe` },
      pv("`.wem` decoder, Starfield Voice Tool (P-47, TP-10)", { name: "vgmstream", path: "E:\\SFVoiceWork\\tools\\vgmstream\\vgmstream-cli.exe", version: "r2168" }),
      pv("`.wem` decoder, Starfield Voice Tool (P-47, TP-10)", { name: "Starfield Voice Tool", path: "E:\\SFVoiceWork\\tools\\svt\\StarfieldVoiceTool.exe", version: "0.10.1" }),
      { row: "Audio packages for the splice builder (P-45)", name: "Audio packages", status: "deferred", owner: "WP-114", note: "tools/voice/requirements.txt does not exist yet" },
      { row: "Archive2 options (TP-10, P-09)", name: "Archive2 options", status: "deferred", owner: "WP-007", note: "set by WP-007" },
    ],
  };
}

function pipFreeze() {
  const req = readTextFile(path.join(REPO_ROOT, "tools", "pc", "requirements.txt"));
  const pins = req.split("\n").map((l) => l.replace(/#.*/, "").trim()).filter((l) => l.includes("=="));
  return ["pip==24.3.1", ...pins, "setuptools==75.6.0"].join("\n") + "\n";
}

function toolchainPart(tv) {
  const rows = pinRows().map((r) => {
    const ts = tv.tools.filter((t) => t.row === r.tool);
    const cell = ts.map((t) => (t.status === "deferred" ? `deferred to ${t.owner}` : t.version === undefined ? `${t.name} ${t.status}` : `${t.name} ${t.commit ?? t.version}${t.sha256 ? ` (SHA-256 ${t.sha256})` : ""}`)).join("; ");
    return `| ${r.tool.replace(/\|/g, "\\|")} | ${r.target.replace(/\|/g, "\\|")} | ${cell} | ${r.notes.replace(/\|/g, "\\|")} |`;
  });
  const skel = parseTables(readTextFile(path.join(REPO_ROOT, "docs", "toolchain.md"))).find((t) => /^item$/i.test(t.header[0]));
  const vals = {
    Shell: "cmd.exe (C:\\Windows\\System32\\cmd.exe); gate-check --shell default",
    "PATH digest": `${sha256Text("fixture PATH")} (SHA-256 of %PATH%, tools/gates/wp-002/print-path-digest.mjs)`,
    Node: `${VERSIONS.node} C:\\Users\\bor\\AppData\\Local\\Programs\\node\\node.exe`,
    "Python launcher": "py -3 (venv E:\\SkipTracerDev\\repo\\.venv\\Scripts\\python.exe for tools)",
    git: "git version 2.47.1.windows.1 E:\\SkipTracerDev\\Tools\\PortableGit\\cmd\\git.exe",
    "Steam install path": "D:\\SteamLibrary\\steamapps\\common\\Starfield",
    "Dev MO2 instance": "E:\\SkipTracerDev\\MO2 (portable, 2.5.2)",
    "Night-run settings": "set 2026-12-10, see evidence night-settings.md",
  };
  const rec = skel.rows.map((r) => `| ${r[0]} | ${Object.entries(vals).find(([k]) => r[0].startsWith(k))?.[1] ?? "?"} | WP-002 | 2026-12-10 |`);
  return [
    "# Toolchain part (WP-002 fixture)",
    "recorded_utc: " + T("12:30"),
    "",
    "| Tool | Target | Pinned | Source and notes |",
    "|---|---|---|---|",
    ...rows,
    "",
    "| Item | Value | Recorded by | Date |",
    "|---|---|---|---|",
    ...rec,
    "",
    "CreationKitCustom.ini, in `E:\\SkipTracerDev\\Stock Game\\CreationKitCustom.ini`:",
    "",
    "```ini",
    CK_INI.trimEnd(),
    "```",
    "",
  ].join("\n");
}

// The rows bor's table holds: every §3.7 row but the rev 5 exempt ones (FH-8b); FH-4 recorded as blocked, which
// rev 5 allows. drop: ids left out (the bad-first-hour-fh8-missing control).
function firstHour(swap = null, overrides = {}, drop = []) {
  const spec = parseTables(snapshotText("first-hour-3.7.md")).find((t) => t.header[0] === "#");
  const exempt = firstHourExempt();
  const rows = spec.rows.filter((r) => !exempt.includes(r[0])).map((r, i) => {
    const n = String(i + 1).padStart(2, "0");
    return { id: r[0], test: r[1], settles: r[2], result: `recorded (fixture result ${r[0]})`, evidence: `fh/FH-${n}.md`, contra: "no" };
  });
  if (swap) { const [a, b] = swap; const sa = rows[a].settles; rows[a].settles = rows[b].settles; rows[b].settles = sa; }
  Object.assign(rows.find((r) => r.id === "FH-4"), { result: "blocked: no .NET SDK (§1.2 N24), §2.2 default mode" });
  for (const [id, o] of Object.entries(overrides)) Object.assign(rows.find((r) => r.id === id), o);
  for (const id of drop) rows.splice(rows.findIndex((r) => r.id === id), 1);
  const esc = (s) => s.replace(/\|/g, "\\|");
  return ["# First hour on bor (fixture)", "recorded_utc: " + T("12:00"), "", "| FH | Test | Settles | Result | Evidence | Contradicts plan |", "|---|---|---|---|---|---|",
    ...rows.map((r) => `| ${r.id} | ${esc(r.test)} | ${esc(r.settles)} | ${r.result} | ${r.evidence} | ${r.contra} |`), ""].join("\n");
}

function mo2Ini(binaryGame = `${SG}\\Starfield.exe`) {
  const fwd = (p) => p.replace(/\\/g, "/");
  const xargs = `"-D:\\"${SG.replace(/\\/g, "\\\\")}\\\\Data\\\\\\" -P:\\"${DEV.replace(/\\/g, "\\\\")}\\\\MO2\\\\profiles\\\\SkTr-dev\\\\plugins.txt\\""`;
  return crlf([
    "[General]",
    "gameName=Starfield",
    `gamePath=@ByteArray(${SG.replace(/\\/g, "\\\\")})`,
    "selected_profile=@ByteArray(SkTr-dev)",
    "",
    "[customExecutables]",
    "size=3",
    "1\\title=Starfield (dev)",
    `1\\binary=${fwd(binaryGame)}`,
    "1\\arguments=",
    `1\\workingDirectory=${fwd(SG)}`,
    "1\\steamAppID=",
    "2\\title=SF1Edit (dev)",
    `2\\binary=${fwd(DEV)}/Tools/SF1Edit/SF1Edit64.exe`,
    `2\\arguments=${xargs}`,
    "2\\steamAppID=",
    "3\\title=Creation Kit (dev)",
    `3\\binary=${fwd(SG)}/CreationKit.exe`,
    "3\\arguments=",
    "3\\steamAppID=2722710",
    "",
  ].join("\n"));
}

function profileFiles(p) {
  const out = {};
  const plug = {
    "SkTr-dev": ["ShatteredSpace.esm", "sfta01.esm", "sfta02.esm", "sfta03.esm", "sfta04.esm", "sfta05.esm", "sfta06.esm", "SFBGS050.esm"],
    "SkTr-vanilla": ["ShatteredSpace.esm", "sfta01.esm", "sfta02.esm", "sfta03.esm", "sfta04.esm", "sfta05.esm", "sfta06.esm", "SFBGS050.esm"],
    "SkTr-fresh": ["ShatteredSpace.esm"],
    "SkTr-ck": ["SFBGS003.esm"],
    "SkTr-base": ["SFBGS003.esm"],
  }[p];
  out.plugins = Buffer.from(crlf("# This file was automatically generated by Mod Organizer.\n" + plug.map((x) => "*" + x).join("\n") + "\n"));
  out.lockedorder = Buffer.from(crlf(plug.map((x, i) => `${x}|${i + 1}`).join("\n") + "\n"));
  out.settings = Buffer.from(crlf("[General]\nLocalSaves=true\nLocalSettings=true\nAutomaticArchiveInvalidation=false\n"));
  const mods = [`+${OWNED_MOD}`, p === "SkTr-ck" ? "+SkipTracer-work" : "-SkipTracer-work"];
  out.modlist = Buffer.from(crlf("# This file was automatically generated by Mod Organizer.\n" + mods.join("\n") + "\n"));
  const full = "[Papyrus]\nbEnableLogging=1\nbEnableTrace=1\nbLoadDebugInformation=1\n[General]\nbAlwaysActive=1\nbPauseOnAltTab=0\nsStartingConsoleCommand=\n";
  const fresh = "[Papyrus]\nbEnableLogging=1\nbEnableTrace=1\nbLoadDebugInformation=1\n";
  if (p !== "SkTr-ck") out.custom = p === "SkTr-vanilla" ? utf16(full) : Buffer.from(crlf(p === "SkTr-fresh" ? fresh : full));
  return out;
}

function good() {
  const f = {};
  const put = (n, v) => { f[n] = Buffer.isBuffer(v) ? v : Buffer.from(v, "utf8"); };
  put("shell.txt", crlf(`recorded_utc: ${T("01:00")}\nshell: cmd.exe\nshell_path: C:\\Windows\\System32\\cmd.exe\npython_launcher: py -3\ngate_check_shell: default\nnote: Remote Control session shell, recorded before any install (fixture)\n`));
  put("node-version.txt", crlf(`recorded_utc: ${T("01:40")}\nshell: cmd.exe\nnode_path: C:\\Users\\bor\\AppData\\Local\\Programs\\node\\node.exe\nnode_version: ${VERSIONS.node}\nwhere_node: C:\\Users\\bor\\AppData\\Local\\Programs\\node\\node.exe\n`));
  const tv = toolVersions();
  put("tool-versions.json", utf8bom(JSON.stringify(tv, null, 2) + "\n"));
  put("pip-freeze.txt", utf16(pipFreeze()));
  put("freespace-before.txt", `recorded_utc: ${T("01:05")}\ndrive: E:\nfree_bytes: 268435456000\ntotal_bytes: 2000398934016\nmethod: node fs.statfsSync (tools/gates/wp-002/record-freespace.mjs)\n`);
  put("game-copy.txt", `recorded_utc: ${T("03:41")}\nsource: D:\\SteamLibrary\\steamapps\\common\\Starfield\ndest: ${SG}\nstarted_utc: ${T("01:25")}\nfinished_utc: ${T("03:40")}\nbytes_copied: 139000000000\nmethod: robocopy /E /COPY:DAT\n`);
  const dev = devRows();
  put("dev-listing.txt", listing(DEV, dev, T("06:30")));
  put("steam-root-listing.txt", listing("D:\\SteamLibrary\\steamapps\\common\\Starfield", [F("CreationKit.exe", 120000000), D("Data"), F("sl.interposer.dll", 700000), F("Starfield.ccc", 140), F("Starfield.exe", 98000000), F("steam_api64.dll", 300000), D("Tools")], T("01:20"), { maxDepth: 1 }));
  put("ck-launch.md", `# CK launch through MO2 (fixture)\nrecorded_utc: ${T("04:45")}\nlaunched_via: MO2\nmo2_executable: Creation Kit (dev)\nprofile: SkTr-ck\nresult: loaded\nmasters_loaded: Starfield.esm, SFBGS003.esm\nscreenshot: E:\\SkipTracerDev\\evidence\\WP-002\\ck-loaded.png\n`);
  put("ck-process.txt", utf16(`\nProcessId       : 4120\nParentProcessId : 3880\nName            : CreationKit.exe\nExecutablePath  : ${SG}\\CreationKit.exe\nCommandLine     : "${SG}\\CreationKit.exe"\n\nProcessId       : 3880\nParentProcessId : 2210\nName            : ModOrganizer.exe\nExecutablePath  : ${DEV}\\MO2\\ModOrganizer.exe\nCommandLine     : "${DEV}\\MO2\\ModOrganizer.exe"\n\n`));
  put("ck-load.log", "CKPE: log opened\nLoading file: Starfield.esm\nLoading file: SFBGS003.esm\nLoad complete in 212 s\n");
  put("sf1edit-run.md", `recorded_utc: ${T("04:00")}\ncommand_line: "${DEV}\\Tools\\SF1Edit\\SF1Edit64.exe" -D:"${SG}\\Data\\" -P:"${DEV}\\MO2\\profiles\\SkTr-dev\\plugins-short.txt" -autoload -nobuildrefs\nplugins_loaded: Starfield.esm, SFBGS003.esm\n`);
  put("sf1edit-session.log", "[00:00] Start: Loading plugins\n[00:01] Background Loader: Loading \"Starfield.esm\"\n[00:40] Background Loader: Loading \"SFBGS003.esm\"\n[05:52] Background Loader: finished\n");
  put("overwrite-after-sf1edit.txt", listing(`${DEV}\\MO2\\overwrite`, [], T("04:10")));
  put("spriggit-version.txt", utf16(`# command: "${DEV}\\Tools\\Spriggit\\Spriggit.CLI.exe" --version\nSpriggit.CLI ${VERSIONS.spriggit}+a1b2c3d\n`));
  put("owned-creations.md", `recorded_utc: ${T("04:10")}\nmod_folder: ${DEV}\\MO2\\mods\\${OWNED_MOD}\nsource_folder: C:\\Users\\bor\\Documents\\My Games\\Starfield\\Data\n`);
  const csv = Object.entries(ownedFiles()).map(([n, c]) => `${n},${Buffer.byteLength(c)},${sha(c)}`);
  put("owned-creations-hashes.csv", `# recorded_utc: ${T("04:12")}\n# root: ${DEV}\\MO2\\mods\\${OWNED_MOD}\npath,size,sha256\n${csv.join("\n")}\n`);
  put("rc-idle.md", `idle_start_utc: ${T("06:40")}\nidle_end_utc: ${T("08:45")}\nresult: survived\nhow_observed: the next command at 08:45 ran in the same Remote Control session (fixture)\n`);
  put("py-launcher.txt", utf16(" -V:3.12 *        C:\\Users\\bor\\AppData\\Local\\Programs\\Python\\Python312\\python.exe\n"));
  put("git-lfs.txt", "git: 'lfs' is not a git command. See 'git --help'.\n");
  put("appmanifest_2722710.acf", `"AppState"\n{\n\t"appid"\t\t"2722710"\n\t"name"\t\t"Starfield Creation Kit"\n\t"StateFlags"\t\t"4"\n\t"LastUpdated"\t\t"${Date.parse(T("01:20")) / 1000}"\n\t"buildid"\t\t"21234567"\n}\n`);
  put("ck-steam.md", `recorded_utc: ${T("01:22")}\nsteam_ck_path: D:\\SteamLibrary\\steamapps\\common\\Starfield\\CreationKit.exe\nsteam_ck_sha256: ${CK_SHA}\ndev_ck_sha256: ${CK_SHA}\n`);
  put("mo2-download.md", `recorded_utc: ${T("01:12")}\nmo2_url: https://github.com/ModOrganizer2/modorganizer/releases/tag/v2.5.2\nmo2_archive: ${DEV}\\MO2\\downloads\\Mod.Organizer-2.5.2.7z\nmo2_archive_sha256: ${sha("mo2 archive")}\nmo2_downloaded_utc: ${T("01:10")}\nplugin_fix: skipped (option a)\n`);
  put("steam-path.txt", `recorded_utc: ${T("01:15")}\nsteam_root: C:\\Program Files (x86)\\Steam\nstarfield_library: D:\\SteamLibrary\nstarfield_install: D:\\SteamLibrary\\steamapps\\common\\Starfield\n`);
  put("steam-libraryfolders.vdf", `"libraryfolders"\n{\n\t"0"\n\t{\n\t\t"path"\t\t"C:\\\\Program Files (x86)\\\\Steam"\n\t\t"apps"\n\t\t{\n\t\t\t"228980"\t\t"123"\n\t\t}\n\t}\n\t"1"\n\t{\n\t\t"path"\t\t"D:\\\\SteamLibrary"\n\t\t"apps"\n\t\t{\n\t\t\t"1716740"\t\t"139000000000"\n\t\t\t"2722710"\t\t"9000000000"\n\t\t}\n\t}\n}\n`);
  put("game-build.txt", `recorded_utc: ${T("04:31")}\nstarfield_exe: ${SG}\\Starfield.exe\nfile_version: ${VERSIONS.game}\nmilestone: M0\n`);
  put("dev-config/ModOrganizer.ini", mo2Ini());
  for (const p of PROFILES) {
    const pf = profileFiles(p);
    put(`dev-config/profiles/${p}/plugins.txt`, pf.plugins);
    put(`dev-config/profiles/${p}/lockedorder.txt`, pf.lockedorder);
    put(`dev-config/profiles/${p}/settings.ini`, pf.settings);
    put(`dev-config/profiles/${p}/modlist.txt`, pf.modlist);
    if (pf.custom) put(`dev-config/profiles/${p}/StarfieldCustom.ini`, pf.custom);
  }
  put("starfield-ccc.txt", crlf("Starfield.esm\nConstellation.esm\nOldMars.esm\nBlueprintShips-Starfield.esm\nSFBGS007.esm\nSFBGS008.esm\nSFBGS006.esm\nSFBGS003.esm\nSFBGS004.esm\n"));
  put("wabbajack-listing-before.txt", utf8bom(wabbajackOldListing(T("01:06"))));
  put("wabbajack-listing-after.txt", wabbajackListing(T("09:00")));
  put("ck-paths.md", `# Where the CK's output lands under MO2 (fixture)\nrecorded_utc: ${T("05:05")}\nplugin: ${DEV}\\MO2\\overwrite\\SkTr_Proto_WP002.esm\npex: ${DEV}\\MO2\\overwrite\\Scripts\\Fragments\\Quests\\QF_SkTr_Proto_Q_01000800.pex\nfragment_psc: ${DEV}\\MO2\\overwrite\\Scripts\\Source\\Fragments\\Quests\\QF_SkTr_Proto_Q_01000800.psc\nfacegen: ${DEV}\\MO2\\overwrite\\Meshes\\Actors\\Character\\FaceGenData\nfacegen_basis: configured\nvoice: ${DEV}\\MO2\\overwrite\\Sound\\Voice\nvoice_basis: configured\nck_start_via_mo2: yes\nck_start_basis: the CK started from "Creation Kit (dev)", loaded both masters and wrote into overwrite (fixture)\n`);
  put("overwrite-after-ck.txt", listing(`${DEV}\\MO2\\overwrite`, [F("SkTr_Proto_WP002.esm", 2400, T("04:58")), D("Scripts"), D("Scripts\\Fragments"), D("Scripts\\Fragments\\Quests"), F("Scripts\\Fragments\\Quests\\QF_SkTr_Proto_Q_01000800.pex", 900, T("04:59")), D("Scripts\\Source"), D("Scripts\\Source\\Fragments"), D("Scripts\\Source\\Fragments\\Quests"), F("Scripts\\Source\\Fragments\\Quests\\QF_SkTr_Proto_Q_01000800.psc", 600, T("04:59"))], T("05:00")));
  put("creationkitcustom-ini.txt", crlf(CK_INI));
  put("ckpe.md", `recorded_utc: ${T("04:40")}\nversion: 0.6.214\npath: ${SG}\\CreationKitPlatformExtended.dll\nfiles: winhttp.dll, CreationKitPlatformExtended.dll, CreationKitPlatformExtended.toml\npatches: AllowSaveESM, AllowMasterESP, Console, CrashDumps, FaceGen, VersionControlMergeWorkaround\nallowsaveesm: on\nini_location: ${SG}\\CreationKitCustom.ini\n`);
  const modules = [`${SG}\\Starfield.exe`, "C:\\Windows\\SYSTEM32\\ntdll.dll", "C:\\Windows\\System32\\KERNEL32.DLL", "C:\\Windows\\System32\\winhttp.dll", `${SG}\\steam_api64.dll`, `${SG}\\sl.interposer.dll`];
  for (let i = 0; i < 40; i++) modules.push(`C:\\Windows\\System32\\fixture${i}.dll`);
  put("starfield-modules.txt", utf16(modules.join("\n") + "\n"));
  put("real-saves-ini-hashes-before.txt", realSaves(T("05:15")));
  put("real-saves-ini-hashes-after.txt", realSaves(T("06:05")));
  put("dev-session.md", `recorded_utc: ${T("06:01")}\nprofile: SkTr-dev\nstarted_utc: ${T("05:20")}\nfinished_utc: ${T("06:00")}\nwhat: new game from the main menu, one manual save, quit (fixture)\n`);
  put("profile-saves-after.txt", listing(`${DEV}\\MO2\\profiles\\SkTr-dev\\saves`, [F("Save1_0A1B2C3D_0_4E6577.sfs", 9000000, T("05:40")), F("Save1_0A1B2C3D_0_4E6577.sfs.bak", 9000000, T("05:40"))], T("06:02")));
  put("sf1edit-source.md", `recorded_utc: ${T("03:51")}\nsource_path: E:\\Wabbajack\\My Starfield List\\tools\\xEdit\\SF1Edit64.exe\ndest_path: ${DEV}\\Tools\\SF1Edit\\SF1Edit64.exe\nsource_sha256: ${SF1EDIT_SHA}\ndest_sha256: ${SF1EDIT_SHA}\nfile_version: ${VERSIONS.sf1edit}\ncopied_utc: ${T("03:50")}\n`);
  put("night-settings.md", `recorded_utc: ${T("04:20")}\nscreen_lock: off\nscreen_lock_basis: powercfg VIDEOIDLE 0 and no sign-in on resume (fixture)\naudio_output: Speakers (Realtek(R) Audio)\naudio_basis: default playback device, power saving off (fixture)\n`);
  put("powercfg-sleep.txt", utf16("Power Scheme GUID: 381b4222-f694-41f0-9685-ff5bb260df2e  (Balanced)\n  Subgroup GUID: 238c9fa8-0aad-41ed-83f4-97be242c8f20  (Sleep)\n    Power Setting GUID: 29f6c1db-86da-48c5-9fdb-f2b67b1f44da  (Sleep after)\n      Minimum Possible Setting: 0x00000000\n      Maximum Possible Setting: 0xffffffff\n      Possible Settings increment: 0x00000001\n      Possible Settings units: Seconds\n    Current AC Power Setting Index: 0x00000000\n    Current DC Power Setting Index: 0x00000000\n"));
  put("localdumps-reg.txt", utf16(localDumps(["Starfield.exe", "CreationKit.exe"])));
  put("wu-pause.txt", utf16("\nHKEY_LOCAL_MACHINE\\SOFTWARE\\Microsoft\\WindowsUpdate\\UX\\Settings\n    PauseUpdatesExpiryTime    REG_SZ    2027-01-07T04:20:00Z\n\n"));
  put("admin-installs.md", `# Installs that need admin (fixture)\nrecorded_utc: ${T("01:02")}\nadmin_needed: listed\n\n| Item | Needs admin because | Done by | Done (UTC) |\n|---|---|---|---|\n| LocalDumps registry keys | HKLM write | Stephen | ${T("01:30")} |\n`);
  put("approval-tests.md", `# Computer-use approval tests (fixture)\nrecorded_utc: ${T("10:00")}\n\n## T1 relaunch\nresult: approvals survived the Starfield and MO2 relaunch\n`);
  put("first-hour.md", firstHour());
  for (const [n, v] of Object.entries(localAppData())) put(n, v);
  for (let i = 1; i <= 12; i++) put(`fh/FH-${String(i).padStart(2, "0")}.md`, `fixture evidence for FH-${i}\n`);
  put("toolchain.md", toolchainPart(tv));
  return f;
}

// The Wabbajack instance keeps its profiles under MO2\profiles\ (as on bor). "after" is list-tree.mjs output
// (--max-depth 2 --full MO2\profiles); "before" is in the older PowerShell format bor recorded on 2026-12-09.
const WJ = "E:\\Wabbajack\\My Starfield List";
function wabbajackRows() {
  return [D("downloads", T("01:00", 1)), D("MO2", T("01:00", 1)), F("MO2\\ModOrganizer.exe", 8000000, T("01:00", 1)), F("MO2\\ModOrganizer.ini", 5000, T("22:00", 8)), D("MO2\\mods", T("01:00", 1)), D("MO2\\profiles", T("01:00", 1)),
    D("MO2\\profiles\\Odyssey", T("01:00", 1)), F("MO2\\profiles\\Odyssey\\modlist.txt", 90000, T("22:00", 8)), F("MO2\\profiles\\Odyssey\\plugins.txt", 9000, T("22:00", 8)), D("Stock Game", T("01:00", 1)), D("tools", T("01:00", 1))];
}
function wabbajackListing(at) {
  return listing(WJ, wabbajackRows(), at, { hashes: "no", maxDepth: 2, full: "MO2\\profiles" });
}
function wabbajackOldListing(at) {
  const ticks = (t) => t.replace(/:00Z$/, ":00.0000000Z");
  const row = (r) => `\\${r[1]}\t${r[0] === "D" ? "<DIR>" : r[2]}\t${ticks(r[3])}`;
  const rows = wabbajackRows();
  const depth = (r) => r[1].split("\\").length;
  return [`# Read-only listing of '${WJ}': top level, MO2\\ top level, MO2\\profiles\\ (recursive). Taken ${at}. Note: the instance keeps profiles under MO2\\profiles\\ (no profiles\\ at its top level).`,
    "## top level", ...rows.filter((r) => depth(r) === 1).map(row),
    "## MO2 top level", ...rows.filter((r) => depth(r) === 2 && r[1].startsWith("MO2\\")).map(row),
    "## MO2\\profiles (recursive)", ...rows.filter((r) => r[1].startsWith("MO2\\profiles\\")).map(row)].join("\r\n") + "\r\n";
}

function realSaves(at) {
  const R = "C:\\Users\\bor\\Documents\\My Games\\Starfield";
  return listing(R, [D("Data", T("20:00", 8)), D("Saves", T("21:00", 8)), F("Saves\\Save12_ABCDEF01_0_4E6577.sfs", 41000000, T("21:00", 8), sha("save12")), F("Saves\\Save13_ABCDEF01_0_4E6577.sfs", 41500000, T("21:05", 8), sha("save13")),
    F("StarfieldCustom.ini", 200, T("20:00", 1), sha("custom ini")), F("StarfieldPrefs.ini", 9000, T("21:05", 8), sha("prefs ini"))], at, { hashes: "yes", maxDepth: 1, full: "Saves" });
}

// One dev session with the rev 5 ContentCatalog.txt backup and restore (plan/03 §6.1 step 11, §6.4 step 8). The
// session rewrites the catalog's Timestamp line (as a save load does) and the restore puts the before copy back.
const LAD = "C:\\Users\\bor\\AppData\\Local\\Starfield";
const CC_BACKUP = "E:\\SkipTracerBackup\\localappdata-2026-12-10-0510Z";
function ladListing(root, at, cc, pc = sha("pipeline cache v1")) {
  const rows = [F("ContentCatalog.txt", 5200, T("05:00"), cc)];
  if (pc) rows.push(F("Pipeline.cache", 94523928, T("04:24"), pc));
  return listing(root, rows, at, { hashes: "yes", maxDepth: 1 });
}
function localAppData(o = {}) {
  const cc0 = sha("content catalog"), cc1 = sha("content catalog, timestamp rewritten");
  return {
    "localappdata-before.txt": ladListing(LAD, T("05:10"), cc0),
    "localappdata-backup.txt": o.backup ?? ladListing(CC_BACKUP, o.backupAt ?? T("05:11"), cc0),
    "localappdata-session.md": `recorded_utc: ${T("06:12")}\nprofile: SkTr-dev\nbackup_dir: ${CC_BACKUP}\nstarted_utc: ${T("05:20")}\nfinished_utc: ${T("06:00")}\nrestored_utc: ${T("06:10")}\npipeline_cache: backed up, not restored, not compared (both installs rebuild it)\nwhat: one dev session from the startup bat, one save load, harness quit (fixture)\n`,
    "localappdata-after.txt": ladListing(LAD, T("06:05"), cc1, sha("pipeline cache v2")),
    "localappdata-restored.txt": ladListing(LAD, T("06:11"), o.restored ?? cc0, sha("pipeline cache v2")),
  };
}

function localDumps(exes) {
  const base = "HKEY_LOCAL_MACHINE\\SOFTWARE\\Microsoft\\Windows\\Windows Error Reporting\\LocalDumps";
  return "\n" + base + "\n\n" + exes.map((e) => `${base}\\${e}\n    DumpFolder    REG_EXPAND_SZ    E:\\SkipTracerDev\\crashdumps\n    DumpCount    REG_DWORD    0xa\n    DumpType    REG_DWORD    0x2\n`).join("\n") + "\n";
}

// ---------- bad fixtures: name -> { script, code, files: {name: content|null(delete)} } ----------
function bad(g) {
  const txt = (n) => g[n].toString("utf8");
  const u16 = (n) => g[n].subarray(2).toString("utf16le");
  const tv = () => JSON.parse(g["tool-versions.json"].subarray(3).toString("utf8"));
  const tvWith = (fn) => { const j = tv(); fn(j); return utf8bom(JSON.stringify(j, null, 2) + "\n"); };
  const kvSet = (n, k, v) => txt(n).replace(new RegExp(`^${k}: .*$`, "m"), `${k}: ${v}`);
  const devAdd = (...rows) => txt("dev-listing.txt") + rows.map((r) => r.join("\t")).join("\n") + "\n";
  return {
    "bad-shell-late": { script: "check-shell", code: "E_ORDER", files: { "shell.txt": crlf(kvSet("shell.txt", "recorded_utc", T("05:00")).replace(/\r\n/g, "\n")) } },
    "bad-shell-python3": { script: "check-shell", code: "E_PYTHON", files: { "shell.txt": txt("shell.txt").replace("python_launcher: py -3", "python_launcher: python3") } },
    "bad-node-old": { script: "check-node", code: "E_VERSION", files: { "node-version.txt": txt("node-version.txt").replace(VERSIONS.node, "v14.21.3") } },
    "bad-tool-below-target": { script: "check-tool-versions", code: "E_TARGET", files: { "tool-versions.json": tvWith((j) => { j.tools[0].version = "1.15.222.0"; j.tools[1].version = "1.15.222.0"; j.tools[16].version = "1.15.222.0"; j.tools[4].for_ck = "1.15.222"; }) } },
    "bad-tool-mo2-fix-missing": { script: "check-tool-versions", code: "E_MISSING_TOOL", files: { "tool-versions.json": tvWith((j) => { j.tools = j.tools.filter((t) => !/plugin fix/i.test(t.name)); }) } },
    "bad-tool-mo2-fix-status": { script: "check-tool-versions", code: "E_STATUS", files: { "tool-versions.json": tvWith((j) => { j.tools.find((t) => /plugin fix/i.test(t.name)).status = "skipped"; }) } },
    "bad-tool-missing": { script: "check-tool-versions", code: "E_MISSING_TOOL", files: { "tool-versions.json": tvWith((j) => { j.tools = j.tools.filter((t) => t.name !== "PresentMon CLI"); }) } },
    "bad-tool-pip-missing": { script: "check-tool-versions", code: "E_TARGET", files: { "pip-freeze.txt": utf16(u16("pip-freeze.txt").replace(/\r\n/g, "\n").replace(/^numpy==.*\n/m, "")) } },
    "bad-freespace-after-copy": { script: "check-freespace", code: "E_ORDER", files: { "freespace-before.txt": kvSet("freespace-before.txt", "recorded_utc", T("01:30")) } },
    "bad-freespace-not-enough": { script: "check-freespace", code: "E_NOT_ENOUGH", files: { "freespace-before.txt": kvSet("freespace-before.txt", "free_bytes", "100000000000") } },
    "bad-n10-low": { script: "check-freespace-n10", code: "E_N10", files: { "freespace-before.txt": kvSet("freespace-before.txt", "free_bytes", "200000000000") } },
    "bad-ck-not-mo2": { script: "check-ck-launch", code: "E_NOT_MO2", files: { "ck-process.txt": utf16(u16("ck-process.txt").replace(/\r\n/g, "\n").replace("Name            : ModOrganizer.exe", "Name            : explorer.exe")) } },
    "bad-ck-no-sfbgs003": { script: "check-ck-launch", code: "E_MASTERS", files: { "ck-load.log": "CKPE: log opened\nLoading file: Starfield.esm\nLoad complete\n" } },
    "bad-sf1edit-overwrite": { script: "check-sf1edit-readonly", code: "E_OVERWRITE", files: { "overwrite-after-sf1edit.txt": listing(`${DEV}\\MO2\\overwrite`, [F("SF1Edit\\SF1Edit_Starfield.ini", 300, T("04:05"))], T("04:10")) } },
    "bad-sf1edit-saved": { script: "check-sf1edit-readonly", code: "E_SAVED", files: { "sf1edit-session.log": txt("sf1edit-session.log") + "[06:10] Saving: SFBGS003.esm\n" } },
    "bad-spriggit-mismatch": { script: "check-spriggit", code: "E_MISMATCH", files: { "spriggit-version.txt": utf16(`# command: "${DEV}\\Tools\\Spriggit\\Spriggit.CLI.exe" --version\nSpriggit.CLI 0.40.0\n`) } },
    "bad-owned-missing-sfta": { script: "check-owned-snapshot", code: "E_REQUIRED", files: { "owned-creations-hashes.csv": txt("owned-creations-hashes.csv").replace(/^sfta03\.esm,.*\n/m, "") } },
    "bad-owned-unlisted-file": { script: "check-owned-snapshot", code: "E_HASH_LIST", files: { "dev-listing.txt": devAdd(F(`MO2\\mods\\${OWNED_MOD}\\sfta07.esm`, 99)) } },
    "bad-rc-idle-short": { script: "check-rc-idle", code: "E_TOO_SHORT", files: { "rc-idle.md": kvSet("rc-idle.md", "idle_end_utc", T("08:10")) } },
    "bad-ack-present": { script: "check-no-ack", code: "E_ACK_PRESENT", files: { "dev-listing.txt": devAdd(D("Tools\\AgentCreationKit"), F("Tools\\AgentCreationKit\\ack-server.exe", 5000000)) } },
    "bad-install-store-python": { script: "check-install-paths", code: "E_PYTHON", files: {
      "py-launcher.txt": utf16(" -V:3.12 *        C:\\Users\\bor\\AppData\\Local\\Microsoft\\WindowsApps\\python3.12.exe\n"),
      "tool-versions.json": tvWith((j) => { j.tools.find((t) => t.name === "Python").path = "C:\\Users\\bor\\AppData\\Local\\Microsoft\\WindowsApps\\python3.12.exe"; }) } },
    "bad-install-lfs-present": { script: "check-install-paths", code: "E_GIT_LFS", files: { "git-lfs.txt": "git-lfs/3.6.0 (GitHub; windows amd64; go 1.23.1)\n" } },
    "bad-ck-updated-after-copy": { script: "check-ck-before-copy", code: "E_ORDER", files: { "appmanifest_2722710.acf": txt("appmanifest_2722710.acf").replace(/"LastUpdated"\t\t"\d+"/, `"LastUpdated"\t\t"${Date.parse(T("02:00")) / 1000}"`) } },
    "bad-mo2-not-fresh": { script: "check-mo2-fresh", code: "E_NOT_FRESH", files: { "mo2-download.md": kvSet("mo2-download.md", "mo2_downloaded_utc", T("12:00", 2)) } },
    "bad-mo2-fix-unrecorded": { script: "check-mo2-fresh", code: "E_FIX", files: { "mo2-download.md": txt("mo2-download.md").replace(/^plugin_fix: .*\n/m, "") } },
    "bad-mo2-fix-not-fresh": { script: "check-mo2-fresh", code: "E_NOT_FRESH", files: { "mo2-download.md": txt("mo2-download.md").replace(/^plugin_fix: .*\n/m, `fix_url: https://github.com/drvictorvs/modorganizer-game_starfield/releases/tag/v1.2.0\nfix_archive: ${DEV}\\MO2\\downloads\\starfield-plugin-fix-1.2.0.zip\nfix_archive_sha256: ${sha("fix archive")}\nfix_downloaded_utc: ${T("12:00", 2)}\n`) } },
    "bad-mo2-wrong-source": { script: "check-mo2-fresh", code: "E_URL", files: { "mo2-download.md": kvSet("mo2-download.md", "mo2_url", "https://www.nexusmods.com/site/mods/874?tab=files") } },
    "bad-steam-wrong-library": { script: "check-steam-path", code: "E_LIBRARY", files: { "steam-path.txt": txt("steam-path.txt").replace("starfield_library: D:\\SteamLibrary", "starfield_library: C:\\Program Files (x86)\\Steam") } },
    "bad-game-build-mismatch": { script: "check-game-build", code: "E_MISMATCH", files: { "game-build.txt": kvSet("game-build.txt", "file_version", "1.16.250.0") } },
    "bad-dev-no-lockedorder": { script: "check-dev-setup", code: "E_PROFILE", files: { "dev-config/profiles/SkTr-dev/lockedorder.txt": null } },
    "bad-dev-local-saves-off": { script: "check-dev-setup", code: "E_LOCAL", files: { "dev-config/profiles/SkTr-vanilla/settings.ini": crlf("[General]\nLocalSaves=false\nLocalSettings=true\n") } },
    "bad-dev-exe-sfse": { script: "check-dev-setup", code: "E_EXE", files: { "dev-config/ModOrganizer.ini": mo2Ini(`${SG}\\sfse_loader.exe`) } },
    "bad-dev-fresh-extra-ini": { script: "check-dev-setup", code: "E_INI", files: { "dev-config/profiles/SkTr-fresh/StarfieldCustom.ini": crlf("[Papyrus]\nbEnableLogging=1\nbEnableTrace=1\nbLoadDebugInformation=1\n[Archive]\nbInvalidateOlderFiles=1\n") } },
    "bad-sfse-loader": { script: "check-no-sfse", code: "E_SFSE_LOADER", files: { "dev-listing.txt": devAdd(F("Stock Game\\sfse_loader.exe", 200000)) } },
    "bad-sfse-dll-in-mod": { script: "check-no-sfse", code: "E_DLL_PLUGIN", files: { "dev-listing.txt": devAdd(D("MO2\\mods\\Some Mod"), D("MO2\\mods\\Some Mod\\SFSE"), D("MO2\\mods\\Some Mod\\SFSE\\Plugins"), F("MO2\\mods\\Some Mod\\SFSE\\Plugins\\plugin.dll", 90000)) } },
    "bad-wabbajack-changed": { script: "check-wabbajack-unchanged", code: "E_CHANGED", files: { "wabbajack-listing-after.txt": wabbajackListing(T("09:00")).replace(`MO2\\profiles\\Odyssey\\plugins.txt\t9000\t${T("22:00", 8)}`, `MO2\\profiles\\Odyssey\\plugins.txt\t9040\t${T("02:10")}`) } },
    "bad-wabbajack-no-profiles": { script: "check-wabbajack-unchanged", code: "E_FORMAT", files: { "wabbajack-listing-after.txt": listing(WJ, wabbajackRows().filter((r) => !r[1].includes("\\")), T("09:00"), { hashes: "no", maxDepth: 1, full: "profiles" }) } },
    "bad-ck-paths-not-landed": { script: "check-ck-paths", code: "E_NOT_LANDED", files: { "overwrite-after-ck.txt": listing(`${DEV}\\MO2\\overwrite`, [D("Scripts")], T("05:00")) } },
    "bad-ck-profile-extra-plugin": { script: "check-ck-paths", code: "E_CK_PLUGINS", files: { "dev-config/profiles/SkTr-ck/plugins.txt": crlf("*SFBGS003.esm\n*ShatteredSpace.esm\n") } },
    "bad-ck-ini-no-multimaster": { script: "check-ck-ini-ckpe", code: "E_INI", files: { "creationkitcustom-ini.txt": crlf(CK_INI.replace("bAllowMultipleMasterLoads=1\n", "")) } },
    "bad-ck-ini-no-facegen": { script: "check-ck-ini-ckpe", code: "E_INI", files: { "creationkitcustom-ini.txt": crlf(CK_INI.replace("\n[CreationKit_FaceGen]\nbExportFaceGenOnSave=1\n", "")) } },
    "bad-ck-ini-not-in-toolchain": { script: "check-ck-ini-ckpe", code: "E_TOOLCHAIN", files: { "toolchain.md": txt("toolchain.md").replace(/```ini[\s\S]*?```/, "(ini text not copied)") } },
    "bad-ckpe-in-game": { script: "check-ckpe-not-in-game", code: "E_CKPE_LOADED", files: { "starfield-modules.txt": utf16(u16("starfield-modules.txt").replace(/\r\n/g, "\n") + `${SG}\\winhttp.dll\n`) } },
    "bad-real-ini-changed": { script: "check-real-saves", code: "E_CHANGED", files: { "real-saves-ini-hashes-after.txt": realSaves(T("06:05")).replace(sha("prefs ini"), sha("prefs ini written by the dev game")) } },
    "bad-real-saves-not-local": { script: "check-real-saves", code: "E_LOCAL", files: { "profile-saves-after.txt": listing(`${DEV}\\MO2\\profiles\\SkTr-dev\\saves`, [], T("06:02")) } },
    "bad-sf1edit-other-source": { script: "check-sf1edit-source", code: "E_SOURCE", files: { "sf1edit-source.md": txt("sf1edit-source.md").replace("E:\\Wabbajack\\My Starfield List\\tools\\xEdit\\SF1Edit64.exe", "C:\\Users\\bor\\Downloads\\SF1Edit64.exe") } },
    "bad-sf1edit-extra-dll": { script: "check-sf1edit-source", code: "E_EXTRA", files: { "dev-listing.txt": devAdd(F("Tools\\SF1Edit\\lz4.dll", 400000)) } },
    "bad-ta-missing": { script: "check-terran-armada", code: "E_NOT_IN_SNAPSHOT", files: { "owned-creations-hashes.csv": txt("owned-creations-hashes.csv").replace(/^SFBGS050\.esm,.*\n/m, "") } },
    "bad-night-sleep-on": { script: "check-night-settings", code: "E_SLEEP", files: { "powercfg-sleep.txt": utf16(u16("powercfg-sleep.txt").replace(/\r\n/g, "\n").replace("Current AC Power Setting Index: 0x00000000", "Current AC Power Setting Index: 0x00000708")) } },
    "bad-night-no-ck-dumps": { script: "check-night-settings", code: "E_DUMPS", files: { "localdumps-reg.txt": utf16(localDumps(["Starfield.exe"])) } },
    "bad-admin-not-done": { script: "check-admin-installs", code: "E_NOT_DONE", files: { "admin-installs.md": txt("admin-installs.md").replace(`| Stephen | ${T("01:30")} |`, "| - | - |") } },
    "bad-first-hour-no-evidence": { script: "check-first-hour", code: "E_EVIDENCE_MISSING", files: { "fh/FH-05.md": null } },
    "bad-first-hour-plan03-order": { script: "check-first-hour", code: "E_WRONG_TEST", files: { "first-hour.md": firstHour([9, 11]) } },
    "bad-first-hour-pending": { script: "check-first-hour", code: "E_NO_RESULT", files: { "first-hour.md": firstHour(null, { "FH-8": { result: "pending" } }) } },
    "bad-first-hour-fh8-missing": { script: "check-first-hour", code: "E_ROW", files: { "first-hour.md": firstHour(null, {}, ["FH-8"]) } },
    "bad-cc-restore-differs": { script: "check-contentcatalog", code: "E_CHANGED", files: { "localappdata-restored.txt": localAppData({ restored: sha("content catalog, timestamp rewritten") })["localappdata-restored.txt"] } },
    "bad-cc-backup-late": { script: "check-contentcatalog", code: "E_ORDER", files: { "localappdata-backup.txt": localAppData({ backupAt: T("05:30") })["localappdata-backup.txt"] } },
    "bad-cc-backup-no-pipeline": { script: "check-contentcatalog", code: "E_BACKUP", files: { "localappdata-backup.txt": ladListing(CC_BACKUP, T("05:11"), sha("content catalog"), null) } },
    "bad-toolchain-empty-pin": { script: "check-toolchain-part", code: "E_EMPTY", files: { "toolchain.md": txt("toolchain.md").replace(/^(\| OBS portable \| [^|]+\| )[^|]+(\|)/m, "$1 $2") } },
  };
}

// ---------- build, write, check ----------
export function build() {
  const out = new Map();
  const g = good();
  for (const [n, v] of Object.entries(g)) out.set(`good/${n}`, v);
  const index = {};
  for (const [name, spec] of Object.entries(bad(g))) {
    const del = Object.entries(spec.files).filter(([, v]) => v === null).map(([k]) => k);
    out.set(`${name}/_overlay.json`, Buffer.from(JSON.stringify({ base: "../good", delete: del }, null, 2) + "\n"));
    for (const [n, v] of Object.entries(spec.files)) if (v !== null) out.set(`${name}/${n}`, Buffer.isBuffer(v) ? v : Buffer.from(v, "utf8"));
    index[name] = { script: `tools/gates/wp-002/${spec.script}.mjs`, code: spec.code, changes: Object.keys(spec.files) };
  }
  // Positive control for check-portable.mjs: a gate script that shells out to findstr.
  out.set("portable-bad/check-bad.mjs", Buffer.from('import { spawnSync } from "node:child_process";\nimport { run } from "./lib.mjs";\nrun("BAD OK", () => spawn' + 'Sync("find' + 'str", ["x", "y.txt"]));\n'));
  out.set("portable-bad/lib.mjs", Buffer.from("// stub: path.win32 utf16le 0xef && buf[1] === 0xbb\nexport const run = () => {};\n"));
  // Positive control for check-spec.mjs: the spec without its pip-freeze.txt row.
  const spec = readFileSync(path.join(REPO_ROOT, "tests", "gates", "WP-002", "EVIDENCE-SPEC.md"), "utf8");
  out.set("spec-bad/EVIDENCE-SPEC.md", Buffer.from(spec.split("\n").filter((l) => !l.startsWith("| `pip-freeze.txt`")).join("\n")));
  out.set("fixtures.json", Buffer.from(JSON.stringify(index, null, 2) + "\n"));
  return out;
}

function onDisk(dir, rel = "", acc = new Map()) {
  if (!existsSync(dir)) return acc;
  for (const d of readdirSync(path.join(dir, rel), { withFileTypes: true })) {
    const r = rel ? `${rel}/${d.name}` : d.name;
    if (d.isDirectory()) onDisk(dir, r, acc);
    else acc.set(r, readFileSync(path.join(dir, ...r.split("/"))));
  }
  return acc;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const mode = process.argv[2];
  const want = build();
  if (mode === "--write") {
    rmSync(FIXTURE_DIR, { recursive: true, force: true });
    for (const [r, b] of want) {
      const p = path.join(FIXTURE_DIR, ...r.split("/"));
      mkdirSync(path.dirname(p), { recursive: true });
      writeFileSync(p, b);
    }
    console.log(`FIXTURES WRITTEN ${want.size} files`);
  } else if (mode === "--check") {
    const have = onDisk(FIXTURE_DIR);
    let bad_ = 0;
    for (const [r, b] of want) if (!have.has(r) || !have.get(r).equals(b)) { console.log(`[E_FIXTURE] ${r} differs from make-fixtures.mjs output`); bad_++; }
    for (const r of have.keys()) if (!want.has(r)) { console.log(`[E_FIXTURE] ${r} is not made by make-fixtures.mjs`); bad_++; }
    // The good set must exercise what bor writes: UTF-16LE with BOM, UTF-8 with BOM, CRLF (lib.mjs decode()).
    const goodFiles = [...want].filter(([r]) => r.startsWith("good/")).map(([, b]) => b);
    const n16 = goodFiles.filter((b) => b[0] === 0xff && b[1] === 0xfe).length;
    const n8 = goodFiles.filter((b) => b[0] === 0xef && b[1] === 0xbb && b[2] === 0xbf).length;
    const ncr = goodFiles.filter((b) => b[0] !== 0xff && b.includes("\r\n")).length;
    console.log(`good/: ${goodFiles.length} files, ${n16} UTF-16LE, ${n8} UTF-8 BOM, ${ncr} UTF-8 CRLF`);
    if (n16 < 5 || n8 < 1 || ncr < 5) { console.log("[E_FIXTURE] good/ does not mix enough encodings"); bad_++; }
    if (bad_) { console.log(`FAILED: ${bad_} fixture file(s) out of sync`); process.exit(1); }
    console.log("FIXTURES IN SYNC");
  } else {
    console.error("usage: make-fixtures.mjs --write | --check");
    process.exit(2);
  }
}
