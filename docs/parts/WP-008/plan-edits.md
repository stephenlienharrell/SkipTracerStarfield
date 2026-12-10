# WP-008 proposed plan edits (for the orchestrator; plan files were not edited)

1. **plan/03 §7.3 and §7.1, `TUT` (2 saves).** Name them `TUT-1` (inside *One Small Step*, before the Vectera pirate
   fight) and `TUT-2` (just before *Back to Vectera*), one library folder each: `tools/pc/sktr_save.py index` hashes
   one `.sfs` per folder. MASTER-PLAN WP-008 Outputs "`SaveLibrary\TUT\`" becomes `SaveLibrary\TUT-1\` and
   `SaveLibrary\TUT-2\`.
2. **plan/03 §7.3 `NEW-BASE` row.** The row says "009b, before E4", while the WP-008 acceptance (TP-23) asks for
   `NEW-BASE` in WP-008. Proposal: the row's due becomes "WP-008, B1 (Stephen, N25)", since it is a by-play save
   like `NEW`.
3. **plan/03 §7.3 "How Claude makes it" for `NEW`, `TUT`, `NEW-BASE`.** After N25 these are made by Stephen by play;
   the column could say "Stephen by play (N25); Claude indexes it with `wp008.mjs library-add`".
4. **plan/03 §8.1 `dbg` design: start, not just wait.** Besides "no waiting in a `cgf` global", note that
   `Quest.Start` is latent too: `SkTr:Debug.Run` should set the request on the already-running `SkTr_Debug` quest
   (which polls or gets a timer), never start a quest itself. WP-008's `SkTrProto:Echo.StartSeq` follows this.
5. **plan/03 §8.3 Time row, ratio route.** The wait-place ratios are measured with the WP-002 FH-12 function
   `SkTr_FH12.Dump` (compiled from `E:\SkipTracerDev\scratch\FH\src\` into the WP-008 dev mod); if WP-008 should not
   depend on a scratch-folder source, move that file into the repo under `tests/gates/WP-002/` first.
6. **plan/03 §8.4 console reads.** `getglobalvalue`, `showinventory` and `getfactionrelation` print only to the
   console (no SFSE, `scof` reported not to write). Their rows need a screenshot from a console visit, which is
   computer use with Stephen present; the plan could say so instead of "tried from a bat".
7. **plan/03 §4.1 / WP-141 tool map, SF1Edit lookups.** `sktr_xedit.py run --short` names `SkipTracer.esm`, which does
   not exist before the first build; lookups in the base master should use `--plugins <file holding *Starfield.esm>`.
8. **plan/03 §13 crash handling (G30, carried from WP-002).** As `docs/parts/WP-002/gate-decisions.md` proposes: add
   "record whether the computer-use approvals survived the relaunch" to the §13 crash list, so that if no crash
   happens during WP-008 the check carries on as a standing step of every later PC package.
