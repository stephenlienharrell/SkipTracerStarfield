Scriptname SkTr:MemoryQuest extends SkTr:Core:ManagerQuest
{SkTr_Memory: hunter memory (F-19; MASTER-PLAN §2.8, §2.10; final audit P-10). Holds DataVersion beside the struct array it
versions (the array arrives with WP-045). This quest has no aliases and is never stopped or restarted; SkTr:CoreQuest drives
the migration steps and writes DataVersion through SetDataVersion only.}

; 0 = never migrated (a fresh start or a save from before the plugin); SkTr:CoreQuest.DATA_VERSION is the target.
Int iDataVersion = 0

Int Function GetDataVersion()
	Return iDataVersion
EndFunction

Function SetDataVersion(Int aiVersion)
	iDataVersion = aiVersion
EndFunction

; Memory keeps its data whatever happens: Shutdown() leaves it inert but never stops the quest.

String[] Function GetStateLines()
	String[] lines = new String[2]
	lines[0] = "data_version=" + iDataVersion
	lines[1] = "memory.records=0"
	Return lines
EndFunction
