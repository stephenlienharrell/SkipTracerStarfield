ScriptName SkTr_FH05Quest extends Quest
; WP-002 first-hour test 5, throwaway: count OnInit / OnQuestInit firings
Event OnInit()
  Debug.Trace("SKTR|FH05|OnInit|running=" + IsRunning() + "|t=" + Utility.GetCurrentRealTime())
EndEvent
Event OnQuestInit()
  Debug.Trace("SKTR|FH05|OnQuestInit|t=" + Utility.GetCurrentRealTime())
EndEvent
