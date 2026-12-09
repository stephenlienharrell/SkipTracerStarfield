// WP-002 clause (added 2026-12-09, D220): "the CK was installed or updated in the Steam folder before the game copy (O4)".
// Evidence: appmanifest_2722710.acf (copy of Steam's manifest for the CK, app 2722710 per §2.11), ck-steam.md
// (KV: steam_ck_path, steam_ck_sha256, dev_ck_sha256), game-copy.txt. The manifest must show the CK fully
// installed (StateFlags 4) with LastUpdated before the copy started; the dev copy's CreationKit.exe must be
// byte-identical to the Steam one (so the copy carried the updated CK).
//   node tools/gates/wp-002/check-ck-before-copy.mjs [--evidence DIR] [--must-flag CODE]   prints CK UPDATED BEFORE COPY
import { HEX64, need, parseIso, pinRows, run } from "./lib.mjs";

function vdfValue(text, key) {
  const m = new RegExp(`"${key}"\\s+"([^"]*)"`, "i").exec(text);
  return m ? m[1] : null;
}

run("CK UPDATED BEFORE COPY", ({ ev, flag }) => {
  const app = /Steam app (\d+)/.exec(pinRows().find((r) => r.tool === "Creation Kit")?.notes ?? "")?.[1];
  if (!app) throw new Error("pins-2.11.md: Creation Kit notes name no Steam app id");
  const acf = ev.text(`appmanifest_${app}.acf`);
  if (vdfValue(acf, "appid") !== app) flag("E_ACF", `appmanifest_${app}.acf is not the manifest of app ${app}`);
  if (vdfValue(acf, "StateFlags") !== "4") flag("E_ACF", `CK manifest StateFlags is ${vdfValue(acf, "StateFlags")}, not 4 (fully installed)`);
  const upd = Number(vdfValue(acf, "LastUpdated")) * 1000;
  const copy = ev.kv("game-copy.txt");
  const start = parseIso(copy.started_utc);
  if (!upd || Number.isNaN(start)) return flag("E_TIME", "LastUpdated or game-copy.txt started_utc missing");
  if (!(upd < start)) flag("E_ORDER", `the CK was last updated ${new Date(upd).toISOString()}, not before the game copy started (${copy.started_utc})`);
  const kv = ev.kv("ck-steam.md");
  if (!need(kv, ["steam_ck_path", "steam_ck_sha256", "dev_ck_sha256"], "ck-steam.md", flag)) return;
  if (!HEX64.test(kv.steam_ck_sha256) || !HEX64.test(kv.dev_ck_sha256)) flag("E_HASH", "ck-steam.md: a sha256 is not 64 hex digits");
  else if (kv.steam_ck_sha256.toLowerCase() !== kv.dev_ck_sha256.toLowerCase()) flag("E_HASH", "the dev copy's CreationKit.exe differs from the Steam folder's");
});
