; PAP-DEBUG: player text through Debug functions, and Debug.Trace outside SkTr:Log
Scriptname SkTr:BadDebug extends Quest
Function Tell()
	Debug.Notification("You are wanted.")
	Debug.MessageBox("You are wanted.")
	Debug.Trace("direct trace")
EndFunction
