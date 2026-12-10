ScriptName SkTr_FH01Dbg extends ScriptObject
; WP-002 first-hour test 1, throwaway, never committed
Function Run() global
  Debug.Trace("SKTR|FH01|SkTr_FH01Dbg|trace")
  Debug.TraceUser("SkTr", "SKTR|FH01|SkTr_FH01Dbg|traceuser")
  Debug.Notification("SKTR FH01 SkTr_FH01Dbg ran")
EndFunction
