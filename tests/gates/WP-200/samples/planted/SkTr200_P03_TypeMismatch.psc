Scriptname SkTr200_P03_TypeMismatch extends Quest
{WP-200 sample P03 (planted): one type error, a String assigned to an Int.}

Int iCount

Function Reset()
	Int iStart = "three" ; PLANTED: type mismatch (String to Int)
	iCount = iStart
EndFunction
