# WP-008 carried gates

Gates moved into WP-008 from earlier packages. Each keeps its original text; WP-008's leaf ledger turns it into a gate.

## From WP-002 (leaf-wp-002.2 G30), moved under contract rev 8, 2026-12-10

Original gate text:

> G30: acceptance (final audit, computer-use test): approvals after a game crash are recorded at the first real crash, not forced; reviewer: the orchestrator reads approval-tests.md, section crash

Why moved: a crash cannot be forced (plan/03 §3.6, §11), and none happened during WP-002 (`tests/gates/WP-002/evidence/approval-tests.md`, section T3 crash: "not yet"). Proposed WP-008 wording and the fallback if no crash happens by WP-008's end: `docs/parts/WP-002/gate-decisions.md`, section "G30 proposal".

## From WP-005 (contract rev 10, 2026-12-10 22:50Z, orchestrator)

Both need Stephen at the PC (N25); they run in WP-008 session S with his New Game play. Evidence paths and checkers as written in WP-005's runbook (docs/parts/WP-005/bor-run.md, journal step and Stephen's step S1).

- [ ] B21: (PC free) acceptance "all eleven quests are hidden (no journal entry) (manual: a screenshot of the journal)": during the journal session's hold the journal's quest list shows no Skip Tracer entry; reviewer: the orchestrator or Stephen reads the screenshot (bor-run, journal step)
  EVIDENCE: pending

- [ ] B22: (PC free) acceptance "a new game started from the menu with the plugin on" (Stephen's open item in the MASTER-PLAN open-items list): Stephen starts a New Game from the main menu with the plugin on and plays until the Frontier is his home ship; the harness then checks Core and quits; Claude reads the log with check-init-log and check-sessions on the newgame session. Not run until he does it (bor-run, Stephen's step)
  EVIDENCE: pending

