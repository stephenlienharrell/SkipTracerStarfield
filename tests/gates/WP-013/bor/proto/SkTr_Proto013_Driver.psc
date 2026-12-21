ScriptName SkTr_Proto013_Driver extends Quest
{Dev-only session driver of WP-013 (leaf-wp-013.2). Never shipped: it lives in tests/gates/WP-013/bor/proto/ and its
quest is in the throwaway plugin SkTr_Proto_WP013.esm. Each session runs one Mode, a Const property whose value comes
from the plugin (the bor runner builds one plugin variant per session), not from the save:
  API   coc start: give the vanilla Frontier as home ship (as MQ101 does; WP-005 GiveShip), the crime-gold round trip on
        two crime factions, kills of spawned Crimson Fleet and Spacer NPCs by the player, the mute test (fallback timer
        alone), then the save SaveName that LOAD and PLAY load.
  FT    coc start in an interior: give the ship, then Trials laps of Game.FastTravel to the landed home ship and back
        to a marker in the interior (the vanilla New Atlantis tram and MAST lift are Game.FastTravel calls).
  LOAD  load the API save: the probe logs OnPlayerLoadGame; nothing else.
  WAIT  coc start at the place Place: the game-time change of Game.PassTime(1) called from a timer event (not a
        console call, handbook 5.3), then a 24-hour game-time timer across Game.PassTime(26), which must fire once.
  PLAY  load the API save and wait for a person or computer use to play the trial sheet (docs/parts/WP-013/bor-run.md
        Part C); console entry points: cgf "SkTr_Proto013_Driver.Mark" <kind>, cgf "SkTr_Proto013_Driver.Credits",
        cgf "SkTr_Proto013_Driver.TakeShip", cgf "SkTr_Proto013_Driver.SwitchBack", cgf "SkTr_Proto013_Driver.DockTarget",
        cgf "SkTr_Proto013_Driver.EndPlay".
        Console entry points only store a request and start a timer; the work runs in OnTimer (handbook 5.3: a cgf
        call runs while the console is open and must not wait).
Lines go to the probe's user log (LogName), so one timeline holds the events and the trial marks. Facts only, never a
verdict: tools/gates/wp-013/check-session.mjs decides. A save keeps this script's running stack, so a load resumes the
run that made the save; that run reads SessionId again after each wait and ends quietly when it is not its own.}

ActorBase Property CfNpc Auto Const
{LvlCrimsonFleet_Recruit_Aggro, Starfield.esm 15E25F}
Faction Property CrimeFreestar Auto Const
Faction Property CrimeUC Auto Const
Form Property FrontierTemplate Auto Const
{Constellation_Frontier_Template (GBFM), Starfield.esm 00B730: the ship TakeShip places}
GlobalVariable Property GameHour Auto Const
{GameHour, Starfield.esm 000038}
Bool Property GiveHomeShip = True Auto Const
Int Property HomeShipQuestId Auto Const
{SQ_PlayerShip, Starfield.esm QUST 0174A2 (95394)}
String Property LogName = "SkTr_Probe013" Auto Const
Form Property Marker Auto Const
{XMarker (STAT), Starfield.esm 00003B}
String Property Mode = "API" Auto Const
GlobalVariable Property MuteEvents Auto Const
String Property Place = "na" Auto Const
SkTr_Proto013_Probe Property Probe Auto Const
Bool Property QuitWhenDone = True Auto Const
Float Property ReadyTimeout = 300.0 Auto Const
String Property SaveName = "" Auto Const
String Property SessionId = "" Auto Const
Float Property SettleSeconds = 10.0 Auto Const
ActorBase Property SpacerNpc Auto Const
{LvlSpacer_Recruit_Aggro, Starfield.esm 1691E2: a kill that must add no price}
Int Property Trials = 20 Auto Const

Int REQ_ID = 5 Const
Int WAIT24_ID = 7 Const

String[] kindNames
Int[] kindCounts
String request = ""
Int passHours = 0
Bool passDone = False
Int timer24Count = 0
Bool endRequested = False
SpaceshipReference frontier

Function Line(String s)
	Debug.TraceUser(LogName, s)
	Debug.Trace("SkTr_Proto013_Driver " + s)
EndFunction

String Function Stamp()
	Return " rt=" + Utility.GetCurrentRealTime() + " gt=" + Utility.GetCurrentGameTime()
EndFunction

Event OnQuestInit()
	Debug.OpenUserLog(LogName)
	kindNames = new String[17]
	kindNames[0] = "gravjump"
	kindNames[1] = "ft-ship"
	kindNames[2] = "landing"
	kindNames[3] = "takeoff"
	kindNames[4] = "dock-station"
	kindNames[5] = "undock-station"
	kindNames[6] = "dock-ship"
	kindNames[7] = "undock-ship"
	kindNames[8] = "loaddoor"
	kindNames[9] = "cydonia"
	kindNames[10] = "lift"
	kindNames[11] = "buy"
	kindNames[12] = "capture"
	kindNames[13] = "switchback"
	kindNames[14] = "fleetkill"
	kindNames[15] = "wait"
	kindNames[16] = "crime"
	kindCounts = new Int[17]
	RegisterForRemoteEvent(Game.GetPlayer(), "OnPlayerLoadGame")
	Run("start")
EndEvent

Event Actor.OnPlayerLoadGame(Actor akSender)
	Debug.OpenUserLog(LogName)
	Run("load")
EndEvent

; True when this run was resumed from a save in a later session (its session id is not the plugin's now).
Bool Function Stale(String asSid)
	If asSid != SessionId
		Line("SKTR|DRIVER|stale run of " + asSid + " ended (now " + SessionId + ")" + Stamp())
		Return True
	EndIf
	Return False
EndFunction

Function Run(String asWhen)
	String sid = SessionId
	If asWhen == "start" && (Mode == "LOAD" || Mode == "PLAY")
		Line("SKTR|DRIVER|waiting for the load mode=" + Mode + " session=" + sid + Stamp())
		Return
	EndIf
	If asWhen == "load" && !(Mode == "LOAD" || Mode == "PLAY")
		Return
	EndIf
	Actor player = Game.GetPlayer()
	Float waited = 0.0
	While !player.Is3DLoaded() && waited < ReadyTimeout
		Utility.Wait(1.0)
		waited += 1.0
	EndWhile
	Utility.Wait(SettleSeconds)
	If Stale(sid)
		Return
	EndIf
	Line("SKTR|DRIVER|start mode=" + Mode + " session=" + sid + " when=" + asWhen + " waited=" + waited + " place=" + Place + " cell=" + player.GetParentCell() + Stamp())
	If Mode == "API"
		If GiveHomeShip
			GiveShip()
		EndIf
		ApiCrime()
		ApiKill()
		MuteTest(sid)
		If Stale(sid)
			Return
		EndIf
		DoSave()
	ElseIf Mode == "FT"
		If GiveHomeShip
			GiveShip()
		EndIf
		FtLoop(sid)
	ElseIf Mode == "LOAD"
		Probe.MarkTrial("load", 1)
		Utility.Wait(5.0)
	ElseIf Mode == "WAIT"
		WaitTest(sid)
	ElseIf Mode == "PLAY"
		Line("SKTR|DRIVER|play ready: mark each trial with cgf, end with cgf EndPlay" + Stamp())
		Float played = 0.0
		While !endRequested && played < 21600.0
			Utility.Wait(5.0)
			played += 5.0
		EndWhile
	EndIf
	If Stale(sid)
		Return
	EndIf
	Line("SKTR|DONE|P013|mode=" + Mode + " session=" + sid + " when=" + asWhen + Stamp())
	Utility.Wait(3.0)
	If QuitWhenDone
		Debug.QuitGame()
	EndIf
EndFunction

; ------------------------------------------------------------------ API

Function ApiCrime()
	CrimeTrip(CrimeUC, "uc")
	CrimeTrip(CrimeFreestar, "freestar")
EndFunction

Function CrimeTrip(Faction akFac, String asName)
	Int t0 = akFac.GetCrimeGold()
	Int nv0 = akFac.GetCrimeGoldNonViolent()
	Int v0 = akFac.GetCrimeGoldViolent()
	akFac.ModCrimeGold(250, False)
	Utility.Wait(2.0)
	Int t1 = akFac.GetCrimeGold()
	Int nv1 = akFac.GetCrimeGoldNonViolent()
	Int v1 = akFac.GetCrimeGoldViolent()
	akFac.ModCrimeGold(150, True)
	Utility.Wait(2.0)
	Int t2 = akFac.GetCrimeGold()
	Int nv2 = akFac.GetCrimeGoldNonViolent()
	Int v2 = akFac.GetCrimeGoldViolent()
	akFac.SetCrimeGold(0)
	akFac.SetCrimeGoldViolent(0)
	Utility.Wait(2.0)
	Int t3 = akFac.GetCrimeGold()
	Int nv3 = akFac.GetCrimeGoldNonViolent()
	Int v3 = akFac.GetCrimeGoldViolent()
	akFac.SetCrimeGold(nv0)
	akFac.SetCrimeGoldViolent(v0)
	Utility.Wait(1.0)
	Int t4 = akFac.GetCrimeGold()
	Line("SKTR|API|crime fac=" + asName + " t0=" + t0 + " nv0=" + nv0 + " v0=" + v0 + " t1=" + t1 + " nv1=" + nv1 + " v1=" + v1 + " t2=" + t2 + " nv2=" + nv2 + " v2=" + v2 + " t3=" + t3 + " nv3=" + nv3 + " v3=" + v3 + " t4=" + t4 + Stamp())
EndFunction

Function ApiKill()
	KillOne(CfNpc, "cf1")
	KillOne(CfNpc, "cf2")
	KillOne(SpacerNpc, "spacer")
EndFunction

Function KillOne(ActorBase akBase, String asTag)
	Actor player = Game.GetPlayer()
	Actor a = player.PlaceActorAtMe(akBase, 4, None, False, False, True)
	If a == None
		Line("SKTR|API|kill tag=" + asTag + " spawned=False" + Stamp())
		Return
	EndIf
	Float waited = 0.0
	While !a.Is3DLoaded() && waited < 15.0
		Utility.Wait(0.5)
		waited += 0.5
	EndWhile
	Bool fleet = a.IsInFaction(Probe.FleetGroup)
	Int price0 = Probe.Price.GetValueInt()
	a.Kill(player)
	; OnKill reaches the probe about 3 s after Kill() (b22 session 1), then its wake debounce runs 2 s: wait past both, so
	; the price is read after the event and no wake is pending when the mute window opens
	Utility.Wait(8.0)
	Line("SKTR|API|kill tag=" + asTag + " spawned=True victim=" + a + " fleet=" + fleet + " dead=" + a.IsDead() + " price0=" + price0 + " price1=" + Probe.Price.GetValueInt() + Stamp())
	a.Disable()
	a.Delete()
EndFunction

Function MuteTest(String asSid)
	MuteEvents.SetValue(1.0)
	Line("SKTR|MUTE|on period=" + Probe.FallbackSeconds + Stamp())
	; one event inside the window, so a MUTED line shows the flag held it back
	KillOne(SpacerNpc, "muted")
	Utility.Wait(Probe.FallbackSeconds * 2.5)
	MuteEvents.SetValue(0.0)
	Line("SKTR|MUTE|off" + Stamp())
EndFunction

Function DoSave()
	If SaveName == ""
		Return
	EndIf
	Game.RequestSaveByName(SaveName)
	Utility.Wait(8.0)
	Line("SKTR|DRIVER|save requested name=" + SaveName + Stamp())
EndFunction

; ------------------------------------------------------------------ FT

Function FtLoop(String asSid)
	Actor player = Game.GetPlayer()
	SpaceshipReference ship = Game.GetPlayerHomeSpaceShip()
	If ship == None
		Line("SKTR|DRIVER|ft no home ship" + Stamp())
		Return
	EndIf
	ObjectReference back = player.PlaceAtMe(Marker, 1, True, False, False)
	Line("SKTR|DRIVER|ft marker=" + back + " cell=" + player.GetParentCell() + " ship=" + ship + Stamp())
	Int i = 1
	While i <= Trials
		Probe.MarkTrial("ft-ship", i)
		Game.FastTravel(ship)
		LogArrival(ship, "ft-ship", i)
		If Stale(asSid)
			Return
		EndIf
		Probe.MarkTrial("ft-interior", i)
		Game.FastTravel(back)
		LogArrival(back, "ft-interior", i)
		If Stale(asSid)
			Return
		EndIf
		i += 1
	EndWhile
	back.Disable()
	back.Delete()
EndFunction

Function LogArrival(ObjectReference akTarget, String asKind, Int aiN)
	Actor player = Game.GetPlayer()
	Float waited = 0.0
	While (player.GetParentCell() != akTarget.GetParentCell() || player.GetDistance(akTarget) > 100.0) && waited < 60.0
		Utility.Wait(1.0)
		waited += 1.0
	EndWhile
	Utility.Wait(SettleSeconds)
	Line("SKTR|ARRIVE|kind=" + asKind + " n=" + aiN + " waited=" + waited + " dist=" + player.GetDistance(akTarget) + " cell=" + player.GetParentCell() + Stamp())
EndFunction

; ------------------------------------------------------------------ WAIT

Function WaitTest(String asSid)
	Line("SKTR|WAITT|place=" + Place + " phase=before gh=" + GameHour.GetValue() + Stamp())
	StartTimerGameTime(24.0, WAIT24_ID)
	PassFromTimer(1)
	Line("SKTR|WAITT|place=" + Place + " phase=after1 hours=1 gh=" + GameHour.GetValue() + " timer24=" + timer24Count + Stamp())
	If Stale(asSid)
		Return
	EndIf
	PassFromTimer(26)
	Utility.Wait(10.0)
	Line("SKTR|WAITT|place=" + Place + " phase=after26 hours=26 gh=" + GameHour.GetValue() + " timer24=" + timer24Count + Stamp())
	Utility.Wait(10.0)
	Line("SKTR|WAITT|place=" + Place + " phase=final timer24=" + timer24Count + Stamp())
EndFunction

Function PassFromTimer(Int aiHours)
	passHours = aiHours
	passDone = False
	request = "pass"
	StartTimer(0.5, REQ_ID)
	Float waited = 0.0
	While !passDone && waited < 60.0
		Utility.Wait(0.5)
		waited += 0.5
	EndWhile
	Utility.Wait(5.0)
EndFunction

Event OnTimerGameTime(Int aiTimerID)
	If aiTimerID == WAIT24_ID
		timer24Count += 1
		Line("SKTR|WAITT|place=" + Place + " timer24 fired count=" + timer24Count + Stamp())
	EndIf
EndEvent

; ------------------------------------------------------------------ PLAY: console entry points and their timer

Event OnTimer(Int aiTimerID)
	If aiTimerID != REQ_ID
		Return
	EndIf
	String what = request
	request = ""
	If what == "pass"
		Game.PassTime(passHours)
		passDone = True
	ElseIf what == "credits"
		Game.GetPlayer().AddItem(Game.GetCredits(), 400000)
		Line("SKTR|CASE|credits added=400000" + Stamp())
	ElseIf what == "takeship"
		DoTakeShip()
	ElseIf what == "switchback"
		DoSwitchBack()
	ElseIf what == "docktarget"
		DoDockTarget()
	ElseIf what == "end"
		endRequested = True
	EndIf
EndEvent

; 0xE03 = SkTr_Proto013_Driver in tests/gates/WP-013/bor/proto/formids.lock.json (tools/gates/wp-013/check-harness.mjs
; keeps the two equal)
SkTr_Proto013_Driver Function Get() Global
	Return Game.GetFormFromFile(0xE03, "SkTr_Proto_WP013.esm") as SkTr_Proto013_Driver
EndFunction

Function Mark(Int aiKind) Global
	SkTr_Proto013_Driver d = Get()
	If d != None
		d.MarkKind(aiKind)
	EndIf
EndFunction

Function Credits() Global
	Get().Ask("credits")
EndFunction

Function TakeShip() Global
	Get().Ask("takeship")
EndFunction

Function SwitchBack() Global
	Get().Ask("switchback")
EndFunction

Function DockTarget() Global
	Get().Ask("docktarget")
EndFunction

Function EndPlay() Global
	Get().Ask("end")
EndFunction

Function Ask(String asWhat)
	request = asWhat
	StartTimer(0.5, REQ_ID)
EndFunction

; aiKind is 1-based as in the trial sheet (1 gravjump ... 17 crime)
Function MarkKind(Int aiKind)
	If aiKind < 1 || aiKind > kindNames.Length
		Line("SKTR|NOTE|bad kind " + aiKind + Stamp())
		Return
	EndIf
	kindCounts[aiKind - 1] = kindCounts[aiKind - 1] + 1
	Probe.MarkTrial(kindNames[aiKind - 1], kindCounts[aiKind - 1])
EndFunction

; "Capture" without a boarding fight: a Frontier-template ship placed beside the piloted (or home) ship, added to the
; player's ships and made home by the native call alone (no technician); the sheet then docks with it and flies it.
Function DoTakeShip()
	Actor player = Game.GetPlayer()
	ObjectReference anchor = player.GetSpaceship()
	If anchor == None
		anchor = Game.GetPlayerHomeSpaceShip()
	EndIf
	If anchor == None
		anchor = player
	EndIf
	SpaceshipReference taken = anchor.PlaceShipAtMeOffset(FrontierTemplate, 150.0, 0.0, 0.0, 4, True, True)
	If taken == None
		Line("SKTR|CASE|capture placed=False" + Stamp())
		Return
	EndIf
	frontier = Game.GetPlayerHomeSpaceShip()
	Game.AddPlayerOwnedShip(taken)
	Bool ok = Game.TrySetPlayerHomeSpaceShip(taken)
	Utility.Wait(2.0)
	Line("SKTR|CASE|capture placed=True ship=" + taken + " previous=" + frontier + " set=" + ok + " home=" + Game.GetPlayerHomeSpaceShip() + Stamp())
EndFunction

; A ship to dock with (dock-ship and undock-ship trials): a Frontier-template ship placed 150 m beside the piloted
; ship, not owned by the player.
Function DoDockTarget()
	ObjectReference anchor = Game.GetPlayer().GetSpaceship()
	If anchor == None
		anchor = Game.GetPlayerHomeSpaceShip()
	EndIf
	SpaceshipReference target = None
	If anchor != None
		target = anchor.PlaceShipAtMeOffset(FrontierTemplate, 150.0, 0.0, 0.0, 4, True, True)
	EndIf
	Line("SKTR|CASE|docktarget placed=" + (target != None) + " ship=" + target + " anchor=" + anchor + Stamp())
EndFunction

; Fallback for the technician step: make the previous home ship home again by the native call.
Function DoSwitchBack()
	If frontier == None
		SQ_PlayerShipScript sq = Game.GetFormFromFile(HomeShipQuestId, "Starfield.esm") as SQ_PlayerShipScript
		If sq != None
			frontier = sq.Frontier_ModularREF as SpaceshipReference
		EndIf
	EndIf
	Bool ok = Game.TrySetPlayerHomeSpaceShip(frontier)
	Utility.Wait(2.0)
	Line("SKTR|CASE|switchback by=script ship=" + frontier + " set=" + ok + " home=" + Game.GetPlayerHomeSpaceShip() + Stamp())
EndFunction

; ------------------------------------------------------------------ home ship for a coc start (WP-005 GiveShip)

; Vanilla sources (rux616/modding-sf1-scripts-vanilla, tag Starfield-v1.16.244.0-23518663; cites and blob hashes in
; tests/gates/WP-005/vanilla-homeship-excerpt.md): MQ101Script.psc:119 and 144-145, SQ_PlayerShipScript.psc:455-469
; (ResetHomeShip), 148 and 154 (Frontier_ModularREF, NewAtlantisShipLandingMarker), 1244-1249 (debugMovePlayerShip).
; PROVEN on bor by the WP-005 harness (2026-12-10: homeship=Frontier_ModularREF 0003F7E8 after a coc start).
Function GiveShip()
	If Game.GetPlayerHomeSpaceShip() != None
		Line("SKTR|DRIVER|homeship already=" + Game.GetPlayerHomeSpaceShip() + Stamp())
		Return
	EndIf
	SQ_PlayerShipScript sq = Game.GetFormFromFile(HomeShipQuestId, "Starfield.esm") as SQ_PlayerShipScript
	If sq == None
		Line("SKTR|DRIVER|homeship quest=None" + Stamp())
		Return
	EndIf
	Float waited = 0.0
	While !sq.IsRunning() && waited < 60.0
		Utility.Wait(1.0)
		waited += 1.0
	EndWhile
	SpaceshipReference ship = sq.Frontier_ModularREF as SpaceshipReference
	ObjectReference landing = sq.NewAtlantisShipLandingMarker
	If ship == None
		Line("SKTR|DRIVER|homeship frontier=None" + Stamp())
		Return
	EndIf
	sq.ResetHomeShip(ship)
	waited = 0.0
	While Game.GetPlayerHomeSpaceShip() != ship && waited < 20.0
		Utility.Wait(1.0)
		waited += 1.0
	EndWhile
	If landing != None
		sq.debugMovePlayerShip(ship, landing)
		Utility.Wait(5.0)
	EndIf
	frontier = ship
	Line("SKTR|DRIVER|homeship given=" + (Game.GetPlayerHomeSpaceShip() == ship) + " ship=" + Game.GetPlayerHomeSpaceShip() + " cell=" + ship.GetParentCell() + Stamp())
EndFunction
