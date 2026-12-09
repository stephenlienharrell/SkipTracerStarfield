; PAP-WAIT: a polling wait outside SkTr/Test
Scriptname SkTr:BadWait extends Quest
Function Poll()
	While True
		Utility.Wait(5.0)
	EndWhile
EndFunction
