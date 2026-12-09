Scriptname SkTr:AlertsQuest extends SkTr:Core:ManagerQuest
{SkTr_Alerts: Message alert queue (WP-051). Player text goes only through Message forms, never Debug.Notification or
MessageBox (D88, D205). M0 shell: inert until Core calls Init(); no state yet.}

String[] Function GetStateLines()
	String[] lines = new String[1]
	lines[0] = "alerts.queued=0"
	Return lines
EndFunction
