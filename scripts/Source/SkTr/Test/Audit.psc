Scriptname SkTr:Test:Audit extends Quest
{"dbg audit" (plan/03 §8.1; F-02; final audit P-29, TP-18). It shares no state
with the encounter code: it counts what the engine reports, never the mod's own counters, so a ref the mod has lost track
of still shows. Clean-up checks in later WPs expect this value. Attached to SkTr_DebugCmd (records: plugin/records/wp006-debug.yaml);
SkTr:Debug reaches it through its Audit property.
- spawned_loaded: loaded references carrying SkTr_KW_Spawned around the player [Unverified: that FindAllReferencesWithKeyword
  matches a keyword on the base object; WP-006's positive control (audit-control) settles it].
- aliases_filled: filled aliases of the encounter quests (EncounterAliases, filled by WP-048 and WP-049).
- enc_running: encounter quests the engine reports running (EncounterQuests, filled by WP-048 and WP-049).
Holds no reference beyond one function call.}

Keyword Property SkTr_KW_Spawned Auto Const Mandatory
ActorBase Property SkTr_Debug_AuditProbe Auto Const Mandatory
{a templated NPC (records as code; no Activator kind in the generator) that carries SkTr_KW_Spawned itself}
Quest[] Property EncounterQuests Auto Const
ReferenceAlias[] Property EncounterAliases Auto Const

; Search radius around the player in game units [Unverified: a radius that covers every loaded cell; WP-006 records the value
; that finds the control at the far end of the test cell].
Float Property AUDIT_RADIUS = 100000.0 AutoReadOnly

Int Function CountSpawnedLoaded()
	ObjectReference[] found = Game.GetPlayer().FindAllReferencesWithKeyword(SkTr_KW_Spawned, AUDIT_RADIUS)
	If found == None
		Return 0
	EndIf
	Return found.Length
EndFunction

Int Function CountAliasesFilled()
	Int n = 0
	If EncounterAliases == None
		Return 0
	EndIf
	Int i = 0
	While i < EncounterAliases.Length
		If EncounterAliases[i] != None && EncounterAliases[i].GetReference() != None
			n += 1
		EndIf
		i += 1
	EndWhile
	Return n
EndFunction

Int Function CountEncRunning()
	Int n = 0
	If EncounterQuests == None
		Return 0
	EndIf
	Int i = 0
	While i < EncounterQuests.Length
		If EncounterQuests[i] != None && EncounterQuests[i].IsRunning()
			n += 1
		EndIf
		i += 1
	EndWhile
	Return n
EndFunction

; Positive control (WP-006): one probe actor placed outside every bookkeeping list; "dbg audit" must then report it.
; Not persistent, delete when able (E-10); "dbg audit-clear" deletes it at once.
Bool Function PlaceControl()
	ObjectReference probe = Game.GetPlayer().PlaceAtMe(SkTr_Debug_AuditProbe, 1, False, False, True)
	Return probe != None
EndFunction

; Deletes every loaded audit probe; returns how many.
Int Function ClearControls()
	ObjectReference[] found = Game.GetPlayer().FindAllReferencesWithKeyword(SkTr_KW_Spawned, AUDIT_RADIUS)
	Int n = 0
	If found == None
		Return 0
	EndIf
	Int i = 0
	While i < found.Length
		If found[i] != None && found[i].GetBaseObject() == SkTr_Debug_AuditProbe
			found[i].Delete()
			n += 1
		EndIf
		i += 1
	EndWhile
	Return n
EndFunction
