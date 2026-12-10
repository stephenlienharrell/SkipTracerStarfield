ScriptName SkTr_FH06 extends ScriptObject
; WP-002 first-hour test 6, throwaway
Function Run() global
  Form f = Game.GetFormFromFile(0x0E93, "SFBGS003.esm")
  Debug.Trace("SKTR|FH06|result=" + f)
  If f
    Debug.Trace("SKTR|FH06|formid=" + f.GetFormID())
  EndIf
  Debug.Notification("SKTR FH06 " + f)
EndFunction
