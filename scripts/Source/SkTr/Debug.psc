Scriptname SkTr:Debug extends SkTr:Core:ManagerQuest
{SkTr_Debug: the debug backend (F-02; MASTER-PLAN §2.6; plan/03 §8.1; WP-006). Game start, inert unless debug mode.
Entry points, all ending in one code path (RunVerb -> Dispatch), reached two ways:
- queued:  Submit -> queue -> OnTimer(TIMER_RUN) -> DrainQueue -> RunVerb. The console's cgf always takes this way (FH-9).
- now:     RunNow -> RunVerb, on the caller's own thread (a terminal event or a stage fragment, never a cgf global).
- console:   cgf "SkTr:Debug.Run" "<verb>" "<arg1>" "<arg2>" "<arg3>"   (global function Run -> Submit)
- terminal:  SkTr_TERM_Debug in SkTr_TestCell; this script registers for the placed terminal's OnTerminalMenuItemRun
             (remote event) and maps the item ID (= the code of the cheat sheet) to a verb; arguments from SkTr_G_DbgArg1..3.
             The verb runs at once in the event (RunNow): Papyrus timers are held while the terminal menu is open (WP-006
             bor b11: every queued verb line came the second the menu closed). The codes RunsLater names (latent work:
             PlaceAtMe, Say, the seq and wait timers) are queued instead; the event logs SKTR|TERM|later|item=<n> and the
             item's screen says the verb runs when the terminal closes.
- fallback:  set SkTr_G_DbgArg1 to <n> ... then setstage <SkTr_DebugCmd's runtime FormID> <code * 10> (SkTr:Test:DebugCmd
             calls RunCode with abFromCmd; the console keeps no EditorIDs at runtime, so it takes FD<slot>0A1A, not the
             name). The verb runs at once inside the stage fragment's call (RunNow; the RunsLater codes are queued), then
             SkTr:Test:DebugCmd.VerbDone logs SKTR|CMD|ready, so ready always follows the verb's own lines (b11: a queued
             verb waited for the timer, 11-20 s after its run line).
FH-9 (plan/03 §8.1): Run is not latent. It stores the verb on this quest (Submit), starts a short timer and returns; the
verb runs in OnTimer, where waits and latent calls work. Run never waits, never starts a quest and never calls RunNow.
Every verb refuses, changes nothing and logs one SKTR|DBG|refused line unless SkTr_G_DebugMode is 1 (P-01, TP-35).
Verbs whose system is not built yet log SKTR|DBG|<verb>|stub|owner=<quest>; the owning WP fills its DebugCommand().
Only this script, the SkTr:Test helpers and the SkTr_DebugCmd fragments may call SkTr:Debug's verbs (lint, WP-006 gate).}

SkTr:CoreQuest Property Core Auto Const Mandatory
SkTr:Settings Property Settings Auto Const Mandatory
SkTr:LedgerQuest Property Ledger Auto Const Mandatory
SkTr:MemoryQuest Property Memory Auto Const Mandatory
SkTr:RosterQuest Property Roster Auto Const Mandatory
SkTr:SidesQuest Property Sides Auto Const Mandatory
SkTr:DirectorQuest Property Director Auto Const Mandatory
GlobalVariable Property SkTr_G_DebugMode Auto Const Mandatory

; Filled by the WP-006 records (plugin/records/wp006-debug.yaml). Not Mandatory: a build without them logs
; SKTR|DBG|<verb>|failed|not_built for the verbs that need one instead of erroring.
SkTr:Test:Audit Property Audit Auto Const
SkTr:Test:Sequences Property Sequences Auto Const
SkTr:Test:SayTable Property SayTable Auto Const
GlobalVariable Property SkTr_G_DbgArg1 Auto Const
GlobalVariable Property SkTr_G_DbgArg2 Auto Const
GlobalVariable Property SkTr_G_DbgArg3 Auto Const
Quest Property SkTr_DebugCmd Auto Const
; The debug terminal placed in SkTr_TestCell (persistent ref); its OnTerminalMenuItemRun reaches this script remotely.
ObjectReference Property SkTr_TestCell_DebugTerminalRef Auto Const
; SkTr_Test_* quests; empty in M0, each test quest's WP adds itself (count goes to test_quests_running in the dump).
Quest[] Property TestQuests Auto Const

Int Property TIMER_SEQ = 11 AutoReadOnly
Int Property TIMER_HB = 12 AutoReadOnly
Int Property TIMER_CMD = 13 AutoReadOnly
Int Property TIMER_RUN = 14 AutoReadOnly
Int Property SEQ_MAX_RETRIES = 20 AutoReadOnly
Int Property QUEUE_MAX = 16 AutoReadOnly
Int Property TERM_FIRST_NAV_ID = 100 AutoReadOnly
Float Property HB_INTERVAL = 1.0 AutoReadOnly
Float Property CMD_POLL = 0.25 AutoReadOnly
Float Property RUN_DELAY = 0.1 AutoReadOnly
Int Property CMD_MAX_POLLS = 40 AutoReadOnly
Int Property PROBE_MARKER_ID = 0x0000003B AutoReadOnly
{XMarker in Starfield.esm: vanilla ObjectReference.psc gets it the same way (Game.GetFormFromFile(0x0000003B, "Starfield.esm"))}
Float Property WAIT_SLACK_H = 0.05 AutoReadOnly
{game hours a wait may fall short of <hours> before SkTr:Test:Sequences tops it up}

; TryLockGuard for anything a menu or terminal calls (§2.4 rule d); the guards cover only these flags and arrays (rule a).
Guard VerbGuard ProtectsFunctionLogic
Guard QueueGuard ProtectsFunctionLogic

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
String[] qVerb
String[] qArg1
String[] qArg2
String[] qArg3
Bool[] qFromCmd
Int iQueued = 0

; ---------------------------------------------------------------- console entry (cgf)

; cgf "SkTr:Debug.Run" "<verb>" "<arg1>" "<arg2>" "<arg3>"   [Unverified-SF: cgf; WP-008 proves it on SkTrProto:Echo.Run]
; A global function has no properties, so this one finds the SkTr_Debug quest by its local ID. This is the only lookup of
; one of our own forms by ID in the mod (an exception to F-01's rule, confined to the debug path; see
; docs/parts/WP-006/records.md "Open points"). FH-9: no wait and no latent call here or in Submit; the verb runs later
; in OnTimer (tools/gates/wp-006/check-fh9.mjs).
Function Run(String asVerb, String asArg1 = "", String asArg2 = "", String asArg3 = "") Global
	SkTr:Debug dq = Game.GetFormFromFile(DebugQuestLocalID(), "SkipTracer.esm") as SkTr:Debug
	If dq == None
		SkTr:Log.NoDebugQuest(asVerb)
		Return
	EndIf
	dq.Submit(asVerb, asArg1, asArg2, asArg3)
EndFunction

; The local FormID of SkTr_Debug (medium master local ID, E-12): records as code give it for good in
; plugin/records/formids.lock.json (WP-005 block 000800-0009FF); tools/gates/wp-005/check-spec.mjs keeps this literal
; equal to the lock. 0x0000 would never be a valid local ID (an unfilled build logs ...|failed|no_debug_quest).
Int Function DebugQuestLocalID() Global
	Return 0x080A
EndFunction

; ---------------------------------------------------------------- the one code path

; The queued way (cgf always; the terminal and the fallback for the RunsLater codes). Refuses at once while debug mode is
; off (one line, no change); else queues the verb and starts TIMER_RUN. Not latent: it only reads a global, writes the queue and starts a timer.
; abFromCmd (the SkTr_DebugCmd fallback only): SKTR|CMD|ready is logged once the queued verb is done (DrainQueue ->
; CmdDone), never before; a refusal here is answered by SkTr:Test:DebugCmd.RunStage itself (Submit stays non-latent, FH-9).
Function Submit(String asVerb, String asArg1 = "", String asArg2 = "", String asArg3 = "", Bool abFromCmd = False)
	If SkTr_G_DebugMode.GetValueInt() != 1
		Log.DbgRefused(asVerb)
		Return
	EndIf
	Bool queued = False
	LockGuard QueueGuard
		If qVerb == None
			qVerb = new String[QUEUE_MAX]
			qArg1 = new String[QUEUE_MAX]
			qArg2 = new String[QUEUE_MAX]
			qArg3 = new String[QUEUE_MAX]
		EndIf
		If qFromCmd == None
			qFromCmd = new Bool[QUEUE_MAX]
		EndIf
		If iQueued < QUEUE_MAX
			qVerb[iQueued] = asVerb
			qArg1[iQueued] = asArg1
			qArg2[iQueued] = asArg2
			qArg3[iQueued] = asArg3
			qFromCmd[iQueued] = abFromCmd
			iQueued += 1
			queued = True
		EndIf
	EndLockGuard
	If !queued
		Log.DbgResult(asVerb, "busy", "")
		Return
	EndIf
	StartTimer(RUN_DELAY, TIMER_RUN)
EndFunction

; The way now (the terminal event and the stage fragment, never a cgf global: check-fh9.mjs, check-reach.mjs). Refuses at
; once while debug mode is off (one line, no change); else runs the verb on the caller's thread, then the fallback's
; hand-back. Papyrus timers are held while a menu (the terminal, the console) is open; this way needs none.
Function RunNow(String asVerb, String asArg1 = "", String asArg2 = "", String asArg3 = "", Bool abFromCmd = False)
	If SkTr_G_DebugMode.GetValueInt() != 1
		Log.DbgRefused(asVerb)
		Return
	EndIf
	RunVerb(asVerb, asArg1, asArg2, asArg3)
	CmdDone(abFromCmd)
EndFunction

; RunCode's hand-over: now or queued.
Function Deliver(String asVerb, String asArg1, String asArg2, String asArg3, Bool abFromCmd, Bool abNow)
	If abNow
		RunNow(asVerb, asArg1, asArg2, asArg3, abFromCmd)
	Else
		Submit(asVerb, asArg1, asArg2, asArg3, abFromCmd)
	EndIf
EndFunction

; The codes whose verb does latent work and so goes through the queue even from the terminal and the fallback: probe and
; audit-control (PlaceAtMe), say (Say), seq (its steps are timers) and wait (Game.PassTime from the timer event, plan/03
; §8.1, and Utility.Wait in the GameHour top-up). The terminal shows "Queued: ... runs when you close the terminal" for
; exactly these (plugin/records/wp006-debug.yaml); docs/parts/WP-006/console-cheatsheet.md lists them; check-verbs.mjs
; keeps the three equal.
Bool Function RunsLater(Int aiCode)
	Return aiCode == 4 || aiCode == 19 || aiCode == 20 || aiCode == 23 || aiCode == 27
EndFunction

; The fallback's hand-back, called by DrainQueue (timer event) or RunNow after a fallback verb ran:
; SkTr:Test:DebugCmd logs SKTR|CMD|ready (or restarts itself, RestartAfterRun).
Function CmdDone(Bool abFromCmd)
	If !abFromCmd
		Return
	EndIf
	SkTr:Test:DebugCmd cmd = SkTr_DebugCmd as SkTr:Test:DebugCmd
	If cmd != None
		cmd.VerbDone()
	Else
		Log.CmdReady()
	EndIf
EndFunction

; OnTimer(TIMER_RUN): runs every queued verb in the order it came (two bat lines in one frame both run, FH-9).
Function DrainQueue()
	Bool more = True
	String verb = ""
	String a1 = ""
	String a2 = ""
	String a3 = ""
	Bool fromCmd = False
	Int i = 0
	While more
		LockGuard QueueGuard
			If iQueued > 0
				verb = qVerb[0]
				a1 = qArg1[0]
				a2 = qArg2[0]
				a3 = qArg3[0]
				fromCmd = qFromCmd[0]
				i = 1
				While i < iQueued
					qVerb[i - 1] = qVerb[i]
					qArg1[i - 1] = qArg1[i]
					qArg2[i - 1] = qArg2[i]
					qArg3[i - 1] = qArg3[i]
					qFromCmd[i - 1] = qFromCmd[i]
					i += 1
				EndWhile
				iQueued -= 1
			Else
				more = False
			EndIf
		EndLockGuard
		If more
			RunVerb(verb, a1, a2, a3)
			CmdDone(fromCmd)
		EndIf
	EndWhile
EndFunction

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
		If Audit.PlaceControl()
			Log.DbgResult(asVerb, "ok", "placed=1")
		Else
			Log.DbgResult(asVerb, "failed", "place")
		EndIf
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
	ElseIf asVerb == "wait"
		DoWait(asArg1)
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

; The debug terminal (SkTr_TERM_Debug, placed once in SkTr_TestCell). Its menu items carry the code numbers of the cheat
; sheet as item IDs (1..27, the same numbers as the SkTr_DebugCmd stages divided by 10); page and back items use IDs from
; TERM_FIRST_NAV_ID up and run nothing. Vanilla: ObjectReference.psc declares Event OnTerminalMenuItemRun(int
; auiMenuItemID, TerminalMenu akTerminalBase, ObjectReference akTerminalRef) (ShipTerminalScript handles it on the ref).
Function RegisterTerminal()
	If SkTr_TestCell_DebugTerminalRef != None
		RegisterForRemoteEvent(SkTr_TestCell_DebugTerminalRef, "OnTerminalMenuItemRun")
	EndIf
EndFunction

Event ObjectReference.OnTerminalMenuItemRun(ObjectReference akSender, Int auiMenuItemID, TerminalMenu akTerminalBase, ObjectReference akTerminalRef)
	If auiMenuItemID <= 0 || auiMenuItemID >= TERM_FIRST_NAV_ID
		Return
	EndIf
	Log.TermItem(auiMenuItemID)
	If RunsLater(auiMenuItemID) && SkTr_G_DebugMode.GetValueInt() == 1
		Log.TermLater(auiMenuItemID)
	EndIf
	RunTerminalItem(auiMenuItemID)
EndEvent

; Now (in this event's thread), apart from the RunsLater codes (RunCode queues those).
Function RunTerminalItem(Int aiCode)
	RunCode(aiCode, ArgValue(SkTr_G_DbgArg1), ArgValue(SkTr_G_DbgArg2), ArgValue(SkTr_G_DbgArg3), False, True)
EndFunction

Int Function ArgValue(GlobalVariable akArg)
	If akArg == None
		Return 0
	EndIf
	Return akArg.GetValueInt()
EndFunction

; Number table (docs/parts/WP-006/console-cheatsheet.md "Codes"): code -> verb and string arguments, then Deliver.
; abFromCmd: called by SkTr:Test:DebugCmd (the setstage fallback), which wants SKTR|CMD|ready after the verb.
; abNow: the caller is a terminal event or a stage fragment, so the verb may run on its thread (not for RunsLater codes).
Function RunCode(Int aiCode, Int aiArg1, Int aiArg2, Int aiArg3, Bool abFromCmd = False, Bool abNow = False)
	String a1 = "" + aiArg1
	String a2 = "" + aiArg2
	Bool c = abFromCmd
	Bool n = abNow && !RunsLater(aiCode)
	If aiCode == 1
		Deliver("dump", "", "", "", c, n)
	ElseIf aiCode == 2
		Deliver("audit", "", "", "", c, n)
	ElseIf aiCode == 3
		Deliver("dump-refs", "", "", "", c, n)
	ElseIf aiCode == 4
		Deliver("probe", "", "", "", c, n)
	ElseIf aiCode == 5
		Deliver("band", a1, "", "", c, n)
	ElseIf aiCode == 6
		Deliver("price", "fleet", a1, "", c, n)
	ElseIf aiCode == 7
		Deliver("price", "tracker", a1, "", c, n)
	ElseIf aiCode == 8
		Deliver("crime", "uc", a1, "", c, n)
	ElseIf aiCode == 9
		Deliver("side", SideName(aiArg1), "", "", c, n)
	ElseIf aiCode == 10
		Deliver("flag", a1, a2, "", c, n)
	ElseIf aiCode == 11
		Deliver("leader", a1, "", "", c, n)
	ElseIf aiCode == 12
		Deliver("spawn", a1, "", "", c, n)
	ElseIf aiCode == 13
		Deliver("force", "strike", "", "", c, n)
	ElseIf aiCode == 14
		Deliver("force", "capture", "", "", c, n)
	ElseIf aiCode == 15
		Deliver("openseason", "", "", "", c, n)
	ElseIf aiCode == 16
		Deliver("tell", a1, "", "", c, n)
	ElseIf aiCode == 17
		Deliver("stage", a1, a2, "", c, n)
	ElseIf aiCode == 18
		Deliver("contracts_done", a1, "", "", c, n)
	ElseIf aiCode == 19
		Deliver("say", a1, "", "", c, n)
	ElseIf aiCode == 20
		If Sequences == None
			Deliver("seq", "", "", "", c, n)
		Else
			Deliver("seq", Sequences.NameFor(aiArg1), "", "", c, n)
		EndIf
	ElseIf aiCode == 21
		Deliver("verify-mirrors", "", "", "", c, n)
	ElseIf aiCode == 22
		Deliver("phase", a1, "", "", c, n)
	ElseIf aiCode == 23
		Deliver("audit-control", "", "", "", c, n)
	ElseIf aiCode == 24
		Deliver("audit-clear", "", "", "", c, n)
	ElseIf aiCode == 25
		Deliver("hb", a1, "", "", c, n)
	ElseIf aiCode == 26
		Deliver("loglevel", "", "", "", c, n)
	ElseIf aiCode == 27
		Deliver("wait", a1, "", "", c, n)
	Else
		Deliver("code-" + aiCode, "", "", "", c, n)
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
	Form markerBase = Game.GetFormFromFile(PROBE_MARKER_ID, "Starfield.esm")
	If markerBase == None
		Log.DbgResult("probe", "failed", "no_marker_base")
		Return
	EndIf
	ObjectReference marker = Game.GetPlayer().PlaceAtMe(markerBase, 1, False, True, True)
	If marker == None
		Log.DbgResult("probe", "failed", "place")
		Return
	EndIf
	String hex = Utility.IntToHex(marker.GetFormID())
	marker.Delete()
	marker = None
	Log.Probe(hex)
EndFunction

; "dbg wait <hours>" (plan/03 §8.1, FH-12): <hours> of game time as GetCurrentGameTime counts it (universal hours, the
; unit of game_days= in every dump). Game.PassTime from this quest's timer event first, never from the cgf global. On bor
; (WP-006 verbs session, 2026-12-11) PassTime(2) moved GetCurrentGameTime by 1.5 h, not 2: PassTime counts some other
; hour (local planet hours, plan/03 §8.3, or a timescale ratio; that cell ran at about 15 game s per real s). So the verb
; tops up the shortfall with the GameHour global (P2d) through SkTr:Test:Sequences.TopUpGameHour, which may wait for the
; engine to apply it (Utility.Wait lives only in SkTr:Test). SKTR|DBG|wait|ok carries passtime_h= (what PassTime alone
; moved: the FH-12 figure WP-008 records) and gamehour_h= (the top-up); |short| names why a top-up stopped.
Function DoWait(String asHours)
	Int hours = asHours as Int
	If hours <= 0 || hours > 720
		Log.DbgResult("wait", "bad_args", "want=<hours 1..720>")
		Return
	EndIf
	Float before = Utility.GetCurrentGameTime()
	Game.PassTime(hours)
	Float mid = Utility.GetCurrentGameTime()
	String why = ""
	If (hours as Float) - (mid - before) * 24.0 > WAIT_SLACK_H
		If Sequences == None
			why = "not_built"
		Else
			why = Sequences.TopUpGameHour(before, hours as Float, WAIT_SLACK_H)
		EndIf
	EndIf
	Float after = Utility.GetCurrentGameTime()
	Log.TimePassed(hours, before, after)
	If Log.MachineOn()
		String detail = "passtime_h=" + ((mid - before) * 24.0) + " gamehour_h=" + ((after - mid) * 24.0)
		If why == ""
			Log.DbgResult("wait", "ok", detail)
		Else
			Log.DbgResult("wait", "short", detail + " stop=" + why)
		EndIf
	EndIf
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
	If aiTimerID == TIMER_RUN
		DrainQueue()
	ElseIf aiTimerID == TIMER_SEQ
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

; Inert apart from the terminal registration: every verb checks debug mode when called.
Bool Function SetupSystem()
	RegisterTerminal()
	Return True
EndFunction

; A registration is kept in the save; registering again on load covers a save made before the terminal existed.
Function OnGameLoad()
	RegisterTerminal()
EndFunction

Function ShutdownSystem()
	If SkTr_TestCell_DebugTerminalRef != None
		UnregisterForRemoteEvent(SkTr_TestCell_DebugTerminalRef, "OnTerminalMenuItemRun")
	EndIf
	sSeqName = ""
	bHeartbeat = False
	CancelTimer(TIMER_SEQ)
	CancelTimer(TIMER_HB)
	CancelTimer(TIMER_RUN)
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
