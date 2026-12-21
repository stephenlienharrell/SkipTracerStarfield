Scriptname SkTr:Encounters:GruntSlots extends Quest
{Grunt alias slots (WP-044; F-22, F-30; D24; final audit P-21, P-29, RT-06, RT-34). Attached to a quest that owns a row of
fixed reference alias slots (IDs FirstSlotAliasId .. FirstSlotAliasId + SlotCount - 1, each Optional): the WP-044 test
quest SkTr_Test_GruntSlots and, from WP-048 on, every encounter quest that brings grunts.

- Spawn: a fresh actor from one of the four fixed tier templates (SkTr_Grunt_T<tier>_<pool>, each templated on our own
  leveled list SkTr_LL_Grunt_T<tier>_<pool>), placed not persistent, initially disabled and delete-when-able (E-10), put
  into its faction suit while still disabled, forced into its slot alias, then enabled. The suit is set as BOTH outfits a
  Starfield actor has: the default outfit (SetOutfit(suit)) and the space outfit (SetOutfit(suit, True); the parameter
  is still named abSleepOutfit, but in Starfield it sets the NPC_ SOFT "Space Outfit", which vanilla UC08 and SFBGS038
  set this way). The templates take Inventory (outfits included) from vanilla leveled actors, and a vanilla space outfit
  left in place is worn instead of our suit when the engine shows the space outfit (WP-044 bor run 1: both Crimson Fleet
  grunts, B11). Every template carries SkTr_KW_Spawned (P-29), so "dbg audit" counts what this script made.
- Patent rule D24: grunts are only ever fresh spawns from these fixed templates. A slot that holds a grunt is never
  overwritten, nothing is promoted, and nothing here reads or changes any other actor.
- Cleanup (F-22 as rewritten by P-21/RT-06): the reference is read from the slot, the slot alias is cleared, then a
  living grunt is disabled and deleted from that reference (read back: IsDisabled and IsDeleted, retried once, a warning
  if the engine still refuses); a dead grunt is left to the engine (delete-when-able), so its body stays lootable while
  the player is near, unless the caller is the watchdog path (abDeleteBodies). While CleanupAll runs no slot can be
  reserved, and a spawn that was already between its reservation and ForceRefTo when its slot was cleared empties its
  own slot when it finishes (a per-slot clear count taken at the reservation), so no grunt is left behind by a spawn
  that overlapped a cleanup. Whether cleanup may run at all (CanCleanup: player away, no scene, no
  capture) is the encounter quest's decision (WP-048), not this script's.
- Every cleanup and spawn log line names the quest (Self prints "SkTr:Encounters:GruntSlots <...>"), so the bor
  evidence filter (Papyrus lines with "sktr", "error" or "warning") keeps them.
- No Actor or ObjectReference is kept in a script variable: the slot aliases are the only holders (RT-34); cleanup holds
  the reference in a function-local variable read before Clear(). Counts come
  from the slots themselves, never from RefCollectionAlias.GetCount.
- The guard covers only this script's own reservation flags (MASTER-PLAN section 2.4 rule a): two callers can never fill one
  slot, because a slot is reserved before the latent PlaceActorAtMe and released after ForceRefTo. No Wait anywhere
  (PAP-WAIT): an overlap with a cleanup is settled by the clear count, not by waiting.}

SkTr:Log Property Log Auto Const Mandatory
Keyword Property SkTr_KW_Spawned Auto Const Mandatory
{carried by every grunt template; checked on each spawn (a template without it is refused: P-29)}

ActorBase Property Grunt_T1_Tracker Auto Const
ActorBase Property Grunt_T1_Fleet Auto Const
ActorBase Property Grunt_T2_Tracker Auto Const
ActorBase Property Grunt_T2_Fleet Auto Const
Outfit Property Outfit_Tracker Auto Const
{faction suit of the Tracker-side pool; None keeps the template's own outfit}
Outfit Property Outfit_Fleet Auto Const
{faction suit of the Fleet-side pool; None keeps the template's own outfit}

Int Property FirstSlotAliasId = 0 Auto Const
{alias ID of slot 0; slots are this ID and the next SlotCount - 1 IDs}
Int Property SlotCount = 4 Auto Const
{number of fixed grunt slots on this quest (at most MAX_SLOTS)}

Int Property TIER_1 = 1 AutoReadOnly
Int Property TIER_2 = 2 AutoReadOnly
Int Property POOL_TRACKER = 1 AutoReadOnly
Int Property POOL_FLEET = 2 AutoReadOnly
Int Property MAX_SLOTS = 30 AutoReadOnly
; PlaceActorAtMe level modifier (ObjectReference.psc: 0 easy, 1 medium, 2 hard, 3 boss, 4 none) per tier [Proposed:
; tier 1 easy, tier 2 medium; docs/parts/WP-044/grunts.md].
Int Property LEVELMOD_T1 = 0 AutoReadOnly
Int Property LEVELMOD_T2 = 1 AutoReadOnly

Guard SlotGuard ProtectsFunctionLogic

; bFilling[i]: slot i is being filled right now (between the reservation and ForceRefTo). iCleared[i]: how many times
; slot i was cleared (a spawn compares it at the end with the count it took at its reservation). bCleaning: CleanupAll
; is running, so no slot may be reserved. Made in OnQuestInit (one-time setup, E-01); made again under the guard if a
; save from before the quest started (or from before iCleared existed) lacks them.
Bool[] bFilling
Int[] iCleared
Bool bCleaning = False

Event OnQuestInit()
	MakeFillingFlags()
EndEvent

Function MakeFillingFlags()
	LockGuard SlotGuard
		If bFilling == None
			bFilling = new Bool[MAX_SLOTS]
		EndIf
		If iCleared == None
			iCleared = new Int[MAX_SLOTS]
		EndIf
	EndLockGuard
EndFunction

; ---------------------------------------------------------------- lookups

ActorBase Function TemplateFor(Int aiTier, Int aiPool)
	If aiTier == TIER_1 && aiPool == POOL_TRACKER
		Return Grunt_T1_Tracker
	ElseIf aiTier == TIER_1 && aiPool == POOL_FLEET
		Return Grunt_T1_Fleet
	ElseIf aiTier == TIER_2 && aiPool == POOL_TRACKER
		Return Grunt_T2_Tracker
	ElseIf aiTier == TIER_2 && aiPool == POOL_FLEET
		Return Grunt_T2_Fleet
	EndIf
	Return None
EndFunction

Outfit Function OutfitFor(Int aiPool)
	If aiPool == POOL_TRACKER
		Return Outfit_Tracker
	ElseIf aiPool == POOL_FLEET
		Return Outfit_Fleet
	EndIf
	Return None
EndFunction

Int Function LevelModFor(Int aiTier)
	If aiTier == TIER_2
		Return LEVELMOD_T2
	EndIf
	Return LEVELMOD_T1
EndFunction

Bool Function IsValidSlot(Int aiSlot)
	Return aiSlot >= 0 && aiSlot < SlotCount && SlotCount <= MAX_SLOTS
EndFunction

ReferenceAlias Function SlotAlias(Int aiSlot)
	If !IsValidSlot(aiSlot)
		Return None
	EndIf
	Return GetAlias(FirstSlotAliasId + aiSlot) as ReferenceAlias
EndFunction

; ---------------------------------------------------------------- reservation (own variable only, section 2.4 rule a)

; Reserves slot aiSlot for one spawn. Returns the slot's clear count at the reservation (0 or more), or -1 when the
; slot is being filled already or CleanupAll is running.
Int Function TryReserve(Int aiSlot)
	If bFilling == None || iCleared == None
		MakeFillingFlags()
	EndIf
	Int got = -1
	LockGuard SlotGuard
		If !bCleaning && !bFilling[aiSlot]
			bFilling[aiSlot] = True
			got = iCleared[aiSlot]
		EndIf
	EndLockGuard
	Return got
EndFunction

; Releases the reservation. Returns True when the slot was not cleared since the reservation (aiClearedAtReserve) and
; no CleanupAll is running, i.e. the spawn may stand.
Bool Function Release(Int aiSlot, Int aiClearedAtReserve)
	Bool stands = False
	LockGuard SlotGuard
		bFilling[aiSlot] = False
		stands = !bCleaning && iCleared[aiSlot] == aiClearedAtReserve
	EndLockGuard
	Return stands
EndFunction

; Counts one clear of slot aiSlot (read by a spawn that overlapped it).
Function CountClear(Int aiSlot)
	If iCleared == None
		MakeFillingFlags()
	EndIf
	LockGuard SlotGuard
		iCleared[aiSlot] = iCleared[aiSlot] + 1
	EndLockGuard
EndFunction

Function SetCleaning(Bool abOn)
	LockGuard SlotGuard
		bCleaning = abOn
	EndLockGuard
EndFunction

; ---------------------------------------------------------------- spawn

; Spawns one grunt of the given tier (TIER_1, TIER_2) and pool (POOL_TRACKER, POOL_FLEET) at akAt into slot aiSlot.
; Returns the actor, or None (and logs why) when the slot is not valid, holds a grunt already or is being filled, the
; template is not set or lacks SkTr_KW_Spawned, or the engine placed nothing. Never overwrites a filled slot (D24).
Actor Function SpawnGrunt(Int aiSlot, Int aiTier, Int aiPool, ObjectReference akAt)
	ReferenceAlias slot = SlotAlias(aiSlot)
	If slot == None
		If Log.ErrorOn()
			Log.Error("Enc", "grunt spawn refused: no slot alias " + aiSlot + " on " + Self)
		EndIf
		Return None
	EndIf
	ActorBase base = TemplateFor(aiTier, aiPool)
	If base == None || akAt == None
		If Log.ErrorOn()
			Log.Error("Enc", "grunt spawn refused: slot " + aiSlot + " tier " + aiTier + " pool " + aiPool + " template " + base + " at " + akAt)
		EndIf
		Return None
	EndIf
	If !base.HasKeyword(SkTr_KW_Spawned)
		If Log.ErrorOn()
			Log.Error("Enc", "grunt spawn refused: template " + base + " lacks SkTr_KW_Spawned (P-29)")
		EndIf
		Return None
	EndIf
	If slot.GetReference() != None
		If Log.WarnOn()
			Log.Warn("Enc", "grunt spawn refused: slot " + aiSlot + " already holds " + slot.GetReference())
		EndIf
		Return None
	EndIf
	Int clearedAtReserve = TryReserve(aiSlot)
	If clearedAtReserve < 0
		If Log.WarnOn()
			Log.Warn("Enc", "grunt spawn refused: slot " + aiSlot + " is being filled or cleaned up")
		EndIf
		Return None
	EndIf
	; not persistent, initially disabled, delete when able (E-10); the alias keeps it while the slot holds it
	Actor a = akAt.PlaceActorAtMe(base, LevelModFor(aiTier), None, False, True, True)
	If a == None
		Release(aiSlot, clearedAtReserve)
		If Log.ErrorOn()
			Log.Error("Enc", "grunt spawn failed: PlaceActorAtMe gave None for " + base)
		EndIf
		Return None
	EndIf
	Outfit suit = OutfitFor(aiPool)
	If suit != None
		a.SetOutfit(suit, False)
		a.SetOutfit(suit, True)
	EndIf
	slot.ForceRefTo(a)
	If !Release(aiSlot, clearedAtReserve)
		; the slot was cleared (or CleanupAll ran) while this spawn was placing: the grunt is never enabled, and the slot
		; is emptied again so nothing of this spawn is left behind
		ClearSlot(aiSlot, True)
		If Log.WarnOn()
			Log.Warn("Enc", "grunt spawn into slot " + aiSlot + " on " + Self + " overlapped a cleanup; " + a + " removed again")
		EndIf
		Return None
	EndIf
	a.Enable()
	If Log.InfoOn()
		Log.Info("Enc", "grunt spawned on " + Self + " slot=" + aiSlot + " tier=" + aiTier + " pool=" + aiPool + " ref=" + a + " base=" + base)
	EndIf
	Return a
EndFunction

; ---------------------------------------------------------------- cleanup

; Empties one slot. Returns 1 when the slot held a reference, 0 when it was empty. A living grunt is disabled and
; deleted; a dead one is left to the engine (delete-when-able) unless abDeleteBodies (the watchdog path, F-22).
Int Function ClearSlot(Int aiSlot, Bool abDeleteBodies = False)
	ReferenceAlias slot = SlotAlias(aiSlot)
	If slot == None
		Return 0
	EndIf
	; the reference is read before Clear() and the work below uses only this local copy, never the alias again
	ObjectReference ref = slot.GetReference()
	slot.Clear()
	CountClear(aiSlot)
	If ref == None
		Return 0
	EndIf
	Actor a = ref as Actor
	If a != None && a.IsDead() && !abDeleteBodies
		If Log.InfoOn()
			Log.Info("Enc", "grunt slot " + aiSlot + " on " + Self + " cleared; body " + ref + " left to the engine")
		EndIf
		Return 1
	EndIf
	ref.Disable()
	If !ref.IsDisabled()
		ref.Disable()
	EndIf
	ref.Delete()
	If !ref.IsDeleted()
		ref.Delete()
	EndIf
	If !ref.IsDisabled() || !ref.IsDeleted()
		If Log.WarnOn()
			Log.Warn("Enc", "grunt slot " + aiSlot + " on " + Self + " cleared but " + ref + " disabled=" + ref.IsDisabled() + " deleted=" + ref.IsDeleted())
		EndIf
	ElseIf Log.InfoOn()
		Log.Info("Enc", "grunt slot " + aiSlot + " on " + Self + " cleared; " + ref + " disabled and deleted")
	EndIf
	Return 1
EndFunction

; Empties every slot; returns how many held a reference. No slot can be reserved while it runs; a spawn that was
; already placing when its slot was cleared removes its own grunt when it finishes (SpawnGrunt, Release).
Int Function CleanupAll(Bool abDeleteBodies = False)
	SetCleaning(True)
	Int n = 0
	Int i = 0
	While i < SlotCount && i < MAX_SLOTS
		n += ClearSlot(i, abDeleteBodies)
		i += 1
	EndWhile
	SetCleaning(False)
	If Log.InfoOn()
		Log.Info("Enc", "grunt cleanup on " + Self + ": " + n + " of " + SlotCount + " slots held a grunt")
	EndIf
	Return n
EndFunction

; Number of slots that hold a reference now (read from the aliases, never from a counter of ours).
Int Function CountFilled()
	Int n = 0
	Int i = 0
	While i < SlotCount && i < MAX_SLOTS
		ReferenceAlias slot = SlotAlias(i)
		If slot != None && slot.GetReference() != None
			n += 1
		EndIf
		i += 1
	EndWhile
	Return n
EndFunction
