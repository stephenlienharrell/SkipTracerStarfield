# Changelog

One entry per build (MASTER-PLAN §2.5 step 6) and one per merged WP. Owner: the orchestrator (MASTER-PLAN §1.1 rule 4); WP-003 created this file on 2026-12-09. Builders do not edit it; they describe their change in their WP report.

## Unreleased

### M0

- 2026-12-09 WP-003: repo scaffold (MASTER-PLAN §2.1 layout), `.gitattributes` (no LFS; CRLF for Windows tool files) and `.gitignore`; `docs/naming.md`, `docs/save-rules.md`, `docs/design-around-log.md`; skeletons of `docs/runtime-changes.md`, `docs/gate-results.md`, `docs/toolchain.md` and `docs/approvals.md`; unlazy vendored into `tools/unlazy/` at `16671491f6679ad9378f52604d3bc2415b4120c7`; WP-003 gate checks in `tools/gates/wp-003/`.
