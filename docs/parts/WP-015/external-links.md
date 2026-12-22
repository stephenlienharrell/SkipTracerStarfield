# WP-015 finding: the links a full ship copy clears (b26 `external_cleared`), b27

Question: bor b26's full-cell copies cleared 584 (Camulus), 61 (Razorleaf) and 12 (Razorleaf, exterior cell only)
links that pointed outside our plugin and the allowed masters. What do they point at, can clearing them break doors,
ramps, landing or docking, and should any be remapped or kept?

Evidence levels: **PROVEN** (shown on bor or by a passing test), **OBSERVED** (seen in a bor log or report, not yet
explained), **READ** (read in a vanilla record dump or script source), **INFERRED** (reasoned, not yet seen).

## What b26 showed

- OBSERVED (`tests/gates/WP-015/evidence/build-ships.json`, b26): every cleared link points into
  `BlueprintShips-Starfield.esm` (`externalByPlugin` has no other plugin); `dropped_base=0` (no ref's base lives there).
- OBSERVED, samples: Camulus refs -> `07C03B`, `07A6D0`, `07A6D6`; its interior cell record -> `26CDF8`. Razorleaf (full)
  refs -> `022158`, `022159`, `02215A` (one target takes most links). Razorleaf (exterior only): 9 exterior refs ->
  `022162`, one each -> `170E01` and `170DFD`, the exterior cell record -> `042D76`.
- OBSERVED: the childless copies (b23-b25) cleared exactly two links per ship, one per cell record:
  `26CDF8`/`26CDFA` (Camulus) and `042D74`/`042D76` (Razorleaf).

## What the targets are

- READ (`research/xedit-lookups/2_mantis_records.csv`): `042D74` is LCTN `BlueprintInteriorMantisShip_TemplateLocation`
  and `042D76` LCTN `BlueprintExteriorMantisShip_TemplateLocation` (name "Ship", keywords `LocTypeShipInterior`
  000141F2 and `LocTypeShipInteriorDefault`). So the cell-record link is the cell's location (XLCN).
- READ (`research/xedit-lookups/raw/dumps.txt.gz`, SF1Edit dump of `042D74` and `042D76`): each template location
  lists the cell's refs by role in its Master Special References (LCSR) and Master Initially Disabled References (LCID):
  interior: pilot seat (`Ship_PilotSeat_RefType`), cockpit entrance, ship computers, crew spawn markers
  (`Ship_CrewSpawn_RefType`), prisoner marker, small items, containers, the landing-bay load door (`Ship_Door_RefType`,
  `170DFD`), the robot bay furniture; exterior: the land-deck control and spawn markers (`Ship_LandDeck_*`) and the
  exterior load door (`Ship_Door_RefType`, `170582`). Its other links are keywords in Starfield.esm; no parent location.
- READ (same dump): `170DFD` is the REFR of door `ShpGenIntPerSmWallMid_ExLg_LandingBayDoor01_Load` in
  `BlueprintInteriorMantisShipTemplate` (CELL `042D73`), the interior side of the landing-bay door.
- READ (same csv): the data also holds `...TemplateLocationClonedLocation01...` LCTNs (`0FFF0E`, `100133`): the
  engine clones a ship's template location; INFERRED: it does so for each spawned ship, as for these saved clones.
- INFERRED: `26CDF8`/`26CDFA` are the Camulus's two template locations (same place in the pattern: the only links of
  its childless cell records).
- INFERRED: `022162` and `170E01` are refs of the Razorleaf's interior cell: they are cleared only in the exterior-only
  copy and remapped (not cleared) in the full copy, where the interior's children are copied.
- Not known yet: `022158`, `022159`, `02215A` (Razorleaf) and `07C03B`, `07A6D0`, `07A6D6` (Camulus) are not in our dumps.
  INFERRED from the pattern (many refs naming one record whose FormID sits just below the cell's first refs): an
  editor grouping record such as a Layer (`XLYR`) or a reference group (`XRFG`). The b27 build prints each copy's
  `by_type` (the link's declared target type: Layer, ReferenceGroup, PackIn, Location, PlacedGeneric, ...) and the
  targets' record type and EditorID (`externalTargets`): bor-run.md B1d `EXTERNAL` lines answer this.

## Can clearing them break doors, ramps, landing or docking?

- **The template locations: yes, most likely, so b27 copies them.** PROVEN (b26): clearing them does not stop a copy
  from flying or fighting (camulus_full killed the target in 7 s). INFERRED: crew spawning, boarding encounters and the
  pilot-seat, cockpit and door lookups by location ref type read these lists (the LCSR roles above), and a ship
  interior without a location has no `LocTypeShipInterior`. Fix (b27, PROVEN in the cloud by the xunit fact
  `DefaultCopyKeepsFullCellsAndCopiesTheTemplateLocation`): the copier copies each kept cell's template location under
  a new FormID (2 IDs per ship), remaps its special and initially-disabled refs to our ref copies, and points the cell
  (and any ref's persistent location) at the copy. The bor boarding check (B1d) reads `loc_ship` and the pilot seat.
- **Links between the two cells (doors and their teleport sides): only broken in the exterior-only copy.** A full copy
  copies both cells, so ref-to-ref links between them are remapped, not cleared (PROVEN cloud:
  `FullCellCopyKeepsEveryChildUnderNewKeysAndRemapsInnerLinks`). The exterior-only copy clears its door links into the
  interior (`child_of_childless_cell` in b27's report; PROVEN cloud: `ExternalLinksAreClassifiedByTargetType`), which
  fits it having no usable door. The exterior-only copy is therefore not a shipping option.
- **Ramps and landing:** landing ramps and land-deck markers are refs of the exterior cell (READ: the exterior template
  location lists them) and are copied in a full copy. The doors and ramps the game reports for the spawned full copy
  are read in B1d (`ship|tag=cutter_a ... doors= ramps=`, `boardcheck ... doors= ramps=`).
- **Docking:** the dock door is an exterior load door linked to the home ship at runtime (`LinkShipLoadDoor`); B1d reads
  `docked` and `dock_door` for the full copy against the vanilla Razorleaf.
- **The unknown-type targets:** INFERRED harmless if they are editor layers (no runtime meaning); if b27's `by_type`
  shows a runtime type (for example a reference group or pack-in the game uses), the copier copies it the same way as
  the locations (one resolver per record type) before the shipping ships are built.

## Remap, keep or clear

- Keep pointing at vanilla: **not possible.** Every cleared target is defined in `BlueprintShips-Starfield.esm`
  (PROVEN: the copier clears only links whose FormKey's plugin is neither ours nor Starfield.esm/SFBGS003.esm, and a
  BlueprintShips override of a Starfield.esm record keeps Starfield.esm's key, so links to vanilla records stay;
  b26: `externalByPlugin` lists only BlueprintShips-Starfield.esm). Keeping such a link needs that plugin as a master,
  which D214 rules out (RT-23).
- Remap: the template locations (done in b27) and anything B1d shows to be a runtime record.
- Clear: editor-only groupings (if B1d confirms they are Layers) and, in the test-only exterior copy, links into the
  childless interior.
