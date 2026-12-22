ScriptName SkTr_Proto015_Harness extends Quest
{Dev-only test driver for WP-015 (ship spawning, the legendary copy, boarding, the release guard, the signature-ship
lifecycle, landing and the hail; leaf-wp-015.2 and leaf-wp-015.3). Never shipped: it lives in tests/gates/WP-015/bor/proto/,
not scripts/Source/, so tools/build.ps1 never compiles or packs it. Its quest is in the dev-only plugin SkTr_Proto_WP015.esm
(records generator, config in this folder); the ships it spawns are in SkTr_Proto_WP015_Ships.esm (plugin A) and
BlueprintShips-SkTr_Proto_WP015.esm (plugin B), written on bor by tools/gates/wp-015/ships; the program number comes
from SkTr_Proto_WP015_Mode.esm (one Global; a value set by a bat line never reaches a script, handbook). Vanilla script
types only, plus SQ_PlayerShipScript (read, never changed).

Programs (Mode global): 1 ships, 2 dock, 3 guard, 4 soak, 5 control, 6 g60, 7 g61, 8 hail, 9 long.
Every session starts from a coc start (first session) or from the save this harness made at the end of the session before
(the runner's bat line "load <next>"), runs, logs SKTR|DONE|H015|program=<p> session=<n> next=<save|end> and quits.
Space programs first put the player in their ship in space the way the vanilla DebugGoToSpaceQuest does (stage 10:
Frontier to NewGameShipMarkerREF, ResetHomeShip, HandleShipTakeOff, pilot seat; READ, fragment
QF_DebugGoToSpaceQuest_0029C659). The player and the home ship are made hard to kill for the test (ghost player,
essential home ship), never by tgm.

It only logs facts (ok=yes/no, counts, FormIDs); tools/gates/wp-015/check-session.mjs decides. The word of a failing
check is never printed (tools/pc/sktr_game.py treats it as a harness failure). Lines: user log LogName (Debug.TraceUser)
and the Papyrus log, all starting SKTR|H015|<topic>| or SKTR|DONE|H015|.}

String Property LogName = "SkTr_Harness015" Auto Const
Keyword Property SpawnedKeyword Auto Const Mandatory
{SkTr_Proto015_KW_Spawned: on every ref this harness spawns (E-10 rule; the audit counts it)}
ActorBase Property BoarderBase Auto Const Mandatory
{a vanilla hostile human template (15E264:Starfield.esm LvlCrimsonFleet_Assault_Aggro, WP-044 lookups)}
Message Property HailMsg Auto Const Mandatory
{the fallback Message-form hail (RT-33): one line, three replies}
Bool Property QuitWhenDone = True Auto Const
Float Property ReadyTimeout = 300.0 Auto Const
Float Property SettleSeconds = 10.0 Auto Const
Float Property FightSeconds = 20.0 Auto Const
Float Property IdleBeforeSave = 60.0 Auto Const
{plan/03 save-size method: 60 s idle, then three saves}
Int Property SoakBlocks = 5 Auto Const
Int Property CyclesPerBlock = 10 Auto Const
Int Property BoardEvery = 5 Auto Const
{boarding cycles: every BoardEvery-th cycle of a block (2 of 10, so 10 of 50)}
Int Property G60Rounds = 20 Auto Const
Int Property G60SwapRound = 10 Auto Const
Int Property G60BoardRound = 5 Auto Const
Int Property MaxLandAttempts = 4 Auto Const
{G-61: landings tried per site (candidates that pass CanLandAtMarker); each costs up to 150 s}
Float Property DefaultUnitsPerMeter = 1.0 Auto Const
{Starfield positions are metres (bor b22, WP-016/WP-018: Skyrim-unit offsets were 70 times too far)}

String Property ShipsA = "SkTr_Proto_WP015_Ships.esm" AutoReadOnly
String Property ShipsB = "BlueprintShips-SkTr_Proto_WP015.esm" AutoReadOnly
String Property ModeFile = "SkTr_Proto_WP015_Mode.esm" AutoReadOnly
String Property ShipsC = "SkTr_Proto_WP015_FullCell.esm" AutoReadOnly
{b26: the dev-only full-cell plugin C (ships.plan.json fullCellVariants); missing when the option is off}
Int Property ID_FORMS_A = 0x1100 AutoReadOnly
Int Property ID_TRAVEL = 0x1101 AutoReadOnly
Int Property ID_LANDING = 0x1102 AutoReadOnly
Int Property ID_FORMS_B = 0x1180 AutoReadOnly
Int Property ID_MODE = 0x11F0 AutoReadOnly
Int Property ID_FORMS_C = 0x2000 AutoReadOnly
Int Property XMARKER_ID = 0x0000003B AutoReadOnly
{XMarker STAT in Starfield.esm: dbg probe's marker (SkTr:Debug) and the build tool's placeholder for a missing entry}
Int Property PILOT_SEAT_KW_ID = 0x00005627 AutoReadOnly
{PilotSeatKeyword: vanilla RobotQuestRunner.psc gets it as Game.GetForm(0x00005627) (READ)}
Int Property DEBUG_GO_TO_SPACE_ID = 0x0029C659 AutoReadOnly
{DebugGoToSpaceQuest: vanilla fragment file QF_DebugGoToSpaceQuest_0029C659.psc (READ)}
Int Property VANILLA_CAPTAIN_ID = 0x00054512 AutoReadOnly
{the vanilla Camulus' own pilot NPC in Starfield.esm (READ: evidence/inspect.json "pilot", and pilotbase=00054512 in the b23 log)}
Int Property WEAPON_GROUP_1_ID = 0x000003A3 AutoReadOnly
{ShipSystemWeaponGroup1Health; groups 2 and 3 are the next two IDs, 3A4 and 3A5 (READ: SF1Edit dump, WP-010 evidence)}
Float Property RADIUS = 20000.0 AutoReadOnly

; FormList A indices (tests/gates/WP-015/bor/ships/ships.plan.json formListItems[0]; check-harness.mjs keeps them in step)
Int Property F_CAMULUS = 0 AutoReadOnly
Int Property F_CUTTER = 1 AutoReadOnly
Int Property F_CAMULUS_CAPTAIN = 2 AutoReadOnly
Int Property F_CUTTER_CAPTAIN = 3 AutoReadOnly
Int Property F_VANILLA_CAMULUS = 4 AutoReadOnly
Int Property F_VANILLA_TARGET = 5 AutoReadOnly
Int Property F_LANDING_MARKER = 6 AutoReadOnly
Int Property F_ENGINE_HEALTH = 7 AutoReadOnly
Int Property F_SPACESHIP_CREW = 8 AutoReadOnly
Int Property F_ACTOR_TYPE_NPC = 9 AutoReadOnly
Int Property F_SQ_PLAYER_SHIP = 10 AutoReadOnly
Int Property F_LINK_SHIP_LOAD_DOOR = 11 AutoReadOnly
Int Property F_TELEPORT_MARKER_KW = 12 AutoReadOnly
Int Property F_DEBUG_GO_TO_SPACE = 13 AutoReadOnly
Int Property F_CAMULUS_VANILLA_PILOT = 14 AutoReadOnly
{b24: our Camulus copy whose pilot link is the vanilla pilot 054512 (ships.plan.json pilotVariants; XMarker when off)}
Int Property F_CUTTER_CHILDLESS = 15 AutoReadOnly
{b27: our Razorleaf copy with childless blueprint cells (the explicit "cells": "childless" test option, the negative control)}
Int Property F_LOC_SHIP_INTERIOR = 16 AutoReadOnly
{b27: keyword LocTypeShipInterior, the template location's keyword (resolved by EditorID in Starfield.esm)}

; FormList C indices (b26, ships.plan.json plugins.C.formListItems[0]; check-harness.mjs keeps them in step)
Int Property FC_CAMULUS_FULL = 0 AutoReadOnly
Int Property FC_CUTTER_FULL = 1 AutoReadOnly
Int Property FC_CUTTER_EXTERIOR = 2 AutoReadOnly
Int Property VANILLA_CUTTER_PILOT_ID = 0x0002CC6D AutoReadOnly
{the vanilla Razorleaf's own pilot NPC in Starfield.esm (READ: evidence/inspect.json "pilot", pilotbase=0002CC6D in the b25 log)}

Int Property P_SHIPS = 1 AutoReadOnly
Int Property P_DOCK = 2 AutoReadOnly
Int Property P_GUARD = 3 AutoReadOnly
Int Property P_SOAK = 4 AutoReadOnly
Int Property P_CONTROL = 5 AutoReadOnly
Int Property P_G60 = 6 AutoReadOnly
Int Property P_G61 = 7 AutoReadOnly
Int Property P_HAIL = 8 AutoReadOnly
Int Property P_LONG = 9 AutoReadOnly

Int Property TIMER_BOOT = 1 AutoReadOnly

; ---------------------------------------------------------------- quest aliases, IDs 0-9 in proto015.yaml (the records
; generator writes no alias-typed script properties, so the harness takes them with GetAlias(id); WP-206 layout)
ReferenceAlias HunterAlias
ReferenceAlias TargetAlias
ReferenceAlias Boarder0
ReferenceAlias Boarder1
ReferenceAlias Boarder2
ReferenceAlias Boarder3
ReferenceAlias PersistA
ReferenceAlias PersistB
ReferenceAlias CaptainAlias
ReferenceAlias LandMarkerAlias

; ---------------------------------------------------------------- state kept in the save (between sessions)
Int iSession = 0
Int iBlock = 0
Int iRound = 0
Int iCycle = 0
Int iProgramSeen = 0
Bool bRunning = False
Bool bBleedout = False
String sWhen = "start"
String sPersistA = ""
String sPersistB = ""
Int iLandAttempts = 0
Int iLoads = 0

; ---------------------------------------------------------------- forms resolved each session (not refs)
FormList formsA
FormList formsB
FormList formsC
FormList travelList
FormList landingList
Form xMarker
Keyword pilotSeatKw
Keyword locShipInterior
Keyword actorTypeNpc
ActorValue engineHealth
ActorValue spaceshipCrew
ActorValue healthAV

; ================================================================ logging

Function Line(String s)
	Debug.TraceUser(LogName, s)
	Debug.Trace("SkTr_Proto015_Harness " + s)
EndFunction

String Function YN(Bool b)
	If b
		Return "yes"
	EndIf
	Return "no"
EndFunction

String Function Hex(Form f)
	If f == None
		Return "none"
	EndIf
	Return Utility.IntToHex(f.GetFormID())
EndFunction

String Function BaseHex(ObjectReference r)
	If r == None
		Return "none"
	EndIf
	Return Hex(r.GetBaseObject())
EndFunction

; ================================================================ start and load

Event OnQuestInit()
	Debug.OpenUserLog(LogName)
	RegisterForRemoteEvent(Game.GetPlayer(), "OnPlayerLoadGame")
	sWhen = "start"
	StartTimer(1.0, TIMER_BOOT)
EndEvent

Event Actor.OnPlayerLoadGame(Actor akSender)
	Debug.OpenUserLog(LogName)
	sWhen = "load"
	iLoads += 1
	bRunning = False
	StartTimer(1.0, TIMER_BOOT)
EndEvent

Event OnTimer(Int aiTimerID)
	If aiTimerID == TIMER_BOOT
		Boot()
	EndIf
EndEvent

Function Boot()
	If bRunning
		Return
	EndIf
	bRunning = True
	iSession += 1
	Line("SKTR|H015|START when=" + sWhen + " session=" + iSession)
	Actor p = Game.GetPlayer()
	Float waited = 0.0
	While !p.Is3DLoaded() && waited < ReadyTimeout
		Utility.Wait(0.5)
		waited += 0.5
	EndWhile
	Line("SKTR|H015|ready|p3d=" + YN(p.Is3DLoaded()) + " waited=" + waited)
	Utility.Wait(SettleSeconds)
	Int program = LoadForms()
	If iProgramSeen == 0
		iProgramSeen = program
	ElseIf iProgramSeen != program
		Line("SKTR|H015|program|changed from=" + iProgramSeen + " to=" + program)
		iProgramSeen = program
	EndIf
	If program == P_SHIPS
		RunShips()
	ElseIf program == P_DOCK
		RunDock()
	ElseIf program == P_GUARD
		RunGuard()
	ElseIf program == P_SOAK || program == P_CONTROL || program == P_LONG
		RunSoak(program)
	ElseIf program == P_G60
		RunG60()
	ElseIf program == P_G61
		RunG61()
	ElseIf program == P_HAIL
		RunHail()
	Else
		Done("none", "end")
	EndIf
EndFunction

String Function ProgramName(Int aiProgram)
	If aiProgram == P_SOAK
		Return "soak"
	ElseIf aiProgram == P_CONTROL
		Return "control"
	ElseIf aiProgram == P_LONG
		Return "long"
	EndIf
	Return "p" + aiProgram
EndFunction

Function Done(String asProgram, String asNext)
	Line("SKTR|DONE|H015|program=" + asProgram + " session=" + iSession + " next=" + asNext)
	bRunning = False
	If QuitWhenDone
		Utility.Wait(3.0)
		Debug.QuitGame()
	EndIf
EndFunction

; Saves under a name and waits for the request to be served (RequestSaveByName is DebugOnly; this script is compiled
; without -release, MASTER-PLAN 2.5).
Function SaveAs(String asName)
	Game.RequestSaveByName(asName)
	Utility.Wait(8.0)
	Line("SKTR|H015|save|name=" + asName)
EndFunction

; Saves for the next session and ends this one. The save holds this waiting function: in the next session it goes on
; here, and must then stop, or it would log DONE and quit that session (WP-005 handbook notes).
Function SaveAndDone(String asProgram, String asNext)
	Int loads = iLoads
	SaveAs(asNext)
	If iLoads != loads
		Return
	EndIf
	Done(asProgram, asNext)
EndFunction

; Reads the forms of plugins A, B and the mode plugin; returns the program number (0 when the mode plugin is missing).
Int Function LoadForms()
	HunterAlias = GetAlias(0) as ReferenceAlias
	TargetAlias = GetAlias(1) as ReferenceAlias
	Boarder0 = GetAlias(2) as ReferenceAlias
	Boarder1 = GetAlias(3) as ReferenceAlias
	Boarder2 = GetAlias(4) as ReferenceAlias
	Boarder3 = GetAlias(5) as ReferenceAlias
	PersistA = GetAlias(6) as ReferenceAlias
	PersistB = GetAlias(7) as ReferenceAlias
	CaptainAlias = GetAlias(8) as ReferenceAlias
	LandMarkerAlias = GetAlias(9) as ReferenceAlias
	formsA = Game.GetFormFromFile(ID_FORMS_A, ShipsA) as FormList
	formsB = Game.GetFormFromFile(ID_FORMS_B, ShipsB) as FormList
	formsC = Game.GetFormFromFile(ID_FORMS_C, ShipsC) as FormList
	travelList = Game.GetFormFromFile(ID_TRAVEL, ShipsA) as FormList
	landingList = Game.GetFormFromFile(ID_LANDING, ShipsA) as FormList
	GlobalVariable mode = Game.GetFormFromFile(ID_MODE, ModeFile) as GlobalVariable
	xMarker = Game.GetFormFromFile(XMARKER_ID, "Starfield.esm")
	pilotSeatKw = Game.GetForm(PILOT_SEAT_KW_ID) as Keyword
	healthAV = Game.GetHealthAV()
	engineHealth = Entry(F_ENGINE_HEALTH) as ActorValue
	spaceshipCrew = Entry(F_SPACESHIP_CREW) as ActorValue
	actorTypeNpc = Entry(F_ACTOR_TYPE_NPC) as Keyword
	locShipInterior = Entry(F_LOC_SHIP_INTERIOR) as Keyword
	Int program = 0
	If mode
		program = mode.GetValueInt()
	EndIf
	Line("SKTR|H015|forms|aliases=" + CountAliases() + " a=" + Hex(formsA) + " a_count=" + Count(formsA) + " b=" + Hex(formsB) + " b_count=" + Count(formsB) + " travel=" + Count(travelList) + " landing=" + Count(landingList) + " mode=" + Hex(mode) + " program=" + program + " pilotkw=" + Hex(pilotSeatKw) + " engine=" + Hex(engineHealth) + " crew=" + Hex(spaceshipCrew) + " npckw=" + Hex(actorTypeNpc))
	Line("SKTR|H015|formsc|c=" + Hex(formsC) + " c_count=" + Count(formsC))
	Return program
EndFunction

Int Function CountAliases()
	Int n = 0
	If HunterAlias && TargetAlias && Boarder0 && Boarder1 && Boarder2 && Boarder3
		n += 6
	EndIf
	If PersistA && PersistB && CaptainAlias && LandMarkerAlias
		n += 4
	EndIf
	Return n
EndFunction

Int Function Count(FormList akList)
	If akList == None
		Return 0
	EndIf
	Return akList.GetSize()
EndFunction

; Entry i of FormList A, or None when it is missing or the XMarker placeholder.
Form Function Entry(Int i)
	Return ListEntry(formsA, i)
EndFunction

Form Function ListEntry(FormList akList, Int i)
	If akList == None || i >= akList.GetSize()
		Return None
	EndIf
	Form f = akList.GetAt(i)
	If f == xMarker
		Return None
	EndIf
	Return f
EndFunction

; ================================================================ space, the home ship and seats

SpaceshipReference Function Home()
	Return Game.GetPlayerHomeSpaceShip()
EndFunction

; Puts the player in their ship in space as vanilla DebugGoToSpaceQuest stage 10 does (READ), unless already there.
Bool Function GoToSpace()
	Actor p = Game.GetPlayer()
	If p.IsInSpace() && Home() != None && p.GetCurrentShipRef() == Home()
		Line("SKTR|H015|space|ok=yes how=already ship=" + Hex(Home()))
		Protect()
		Return True
	EndIf
	Quest q = Entry(F_DEBUG_GO_TO_SPACE) as Quest
	If q == None
		q = Game.GetForm(DEBUG_GO_TO_SPACE_ID) as Quest
	EndIf
	If q == None
		Line("SKTR|H015|space|ok=no how=no_quest")
		Return False
	EndIf
	q.SetStage(10)
	Float waited = 0.0
	While waited < 90.0 && !(p.IsInSpace() && Home() != None)
		Utility.Wait(1.0)
		waited += 1.0
	EndWhile
	Utility.Wait(5.0)
	Bool ok = p.IsInSpace() && Home() != None
	Line("SKTR|H015|space|ok=" + YN(ok) + " how=debug_go_to_space waited=" + waited + " ship=" + Hex(Home()) + " aboard=" + YN(p.GetCurrentShipRef() == Home()) + " sit=" + p.GetSitState())
	If ok
		Protect()
	EndIf
	Return ok
EndFunction

; The test must not end in a death screen: ghost player, essential home ship (never tgm, plan/03 8.5).
Function Protect()
	Game.GetPlayer().SetGhost(True)
	SpaceshipReference h = Home()
	If h
		h.SetEssential(True)
		h.SetValue(Game.GetInvulnerableAV(), 1.0)
	EndIf
EndFunction

; The pilot seat of a ship: a ref with PilotSeatKeyword whose parent ship is that ship.
ObjectReference Function PilotSeat(SpaceshipReference akShip)
	If pilotSeatKw == None || akShip == None
		Return None
	EndIf
	ObjectReference[] seats = Game.GetPlayer().FindAllReferencesWithKeyword(pilotSeatKw, RADIUS)
	Int i = 0
	While seats && i < seats.Length
		If seats[i] && seats[i].GetCurrentShipRef() == akShip
			Return seats[i]
		EndIf
		i += 1
	EndWhile
	Return None
EndFunction

; Back into the home ship's pilot seat (vanilla quickstart pattern: MoveTo(ship), then the seat's Activate(player)).
Bool Function SitInHome()
	Actor p = Game.GetPlayer()
	SpaceshipReference h = Home()
	If h == None
		Return False
	EndIf
	If p.GetCurrentShipRef() != h
		p.MoveTo(h)
		Utility.Wait(5.0)
	EndIf
	SQ_PlayerShipScript sq = Entry(F_SQ_PLAYER_SHIP) as SQ_PlayerShipScript
	ObjectReference seat = None
	If sq
		seat = sq.PlayerShipPilotSeat.GetRef()
	EndIf
	If seat == None
		seat = PilotSeat(h)
	EndIf
	If seat
		seat.Activate(p)
		Utility.Wait(4.0)
	EndIf
	Return p.GetCurrentShipRef() == h
EndFunction

Bool Function InOwned(SpaceshipReference akShip)
	SpaceshipReference[] owned = Game.GetPlayerOwnedShips()
	Int i = 0
	While owned && i < owned.Length
		If owned[i] == akShip
			Return True
		EndIf
		i += 1
	EndWhile
	Return False
EndFunction

; ================================================================ ships

; Spawns a ship disabled at the home ship (filling the alias), moves it near (MoveNear enums: ObjectReference.psc) and
; brings it in with a grav jump, as PlaceShipNearMe does. Not persistent, delete when able (E-10), tagged.
SpaceshipReference Function Spawn(Form akBase, ReferenceAlias akAlias, Int aiPosition, Int aiDistance, Bool abPersist = False)
	SpaceshipReference h = Home()
	If akBase == None || h == None
		Line("SKTR|H015|spawn|ok=no base=" + Hex(akBase) + " home=" + Hex(h))
		Return None
	EndIf
	SpaceshipReference s = h.PlaceShipAtMe(akBase, 4, False, abPersist, True, !abPersist, None, akAlias)
	If s == None
		Line("SKTR|H015|spawn|ok=no base=" + Hex(akBase) + " place=none")
		Return None
	EndIf
	s.AddKeyword(SpawnedKeyword)
	s.MoveNear(h, aiPosition, aiDistance, 0)
	Bool jumped = s.EnableWithGravJump()
	Line("SKTR|H015|spawn|ok=yes base=" + Hex(akBase) + " ref=" + Hex(s) + " alias=" + YN(akAlias == None || akAlias.GetReference() == s) + " jumped=" + YN(jumped) + " persist=" + YN(abPersist))
	Return s
EndFunction

; What a spawned ship is: parts per type (0 weapons, 1 engine, 2 shields, 3 grav drive, 4 reactor), hull, crew, doors,
; ramps, cargo, pilot.
Function Describe(String asTag, SpaceshipReference s)
	If s == None
		Line("SKTR|H015|ship|tag=" + asTag + " ref=none")
		Return
	EndIf
	Actor ai = s.GetSpaceshipAutopilotAI()
	ObjectReference[] doors = s.GetExteriorLoadDoors()
	ObjectReference[] ramps = s.GetLandingRamps()
	Int nDoors = 0
	If doors
		nDoors = doors.Length
	EndIf
	Int nRamps = 0
	If ramps
		nRamps = ramps.Length
	EndIf
	Float crew = -1.0
	If spaceshipCrew
		crew = s.GetValue(spaceshipCrew)
	EndIf
	Line("SKTR|H015|ship|tag=" + asTag + " ref=" + Hex(s) + " base=" + BaseHex(s) + " enabled=" + YN(!s.IsDisabled()) + " p3d=" + YN(s.Is3DLoaded()) + " weapons=" + s.GetPartCount(0) + " engines=" + s.GetPartCount(1) + " shields=" + s.GetPartCount(2) + " gravdrives=" + s.GetPartCount(3) + " reactors=" + s.GetPartCount(4) + " hull=" + s.GetValue(healthAV) + " crew=" + crew + " doors=" + nDoors + " ramps=" + nRamps + " cargo=" + s.GetShipMaxCargoWeight() + " pilot=" + Hex(ai) + " pilotbase=" + BaseHex(ai) + " length=" + s.GetLength())
EndFunction

; F-32 ship release guard as specified (prototype for WP-048): never release a ship the player is docked with, inside,
; piloting, or owns.
Bool Function CanReleaseShip(SpaceshipReference s)
	If s == None
		Return True
	EndIf
	SpaceshipReference h = Home()
	Actor p = Game.GetPlayer()
	If h && (h.IsDockedWith(s) || s.IsDockedWith(h))
		Return False
	EndIf
	If p.GetCurrentShipRef() == s
		Return False
	EndIf
	If h == s || InOwned(s)
		Return False
	EndIf
	Return True
EndFunction

; Vanilla cleanup order (READ, F-32): disable, out of every alias, delete. Through the guard unless abForce.
; Returns True when the ship was released.
Bool Function Release(String asTag, SpaceshipReference s, ReferenceAlias akAlias, Bool abForce = False)
	If s == None
		Return True
	EndIf
	If !abForce && !CanReleaseShip(s)
		Line("SKTR|H015|release|tag=" + asTag + " ref=" + Hex(s) + " released=no why=guard")
		Return False
	EndIf
	s.Disable()
	If akAlias
		akAlias.Clear()
	EndIf
	s.Delete()
	Line("SKTR|H015|release|tag=" + asTag + " ref=" + Hex(s) + " released=yes")
	Return True
EndFunction

; Living actors aboard a ship (ActorTypeNPC within RADIUS whose parent ship is that ship), the player left out.
Actor[] Function Aboard(SpaceshipReference s)
	Actor[] out = new Actor[0]
	If actorTypeNpc == None || s == None
		Return out
	EndIf
	ObjectReference[] found = Game.GetPlayer().FindAllReferencesWithKeyword(actorTypeNpc, RADIUS)
	Actor p = Game.GetPlayer()
	Int i = 0
	While found && i < found.Length && out.Length < 100
		Actor a = found[i] as Actor
		If a && a != p && !a.IsDead() && a.GetCurrentShipRef() == s
			out.Add(a)
		EndIf
		i += 1
	EndWhile
	Return out
EndFunction

; Docks the two ships: the hunter docks with the home ship first, the home ship with the hunter if that did not take.
Bool Function Dock(String asTag, SpaceshipReference s)
	SpaceshipReference h = Home()
	Bool r1 = s.InstantDock(h)
	Utility.Wait(3.0)
	Bool docked = h.IsDockedWith(s) || s.IsDockedWith(h)
	String how = "hunter"
	If !docked
		Bool r2 = h.InstantDock(s)
		Utility.Wait(3.0)
		docked = h.IsDockedWith(s) || s.IsDockedWith(h)
		how = "home"
		Line("SKTR|H015|dock|tag=" + asTag + " try=home result=" + YN(r2))
	EndIf
	Line("SKTR|H015|dock|tag=" + asTag + " result1=" + YN(r1) + " docked=" + YN(docked) + " how=" + how + " home_docked_with=" + YN(h.IsDockedWith(s)) + " hunter_docked_with=" + YN(s.IsDockedWith(h)))
	Return docked
EndFunction

Function Undock(String asTag)
	SpaceshipReference h = Home()
	h.InstantUndock()
	Utility.Wait(3.0)
	Line("SKTR|H015|undock|tag=" + asTag + " docked=" + YN(h.IsDocked()))
EndFunction

; Puts the player aboard a docked ship (vanilla debug pattern Game.GetPlayer().MoveTo(ship), READ LC082/LC107).
Bool Function Board(String asTag, SpaceshipReference s)
	Actor p = Game.GetPlayer()
	p.MoveTo(s)
	Utility.Wait(6.0)
	Bool aboard = p.GetCurrentShipRef() == s
	Line("SKTR|H015|board|tag=" + asTag + " aboard=" + YN(aboard) + " ship=" + Hex(p.GetCurrentShipRef()))
	Return aboard
EndFunction

Int Function KillAboard(String asTag, SpaceshipReference s)
	Actor[] crew = Aboard(s)
	Int i = 0
	While i < crew.Length
		crew[i].Kill()
		i += 1
	EndWhile
	Line("SKTR|H015|crew|tag=" + asTag + " aboard=" + crew.Length + " killed=" + crew.Length)
	Return crew.Length
EndFunction

; ================================================================ audit and probe (plan/03 8.1 "dbg audit", "dbg probe")

; Counts what the engine reports: loaded refs carrying our keyword, our filled aliases. The harness keeps no ref in a
; variable between functions (vars=0 is a fact of this script, check-harness.mjs checks the declarations).
Int Function Audit(String asPhase)
	ObjectReference[] found = Game.GetPlayer().FindAllReferencesWithKeyword(SpawnedKeyword, 100000.0)
	Int kw = 0
	Int live = 0
	Int i = 0
	While found && i < found.Length
		If found[i]
			kw += 1
			If !found[i].IsDisabled() && !found[i].IsDeleted()
				live += 1
			EndIf
		EndIf
		i += 1
	EndWhile
	Int aliases = Filled(HunterAlias) + Filled(TargetAlias) + Filled(Boarder0) + Filled(Boarder1) + Filled(Boarder2) + Filled(Boarder3) + Filled(CaptainAlias) + Filled(LandMarkerAlias)
	Int persist = Filled(PersistA) + Filled(PersistB)
	Line("SKTR|H015|audit|phase=" + asPhase + " kw=" + kw + " live=" + live + " aliases=" + aliases + " persist=" + persist + " vars=0")
	Return kw + aliases
EndFunction

Int Function Filled(ReferenceAlias a)
	If a && a.GetReference()
		Return 1
	EndIf
	Return 0
EndFunction

Function Probe(String asPhase)
	If xMarker == None
		Line("SKTR|H015|probe|phase=" + asPhase + " ff=none")
		Return
	EndIf
	ObjectReference m = Game.GetPlayer().PlaceAtMe(xMarker, 1, False, True, True)
	String ff = "none"
	If m
		ff = Utility.IntToHex(m.GetFormID())
		m.Delete()
		m = None
	EndIf
	Line("SKTR|H015|probe|phase=" + asPhase + " ff=" + ff)
EndFunction

; ================================================================ program 1: ships (G-04, ship records' file, companion)

Function RunShips()
	If !GoToSpace()
		Done("ships", "end")
		Return
	EndIf
	SpawnAndDescribe("vanilla_camulus", Entry(F_VANILLA_CAMULUS))
	SpawnAndDescribe("copy_a", Entry(F_CAMULUS))
	SpawnAndDescribe("copy_b", ListEntry(formsB, F_CAMULUS))
	SpawnAndDescribe("vanilla_cutter", Entry(F_VANILLA_TARGET))
	SpawnAndDescribe("cutter_a", Entry(F_CUTTER))
	SpawnAndDescribe("cutter_b", ListEntry(formsB, F_CUTTER))
	Fight("copy_a", Entry(F_CAMULUS), Entry(F_CAMULUS_CAPTAIN))
	Fight("copy_b", ListEntry(formsB, F_CAMULUS), ListEntry(formsB, F_CAMULUS_CAPTAIN))
	; b23 (bor): controls: the vanilla Camulus and our small ship in the same fight
	Fight("vanilla_camulus", Entry(F_VANILLA_CAMULUS), None)
	Fight("cutter_a", Entry(F_CUTTER), None)
	; b24 (bor): is it the pilot or the ship? The runtime swap (SwapFight) never took (swap_none twice), so the ship tool
	; writes the variant as a record: our Camulus copy flown by the vanilla pilot, in the same fight. Read it against
	; copy_a (same hull, our captain) and vanilla_camulus. captain_ours=yes here means the vanilla pilot flew it.
	Fight("pilot_vanilla", Entry(F_CAMULUS_VANILLA_PILOT), Game.GetFormFromFile(VANILLA_CAPTAIN_ID, "Starfield.esm"))
	; b26 (bor b25 verdict ship_record): do the blueprint cells' children (the placed module refs) give a copy its
	; weapons? Plugin C's copies keep them (all, or the exterior cell's only) and fly with the vanilla pilot of their
	; base; the vanilla Razorleaf is the control of its own base, vanilla_camulus (above) of the Camulus. A missing
	; plugin C gives ship ref=none and fight ran=no lines (the decider then says not_run).
	Form cutterPilot = Game.GetFormFromFile(VANILLA_CUTTER_PILOT_ID, "Starfield.esm")
	SpawnAndDescribe("camulus_full", ListEntry(formsC, FC_CAMULUS_FULL))
	SpawnAndDescribe("cutter_full", ListEntry(formsC, FC_CUTTER_FULL))
	SpawnAndDescribe("cutter_exterior", ListEntry(formsC, FC_CUTTER_EXTERIOR))
	Fight("vanilla_cutter", Entry(F_VANILLA_TARGET), cutterPilot)
	Fight("camulus_full", ListEntry(formsC, FC_CAMULUS_FULL), Game.GetFormFromFile(VANILLA_CAPTAIN_ID, "Starfield.esm"))
	Fight("cutter_full", ListEntry(formsC, FC_CUTTER_FULL), cutterPilot)
	Fight("cutter_exterior", ListEntry(formsC, FC_CUTTER_EXTERIOR), cutterPilot)
	; b27 (D235): plugin A's copies are full copies by default (camulus, cutter above); cutter_childless is the explicit
	; childless copy, the negative control of the fight (expected: no damage, as b25) and of the boarding check. The
	; boarding check: the vanilla Razorleaf (positive control), our full Razorleaf copy, our childless copy.
	SpawnAndDescribe("cutter_childless", Entry(F_CUTTER_CHILDLESS))
	Fight("cutter_childless", Entry(F_CUTTER_CHILDLESS), None)
	BoardCheck("vanilla_cutter", Entry(F_VANILLA_TARGET))
	BoardCheck("cutter_a", Entry(F_CUTTER))
	BoardCheck("cutter_childless", Entry(F_CUTTER_CHILDLESS))
	Utility.Wait(5.0)
	Audit("ships_end")
	Done("ships", "end")
EndFunction

Function SpawnAndDescribe(String asTag, Form akBase)
	SpaceshipReference s = Spawn(akBase, HunterAlias, 0, 1)
	If s == None
		Line("SKTR|H015|ship|tag=" + asTag + " ref=none base=" + Hex(akBase))
		Return
	EndIf
	Utility.Wait(8.0)
	Describe(asTag, s)
	Release(asTag, s, HunterAlias, True)
	s = None
	Utility.Wait(3.0)
EndFunction

; G-04: the copy flies (moves), fights a vanilla target ship, and its pilot is our captain.
Function Fight(String asTag, Form akShip, Form akCaptain)
	SpaceshipReference s = Spawn(akShip, HunterAlias, 0, 2)
	SpaceshipReference t = Spawn(Entry(F_VANILLA_TARGET), TargetAlias, 1, 1)
	If s == None || t == None
		Line("SKTR|H015|fight|tag=" + asTag + " ran=no")
		Release(asTag + "_t", t, TargetAlias, True)
		Release(asTag, s, HunterAlias, True)
		Return
	EndIf
	Utility.Wait(3.0)
	; b23 (bor): GetPositionX/Y/Z of a ship in space stays fixed while it flies (handbook), so movement is read from
	; GetDistance to the home ship: moved = the largest change of that distance during the fight, sampled every second
	Float d0 = s.GetDistance(Home())
	Float moved = 0.0
	Float h0 = t.GetValue(healthAV)
	t.SetEssential(False)
	s.StartCombat(t, True)
	Float waited = 0.0
	While waited < FightSeconds * 3.0 && !t.IsDead()
		Utility.Wait(1.0)
		waited += 1.0
		Float dd = Math.abs(s.GetDistance(Home()) - d0)
		If dd > moved
			moved = dd
		EndIf
		If (waited as Int) % 10 == 0
			Line("SKTR|H015|fighttrace|tag=" + asTag + " t=" + waited + " to_target=" + s.GetDistance(t) + " to_home=" + s.GetDistance(Home()) + " target_to_home=" + t.GetDistance(Home()) + " combat=" + YN(s.IsInCombat()) + " target_combat=" + YN(t.IsInCombat()) + " hull=" + s.GetValue(healthAV) + " target_hull=" + t.GetValue(healthAV))
		EndIf
	EndWhile
	Actor ai = s.GetSpaceshipAutopilotAI()
	Bool ours = ai != None && akCaptain != None && ai.GetBaseObject() == akCaptain
	Line("SKTR|H015|fight|tag=" + asTag + " ran=yes seconds=" + waited + " combat=" + YN(s.IsInCombat()) + " target_hull_start=" + h0 + " target_hull_end=" + t.GetValue(healthAV) + " target_dead=" + YN(t.IsDead()) + " moved=" + moved + " pilot=" + Hex(ai) + " pilotbase=" + BaseHex(ai) + " captain=" + Hex(akCaptain) + " captain_ours=" + YN(ours))
	Release(asTag + "_t", t, TargetAlias, True)
	Release(asTag, s, HunterAlias, True)
	t = None
	s = None
EndFunction

; b27: can a ship be docked with and boarded, and its pilot seat reached, by script? Counts its exterior load doors and
; landing ramps, docks it with the home ship (Dock: InstantDock both ways) and reads the dock door (DockEntry: a door
; linked to the home ship by LinkShipLoadDoor, the dock port as scripts see it), moves the player aboard (MoveTo the
; ship, the vanilla debug pattern), reads whether the player's location is a ship interior (the template location's
; keyword), finds the ship's pilot seat (PilotSeat) and moves the player to it, then back to the home ship's seat,
; undocks and releases through the guard (forced only if the guard still refuses). Facts only; the decider compares
; the full copy with the vanilla ship (positive control) and the childless copy (negative control).
Function BoardCheck(String asTag, Form akBase)
	SpaceshipReference s = Spawn(akBase, HunterAlias, 0, 1)
	If s == None
		Line("SKTR|H015|boardcheck|tag=" + asTag + " ran=no base=" + Hex(akBase))
		Return
	EndIf
	Utility.Wait(8.0)
	Actor p = Game.GetPlayer()
	ObjectReference[] doors = s.GetExteriorLoadDoors()
	ObjectReference[] ramps = s.GetLandingRamps()
	Int nDoors = 0
	Int nRamps = 0
	If doors
		nDoors = doors.Length
	EndIf
	If ramps
		nRamps = ramps.Length
	EndIf
	Bool docked = Dock("board_" + asTag, s)
	Int nDocked = 0
	SpaceshipReference[] dockedShips = Home().GetDockedShips()
	If dockedShips
		nDocked = dockedShips.Length
	EndIf
	Bool dockDoor = False
	If docked
		dockDoor = DockEntry(s) != None
	EndIf
	Bool aboard = Board("board_" + asTag, s)
	Bool locShip = False
	If aboard
		Location loc = p.GetCurrentLocation()
		locShip = loc != None && locShipInterior != None && loc.HasKeyword(locShipInterior)
	EndIf
	ObjectReference seat = PilotSeat(s)
	Bool hasSeat = seat != None
	Bool atSeat = False
	Float seatDist = -1.0
	If seat
		p.MoveTo(seat)
		Utility.Wait(4.0)
		atSeat = p.GetCurrentShipRef() == s
		seatDist = p.GetDistance(seat)
	EndIf
	seat = None
	Bool back = SitInHome()
	If docked
		Undock("board_" + asTag)
	EndIf
	Bool released = Release("board_" + asTag, s, HunterAlias)
	If !released
		Undock("board_" + asTag + "_retry")
		released = Release("board_" + asTag, s, HunterAlias, True)
	EndIf
	Line("SKTR|H015|boardcheck|tag=" + asTag + " ran=yes doors=" + nDoors + " ramps=" + nRamps + " docked=" + YN(docked) + " docked_ships=" + nDocked + " dock_door=" + YN(dockDoor) + " aboard=" + YN(aboard) + " loc_ship=" + YN(locShip) + " seat=" + YN(hasSeat) + " at_seat=" + YN(atSeat) + " seat_dist=" + seatDist + " back_home=" + YN(back) + " released=" + YN(released))
	s = None
	Utility.Wait(3.0)
EndFunction

; ---------------------------------------------------------------- the swap control (b24)
; The engine makes a ship's pilot itself when the ship spawns (the GBFM's spaceship AI actor), and vanilla scripts have
; no function that sets it. So the harness places the wanted pilot, tries to get it to the controls, and then READS who
; flies: nothing here assumes that a try worked. When no try works the ship gets its own pilot back, the fight still runs
; (the same fight as the control above, now with the swapsys facts) and swapfight says verdict=swap_none.

; Same target, same time limit and same order as Fight; the pilot is changed before the target arrives.
Function SwapFight(String asTag, Form akShip, Form akWant)
	SpaceshipReference s = Spawn(akShip, HunterAlias, 0, 2)
	If s == None || (akWant as ActorBase) == None
		Line("SKTR|H015|swapfight|tag=" + asTag + " ran=no verdict=swap_none ship=" + Hex(s) + " want=" + Hex(akWant))
		Release(asTag, s, HunterAlias, True)
		Return
	EndIf
	Utility.Wait(3.0)
	Actor was = s.GetSpaceshipAutopilotAI()
	Float waited = 0.0
	While was == None && waited < 10.0
		Utility.Wait(1.0)
		waited += 1.0
		was = s.GetSpaceshipAutopilotAI()
	EndWhile
	SwapSys(asTag, "native", s, None, None)
	Bool swapped = SwapPilot(asTag, s, was, akWant as ActorBase)
	Actor fresh = CaptainAlias.GetActorReference()
	SwapSys(asTag, "ready", s, None, fresh)
	SpaceshipReference t = Spawn(Entry(F_VANILLA_TARGET), TargetAlias, 1, 1)
	If t == None
		Line("SKTR|H015|swapfight|tag=" + asTag + " ran=no verdict=swap_none target=none")
	Else
		Utility.Wait(3.0)
		Float h0 = t.GetValue(healthAV)
		Bool okStart = PilotIs(s, fresh, akWant)
		Actor first = WhoFlies(s, fresh)
		String firstBase = BaseHex(first)
		t.SetEssential(False)
		s.StartCombat(t, True)
		Int samples = 1
		Int wrong = SwapTrace(asTag, 0.0, s, t, fresh, akWant)
		Float t0 = Utility.GetCurrentRealTime()
		waited = 0.0
		While waited < FightSeconds * 3.0 && !t.IsDead()
			Utility.Wait(1.0)
			waited += 1.0
			If (waited as Int) == 3 || (waited as Int) % 10 == 0
				samples += 1
				wrong += SwapTrace(asTag, waited, s, t, fresh, akWant)
			EndIf
		EndWhile
		Float realSeconds = Utility.GetCurrentRealTime() - t0
		Bool dead = t.IsDead()
		Float h1 = t.GetValue(healthAV)
		Bool okEnd = PilotIs(s, fresh, akWant)
		Actor last = WhoFlies(s, fresh)
		String result = "timeout"
		If dead
			result = "killed"
		EndIf
		String verdict = "swap_none"
		If swapped && okStart && okEnd && wrong == 0
			verdict = "swap_held"
		ElseIf swapped
			verdict = "swap_lost"
		EndIf
		Line("SKTR|H015|swapfight|tag=" + asTag + " ran=yes verdict=" + verdict + " result=" + result + " seconds=" + waited + " real_seconds=" + realSeconds + " target_hull_start=" + h0 + " target_hull_end=" + h1 + " target_dead=" + YN(dead) + " shipbase=" + BaseHex(s) + " want=" + Hex(akWant) + " pilotbase_start=" + firstBase + " pilotbase_end=" + BaseHex(last) + " pilot_end=" + Hex(last) + " pilot_ok_start=" + YN(okStart) + " pilot_ok_end=" + YN(okEnd) + " samples=" + samples + " wrong_pilot_samples=" + wrong + " hull_end=" + s.GetValue(healthAV))
		first = None
		last = None
	EndIf
	Release(asTag + "_t", t, TargetAlias, True)
	Release(asTag, s, HunterAlias, True)
	; the placed pilot goes with its ship; so does the ship's own pilot when the swap had disabled it
	ClearSwapPilot()
	If swapped && was
		was.Delete()
	EndIf
	fresh = None
	was = None
	t = None
	s = None
	Utility.Wait(3.0)
EndFunction

; Places the wanted pilot and tries, one step at a time and each read back: the pilot seat; the ship's own pilot
; disabled; the ship's crew list. Returns True only when the read-back names the new pilot and the old one is off.
Bool Function SwapPilot(String asTag, SpaceshipReference s, Actor akWas, ActorBase akWant)
	ObjectReference seat = None
	String seatFrom = "pilot"
	If akWas
		seat = akWas.GetFurnitureUsing()
	EndIf
	If seat == None
		seat = PilotSeat(s)
		seatFrom = "search"
	EndIf
	; where the new pilot is placed: the seat, else beside the ship's own pilot, else the ship
	ObjectReference at = seat
	String route = "seat"
	If at == None
		seatFrom = "none"
		at = akWas
		route = "old_pilot"
	EndIf
	If at == None
		at = s
		route = "ship"
	EndIf
	Actor fresh = at.PlaceActorAtMe(akWant, 4, None, False, False, True)
	If fresh
		fresh.AddKeyword(SpawnedKeyword)
		CaptainAlias.ForceRefTo(fresh)
		Utility.Wait(2.0)
	EndIf
	Line("SKTR|H015|swap|tag=" + asTag + " ship=" + Hex(s) + " shipbase=" + BaseHex(s) + " want=" + Hex(akWant) + " native=" + Hex(akWas) + " nativebase=" + BaseHex(akWas) + " placed=" + Hex(fresh) + " route=" + route + " seat=" + Hex(seat) + " seat_from=" + seatFrom + " seat_kw=" + YN(seat != None && pilotSeatKw != None && seat.HasKeyword(pilotSeatKw)))
	If fresh == None
		Return False
	EndIf
	TakeSeat(fresh, seat)
	Bool ok = SwapStep(asTag, "seat", s, akWas, fresh)
	If !ok && akWas
		akWas.DisableNoWait()
		Utility.Wait(3.0)
		TakeSeat(fresh, seat)
		ok = SwapStep(asTag, "old_off", s, akWas, fresh)
	EndIf
	If !ok
		CrewNoWait(s, "AssignCrew", fresh)
		Utility.Wait(3.0)
		TakeSeat(fresh, seat)
		ok = SwapStep(asTag, "crew", s, akWas, fresh)
	EndIf
	If ok && akWas && !akWas.IsDisabled()
		; the old pilot must not stay aboard and take the controls back
		akWas.DisableNoWait()
		Utility.Wait(3.0)
		ok = SwapStep(asTag, "old_off", s, akWas, fresh)
	EndIf
	If !ok
		CrewNoWait(s, "UnassignCrew", fresh)
		ClearSwapPilot()
		If akWas
			akWas.EnableNoWait()
		EndIf
		Utility.Wait(3.0)
		SwapStep(asTag, "undone", s, akWas, None)
	EndIf
	Return ok
EndFunction

; Disable() on an actor inside a spawned ship's cell never returned in the first b24 run (the session hung), so the swap
; uses only the calls that do not wait, and reads the result back in the next swapstep line.
Function ClearSwapPilot()
	Actor b = CaptainAlias.GetActorReference()
	CaptainAlias.Clear()
	If b
		b.DisableNoWait()
		b.Delete()
	EndIf
EndFunction

Function CrewNoWait(SpaceshipReference s, String asCall, Actor akPilot)
	Var[] params = new Var[1]
	params[0] = akPilot
	s.CallFunctionNoWait(asCall, params)
EndFunction

Function TakeSeat(Actor akPilot, ObjectReference akSeat)
	If akPilot == None || akSeat == None
		Return
	EndIf
	akPilot.SnapIntoInteraction(akSeat)
	Utility.Wait(2.0)
	If akPilot.GetFurnitureUsing() != akSeat
		akSeat.Activate(akPilot)
		Utility.Wait(4.0)
	EndIf
EndFunction

; Who flies the ship, read from the engine: its autopilot AI actor; when it has none, the placed pilot if that actor says
; it is piloting this ship (Actor.GetSpaceship).
Actor Function WhoFlies(SpaceshipReference s, Actor akFresh)
	Actor ai = s.GetSpaceshipAutopilotAI()
	If ai == None && akFresh != None && akFresh.GetSpaceship() == s
		Return akFresh
	EndIf
	Return ai
EndFunction

Bool Function PilotIs(SpaceshipReference s, Actor akFresh, Form akWant)
	Actor a = WhoFlies(s, akFresh)
	Return a != None && akWant != None && a.GetBaseObject() == akWant
EndFunction

; One try, read back: who flies now, and where the new and the old pilot are.
Bool Function SwapStep(String asTag, String asStep, SpaceshipReference s, Actor akWas, Actor akFresh)
	Actor a = WhoFlies(s, akFresh)
	Bool ok = a != None && a == akFresh
	Line("SKTR|H015|swapstep|tag=" + asTag + " step=" + asStep + " new_flies=" + YN(ok) + " pilot=" + Hex(a) + " pilotbase=" + BaseHex(a) + " autopilot=" + Hex(s.GetSpaceshipAutopilotAI()) + WhereIs("new", akFresh, s) + WhereIs("old", akWas, s))
	Return ok
EndFunction

String Function WhereIs(String asWho, Actor a, SpaceshipReference s)
	If a == None
		Return " " + asWho + "=none"
	EndIf
	Bool aboard = False
	Cell c = a.GetParentCell()
	If c
		aboard = c.GetParentRef() == s
	EndIf
	Return " " + asWho + "=" + Hex(a) + " " + asWho + "_pilots=" + YN(a.GetSpaceship() == s) + " " + asWho + "_cell=" + Hex(c) + " " + asWho + "_aboard=" + YN(aboard) + " " + asWho + "_sit=" + a.GetSitState() + " " + asWho + "_seat=" + Hex(a.GetFurnitureUsing()) + " " + asWho + "_off=" + YN(a.IsDisabled())
EndFunction

; The fighttrace fields plus who flies; returns 1 when that is not the wanted pilot, else 0.
Int Function SwapTrace(String asTag, Float afT, SpaceshipReference s, SpaceshipReference t, Actor akFresh, Form akWant)
	Actor a = WhoFlies(s, akFresh)
	Bool ok = PilotIs(s, akFresh, akWant)
	Line("SKTR|H015|swaptrace|tag=" + asTag + " t=" + afT + " to_target=" + s.GetDistance(t) + " to_home=" + s.GetDistance(Home()) + " target_to_home=" + t.GetDistance(Home()) + " combat=" + YN(s.IsInCombat()) + " target_combat=" + YN(t.IsInCombat()) + " hull=" + s.GetValue(healthAV) + " target_hull=" + t.GetValue(healthAV) + " pilot=" + Hex(a) + " pilotbase=" + BaseHex(a) + " pilot_ok=" + YN(ok))
	SwapSys(asTag, "t" + (afT as Int), s, t, akFresh)
	If ok
		Return 0
	EndIf
	Return 1
EndFunction

; What tells ship and pilot apart. Ship: power per part (GetPartPower), the weapon and system health of each weapon group,
; exterior doors, crew. Pilot: level, combat state (0 no, 1 yes, 2 searching), AI on, whom ship and pilot are fighting.
Function SwapSys(String asTag, String asWhen, SpaceshipReference s, SpaceshipReference t, Actor akFresh)
	String guns = ""
	Int i = 0
	While i < 3
		ActorValue av = Game.GetFormFromFile(WEAPON_GROUP_1_ID + i, "Starfield.esm") as ActorValue
		If av
			guns += " wg" + (i + 1) + "=" + Hex(s.GetWeaponGroupBaseObject(av)) + " wg" + (i + 1) + "_health=" + s.GetValue(av)
		Else
			guns += " wg" + (i + 1) + "=no_av"
		EndIf
		i += 1
	EndWhile
	ObjectReference[] doors = s.GetExteriorLoadDoors()
	Int nDoors = 0
	If doors
		nDoors = doors.Length
	EndIf
	Actor[] crew = s.GetAllCrewMembers()
	Int nCrew = 0
	If crew
		nCrew = crew.Length
	EndIf
	Line("SKTR|H015|swapsys|tag=" + asTag + " when=" + asWhen + " weapon_power=" + Power(s, 0) + " engine_power=" + Power(s, 1) + " shield_power=" + Power(s, 2) + " grav_power=" + Power(s, 3) + guns + " doors=" + nDoors + " crew_members=" + nCrew + " ship_ai=" + YN(s.IsAIEnabled()) + " ship_level=" + s.GetLevel())
	SpaceshipReference st = s.GetCombatTarget()
	Actor a = WhoFlies(s, akFresh)
	String who = " pilot=none"
	If a
		who = " pilot=" + Hex(a) + " pilotbase=" + BaseHex(a) + " pilot_level=" + a.GetLevel() + " pilot_combat=" + a.GetCombatState() + " pilot_ai=" + YN(a.IsAIEnabled()) + " pilot_unconscious=" + YN(a.IsUnconscious()) + " pilot_off=" + YN(a.IsDisabled()) + " pilot_target=" + Hex(a.GetCombatTarget())
	EndIf
	String foe = ""
	If t
		foe = " target=" + Hex(t) + " on_target=" + YN(st == t) + " hostile=" + YN(s.IsHostileToSpaceship(t)) + " reaction=" + s.GetFactionReaction(t) + " target_fights_us=" + YN(t.GetCombatTarget() == s)
	EndIf
	Line("SKTR|H015|swappilot|tag=" + asTag + " when=" + asWhen + who + " ship_target=" + Hex(st) + foe)
EndFunction

; The power of every part of a type (0 weapons, 1 engines, 2 shields, 3 grav drives), as "4/4/2"; "none" without parts.
String Function Power(SpaceshipReference s, Int aiPart)
	Int n = s.GetPartCount(aiPart)
	If n < 1
		Return "none"
	EndIf
	String out = "" + s.GetPartPower(aiPart, 0)
	Int i = 1
	While i < n && i < 12
		out += "/" + s.GetPartPower(aiPart, i)
		i += 1
	EndWhile
	Return out
EndFunction

; ================================================================ program 2: dock (G-20)

Function RunDock()
	If !GoToSpace()
		Done("dock", "end")
		Return
	EndIf
	SpaceshipReference s = Spawn(Entry(F_CUTTER), HunterAlias, 0, -1)
	If s == None
		Done("dock", "end")
		Return
	EndIf
	Utility.Wait(5.0)
	Bool docked = Dock("g20", s)
	; do vanilla boarders come by themselves? (a boarding encounter quest may start on the dock)
	Utility.Wait(20.0)
	Line("SKTR|H015|vanilla_boarders|count=" + HostilesInHome() + " docked=" + YN(docked))
	; our crew boards: placed at the home ship's dock door when its linked marker is found, else beside the player
	ObjectReference at = DockEntry(s)
	String route = "door"
	If at == None
		at = Game.GetPlayer()
		route = "player"
	EndIf
	PlaceBoarder(0, Boarder0, at)
	PlaceBoarder(1, Boarder1, at)
	PlaceBoarder(2, Boarder2, at)
	PlaceBoarder(3, Boarder3, at)
	Utility.Wait(12.0)
	ReportBoarder(0, Boarder0, route)
	ReportBoarder(1, Boarder1, route)
	ReportBoarder(2, Boarder2, route)
	ReportBoarder(3, Boarder3, route)
	ClearBoarder(Boarder0)
	ClearBoarder(Boarder1)
	ClearBoarder(Boarder2)
	ClearBoarder(Boarder3)
	Undock("g20")
	Release("g20", s, HunterAlias)
	s = None
	Utility.Wait(5.0)
	Audit("dock_end")
	Done("dock", "end")
EndFunction

Int Function HostilesInHome()
	Actor[] a = Aboard(Home())
	Actor p = Game.GetPlayer()
	Int n = 0
	Int i = 0
	While i < a.Length
		If a[i].IsHostileToActor(p) && !a[i].HasKeyword(SpawnedKeyword)
			n += 1
		EndIf
		i += 1
	EndWhile
	Return n
EndFunction

; The home ship's side of the dock: the hunter's exterior door linked by LinkShipLoadDoor, then its teleport marker
; (vanilla BEScript.GetEnemyShipLoadDoorMarker reads the same two keywords the other way round, READ).
ObjectReference Function DockEntry(SpaceshipReference s)
	Keyword kDoor = Entry(F_LINK_SHIP_LOAD_DOOR) as Keyword
	Keyword kMarker = Entry(F_TELEPORT_MARKER_KW) as Keyword
	ObjectReference[] doors = s.GetExteriorLoadDoors()
	Int i = 0
	While doors && i < doors.Length && kDoor
		ObjectReference other = doors[i].GetLinkedRef(kDoor)
		If other
			ObjectReference marker = None
			If kMarker
				marker = other.GetLinkedRef(kMarker)
			EndIf
			Line("SKTR|H015|dockentry|door=" + Hex(doors[i]) + " linked=" + Hex(other) + " marker=" + Hex(marker) + " linked_ship=" + Hex(other.GetCurrentShipRef()))
			If marker
				Return marker
			EndIf
			Return other
		EndIf
		i += 1
	EndWhile
	Line("SKTR|H015|dockentry|found=no doors=" + doors.Length)
	Return None
EndFunction

Function PlaceBoarder(Int i, ReferenceAlias a, ObjectReference akAt)
	Actor b = akAt.PlaceActorAtMe(BoarderBase, 4, None, False, False, True)
	If b
		b.AddKeyword(SpawnedKeyword)
		a.ForceRefTo(b)
		b.StartCombat(Game.GetPlayer())
	EndIf
	Line("SKTR|H015|boarder_placed|i=" + i + " ref=" + Hex(b))
EndFunction

Function ReportBoarder(Int i, ReferenceAlias a, String asRoute)
	Actor b = a.GetActorReference()
	Actor p = Game.GetPlayer()
	If b == None
		Line("SKTR|H015|boarder|i=" + i + " ref=none route=" + asRoute)
		Return
	EndIf
	Line("SKTR|H015|boarder|i=" + i + " ref=" + Hex(b) + " route=" + asRoute + " in_home=" + YN(b.GetCurrentShipRef() == Home()) + " same_loc=" + YN(b.GetCurrentLocation() == p.GetCurrentLocation()) + " hostile=" + YN(b.IsHostileToActor(p)) + " combat=" + YN(b.IsInCombat()) + " dist=" + b.GetDistance(p))
EndFunction

Function ClearBoarder(ReferenceAlias a)
	Actor b = a.GetActorReference()
	a.Clear()
	If b
		b.Disable()
		b.Delete()
	EndIf
EndFunction

; ================================================================ program 3: guard (F-32 ship release guard, B8)

Function RunGuard()
	If sWhen == "load"
		GuardAfterLoad()
		Return
	EndIf
	If !GoToSpace()
		Done("guard", "end")
		Return
	EndIf
	; docked only: cleanup waits while docked, completes after undock
	SpaceshipReference d = Spawn(Entry(F_CUTTER), HunterAlias, 0, -1)
	If d && Dock("docked", d)
		Line("SKTR|H015|guard|case=docked step=docked can_release=" + YN(CanReleaseShip(d)) + " released=" + YN(Release("docked", d, HunterAlias)))
		Utility.Wait(3.0)
		Undock("docked")
		Line("SKTR|H015|guard|case=docked step=undocked can_release=" + YN(CanReleaseShip(d)) + " released=" + YN(Release("docked", d, HunterAlias)))
	Else
		Line("SKTR|H015|guard|case=docked step=setup ran=no")
		Release("docked", d, HunterAlias, True)
	EndIf
	d = None
	; aboard only: waits while the player is inside, and while still docked after leaving; completes after undock
	SpaceshipReference b = Spawn(Entry(F_CUTTER), HunterAlias, 0, -1)
	If b
		DisableEngines("aboard", b)
	EndIf
	If b && Dock("aboard", b) && Board("aboard", b)
		Line("SKTR|H015|guard|case=aboard step=aboard can_release=" + YN(CanReleaseShip(b)) + " released=" + YN(Release("aboard", b, HunterAlias)))
		SitInHome()
		Line("SKTR|H015|guard|case=aboard step=back_home_docked can_release=" + YN(CanReleaseShip(b)) + " released=" + YN(Release("aboard", b, HunterAlias)))
		Undock("aboard")
		Line("SKTR|H015|guard|case=aboard step=undocked can_release=" + YN(CanReleaseShip(b)) + " released=" + YN(Release("aboard", b, HunterAlias)))
	Else
		Line("SKTR|H015|guard|case=aboard step=setup ran=no")
		SitInHome()
		Undock("aboard")
		Release("aboard", b, HunterAlias, True)
	EndIf
	b = None
	; pilot seat: the player disables, boards and takes the seat; cleanup, watchdog and shutdown must leave the ship
	SpaceshipReference s = Spawn(Entry(F_CUTTER), HunterAlias, 0, -1)
	If s == None
		Done("guard", "end")
		Return
	EndIf
	s.AddItem(Game.GetCredits(), 777)
	DisableEngines("pilot", s)
	Bool ok = Dock("pilot", s) && Board("pilot", s)
	If ok
		; as a player would: the crew aboard is killed before the seat is taken
		Utility.Wait(5.0)
		KillAboard("pilot", s)
	EndIf
	ObjectReference seat = PilotSeat(s)
	If ok && seat
		seat.Activate(Game.GetPlayer())
		Utility.Wait(10.0)
	EndIf
	Actor p = Game.GetPlayer()
	Line("SKTR|H015|guard|case=pilot step=seat seat=" + Hex(seat) + " sit=" + p.GetSitState() + " in_ship=" + YN(p.GetCurrentShipRef() == s) + " home=" + YN(Home() == s) + " owned=" + YN(InOwned(s)))
	; the three removal paths, each through the guard (as F-32 requires of F-22, F-25, F-35, F-58 and F-72)
	GuardPath("cleanup", s)
	GuardPath("watchdog", s)
	GuardPath("shutdown", s)
	Line("SKTR|H015|guard|case=pilot step=after_paths enabled=" + YN(!s.IsDisabled()) + " deleted=" + YN(s.IsDeleted()) + " cargo=" + s.GetItemCount(Game.GetCredits()) + " alias=" + YN(HunterAlias.GetReference() == s) + " home=" + YN(Home() == s) + " owned=" + YN(InOwned(s)))
	s = None
	Audit("guard_before_save")
	SaveAndDone("guard", "wp015-guard-next")
EndFunction

Function DisableEngines(String asTag, SpaceshipReference s)
	If engineHealth
		s.DamageValue(engineHealth, 100000.0)
	EndIf
	Line("SKTR|H015|engines|tag=" + asTag + " engine_health=" + s.GetValue(engineHealth) + " av=" + Hex(engineHealth))
EndFunction

; A removal path (encounter cleanup, watchdog, shutdown routine): a player-owned or occupied ship leaves our aliases and
; is never disabled or deleted (F-32, D57).
Function GuardPath(String asPath, SpaceshipReference s)
	Bool can = CanReleaseShip(s)
	If can
		Release(asPath, s, HunterAlias)
	ElseIf HunterAlias.GetReference() == s
		HunterAlias.Clear()
	EndIf
	Line("SKTR|H015|guard|case=pilot step=" + asPath + " can_release=" + YN(can) + " enabled=" + YN(!s.IsDisabled()) + " deleted=" + YN(s.IsDeleted()) + " alias=" + YN(HunterAlias.GetReference() == s))
EndFunction

Function GuardAfterLoad()
	SpaceshipReference h = Home()
	Int cargo = -1
	If h
		cargo = h.GetItemCount(Game.GetCredits())
	EndIf
	Form cutter = Entry(F_CUTTER)
	Bool isCutter = h != None && cutter != None && h.GetBaseObject() == cutter
	Line("SKTR|H015|guard|case=pilot step=after_load home=" + Hex(h) + " home_is_cutter=" + YN(isCutter) + " enabled=" + YN(h != None && !h.IsDisabled()) + " cargo=" + cargo + " owned_count=" + Game.GetPlayerOwnedShips().Length)
	Audit("guard_after_load")
	Done("guard", "end")
EndFunction

; ================================================================ programs 4, 5, 9: soak, control, long (G-13, dbg probe)

Function RunSoak(Int aiProgram)
	String name = ProgramName(aiProgram)
	If sWhen == "start" || aiProgram == P_LONG
		If !GoToSpace()
			Done(name, "end")
			Return
		EndIf
		If aiProgram == P_LONG
			MeasureSaves(name, 0)
		EndIf
	Else
		SitInHome()
	EndIf
	Line("SKTR|H015|block|program=" + name + " block=" + (iBlock + 1) + " start_cycle=" + (iCycle + 1))
	Int c = 0
	While c < CyclesPerBlock
		iCycle += 1
		Cycle(aiProgram, iCycle, (c + 1) % BoardEvery == 0)
		c += 1
	EndWhile
	iBlock += 1
	If aiProgram == P_LONG
		MeasureSaves(name, 1)
		Done(name, "end")
		Return
	EndIf
	Travel(iBlock)
	MeasureSaves(name, iBlock)
	If iBlock < SoakBlocks
		String nextSave = "wp015-" + name + "-next" + iBlock
		SaveAndDone(name, nextSave)
	Else
		Done(name, "end")
	EndIf
EndFunction

; One spawn, fight and cleanup cycle (G-13). Control: the same waits and probe, nothing spawned.
Function Cycle(Int aiProgram, Int n, Bool abBoard)
	If aiProgram == P_CONTROL
		Utility.Wait(FightSeconds + 10.0)
		Line("SKTR|H015|cycle|n=" + n + " spawned=no boarded=no")
		Audit("cycle" + n)
		Probe("cycle" + n)
		Return
	EndIf
	SpaceshipReference s = Spawn(Entry(F_CUTTER), HunterAlias, 0, 2)
	SpaceshipReference t = Spawn(Entry(F_VANILLA_TARGET), TargetAlias, 1, 2)
	Bool fought = False
	If s && t
		s.StartCombat(t, True)
		Utility.Wait(FightSeconds)
		fought = s.IsInCombat() || t.IsDead() || t.GetValue(healthAV) < t.GetBaseValue(healthAV)
		t.Kill()
	EndIf
	Bool boarded = False
	Int killed = 0
	If abBoard && s
		DisableEngines("cycle" + n, s)
		If Dock("cycle" + n, s) && Board("cycle" + n, s)
			Utility.Wait(5.0)
			killed = KillAboard("cycle" + n, s)
			boarded = True
		EndIf
		SitInHome()
		Undock("cycle" + n)
	EndIf
	If s
		s.Kill()
	EndIf
	Utility.Wait(3.0)
	Bool rs = ReleaseWait("cycle" + n, s, HunterAlias)
	Bool rt = Release("cycle" + n + "_t", t, TargetAlias, True)
	s = None
	t = None
	Line("SKTR|H015|cycle|n=" + n + " spawned=yes fought=" + YN(fought) + " boarded=" + YN(boarded) + " crew_killed=" + killed + " released=" + YN(rs && rt))
	Utility.Wait(2.0)
	Audit("cycle" + n)
	Probe("cycle" + n)
EndFunction

; Cleanup waits in "cleanup pending" while the guard says no, and retries (F-32); forced only after 60 s, logged.
Bool Function ReleaseWait(String asTag, SpaceshipReference s, ReferenceAlias a)
	Float waited = 0.0
	While s && !CanReleaseShip(s) && waited < 60.0
		Utility.Wait(2.0)
		waited += 2.0
	EndWhile
	If s && !CanReleaseShip(s)
		Line("SKTR|H015|release|tag=" + asTag + " forced=yes waited=" + waited)
		Return Release(asTag, s, a, True)
	EndIf
	Return Release(asTag, s, a)
EndFunction

; Every block: move the home ship (player aboard) to another system's arrival marker, as vanilla LC082 moves the
; player ship (READ). Block 5 returns to block 1's marker, so the size after cycle 50 is measured where the size after
; cycle 10 was.
Function Travel(Int aiBlock)
	Int n = Count(travelList)
	Int idx = aiBlock - 1
	If aiBlock >= SoakBlocks
		idx = 0
	EndIf
	ObjectReference dest = None
	If n > 0
		dest = ListEntry(travelList, idx % n) as ObjectReference
	EndIf
	SpaceshipReference h = Home()
	If dest == None || h == None
		Line("SKTR|H015|travel|block=" + aiBlock + " ok=no why=no_destination count=" + n)
		Return
	EndIf
	Location before = Game.GetPlayer().GetCurrentLocation()
	h.MoveTo(dest)
	Utility.Wait(15.0)
	SitInHome()
	Location after = Game.GetPlayer().GetCurrentLocation()
	Line("SKTR|H015|travel|block=" + aiBlock + " ok=" + YN(Game.GetPlayer().IsInSpace() && h.GetDistance(dest) < 50000.0) + " dest=" + Hex(dest) + " idx=" + (idx % n) + " loc_changed=" + YN(before != after) + " in_space=" + YN(Game.GetPlayer().IsInSpace()))
EndFunction

; plan/03 save-size method: 60 s idle, three saves 10 s apart (the runner reads their sizes and takes the median).
Function MeasureSaves(String asName, Int aiBlock)
	Utility.Wait(IdleBeforeSave)
	Audit(asName + "_measure_b" + aiBlock)
	Probe(asName + "_measure_b" + aiBlock)
	Int i = 1
	While i <= 3
		SaveAs("wp015-" + asName + "-b" + aiBlock + "-m" + i)
		Utility.Wait(2.0)
		i += 1
	EndWhile
	Line("SKTR|H015|measure|program=" + asName + " block=" + aiBlock + " cycle=" + iCycle + " saves=3")
EndFunction

; ================================================================ program 6: G-60 persistent signature ship lifecycle

Function RunG60()
	If sWhen == "start"
		If !GoToSpace()
			Done("g60", "end")
			Return
		EndIf
		SetupPersistent()
	Else
		SitInHome()
	EndIf
	iRound += 1
	SpaceshipReference a = PersistA.GetReference() as SpaceshipReference
	SpaceshipReference b = PersistB.GetReference() as SpaceshipReference
	SpaceshipReference active = a
	String stage = "1"
	If iRound > G60SwapRound
		active = b
		stage = "2"
	EndIf
	If iRound == G60SwapRound + 1
		Line("SKTR|H015|g60|swap round=" + iRound + " from=" + Hex(a) + " to=" + Hex(b) + " a_disabled=" + YN(a == None || a.IsDisabled()))
	EndIf
	Line("SKTR|H015|g60|round=" + iRound + " stage=" + stage + " a=" + Hex(a) + " b=" + Hex(b) + " same_a=" + YN(Hex(a) == sPersistA) + " same_b=" + YN(Hex(b) == sPersistB) + " active_disabled=" + YN(active == None || active.IsDisabled()))
	If active
		LifecycleRound(active, stage)
	EndIf
	active = None
	a = None
	b = None
	If iRound >= G60Rounds
		; the end of the test: our persistent ships go (they are not the player's)
		Release("g60_a", PersistA.GetReference() as SpaceshipReference, PersistA)
		Release("g60_b", PersistB.GetReference() as SpaceshipReference, PersistB)
		Utility.Wait(5.0)
		Audit("g60_end")
		Done("g60", "end")
		Return
	EndIf
	String nextSave = "wp015-g60-next" + iRound
	SaveAndDone("g60", nextSave)
EndFunction

; Two persistent ship refs, parked disabled (stage 1 hull and stage 2 hull).
Function SetupPersistent()
	SpaceshipReference h = Home()
	SpaceshipReference a = h.PlaceShipAtMe(Entry(F_CUTTER), 4, False, True, True, False, None, PersistA)
	SpaceshipReference b = h.PlaceShipAtMe(Entry(F_CAMULUS), 4, False, True, True, False, None, PersistB)
	If a
		a.AddKeyword(SpawnedKeyword)
	EndIf
	If b
		b.AddKeyword(SpawnedKeyword)
	EndIf
	sPersistA = Hex(a)
	sPersistB = Hex(b)
	Line("SKTR|H015|g60|setup a=" + sPersistA + " b=" + sPersistB + " a_disabled=" + YN(a != None && a.IsDisabled()) + " b_disabled=" + YN(b != None && b.IsDisabled()))
EndFunction

Function LifecycleRound(SpaceshipReference s, String asStage)
	SpaceshipReference h = Home()
	s.MoveNear(h, 0, 2, 0)
	Bool jumped = s.EnableWithGravJump()
	s.SetEssential(True)
	Utility.Wait(5.0)
	Line("SKTR|H015|g60|round=" + iRound + " step=arrive jumped=" + YN(jumped) + " enabled=" + YN(!s.IsDisabled()) + " essential=" + YN(s.IsEssential(False)))
	If iRound == G60BoardRound
		BoardSignature(s)
	EndIf
	bBleedout = False
	RegisterForRemoteEvent(s, "OnEnterBleedout")
	Float waited = 0.0
	While !bBleedout && waited < 30.0
		s.DamageValue(healthAV, s.GetValue(healthAV) * 0.5 + 100.0)
		Utility.Wait(1.0)
		waited += 1.0
	EndWhile
	UnregisterForRemoteEvent(s, "OnEnterBleedout")
	Line("SKTR|H015|g60|round=" + iRound + " step=bleedout seen=" + YN(bBleedout) + " dead=" + YN(s.IsDead()) + " hull=" + s.GetValue(healthAV) + " waited=" + waited)
	s.DisableWithGravJump()
	Utility.Wait(3.0)
	s.RestoreValue(healthAV, 100000.0)
	Line("SKTR|H015|g60|round=" + iRound + " step=escape disabled=" + YN(s.IsDisabled()) + " deleted=" + YN(s.IsDeleted()) + " dead=" + YN(s.IsDead()))
EndFunction

Event SpaceshipReference.OnEnterBleedout(SpaceshipReference akSender)
	bBleedout = True
EndEvent

; Once: who is aboard when the player boards, can our captain sit in the cockpit, what killing the captain aboard does.
Function BoardSignature(SpaceshipReference s)
	DisableEngines("g60", s)
	If !(Dock("g60", s) && Board("g60", s))
		Line("SKTR|H015|g60|board ran=no")
		SitInHome()
		Undock("g60")
		Return
	EndIf
	Utility.Wait(10.0)
	Actor[] crew = Aboard(s)
	String bases = ""
	Int i = 0
	While i < crew.Length && i < 8
		bases += BaseHex(crew[i]) + ","
		i += 1
	EndWhile
	Actor ai = s.GetSpaceshipAutopilotAI()
	Line("SKTR|H015|g60|aboard count=" + crew.Length + " bases=" + bases + " pilot=" + Hex(ai) + " pilotbase=" + BaseHex(ai))
	ObjectReference seat = PilotSeat(s)
	ActorBase captainBase = Entry(F_CUTTER_CAPTAIN) as ActorBase
	Actor c = None
	If seat && captainBase
		c = seat.PlaceActorAtMe(captainBase, 4, None, False, False, True)
	EndIf
	If c
		c.AddKeyword(SpawnedKeyword)
		CaptainAlias.ForceRefTo(c)
		seat.Activate(c)
		Utility.Wait(4.0)
		Line("SKTR|H015|g60|captain placed=yes ref=" + Hex(c) + " in_ship=" + YN(c.GetCurrentShipRef() == s) + " dist_seat=" + c.GetDistance(seat) + " sit=" + c.GetSitState())
		c.Kill()
		; the kill lands about 3 s after Kill() (OnKill, bor b22): wait for it, then 3 s more for the pilot to change
		Float kw = 0.0
		While !c.IsDead() && kw < 10.0
			Utility.Wait(0.5)
			kw += 0.5
		EndWhile
		Utility.Wait(3.0)
		Actor ai2 = s.GetSpaceshipAutopilotAI()
		Line("SKTR|H015|g60|captain_killed dead=" + YN(c.IsDead()) + " alias=" + YN(CaptainAlias.GetReference() == c) + " ship_dead=" + YN(s.IsDead()) + " ship_essential=" + YN(s.IsEssential(False)) + " pilot_after=" + Hex(ai2) + " pilot_changed=" + YN(ai2 != ai) + " ship_hull=" + s.GetValue(healthAV))
		CaptainAlias.Clear()
		c.Disable()
		c.Delete()
	Else
		Line("SKTR|H015|g60|captain placed=no seat=" + Hex(seat) + " base=" + Hex(captainBase))
	EndIf
	c = None
	SitInHome()
	Undock("g60")
	s.RestoreValue(engineHealth, 100000.0)
EndFunction

; ================================================================ program 7: G-61 landing near the player

Function RunG61()
	Int n = Count(landingList)
	Int i = 0
	While i < n
		ObjectReference site = ListEntry(landingList, i) as ObjectReference
		If site
			LandingSite(i, site)
		EndIf
		i += 1
	EndWhile
	Audit("g61_end")
	Done("g61", "end")
EndFunction

; Game units per metre are not assumed: a standing human is about 1.8 m tall, so the player's 3D height gives the
; scale (logged, and the bor checker converts every logged distance with the same number). If the height reads
; implausibly, the DefaultUnitsPerMeter property (1.0: positions are metres, bor b22) is used and the line says
; source=default. The plausible range takes metres (about 1) as well as larger units.
Float Function UnitsPerMeter()
	Actor p = Game.GetPlayer()
	Float h = p.GetHeight()
	Float upm = h / 1.8
	String src = "height"
	If upm < 0.5 || upm > 400.0
		upm = DefaultUnitsPerMeter
		src = "default"
	EndIf
	Line("SKTR|H015|g61|units player_h=" + h + " upm=" + upm + " source=" + src)
	Return upm
EndFunction

; At one vanilla landing site: the player stands there; our script chooses a spot 150-300 m away at runtime (a
; landing-marker furniture placed with PlaceAtMe and snapped to the navmesh), checks CanLandAtMarker, lands a hunter
; ship there with EnableWithLanding, two crew come out and close on the player, then the ship takes off and goes.
Function LandingSite(Int aiSite, ObjectReference akSite)
	Actor p = Game.GetPlayer()
	Form lm = Entry(F_LANDING_MARKER)
	p.MoveTo(akSite)
	Float waited = 0.0
	While !p.Is3DLoaded() && waited < 60.0
		Utility.Wait(1.0)
		waited += 1.0
	EndWhile
	Utility.Wait(10.0)
	Line("SKTR|H015|g61|site=" + aiSite + " ref=" + Hex(akSite) + " at_site=" + YN(p.GetDistance(akSite) < 100.0) + " space=" + YN(p.IsInSpace()) + " marker_base=" + Hex(lm))
	If lm == None
		Return
	EndIf
	Float minZ = 1000000.0
	Float maxZ = -1000000.0
	Bool landed = False
	Int tries = 0
	Float upm = UnitsPerMeter()
	Float[] dists = new Float[4]
	dists[0] = 200.0 * upm
	dists[1] = 160.0 * upm
	dists[2] = 250.0 * upm
	dists[3] = 290.0 * upm
	iLandAttempts = 0
	Int di = 0
	While di < 4 && !landed && iLandAttempts < MaxLandAttempts
		Int ang = 0
		While ang < 8 && !landed && iLandAttempts < MaxLandAttempts
			tries += 1
			Float[] off = new Float[6]
			off[0] = dists[di] * Math.cos(ang * 45.0)
			off[1] = dists[di] * Math.sin(ang * 45.0)
			ObjectReference m = p.PlaceAtMe(lm, 1, False, False, True, off, LandMarkerAlias, True)
			If m
				m.AddKeyword(SpawnedKeyword)
				Float z = m.GetPositionZ()
				If z < minZ
					minZ = z
				EndIf
				If z > maxZ
					maxZ = z
				EndIf
				landed = TryLanding(aiSite, m, dists[di], ang * 45)
				LandMarkerAlias.Clear()
				m.Disable()
				m.Delete()
			EndIf
			m = None
			ang += 1
		EndWhile
		di += 1
	EndWhile
	Line("SKTR|H015|g61|site=" + aiSite + " done landed=" + YN(landed) + " tries=" + tries + " attempts=" + iLandAttempts + " relief=" + (maxZ - minZ) + " minz=" + minZ + " maxz=" + maxZ)
EndFunction

Bool Function TryLanding(Int aiSite, ObjectReference m, Float afDist, Int aiAngle)
	Actor p = Game.GetPlayer()
	SpaceshipReference s = m.PlaceShipAtMe(Entry(F_CUTTER), 4, False, False, True, True, None, HunterAlias)
	If s == None
		Line("SKTR|H015|g61|cand site=" + aiSite + " d=" + afDist + " ang=" + aiAngle + " real=" + m.GetDistance(p) + " placed=no")
		Return False
	EndIf
	s.AddKeyword(SpawnedKeyword)
	Bool can = s.CanLandAtMarker(m)
	Line("SKTR|H015|g61|cand site=" + aiSite + " d=" + afDist + " ang=" + aiAngle + " real=" + m.GetDistance(p) + " dz=" + (m.GetPositionZ() - p.GetPositionZ()) + " can=" + YN(can))
	If !can
		Release("g61", s, HunterAlias, True)
		Return False
	EndIf
	iLandAttempts += 1
	Bool started = s.EnableWithLanding()
	Float waited = 0.0
	While !s.IsLanded() && waited < 90.0
		Utility.Wait(1.0)
		waited += 1.0
	EndWhile
	ObjectReference[] ramps = s.GetLandingRamps()
	Int nRamps = 0
	If ramps
		nRamps = ramps.Length
	EndIf
	Line("SKTR|H015|g61|land site=" + aiSite + " started=" + YN(started) + " landed=" + YN(s.IsLanded()) + " waited=" + waited + " dist=" + s.GetDistance(p) + " ship_dz=" + (s.GetPositionZ() - m.GetPositionZ()) + " ramps=" + nRamps + " p3d=" + YN(s.Is3DLoaded()))
	Bool landedOk = s.IsLanded()
	If landedOk
		CrewWalksOut(aiSite, s, ramps)
	EndIf
	s.TakeOff()
	waited = 0.0
	While s.IsLanded() && waited < 60.0
		Utility.Wait(1.0)
		waited += 1.0
	EndWhile
	Line("SKTR|H015|g61|takeoff site=" + aiSite + " airborne=" + YN(!s.IsLanded()) + " waited=" + waited)
	Release("g61", s, HunterAlias)
	s = None
	; a candidate that passed CanLandAtMarker but never landed is a failure: the site goes on to its next candidate
	Return landedOk
EndFunction

Function CrewWalksOut(Int aiSite, SpaceshipReference s, ObjectReference[] ramps)
	ObjectReference at = s
	If ramps && ramps.Length > 0
		at = ramps[0]
	EndIf
	Actor p = Game.GetPlayer()
	Actor c0 = at.PlaceActorAtMe(BoarderBase, 4, None, False, False, True)
	Actor c1 = at.PlaceActorAtMe(BoarderBase, 4, None, False, False, True)
	Float d0 = -1.0
	If c0
		c0.AddKeyword(SpawnedKeyword)
		Boarder0.ForceRefTo(c0)
		d0 = c0.GetDistance(p)
		c0.StartCombat(p)
	EndIf
	If c1
		c1.AddKeyword(SpawnedKeyword)
		Boarder1.ForceRefTo(c1)
		c1.StartCombat(p)
	EndIf
	Utility.Wait(20.0)
	Float d1 = -1.0
	If c0
		d1 = c0.GetDistance(p)
	EndIf
	Line("SKTR|H015|g61|crew site=" + aiSite + " placed=" + YN(c0 != None) + " dist_start=" + d0 + " dist_after=" + d1 + " closer=" + YN(c0 != None && d1 < d0))
	ClearBoarder(Boarder0)
	ClearBoarder(Boarder1)
	c0 = None
	c1 = None
EndFunction

; ================================================================ program 8: hail (fallback Message-form hail, RT-33)

Function RunHail()
	If !GoToSpace()
		Done("hail", "end")
		Return
	EndIf
	SpaceshipReference s = Spawn(Entry(F_CUTTER), HunterAlias, 0, 0)
	Utility.Wait(5.0)
	Line("SKTR|H015|hail|shown=yes kind=message ship=" + Hex(s))
	Int reply = HailMsg.Show()
	Line("SKTR|H015|hail|reply=" + reply)
	Release("hail", s, HunterAlias, True)
	s = None
	Audit("hail_end")
	Done("hail", "end")
EndFunction
