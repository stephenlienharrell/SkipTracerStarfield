# WP-013 engine signatures, confirmed in the vanilla sources (leaf-wp-013.1 G1)

Source: the public mirror https://github.com/rux616/modding-sf1-scripts-vanilla at 35607bebe68411be3ac9e962df0254244490470d (Creation Kit and Starfield 1.16.244.0, Papyrus Compiler 4.7.0.5 (mirror README)), folder
Scripts/Source, as pinned by tools/papyrus-check/pins.json. Written by tools/gates/wp-013/check-signatures.mjs;
file hashes are SHA-256 of the text with CRLF folded to LF and no BOM. Evidence level READ (source), not yet run.

| id | file:line | declaration | WP-013 use | file sha256 (12) |
|---|---|---|---|---|
| crime-get | Faction.psc:7 | `int Function GetCrimeGold() native` | band read on every wake (F-10) | a522f4696e0d |
| crime-get-nv | Faction.psc:10 | `int Function GetCrimeGoldNonViolent() native` | split read | a522f4696e0d |
| crime-get-v | Faction.psc:13 | `int Function GetCrimeGoldViolent() native` | split read | a522f4696e0d |
| crime-mod | Faction.psc:47 | `Function ModCrimeGold(int aiAmount, bool abViolent = false) native` | kiosk pay-down (F-13) | a522f4696e0d |
| crime-set | Faction.psc:69 | `Function SetCrimeGold(int aiGold) native` | bounty clear at acceptance (G-12 note) | a522f4696e0d |
| crime-set-v | Faction.psc:72 | `Function SetCrimeGoldViolent(int aiGold) native` | bounty clear, violent part | a522f4696e0d |
| crime-pay | Faction.psc:50 | `Function PlayerPayCrimeGold(bool abRemoveStolenItems = true, bool abGoToJail = true) native` | never used (charges credits, may jail) | a522f4696e0d |
| ev-story-crime | Quest.psc:346 | `Event OnStoryCrimeGold(ObjectReference akVictim, ObjectReference akCriminal, Form akFaction, int aiGoldAmount, int aiCrime)` | SM crime-gold node (needs an SMQN) | fa107b07c0ee |
| ev-story-kill | Quest.psc:389 | `Event OnStoryKillActor(ObjectReference akVictim, ObjectReference akKiller, Location akLocation, int aiCrimeStatus, int aiRelationshipRank)` | SM kill node (needs an SMQN) | fa107b07c0ee |
| ev-player-crime | Actor.psc:1095 | `Event OnPlayerCrimeGold(ObjectReference akVictim, Form akFaction, int aeCrimeGold, int aeCrimeType )` | crime-gold wake without an SM node | 0c52cbaa3dfa |
| ev-kill | Actor.psc:959 | `Event OnKill(ObjectReference akVictim)` | player kill hook (F-11) | 0c52cbaa3dfa |
| ev-load | Actor.psc:1035 | `Event OnPlayerLoadGame()` | load wake (E-01) | 0c52cbaa3dfa |
| ev-loc | Actor.psc:963 | `Event OnLocationChange(Location akOldLoc, Location akNewLoc)` | location wake | 0c52cbaa3dfa |
| ev-homeship | Actor.psc:934 | `Event OnHomeShipSet(SpaceshipReference akShip, SpaceshipReference akPrevious)` | re-point the home-ship alias (P-27) | 0c52cbaa3dfa |
| ev-enter-ship | Actor.psc:906 | `Event OnEnterShipInterior(ObjectReference akShip)` | extra trigger | 0c52cbaa3dfa |
| ev-exit-ship | Actor.psc:922 | `Event OnExitShipInterior(ObjectReference akShip)` | extra trigger | 0c52cbaa3dfa |
| ev-gravjump | SpaceshipReference.psc:361 | `Event OnShipGravJump(Location aDestination, int aState)` | jump wake; state 2 = arrival | eb5f5ab44fce |
| gravjump-states | SpaceshipReference.psc:360 | `; Event received when a ship grav jump event occurs - State { Initiated = 0, AnimStarted = 1, Completed = 2, Failed = 3 }` | the four states | eb5f5ab44fce |
| ev-landing | SpaceshipReference.psc:365 | `Event OnShipLanding(bool abComplete)` | landing wake | eb5f5ab44fce |
| ev-takeoff | SpaceshipReference.psc:393 | `Event OnShipTakeOff(bool abComplete)` | take-off | eb5f5ab44fce |
| ev-dock | SpaceshipReference.psc:353 | `Event OnShipDock(bool abComplete, SpaceshipReference akDocking, SpaceshipReference akParent)` | dock wake | eb5f5ab44fce |
| ev-undock | SpaceshipReference.psc:409 | `Event OnShipUndock(bool abComplete, SpaceshipReference akUndocking, SpaceshipReference akParent)` | undock | eb5f5ab44fce |
| ev-ship-kill | SpaceshipReference.psc:405 | `Event OnKill(ObjectReference akVictim)` | a kill by the home ship (space kills, RT-20) | eb5f5ab44fce |
| ev-far-travel | SpaceshipReference.psc:357 | `Event OnShipFarTravel(Location aDepartureLocation, Location aArrivalLocation, int aState)` | extra trigger | eb5f5ab44fce |
| ev-teleport | ScriptObject.psc:441 | `Event OnPlayerTeleport()` | load door, fast travel, moveto | bf81de07056b |
| ev-fasttravel | ScriptObject.psc:429 | `Event OnPlayerFastTravel()` | extra trigger | bf81de07056b |
| ev-waitstart | ScriptObject.psc:445 | `Event OnPlayerWaitStart(float afWaitStartTime, float afDesiredWaitEndTime)` | wait (P-28) | bf81de07056b |
| ev-waitstop | ScriptObject.psc:449 | `Event OnPlayerWaitStop(bool abInterrupted)` | wait (P-28) | bf81de07056b |
| reg-remote | ScriptObject.psc:196 | `bool Function RegisterForRemoteEvent(ScriptObject akEventSource, ScriptEventName asEventName) native protected selfonly` | player and home-ship events from a quest script | bf81de07056b |
| unreg-remote | ScriptObject.psc:329 | `Function UnregisterForRemoteEvent(ScriptObject akEventSource, ScriptEventName asEventName) native protected selfonly` | drop the old ship | bf81de07056b |
| reg-teleport | ScriptObject.psc:178 | `Function RegisterForPlayerTeleport() native protected selfonly` | teleport events | bf81de07056b |
| reg-wait | ScriptObject.psc:181 | `Function RegisterForPlayerWait() native protected selfonly` | wait events | bf81de07056b |
| timer | ScriptObject.psc:242 | `Function StartTimer(float afInterval, int aiTimerID = 0) native protected selfonly` | debounce and fallback | bf81de07056b |
| timer-gt | ScriptObject.psc:246 | `Function StartTimerGameTime(float afInterval, int aiTimerID = 0) native protected selfonly` | game-time windows | bf81de07056b |
| home-get | Game.psc:486 | `SpaceshipReference Function GetPlayerHomeSpaceShip() native global` | home-ship check on load and wake | d3d37ad81a28 |
| home-set | Game.psc:483 | `bool Function TrySetPlayerHomeSpaceShip(ObjectReference akHomeShip) native global` | test: make a ship the home ship | d3d37ad81a28 |
| ship-add | Game.psc:13 | `Function AddPlayerOwnedShip(SpaceshipReference arRef) native global` | test: own a second ship | d3d37ad81a28 |
| fast-travel | Game.psc:34 | `Function FastTravel(ObjectReference akDestination) native global` | test: fast travel (the vanilla tram and lift use it) | d3d37ad81a28 |
| pass-time | Game.psc:393 | `Function PassTime(int aiHours) native global` | test: 1-hour wait | d3d37ad81a28 |
| save-name | Game.psc:453 | `Function RequestSaveByName(string asSaveName) native global DebugOnly` | test: the save the load trials load | d3d37ad81a28 |
| game-time | Utility.psc:21 | `float Function GetCurrentGameTime() native global` | universal days | 97d11e16b185 |
