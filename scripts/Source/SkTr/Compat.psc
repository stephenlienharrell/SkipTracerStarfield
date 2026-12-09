Scriptname SkTr:Compat extends SkTr:Core:ManagerQuest
{SkTr_Compat: optional content detection (F-07; E-12). M0 shell: inert until Core calls Init(). WP-056 adds the probes
(Game.IsPluginInstalled first, then Game.GetFormFromFile with the 4-hex-digit local ID of a medium master) and the
booleans; this is the only script that may hard-code vanilla or Creation FormIDs (§2.4).}

String[] Function GetStateLines()
	String[] lines = new String[1]
	lines[0] = "compat.checked=0"
	Return lines
EndFunction
