ScriptName SkTr_Proto014 extends Quest
{Dev-only prototype and test driver for WP-014 (gates G-19 player capture transport, G-59 hunter survival; leaf-wp-014.2).
Never shipped: not in scripts/Source/, so tools/build.ps1 never packs it; its quest SkTr_Proto014_Quest is in the dev-only
plugin SkTr_Proto_WP014.esm (master Starfield.esm only), enabled only for the WP-014 sessions. It reaches SkipTracer.esm
only through Game.GetFormFromFile with the local IDs of plugin/records/formids.lock.json (check-harness.mjs keeps them
equal). Design and the reasons behind each step: docs/parts/WP-014/capture-design.md.

One build of the plugin per session plan (wp014_runs.py rewrites Plan, Method, Trials and RowTag):
  methods    Method A (the player alias PlayerEssential, flag Essential, filled only while a strike is live; defeat taken
             from the player's OnEnterBleedout) or Method B (a health-threshold event, RegisterForActorValueLessThanEvent,
             the engine's own threshold check, no polling; PlayerEssential is filled too, only as a safety net so the
             session survives a miss, and a bleedout that comes first is logged detect=net, a B miss) against four threats,
             Repeats each: three hostiles, a grenade at full health, a long fall, a one-shot;
  capture    Trials captures with Method against three hostiles (on a planet or in our interior cell: the bat picks);
  rows       the extra rows that need no save: quest items kept, defeat by an actor in no hunter faction, a teammate
             (companion stand-in) present, and the shutdown routine releasing the lock first;
  survival   G-59: Trials hunter defeats by two D64 foes, Repeats by explosives, Repeats with a teammate landing the last hit;
             the hunter (a grunt template in the Essential alias Hunter) must escape every time, never die;
  yield      F-31 / VO-18: Repeats trials, the hunter yields while two hostiles stay alive, then the player activates it;
  savestale  the lock is taken with no capture live, the game saved by name and quit (the load test reads it back);
  savefade   a capture is started and the game saved by name and quit during the fade;
  loadcheck  the session that loads a named save: the core's OnPlayerLoadGame decides (AfterLoad);
  row        one capture on a prepared save (RowTag: pilot-ground, pilot-space, dialogue, menu, zerog, companion-crew,
             ship-interior), the save-bound rows of the audit list.
Every trial: the player's state is reset at the start anchor, the defeat hook is armed, the threat runs; on a defeat the
capture transport runs: immune at once (SetGhost in the event handler) and the one control lock taken from the lock
owner, fade out, the hostiles disabled and deleted, the gear moved to the brig chest, health reset, MoveTo the brig
marker, the alias cleared, fade in, immunity and lock released; then the gear comes back and the player returns to the
anchor for the next trial. It prints facts only; tools/gates/wp-014/check-session.mjs decides. The word of a failing check is never printed
(tools/pc/sktr_game.py counts it as a harness failure). Every line starts SKTR|H014| or SKTR|DONE|H014|; the full
line list is in docs/parts/WP-014/capture-design.md "Log lines" (the cloud checker refuses a doc comment over 4096
characters).}

String Property LogName = "SkTr_Proto014" Auto Const
String Property CorePlugin = "SkipTracer.esm" Auto Const
String Property ProtoPlugin = "SkTr_Proto_WP014.esm" Auto Const
String Property Plan = "methods" Auto Const
String Property Method = "A" Auto Const
String Property RowTag = "none" Auto Const
String Property SaveName = "SkTr_WP014" Auto Const
Int Property Trials = 20 Auto Const
Int Property Repeats = 5 Auto Const
Int Property CoreQuestId = 0 Auto Const
{SkTr_Proto014_Core (own plugin)}
Int Property BrigCellId = 0 Auto Const
Int Property BrigMarkerId = 0 Auto Const
Int Property GearChestId = 0 Auto Const
Int Property YieldGlobalId = 0 Auto Const
Int Property HunterId = 0 Auto Const
{SkTr_Grunt_T2_Tracker (SkipTracer.esm)}
Int Property HostileId = 0 Auto Const
{SkTr_Grunt_T1_Fleet (SkipTracer.esm)}
Int Property TeammateId = 0 Auto Const
{SkTr_Grunt_T2_Fleet (SkipTracer.esm)}
Int Property NonHunterId = 0 Auto Const
{SkTr_Debug_AuditProbe (SkipTracer.esm): in no hunter faction}
Int Property FacTrackerId = 0 Auto Const
Int Property FacFleetId = 0 Auto Const
Int Property KwSpawnedId = 0 Auto Const
Int Property ExplosionId = 0 Auto Const
{fragGrenadeExplosion}
String Property ExplosionPlugin = "Starfield.esm" Auto Const
Int Property GrenadeCount = 3 Auto Const
Float Property AttackerDelay = 20.0 Auto Const
{seconds of plain combat before the damage driver helps a trial end (every driver hit is logged)}
Float Property DriverStepPct = 0.15 Auto Const
Float Property FadeSeconds = 1.5 Auto Const
Float Property FallHeight = 120.0 Auto Const
Float Property PostHitSeconds = 3.0 Auto Const
Float Property ThresholdPct = 0.25 Auto Const
Float Property TrialTimeout = 90.0 Auto Const
Float Property ReadyTimeout = 300.0 Auto Const
Float Property SettleSeconds = 8.0 Auto Const
Bool Property QuitWhenDone = True Auto Const

Int Property ALIAS_PLAYER = 0 AutoReadOnly
Int Property ALIAS_HUNTER = 1 AutoReadOnly
Int Property ALIAS_HOSTILE0 = 2 AutoReadOnly
Int Property HOSTILES = 3 AutoReadOnly
Int Property ALIAS_QITEM = 5 AutoReadOnly
Int Property ALIAS_MATE = 6 AutoReadOnly
Int Property STARFIELD_XMARKERHEADING = 52 AutoReadOnly
{000034 XMarkerHeading (tools/gates/wp-006/cells/picks.json "spawn")}

; Forms (never actors): resolved once in Resolve().
ActorBase HunterBase
ActorBase HostileBase
ActorBase MateBase
ActorBase NonHunterBase
Faction FacTracker
Faction FacFleet
Keyword KwSpawned
Form ExplosionForm
Cell BrigCell
ObjectReference BrigMarker
ObjectReference GearChest
ObjectReference Anchor
GlobalVariable YieldGlobal
ActorValue HealthAV

; The game logs a whole string in the case it first met anywhere ("explosion" may print as Explosion) and the session
; checker compares case. Words it reads are therefore kept as "=word" (no string the game already knows) and printed
; as " key= key" + "=word"; the empty first "key=" is skipped by the checker's parser (b22, bor).
; Trial state, written by the event handlers.
Bool bRan = False
Bool bTrialLive = False
Bool bDefeat = False
Bool bBleedAfter = False
Bool bPlayerDied = False
Bool bDriverLast = False
String sTrialMethod = "A"
String sDetect = "=none"
String sLastHit = "=none"
Float fHpAtDetect = 0.0
Float fDetectAt = 0.0
Float fMaxHp = 0.0
Bool bHunterBleed = False
Bool bHunterDied = False
Bool bHunterDriverLast = False
String sHunterLastHit = "=none"
String sHunterLastHitAtBleed = "=none"
Int nHunterHitsAfter = 0
Float fHunterBleedAt = 0.0
Int iItemsBefore = 0
Int nTrials = 0
Int nDefeats = 0
Int nCaptures = 0
Int nDeaths = 0
String sCaptureTag = "=none"
String sCaptureThreat = "=none"

; ---------------------------------------------------------------- helpers

Function Line(String s)
	Debug.TraceUser(LogName, s)
	Debug.Trace("SkTr_Proto014 " + s)
EndFunction

String Function YesNo(Bool b)
	If b
		Return "yes"
	EndIf
	Return "no"
EndFunction

String Function MethodWord()
	If Method == "B"
		Return "=B"
	EndIf
	Return "=A"
EndFunction

String Function PlanWord()
	If Plan == "methods"
		Return "=methods"
	ElseIf Plan == "capture"
		Return "=capture"
	ElseIf Plan == "rows"
		Return "=rows"
	ElseIf Plan == "survival"
		Return "=survival"
	ElseIf Plan == "yield"
		Return "=yield"
	ElseIf Plan == "savestale"
		Return "=savestale"
	ElseIf Plan == "savefade"
		Return "=savefade"
	ElseIf Plan == "row"
		Return "=row"
	EndIf
	Return "=" + Plan
EndFunction

Form Function Own(Int aiId)
	Return Game.GetFormFromFile(aiId, CorePlugin)
EndFunction

Form Function Proto(Int aiId)
	Return Game.GetFormFromFile(aiId, ProtoPlugin)
EndFunction

SkTr_Proto014Core Function Core()
	Return Proto(CoreQuestId) as SkTr_Proto014Core
EndFunction

ReferenceAlias Function Slot(Int aiAlias)
	Return GetAlias(aiAlias) as ReferenceAlias
EndFunction

Actor Function SlotActor(Int aiAlias)
	Return Slot(aiAlias).GetActorRef()
EndFunction

Bool Function Resolve()
	HunterBase = Own(HunterId) as ActorBase
	HostileBase = Own(HostileId) as ActorBase
	MateBase = Own(TeammateId) as ActorBase
	NonHunterBase = Own(NonHunterId) as ActorBase
	FacTracker = Own(FacTrackerId) as Faction
	FacFleet = Own(FacFleetId) as Faction
	KwSpawned = Own(KwSpawnedId) as Keyword
	ExplosionForm = Game.GetFormFromFile(ExplosionId, ExplosionPlugin)
	BrigCell = Proto(BrigCellId) as Cell
	BrigMarker = Proto(BrigMarkerId) as ObjectReference
	GearChest = Proto(GearChestId) as ObjectReference
	YieldGlobal = Proto(YieldGlobalId) as GlobalVariable
	HealthAV = Game.GetHealthAV()
	Bool ok = HunterBase != None && HostileBase != None && MateBase != None && NonHunterBase != None && FacTracker != None && FacFleet != None && KwSpawned != None && ExplosionForm != None && BrigCell != None && BrigMarker != None && GearChest != None && YieldGlobal != None && HealthAV != None && Core() != None
	Line("SKTR|H014|forms|core=" + Core() + " hunter=" + HunterBase + " hostile=" + HostileBase + " mate=" + MateBase + " nonhunter=" + NonHunterBase + " kw=" + KwSpawned + " expl=" + ExplosionForm + " brig=" + BrigCell + " marker=" + BrigMarker + " chest=" + GearChest + " ok=" + YesNo(ok))
	Return ok
EndFunction

Function Where(String asWhen)
	Actor p = Game.GetPlayer()
	Line("SKTR|H014|where|when=" + asWhen + " interior=" + YesNo(p.IsInInterior()) + " cell=" + p.GetParentCell() + " planet=" + p.GetCurrentPlanet() + " space=" + YesNo(p.IsInSpace()) + " ship=" + p.GetCurrentShipRef() + " sit=" + p.GetSitState())
EndFunction

; Who landed a hit: by alias first, then by hunter faction (a hostile in no hunter faction is "nonhunter").
String Function Classify(ObjectReference akAggressor)
	If akAggressor == None
		Return "=none"
	EndIf
	Actor a = akAggressor as Actor
	If a == None
		Return "=object"
	EndIf
	If a == Game.GetPlayer()
		Return "=player"
	EndIf
	If a == SlotActor(ALIAS_HUNTER)
		Return "=hunter"
	EndIf
	If a == SlotActor(ALIAS_MATE)
		Return "=teammate"
	EndIf
	If a.IsInFaction(FacTracker) || a.IsInFaction(FacFleet)
		Return "=hostile"
	EndIf
	Return "=nonhunter"
EndFunction

; Live (enabled, not deleted, not dead) spawned actors carrying SkTr_KW_Spawned around akCenter, the teammate excepted.
Int Function LiveSpawned(ObjectReference akCenter)
	ObjectReference[] found = akCenter.FindAllReferencesWithKeyword(KwSpawned, 100000.0)
	Int n = 0
	If found != None
		Actor mate = SlotActor(ALIAS_MATE)
		Int i = 0
		While i < found.Length
			Actor a = found[i] as Actor
			If a != None && a != mate && !a.IsDisabled() && !a.IsDeleted() && !a.IsDead()
				n += 1
			EndIf
			a = None
			i += 1
		EndWhile
		mate = None
	EndIf
	found = None
	Return n
EndFunction

Actor Function SpawnInto(ActorBase akBase, Int aiAlias, ObjectReference akAt, Float afX, Float afY)
	Actor a = akAt.PlaceActorAtMe(akBase)
	If a != None
		a.MoveTo(akAt, afX, afY, 0.0)
		Slot(aiAlias).ForceRefTo(a)
	EndIf
	Return a
EndFunction

Function RemoveSlot(Int aiAlias)
	Actor a = SlotActor(aiAlias)
	Slot(aiAlias).Clear()
	If a != None
		a.Disable()
		a.Delete()
	EndIf
	a = None
EndFunction

Int Function CleanHostiles()
	Int n = 0
	Int i = 0
	While i < HOSTILES
		If SlotActor(ALIAS_HOSTILE0 + i) != None
			n += 1
		EndIf
		RemoveSlot(ALIAS_HOSTILE0 + i)
		i += 1
	EndWhile
	Return n
EndFunction

; ---------------------------------------------------------------- start

Event OnQuestInit()
	Debug.OpenUserLog(LogName)
	Run()
EndEvent

Function Run()
	If bRan
		Return
	EndIf
	bRan = True
	Line("SKTR|H014|START plan= plan" + PlanWord() + " method= method" + MethodWord() + " trials=" + Trials + " repeats=" + Repeats + " row=" + RowTag)
	Actor p = Game.GetPlayer()
	Float waited = 0.0
	While !p.Is3DLoaded() && waited < ReadyTimeout
		Utility.Wait(0.5)
		waited += 0.5
	EndWhile
	Line("SKTR|H014|ready|p3d=" + p.Is3DLoaded() + " waited=" + waited)
	Utility.Wait(SettleSeconds)
	If !Resolve()
		Done()
		Return
	EndIf
	Where("start")
	Anchor = p.PlaceAtMe(Game.GetFormFromFile(STARFIELD_XMARKERHEADING, "Starfield.esm"), 1, True)
	If Plan != "row"
		; b23 (bor): the chest is a vanilla loot chest and fills itself when its cell first loads; its X-Tech, handed to the
		; player with the gear, opened the vanilla "You have obtained X-Tech!" box, which waits for a key. Visit once, empty it.
		p.MoveTo(BrigMarker)
		Utility.Wait(3.0)
		Int loot = GearChest.GetItemCount(None)
		GearChest.RemoveAllItems()
		p.MoveTo(Anchor)
		Utility.Wait(5.0)
		Where("chest emptied loot=" + loot + " left=" + GearChest.GetItemCount(None))
	EndIf
	GearChest.RemoveAllItems()
	p.AddItem(Game.GetCredits(), 500, True)
	If Plan == "methods"
		RunMethods()
	ElseIf Plan == "capture"
		RunCapture()
	ElseIf Plan == "rows"
		RunRows()
	ElseIf Plan == "survival"
		RunSurvival()
	ElseIf Plan == "yield"
		RunYield()
	ElseIf Plan == "savestale"
		RunSaveStale()
		Return
	ElseIf Plan == "savefade"
		RunSaveFade()
		Return
	ElseIf Plan == "row"
		RunRow()
	Else
		Line("SKTR|H014|load|kind=none plan=" + Plan)
	EndIf
	Done()
EndFunction

Function Done()
	If Anchor != None
		Anchor.Delete()
		Anchor = None
	EndIf
	Line("SKTR|DONE|H014|plan=" + Plan + " trials=" + nTrials + " defeats=" + nDefeats + " captures=" + nCaptures + " deaths=" + nDeaths)
	If QuitWhenDone
		Utility.Wait(2.0)
		Debug.QuitGame()
	EndIf
EndFunction

; ---------------------------------------------------------------- plans

Function RunMethods()
	String[] threats = new String[4]
	threats[0] = "=hostiles"
	threats[1] = "=grenade"
	threats[2] = "=fall"
	threats[3] = "=oneshot"
	Int t = 0
	While t < threats.Length
		Int r = 0
		While r < Repeats
			Trial(Method, threats[t], "=methods")
			r += 1
		EndWhile
		t += 1
	EndWhile
EndFunction

Function RunCapture()
	Int k = 0
	While k < Trials
		Trial(Method, "=hostiles", "=capture")
		k += 1
	EndWhile
EndFunction

Function RunRows()
	Actor p = Game.GetPlayer()
	Int k = 0
	While k < Repeats
		ObjectReference item = p.PlaceAtMe(Game.GetCredits(), 1, True)
		Slot(ALIAS_QITEM).ForceRefTo(item)
		p.AddItem(item, 1, True)
		item = None
		Trial(Method, "=oneshot", "=qitem")
		ObjectReference q = Slot(ALIAS_QITEM).GetReference()
		Slot(ALIAS_QITEM).Clear()
		If q != None
			p.RemoveItem(q, 1, True)
			q.Delete()
		EndIf
		q = None
		k += 1
	EndWhile
	k = 0
	While k < Repeats
		Trial(Method, "=nonhunter", "=nonhunter")
		k += 1
	EndWhile
	k = 0
	While k < Repeats
		Actor mate = SpawnInto(MateBase, ALIAS_MATE, Anchor, -3.0, -3.0)
		If mate != None
			mate.SetPlayerTeammate(True)
		EndIf
		mate = None
		Trial(Method, "=hostiles", "=teammate")
		Actor m = SlotActor(ALIAS_MATE)
		If m != None
			Line("SKTR|H014|row|n=" + nTrials + " row=teammate matedead=" + YesNo(m.IsDead()) + " matebrig=" + YesNo(m.GetParentCell() == BrigCell) + " matedist=" + m.GetDistance(p) + " matecombat=" + YesNo(m.IsInCombat()))
			m.SetPlayerTeammate(False)
		Else
			Line("SKTR|H014|row|n=" + nTrials + " row=teammate matedead=na matebrig=na matedist=-1 matecombat=na")
		EndIf
		m = None
		RemoveSlot(ALIAS_MATE)
		k += 1
	EndWhile
	SkTr_Proto014Core c = Core()
	c.LockControls("rows-shutdown")
	c.SetCaptureLive(True)
	Slot(ALIAS_PLAYER).ForceRefTo(p)
	c.Shutdown("rows")
	Line("SKTR|H014|row|n=0 row=shutdown move=" + Game.IsMovementControlsEnabled() + " lock=" + YesNo(c.HasLock()) + " live=" + YesNo(c.IsCaptureLive()) + " essential=" + YesNo(SlotActor(ALIAS_PLAYER) != None))
EndFunction

; Called by the lock owner's shutdown routine after it released the lock (step 2 of F-72's order).
Function ShutdownCleanup()
	Slot(ALIAS_PLAYER).Clear()
	Game.GetPlayer().SetGhost(False)
	CleanHostiles()
EndFunction

Function RunSurvival()
	Int k = 0
	While k < Trials
		HunterTrial("=hunt")
		k += 1
	EndWhile
	k = 0
	While k < Repeats
		HunterTrial("=explosive")
		k += 1
	EndWhile
	k = 0
	While k < Repeats
		HunterTrial("=teammate")
		k += 1
	EndWhile
EndFunction

Function RunRow()
	Actor p = Game.GetPlayer()
	Where("row")
	If p.IsInSpace()
		SpaceTrial()
		Return
	EndIf
	If RowTag == "menu"
		RegisterForMenuOpenCloseEvent("InventoryMenu")
		RegisterForMenuOpenCloseEvent("DataMenu")
		RegisterForMenuOpenCloseEvent("PauseMenu")
	EndIf
	If RowTag == "dialogue" || RowTag == "menu"
		; The prepared state needs a person or a computer-use step: wait (menu time counts) until it is there.
		Float w = 0.0
		Bool there = False
		While !there && w < 180.0
			Utility.WaitMenuPause(0.5)
			w += 0.5
			If RowTag == "dialogue"
				there = p.GetDialogueTarget() != None
			Else
				there = bMenuOpen
			EndIf
		EndWhile
		Line("SKTR|H014|row|n=" + (nTrials + 1) + " row=" + RowTag + " ready=" + YesNo(there) + " waited=" + w)
	EndIf
	Trial(Method, "=oneshot", "=row-" + RowTag)
	Where("after")
EndFunction

Bool bMenuOpen = False
Int iLoads = 0
Event OnMenuOpenCloseEvent(String asMenuName, Bool abOpening)
	bMenuOpen = abOpening
	Line("SKTR|H014|menu|name=" + asMenuName + " opening=" + YesNo(abOpening))
EndEvent

; ---------------------------------------------------------------- one player trial

Function PrepPlayer()
	Actor p = Game.GetPlayer()
	p.SetGhost(False)
	p.ResetHealthAndLimbs()
	Utility.Wait(0.5)
EndFunction

Function Arm(String asMethod)
	Actor p = Game.GetPlayer()
	bDefeat = False
	bBleedAfter = False
	bPlayerDied = False
	bDriverLast = False
	sDetect = "=none"
	sLastHit = "=none"
	fHpAtDetect = 0.0
	fDetectAt = 0.0
	sTrialMethod = asMethod
	fMaxHp = p.GetValue(HealthAV)
	Slot(ALIAS_PLAYER).ForceRefTo(p)
	RegisterForRemoteEvent(p, "OnEnterBleedout")
	RegisterForRemoteEvent(p, "OnDeath")
	If asMethod == "B"
		RegisterForActorValueLessThanEvent(p, HealthAV, fMaxHp * ThresholdPct)
	EndIf
	RegisterForHitEvent(p)
	bTrialLive = True
EndFunction

Function Disarm(String asMethod)
	Actor p = Game.GetPlayer()
	bTrialLive = False
	If asMethod == "B"
		UnregisterForActorValueLessThanEvent(p, HealthAV, fMaxHp * ThresholdPct)
	EndIf
	UnregisterForHitEvent(p)
	UnregisterForRemoteEvent(p, "OnEnterBleedout")
	UnregisterForRemoteEvent(p, "OnDeath")
EndFunction

Function Trial(String asMethod, String asThreat, String asTag)
	Actor p = Game.GetPlayer()
	PrepPlayer()
	nTrials += 1
	Arm(asMethod)
	Line("SKTR|H014|trial|n=" + nTrials + " tag= tag" + asTag + " method=" + asMethod + " threat= threat" + asThreat + " maxhp=" + fMaxHp + " net=" + YesNo(asMethod == "B"))
	Float t0 = Utility.GetCurrentRealTime()
	Bool driver = False
	If asThreat == "=hostiles"
		Int i = 0
		While i < HOSTILES
			Actor h = SpawnInto(HostileBase, ALIAS_HOSTILE0 + i, Anchor, 8.0 - 8.0 * i, 8.0)
			If h != None
				h.SetValue(Game.GetAggressionAV(), 2.0)
				h.StartCombat(p)
			EndIf
			h = None
			i += 1
		EndWhile
		driver = True
	ElseIf asThreat == "=nonhunter"
		Actor nh = SpawnInto(NonHunterBase, ALIAS_HOSTILE0, Anchor, 4.0, 4.0)
		If nh != None
			nh.SetValue(Game.GetAggressionAV(), 2.0)
			nh.StartCombat(p)
		EndIf
		nh = None
		driver = True
	ElseIf asThreat == "=grenade"
		Int g = 0
		While g < GrenadeCount
			p.PlaceAtMe(ExplosionForm)
			g += 1
		EndWhile
	ElseIf asThreat == "=fall"
		p.SetPosition(p.GetPositionX(), p.GetPositionY(), p.GetPositionZ() + FallHeight)
	ElseIf asThreat == "=oneshot"
		p.DamageValue(HealthAV, p.GetValue(HealthAV) * 3.0 + 100.0)
	EndIf
	Float waited = 0.0
	Float nextDrive = AttackerDelay
	Bool usedDriver = False
	While !bDefeat && !bPlayerDied && waited < TrialTimeout
		Utility.Wait(0.25)
		waited += 0.25
		If driver && waited >= nextDrive && !bDefeat
			p.DamageValue(HealthAV, fMaxHp * DriverStepPct)
			bDriverLast = True
			usedDriver = True
			nextDrive += 2.0
		EndIf
	EndWhile
	If bDefeat
		Utility.Wait(0.5)
	EndIf
	String by = sLastHit
	If bDriverLast
		by = "=driver"
	EndIf
	Bool dead = bPlayerDied || p.IsDead()
	If dead
		nDeaths += 1
	EndIf
	Line("SKTR|H014|defeat|n=" + nTrials + " defeat=" + YesNo(bDefeat) + " detect= detect" + sDetect + " hp=" + fHpAtDetect + " by= by" + by + " driver=" + YesNo(usedDriver) + " dead=" + YesNo(dead) + " secs=" + (fDetectAt - t0) + " bleedafter=" + YesNo(bBleedAfter) + " hpnow=" + p.GetValue(HealthAV))
	Disarm(asMethod)
	If bDefeat && !dead
		nDefeats += 1
		sCaptureTag = asTag
		sCaptureThreat = asThreat
		If Plan == "savefade"
			StartCapture(asMethod)
			SaveAndQuit("fade")
			Return
		EndIf
		StartCapture(asMethod)
		FinishCapture(asMethod)
		ReturnPlayer()
	Else
		CleanHostiles()
		Slot(ALIAS_PLAYER).Clear()
		ReturnPlayer()
	EndIf
EndFunction

; ---------------------------------------------------------------- capture transport

; Immunity was set in the event handler (no wait between the defeat and SetGhost); this checks it and fades out.
Function StartCapture(String asMethod)
	Actor p = Game.GetPlayer()
	SkTr_Proto014Core c = Core()
	c.SetCaptureLive(True)
	c.LockControls("capture")
	iItemsBefore = p.GetItemCount(None)
	Game.FadeOutGame(True, True, 0.0, FadeSeconds, True)
	Utility.Wait(FadeSeconds)
EndFunction

Function FinishCapture(String asMethod)
	Actor p = Game.GetPlayer()
	SkTr_Proto014Core c = Core()
	Float t0 = Utility.GetCurrentRealTime()
	Bool ghost = p.IsGhost()
	Int nHost = CleanHostiles()
	Int left = LiveSpawned(p)
	p.RemoveAllItems(GearChest, True)
	Int onPlayer = p.GetItemCount(None)
	Int inChest = GearChest.GetItemCount(None)
	String qitem = "=na"
	ObjectReference q = Slot(ALIAS_QITEM).GetReference()
	If q != None
		ObjectReference holder = q.GetContainer()
		If holder == p
			qitem = "=player"
		ElseIf holder == GearChest
			qitem = "=chest"
		Else
			qitem = "=none"
		EndIf
		holder = None
	EndIf
	q = None
	p.ResetHealthAndLimbs()
	p.MoveTo(BrigMarker)
	Utility.Wait(1.0)
	Bool inCell = p.GetParentCell() == BrigCell
	Slot(ALIAS_PLAYER).Clear()
	Game.FadeOutGame(False, True, 0.0, FadeSeconds)
	Utility.Wait(FadeSeconds + 0.5)
	p.SetGhost(False)
	c.SetCaptureLive(False)
	c.UnlockControls("capture-end")
	Utility.Wait(1.0)
	nCaptures += 1
	Line("SKTR|H014|capture|n=" + nTrials + " tag= tag" + sCaptureTag + " method=" + asMethod + " threat= threat" + sCaptureThreat + " ghost=" + YesNo(ghost) + " faded=yes hostiles=" + nHost + " left=" + left + " items=" + iItemsBefore + " onplayer=" + onPlayer + " chest=" + inChest + " qitem= qitem" + qitem + " health=" + p.GetValue(HealthAV) + " incell=" + YesNo(inCell) + " bleeding=" + YesNo(p.IsBleedingOut() != 0) + " dead=" + YesNo(p.IsDead()) + " ghostend=" + YesNo(p.IsGhost()) + " move=" + Game.IsMovementControlsEnabled() + " lock=" + YesNo(c.HasLock()) + " essential=" + YesNo(SlotActor(ALIAS_PLAYER) != None) + " secs=" + (Utility.GetCurrentRealTime() - t0))
EndFunction

Function ReturnPlayer()
	Actor p = Game.GetPlayer()
	Int want = iItemsBefore
	If GearChest.GetItemCount(None) > 0
		GearChest.RemoveAllItems(p, True)
	EndIf
	p.MoveTo(Anchor)
	p.ResetHealthAndLimbs()
	Utility.Wait(2.0)
	Int back = p.GetItemCount(None)
	If iItemsBefore > 0
		Line("SKTR|H014|return|n=" + nTrials + " back=" + back + " want=" + want + " ok=" + YesNo(back >= want))
	EndIf
	iItemsBefore = 0
EndFunction

; ---------------------------------------------------------------- saves and loads

Function SaveAndQuit(String asKind)
	String name = SaveName + "_" + asKind
	Int loads = iLoads
	Game.RequestSaveByName(name)
	Utility.Wait(5.0)
	If iLoads != loads
		; b23 (bor): the save holds this waiting function; after the load it went on here, logged DONE and quit the game
		; before AfterLoad could decide
		Return
	EndIf
	String kind = "=stale"
	If asKind == "fade"
		kind = "=fade"
	EndIf
	Line("SKTR|H014|save|name=" + name + " kind= kind" + kind + " live=" + YesNo(Core().IsCaptureLive()) + " lock=" + YesNo(Core().HasLock()))
	Done()
EndFunction

Function RunSaveStale()
	SkTr_Proto014Core c = Core()
	c.SetCaptureLive(False)
	c.LockControls("stale")
	SaveAndQuit("stale")
EndFunction

Function RunSaveFade()
	Trial(Method, "=oneshot", "=savefade")
EndFunction

; Called by the lock owner on every load, after it released a stale lock (abLive False) or left a live capture's lock.
Function AfterLoad(Bool abLive)
	iLoads += 1
	Debug.OpenUserLog(LogName)
	Actor p = Game.GetPlayer()
	Float waited = 0.0
	While !p.Is3DLoaded() && waited < ReadyTimeout
		Utility.Wait(0.5)
		waited += 0.5
	EndWhile
	Utility.Wait(SettleSeconds)
	Resolve()
	SkTr_Proto014Core c = Core()
	If abLive
		FinishCapture(sTrialMethod)
		Line("SKTR|H014|load|kind=resumed incell=" + YesNo(p.GetParentCell() == BrigCell) + " move=" + Game.IsMovementControlsEnabled() + " lock=" + YesNo(c.HasLock()) + " ghost=" + YesNo(p.IsGhost()) + " bleeding=" + YesNo(p.IsBleedingOut() != 0) + " dead=" + YesNo(p.IsDead()) + " essential=" + YesNo(SlotActor(ALIAS_PLAYER) != None))
	Else
		Line("SKTR|H014|load|kind=stale move=" + Game.IsMovementControlsEnabled() + " lock=" + YesNo(c.HasLock()) + " ghost=" + YesNo(p.IsGhost()) + " essential=" + YesNo(SlotActor(ALIAS_PLAYER) != None))
	EndIf
	Done()
EndFunction

; ---------------------------------------------------------------- events

Event Actor.OnEnterBleedout(Actor akSender)
	If akSender == Game.GetPlayer()
		If bTrialLive && !bDefeat
			fHpAtDetect = akSender.GetValue(HealthAV)
			akSender.SetGhost(True)
			bDefeat = True
			fDetectAt = Utility.GetCurrentRealTime()
			If sTrialMethod == "B"
				sDetect = "=net"
			Else
				sDetect = "=bleedout"
			EndIf
		Else
			bBleedAfter = True
		EndIf
	ElseIf akSender == SlotActor(ALIAS_HUNTER)
		If !bHunterBleed
			akSender.SetGhost(True)
			akSender.StopCombat()
			bHunterBleed = True
			fHunterBleedAt = Utility.GetCurrentRealTime()
			sHunterLastHitAtBleed = sHunterLastHit
			If bHunterDriverLast
				sHunterLastHitAtBleed = "=driver"
			EndIf
		EndIf
	EndIf
EndEvent

Event OnActorValueLessThan(ObjectReference akObjRef, ActorValue akActorValue)
	Actor p = Game.GetPlayer()
	If akObjRef == p && bTrialLive && !bDefeat
		Float hp = p.GetValue(HealthAV)
		Bool lateNow = hp <= 0.0 || p.IsBleedingOut() != 0 || p.IsDead()
		p.SetGhost(True)
		bDefeat = True
		fHpAtDetect = hp
		fDetectAt = Utility.GetCurrentRealTime()
		If lateNow
			sDetect = "=threshold-late"
		Else
			sDetect = "=threshold"
		EndIf
	EndIf
EndEvent

Event Actor.OnDeath(Actor akSender, ObjectReference akKiller)
	If akSender == Game.GetPlayer()
		bPlayerDied = True
	ElseIf akSender == SlotActor(ALIAS_HUNTER)
		bHunterDied = True
	EndIf
EndEvent

Event OnHit(ObjectReference akTarget, ObjectReference akAggressor, Form akSource, Projectile akProjectile, Bool abPowerAttack, Bool abSneakAttack, Bool abBashAttack, Bool abHitBlocked, String asMaterialName)
	String who = Classify(akAggressor)
	If who == "=none" && akSource == ExplosionForm
		who = "=explosion"
	EndIf
	If akTarget == Game.GetPlayer()
		If bTrialLive
			sLastHit = who
			bDriverLast = False
			RegisterForHitEvent(akTarget)
		EndIf
	ElseIf akTarget == SlotActor(ALIAS_HUNTER)
		sHunterLastHit = who
		bHunterDriverLast = False
		If bHunterBleed
			nHunterHitsAfter += 1
		EndIf
		RegisterForHitEvent(akTarget)
	EndIf
EndEvent

; ---------------------------------------------------------------- G-59 hunter survival

; b23 (bor): a teammate told once to fight a hunter that was not fighting never attacked it (5 of 5). Both are made
; aggressive and told to fight each other; repeated every 10 s while the teammate is not in combat.
Function JoinFight(Actor akMate, Actor akHunter)
	If akMate == None || akHunter == None
		Return
	EndIf
	Bool was = akMate.IsInCombat()
	If !was || !akHunter.IsInCombat()
		akMate.SetValue(Game.GetAggressionAV(), 2.0)
		akHunter.SetValue(Game.GetAggressionAV(), 2.0)
		akHunter.StartCombat(akMate, True)
		akMate.StartCombat(akHunter, True)
	EndIf
	Line("SKTR|H014|join|n=" + nTrials + " was=" + YesNo(was) + " matecombat=" + YesNo(akMate.IsInCombat()) + " huntercombat=" + YesNo(akHunter.IsInCombat()) + " hostile=" + YesNo(akMate.IsHostileToActor(akHunter)) + " reaction=" + akMate.GetFactionReaction(akHunter) + " dist=" + akMate.GetDistance(akHunter))
EndFunction

Function HunterTrial(String asMode)
	Actor p = Game.GetPlayer()
	p.SetGhost(True)
	nTrials += 1
	bHunterBleed = False
	bHunterDied = False
	bHunterDriverLast = False
	sHunterLastHit = "=none"
	sHunterLastHitAtBleed = "=none"
	nHunterHitsAfter = 0
	Actor h = None
	If asMode == "=teammate"
		; b23 (bor): at the spaceport the guards joined the fight and landed the last hit; the empty brig cell has only these two
		p.MoveTo(BrigMarker)
		Utility.Wait(3.0)
		h = SpawnInto(HunterBase, ALIAS_HUNTER, BrigMarker, 3.0, -2.0)
	Else
		h = SpawnInto(HunterBase, ALIAS_HUNTER, Anchor, 12.0, 0.0)
	EndIf
	Line("SKTR|H014|hunter|n=" + nTrials + " mode= mode" + asMode + " spawned=" + YesNo(h != None) + " essential=" + YesNo(h != None && h.IsEssential()))
	If h == None
		Return
	EndIf
	RegisterForRemoteEvent(h, "OnEnterBleedout")
	RegisterForRemoteEvent(h, "OnDeath")
	RegisterForHitEvent(h)
	Float hmax = h.GetValue(HealthAV)
	If asMode == "=hunt"
		Int i = 0
		While i < 2
			Actor f = SpawnInto(HostileBase, ALIAS_HOSTILE0 + i, h, -6.0, 6.0 - 12.0 * i)
			If f != None
				f.StartCombat(h)
			EndIf
			f = None
			i += 1
		EndWhile
	ElseIf asMode == "=teammate"
		Actor m = SpawnInto(MateBase, ALIAS_MATE, h, -6.0, 0.0)
		If m != None
			m.SetPlayerTeammate(True)
			JoinFight(m, h)
		EndIf
		m = None
	EndIf
	Float t0 = Utility.GetCurrentRealTime()
	Float waited = 0.0
	Float nextDrive = AttackerDelay
	Float nextBlast = 0.0
	Float nextJoin = 5.0
	Bool usedDriver = False
	While !bHunterBleed && !bHunterDied && waited < TrialTimeout
		If asMode == "=explosive"
			; explosives are the only damage in this mode: no driver
			If waited >= nextBlast
				h.PlaceAtMe(ExplosionForm)
				nextBlast += 2.0
			EndIf
		ElseIf waited >= nextDrive
			Float cur = h.GetValue(HealthAV)
			Float dmg = hmax * DriverStepPct
			If asMode == "=teammate"
				; the teammate must land the last hit: the driver never takes the hunter below 5 per cent
				dmg = cur - hmax * 0.05
				If dmg > hmax * DriverStepPct
					dmg = hmax * DriverStepPct
				EndIf
			EndIf
			If dmg > 0.0
				h.DamageValue(HealthAV, dmg)
				bHunterDriverLast = True
				usedDriver = True
			EndIf
			nextDrive += 2.0
		EndIf
		If asMode == "=teammate" && waited >= nextJoin
			JoinFight(SlotActor(ALIAS_MATE), h)
			nextJoin += 10.0
		EndIf
		Utility.Wait(0.25)
		waited += 0.25
	EndWhile
	If bHunterBleed
		; Nothing may kill it now: explosives land again, foes and the teammate keep their fight for PostHitSeconds.
		If asMode == "=explosive"
			h.PlaceAtMe(ExplosionForm)
		EndIf
		Utility.Wait(PostHitSeconds)
	EndIf
	Bool dead = bHunterDied || h.IsDead()
	Bool ghost = h.IsGhost()
	h.Disable(True)
	Utility.Wait(1.0)
	Line("SKTR|H014|escape|n=" + nTrials + " mode= mode" + asMode + " bleed=" + YesNo(bHunterBleed) + " lasthit= lasthit" + sHunterLastHitAtBleed + " dead=" + YesNo(dead) + " ghost=" + YesNo(ghost) + " hitsafter=" + nHunterHitsAfter + " disabled=" + YesNo(h.IsDisabled()) + " standing=" + YesNo(h.IsBleedingOut() != 0 && !h.IsDisabled()) + " driver=" + YesNo(usedDriver) + " secs=" + (fHunterBleedAt - t0))
	UnregisterForHitEvent(h)
	UnregisterForRemoteEvent(h, "OnEnterBleedout")
	UnregisterForRemoteEvent(h, "OnDeath")
	h = None
	RemoveSlot(ALIAS_HUNTER)
	CleanHostiles()
	Actor mate = SlotActor(ALIAS_MATE)
	If mate != None
		mate.SetPlayerTeammate(False)
	EndIf
	mate = None
	RemoveSlot(ALIAS_MATE)
	If asMode == "=teammate"
		p.MoveTo(Anchor)
		Utility.Wait(2.0)
	EndIf
	p.SetGhost(False)
	Utility.Wait(1.0)
EndFunction

; ---------------------------------------------------------------- F-31 / VO-18 yield and dialogue

Function RunYield()
	Actor p = Game.GetPlayer()
	Int k = 0
	While k < Repeats
		nTrials += 1
		p.SetGhost(True)
		Slot(ALIAS_PLAYER).ForceRefTo(p)
		Actor h = SpawnInto(HunterBase, ALIAS_HUNTER, Anchor, 4.0, 0.0)
		Int i = 0
		While i < 2
			Actor f = SpawnInto(HostileBase, ALIAS_HOSTILE0 + i, Anchor, 10.0, 6.0 - 12.0 * i)
			If f != None
				f.StartCombat(p)
			EndIf
			f = None
			i += 1
		EndWhile
		If h != None
			h.StartCombat(p)
			Utility.Wait(5.0)
			h.StopCombat()
			h.SetValue(Game.GetAggressionAV(), 0.0)
			h.StopCombatAlarm()
			h.SetGhost(True)
			YieldGlobal.SetValue(1.0)
			Utility.Wait(1.0)
			h.Activate(p)
			Utility.Wait(3.0)
			Int others = 0
			Int othersCombat = 0
			i = 0
			While i < 2
				Actor o = SlotActor(ALIAS_HOSTILE0 + i)
				If o != None && !o.IsDead()
					others += 1
					If o.IsInCombat()
						othersCombat += 1
					EndIf
				EndIf
				o = None
				i += 1
			EndWhile
			Line("SKTR|H014|yield|n=" + nTrials + " indialogue=" + YesNo(h.IsInDialogueWithPlayer()) + " talking=" + YesNo(h.IsTalking()) + " target=" + YesNo(p.GetDialogueTarget() == h) + " others=" + others + " otherscombat=" + othersCombat + " huntercombat=" + YesNo(h.IsInCombat()) + " playercombat=" + YesNo(p.IsInCombat()))
			YieldGlobal.SetValue(0.0)
		Else
			Line("SKTR|H014|yield|n=" + nTrials + " indialogue=no talking=no target=no others=0 otherscombat=0 huntercombat=no playercombat=no spawned=no")
		EndIf
		h = None
		RemoveSlot(ALIAS_HUNTER)
		CleanHostiles()
		Slot(ALIAS_PLAYER).Clear()
		p.SetGhost(False)
		p.MoveTo(Anchor)
		Utility.Wait(2.0)
		k += 1
	EndWhile
EndFunction

; ---------------------------------------------------------------- defeat in space (save-bound row pilot-space)

; The home ship is made essential for the strike and its bleedout taken as the defeat (the vanilla
; UC01_ShipSimAliasScript pattern, F-40); then the player is captured as on foot. Facts only: whether the ship's
; bleedout fires, and what the hull value reads.
Function SpaceTrial()
	Actor p = Game.GetPlayer()
	nTrials += 1
	SpaceshipReference ship = p.GetCurrentShipRef()
	If ship == None
		Line("SKTR|H014|space|n=" + nTrials + " ship=None")
		Return
	EndIf
	bShipBleed = False
	RegisterForRemoteEvent(ship, "OnEnterBleedout")
	ship.SetEssential(True)
	Float before = ship.GetValue(HealthAV)
	ship.DamageValue(HealthAV, before * 3.0 + 100.0)
	Float w = 0.0
	While !bShipBleed && w < TrialTimeout
		Utility.Wait(0.5)
		w += 0.5
	EndWhile
	Line("SKTR|H014|space|n=" + nTrials + " ship=" + ship + " hullbefore=" + before + " hullafter=" + ship.GetValue(HealthAV) + " bleed=" + YesNo(bShipBleed) + " dead=" + YesNo(p.IsDead()) + " secs=" + w)
	UnregisterForRemoteEvent(ship, "OnEnterBleedout")
	If bShipBleed
		p.SetGhost(True)
		nDefeats += 1
		sCaptureTag = "=row-pilot-space"
		sCaptureThreat = "=hull"
		StartCapture("ship")
		ship.SetEssential(False)
		FinishCapture("ship")
	Else
		ship.SetEssential(False)
	EndIf
	ship = None
EndFunction

Bool bShipBleed = False
Event SpaceshipReference.OnEnterBleedout(SpaceshipReference akSender)
	bShipBleed = True
EndEvent
