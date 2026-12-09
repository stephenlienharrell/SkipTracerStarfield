Scriptname SkTr:DirectorQuest extends SkTr:Core:ManagerQuest
{SkTr_Director: hunt director (F-15; WP-047). One entry point Wake(reason) (E-03); every window stores its absolute due
time and timers are only wake-ups (E-06). M0 shell: inert until Core calls Init(); no state yet.}

String[] Function GetStateLines()
	String[] lines = new String[2]
	lines[0] = "director.phase=none"
	lines[1] = "director.timers=0"
	Return lines
EndFunction
