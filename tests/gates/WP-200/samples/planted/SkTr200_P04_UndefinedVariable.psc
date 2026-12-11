Scriptname SkTr200_P04_UndefinedVariable extends Quest
{WP-200 sample P04 (planted): one undefined identifier.}

Int iCount

Function Bump()
	iCount += 1
	iMissing += 1 ; PLANTED: undefined variable
EndFunction
