ScriptName SkTr_FH08B Hidden
; WP-002 first-hour test 8b, throwaway: have the nearest NPC of a base say the own-plugin topic of SkTr_Proto_FH08B.esm
Function Speak(int aiTopicId, int aiBaseId) global
  Actor p = Game.GetPlayer()
  Topic t = Game.GetFormFromFile(aiTopicId, "SkTr_Proto_FH08B.esm") as Topic
  Actor a = Game.FindClosestReferenceOfTypeFromRef(Game.GetFormFromFile(aiBaseId, "Starfield.esm"), p, 5000.0) as Actor
  a.Say(t, None, false, p)
  Debug.Trace("SKTR|FH08B|Say|topic=" + t + "|actor=" + a + "|t=" + Utility.GetCurrentRealTime())
EndFunction
