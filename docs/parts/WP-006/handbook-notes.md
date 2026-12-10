# Handbook notes from WP-006 (test cell, holding cell, debug terminal)

For the orchestrator to merge into `general/bethesda-modding-handbook.md`. General lessons only (no story, no
personal paths). Evidence: PROVEN (run and seen), READ (read in source or docs), REPORTED (others' finding),
INFERRED (reasoned, not yet run). Written by leaf-wp-006.1 in the cloud before the bor run; nothing below is proven in
game by WP-006 yet. The bor ledger leaf-wp-006.2 names the gate that proves or refutes each INFERRED item.

## Handbook notes

- A console `cgf` call into a global function must not wait: queue the request on a quest script (arrays guarded by a
  lock), start a short timer and return; do the work in `OnTimer`. The console pauses scripts while it is open, so
  the timer fires after it closes, and several `cgf` lines in one bat file run in order. Keep a static check that no
  global reachable from the console calls `Utility.Wait` or another latent function, directly or through a helper.
  [READ: the plan's FH-9 finding; INFERRED: the queue pattern; runtime proof is the 50-step sequence, leaf-wp-006.2 B28]
- A terminal menu item can be handled without a terminal fragment: register for the remote event
  `ObjectReference.OnTerminalMenuItemRun(int auiMenuItemID, TerminalMenu akTerminalBase, ObjectReference akTerminalRef)`
  on the placed terminal ref from a quest script, and use the item ID as the command code. Records-as-code tools that
  cannot write terminal fragments then only need the menu and the placed ref. Re-register in `OnPlayerLoadGame`-style
  load handlers. [READ: vanilla ObjectReference.psc line 1790 and ShipTerminalScript, which handles the same event on
  the ref; INFERRED: remote delivery to a quest script, leaf-wp-006.2 B34]
- A quest that must run the same stage twice in a row (a console command table driven by `setstage`) can carry the
  quest flag `AllowRepeatedStages` instead of stopping and restarting itself. [READ: Mutagen 0.54.4 Quest flags;
  INFERRED in game, leaf-wp-006.2 B27 and B36]
- Records-as-code can build an interior test cell: write the cell and its placed references from a spec (vanilla
  bases picked by a read-only xEdit lookup with fixed rules, never guessed), and leave only the navmesh to a short
  Creation Kit GUI step. Give the CK work file a header "next object ID" inside your FormID block so the navmesh
  records it adds get IDs you own, then carry only those NAVM records into the next generated build and reserve
  their IDs in the lock. [INFERRED: the generator path is unit-tested in the cloud; the C# writer and the carry-over
  are proven on bor by leaf-wp-006.2 B1 and B8]
- Pick vanilla bases by rules over a lookup report (EditorID patterns, flatness and size from OBND, tie-breaks by
  name), store the report's hash with the picks, and fail the build when the picks are provisional or the hash does
  not match. A changed game update then shows up as a changed report, not as a silently different cell.
  [PROVEN: the cloud rule and control gates of leaf-wp-006.1; the real report is bor's]
- Retail Starfield writes Papyrus log lines as `[hh:mm:ss] text` (no date); log parsers written for the older
  `[MM/DD/YYYY - hh:mm:ssAM]` form read every line after the first as one continuation. Accept both forms.
  [PROVEN: WP-005's bor Papyrus logs; parser fix and fixture in tools/pc/tests/test_sktr_log.py]
- Papyrus does not keep the case of a string it has seen before in another case (the string table is
  case-insensitive): a value written "FIRST" may be logged "First", and a plugin name "SkipTracer.esm" may come back
  as "skiptracer.esm". Compare log text case-insensitively, and only fold the variable parts when a fixture needs
  upper case (folding a whole line can break the tag a parser keys on). [PROVEN: WP-005 bor evidence logs]
- `Length` is reserved in Papyrus (it is the array length property): do not name a variable or a function that.
  [REPORTED: the orchestrator's WP-006 brief, from the WP-005 bor compile]
- An "audit" that later clean-up checks trust must share no state with the code it audits: give it its own script
  on a separate quest, count loaded refs by a keyword the spawn code puts on the base, and prove it with a control
  that places one probe and sees the count rise. [INFERRED: leaf-wp-006.2 B29 is the runtime proof]
- Game time passed by `Game.PassTime(hours)` can be measured from the script: read `Utility.GetCurrentGameTime()`
  before and after and log both; a check then accepts the run only if the difference is at least most of the hours.
  [READ: vanilla Game.psc line 393; INFERRED that it passes time from a quest timer event, leaf-wp-006.2 B31]
- Placed-reference positions in Starfield are in metres, not Skyrim/Fallout units, so "8 units from the start
  marker" is 8 m. [REPORTED: WP-205 P8 notes; INFERRED for OBND boxes until the bor lookup shows real floor sizes]
