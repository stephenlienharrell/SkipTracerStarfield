Scriptname SkTr:Debug extends Quest
{WP-006 positive control for check-reach.mjs: Submit skips the debug-mode check, Run reaches RunNow. Never compiled.}

Function Run(String asVerb) Global
	SkTr:Debug dq = Game.GetFormFromFile(0x080A, "SkipTracer.esm") as SkTr:Debug
	dq.Submit(asVerb)
	dq.RunNow(asVerb) ; bad: the cgf global reaches the way now (FH-9)
EndFunction

Function Submit(String asVerb)
	StartTimer(0.1, 14)
EndFunction

Function RunVerb(String asVerb)
	Dispatch(asVerb)
EndFunction

Function Dispatch(String asVerb)
EndFunction

Function DrainQueue()
	RunVerb("dump")
EndFunction

Function RunCode(Int aiCode)
	Dispatch("dump")
EndFunction

Function RunTerminalItem(Int aiCode)
	RunCode(aiCode)
EndFunction

Event ObjectReference.OnTerminalMenuItemRun(ObjectReference akSender, Int auiMenuItemID, TerminalMenu akTerminalBase, ObjectReference akTerminalRef)
	RunTerminalItem(auiMenuItemID)
EndEvent

Event OnTimer(Int aiTimerID)
	DrainQueue()
EndEvent
