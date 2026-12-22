# WP-015: FormID budget for hunter ships as full copies (b27, D235)

D235: each unique hunter ship is a full copy of a vanilla hull (the GBFM plus every ref, navmesh and snap link of its
two blueprint cells, links remapped), preferring Razorleaf-size hulls; docking and boarding are kept. A full copy needs
about one FormID per placed ref, so the IDs are planned per ship. Checked by `tools/gates/wp-015/check-budget.mjs`
(prints `SHIP BUDGET OK ...`; `--controls` for its positive controls); the layout lives in
`tests/gates/WP-015/bor/ships/ships.plan.json` `"shipping"`.

## Per ship

| Hull | Refs in the two blueprint cells | Navmeshes | Fixed records | IDs per full copy | Source |
|---|---|---|---|---|---|
| Razorleaf (GBFM 02CC6C) | 891 + 1007 = 1898 | 1 | 6 | **1,905** | bor b26 build report (READ from the game files) |
| Camulus (GBFM 054511) | 4410 + 6732 = 11142 | 1 | 6 | **11,149** | bor b26 build report |

Fixed records per ship: the ship GBFM, the interior and exterior blueprint cell, their two template locations (b27: copied,
not cleared; `docs/parts/WP-015/external-links.md`) and the captain NPC.

## The shipping block

- SkipTracer.esm is a medium master: own object IDs `000800-00FFFF`, **63,488** in all.
- Per-WP blocks taken on every branch on 2026-12-22: `000800-0016FF` (3,840 IDs; WP-005, 006, 044, 011-019, 201;
  `tests/gates/WP-015/formid-blocks-seen.json`).
- New block **`WP-015-ships` `00C000-00FFFF`** (16,384 IDs), registered in `tools/records/records.config.json`, at the
  top of the range so the 256-ID per-WP blocks keep growing up from `000800` without meeting it. The records planner
  never hands out IDs there (no spec names the block); the ship tool writes these records.
- **8 slots of 2,048 IDs**: tier1-tier4 `00C000-00DFFF`, boss1-boss4 `00E000-00FFFF`. A Razorleaf-size copy (1,905)
  leaves 143 spare per slot. Which vanilla hull goes in which slot is a story choice (not made here); any hull whose
  copy needs at most 2,048 IDs fits one slot.
- A Camulus-size hull would need 6 slots (11,149 IDs); none is planned (D235 prefers smaller hulls).
- Left for the rest of the mod after this block: **43,264** IDs (`001700-00BFFF`).

## The dev-only test plugins

Plugins A (`SkTr_Proto_WP015_Ships.esm`) and B (`BlueprintShips-SkTr_Proto_WP015.esm`) mirror the shipping layout:
each full copy takes its own range (`shipRanges`): the cutter (Razorleaf) shipping slot tier1 `00C000-00C7FF` exactly as
SkipTracer.esm would, the Camulus (G-04's legendary copy) the dev-only `002000-004FFF` of these test files; their
FormLists and the explicit childless copy (`cutterChildless`, the negative control) stay in `001100-00117F` /
`001180-0011EF` of the WP-015 block. These files are never shipped (MASTER-PLAN 1.1 rule 4).

## Needs the orchestrator

The block was proposed by the WP-015 builder (as WP-044 did for its block); the orchestrator confirms or moves it and
logs it in MASTER-PLAN section 8 before any hand-off save.
