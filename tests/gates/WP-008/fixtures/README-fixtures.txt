This file is a FIXTURE for tools/gates/wp-008 (fake EditorIDs and FormIDs, not real game data).

evidence-superseded/ (control for latest-run-only, leaf-wp-008.2 G31/G32): runs/W08-MAIN-1700000000000 is a good
superseded run (sequence, DONE, capture hashes, ContentCatalog record); runs/W08-MAIN, the latest, has its capture
hashes blanked and no localappdata-session.md. The checks must flag the latest run (E_SEQ, E_NO_RECORD) and must not
let the good older run stand in for it.
