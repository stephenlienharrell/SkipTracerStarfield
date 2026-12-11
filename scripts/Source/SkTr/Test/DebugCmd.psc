Scriptname SkTr:Test:DebugCmd extends Quest
{SkTr_DebugCmd: the console fallback when cgf does not work (plan/03 §8.1; final audit TP-34; WP-006). Not start-game-
enabled, not one of the §2.10 quests, no init line. Use: set SkTr_G_DbgArg1 (2, 3) to <n>, then setstage SkTr_DebugCmd
<code * 10>, then wait for SKTR|CMD|ready before the next command. Each stage fragment holds one call:
kmyQuest.RunStage(<stage>). The verbs run through SkTr:Debug.RunCode -> RunVerb -> Dispatch, the same code path as cgf and
the terminal: at once, inside this call (SkTr:Debug.RunNow), so the order is always run, the verb's lines, ready, even
while the console is open (WP-006 bor b11: a verb queued for SkTr_Debug's timer came 11-20 s after its run line, both
runs' lines together). The RunsLater codes (latent work, e.g. 270 wait: Game.PassTime from the timer event, plan/03
§8.1) still go through the timer queue; their ready follows when the queued verb has run (SkTr:Debug.CmdDone). The
console keeps no EditorIDs at runtime: type the quest's load-order FormID (FD<slot>0A1A; tests/gates/WP-006/bor/
wp006_runs.py console-id prints it), not the name.
No ready line at quest start: the first setstage on the stopped quest starts it, and a ready from OnQuestInit then came
before the first run line (b11). OnQuestInit logs ready only on the stop-and-start route below, where the restart is the
hand-back.
Repeat-stage setting: the quest carries the Quest flag AllowRepeatedStages (records: plugin/records/wp006-debug.yaml), so
the same stage runs twice in a row with no restart, and RestartAfterRun is False. If bor shows that a stage does not run a
second time, set RestartAfterRun to True in the spec: the quest then stops and starts after each run and logs
SKTR|CMD|ready from OnQuestInit (the stop-and-start route of plan/03 §8.1).
The quest also carries the test helpers SkTr:Test:Audit, SkTr:Test:Sequences and SkTr:Test:SayTable (WP-005 keeps
SkTr_Debug to its one script).}

SkTr:Log Property Log Auto Const Mandatory
SkTr:Debug Property DebugQuest Auto Const Mandatory
GlobalVariable Property SkTr_G_DbgArg1 Auto Const Mandatory
GlobalVariable Property SkTr_G_DbgArg2 Auto Const Mandatory
GlobalVariable Property SkTr_G_DbgArg3 Auto Const Mandatory
Bool Property RestartAfterRun = False Auto Const

Event OnQuestInit()
	If RestartAfterRun
		Log.CmdReady()
	EndIf
EndEvent

Function RunStage(Int aiStage)
	Log.CmdRun(aiStage)
	DebugQuest.RunCode(aiStage / 10, SkTr_G_DbgArg1.GetValueInt(), SkTr_G_DbgArg2.GetValueInt(), SkTr_G_DbgArg3.GetValueInt(), True, True)
	If DebugQuest.SkTr_G_DebugMode.GetValueInt() != 1
		; RunNow or Submit refused at once (one SKTR|DBG|refused line, nothing run or queued): ready follows that line
		VerbDone()
	EndIf
EndFunction

; Called by SkTr:Debug when the verb a stage queued has run (or was refused): ready, or the stop-and-start route.
Function VerbDone()
	If RestartAfterRun
		DebugQuest.RestartCmdQuest()
	Else
		Log.CmdReady()
	EndIf
EndFunction
