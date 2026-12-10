ScriptName SkTr_FH01Rel2 extends ScriptObject
; WP-002 test 1, -release build with a non-debug side effect (adds 7 credits) to prove it ran
Function Run() global
  Debug.Trace("SKTR|FH01|SkTr_FH01Rel2|trace")
  Game.GetPlayer().AddItem(Game.GetFormFromFile(0x0000000F, "Starfield.esm"), 7)
EndFunction
