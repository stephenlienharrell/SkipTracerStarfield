# X9 notes (batch b19, 2026-12-20): Stephen at the debug terminal

- Build: the b12 build redeployed (SkipTracer.esm 7526eebc..., 18 pex and the harness pex equal to the b12 deploy.json);
  nothing was rebuilt. The WP-044 "SkipTracer - Main.ba2" was taken out of SkipTracer-work before the session.
- Session "term": started 19:26:17Z, hold-now 13:27:23 local (19:27:23Z). Stephen ran all 27 items by hand, the last
  one (item 22) at 13:34:08 local. Several items were pressed more than once.
- The order was not page by page. Claude read the live Papyrus log (read-only) and told Stephen which items were left.
- Stephen quit the game himself at about 19:41:55Z, before the 600 s hold ended. So there is no SKTR|DONE|H006 line,
  log_done=0, and the runner reports exit=1 / "RUNS STOPPED at term (exit 1)". exit.txt says EXIT_REASON=SELF,
  log_pass=13 log_fail=0, restore_ok=yes, overwrite_after=EMPTY. The runner itself copied papyrus.log.
- B34's CHECK reads only papyrus.log; the missing DONE line does not touch it.
- Stephen reported nothing odd about the terminal up to the end of the session.
