# WP-012 block (MASTER-PLAN.md, copied 2026-12-20 by the WP-012 builder; read-only snapshot)

**WP-012 Gates G-11, G-06, G-27: persistence, names, text replacement**
- F/D: F-19, F-21, F-24, F-02, F-45 · D41, D78, D61
- Depends: 006 · Runs: PC-CK, PC-G (B3)
- Inputs: `research/hunter-memory/00-synthesis.md` tests 1-3; `research/modding-practice/state-of-starfield-modding.md` §7, §9.
- Outputs: gate-results entries.
- Acceptance: custom AV, added keyword, SetOutfit, CopyAppearance, ChangeHeadPart (scar), SetCombatStyle survive save/load/quit; CK fills a struct-array property; array of 130 entries behaves as documented; SetOverrideName with alias token shows on HUD, scanner, dialogue, terminal after reload; Message and slate show alias names and numbers. Fallbacks: alternate pre-built actors per stage; fixed names; pre-authored text variants.
- Added 2026-12-09 (final audit; one gate each):
  - alias fill on parked hunters (P-10, B5): a start-game-enabled quest with a forced alias on a CK-placed, initially disabled actor starts and fills (checked by script); the same with the actor dead; the same with the alias flags off (the failure is recorded); then a second plugin version adds an alias to the running quest: load the first version's save, record whether it fills, then fill it by script (runnable on evidence files);
  - 20 actors killed in one frame, 5 times: the guarded counter is exact and there is no stack dump (P-17) (runnable on evidence files);
  - holding-cell reset (P-25, RT-15): change an AV, a keyword, the outfit and the inventory on a parked hunter, kill a second and park the body; pass 30+ game days away from the cell, save, quit, load, bring both in: every change is intact and the dead one is still dead; if anything reverts, flag the cell or actors never to reset and re-run (runnable on evidence files);
  - record-only (RT-34): the array cap (any cap of 64 or more passes; the roster design limit is 40 records; replaces "array of 130 entries behaves as documented"), `new T[n]` with a variable size, whether `AddSpell` exists, whether a quest-variable condition exists.

