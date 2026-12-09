; PAP-BLOCK: an If that is never closed
Scriptname SkTr:BadBlock extends Quest
Function Check(Int a)
	If a > 1
		a = 2
EndFunction
