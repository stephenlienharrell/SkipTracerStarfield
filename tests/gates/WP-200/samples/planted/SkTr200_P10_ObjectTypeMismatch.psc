Scriptname SkTr200_P10_ObjectTypeMismatch extends Quest
{WP-200 sample P10 (planted): one implicit conversion between unrelated object types: an Actor assigned to a variable
of the repo's own SkTr:Log type (it would need an explicit cast, and would be None).}

Function Wire()
	SkTr:Log kLog = Game.GetPlayer() ; PLANTED: object type mismatch (Actor to SkTr:Log)
	kLog.Info("P10", "wired")
EndFunction
