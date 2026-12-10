Scriptname SkTr:NotifyBad extends Quest
{leaf-wp-005.1 positive control for check-no-notify.mjs: two calls the scan must flag. A comment that names Debug.Notification is not a hit.}

Function Bad()
	Debug.Notification("player text")
	debug.messagebox("more player text")
EndFunction
