# WP-019 gate results (part file; the orchestrator merges it into docs/gate-results.md)

Status 2026-12-20: cloud leaf leaf-wp-019.1 done; the bor leaf leaf-wp-019.2 (docs/parts/WP-019/bor-run.md) has not
run, so both gates are **Open**. The bor run fills this table from `tests/gates/WP-019/evidence/answer.json`
(`node tools/gates/wp-019/record-answer.mjs`); background in `docs/parts/WP-019/research.md`.

| Gate | Question (Yes/No/Partial) | Answer | Evidence | Branch |
|---|---|---|---|---|
| G-18 | Can our quest end the player's in-system cruise from script (an InputEnableLayer of ours, or a teleport in place), with no vanilla edit, and give the controls back? | Open (bor B8) | `tests/gates/WP-019/evidence/g18-result.txt`, session user log | Yes: cruise interdiction as designed (D73, F-34). No: standard tier-2/3 interdiction only (gate table). Partial: WP-038 |
| G-30 | Does a Planet Content Manager content node of ours, under a vanilla branch and with no vanilla override, place our overlay location on a planet? | Open (bor B9) | `tests/gates/WP-019/evidence/g30-result.txt`, `pcm-dump.txt`, `lookups-summary.txt` | Yes: hideouts as PCM overlays (F-27, F-68). No: hideouts as interiors reached from our map markers (gate table); G-61's "landings only at PCM overlay sites" fallback is then unavailable. Partial: WP-038 |
| G-08 | (retired by D162) | Retired | D162: vanilla Wanted encounters are left alone | none |

Cloud facts already established (READ, re-checked by `tools/gates/wp-019/check-sources.mjs` and
`check-vanilla-facts.mjs`): no Papyrus native starts or ends cruise; `InputEnableLayer.EnableCruiseMode` hides it (the
cruise tutorial uses it); the Free Lanes interdictions are Story Manager quests whose scripts only grav-jump ships in
and start combat; Free Lanes hangs its SE branch under Starfield.esm's `SE_GeneralBranch` without overriding it; a PCM
branch (PCBN) lists its children and each node also names its parent (PRTN).
