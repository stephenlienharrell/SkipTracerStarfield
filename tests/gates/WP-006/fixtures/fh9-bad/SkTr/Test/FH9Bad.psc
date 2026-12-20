Scriptname SkTr:Test:FH9Bad extends Quest
{WP-006 positive control for tools/gates/wp-006/check-fh9.mjs: two globals that cgf could call, one waiting directly,
one starting a quest through an instance function. Never compiled, never shipped.}

Function WaitsInGlobal(String asVerb) Global
	Utility.Wait(1.0)
EndFunction

Function StartsThroughHelper(String asVerb) Global
	SkTr:Test:FH9Bad q = Game.GetFormFromFile(0x0A00, "SkipTracer.esm") as SkTr:Test:FH9Bad
	q.Helper()
EndFunction

Function Helper()
	Start()
EndFunction

Function NotReached() Global
	StartTimer(0.1, 1)
EndFunction
