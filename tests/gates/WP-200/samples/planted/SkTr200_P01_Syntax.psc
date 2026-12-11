Scriptname SkTr200_P01_Syntax extends Quest
{WP-200 sample P01 (planted): one syntax error, an unclosed parenthesis in an assignment.}

Int iCount

Function Bump()
	iCount = (iCount + 1 ; PLANTED: syntax (unclosed parenthesis)
	Debug.Trace("SKTR|P01|count=" + iCount)
EndFunction
