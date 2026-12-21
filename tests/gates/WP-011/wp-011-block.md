# WP-011 block (MASTER-PLAN, copied 2026-12-20 by leaf-wp-011.1; snapshot, the plan is the source)

**WP-011 Gate G-10: tracker device terminal**
- F/D: F-43 · D56, D55, D117
- Depends: 006 · Runs: PC-CK, PC-G (B3)
- Added 2026-12-10 (WP-141 leaf 141.1 plan edits, 2026-12-10, WP-141 brief §2): the TMLM and the item are written by the generator (CK-05); opening the terminal stays a computer-use block step (part D).
- Inputs: `research/tracker-device-ui.md` §3, §6.
- Outputs: prototype item + hidden terminal in a throwaway test plugin; `docs/gate-results.md` entry.
- Acceptance (yes/no): the item opens the terminal on foot, in combat, in the pilot seat, in zero-g, in a city; 25 dynamic entries with text replacement render; open/close 50 times without errors. Fallback if no: chained Message-form menus (F-43 fallback). Added 2026-12-09 (final audit RT-29): 40 dynamic entries, with paging if a limit is found; the terminal ref sits in a different, unloaded interior cell; also opened while captured and while aboard a hunter ship; tag syntax read from vanilla TMLM in the CK.

