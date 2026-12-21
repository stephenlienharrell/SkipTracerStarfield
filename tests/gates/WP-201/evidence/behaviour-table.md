| Item | After a plain Stop() (raw, 50 cycles) | At the next Start() (raw, 49 restarts) | With the start routine (50 cycles, 0 passed) |
|---|---|---|---|
| Quest state | right after Stop(): stopping 0, stopped 50, still running 0; stopped within 10 s: 50/50 (longest 0.0 s) | Start() true: 50/50; OnQuestInit ran: 50/50; running: 50/50 | not stopped in time: 0; no shutdown stage: 0 |
| Script variables | (not read until the next start) | previous run's values seen in OnQuestInit: kept 0/49, wiped 49/49, other 0 | ResetState first: missing or late 0; token mismatches 0 |
| Timer (StartTimer, re-armed in OnTimer) | still ticking after the stop: 1/50 | ticking after the start: 50/50 | ticked after the stop: 0; did not tick: 0; stale events during a run: 0 |
| Remote registration (Beacon.OnStageSet) | a ping is still handled after the stop: 0/50 (pings the control saw) | handled per ping after the restart: once 50, twice or more 0, never 0 (of 50) | handled after the cleanup request or the stop: 0; not once per ping: 0 |
| Reference alias | still filled after the stop: 0/50 | still filled when OnQuestInit ran: 0/49 | filled after the stop: 0; wrong or empty in a run: 0 |
| Scene (one actor, one timer action, 3600 s) | still playing after the stop: 0/50 | playing after the start: 50/50 | not playing in a run: 50; playing after the stop: 0 |
| Start() right after Stop() (quick, 20 cycles) | IsStopping right after Stop(): 20/20; already stopped: 0/20 | refused (false): 0; accepted and set up: 17; accepted but not set up for the new request: 3 | the routine waits for IsStopped() before Start() |
BEHAVIOUR TABLE RECORDED cycles=50 complete=50 quick=20
