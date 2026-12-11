#!/usr/bin/env node
// leaf-wp-200.1 G3: Caprica's LICENSE at the pinned commit (in the cache checkout) is the MIT license: its title line,
// its grant ("to deal in the Software without restriction, including without limitation the rights to use, copy,
// modify, merge, publish, distribute, sublicense, and/or sell copies") and its only condition (keep the notice); and
// pins.json records MIT. The vanilla mirror is only read at check time and nothing of it is committed (G5).
// Prints LICENSE MIT OK.
import { readFileSync, existsSync } from "node:fs";
import path from "node:path";
import { PINS, CAPRICA_SRC, finish } from "../../papyrus-check/lib.mjs";

const fails = [];
const lic = path.join(CAPRICA_SRC, "LICENSE");
if (!existsSync(lic)) fails.push("no LICENSE in the Caprica checkout (run node tools/papyrus-check/setup.mjs)");
else {
  const t = readFileSync(lic, "utf8").replace(/\s+/g, " ").trim();
  if (!/^The MIT License \(MIT\)/.test(t)) fails.push(`LICENSE title is '${t.slice(0, 40)}'`);
  for (const need of [
    "Permission is hereby granted, free of charge, to any person obtaining a copy of this software",
    "to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software",
    "The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.",
  ]) if (!t.includes(need)) fails.push(`LICENSE lacks: ${need.slice(0, 60)}...`);
  if (/non-commercial|noncommercial|shall not be used/i.test(t)) fails.push("LICENSE holds a use restriction");
}
if (PINS.caprica.license !== "MIT") fails.push(`pins.json license is ${PINS.caprica.license}`);
finish(fails, "LICENSE MIT OK");
