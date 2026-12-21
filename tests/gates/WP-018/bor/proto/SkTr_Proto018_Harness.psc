ScriptName SkTr_Proto018_Harness extends Quest
{Dev-only test driver for WP-018 (leaf-wp-018.2), never shipped. Facts only; tools/gates/wp-018/check-session.mjs decides. Mode by start cell: exterior = sec (G-25 bounty script, G-07 city security; automated), interior = scan (G-24 scanner; answered in game).}

; ---- design notes (kept as comments: a long doc string crashes the cloud compiler, WP-018 finding)
; Dev-only test driver for WP-018 (leaf-wp-018.2). Never shipped: not in scripts/Source/, so tools/build.ps1 never packs
; it; its quest is start-game enabled in the throwaway plugin SkTr_Proto_WP018.esm, enabled only for the WP-018 sessions.
; It prints facts only; tools/gates/wp-018/check-session.mjs decides. The word of a failing check is never printed
; (tools/pc/sktr_game.py counts it as a harness failure).
;
; The mode comes from where the session starts (a value set by a bat line does not reach scripts):
;   exterior start (bat "coc NewAtlantisSpaceport")  mode "sec": automated, PC free, quits by itself:
;     1. G-25 bounty script: three contract quests carrying the vanilla SFBGS003_SQ_Bounty_QuestScript (alive, dead,
;        control). Each: Start(), spawn the target, ForceRefTo alias 0, call the script's own OnQuestInit() and
;        SetBountyWantedAV() again (the target was not in the alias when the quest started), set the bounty amount AV.
;        Alive: the target joins PlayerEnemyFaction and attacks the (ghosted) player, then NPCSurrendered() and stage
;        600 (what the vanilla stage-600 fragment does), then RewardBountyCredits() (the vanilla stage-800 fragment).
;        Dead: Kill(player), the script's OnDeath must set stage 700, then the reward. Control: a wanted-alive target
;        killed by the player: the script must set stage 950 and pay nothing.
;     2. G-07 city security, at New Atlantis (UCSecurityFaction) and at Akila City (FreestarSecurityFaction): the player
;        is moved to the city's ship landing marker; real security actors near the player are found (Game.
;        FindRandomActorFromRef, kept when IsInFaction(security)) and two more are spawned from the first one's base
;        next to the test spot. Five phases, each with a fresh test hunter (our faction) and, for fights, a fresh quarry
;        (our other faction; a stand-in for the hunted player):
;          baseline        no relation written: hunter attacks quarry; how many guards target the quarry
;          ally            FacHunter.SetAlly(security) (Trackers hunting the player, D50): hunter attacks quarry
;          ally_restored   FacHunter.SetEnemy(security, True, True) = neutral (the restore): a new fight
;          enemy           FacHunter.SetEnemy(security) (Tracker player hunted by the Fleet, D50): no fight started;
;                          how many guards target the hunter
;          enemy_restored  neutral again: a new hunter; how many guards target it
;        Only our faction is ever the receiver of SetAlly/SetEnemy, PlayerFaction is never named and SetPlayerEnemy is
;        never called (E-08). After each restore the reaction of a guard to the hunter is logged next to the baseline's.
;   interior start (bat "coc qasmoke")  mode "scan": Stephen (or the PC session) answers in game:
;     3. G-24 scanner: the player is moved to New Atlantis; four test actors stand in a row (A..D, left to right):
;        A nothing set (control); B the SFBGS003_AddBountyScannerCrimes pattern (AddBountyCrime of the vanilla common
;        crimes list, bounty amount AV, scanned AV 0); C B plus the SetBountyWantedAV pattern (wanted AV 1 and the
;        Wanted Dead and Wanted Alive keywords); D only the SetBountyWantedAV pattern. OnScanned is registered on each.
;        Message boxes ask which were red before scanning and whether the scan showed bounty details; the answers and
;        the scan events are logged.
; The game logs a whole string literal in the case it first met anywhere ("dead" may print as Dead); values the checker
; compares are passed as "=value" so they are never a literal the game already knows (bor finding, b22).
; Distances are metres (WP-006 handbook note). Before b22 they were 70 times too large: hunter and quarry stood 500 m
; from the player, so nobody ever fought.
; Lines (user log LogName and the Papyrus log):
;   SKTR|H018|START when=<start>
;   SKTR|H018|ready|p3d=<bool> waited=<s> interior=<yes|no> mode=<sec|scan>
;   SKTR|H018|forms|missing=<n> names=<list of missing properties>
;   SKTR|H018|bounty|case=<alive|dead|control> step=setup started=<bool> target=<ref> filled=<yes|no> wantedav=<f> kwdead=<yes|no> kwalive=<yes|no> amount=<f> spawnchance=<f>
;   SKTR|H018|bounty|case=alive step=combat incombat=<yes|no> enemyfac=<yes|no>
;   SKTR|H018|bounty|case=alive step=surrender incombat=<yes|no> enemyfac=<yes|no> kwsurr=<yes|no> furn=<yes|no> furnbase=<yes|no> furndist=<units> using=<yes|no> sitstate=<n> stage600=<bool>
;   SKTR|H018|bounty|case=<dead|control> step=kill dead=<yes|no> stage700=<bool> stage950=<bool> waited=<s>
;   SKTR|H018|bounty|case=<c> step=reward before=<credits> after=<credits> delta=<n> amount=<n> wantedav=<f> total=<f>
;   SKTR|H018|city|name=<na|akila> moved=<yes|no> p3d=<bool> interior=<yes|no> waited=<s>
;   SKTR|H018|guard|city=<c> i=<k> ref=<ref> real=<yes|no> fac=<yes|no> dead=<yes|no> dist=<units>
;   SKTR|H018|guards|city=<c> real=<n> spawned=<n> total=<n> samples=<n>
;   SKTR|H018|phase|city=<c> name=<phase> relation=<none|ally|enemy|neutral> hunter=<yes|no> quarry=<yes|no> react_gh=<n> react_hg=<n> watch=<quarry|hunter> joined=<n> maxjoined=<n> incombat=<n> guards=<n> samples=<n>
;   SKTR|H018|linger|city=<c> after=<ally|enemy> targeting=<n> incombat=<n>
;   SKTR|H018|scanactor|label=<A..D> setup=<control|crimes|crimes_wanted|wanted> ref=<ref> wantedav=<f> amount=<f> scannedav=<f> kwdead=<yes|no> kwalive=<yes|no> sfta00done=<bool>
;   SKTR|H018|scanned|label=<A..D> ref=<ref>
;   SKTR|H018|scananswer|label=<A..D> button=<n> answer=<red|notred|unsure>
;   SKTR|H018|scandetail|button=<n> answer=<details|nodetails|nonered>
;   SKTR|H018|scanstate|label=<A..D> isscanned=<yes|no> scannedav=<f> events=<n>
;   SKTR|DONE|H018|mode=sec bounty=<n> cities=<n>       or      SKTR|DONE|H018|mode=scan answers=<n> scanned=<n>

String Property LogName = "SkTr_Harness018" Auto Const
Bool Property QuitWhenDone = True Auto Const
Float Property ReadyTimeout = 300.0 Auto Const
Float Property SettleSeconds = 10.0 Auto Const
Float Property SearchRadius = 300.0 Auto Const
{metres around the player in which real security actors are looked for (the first half of the samples: 60)}
Int Property SearchSamples = 300 Auto Const
Float Property WatchSeconds = 20.0 Auto Const
{how long each security phase watches the guards' combat targets}
Float Property ScanTimeout = 180.0 Auto Const
{seconds the scanner session waits for all four scans before it asks anyway}

ActorValue Property AggressionAV Auto Const
ObjectReference Property AkilaMarker Auto Const
ActorValue Property AmountAV Auto Const
GlobalVariable Property BountiesTotal Auto Const
Quest Property BountyAlive Auto Const
Quest Property BountyControl Auto Const
Quest Property BountyDead Auto Const
Furniture Property CaptiveFurniture Auto Const
MiscObject Property Credits Auto Const
FormList Property CrimesCommon Auto Const
Faction Property FacHunter Auto Const
Faction Property FacQuarry Auto Const
Faction Property FreestarSecurity Auto Const
Keyword Property KwSurrendered Auto Const
Keyword Property KwWantedAlive Auto Const
Keyword Property KwWantedDead Auto Const
Message Property MsgScanA Auto Const
Message Property MsgScanB Auto Const
Message Property MsgScanC Auto Const
Message Property MsgScanD Auto Const
Message Property MsgScanDetail Auto Const
Message Property MsgScanIntro Auto Const
ObjectReference Property NewAtlantisMarker Auto Const
ActorBase Property NpcHunter Auto Const
ActorBase Property NpcQuarry Auto Const
ActorBase Property NpcScanA Auto Const
ActorBase Property NpcScanB Auto Const
ActorBase Property NpcScanC Auto Const
ActorBase Property NpcScanD Auto Const
ActorBase Property NpcTarget Auto Const
Faction Property PlayerEnemyFaction Auto Const
Quest Property SFTA00 Auto Const
ActorValue Property ScannedAV Auto Const
GlobalVariable Property SpawnChance Auto Const
Faction Property UCSecurity Auto Const
ActorValue Property WantedAliveAV Auto Const

Int Property MAXGUARDS = 8 AutoReadOnly

Bool bRan = False
Actor[] scanActors
Int[] scanEvents
Actor[] guards
Bool[] guardReal
Int nGuards = 0

Function Line(String s)
	Debug.TraceUser(LogName, s)
	Debug.Trace("SkTr_Harness018 " + s)
EndFunction

String Function YesNo(Bool b)
	If b
		Return "yes"
	EndIf
	Return "no"
EndFunction

Event OnQuestInit()
	Debug.OpenUserLog(LogName)
	Run("start")
EndEvent

Function Finish()
	If QuitWhenDone
		Utility.Wait(2.0)
		Debug.QuitGame()
	EndIf
EndFunction

; Waits until the player's 3D is loaded (after a coc or a MoveTo), then SettleSeconds more.
Float Function WaitReady()
	Actor p = Game.GetPlayer()
	Float waited = 0.0
	Utility.Wait(1.0)
	While !p.Is3DLoaded() && waited < ReadyTimeout
		Utility.Wait(0.5)
		waited += 0.5
	EndWhile
	Utility.Wait(SettleSeconds)
	Return waited
EndFunction

Function Run(String asWhen)
	If bRan
		Return
	EndIf
	bRan = True
	Line("SKTR|H018|START when=" + asWhen)
	Actor p = Game.GetPlayer()
	Float waited = WaitReady()
	Bool interior = p.IsInInterior()
	String mode = "=sec"
	If interior
		mode = "=scan"
	EndIf
	Line("SKTR|H018|ready|p3d=" + p.Is3DLoaded() + " waited=" + waited + " interior=" + YesNo(interior) + " mode" + mode)
	Int missing = CheckForms()
	If missing > 0
		Line("SKTR|DONE|H018|mode" + mode + " bounty=0 cities=0")
		Finish()
		Return
	EndIf
	If mode == "=scan"
		RunScan()
	Else
		RunSec()
	EndIf
EndFunction

Int Function CheckForms()
	String names = ""
	Int n = 0
	If AggressionAV == None
		names += " AggressionAV"
		n += 1
	EndIf
	If AkilaMarker == None
		names += " AkilaMarker"
		n += 1
	EndIf
	If AmountAV == None
		names += " AmountAV"
		n += 1
	EndIf
	If BountyAlive == None || BountyDead == None || BountyControl == None
		names += " Bounty*"
		n += 1
	EndIf
	If CaptiveFurniture == None
		names += " CaptiveFurniture"
		n += 1
	EndIf
	If Credits == None
		names += " Credits"
		n += 1
	EndIf
	If CrimesCommon == None
		names += " CrimesCommon"
		n += 1
	EndIf
	If FacHunter == None || FacQuarry == None
		names += " Fac*"
		n += 1
	EndIf
	If FreestarSecurity == None || UCSecurity == None
		names += " Security"
		n += 1
	EndIf
	If KwSurrendered == None || KwWantedAlive == None || KwWantedDead == None
		names += " Kw*"
		n += 1
	EndIf
	If MsgScanA == None || MsgScanB == None || MsgScanC == None || MsgScanD == None || MsgScanDetail == None || MsgScanIntro == None
		names += " Msg*"
		n += 1
	EndIf
	If NewAtlantisMarker == None
		names += " NewAtlantisMarker"
		n += 1
	EndIf
	If NpcHunter == None || NpcQuarry == None || NpcTarget == None || NpcScanA == None || NpcScanB == None || NpcScanC == None || NpcScanD == None
		names += " Npc*"
		n += 1
	EndIf
	If PlayerEnemyFaction == None
		names += " PlayerEnemyFaction"
		n += 1
	EndIf
	If ScannedAV == None || WantedAliveAV == None
		names += " ScannedAV/WantedAliveAV"
		n += 1
	EndIf
	If SpawnChance == None || BountiesTotal == None
		names += " Globals"
		n += 1
	EndIf
	Line("SKTR|H018|forms|missing=" + n + " names=" + names)
	Return n
EndFunction

; ------------------------------------------------------------------------------------------------ mode sec

Function RunSec()
	Actor p = Game.GetPlayer()
	p.SetGhost(True) ; the player takes no part: nothing that happens here can hurt or involve them
	Int nBounty = 0
	nBounty += BountyCase("=alive", BountyAlive, 1234.0)
	nBounty += BountyCase("=dead", BountyDead, 2345.0)
	nBounty += BountyCase("=control", BountyControl, 3456.0)
	Int nCities = 0
	nCities += CityCase("=na", NewAtlantisMarker, UCSecurity)
	nCities += CityCase("=akila", AkilaMarker, FreestarSecurity)
	FacHunter.SetEnemy(UCSecurity, True, True)
	FacHunter.SetEnemy(FreestarSecurity, True, True)
	p.SetGhost(False)
	Line("SKTR|DONE|H018|mode=sec bounty=" + nBounty + " cities=" + nCities)
	Finish()
EndFunction

; One contract quest with the vanilla bounty script. Returns 1 when the case ran to its reward step.
Int Function BountyCase(String asCase, Quest akQuest, Float afAmount)
	Actor p = Game.GetPlayer()
	SFBGS003_SQ_Bounty_QuestScript bq = akQuest as SFBGS003_SQ_Bounty_QuestScript
	Bool started = akQuest.Start()
	Actor target = p.PlaceActorAtMe(NpcTarget)
	Float a = p.GetAngleZ()
	target.MoveTo(p, Math.Sin(a) * 4.0, Math.Cos(a) * 4.0, 0.0)
	target.SetValue(AggressionAV, 0.0)
	ReferenceAlias ra = akQuest.GetAlias(0) as ReferenceAlias
	Bool filled = False
	If ra != None && bq != None
		ra.ForceRefTo(target)
		filled = ra.GetActorRef() == target
		bq.OnQuestInit()
		bq.SetBountyWantedAV()
	EndIf
	target.SetValue(AmountAV, afAmount)
	Utility.Wait(1.0)
	Line("SKTR|H018|bounty|case" + asCase + " step=setup started=" + started + " target=" + target + " filled=" + YesNo(filled) + " wantedav=" + target.GetValue(WantedAliveAV) + " kwdead=" + YesNo(target.HasKeyword(KwWantedDead)) + " kwalive=" + YesNo(target.HasKeyword(KwWantedAlive)) + " amount=" + target.GetValue(AmountAV) + " spawnchance=" + SpawnChance.GetValue())
	If bq == None || !filled
		Cleanup(akQuest, target, None)
		Return 0
	EndIf
	ObjectReference furn = None
	If asCase == "=alive"
		target.AddToFaction(PlayerEnemyFaction)
		p.SetGhost(False) ; a ghosted player is no combat target (b22 try 1: the target never entered combat)
		target.SetValue(AggressionAV, 1.0)
		TryFight("=alive", target, p)
		Line("SKTR|H018|bounty|case=alive step=combat incombat=" + YesNo(target.IsInCombat()) + " enemyfac=" + YesNo(target.IsInFaction(PlayerEnemyFaction)))
		p.SetGhost(True)
		bq.NPCSurrendered()
		akQuest.SetStage(600)
		Utility.Wait(5.0)
		ReferenceAlias fa = akQuest.GetAlias(1) as ReferenceAlias
		If fa != None
			furn = fa.GetRef()
		EndIf
		Bool furnBase = False
		Float furnDist = -1.0
		Bool isUsing = False
		If furn != None
			furnBase = furn.GetBaseObject() == CaptiveFurniture
			furnDist = furn.GetDistance(target)
			isUsing = target.GetFurnitureUsing() == furn
		EndIf
		Line("SKTR|H018|bounty|case=alive step=surrender incombat=" + YesNo(target.IsInCombat()) + " enemyfac=" + YesNo(target.IsInFaction(PlayerEnemyFaction)) + " kwsurr=" + YesNo(target.HasKeyword(KwSurrendered)) + " furn=" + YesNo(furn != None) + " furnbase=" + YesNo(furnBase) + " furndist=" + (furnDist as Int) + " using=" + YesNo(isUsing) + " sitstate=" + target.GetSitState() + " stage600=" + akQuest.GetStageDone(600))
	Else
		target.Kill(p)
		Float w = 0.0
		While !akQuest.GetStageDone(700) && !akQuest.GetStageDone(950) && w < 10.0
			Utility.Wait(0.5)
			w += 0.5
		EndWhile
		Line("SKTR|H018|bounty|case" + asCase + " step=kill dead=" + YesNo(target.IsDead()) + " stage700=" + akQuest.GetStageDone(700) + " stage950=" + akQuest.GetStageDone(950) + " waited=" + w)
	EndIf
	Int before = p.GetItemCount(Credits)
	bq.RewardBountyCredits()
	Utility.Wait(1.0)
	Int after = p.GetItemCount(Credits)
	Line("SKTR|H018|bounty|case" + asCase + " step=reward before=" + before + " after=" + after + " delta=" + (after - before) + " amount=" + (afAmount as Int) + " wantedav=" + target.GetValue(WantedAliveAV) + " total=" + BountiesTotal.GetValue())
	If after > before
		p.RemoveItem(Credits, after - before, True)
	EndIf
	Cleanup(akQuest, target, furn)
	Return 1
EndFunction

Function Cleanup(Quest akQuest, Actor akTarget, ObjectReference akFurn)
	akQuest.Stop()
	If akTarget != None
		akTarget.Disable()
		akTarget.Delete()
	EndIf
	If akFurn != None
		akFurn.Disable()
		akFurn.Delete()
	EndIf
	Utility.Wait(1.0)
EndFunction

; One city: move there, gather guards, run the five phases. Returns 1 when guards were found and the phases ran.
Int Function CityCase(String asCity, ObjectReference akMarker, Faction akSecurity)
	Actor p = Game.GetPlayer()
	p.MoveTo(akMarker)
	Float waited = WaitReady()
	Line("SKTR|H018|city|name" + asCity + " moved=" + YesNo(p.GetDistance(akMarker) < 50.0) + " p3d=" + p.Is3DLoaded() + " interior=" + YesNo(p.IsInInterior()) + " waited=" + waited)
	FindGuards(asCity, akSecurity)
	If nGuards == 0
		Return 0
	EndIf
	Phase(asCity, "=baseline", akSecurity, "=none", True)
	FacHunter.SetAlly(akSecurity)
	Phase(asCity, "=ally", akSecurity, "=ally", True) ; restores to neutral at its end (the linger line)
	Phase(asCity, "=ally_restored", akSecurity, "=neutral", True)
	FacHunter.SetEnemy(akSecurity)
	Phase(asCity, "=enemy", akSecurity, "=enemy", False) ; restores to neutral at its end (the linger line)
	Phase(asCity, "=enemy_restored", akSecurity, "=neutral", False)
	DropGuards()
	Return 1
EndFunction

Function FindGuards(String asCity, Faction akSecurity)
	Actor p = Game.GetPlayer()
	guards = new Actor[8]
	guardReal = new Bool[8]
	nGuards = 0
	Int nReal = 0
	Int s = 0
	While s < SearchSamples && nReal < 4
		Float radius = 60.0
		If s >= SearchSamples / 2
			radius = SearchRadius
		EndIf
		Actor found = Game.FindRandomActorFromRef(p, radius)
		If found != None && found != p && !found.IsDead() && found.IsInFaction(akSecurity) && guards.Find(found) < 0
			guards[nGuards] = found
			guardReal[nGuards] = True
			nGuards += 1
			nReal += 1
		EndIf
		s += 1
	EndWhile
	Int nSpawned = 0
	If nReal > 0
		ActorBase gb = guards[0].GetBaseObject() as ActorBase
		Float ang = p.GetAngleZ()
		Int k = 0
		While k < 2
			Actor g = p.PlaceActorAtMe(gb)
			If g != None
				Float side = 4.0 * (k * 2 - 1)
				g.MoveTo(p, Math.Sin(ang) * 7.0 + Math.Cos(ang) * side, Math.Cos(ang) * 7.0 - Math.Sin(ang) * side, 0.0)
				guards[nGuards] = g
				guardReal[nGuards] = False
				nGuards += 1
				nSpawned += 1
			EndIf
			k += 1
		EndWhile
	EndIf
	Utility.Wait(3.0)
	Int i = 0
	While i < nGuards
		Line("SKTR|H018|guard|city" + asCity + " i=" + i + " ref=" + guards[i] + " real=" + YesNo(guardReal[i]) + " fac=" + YesNo(guards[i].IsInFaction(akSecurity)) + " dead=" + YesNo(guards[i].IsDead()) + " dist=" + (guards[i].GetDistance(p) as Int))
		i += 1
	EndWhile
	Line("SKTR|H018|guards|city" + asCity + " real=" + nReal + " spawned=" + nSpawned + " total=" + nGuards + " samples=" + s)
EndFunction

Function CalmGuards()
	Int i = 0
	While i < nGuards
		If guards[i] != None && !guards[i].IsDead()
			guards[i].StopCombat()
			guards[i].StopCombatAlarm()
		EndIf
		i += 1
	EndWhile
	Utility.Wait(5.0)
EndFunction

Function DropGuards()
	Int i = 0
	While i < nGuards
		If !guardReal[i] && guards[i] != None
			guards[i].Disable()
			guards[i].Delete()
		EndIf
		guards[i] = None
		i += 1
	EndWhile
	nGuards = 0
	guards = None
	guardReal = None
EndFunction

Actor Function SpawnFighter(ActorBase akBase, Float afSide)
	Actor p = Game.GetPlayer()
	Actor f = p.PlaceActorAtMe(akBase)
	Float a = p.GetAngleZ()
	f.MoveTo(p, Math.Sin(a) * 5.0 + Math.Cos(a) * afSide, Math.Cos(a) * 5.0 - Math.Sin(a) * afSide, 0.0)
	f.SetValue(AggressionAV, 1.0) ; attacks enemies only: never the neutral player or a neutral guard
	f.SetEssential(True)          ; bleeds out instead of dying, so the watch window sees the whole fight
	Return f
EndFunction

; One phase: a fresh hunter (and, for a fight, a fresh quarry the hunter attacks); for WatchSeconds, every 0.5 s,
; counts the guards whose combat target is the watched actor (the quarry in a fight, the hunter otherwise).
Function Phase(String asCity, String asName, Faction akSecurity, String asRelation, Bool abFight)
	CalmGuards()
	Actor hunter = SpawnFighter(NpcHunter, -2.0)
	Actor quarry = None
	If abFight
		quarry = SpawnFighter(NpcQuarry, 2.0)
	EndIf
	Utility.Wait(2.0)
	Actor gref = guards[nGuards - 1]
	Int reactGH = gref.GetFactionReaction(hunter)
	Int reactHG = hunter.GetFactionReaction(gref)
	Actor watched = hunter
	String watch = "=hunter"
	If abFight
		watched = quarry
		watch = "=quarry"
		TryFight(asName, hunter, quarry)
	EndIf
	FightState(asName, "=begin", hunter, watched)
	Bool[] ever = new Bool[8]
	Int maxNow = 0
	Int samples = 0
	Float t = 0.0
	While t < WatchSeconds
		Int now = 0
		Int i = 0
		While i < nGuards
			If guards[i] != None && guards[i].GetCombatTarget() == watched
				now += 1
				ever[i] = True
			EndIf
			i += 1
		EndWhile
		If now > maxNow
			maxNow = now
		EndIf
		samples += 1
		Utility.Wait(0.5)
		t += 0.5
	EndWhile
	FightState(asName, "=end", hunter, watched)
	Int joined = 0
	Int inCombat = 0
	Int j = 0
	While j < nGuards
		If ever[j]
			joined += 1
		EndIf
		If guards[j] != None && guards[j].IsInCombat()
			inCombat += 1
		EndIf
		j += 1
	EndWhile
	Line("SKTR|H018|phase|city" + asCity + " name" + asName + " relation" + asRelation + " hunter=" + YesNo(hunter != None) + " quarry=" + YesNo(quarry != None) + " react_gh=" + reactGH + " react_hg=" + reactHG + " watch" + watch + " joined=" + joined + " maxjoined=" + maxNow + " incombat=" + inCombat + " guards=" + nGuards + " samples=" + samples)
	If asRelation == "=ally" || asRelation == "=enemy"
		; the relation is restored by the caller right after this phase; whether guards already fighting stop by
		; themselves is a fact for the reader (the gate is the fresh fight after the restore)
		FacHunter.SetEnemy(akSecurity, True, True)
		Utility.Wait(5.0)
		Int still = 0
		Int k = 0
		While k < nGuards
			If guards[k] != None && guards[k].GetCombatTarget() == watched
				still += 1
			EndIf
			k += 1
		EndWhile
		Line("SKTR|H018|linger|city" + asCity + " after" + asRelation + " targeting=" + still + " incombat=" + CountInCombat())
	EndIf
	hunter.Disable()
	hunter.Delete()
	hunter = None
	If quarry != None
		quarry.Disable()
		quarry.Delete()
		quarry = None
	EndIf
	watched = None
	gref = None
EndFunction

; Facts only (P018 lines, no gate reads them): orders the fight until the attacker is in combat, at most 10 s. A
; phase in which the hunter never fights the quarry gives the guards nothing to join (b22, bor).
Function TryFight(String asName, Actor akFrom, Actor akTo)
	Int tries = 0
	Bool ok = False
	Float w = 0.0
	While !akFrom.IsInCombat() && w < 10.0
		ok = akFrom.StartCombat(akTo, True)
		tries += 1
		Utility.Wait(1.0)
		w += 1.0
	EndWhile
	Line("SKTR|P018|fight|name" + asName + " tries=" + tries + " returned=" + ok + " incombat=" + akFrom.IsInCombat() + " state=" + akFrom.GetCombatState() + " target=" + akFrom.GetCombatTarget() + " ghost_to=" + akTo.IsGhost())
EndFunction

Function FightState(String asName, String asAt, Actor akHunter, Actor akWatched)
	Actor g = guards[0]
	Actor g2 = guards[nGuards - 1]
	Line("SKTR|P018|state|name" + asName + " at" + asAt + " h3d=" + akHunter.Is3DLoaded() + " hai=" + akHunter.IsAIEnabled() + " hcombat=" + akHunter.IsInCombat() + " hstate=" + akHunter.GetCombatState() + " htarget=" + akHunter.GetCombatTarget() + " hhostile=" + akHunter.IsHostileToActor(akWatched) + " hweapon=" + akHunter.GetEquippedWeapon() + " hbleed=" + akHunter.IsBleedingOut() + " wcombat=" + akWatched.IsInCombat() + " wtarget=" + akWatched.GetCombatTarget() + " wbleed=" + akWatched.IsBleedingOut() + " g3d=" + g.Is3DLoaded() + " gai=" + g.IsAIEnabled() + " ghostile=" + g.IsHostileToActor(akHunter) + " gsees=" + akHunter.IsDetectedBy(g) + " g2sees=" + akHunter.IsDetectedBy(g2) + " g2aggr=" + g2.GetValue(AggressionAV) + " gaggr=" + g.GetValue(AggressionAV) + " gdist=" + (g.GetDistance(akHunter) as Int))
EndFunction

Int Function CountInCombat()
	Int n = 0
	Int i = 0
	While i < nGuards
		If guards[i] != None && guards[i].IsInCombat()
			n += 1
		EndIf
		i += 1
	EndWhile
	Return n
EndFunction

; ------------------------------------------------------------------------------------------------ mode scan

Function RunScan()
	Actor p = Game.GetPlayer()
	p.MoveTo(NewAtlantisMarker)
	WaitReady()
	scanActors = new Actor[4]
	scanEvents = new Int[4]
	scanActors[0] = PlaceScan(NpcScanA, -3.0)
	scanActors[1] = PlaceScan(NpcScanB, -1.0)
	scanActors[2] = PlaceScan(NpcScanC, 1.0)
	scanActors[3] = PlaceScan(NpcScanD, 3.0)
	; B: the SFBGS003_AddBountyScannerCrimes pattern; C: B plus SetBountyWantedAV; D: SetBountyWantedAV only
	SetCrimes(scanActors[1])
	SetCrimes(scanActors[2])
	SetWanted(scanActors[2])
	SetWanted(scanActors[3])
	Bool ta = SFTA00 != None && SFTA00.IsCompleted()
	LogScanActor("=A", "=control", 0, ta)
	LogScanActor("=B", "=crimes", 1, ta)
	LogScanActor("=C", "=crimes_wanted", 2, ta)
	LogScanActor("=D", "=wanted", 3, ta)
	Int i = 0
	While i < 4
		RegisterForRemoteEvent(scanActors[i], "OnScanned")
		i += 1
	EndWhile
	MsgScanIntro.Show()
	Float t = 0.0
	While CountScanned() < 4 && t < ScanTimeout
		Utility.Wait(1.0)
		t += 1.0
	EndWhile
	Utility.Wait(2.0)
	Int answers = 0
	answers += Ask("=A", MsgScanA)
	answers += Ask("=B", MsgScanB)
	answers += Ask("=C", MsgScanC)
	answers += Ask("=D", MsgScanD)
	Int d = MsgScanDetail.Show()
	String da = "=nonered"
	If d == 0
		da = "=details"
	ElseIf d == 1
		da = "=nodetails"
	EndIf
	Line("SKTR|H018|scandetail|button=" + d + " answer" + da)
	String[] labels = new String[4]
	labels[0] = "=A"
	labels[1] = "=B"
	labels[2] = "=C"
	labels[3] = "=D"
	Int scanned = 0
	Int j = 0
	While j < 4
		Line("SKTR|H018|scanstate|label" + labels[j] + " isscanned=" + YesNo(scanActors[j].IsScanned()) + " scannedav=" + scanActors[j].GetValue(ScannedAV) + " events=" + scanEvents[j])
		If scanEvents[j] > 0
			scanned += 1
		EndIf
		UnregisterForRemoteEvent(scanActors[j], "OnScanned")
		scanActors[j].Disable()
		scanActors[j].Delete()
		scanActors[j] = None
		j += 1
	EndWhile
	Line("SKTR|DONE|H018|mode=scan answers=" + answers + " scanned=" + scanned)
	Finish()
EndFunction

Actor Function PlaceScan(ActorBase akBase, Float afSide)
	Actor p = Game.GetPlayer()
	Actor s = p.PlaceActorAtMe(akBase)
	Float a = p.GetAngleZ()
	s.MoveTo(p, Math.Sin(a) * 6.0 + Math.Cos(a) * afSide, Math.Cos(a) * 6.0 - Math.Sin(a) * afSide, 0.0)
	s.SetValue(AggressionAV, 0.0)
	s.SetRestrained(True) ; stays in its place in the row
	Return s
EndFunction

Function SetCrimes(Actor akActor)
	akActor.SetValue(ScannedAV, 0.0)
	akActor.AddBountyCrime(CrimesCommon)
	akActor.SetValue(AmountAV, 500.0)
EndFunction

Function SetWanted(Actor akActor)
	akActor.SetValue(WantedAliveAV, 1.0)
	akActor.AddKeyword(KwWantedDead)
	akActor.AddKeyword(KwWantedAlive)
EndFunction

Function LogScanActor(String asLabel, String asSetup, Int aiIndex, Bool abTa)
	Actor s = scanActors[aiIndex]
	Line("SKTR|H018|scanactor|label" + asLabel + " setup" + asSetup + " ref=" + s + " wantedav=" + s.GetValue(WantedAliveAV) + " amount=" + s.GetValue(AmountAV) + " scannedav=" + s.GetValue(ScannedAV) + " kwdead=" + YesNo(s.HasKeyword(KwWantedDead)) + " kwalive=" + YesNo(s.HasKeyword(KwWantedAlive)) + " sfta00done=" + abTa)
EndFunction

Int Function CountScanned()
	Int n = 0
	Int i = 0
	While i < 4
		If scanEvents[i] > 0
			n += 1
		EndIf
		i += 1
	EndWhile
	Return n
EndFunction

Int Function Ask(String asLabel, Message akMsg)
	Int b = akMsg.Show()
	String ans = "=unsure"
	If b == 0
		ans = "=red"
	ElseIf b == 1
		ans = "=notred"
	EndIf
	Line("SKTR|H018|scananswer|label" + asLabel + " button=" + b + " answer" + ans)
	Return 1
EndFunction

Event ObjectReference.OnScanned(ObjectReference akSender)
	If scanActors == None
		Return
	EndIf
	Int i = scanActors.Find(akSender as Actor)
	If i < 0
		Return
	EndIf
	scanEvents[i] = scanEvents[i] + 1
	String label = "=A"
	If i == 1
		label = "=B"
	ElseIf i == 2
		label = "=C"
	ElseIf i == 3
		label = "=D"
	EndIf
	Line("SKTR|H018|scanned|label" + label + " ref=" + akSender)
EndEvent
