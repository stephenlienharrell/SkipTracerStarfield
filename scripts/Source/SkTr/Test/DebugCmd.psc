Scriptname SkTr:Test:DebugCmd extends Quest
{SkTr_DebugCmd: the console fallback when cgf does not work (plan/03 §8.1; final audit TP-34; WP-006). Not start-game-
enabled, not one of the §2.10 quests, no init line. Use: set SkTr_G_DbgArg1 (2, 3) to <n>, then setstage SkTr_DebugCmd
<code * 10>, then wait for SKTR|CMD|ready before the next command. Each stage fragment holds one call:
kmyQuest.RunStage(<stage>). The verbs run through SkTr:Debug.RunCode, the same code path as cgf and the terminal.
RestartAfterRun stays True unless the CK offers a repeat-stage setting that WP-006 proves (then set it False in the CK).}

SkTr:Log Property Log Auto Const Mandatory
SkTr:Debug Property DebugQuest Auto Const Mandatory
GlobalVariable Property SkTr_G_DbgArg1 Auto Const Mandatory
GlobalVariable Property SkTr_G_DbgArg2 Auto Const Mandatory
GlobalVariable Property SkTr_G_DbgArg3 Auto Const Mandatory
Bool Property RestartAfterRun = True Auto Const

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
