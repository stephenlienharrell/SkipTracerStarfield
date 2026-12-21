# Engine calls the WP-005 and WP-006 drafts use, with their vanilla declarations

Every engine function, event and statement form the drafts in `scripts/Source/SkTr/` use, cited to the public vanilla script mirror `rux616/modding-sf1-scripts-vanilla` (README: Creation Kit and Starfield 1.16.244.0, Papyrus Compiler 4.7.0.5), commit `35607bebe68411be3ac9e962df0254244490470d`, folder `Scripts/Source/`. Only the one declaration line of each is quoted, to show the signature; no vanilla source is kept in the repo. Read 2026-12-09 by the cloud prep (branch `prep-b1-papyrus`).

Gates: `node tools/gates/wp-005/check-engine-calls.mjs` (offline: every call the drafts make is in this table and its argument count fits the declaration) and `... --network` (cloud only: each declaration line is in the cited file at the pinned commit). A declaration proves the signature exists; it does not prove runtime behaviour. Behaviour the drafts rely on that no source proves is listed in docs/parts/WP-005/records.md and docs/parts/WP-006/records.md under "Open points".

| Call | Vanilla file | Line | Declaration | Min args | Max args | Used for |
|---|---|---|---|---|---|---|
| Trace | Debug.psc | 100 | `Function Trace(string asTextToPrint, int aiSeverity = 0) native global` | 1 | 2 | SkTr:Log only; severity left at 0 |
| GetPlayer | Game.psc | 239 | `Actor Function GetPlayer() native global` | 0 | 0 | remote registration, audit and probe origin |
| GetPlayerHomeSpaceShip | Game.psc | 486 | `SpaceshipReference Function GetPlayerHomeSpaceShip() native global` | 0 | 0 | Core waits for the home ship before init (E-01) |
| GetFormFromFile | Game.psc | 214 | `Form Function GetFormFromFile(int aiFormID, string asFilename) native global` | 2 | 2 | SkTr:Debug.Run finds SkTr_Debug (debug-only exception, records.md WP-006 §7) |
| GetCurrentGameTime | Utility.psc | 21 | `float Function GetCurrentGameTime() native global` | 0 | 0 | game_days in the dump |
| GetCurrentRealTime | Utility.psc | 26 | `float Function GetCurrentRealTime() native global` | 0 | 0 | heartbeat lateness, sequence settle check |
| IntToHex | Utility.psc | 32 | `String Function IntToHex(int IntID) global native` | 1 | 1 | probe and dump-refs FormIDs |
| StartTimer | ScriptObject.psc | 242 | `Function StartTimer(float afInterval, int aiTimerID = 0) native protected selfonly` | 1 | 2 | init retry, sequences, heartbeat, fallback restart |
| CancelTimer | ScriptObject.psc | 22 | `Function CancelTimer(int aiTimerID = 0) native protected selfonly` | 0 | 1 | shutdown, heartbeat off |
| RegisterForRemoteEvent | ScriptObject.psc | 196 | `bool Function RegisterForRemoteEvent(ScriptObject akEventSource, ScriptEventName asEventName) native protected selfonly` | 2 | 2 | Core: the player's OnPlayerLoadGame, result checked and retried |
| OnTimer | ScriptObject.psc | 458 | `Event OnTimer(int aiTimerID)` | 1 | 1 | event handler |
| OnQuestInit | Quest.psc | 252 | `Event OnQuestInit()` | 0 | 0 | event handler: Core's one-time setup; SkTr_DebugCmd's ready line |
| OnPlayerLoadGame | Actor.psc | 1035 | `Event OnPlayerLoadGame()` | 0 | 0 | event declared on Actor; handled remotely as Actor.OnPlayerLoadGame(Actor akSender) |
| Actor.OnHomeShipSet | SQ_PlayerShipScript.psc | 783 | `Event Actor.OnHomeShipSet(Actor akSource, SpaceshipReference akShip, SpaceshipReference akPrevious)` | 0 | 9 | form of a remote Actor event handler on a Quest script (sender first), which Core's handler follows |
| IsRunning | Quest.psc | 164 | `bool Function IsRunning() native` | 0 | 0 | manager Init, audit, test quest count |
| IsStopped | Quest.psc | 176 | `bool Function IsStopped() native` | 0 | 0 | fallback quest restart |
| Start | Quest.psc | 227 | `bool Function Start() native` | 0 | 0 | manager Init (quest not running), fallback restart |
| Stop | Quest.psc | 238 | `Function Stop() native` | 0 | 0 | fallback restart |
| GetValue | GlobalVariable.psc | 4 | `float Function GetValue() native` | 0 | 0 | settings multipliers |
| GetValueInt | GlobalVariable.psc | 10 | `int Function GetValueInt()` | 0 | 0 | every global read |
| SetValueInt | GlobalVariable.psc | 15 | `Function SetValueInt(int aiNewValue)` | 1 | 1 | layer flags (dbg flag), SkTr_G_DebugSay |
| SetValue | GlobalVariable.psc | 7 | `Function SetValue(float afNewValue) native` | 1 | 1 | WP-006 dbg wait: SkTr:Test:Sequences.TopUpGameHour adds to the vanilla GameHour global (WP-205 P2d) |
| Wait | Utility.psc | 59 | `Function Wait(float afSeconds) native global` | 1 | 1 | WP-006 dbg wait: SkTr:Test:Sequences.TopUpGameHour waits once (0.5 s) for a GameHour change to show; only in SkTr:Test (PAP-WAIT), from the timer event (FH-9) |
| Show | Message.psc | 5 | `int Function Show(float afArg1 = 0.0, float afArg2 = 0.0, float afArg3 = 0.0, float afArg4 = 0.0, float afArg5 = 0.0, float afArg6 = 0.0, float afArg7 = 0.0, float afArg8 = 0.0, float afArg9 = 0.0) native` | 0 | 9 | debug Message on load, version-mismatch Message |
| GetFormID | Form.psc | 4 | `Int Function GetFormID() native` | 0 | 0 | probe, dump-refs |
| PlaceAtMe | ObjectReference.psc | 841 | `ObjectReference Function PlaceAtMe(Form akFormToPlace, int aiCount = 1, bool abForcePersist = false, bool abInitiallyDisabled = false, bool abDeleteWhenAble = true, float[] akOffsetValues = none, Alias akAliasToFill = None, bool abSnapOffsetToNavmesh = true) native` | 1 | 8 | probe marker, audit control probe (never persistent, delete when able: E-10) |
| Delete | ObjectReference.psc | 299 | `Function Delete() native` | 0 | 0 | probe and audit probes |
| FindAllReferencesWithKeyword | ObjectReference.psc | 344 | `ObjectReference[] Function FindAllReferencesWithKeyword(Form akKeywordOrList, float afRadius) native` | 2 | 2 | dbg audit (the find-by-keyword call plan/03 §8.1 asked WP-006 to confirm in the 1.16.244 sources) |
| GetBaseObject | ObjectReference.psc | 390 | `Form Function GetBaseObject() native` | 0 | 0 | audit-clear picks the control probes |
| GetReference | ReferenceAlias.psc | 11 | `ObjectReference Function GetReference() native` | 0 | 0 | audit counts filled encounter aliases |
| Guard | DefaultMultiStateActivator.psc | 51 | `Guard SetAnimationStateGuard` | 0 | 0 | statement form: declare a data guard |
| LockGuard | SQ_ParentScript.psc | 478 | `LockGuard discoverMatchingTraitsBusy` | 0 | 0 | statement form (closed by EndLockGuard) |
| TryLockGuard | SQ_ParentScript.psc | 1502 | `TryLockGuard ShipCriticalHitGuard` | 0 | 0 | statement form (closed by EndTryLockGuard); vanilla comment: skipped if the guard is locked |
| OnTerminalMenuItemRun | ObjectReference.psc | 1790 | `Event OnTerminalMenuItemRun(int auiMenuItemID, TerminalMenu akTerminalBase, ObjectReference akTerminalRef)` | 3 | 3 | WP-006: SkTr:Debug handles the placed debug terminal's item runs remotely as ObjectReference.OnTerminalMenuItemRun(ObjectReference akSender, ...) (vanilla ShipTerminalScript.psc:17 handles it on the ref itself); read 2026-12-10 by WP-006 |
| PassTime | Game.psc | 393 | `Function PassTime(int aiHours) native global` | 1 | 1 | WP-006: `dbg wait <hours>` from SkTr_Debug's timer event (plan/03 §8.1, FH-12); read 2026-12-10 by WP-006 |
| UnregisterForRemoteEvent | ScriptObject.psc | 329 | `Function UnregisterForRemoteEvent(ScriptObject akEventSource, ScriptEventName asEventName) native protected selfonly` | 2 | 2 | WP-006: SkTr:Debug drops the terminal registration on shutdown; read 2026-12-10 by WP-006 |
| GetAlias | Quest.psc | 118 | `Alias Function GetAlias(int aiAliasID) native` | 1 | 1 | WP-044 `SkTr:Encounters:GruntSlots`; row added 2026-12-20 at the WP-006 integration (read from the pinned mirror): slot alias by ID |
| HasKeyword | Form.psc | 16 | `bool Function HasKeyword(Keyword akKeyword) native` | 1 | 1 | WP-044 `SkTr:Encounters:GruntSlots`; row added 2026-12-20 at the WP-006 integration (read from the pinned mirror): refuses a grunt template without SkTr_KW_Spawned (P-29) |
| PlaceActorAtMe | ObjectReference.psc | 863 | `Actor Function PlaceActorAtMe(ActorBase akActorToPlace, int aiLevelMod = 4, Location akEncLoc = None, bool abForcePersist = false, bool abInitiallyDisabled = false, bool abDeleteWhenAble = true, float[] akOffsetValues = none, bool abSnapOffsetToNavmesh = true) native` | 1 | 8 | WP-044 `SkTr:Encounters:GruntSlots`; row added 2026-12-20 at the WP-006 integration (read from the pinned mirror): one grunt per slot: not persistent, initially disabled, delete-when-able (F-22, D24) |
| SetOutfit | Actor.psc | 624 | `Function SetOutfit( Outfit akOutfit, bool abSleepOutfit = false ) native` | 1 | 2 | WP-044 `SkTr:Encounters:GruntSlots`; row added 2026-12-20 at the WP-006 integration (read from the pinned mirror): pool suit as default and space outfit |
| ForceRefTo | ReferenceAlias.psc | 14 | `Function ForceRefTo(ObjectReference akNewRef) native` | 1 | 1 | WP-044 `SkTr:Encounters:GruntSlots`; row added 2026-12-20 at the WP-006 integration (read from the pinned mirror): fills the slot alias |
| Enable | ObjectReference.psc | 325 | `bool Function Enable(bool abFadeIn = false) native` | 0 | 1 | WP-044 `SkTr:Encounters:GruntSlots`; row added 2026-12-20 at the WP-006 integration (read from the pinned mirror): shows the grunt after its slot is filled |
| Clear | ReferenceAlias.psc | 8 | `Function Clear() native` | 0 | 0 | WP-044 `SkTr:Encounters:GruntSlots`; row added 2026-12-20 at the WP-006 integration (read from the pinned mirror): empties a slot alias |
| IsDead | Actor.psc | 338 | `bool Function IsDead() native` | 0 | 0 | WP-044 `SkTr:Encounters:GruntSlots`; row added 2026-12-20 at the WP-006 integration (read from the pinned mirror): a dead grunt is left to the engine (P-21) |
| Disable | ObjectReference.psc | 302 | `Function Disable(bool abFadeOut = false) native` | 0 | 1 | WP-044 `SkTr:Encounters:GruntSlots`; row added 2026-12-20 at the WP-006 integration (read from the pinned mirror): cleanup of a living grunt |
| IsDisabled | ObjectReference.psc | 729 | `bool Function IsDisabled() native` | 0 | 0 | WP-044 `SkTr:Encounters:GruntSlots`; row added 2026-12-20 at the WP-006 integration (read from the pinned mirror): cleanup read-back |
| IsDeleted | ObjectReference.psc | 723 | `bool Function IsDeleted() native` | 0 | 0 | WP-044 `SkTr:Encounters:GruntSlots`; row added 2026-12-20 at the WP-006 integration (read from the pinned mirror): cleanup read-back |
| XMarker | ObjectReference.psc | 1582 | `Form XMarker = Game.GetFormFromFile(0x0000003B, "Starfield.esm")` | 0 | 0 | source of the Starfield.esm 0000003B fill for SkTr_ProbeMarker |

Language features used without a citation row: `Scriptname ... extends`, `Property ... Auto Const [Mandatory]`, `AutoReadOnly`, `Hidden`, `Global` functions, casts with `as`, arrays (`new T[n]`, `.Length`), `While`, string concatenation and comparison (Papyrus compares strings without case), hex literals (vanilla `0x0000003B` above).
