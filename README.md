# Skip Tracer: Settled Systems

A Starfield mod about being hunted: a bounty ledger, and bounty hunters who remember their own encounters with you. Plugin `SkipTracer.esm`, code prefix `SkTr_`. Status: **M0, skeleton** (nothing playable yet). Release venue: Nexus only (D216).

## What the mod is built from

- One medium-master ESM (`SkipTracer.esm`), Papyrus scripts and assets. Masters: `Starfield.esm` and `SFBGS003.esm` only (D214).
- Built to every Creation constraint (D85): no SFSE, no DLL, no INI changes, no dependency on another mod or on paid content (sfta01-06, Shattered Space and Terran Armada are detected at runtime, never required).
- No vanilla record is overridden (D26): changes to vanilla behaviour happen at runtime and are listed in `docs/runtime-changes.md`.
- Console-safe player text: Message forms, terminals and slates, never `Debug.Notification` or `MessageBox`.
- Hunter design follows the design-around rules in `docs/design-around-log.md` (D24): each hunter's memory belongs to that hunter alone, escalation comes from the player's own state, new hunters come from fixed tiers, and nobody is promoted or fills a vacancy.

## Repository layout

| Path | What |
|---|---|
| `plugin/` | Text form of the plugin for review: `plugin/dump/` (SF1Edit text dump, always written) and `plugin/SkipTracer/` (Spriggit export, WP-004). The binary ESM is not in git. |
| `scripts/Source/SkTr/` | Papyrus sources, namespace `SkTr:`, one folder per system |
| `scripts/Source/Fragments/` | CK-generated fragments, harvested after every CK session |
| `assets/` | Asset source folders; binaries stay on bor, `assets/manifest.sha256` holds their hashes (WP-007) |
| `tools/` | Build and PC tools; `tools/unlazy/` (vendored completion-discipline tools, MIT), `tools/gates/wp-NNN/` (Node gate checks), `tools/pc/`, `tools/voice/` |
| `tests/` | Test matrix and checklists; `tests/gates/WP-NNN/` (ledger copies, fixtures, evidence), `tests/pc/cases/` |
| `docs/` | Rules and shared records (below); `docs/parts/WP-NNN/` holds a WP's part of a shared doc until the orchestrator merges it |
| `packaging/` | Nexus layout and readme template |

## Rules

- `docs/naming.md`: names for records, scripts, files, branches and tags.
- `docs/save-rules.md`: what keeps players' saves safe.
- `docs/design-around-log.md`: the D24 design rules, why and when, and the counterfactual test.
- `docs/runtime-changes.md`, `docs/gate-results.md`, `docs/toolchain.md`, `docs/approvals.md`: shared records, owned by the orchestrator.
- **No binaries in git and no Git LFS** (D220): ESM, BA2, NIF, mesh, DDS, WEM, FFXANIM, FaceGen, recordings and screenshots stay on Stephen's PC with SHA-256 hashes in the repo. `tools/gates/wp-003/check-no-binary.mjs` fails on any tracked binary.
- **No Bethesda files in git**: the Creation Kit's vanilla Papyrus sources (`Scripts.zip`) stay on the PC (D220); `tools/gates/wp-003/check-no-vanilla.mjs` fails on any.
- `main` is always buildable. Work goes on one branch per WP (`wp-NNN-<name>`); only the orchestrator merges to `main`, after the WP's gates are met and re-verified.
- Every work package is run with the unlazy completion discipline: gates are written first, checked by Node scripts and re-verified before a WP counts as done. Ledgers live in `.unlazy/` (untracked); final copies go to `tests/gates/WP-NNN/`.

## Checking the repo

Node 16 or newer, no npm packages. From the repo root, on Windows (cmd.exe or PowerShell) or Linux:

```
node tools/gates/wp-003/check-layout.mjs
node tools/gates/wp-003/check-no-vanilla.mjs
node tools/gates/wp-003/check-no-binary.mjs
node tools/gates/wp-003/check-unlazy-vendor.mjs --offline
node tools/unlazy/scripts/gate-lint.mjs --strict tests/gates/WP-003/sample/GATES.md
```

## Building

Not yet: the build pipeline (`tools/build.ps1`, Papyrus compile, Archive2, packaging) arrives with WP-007 and runs on the PC only.

## Third-party

`tools/unlazy/` is a byte-for-byte copy of [leonxlnx/unlazy](https://github.com/leonxlnx/unlazy) at commit `16671491f6679ad9378f52604d3bc2415b4120c7`, MIT licensed (`tools/unlazy/LICENSE`); `tools/unlazy/UPSTREAM` lists every file with its SHA-256. It is a development tool and is not part of the mod.
