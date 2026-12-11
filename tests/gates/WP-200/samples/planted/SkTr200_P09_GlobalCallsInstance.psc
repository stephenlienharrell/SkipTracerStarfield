Scriptname SkTr200_P09_GlobalCallsInstance extends Quest
{WP-200 sample P09 (planted): one call of an instance function from a Global function (a Global function has no Self).}

Int iCount

Function Bump()
	iCount += 1
EndFunction

Function BumpFromConsole() Global
	Bump() ; PLANTED: instance function called from a Global function
EndFunction
