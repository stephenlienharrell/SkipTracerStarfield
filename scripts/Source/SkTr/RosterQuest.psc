Scriptname SkTr:RosterQuest extends SkTr:Core:ManagerQuest
{SkTr_Roster: named-hunter aliases and their alias scripts only (F-19; §2.10; P-10). Safe to stop and start. Every alias
that can hold a named hunter is Optional, Allow Disabled, Allow Dead, Allow Reserved, never reserves and carries no
packages (WP-012 tests it). M0 shell: no aliases yet (WP-045 adds them; an alias added to a running quest in an update is
filled by script in Migrate(), never by CK fill).}

String[] Function GetStateLines()
	String[] lines = new String[2]
	lines[0] = "roster.count=0"
	lines[1] = "actors.live=0"
	Return lines
EndFunction
