import { spawnSync } from "node:child_process";
import { run } from "./lib.mjs";
run("BAD OK", () => spawnSync("findstr", ["x", "y.txt"]));
