Scriptname SkTr:SidesQuest extends SkTr:Core:ManagerQuest
{SkTr_Sides: side state machine (F-46; WP-070). States Neutral, Tracker, Fleet, Independent, Expelled; one entry point
RequestTransition(reason) (E-03). M0 shell: inert until Core calls Init(); no state yet.}

String[] Function GetStateLines()
	String[] lines = new String[3]
	lines[0] = "side=none"
	lines[1] = "rank.fleet=none"
	lines[2] = "rank.tracker=none"
	Return lines
EndFunction
