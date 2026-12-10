ScriptName SkTr_FH06b extends ScriptObject
Function Run() global
  Form f = Game.GetFormFromFile(0x0E93, "SFBGS003.esm")
  ActorBase ab = f as ActorBase
  Quest q = f as Quest
  Debug.Trace("SKTR|FH06b|asActorBase=" + ab + "|asQuest=" + q)
EndFunction
