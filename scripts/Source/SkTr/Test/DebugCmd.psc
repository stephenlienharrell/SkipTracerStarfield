Scriptname SkTr:Test:DebugCmd extends Quest
{SkTr_DebugCmd: the console fallback when cgf does not work (plan/03 §8.1; final audit TP-34; WP-006). Not start-game-
enabled, not one of the §2.10 quests, no init line. Use: set SkTr_G_DbgArg1 (2, 3) to <n>, then setstage SkTr_DebugCmd
<code * 10>, then wait for SKTR|CMD|ready before the next command. Each stage fragment holds one call:
kmyQuest.RunStage(<stage>). The verbs run through SkTr:Debug.RunCode -> Submit, the same code path as cgf and the terminal
(and so, FH-9, in SkTr_Debug's timer event, never inside the stage fragment).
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
	Log.CmdReady()
EndEvent

Function RunStage(Int aiStage)
	Log.CmdRun(aiStage)
	DebugQuest.RunCode(aiStage / 10, SkTr_G_DbgArg1.GetValueInt(), SkTr_G_DbgArg2.GetValueInt(), SkTr_G_DbgArg3.GetValueInt())
	If RestartAfterRun
		DebugQuest.RestartCmdQuest()
	Else
		Log.CmdReady()
	EndIf
EndFunction
