Scriptname SkTr200_P02_ReservedLength extends Quest
{WP-200 sample P02 (planted): one reserved word used as a name. Length is a keyword in Papyrus (the array length
member), so it cannot name a variable.}

Int[] iValues

Int Function CountValues()
	Int Length = iValues.Length ; PLANTED: reserved word Length as a variable name
	Return 0
EndFunction
