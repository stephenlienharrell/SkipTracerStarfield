Scriptname SkTr:DeviceQuest extends SkTr:Core:ManagerQuest
{SkTr_Device: tracker device and hidden terminal (F-43; WP-051). M0 shell: inert until Core calls Init(); no state yet.}

String[] Function GetStateLines()
	String[] lines = new String[1]
	lines[0] = "device.built=0"
	Return lines
EndFunction
