ScriptName SkTr_Harness044 extends Quest
{Dev-only test driver for WP-044 (leaf-wp-044.2). Never shipped: not in scripts/Source/, so tools/build.ps1 never
packs it; its quest is in the dev-only plugin SkTr_Harness044.esm (master Starfield.esm only), enabled only for the
WP-044 session. It reaches SkipTracer.esm only through Game.GetFormFromFile with the local IDs below (check-harness.mjs
keeps them equal to the lock) and calls the shipped SkTr:Encounters:GruntSlots on SkTr_Test_GruntSlots, so the code
under test is the code that ships. Design notes: docs/parts/WP-044/grunts.md.

On the first start (coc start, startup bat) it waits for the player's 3D, then:
  1. resolves every form it needs and Start()s SkTr_Test_GruntSlots;
  2. audit before: the loaded references carrying SkTr_KW_Spawned near the player (dbg audit's count), each listed
     (auditref) and split into live (not disabled, not deleted), pending (deleted) and kept (disabled only);
  3. spawns one grunt per slot through GruntSlots.SpawnGrunt: slot 0 tier 1 Tracker, 1 tier 1 Fleet, 2 tier 2
     Tracker, 3 tier 2 Fleet, at the player, and logs what each actor is (keyword, tier keyword, faction, base, slot);
     each is made essential (on the reference): Tracker and Fleet fight (D64) and a dead grunt is left to the engine
     by design (P-21), so the living-grunt cleanup needs four living grunts (bor run 1 lost one);
  4. after SettleSeconds: whether each grunt wears its pool's suit item (and, as facts for the reader: its helmet,
     whether its 3D is loaded, whether it is in combat, whether it is dead), the audit count and the filled slot count;
  5. control: a second spawn into the filled slot 0 must be refused (fixed slots are never overwritten, D24);
  6. GruntSlots.CleanupAll(), then per slot: alias empty, reference disabled and deleted;
  7. steps 3-6 run in Exercise(), which clears its Actor variables and returns, so no harness variable (nor a
     compiler temp) holds a grunt at the after audit (E-10; bor run 2: grunts.md "Bor run 2 finding");
  8. Run() then polls the raw audit until it is back to the before count (at most GoneTimeout, 60 s as in plan/02
     E2) and logs the after audit; if still above, a late audit after at most LateTimeout more (a fact only);
  9. stops the quest, writes the DONE line and, with QuitWhenDone, quits the game (WP-205 P2).
It prints facts only; tools/gates/wp-044/check-session.mjs decides. The word of a failing check is never printed
(tools/pc/sktr_game.py counts it as a harness failure). Lines (user log LogName and the Papyrus log):
  SKTR|H044|START when=<start>
  SKTR|H044|ready|p3d=<bool> waited=<s>
  SKTR|H044|forms|quest=<q> slots=<GruntSlots> kw=<kw> kwt1=<kw> kwt2=<kw> factr=<fac> facfl=<fac> armtr=<armor> armfl=<armor>
  SKTR|H044|quest|started=<bool> running=<bool> filled=<n>
  SKTR|H044|auditref|phase=<p> i=<k> ref=<ref> base=<form> disabled=<yes|no> deleted=<yes|no> dead=<yes|no|na> dist=<units>
  SKTR|H044|audit|phase=before count=<n> live=<n> pending=<n> kept=<n>
  SKTR|H044|spawn|slot=<i> tier=<t> pool=<tracker|fleet> actor=<ref> got=<yes|no> inslot=<yes|no> kw=<yes|no> tierkw=<yes|no> otherkw=<yes|no> fac=<yes|no> enabled=<yes|no> base=<form> want=<form> lvlbase=<form>
  SKTR|H044|look|slot=<i> suit=<yes|no> item=<armor> helmet=<yes|no> p3d=<yes|no> combat=<yes|no> dead=<yes|no>
  SKTR|H044|audit|phase=spawned count=<n> live=<n> pending=<n> kept=<n> filled=<n>
  SKTR|H044|refill|slot=0 refused=<yes|no> filled=<n>
  SKTR|H044|cleanup|removed=<n> filled=<n>
  SKTR|H044|gone|slot=<i> aliasempty=<yes|no> disabled=<yes|no> deleted=<yes|no> dead=<yes|no>
  SKTR|H044|audit|phase=after count=<n> live=<n> pending=<n> kept=<n> waited=<s>
  SKTR|H044|audit|phase=late count=<n> live=<n> pending=<n> kept=<n> waited=<s>
  SKTR|H044|stop|running=<bool>
  SKTR|DONE|H044|slots=<n> spawned=<n> gone=<n>}

String Property LogName = "SkTr_Harness044" Auto Const
String Property CorePlugin = "SkipTracer.esm" Auto Const
Int Property TestQuestId = 0 Auto Const
{SkTr_Test_GruntSlots}
Int Property KwSpawnedId = 0 Auto Const
{SkTr_KW_Spawned}
Int Property KwTier1Id = 0 Auto Const
Int Property KwTier2Id = 0 Auto Const
Int Property FacTrackerId = 0 Auto Const
{SkTr_Fac_TrackerHunters}
Int Property FacFleetId = 0 Auto Const
{SkTr_Fac_FleetHunters}
Int Property NpcT1TrackerId = 0 Auto Const
Int Property NpcT1FleetId = 0 Auto Const
Int Property NpcT2TrackerId = 0 Auto Const
Int Property NpcT2FleetId = 0 Auto Const
Int Property ArmorTrackerId = 0 Auto Const
{the Tracker suit's ARMO (an item of SkTr_Outfit_Grunt_Tracker)}
String Property ArmorTrackerPlugin = "SFBGS003.esm" Auto Const
Int Property ArmorFleetId = 0 Auto Const
{the Fleet suit's ARMO (an item of SkTr_Outfit_Grunt_Fleet)}
String Property ArmorFleetPlugin = "Starfield.esm" Auto Const
Int Property HelmetFleetId = 0 Auto Const
{the Fleet helmet's ARMO (the second item of SkTr_Outfit_Grunt_Fleet; a fact in the look line, not a decision)}
Float Property AuditRadius = 100000.0 Auto Const
{the dbg audit radius (SkTr:Test:Audit.AUDIT_RADIUS)}
Float Property GoneTimeout = 60.0 Auto Const
{seconds the after audit waits for the raw count to come back to the before count (plan/02 E2: within 60 s)}
Float Property LateTimeout = 120.0 Auto Const
{extra seconds before the late audit, only when the after audit is still above the before count (a fact, not a gate)}
Bool Property QuitWhenDone = True Auto Const
Float Property ReadyTimeout = 300.0 Auto Const
Float Property SettleSeconds = 10.0 Auto Const
{seconds after the player's 3D loads before the first spawn, and again after the spawns before the look check}

Int Property SLOTS = 4 AutoReadOnly

Bool bRan = False
Int nSpawnedAll = 0

Function Line(String s)
	Debug.TraceUser(LogName, s)
	Debug.Trace("SkTr_Harness044 " + s)
EndFunction

String Function YesNo(Bool b)
	If b
		Return "yes"
	EndIf
	Return "no"
EndFunction

Form Function Own(Int aiId)
	Return Game.GetFormFromFile(aiId, CorePlugin)
EndFunction

Event OnQuestInit()
	Debug.OpenUserLog(LogName)
	Run("start")
EndEvent

; The raw dbg-audit count: loaded references carrying akKw around the player. Holds them only for this call.
Int Function AuditCount(Keyword akKw)
	If akKw == None
		Return -1
	EndIf
	ObjectReference[] found = Game.GetPlayer().FindAllReferencesWithKeyword(akKw, AuditRadius)
	If found == None
		Return 0
	EndIf
	Int n = found.Length
	found = None
	Return n
EndFunction

; The audit with its detail: one auditref line per reference found (FormID, base, IsDisabled, IsDeleted, IsDead for an
; actor, distance to the player), then the audit line with the raw count split into live (neither disabled nor
; deleted), pending (deleted, waiting for the engine to unload it) and kept (disabled, not deleted). asExtra is added
; to the audit line. Holds the references only for this call (every variable is cleared before it returns).
Int Function AuditReport(Keyword akKw, String asPhase, String asExtra)
	If akKw == None
		Line("SKTR|H044|audit|phase=" + asPhase + " count=-1 live=-1 pending=-1 kept=-1" + asExtra)
		Return -1
	EndIf
	Actor p = Game.GetPlayer()
	ObjectReference[] found = p.FindAllReferencesWithKeyword(akKw, AuditRadius)
	Int n = 0
	If found != None
		n = found.Length
	EndIf
	Int live = 0
	Int pending = 0
	Int kept = 0
	Int j = 0
	While j < n
		ObjectReference r = found[j]
		If r != None
			Bool dis = r.IsDisabled()
			Bool del = r.IsDeleted()
			If del
				pending += 1
			ElseIf dis
				kept += 1
			Else
				live += 1
			EndIf
			String dead = "na"
			Actor ra = r as Actor
			If ra != None
				dead = YesNo(ra.IsDead())
			EndIf
			ra = None
			Line("SKTR|H044|auditref|phase=" + asPhase + " i=" + j + " ref=" + r + " base=" + r.GetBaseObject() + " disabled=" + YesNo(dis) + " deleted=" + YesNo(del) + " dead=" + dead + " dist=" + p.GetDistance(r))
		Else
			live += 1
			Line("SKTR|H044|auditref|phase=" + asPhase + " i=" + j + " ref=None base=None disabled=no deleted=no dead=na dist=-1")
		EndIf
		r = None
		j += 1
	EndWhile
	found = None
	Line("SKTR|H044|audit|phase=" + asPhase + " count=" + n + " live=" + live + " pending=" + pending + " kept=" + kept + asExtra)
	Return n
EndFunction

Function Run(String asWhen)
	If bRan
		Return
	EndIf
	bRan = True
	Line("SKTR|H044|START when=" + asWhen)
	Actor p = Game.GetPlayer()
	Float waited = 0.0
	While !p.Is3DLoaded() && waited < ReadyTimeout
		Utility.Wait(0.5)
		waited += 0.5
	EndWhile
	Line("SKTR|H044|ready|p3d=" + p.Is3DLoaded() + " waited=" + waited)
	Utility.Wait(SettleSeconds)

	Quest q = Own(TestQuestId) as Quest
	SkTr:Encounters:GruntSlots gs = q as SkTr:Encounters:GruntSlots
	Keyword kw = Own(KwSpawnedId) as Keyword
	Keyword kwt1 = Own(KwTier1Id) as Keyword
	Keyword kwt2 = Own(KwTier2Id) as Keyword
	Faction factr = Own(FacTrackerId) as Faction
	Faction facfl = Own(FacFleetId) as Faction
	Armor armtr = Game.GetFormFromFile(ArmorTrackerId, ArmorTrackerPlugin) as Armor
	Armor armfl = Game.GetFormFromFile(ArmorFleetId, ArmorFleetPlugin) as Armor
	Line("SKTR|H044|forms|quest=" + q + " slots=" + gs + " kw=" + kw + " kwt1=" + kwt1 + " kwt2=" + kwt2 + " factr=" + factr + " facfl=" + facfl + " armtr=" + armtr + " armfl=" + armfl)
	If gs == None
		Line("SKTR|DONE|H044|slots=0 spawned=0 gone=0")
		Finish()
		Return
	EndIf
	Bool started = q.Start()
	Line("SKTR|H044|quest|started=" + started + " running=" + q.IsRunning() + " filled=" + gs.CountFilled())
	Int before = AuditReport(kw, "before", "")

	; spawn, look, refill, cleanup and gone run in Exercise(); when it returns, its variables (and the compiler's temps)
	; are gone, so from here on the harness holds no reference but the player
	Int nGone = Exercise(q, gs, kw, kwt1, kwt2, factr, facfl, armtr, armfl)
	Int nSpawned = nSpawnedAll

	Float gw = 0.0
	Int left = AuditCount(kw)
	While left > before && gw < GoneTimeout
		Utility.Wait(1.0)
		gw += 1.0
		left = AuditCount(kw)
	EndWhile
	left = AuditReport(kw, "after", " waited=" + gw)
	If left > before
		Float lw = 0.0
		While left > before && lw < LateTimeout
			Utility.Wait(1.0)
			lw += 1.0
			left = AuditCount(kw)
		EndWhile
		AuditReport(kw, "late", " waited=" + (gw + lw))
	EndIf

	q.Stop()
	Utility.Wait(1.0)
	Line("SKTR|H044|stop|running=" + q.IsRunning())
	Line("SKTR|DONE|H044|slots=" + SLOTS + " spawned=" + nSpawned + " gone=" + nGone)
	Finish()
EndFunction

; Steps 3-6: spawns one grunt per slot, logs it, checks the suits, the refill control, CleanupAll and that every grunt
; is gone; returns how many are gone (nSpawnedAll is set). Every Actor variable is cleared before it returns.
Int Function Exercise(Quest q, SkTr:Encounters:GruntSlots gs, Keyword kw, Keyword kwt1, Keyword kwt2, Faction factr, Faction facfl, Armor armtr, Armor armfl)
	Actor p = Game.GetPlayer()
	Actor[] spawned = new Actor[4]
	Int[] tiers = new Int[4]
	Int[] pools = new Int[4]
	tiers[0] = gs.TIER_1
	pools[0] = gs.POOL_TRACKER
	tiers[1] = gs.TIER_1
	pools[1] = gs.POOL_FLEET
	tiers[2] = gs.TIER_2
	pools[2] = gs.POOL_TRACKER
	tiers[3] = gs.TIER_2
	pools[3] = gs.POOL_FLEET
	Int nSpawned = 0
	Int i = 0
	While i < SLOTS
		Actor a = gs.SpawnGrunt(i, tiers[i], pools[i], p)
		spawned[i] = a
		Keyword tierKw = kwt1
		Keyword otherKw = kwt2
		If tiers[i] == gs.TIER_2
			tierKw = kwt2
			otherKw = kwt1
		EndIf
		Faction fac = factr
		Form want = Own(NpcT1TrackerId)
		String pool = "tracker"
		If pools[i] == gs.POOL_FLEET
			fac = facfl
			pool = "fleet"
			want = Own(NpcT1FleetId)
			If tiers[i] == gs.TIER_2
				want = Own(NpcT2FleetId)
			EndIf
		ElseIf tiers[i] == gs.TIER_2
			want = Own(NpcT2TrackerId)
		EndIf
		If a != None
			a.SetEssential(True)
			nSpawned += 1
			ObjectReference inSlot = (q.GetAlias(gs.FirstSlotAliasId + i) as ReferenceAlias).GetReference()
			Line("SKTR|H044|spawn|slot=" + i + " tier=" + tiers[i] + " pool=" + pool + " actor=" + a + " got=yes inslot=" + YesNo(inSlot == a) + " kw=" + YesNo(a.HasKeyword(kw)) + " tierkw=" + YesNo(a.HasKeyword(tierKw)) + " otherkw=" + YesNo(a.HasKeyword(otherKw)) + " fac=" + YesNo(a.IsInFaction(fac)) + " enabled=" + YesNo(!a.IsDisabled()) + " base=" + a.GetBaseObject() + " want=" + want + " lvlbase=" + a.GetLeveledActorBase())
			inSlot = None
		Else
			Line("SKTR|H044|spawn|slot=" + i + " tier=" + tiers[i] + " pool=" + pool + " actor=None got=no inslot=no kw=no tierkw=no otherkw=no fac=no enabled=no base=None want=" + want + " lvlbase=None")
		EndIf
		a = None
		i += 1
	EndWhile
	nSpawnedAll = nSpawned

	Armor helmfl = Game.GetFormFromFile(HelmetFleetId, ArmorFleetPlugin) as Armor
	Utility.Wait(SettleSeconds)
	i = 0
	While i < SLOTS
		Armor item = armtr
		String helm = "none"
		If pools[i] == gs.POOL_FLEET
			item = armfl
		EndIf
		If spawned[i] != None
			If pools[i] == gs.POOL_FLEET
				helm = YesNo(spawned[i].IsEquipped(helmfl))
			EndIf
			Line("SKTR|H044|look|slot=" + i + " suit=" + YesNo(spawned[i].IsEquipped(item)) + " item=" + item + " helmet=" + helm + " p3d=" + YesNo(spawned[i].Is3DLoaded()) + " combat=" + YesNo(spawned[i].IsInCombat()) + " dead=" + YesNo(spawned[i].IsDead()))
		Else
			Line("SKTR|H044|look|slot=" + i + " suit=no item=" + item + " helmet=none p3d=no combat=no dead=no")
		EndIf
		i += 1
	EndWhile
	AuditReport(kw, "spawned", " filled=" + gs.CountFilled())

	; control: slot 0 is filled, so a second spawn into it must be refused (and must not replace the grunt in it)
	Actor again = gs.SpawnGrunt(0, gs.TIER_1, gs.POOL_TRACKER, p)
	Line("SKTR|H044|refill|slot=0 refused=" + YesNo(again == None) + " filled=" + gs.CountFilled())
	If again != None
		again.Disable()
		again.Delete()
	EndIf
	again = None

	Int removed = gs.CleanupAll()
	Line("SKTR|H044|cleanup|removed=" + removed + " filled=" + gs.CountFilled())
	Int nGone = 0
	i = 0
	While i < SLOTS
		Bool aliasEmpty = (q.GetAlias(gs.FirstSlotAliasId + i) as ReferenceAlias).GetReference() == None
		If spawned[i] != None
			Bool dis = spawned[i].IsDisabled()
			Bool del = spawned[i].IsDeleted()
			If aliasEmpty && dis && del
				nGone += 1
			EndIf
			Line("SKTR|H044|gone|slot=" + i + " aliasempty=" + YesNo(aliasEmpty) + " disabled=" + YesNo(dis) + " deleted=" + YesNo(del) + " dead=" + YesNo(spawned[i].IsDead()))
		Else
			Line("SKTR|H044|gone|slot=" + i + " aliasempty=" + YesNo(aliasEmpty) + " disabled=no deleted=no dead=no")
		EndIf
		spawned[i] = None
		i += 1
	EndWhile
	spawned = None
	Return nGone
EndFunction

Function Finish()
	If QuitWhenDone
		Utility.Wait(2.0)
		Debug.QuitGame()
	EndIf
EndFunction
