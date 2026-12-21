ScriptName SkTr_Proto201_Life extends Quest
{Dev-only test quest script for WP-201 (quest lifecycle; leaf-wp-201.2). Never shipped: it lives in
tests/gates/WP-201/bor/proto/, not scripts/Source/, so tools/build.ps1 never compiles or packs it; its quests are in the
dev-only plugin SkTr_Proto_WP201.esm (records generator, config in this folder) that only the WP-201 session enables.

Every test quest holds the four things the WP-201 question names: a reference alias (ID 0, Hold), a repeating
real-time timer (the tick), a remote registration (Beacon.OnStageSet; the harness sets a new Beacon stage for each ping)
and a scene (a timer-only scene of the quest, written by the generator with allowSceneProbe).

Two modes (property Routine):
  Raw (Routine = False): the naive pattern. OnQuestInit sets up (alias, timer, registration, scene) and nothing ever
    cleans up: no startup or shutdown stage, no guard in any handler. The harness stops it with Stop() and records what
    is left behind; OnQuestInit first logs what it finds from the previous run (the variables, the alias).
  Routine (Routine = True): the start routine of F-30 (audit P-20, RT-05, RT-21):
    - the director (the harness) starts the quest with script Start() and checks the result;
    - stage 0 (RunOnStart) calls OnStartup(): ResetState() is the first call and sets every variable, then Setup()
      reads the director's request (run token, hunter, ship form, spawn anchor), checks it (forced failures: hunter
      already held by the other encounter quest, no navmesh point, ship form None) and either arms everything or asks
      for the cleanup stage (a clean skip; the director reads Result());
    - stage 900 (cleanup) is the only thing the watchdog asks for; it calls Stop();
    - stage 1000 (RunOnStop) calls OnShutdown(): cancels every timer ID this run started, unregisters every event,
      stops the scene, clears the aliases and deletes the spawn marker;
    - every timer and event handler returns at once unless the quest is running, set up, and the timer ID equals this
      run's token (the run counter).
It only logs facts; tools/gates/wp-201/check-session.mjs decides. The words of a failing check are never printed
(tools/pc/sktr_game.py treats them as a harness failure). Lines (user log LogName, Debug.TraceUser, and the Papyrus log):
  SKTR|P201|init|tag=<t> seen_run=<n> seen_stamp=<s> seen_ready=<b> seen_ticks=<n> seen_pings=<n> seen_hold=<ref> inits=<n>
  SKTR|P201|reset|tag=<t> seen_run=<n> seen_stamp=<s> seen_ready=<b> seen_ticks=<n> seen_pings=<n> seen_hold=<ref> seen_scene=<b> startups=<n>
  SKTR|P201|setup|tag=<t> run=<n> result=<ok|busy|navmesh|ship|hunter> hold=<ref> spot=<ref>
  SKTR|P201|cleanup|tag=<t> run=<n>
  SKTR|P201|shutdown|tag=<t> run=<n> shutdowns=<n>
  SKTR|P201|stale|tag=<t> what=<timer|ping> id=<n> run=<n> running=<b> ready=<b>}

Quest Property Beacon Auto Const
{the quest whose OnStageSet this quest registers for (the remote registration)}
Quest Property Director Auto Const
{the harness quest (SkTr_Proto201_Harness): it holds the start request and is told when a setup is done}
Scene Property TheScene Auto Const
{this quest's timer-only scene}
Form Property Marker Auto Const
{vanilla XMarker STAT 00003B:Starfield.esm: Raw's alias marker, the Routine's spawn marker}
Bool Property Routine = False Auto Const
String Property Tag = "" Auto Const
String Property LogName = "SkTr_Harness201" Auto Const
Quest Property Other Auto Const
{the other encounter quest of a pair (EncA <-> EncB): a hunter it holds is busy}
Float Property TickSeconds = 0.25 Auto Const

Int Property STAGE_CLEANUP = 900 AutoReadOnly
Int Property TICK_RAW = 7 AutoReadOnly
; bor b23 (PROVEN): Scene.Start() inside the startup stage fails with "its parent quest was not running".
; The scene starts from this timer once IsRunning() is true. bor b23: a timer started with id -201 arrived as id 0, so the id is positive and above every run token.
Int Property SCENE_START = 900201 AutoReadOnly
Float Property SceneStartSeconds = 0.1 Auto Const
Int Property SceneStartTries = 50 AutoReadOnly
Int Property ALIAS_HOLD = 0 AutoReadOnly
Int Property ALIAS_SPOT = 1 AutoReadOnly

; run state (ResetState sets every one of these)
Int iRun = 0
Int iSceneTries = 0
String sStamp = ""
Bool bReady = False
Int iTicks = 0
Int iStale = 0
Int iPings = 0
Int iIgnored = 0
String sResult = ""
ObjectReference rSpot = None
; diagnostics: never reset by ResetState, so a value that drops to 0 shows the engine wiped the script's variables
Int iInits = 0
Int iStartups = 0
Int iShutdowns = 0

Function Line(String s)
	Debug.TraceUser(LogName, s)
	Debug.Trace("SkTr_Proto201_Life " + s)
EndFunction

ReferenceAlias Function HoldAlias()
	Return GetAlias(ALIAS_HOLD) as ReferenceAlias
EndFunction

ReferenceAlias Function SpotAlias()
	Return GetAlias(ALIAS_SPOT) as ReferenceAlias
EndFunction

ObjectReference Function HoldRef()
	ReferenceAlias a = HoldAlias()
	If a
		Return a.GetReference()
	EndIf
	Return None
EndFunction

ObjectReference Function SpotRef()
	ReferenceAlias a = SpotAlias()
	If a
		Return a.GetReference()
	EndIf
	Return None
EndFunction

Bool Function ScenePlaying()
	If TheScene
		Return TheScene.IsPlaying()
	EndIf
	Return False
EndFunction

; ---------------------------------------------------------------- read by the harness
String Function Result()
	Return sResult
EndFunction

Bool Function IsReady()
	Return bReady
EndFunction

Int Function RunToken()
	Return iRun
EndFunction

; Raw only: the harness deletes the marker of an earlier run once the next run has been observed.
ObjectReference Function RawMarker()
	Return rSpot
EndFunction

String Function StateLine()
	Return "run=" + iRun + " stamp=" + sStamp + " ready=" + bReady + " ticks=" + iTicks + " stale=" + iStale + " pings=" + iPings + " ignored=" + iIgnored + " hold=" + HoldRef() + " spot=" + SpotRef() + " scene=" + ScenePlaying() + " running=" + IsRunning() + " stopping=" + IsStopping() + " stopped=" + IsStopped() + " inits=" + iInits + " startups=" + iStartups + " shutdowns=" + iShutdowns + " result=" + sResult
EndFunction

; ---------------------------------------------------------------- Raw: set up in OnQuestInit, never cleaned up
Event OnQuestInit()
	iInits += 1
	Line("SKTR|P201|init|tag=" + Tag + " seen_run=" + iRun + " seen_stamp=" + sStamp + " seen_ready=" + bReady + " seen_ticks=" + iTicks + " seen_pings=" + iPings + " seen_hold=" + HoldRef() + " inits=" + iInits)
	If Routine
		Return
	EndIf
	iRun += 1
	sStamp = "r" + iRun
	ObjectReference m = Game.GetPlayer().PlaceAtMe(Marker, 1, False, False, False)
	rSpot = m
	HoldAlias().ForceRefTo(m)
	RegisterForRemoteEvent(Beacon, "OnStageSet")
	StartTimer(TickSeconds, TICK_RAW)
	TheScene.Start()
	sResult = "ok"
	bReady = True
	Line("SKTR|P201|setup|tag=" + Tag + " run=" + iRun + " result=" + sResult + " hold=" + HoldRef() + " spot=None")
	(Director as SkTr_Proto201_Harness).NoteInit()
EndEvent

; ---------------------------------------------------------------- Routine: the stage fragments call these
Function OnStartup()
	iStartups += 1
	ResetState()
	Setup()
EndFunction

; Sets every run variable. Logs first what the previous run left in them (the behaviour table reads it).
Function ResetState()
	Line("SKTR|P201|reset|tag=" + Tag + " seen_run=" + iRun + " seen_stamp=" + sStamp + " seen_ready=" + bReady + " seen_ticks=" + iTicks + " seen_pings=" + iPings + " seen_hold=" + HoldRef() + " seen_scene=" + ScenePlaying() + " startups=" + iStartups)
	iRun = 0
	sStamp = ""
	bReady = False
	iTicks = 0
	iStale = 0
	iPings = 0
	iIgnored = 0
	sResult = ""
	rSpot = None
EndFunction

Function Setup()
	SkTr_Proto201_Harness d = Director as SkTr_Proto201_Harness
	iRun = d.ReqRun()
	ObjectReference hunter = d.ReqHunter()
	Form ship = d.ReqShip()
	ObjectReference anchor = d.ReqAnchor()
	; the checks come before anything is placed or armed, so a skip leaves nothing behind
	If hunter == None
		Skip("hunter")
		Return
	EndIf
	If Other
		SkTr_Proto201_Life o = Other as SkTr_Proto201_Life
		If Other.IsRunning() && o.HoldRef() == hunter
			Skip("busy")
			Return
		EndIf
	EndIf
	If anchor == None
		Skip("navmesh")
		Return
	EndIf
	If ship == None
		Skip("ship")
		Return
	EndIf
	HoldAlias().ForceRefTo(hunter)
	ObjectReference spot = anchor.PlaceAtMe(Marker, 1, False, False, False)
	spot.MoveToNearestNavmeshLocation()
	rSpot = spot
	SpotAlias().ForceRefTo(spot)
	RegisterForRemoteEvent(Beacon, "OnStageSet")
	StartTimer(TickSeconds, iRun)
	iSceneTries = 0
	StartTimer(SceneStartSeconds, SCENE_START)
	sStamp = "r" + iRun
	sResult = "ok"
	bReady = True
	Line("SKTR|P201|setup|tag=" + Tag + " run=" + iRun + " result=ok hold=" + HoldRef() + " spot=" + SpotRef())
	d.NoteSetup(iRun, sResult)
EndFunction

; A request that cannot run: record why and ask for the cleanup stage (the quest stops itself; the director reads Result()).
Function Skip(String asReason)
	sResult = asReason
	bReady = False
	Line("SKTR|P201|setup|tag=" + Tag + " run=" + iRun + " result=" + asReason + " hold=" + HoldRef() + " spot=" + SpotRef())
	(Director as SkTr_Proto201_Harness).NoteSetup(iRun, asReason)
	SetStage(STAGE_CLEANUP)
EndFunction

; Stage 900: the only thing the watchdog asks for.
Function OnCleanup()
	bReady = False
	Line("SKTR|P201|cleanup|tag=" + Tag + " run=" + iRun)
	Stop()
EndFunction

; Stage 1000 (RunOnStop): cancel every timer, unregister every event, stop the scene, clear the aliases, delete what we placed.
Function OnShutdown()
	bReady = False
	CancelTimer(iRun)
	CancelTimer(TICK_RAW)
	CancelTimer(SCENE_START)
	UnregisterForRemoteEvent(Beacon, "OnStageSet")
	UnregisterForAllEvents()
	If TheScene && TheScene.IsPlaying()
		TheScene.Stop()
	EndIf
	HoldAlias().Clear()
	SpotAlias().Clear()
	If rSpot
		rSpot.Delete()
		rSpot = None
	EndIf
	iShutdowns += 1
	Line("SKTR|P201|shutdown|tag=" + Tag + " run=" + iRun + " shutdowns=" + iShutdowns)
EndFunction

Function StartSceneWhenRunning()
	If IsStopping() || IsStopped() || (Routine && !bReady)
		Return
	EndIf
	If !IsRunning()
		iSceneTries += 1
		If iSceneTries < SceneStartTries
			StartTimer(SceneStartSeconds, SCENE_START)
		Else
			Line("SKTR|P201|scenewait|tag=" + Tag + " run=" + iRun + " tries=" + iSceneTries + " result=gaveup")
		EndIf
		Return
	EndIf
	If !TheScene.IsPlaying()
		TheScene.Start()
	EndIf
EndFunction

; ---------------------------------------------------------------- handlers
Event OnTimer(Int aiTimerID)
	If aiTimerID == SCENE_START
		StartSceneWhenRunning()
		Return
	EndIf
	If !Routine
		iTicks += 1
		StartTimer(TickSeconds, TICK_RAW)
		Return
	EndIf
	If !IsRunning() || !bReady || aiTimerID != iRun
		iStale += 1
		Line("SKTR|P201|stale|tag=" + Tag + " what=timer id=" + aiTimerID + " run=" + iRun + " running=" + IsRunning() + " ready=" + bReady)
		Return
	EndIf
	iTicks += 1
	StartTimer(TickSeconds, iRun)
EndEvent

Event Quest.OnStageSet(Quest akSender, Int auiStageID, Int auiItemID)
	If !Routine
		iPings += 1
		Return
	EndIf
	If !IsRunning() || !bReady
		iIgnored += 1
		Return
	EndIf
	iPings += 1
EndEvent
