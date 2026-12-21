# WP-013 session measurements (leaf-wp-013.2)

Written by tools/gates/wp-013/check-session.mjs --part report from the probe user logs. One row per trial kind:
n trials, misses and duplicates of the kind's primary event (PRIMARY in session-lib.mjs; ship events only from the
home ship), events from the piloted non-home ship, stale-ship events, and the wake reasons seen (timer left out).

| kind | n | miss | dup | piloted | stale | wake reasons | trials with 2+ reasons |
|---|---|---|---|---|---|---|---|
| ft-interior | 20 | 0 | 0 | 0 | 0 | fasttravel, loc, shipexit, teleport | 20 |
| ft-ship | 20 | 0 | 0 | 0 | 0 | fasttravel, landing, loc, shipenter, teleport | 20 |
| load | 20 | 0 | 0 | 0 | 0 | load | 0 |

Single-source travel kinds: load:load

Events fired (all sessions): FASTTRAVEL 40, HOMESHIPSET 2, KILL 4, LANDING 21, LOADGAME 20, LOCCHANGE 40, SHIPENTER 20, SHIPEXIT 20, TELEPORT 40, WAITSTART 4, WAITSTOP 4

API facts: {"crime":[{"fac":"uc","modNonViolent":250,"modViolent":150,"clearedNonViolent":0,"clearedViolent":0,"clearedTotal":0,"restored":true,"totalIsSum":true},{"fac":"Freestar","modNonViolent":250,"modViolent":150,"clearedNonViolent":0,"clearedViolent":0,"clearedTotal":0,"restored":true,"totalIsSum":true}],"crimeGoldEvents":0,"kills":[{"tag":"cf1","fleet":"true","dead":"true","price0":0,"price1":100},{"tag":"cf2","fleet":"true","dead":"true","price0":100,"price1":200},{"tag":"Spacer","fleet":"false","dead":"true","price0":200,"price1":200},{"tag":"muted","fleet":"false","dead":"true","price0":200,"price1":200}],"killEvents":4,"priceAdds":2,"priceTotal":200,"mute":{"period":30,"timerWakes":3,"otherWakes":0,"muted":1,"firstTimerAfter":3.599999000000011},"homeShipGiven":true}

Wait places: {"waitna":{"place":"NA","universalHours1":0.026255999999999613,"localHours1":0.02625799999999856,"universalHours26":25.068648,"timer24":1,"waitEvents":4},"waitslow":{"place":"Slow","universalHours1":0.6095760000000001,"localHours1":0.6095790000000001,"universalHours26":25.73532,"timer24":1,"waitEvents":4}}
