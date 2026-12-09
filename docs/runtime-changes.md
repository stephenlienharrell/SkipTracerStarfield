# Runtime changes to vanilla state

Every change our scripts make to vanilla state at runtime, one row each, so "Prepare to uninstall" (D126, F-72) and a layer's feature flag can put each one back (`docs/save-rules.md` §5). We never override a vanilla record (D26); a runtime change is the only way we touch vanilla behaviour. Faction relations are only ever between a vanilla faction and one of our `SkTr_Fac_*` factions (§2.4, final audit P-33); WP-070 lints the rows against the scripts.

Owner: the orchestrator (MASTER-PLAN §1.1 rule 4). WP-003 created this skeleton on 2026-12-09. WPs add rows through `docs/parts/WP-NNN/runtime-changes.md`; the orchestrator merges them after the WP's node is verified.

| ID | Change | Vanilla form (EditorID, FormID) | Our form | Vanilla default (read in SF1Edit) | Set by (script, function) | Restore call | Layer flag | WP |
|---|---|---|---|---|---|---|---|---|
