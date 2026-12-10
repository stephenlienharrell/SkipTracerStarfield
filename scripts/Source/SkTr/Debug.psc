Scriptname SkTr:Debug extends SkTr:Core:ManagerQuest
{SkTr_Debug: the debug backend (F-02; MASTER-PLAN §2.6; plan/03 §8.1; WP-006). Game start, inert unless debug mode.
Entry points, all through one code path, RunVerb():
- console:   cgf "SkTr:Debug.Run" "<verb>" "<arg1>" "<arg2>" "<arg3>"   (global function Run)
- terminal:  the SkTr_TMLM_Debug fragments call RunTerminalItem(<code>) (one call each); arguments come from SkTr_G_DbgArg1..3
- fallback:  set SkTr_G_DbgArg1 to <n> ... then setstage SkTr_DebugCmd <code * 10> (SkTr:Test:DebugCmd calls RunCode)
Every verb refuses, changes nothing and logs one SKTR|DBG|refused line unless SkTr_G_DebugMode is 1 (P-01, TP-35).
Verbs whose system is not built yet log SKTR|DBG|<verb>|stub|owner=<quest>; the owning WP fills its DebugCommand().
Only this script, the SkTr:Test helpers and the two debug fragment sets may refer to SkTr:Debug or SkTr_DebugCmd (lint).}

SkTr:CoreQuest Property Core Auto Const Mandatory
SkTr:Settings Property Settings Auto Const Mandatory
SkTr:LedgerQuest Property Ledger Auto Const Mandatory
SkTr:MemoryQuest Property Memory Auto Const Mandatory
SkTr:RosterQuest Property Roster Auto Const Mandatory
SkTr:SidesQuest Property Sides Auto Const Mandatory
SkTr:DirectorQuest Property Director Auto Const Mandatory
GlobalVariable Property SkTr_G_DebugMode Auto Const Mandatory

; Filled in the WP-006 CK session (the WP-005 session creates SkTr_Debug with the fills above), so not Mandatory: until
; then each verb that needs one of these logs SKTR|DBG|<verb>|failed|not_built instead of erroring.
SkTr:Test:Audit Property Audit Auto Const
SkTr:Test:Sequences Property Sequences Auto Const
SkTr:Test:SayTable Property SayTable Auto Const
GlobalVariable Property SkTr_G_DbgArg1 Auto Const
GlobalVariable Property SkTr_G_DbgArg2 Auto Const
GlobalVariable Property SkTr_G_DbgArg3 Auto Const
Quest Property SkTr_DebugCmd Auto Const
Form Property SkTr_ProbeMarker Auto Const
; SkTr_Test_* quests; empty in M0, each test quest's WP adds itself (count goes to test_quests_running in the dump).
Quest[] Property TestQuests Auto Const

Int Property TIMER_SEQ = 11 AutoReadOnly
Int Property TIMER_HB = 12 AutoReadOnly
Int Property TIMER_CMD = 13 AutoReadOnly
Int Property SEQ_MAX_RETRIES = 20 AutoReadOnly
Float Property HB_INTERVAL = 1.0 AutoReadOnly
Float Property CMD_POLL = 0.25 AutoReadOnly
Int Property CMD_MAX_POLLS = 40 AutoReadOnly

; TryLockGuard for anything a menu or terminal calls (§2.4 rule d); the guard covers only these flags (rule a).
Guard VerbGuard ProtectsFunctionLogic

Bool bVerbBusy = False
Int iDumpSeq = 0
String sSeqName = ""
Int iSeqStep = 0
Int iSeqLen = 0
Int iSeqRetries = 0
Bool bHeartbeat = False
Float fHbDue = 0.0
Int iCmdPolls = 0
Bool bCmdStopping = False

; ---------------------------------------------------------------- console entry (cgf)

; cgf "SkTr:Debug.Run" "<verb>" "<arg1>" "<arg2>" "<arg3>"   [Unverified-SF: cgf; WP-008 proves it on SkTrProto:Echo.Run]
; A global function has no properties, so this one finds the SkTr_Debug quest by its local ID. This is the only lookup of
; one of our own forms by ID in the mod (an exception to F-01's rule, confined to the debug path; see
; docs/parts/WP-006/records.md "Open points").
Function Run(String asVerb, String asArg1 = "", String asArg2 = "", String asArg3 = "") Global
	SkTr:Debug dq = Game.GetFormFromFile(DebugQuestLocalID(), "SkipTracer.esm") as SkTr:Debug
	If dq == None
		SkTr:Log.NoDebugQuest(asVerb)
		Return
	EndIf
	dq.RunVerb(asVerb, asArg1, asArg2, asArg3)
EndFunction

; The local FormID of SkTr_Debug (medium master local ID, E-12): records as code give it for good in
; plugin/records/formids.lock.json (WP-005 block 000800-0009FF); tools/gates/wp-005/check-records.mjs keeps this literal
; equal to the lock. 0x0000 would never be a valid local ID (an unfilled build logs ...|failed|no_debug_quest).
Int Function DebugQuestLocalID() Global
	Return 0x080A
EndFunction

; ---------------------------------------------------------------- the one code path

Function RunVerb(String asVerb, String asArg1 = "", String asArg2 = "", String asArg3 = "")
	If SkTr_G_DebugMode.GetValueInt() != 1
		Log.DbgRefused(asVerb)
		Return
	EndIf
	If !TryEnterVerb()
		Log.DbgResult(asVerb, "busy", "")
		Return
	EndIf
	Dispatch(asVerb, asArg1, asArg2, asArg3)
	LeaveVerb()
EndFunction

Bool Function TryEnterVerb()
	Bool entered = False
	TryLockGuard VerbGuard
		If !bVerbBusy
			bVerbBusy = True
			entered = True
		EndIf
	EndTryLockGuard
	Return entered
EndFunction

Function LeaveVerb()
	LockGuard VerbGuard
		bVerbBusy = False
	EndLockGuard
EndFunction

Function Dispatch(String asVerb, String asArg1, String asArg2, String asArg3)
	If asVerb == "mark"
		DoMark(asArg1)
	ElseIf asVerb == "dump"
		DoDump()
	ElseIf (asVerb == "audit" || asVerb == "audit-control" || asVerb == "audit-clear") && Audit == None
		Log.DbgResult(asVerb, "failed", "not_built")
	ElseIf asVerb == "audit"
		DoAudit()
	ElseIf asVerb == "audit-control"
		Audit.PlaceControl()
		Log.DbgResult(asVerb, "ok", "placed=1")
	ElseIf asVerb == "audit-clear"
		Int cleared = Audit.ClearControls()
		If Log.MachineOn()
			Log.DbgResult(asVerb, "ok", "deleted=" + cleared)
		EndIf
	ElseIf asVerb == "dump-refs"
		DoDumpRefs()
	ElseIf asVerb == "probe"
		DoProbe()
	ElseIf asVerb == "seq"
		DoSeq(asArg1)
	ElseIf asVerb == "say"
		DoSay(asArg1)
	ElseIf asVerb == "hb"
		DoHeartbeat(asArg1)
	ElseIf asVerb == "loglevel"
		Log.Refresh()
		If Log.MachineOn()
			Log.DbgResult(asVerb, "ok", "level=" + Log.GetLevel())
		EndIf
	ElseIf asVerb == "flag"
		Route(Settings, "SkTr_Settings", asVerb, asArg1, asArg2, asArg3)
	ElseIf asVerb == "band" || asVerb == "price" || asVerb == "crime"
		Route(Ledger, "SkTr_Ledger", asVerb, asArg1, asArg2, asArg3)
	ElseIf asVerb == "side" || asVerb == "leader" || asVerb == "contracts_done"
		Route(Sides, "SkTr_Sides", asVerb, asArg1, asArg2, asArg3)
	ElseIf asVerb == "stage" || asVerb == "verify-mirrors"
		Route(Memory, "SkTr_Memory", asVerb, asArg1, asArg2, asArg3)
	ElseIf asVerb == "spawn"
		Route(Roster, "SkTr_Roster", asVerb, asArg1, asArg2, asArg3)
	ElseIf asVerb == "force" || asVerb == "openseason" || asVerb == "tell" || asVerb == "phase"
		Route(Director, "SkTr_Director", asVerb, asArg1, asArg2, asArg3)
	Else
		Log.DbgResult(asVerb, "unknown", "")
	EndIf
EndFunction

; Hands a verb to the system that owns it and logs the result line.
Function Route(SkTr:Core:ManagerQuest akOwner, String asOwnerName, String asVerb, String asArg1, String asArg2, String asArg3)
	String result = akOwner.DebugCommand(asVerb, asArg1, asArg2, asArg3)
	If result == ""
		If Log.MachineOn()
			Log.DbgResult(asVerb, "stub", "owner=" + asOwnerName)
		EndIf
	Else
		Log.DbgResult(asVerb, result, "")
	EndIf
EndFunction

; ---------------------------------------------------------------- terminal and fallback entries

; The debug terminal's items (one-call fragments) use the same numbers as the SkTr_DebugCmd stages divided by 10.
Function RunTerminalItem(Int aiCode)
	RunCode(aiCode, ArgValue(SkTr_G_DbgArg1), ArgValue(SkTr_G_DbgArg2), ArgValue(SkTr_G_DbgArg3))
EndFunction

Int Function ArgValue(GlobalVariable akArg)
	If akArg == None
		Return 0
	EndIf
	Return akArg.GetValueInt()
EndFunction

; Number table (docs/parts/WP-006/console-cheatsheet.md "Codes"): code -> verb and string arguments, then RunVerb.
Function RunCode(Int aiCode, Int aiArg1, Int aiArg2, Int aiArg3)
	String a1 = "" + aiArg1
	String a2 = "" + aiArg2
	If aiCode == 1
		RunVerb("dump")
	ElseIf aiCode == 2
		RunVerb("audit")
	ElseIf aiCode == 3
		RunVerb("dump-refs")
	ElseIf aiCode == 4
		RunVerb("probe")
	ElseIf aiCode == 5
		RunVerb("band", a1)
	ElseIf aiCode == 6
		RunVerb("price", "fleet", a1)
	ElseIf aiCode == 7
		RunVerb("price", "tracker", a1)
	ElseIf aiCode == 8
		RunVerb("crime", "uc", a1)
	ElseIf aiCode == 9
		RunVerb("side", SideName(aiArg1))
	ElseIf aiCode == 10
		RunVerb("flag", a1, a2)
	ElseIf aiCode == 11
		RunVerb("leader", a1)
	ElseIf aiCode == 12
		RunVerb("spawn", a1)
	ElseIf aiCode == 13
		RunVerb("force", "strike")
	ElseIf aiCode == 14
		RunVerb("force", "capture")
	ElseIf aiCode == 15
		RunVerb("openseason")
	ElseIf aiCode == 16
		RunVerb("tell", a1)
	ElseIf aiCode == 17
		RunVerb("stage", a1, a2)
	ElseIf aiCode == 18
		RunVerb("contracts_done", a1)
	ElseIf aiCode == 19
		RunVerb("say", a1)
	ElseIf aiCode == 20
		If Sequences == None
			RunVerb("seq", "")
		Else
			RunVerb("seq", Sequences.NameFor(aiArg1))
		EndIf
	ElseIf aiCode == 21
		RunVerb("verify-mirrors")
	ElseIf aiCode == 22
		RunVerb("phase", a1)
	ElseIf aiCode == 23
		RunVerb("audit-control")
	ElseIf aiCode == 24
		RunVerb("audit-clear")
	ElseIf aiCode == 25
		RunVerb("hb", a1)
	ElseIf aiCode == 26
		RunVerb("loglevel")
	Else
		RunVerb("code-" + aiCode)
	EndIf
EndFunction

; Side numbers for the fallback and the terminal (F-46 states).
String Function SideName(Int aiSide)
	If aiSide == 0
		Return "neutral"
	ElseIf aiSide == 1
		Return "tracker"
	ElseIf aiSide == 2
		Return "fleet"
	ElseIf aiSide == 3
		Return "independent"
	ElseIf aiSide == 4
		Return "expelled"
	EndIf
	Return "side-" + aiSide
EndFunction

; SkTr:Test:DebugCmd asks for a restart after each run (plan/03 §8.1 fallback): stop, wait until stopped, start again;
; its OnQuestInit then writes SKTR|CMD|ready.
Function RestartCmdQuest()
	If SkTr_DebugCmd == None
		Return
	EndIf
	bCmdStopping = True
	iCmdPolls = 0
	SkTr_DebugCmd.Stop()
	StartTimer(CMD_POLL, TIMER_CMD)
EndFunction

; ---------------------------------------------------------------- verbs owned here

Function DoMark(String asID)
	If asID == ""
		Log.DbgResult("mark", "bad_args", "want=<ID>")
		Return
	EndIf
	Log.Mark(asID)
EndFunction

Function DoDump()
	iDumpSeq += 1
	Int id = iDumpSeq
	Log.StateBegin(id)
	Int n = WriteStateLines(Core.GetStateLines())
	SkTr:Core:ManagerQuest[] order = Core.ManagersInOrder()
	Int i = 0
	While i < order.Length
		n += WriteStateLines(order[i].GetStateLines())
		i += 1
	EndWhile
	Log.StateEnd(id, n)
EndFunction

Int Function WriteStateLines(String[] akLines)
	Int written = 0
	If akLines == None
		Return 0
	EndIf
	Int i = 0
	While i < akLines.Length
		If akLines[i] != ""
			Log.StateLine(akLines[i])
			written += 1
		EndIf
		i += 1
	EndWhile
	Return written
EndFunction

Function DoAudit()
	Log.Audit(Audit.CountSpawnedLoaded(), Audit.CountAliasesFilled(), Audit.CountEncRunning())
EndFunction

Function DoDumpRefs()
	Log.RefsBegin()
	Int n = 0
	SkTr:Core:ManagerQuest[] order = Core.ManagersInOrder()
	Int i = 0
	While i < order.Length
		ObjectReference[] held = order[i].GetHeldRefs()
		If held != None
			Int j = 0
			While j < held.Length
				If held[j] != None
					If Log.MachineOn()
						Log.RefsLine(Core.ManagerName(i), Utility.IntToHex(held[j].GetFormID()))
					EndIf
					n += 1
				EndIf
				j += 1
			EndWhile
		EndIf
		i += 1
	EndWhile
	Log.RefsEnd(n)
EndFunction

; Places one marker at the player, logs its FormID and deletes it (TP-19: the change over a run stands in for a FormID count).
Function DoProbe()
	If SkTr_ProbeMarker == None
		Log.DbgResult("probe", "failed", "not_built")
		Return
	EndIf
	ObjectReference marker = Game.GetPlayer().PlaceAtMe(SkTr_ProbeMarker, 1, False, True, True)
	If marker == None
		Log.DbgResult("probe", "failed", "place")
		Return
	EndIf
	String hex = Utility.IntToHex(marker.GetFormID())
	marker.Delete()
	marker = None
	Log.Probe(hex)
EndFunction

Function DoSay(String asLine)
	If SayTable == None
		Log.DbgResult("say", "failed", "not_built")
		Return
	EndIf
	Int number = SayTable.NumberFor(asLine)
	If number == 0
		If Log.MachineOn()
			Log.DbgResult("say", "unknown", "id=" + asLine)
		EndIf
		Return
	EndIf
	String lineID = SayTable.LineFor(number)
	If SayTable.Play(number)
		Log.Say(lineID)
	ElseIf Log.MachineOn()
		Log.DbgResult("say", "failed", "id=" + lineID)
	EndIf
EndFunction

; ---------------------------------------------------------------- sequences (TP-17): steps run on timers, never Wait loops

Function DoSeq(String asName)
	If sSeqName != ""
		If Log.MachineOn()
			Log.DbgResult("seq", "busy", "running=" + sSeqName)
		EndIf
		Return
	EndIf
	If Sequences == None
		Log.DbgResult("seq", "failed", "not_built")
		Return
	EndIf
	Int iLen = Sequences.StepCount(asName)
	If iLen <= 0
		If Log.MachineOn()
			Log.DbgResult("seq", "unknown", "name=" + asName)
		EndIf
		Return
	EndIf
	Sequences.Begin(asName)
	sSeqName = asName
	iSeqLen = iLen
	iSeqStep = 0
	iSeqRetries = 0
	StartTimer(Sequences.Delay(asName, 1), TIMER_SEQ)
EndFunction

Function SeqTick()
	If sSeqName == "" || Sequences == None
		sSeqName = ""
		Return
	EndIf
	Int stepNo = iSeqStep + 1
	If SkTr_G_DebugMode.GetValueInt() != 1
		Log.SeqFail(sSeqName, stepNo, "debug_mode_off")
		sSeqName = ""
		Return
	EndIf
	If Sequences.RunStep(sSeqName, stepNo)
		iSeqStep = stepNo
		iSeqRetries = 0
		Log.SeqStep(sSeqName, stepNo)
		If iSeqStep >= iSeqLen
			Log.SeqEnd(sSeqName)
			sSeqName = ""
			Return
		EndIf
		StartTimer(Sequences.Delay(sSeqName, stepNo + 1), TIMER_SEQ)
	Else
		iSeqRetries += 1
		If iSeqRetries > SEQ_MAX_RETRIES
			Log.SeqFail(sSeqName, stepNo, "not_settled")
			sSeqName = ""
			Return
		EndIf
		StartTimer(Sequences.Delay(sSeqName, stepNo), TIMER_SEQ)
	EndIf
EndFunction

; ---------------------------------------------------------------- heartbeat (G-28 latency; plan/03 §4.4)

Function DoHeartbeat(String asOn)
	If asOn == "1"
		bHeartbeat = True
		fHbDue = Utility.GetCurrentRealTime() + HB_INTERVAL
		StartTimer(HB_INTERVAL, TIMER_HB)
		Log.DbgResult("hb", "ok", "on")
	Else
		bHeartbeat = False
		CancelTimer(TIMER_HB)
		Log.DbgResult("hb", "ok", "off")
	EndIf
EndFunction

Function HeartbeatTick()
	If !bHeartbeat || SkTr_G_DebugMode.GetValueInt() != 1
		bHeartbeat = False
		Return
	EndIf
	Float now = Utility.GetCurrentRealTime()
	If Log.MachineOn()
		Log.Heartbeat(((now - fHbDue) * 1000.0) as Int)
	EndIf
	fHbDue = now + HB_INTERVAL
	StartTimer(HB_INTERVAL, TIMER_HB)
EndFunction

; ---------------------------------------------------------------- timers

Event OnTimer(Int aiTimerID)
	If aiTimerID == TIMER_SEQ
		SeqTick()
	ElseIf aiTimerID == TIMER_HB
		HeartbeatTick()
	ElseIf aiTimerID == TIMER_CMD
		CmdRestartTick()
	EndIf
EndEvent

Function CmdRestartTick()
	If !bCmdStopping || SkTr_DebugCmd == None
		bCmdStopping = False
		Return
	EndIf
	iCmdPolls += 1
	If SkTr_DebugCmd.IsStopped()
		bCmdStopping = False
		SkTr_DebugCmd.Start()
	ElseIf iCmdPolls < CMD_MAX_POLLS
		StartTimer(CMD_POLL, TIMER_CMD)
	Else
		bCmdStopping = False
		Log.DbgResult("cmd", "failed", "not_stopped")
	EndIf
EndFunction

; ---------------------------------------------------------------- manager hooks

; Inert: nothing to set up; every verb checks debug mode when called.
Bool Function SetupSystem()
	Return True
EndFunction

Function ShutdownSystem()
	sSeqName = ""
	bHeartbeat = False
	CancelTimer(TIMER_SEQ)
	CancelTimer(TIMER_HB)
EndFunction

; Debug's own dump entries, plus placeholders for key groups whose systems are not built in M0 (owner WP in brackets):
; vanilla quest reads (WP-024, SkTr:VanillaState), capture (WP-050), kidnap (its M3 layer), arc state (WP-080).
String[] Function GetStateLines()
	String[] lines = new String[8]
	lines[0] = "game_days=" + Utility.GetCurrentGameTime()
	lines[1] = "debug_mode=" + SkTr_G_DebugMode.GetValueInt()
	lines[2] = "test_quests_running=" + CountRunning(TestQuests)
	Int encRunning = 0
	If Audit != None
		encRunning = Audit.CountEncRunning()
	EndIf
	lines[3] = "enc.running=" + encRunning
	lines[4] = "vanilla.reads=none"
	lines[5] = "capture.state=none"
	lines[6] = "kidnap.state=none"
	lines[7] = "arc.state=none"
	Return lines
EndFunction

Int Function CountRunning(Quest[] akQuests)
	Int n = 0
	If akQuests == None
		Return 0
	EndIf
	Int i = 0
	While i < akQuests.Length
		If akQuests[i] != None && akQuests[i].IsRunning()
			n += 1
		EndIf
		i += 1
	EndWhile
	Return n
EndFunction
