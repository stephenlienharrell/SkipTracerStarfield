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
- Starfield CK (1.16.244) navmesh: NavMesh > Generate Current Cell (Recast) refuses a cell with `ERROR: Missing
  NavMeshSeedMarker in the following cells: ...` until the cell holds a ref of the vanilla STAT `NavMeshSeedMarker`.
  A records-as-code generator should place one seed ref on the walkable floor of every cell it wants navmeshed
  (at the player start is a safe spot), so the CK step is only Generate + Finalize. Look the STAT up by EditorID
  in SF1Edit; never type its FormID from memory. [PROVEN: WP-006 bor run b10 X3, CK error text and the hand-placed
  fix; the generator route is INFERRED until the b11 run]
- The Starfield console keeps no EditorIDs at runtime for plugin records: `setstage MyQuest 20` answers `Item
  'MyQuest' not found for parameter Quest.`; `setstage FD080A1A 20` (the load-order FormID) works. A medium master's
  runtime ID is `FD` + its medium slot (2 hex) + the 4-hex local ID. Get it from the game (a script logs
  `Utility.IntToHex(q.GetFormID())`, or any log line that prints the form, e.g. `[Cell <Name (FD080A02)>]`) or derive
  the slot by counting the medium-flagged plugins (TES4 header flag 0x400, not 0x100) before yours in the engine's
  load order. [PROVEN: WP-006 b10 X7 console; the derivation is INFERRED, cross-checked against the logged ID in b11]
- Papyrus timers (`StartTimer`) do not run while the console is open: a verb that a console command queues for a
  timer runs only when the console closes, so two commands typed in one console session run back to back after it
  closes. Close the console after each command that hands work to a timer. Script code called directly by the
  command (a stage fragment, a `cgf` global) does run with the console open. [PROVEN: WP-006 b10 X7 log timestamps]
- A "ready" line for a command interface must be written where the work finishes, not where it is queued: if the
  command only queues work for a timer, have the timer side log ready after the work's own lines. [PROVEN: WP-006
  b10 B27, the ready line came before the dump lines]
- `Game.PassTime(2)` called from a quest timer event moved `Utility.GetCurrentGameTime()` by exactly 1.5 hours in a
  coc-started interior test cell (timescale there about 15 game s per real s); the cause (local planet hours or a
  timescale factor) is not settled. Measure what a time skip really moved and top up with the `GameHour` global
  (Starfield.esm 0x38, +2 moved game time +2.0 h in WP-205 P2d) when a test needs exact game hours. [PROVEN: the
  1.5 h, WP-006 b10 verbs log; the cause UNKNOWN; the top-up INFERRED until b11]
- An unlit generated interior with no walls draws as a white void over a black floor, and small objects in it are
  hard to find on a screenshot. Place light refs (a vanilla omni LIGH) above the floor and start the player facing
  the object a screen-driven test needs, at a known distance. [PROVEN: the void, WP-006 b10 X7 notes; the fix
  INFERRED until b11]
- Papyrus timers are also held while a terminal menu (Starfield's STARWARE terminal) is open, not only the console: a
  terminal item whose handler queued work for a timer logged its own line at once and the work's lines only the second
  the menu closed. The `OnTerminalMenuItemRun` handler itself runs while the menu is open, so do the work in the handler
  (non-latent calls) and keep a timer only for work that waits; tell the player on the item's screen that it runs when
  the terminal closes. [PROVEN: WP-006 bor b11 X7 log timestamps; the in-handler fix INFERRED until the next run]
- A quest that is not start-game-enabled is started by the first `setstage` on it, so its `OnQuestInit` runs just before
  that stage's fragment: a "ready" line logged from `OnQuestInit` came before the first command's run line. Do not log
  a command interface's ready at quest start unless the quest is restarted on purpose after each command.
  [PROVEN: WP-006 b10 and b11 logs, ready one line before the first run]
- A stage fragment can run a short command at once even while the console is still open (its lines carry the second
  the command was typed); routing it through a timer instead made each run's lines come 11-20 s late and both runs'
  lines arrive together. [PROVEN for the fragment's own line, WP-006 b11; the inline verb INFERRED until the next run]
- Starfield's STARWARE terminal menu ignores synthetic mouse moves (SendInput relative moves do not move its cursor) and
  its keyboard focus moves between the page and the side menu after a "displayText" screen, so a script cannot drive
  it reliably; plan terminal tests for a person, and check them from the log afterwards. [REPORTED: WP-006 b11 X7
  notes, PrintWindow captures]
- Typing console lines into the game through a PowerShell-built string can drop the double quotes (`cgf
  "Script.Func" "a"` arrived as `cgf Script.Func a` -> `Script command "cgf" not found`); type them from a file or the
  clipboard. [REPORTED: WP-006 b11 X7 try 1]
- Gate or tool output that a public repo keeps should pass through one redaction step that rewrites
  `<drive>:\Users\<name>` (also the JSON `\\` and the `/` spellings) and the USERPROFILE value to `C:\Users\USER`;
  a Node wrapper that spawns the tool and writes the file itself also avoids cmd.exe `> file 2>&1` encoding quirks.
  [PROVEN in the cloud: tools/gates/wp-006/gate-check-redacted.mjs --prove]
