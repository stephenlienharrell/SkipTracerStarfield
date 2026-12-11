#!/usr/bin/env node
// Fake Archive2.exe for the cloud test of tools/build.ps1 (leaf-wp-007.1:G3, G4). Never used on bor.
// Called as the real one: <source folder> -create=<archive> -root=<root> -format=General|DDS -compression=<c>.
// Writes a BA2 header and name table (tools/build/ba2.mjs ba2Bytes; GNRL for General, DX10 for DDS) holding every
// file under the source folder, named relative to the root, lower case, with backslashes. SKTR_FAKE_A2_DROP=1 leaves
// the first file out (the read-back control). Each call is appended to SKTR_FAKE_LOG.
import { writeFileSync, appendFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const { ba2Bytes } = await import(new URL("file://" + path.join(here, "..", "..", "..", "build", "ba2.mjs").replace(/\\/g, "/")).href);
const { listTree } = await import(new URL("file://" + path.join(here, "..", "..", "..", "build", "common.mjs").replace(/\\/g, "/")).href);
const argv = process.argv.slice(2);
if (process.env.SKTR_FAKE_LOG) appendFileSync(process.env.SKTR_FAKE_LOG, JSON.stringify({ tool: "archive2", argv }) + "\n");
const val = (k) => (argv.find((a) => a.startsWith(k + "=")) || "").slice(k.length + 1);
const src = argv[0], create = val("-create"), root = val("-root"), format = val("-format");
if (!src || !create || !root || !["General", "DDS"].includes(format)) { console.error("fake Archive2: bad arguments " + JSON.stringify(argv)); process.exit(2); }
const prefix = path.relative(root, src).split(path.sep).join("/");
let names = listTree(src).map((r) => (prefix ? prefix + "/" + r : r).replace(/\//g, "\\").toLowerCase());
if (process.env.SKTR_FAKE_A2_DROP === "1") names = names.slice(1);
writeFileSync(create, ba2Bytes(format === "DDS" ? "DX10" : "GNRL", names, 2));
for (const n of names) console.log('Adding "' + n.replace(/\\/g, "/") + '" to archive (fake)');
console.log('Building archive "' + create + '"... (fake)');
