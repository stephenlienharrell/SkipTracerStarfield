ScriptName SkTr_WP205MQuest extends Quest
{WP-205 P5 throwaway: proves the Mutagen-written VMAD (script + object property) and stage fragment run in game.}

Message Property SkTr_Msg Auto Const

Event OnQuestInit()
    Debug.OpenUserLog("SkTr_Probe")
    Debug.TraceUser("SkTr_Probe", "SKTR|P5|MQUEST init property SkTr_Msg=" + SkTr_Msg)
    SetStage(10)
EndEvent
