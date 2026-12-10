// FIXTURE (cloud only): a fake of tools\pc\sktr_shot.py --window for tools/gates/wp-008/check-runner.mjs.
// Prints the line format sktr_shot.py prints, with the SHA-256 of the capture name instead of a PNG.
import { createHash } from "node:crypto";
const [id, name] = process.argv.slice(2);
const sha = createHash("sha256").update(`${id}-${name}`).digest("hex");
console.log(`SHOT E:\\SkipTracerDev\\evidence\\WP008\\${id}-${name}.png via=window size=1302x776 nonblack=0.930 sha256=${sha}`);
