# Fixture: planted faults for the WP-033 bark-policy control (not a policy)

## Summary

| Voice type | Who | Role | Inherit | Mask | Accept silence | Covered |
|---|---|---|---|---|---|---|
| genericfemale10 | Patience | story | 5 | 5 | 5 | 2 subtypes |
| genericmale02 | Plumb | story | 0 | 1 | 0 | 1 subtypes |
| npcmdelgado | Delgado | vanilla | - | - | - | vanilla actor: barks untouched |

## Per voice type

### `genericfemale10` (Patience)

Faults: a guard subtype inherited, an unknown decision, summary counts that differ.

| Category | Subtype | Lines | Inheritable | Gated | Decision | Reason |
|---|---|---|---|---|---|---|
| Combat | Ally Killed | 7 | 7 | 0 | inherit | fixture fault |
| Combat | Hit | 32 | 30 | 2 | maybe | fixture fault |

### `genericmale02` (Plumb)

Fault: a subtype the transcripts do not have.

| Category | Subtype | Lines | Inheritable | Gated | Decision | Reason |
|---|---|---|---|---|---|---|
| Combat | Fixture Subtype | 3 | 3 | 0 | mask | fixture fault |

### `npcmdelgado` (Delgado)

Vanilla actor, not created by us. Its barks are vanilla's and stay untouched (D26). Clean.
