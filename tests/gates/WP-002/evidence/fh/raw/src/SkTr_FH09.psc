ScriptName SkTr_FH09 extends ScriptObject
; WP-002 first-hour test 9, throwaway: two dependent cgf calls
Function Step1() global
  Debug.Trace("SKTR|FH09|step1|t=" + Utility.GetCurrentRealTime())
  Utility.Wait(0.5)
  Debug.Trace("SKTR|FH09|step1-after-wait|t=" + Utility.GetCurrentRealTime())
EndFunction
Function Step2() global
  Debug.Trace("SKTR|FH09|step2|t=" + Utility.GetCurrentRealTime())
EndFunction
