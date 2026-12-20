ScriptName SkTr_Proto201_Harness extends Quest
{Dev-only test driver for WP-201 (quest lifecycle; leaf-wp-201.2). Never shipped: it lives in
tests/gates/WP-201/bor/proto/, not scripts/Source/, so tools/build.ps1 never compiles or packs it; its quest is in the
dev-only plugin SkTr_Proto_WP201.esm that only the WP-201 session enables. It plays the director and the watchdog.

On the first load of a session (coc start, startup bat) it waits for the player's 3D, then runs five blocks on the
test quests (script SkTr_Proto201_Life; each holds an alias, a timer, a remote registration and a scene):
  raw      Cycles x (Start, observe, Stop(), wait until stopped, observe twice) on SkTr_Proto201_Raw (no routine):
           what a plain Stop() leaves behind, and what the next Start() finds;
  routine  Cycles x the start routine on SkTr_Proto201_Routine: request, wait until stopped, Start() with its result
           checked, observe; then the watchdog asks for the cleanup stage (never Stop()), a ping once the cleanup
           stage has run (the handler guard must ignore it), and two observations once the quest has stopped;
  quick    QuickCycles x (Stop() then Start() at once) on SkTr_Proto201_Quick: is a Start() right after a Stop()
           refused? (after a refusal or a broken start the routine starts the quest properly again);
  pair     PairCycles x the routine on SkTr_Proto201_EncA and SkTr_Proto201_EncB in turn, the next started while the
           last one is still asked to clean up (the WP-201 fallback: two identical quests used in turn);
  forced   the three forced failures of RT-21 (hunter already held by the other encounter, no navmesh point, ship
           form None), each followed by observations of the skipped quest, then one normal start (no orphan).
A ping sets the next stage of SkTr_Proto201_Beacon; the harness itself is registered for Beacon.OnStageSet, so every
observation line carries ctl = how many pings reached the harness (the control: 1 means the ping was delivered).
It only logs facts; tools/gates/wp-201/check-session.mjs decides. The words of a failing check are never printed.
Lines (user log LogName, Debug.TraceUser, and the Papyrus log; <state> is SkTr_Proto201_Life.StateLine()):
  SKTR|H201|START when=<start>
  SKTR|H201|ready|p3d=<bool> waited=<s>
  SKTR|P201|req|tag=<t> k=<n> run=<token> hunter=<ref> ship=<form> anchor=<ref>
  SKTR|P201|cyc|tag=<t> k=<n> phase=start ok=<bool> waitedstop=<s> waitedready=<s> stage900done=<bool> noted=<bool> <state>
    (noted: the quest reported its setup for this request, NoteSetup/NoteInit, before StartTimeout)
  SKTR|P201|cyc|tag=<t> k=<n> phase=stop <state>
  SKTR|P201|cyc|tag=<t> k=<n> phase=cleanup waited=<s until the cleanup stage had run> <state>
  SKTR|P201|obs|tag=<t> k=<n> phase=<run|stopping|stopped0|stopped1|skip0|skip1|holder> ctl=<n> waited=<s> <state>
  SKTR|P201|quick|tag=Quick k=<n> stopping_before=<b> running_before=<b> stopped_before=<b> ok=<b> noted=<result|none> <state>
  SKTR|P201|forced|case=<holder|busy|navmesh|ship|after> tag=<t> ok=<bool> result=<noted result|none> qresult=<Result()>
  SKTR|DONE|H201|raw=<n> routine=<n> quick=<n> pair=<n> forced=<n> pings=<n> cycles=<n>
then, with QuitWhenDone, Debug.QuitGame (WP-205 P2).}

Quest Property Beacon Auto Const
Quest Property QRaw Auto Const
Quest Property QRoutine Auto Const
Quest Property QQuick Auto Const
Quest Property QEncA Auto Const
Quest Property QEncB Auto Const
Form Property Marker Auto Const
{vanilla XMarker STAT 00003B:Starfield.esm: the hunter stand-ins}
Form Property ShipStandIn Auto Const
{any non-None form: only its None case is tested (RT-21); no ship is placed}
String Property LogName = "SkTr_Harness201" Auto Const
Int Property Cycles = 50 Auto Const
Int Property QuickCycles = 20 Auto Const
Int Property PairCycles = 20 Auto Const
Int Property PingStages = 400 Auto Const
{Beacon stages 1 .. PingStages, one per ping}
Float Property PingWait = 0.5 Auto Const
Float Property SampleSeconds = 1.0 Auto Const
Float Property StopTimeout = 10.0 Auto Const
Float Property StartTimeout = 5.0 Auto Const
Bool Property QuitWhenDone = True Auto Const
Float Property ReadyTimeout = 300.0 Auto Const
Float Property SettleSeconds = 10.0 Auto Const

Int Property STAGE_CLEANUP = 900 AutoReadOnly
Int Property RUN_TIMER = 1 AutoReadOnly

Bool bRan = False
Int iCtl = 0
Int iPing = 0
Int iToken = 0
Int iCycles = 0
; the current start request (read by SkTr_Proto201_Life.Setup through the Req functions)
Int iReqRun = 0
ObjectReference rReqHunter = None
Form fReqShip = None
ObjectReference rReqAnchor = None
; what the test quests report back (SkTr_Proto201_Life calls NoteInit and NoteSetup)
Int iInitSeen = 0
Int iSetupRun = 0
String sSetupResult = ""

Function Line(String s)
	Debug.TraceUser(LogName, s)
	Debug.Trace("SkTr_Proto201_Harness " + s)
EndFunction

Int Function ReqRun()
	Return iReqRun
EndFunction

ObjectReference Function ReqHunter()
	Return rReqHunter
EndFunction

Form Function ReqShip()
	Return fReqShip
EndFunction

ObjectReference Function ReqAnchor()
	Return rReqAnchor
EndFunction

; Raw's OnQuestInit has finished its setup
Function NoteInit()
	iInitSeen += 1
EndFunction

; a routine quest's Setup() (or Skip()) has finished for the run token aiRun
Function NoteSetup(Int aiRun, String asResult)
	iSetupRun = aiRun
	sSetupResult = asResult
EndFunction

; the setup result the quest reported for the current request, or "none"
String Function NotedResult()
	If iSetupRun == iReqRun
		Return sSetupResult
	EndIf
	Return "none"
EndFunction

Event OnQuestInit()
	Debug.OpenUserLog(LogName)
	StartTimer(1.0, RUN_TIMER)
EndEvent

Event OnTimer(Int aiTimerID)
	If aiTimerID == RUN_TIMER
		Run()
	EndIf
EndEvent

; the control listener: every ping that is delivered reaches the harness once
Event Quest.OnStageSet(Quest akSender, Int auiStageID, Int auiItemID)
	iCtl += 1
EndEvent

Int Function Ping()
	If iPing >= PingStages
		Line("SKTR|P201|ping|exhausted=" + iPing)
		Return -1
	EndIf
	iPing += 1
	Int before = iCtl
	Beacon.SetStage(iPing)
	Utility.Wait(PingWait)
	Return iCtl - before
EndFunction

Float Function WaitStopped(Quest q)
	Float waited = 0.0
	While !q.IsStopped() && waited < StopTimeout
		Utility.Wait(0.1)
		waited += 0.1
	EndWhile
	Return waited
EndFunction

Function Obs(String asTag, Int k, String asPhase, Quest q, Int ctl, Float waited)
	SkTr_Proto201_Life L = q as SkTr_Proto201_Life
	Line("SKTR|P201|obs|tag=" + asTag + " k=" + k + " phase=" + asPhase + " ctl=" + ctl + " waited=" + waited + " " + L.StateLine())
EndFunction

Function SetRequest(String asTag, Int k, ObjectReference akHunter, Form akShip, ObjectReference akAnchor)
	iToken += 1
	iReqRun = iToken
	rReqHunter = akHunter
	fReqShip = akShip
	rReqAnchor = akAnchor
	Line("SKTR|P201|req|tag=" + asTag + " k=" + k + " run=" + iReqRun + " hunter=" + akHunter + " ship=" + akShip + " anchor=" + akAnchor)
EndFunction

; The start routine (director side): wait until the quest has stopped, Start() it, check the result, read the quest's
; own setup result. True only when the quest started and set itself up for this request.
Bool Function StartRoutine(String asTag, Int k, Quest q, ObjectReference akHunter, Form akShip, ObjectReference akAnchor)
	SkTr_Proto201_Life L = q as SkTr_Proto201_Life
	SetRequest(asTag, k, akHunter, akShip, akAnchor)
	Float waitedStop = 0.0
	If !q.IsStopped()
		waitedStop = WaitStopped(q)
	EndIf
	Bool ok = q.Start()
	Float waitedReady = 0.0
	While iSetupRun != iReqRun && waitedReady < StartTimeout
		Utility.Wait(0.1)
		waitedReady += 0.1
	EndWhile
	Line("SKTR|P201|cyc|tag=" + asTag + " k=" + k + " phase=start ok=" + ok + " waitedstop=" + waitedStop + " waitedready=" + waitedReady + " stage900done=" + q.GetStageDone(STAGE_CLEANUP) + " noted=" + (iSetupRun == iReqRun) + " " + L.StateLine())
	Return ok && iSetupRun == iReqRun && sSetupResult == "ok"
EndFunction

Function Run()
	If bRan
		Return
	EndIf
	bRan = True
	Line("SKTR|H201|START when=start")
	Actor p = Game.GetPlayer()
	Float waited = 0.0
	While !p.Is3DLoaded() && waited < ReadyTimeout
		Utility.Wait(0.5)
		waited += 0.5
	EndWhile
	Line("SKTR|H201|ready|p3d=" + p.Is3DLoaded() + " waited=" + waited)
	Utility.Wait(SettleSeconds)
	RegisterForRemoteEvent(Beacon, "OnStageSet")
	ObjectReference h1 = p.PlaceAtMe(Marker, 1, False, False, False)
	ObjectReference h2 = p.PlaceAtMe(Marker, 1, False, False, False)
	Int raw = RawBlock()
	Int routine = RoutineBlock("Routine", QRoutine, h1, p)
	Int quick = QuickBlock(h1, p)
	Int pair = PairBlock(h1, h2, p)
	Int forced = ForcedBlock(h1, p)
	h1.Delete()
	h2.Delete()
	Line("SKTR|DONE|H201|raw=" + raw + " routine=" + routine + " quick=" + quick + " pair=" + pair + " forced=" + forced + " pings=" + iPing + " cycles=" + Cycles)
	If QuitWhenDone
		Utility.Wait(2.0)
		Debug.QuitGame()
	EndIf
EndFunction

; raw: a plain Start() and Stop(), nothing else. Returns the number of cycles run.
Int Function RawBlock()
	SkTr_Proto201_Life L = QRaw as SkTr_Proto201_Life
	ObjectReference prev = None
	Int k = 1
	While k <= Cycles
		Int before = iInitSeen
		Bool ok = QRaw.Start()
		Float waitedReady = 0.0
		While iInitSeen == before && waitedReady < StartTimeout
			Utility.Wait(0.1)
			waitedReady += 0.1
		EndWhile
		Line("SKTR|P201|cyc|tag=Raw k=" + k + " phase=start ok=" + ok + " waitedstop=0.0 waitedready=" + waitedReady + " stage900done=False noted=" + (iInitSeen != before) + " " + L.StateLine())
		Utility.Wait(SampleSeconds)
		Int ctl = Ping()
		Obs("Raw", k, "run", QRaw, ctl, 0.0)
		If prev && prev != L.RawMarker()
			prev.Delete()
		EndIf
		QRaw.Stop()
		Line("SKTR|P201|cyc|tag=Raw k=" + k + " phase=stop " + L.StateLine())
		Float w = WaitStopped(QRaw)
		Obs("Raw", k, "stopped0", QRaw, 0, w)
		Utility.Wait(SampleSeconds)
		ctl = Ping()
		Obs("Raw", k, "stopped1", QRaw, ctl, w)
		prev = L.RawMarker()
		k += 1
	EndWhile
	If prev
		prev.Delete()
	EndIf
	Return k - 1
EndFunction

; routine: the full start routine and the watchdog's cleanup request. Returns the number of cycles run.
Int Function RoutineBlock(String asTag, Quest q, ObjectReference akHunter, ObjectReference akAnchor)
	Int k = 1
	While k <= Cycles
		StartRoutine(asTag, k, q, akHunter, ShipStandIn, akAnchor)
		Utility.Wait(SampleSeconds)
		Int ctl = Ping()
		Obs(asTag, k, "run", q, ctl, 0.0)
		q.SetStage(STAGE_CLEANUP)
		; the ping below must reach a quest whose cleanup stage has run (not one still running set up)
		SkTr_Proto201_Life L = q as SkTr_Proto201_Life
		Float waitedClean = 0.0
		While L.IsReady() && waitedClean < StartTimeout
			Utility.Wait(0.1)
			waitedClean += 0.1
		EndWhile
		Line("SKTR|P201|cyc|tag=" + asTag + " k=" + k + " phase=cleanup waited=" + waitedClean + " " + L.StateLine())
		ctl = Ping()
		Obs(asTag, k, "stopping", q, ctl, 0.0)
		Float w = WaitStopped(q)
		Obs(asTag, k, "stopped0", q, 0, w)
		Utility.Wait(SampleSeconds)
		ctl = Ping()
		Obs(asTag, k, "stopped1", q, ctl, w)
		k += 1
	EndWhile
	Return k - 1
EndFunction

; quick: Stop() then Start() at once. Returns the number of cycles run.
Int Function QuickBlock(ObjectReference akHunter, ObjectReference akAnchor)
	SkTr_Proto201_Life L = QQuick as SkTr_Proto201_Life
	StartRoutine("Quick", 0, QQuick, akHunter, ShipStandIn, akAnchor)
	Int k = 1
	While k <= QuickCycles
		SetRequest("Quick", k, akHunter, ShipStandIn, akAnchor)
		QQuick.Stop()
		Bool stoppingBefore = QQuick.IsStopping()
		Bool runningBefore = QQuick.IsRunning()
		Bool stoppedBefore = QQuick.IsStopped()
		Bool ok = QQuick.Start()
		Line("SKTR|P201|quick|tag=Quick k=" + k + " stopping_before=" + stoppingBefore + " running_before=" + runningBefore + " stopped_before=" + stoppedBefore + " ok=" + ok + " noted=" + NotedResult() + " " + L.StateLine())
		Utility.Wait(SampleSeconds)
		Obs("Quick", k, "after", QQuick, 0, 0.0)
		If !QQuick.IsRunning() || !L.IsReady() || L.RunToken() != iReqRun
			; the quick start did not give a running, set-up quest for this request: clean up and start it properly
			If QQuick.IsRunning()
				QQuick.SetStage(STAGE_CLEANUP)
			EndIf
			StartRoutine("Quick", k, QQuick, akHunter, ShipStandIn, akAnchor)
		EndIf
		k += 1
	EndWhile
	QQuick.SetStage(STAGE_CLEANUP)
	WaitStopped(QQuick)
	Obs("Quick", k, "end", QQuick, 0, 0.0)
	Return k - 1
EndFunction

; pair: EncA and EncB in turn; the next one starts while the last one is still asked to clean up.
Int Function PairBlock(ObjectReference akHunterA, ObjectReference akHunterB, ObjectReference akAnchor)
	Int j = 1
	While j <= PairCycles
		Quest cur = QEncA
		Quest prev = QEncB
		String tag = "PairA"
		ObjectReference hunter = akHunterA
		If j % 2 == 0
			cur = QEncB
			prev = QEncA
			tag = "PairB"
			hunter = akHunterB
		EndIf
		If j > 1
			prev.SetStage(STAGE_CLEANUP)
		EndIf
		StartRoutine(tag, j, cur, hunter, ShipStandIn, akAnchor)
		Utility.Wait(SampleSeconds)
		Int ctl = Ping()
		Obs(tag, j, "run", cur, ctl, 0.0)
		j += 1
	EndWhile
	QEncA.SetStage(STAGE_CLEANUP)
	QEncB.SetStage(STAGE_CLEANUP)
	Float wa = WaitStopped(QEncA)
	Float wb = WaitStopped(QEncB)
	Obs("PairA", j, "end", QEncA, 0, wa)
	Obs("PairB", j, "end", QEncB, 0, wb)
	Return j - 1
EndFunction

; forced failures (RT-21): each must end in a clean skip with no orphan quest. Returns the number of cases run.
Int Function ForcedBlock(ObjectReference akHunter, ObjectReference akAnchor)
	SkTr_Proto201_Life A = QEncA as SkTr_Proto201_Life
	SkTr_Proto201_Life B = QEncB as SkTr_Proto201_Life
	; busy: EncA holds the hunter, EncB is asked for the same hunter
	Bool okA = StartRoutine("ForcedA", 1, QEncA, akHunter, ShipStandIn, akAnchor)
	Line("SKTR|P201|forced|case=holder tag=EncA ok=" + okA + " result=" + NotedResult() + " qresult=" + A.Result())
	Bool okB = StartRoutine("ForcedB", 1, QEncB, akHunter, ShipStandIn, akAnchor)
	Line("SKTR|P201|forced|case=busy tag=EncB ok=" + okB + " result=" + NotedResult() + " qresult=" + B.Result())
	Forced("busy", "ForcedB", QEncB)
	Int ctl = Ping()
	Obs("ForcedA", 1, "holder", QEncA, ctl, 0.0)
	QEncA.SetStage(STAGE_CLEANUP)
	WaitStopped(QEncA)
	; no navmesh point: the director found no spawn anchor
	Bool ok2 = StartRoutine("ForcedA", 2, QEncA, akHunter, ShipStandIn, None)
	Line("SKTR|P201|forced|case=navmesh tag=EncA ok=" + ok2 + " result=" + NotedResult() + " qresult=" + A.Result())
	Forced("navmesh", "ForcedA", QEncA)
	; ship form None
	Bool ok3 = StartRoutine("ForcedA", 3, QEncA, akHunter, None, akAnchor)
	Line("SKTR|P201|forced|case=ship tag=EncA ok=" + ok3 + " result=" + NotedResult() + " qresult=" + A.Result())
	Forced("ship", "ForcedA", QEncA)
	; no orphan: a normal start of the same quest works after the three skips
	Bool ok4 = StartRoutine("ForcedA", 4, QEncA, akHunter, ShipStandIn, akAnchor)
	Line("SKTR|P201|forced|case=after tag=EncA ok=" + ok4 + " result=" + NotedResult() + " qresult=" + A.Result())
	Utility.Wait(SampleSeconds)
	ctl = Ping()
	Obs("ForcedA", 4, "run", QEncA, ctl, 0.0)
	QEncA.SetStage(STAGE_CLEANUP)
	Float w = WaitStopped(QEncA)
	Obs("ForcedA", 4, "stopped0", QEncA, 0, w)
	Return 4
EndFunction

; the observations of a skipped start: once it has stopped, and after a ping
Function Forced(String asCase, String asTag, Quest q)
	Int k = 1
	If asCase == "navmesh"
		k = 2
	ElseIf asCase == "ship"
		k = 3
	EndIf
	Float w = WaitStopped(q)
	Obs(asTag, k, "skip0", q, 0, w)
	Utility.Wait(SampleSeconds)
	Int ctl = Ping()
	Obs(asTag, k, "skip1", q, ctl, w)
EndFunction
