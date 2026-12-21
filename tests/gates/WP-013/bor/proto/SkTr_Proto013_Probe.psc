ScriptName SkTr_Proto013_Probe extends Quest
{Dev-only event probe of WP-013 (Gate G-12; leaf-wp-013.2). Never shipped: it lives in tests/gates/WP-013/bor/proto/,
not scripts/Source/, and its quest is in the throwaway plugin SkTr_Proto_WP013.esm that only the WP-013 sessions enable.
It stands in for the director's single wake entry (F-15, audit P-16) so the bor sessions can count, per trigger, what
reaches a director:
- every trigger F-15 names is registered from this quest script: RegisterForRemoteEvent on the player (location change,
  load, kill, home ship set, crime gold, ship interior enter/exit) and on the current home ship (grav jump in all four
  states, landing, take-off, dock, undock, far travel, kill by the ship), plus the player teleport and wait
  registrations. Alias scripts are not written by the records generator, so nothing here sits on an alias;
- every event writes one EV line (real time rt=, game days gt=) and asks for a wake; a wake only records its reason and
  restarts one debounce timer, so a burst folds into one WAKE line (the real director evaluates there);
- ship events come from one home ship, held in alias 0 and re-pointed on OnHomeShipSet and on every load and wake when
  Game.GetPlayerHomeSpaceShip() differs (P-27, RT-18); an event from any other ship is logged src=stale;
- a real-time fallback timer (FallbackSeconds) wakes by itself; with the debug flag MuteEvents = 1 the event handlers
  still log (MUTED lines) but ask for no wake, so only the timer can wake (RT-35);
- a kill by the player (or the home ship) of a Crimson Fleet member adds PricePerFleetKill to Price once per victim
  (RT-20); the victim is logged by form only for this test (the real ledger stores no victim, D24).
Facts only: the bor checker (tools/gates/wp-013/check-session.mjs) decides; no line here says pass or fail.
Log grammar: SKTR|EV|<KIND>|k=v ... src=<current|stale|na> rt=<s> gt=<days>; SKTR|MUTED|<KIND>|rt=;
SKTR|WAKE|n=<i> reasons=<a+b> bounty=<max> rt= gt=; SKTR|SHIP|repoint ...; SKTR|PRICE|...}

Faction Property CrimeFleet Auto Const
{CrimeFactionCrimsonFleet, Starfield.esm 010B30}
Faction Property CrimeFreestar Auto Const
{CrimeFactionFreestar, Starfield.esm 0638E5}
Faction Property CrimeUC Auto Const
{CrimeFactionUC, Starfield.esm 05BD93}
Float Property DebounceSeconds = 2.0 Auto Const
Float Property FallbackSeconds = 30.0 Auto Const
Faction Property FleetGroup Auto Const
{GroupFactionCrimsonFleet, Starfield.esm 04CE24: the kill filter}
String Property LogName = "SkTr_Probe013" Auto Const
GlobalVariable Property MuteEvents Auto Const
GlobalVariable Property Price Auto Const
Int Property PricePerFleetKill = 100 Auto Const

Int DEBOUNCE_ID = 1 Const
Int FALLBACK_ID = 2 Const

SpaceshipReference curShip
SpaceshipReference pilotShip
String[] reasonNames
Bool[] reasonPending
Int wakeCount = 0
Int eventCount = 0
ObjectReference[] priced

Function Line(String s)
	Debug.TraceUser(LogName, s)
	Debug.Trace("SkTr_Probe013 " + s)
EndFunction

String Function Stamp()
	Return " rt=" + Utility.GetCurrentRealTime() + " gt=" + Utility.GetCurrentGameTime()
EndFunction

Event OnQuestInit()
	Debug.OpenUserLog(LogName)
	priced = new ObjectReference[0]
	reasonNames = new String[16]
	reasonNames[0] = "loc"
	reasonNames[1] = "load"
	reasonNames[2] = "homeship"
	reasonNames[3] = "crime"
	reasonNames[4] = "kill"
	reasonNames[5] = "shipenter"
	reasonNames[6] = "shipexit"
	reasonNames[7] = "teleport"
	reasonNames[8] = "fasttravel"
	reasonNames[9] = "wait"
	reasonNames[10] = "jump"
	reasonNames[11] = "landing"
	reasonNames[12] = "takeoff"
	reasonNames[13] = "dock"
	reasonNames[14] = "undock"
	reasonNames[15] = "timer"
	reasonPending = new Bool[16]
	Actor player = Game.GetPlayer()
	RegisterForRemoteEvent(player, "OnLocationChange")
	RegisterForRemoteEvent(player, "OnPlayerLoadGame")
	RegisterForRemoteEvent(player, "OnKill")
	RegisterForRemoteEvent(player, "OnHomeShipSet")
	RegisterForRemoteEvent(player, "OnPlayerCrimeGold")
	RegisterForRemoteEvent(player, "OnEnterShipInterior")
	RegisterForRemoteEvent(player, "OnExitShipInterior")
	RegisterForRemoteEvent(player, "OnPlayerBuyShip")
	RegisterForPlayerTeleport()
	RegisterForPlayerWait()
	RegisterForPlayerSleep()
	Line("SKTR|PROBE|init fallback=" + FallbackSeconds + " debounce=" + DebounceSeconds + Stamp())
	CheckHomeShip("init")
	StartTimer(FallbackSeconds, FALLBACK_ID)
EndEvent

; ------------------------------------------------------------------ the single wake entry

Function Wake(String asReason)
	If asReason != "timer" && MuteEvents.GetValueInt() == 1
		Line("SKTR|MUTED|" + asReason + "|" + Stamp())
		Return
	EndIf
	Int i = reasonNames.Find(asReason)
	If i < 0
		Line("SKTR|NOTE|unknown wake reason " + asReason + Stamp())
		Return
	EndIf
	reasonPending[i] = True
	StartTimer(DebounceSeconds, DEBOUNCE_ID)
EndFunction

Event OnTimer(Int aiTimerID)
	If aiTimerID == DEBOUNCE_ID
		Evaluate()
	ElseIf aiTimerID == FALLBACK_ID
		Wake("timer")
		StartTimer(FallbackSeconds, FALLBACK_ID)
	EndIf
EndEvent

Function Evaluate()
	; copy out, then clear: a reason that arrives while this runs starts the debounce again
	String why = ""
	Int i = 0
	While i < reasonPending.Length
		If reasonPending[i]
			reasonPending[i] = False
			If why == ""
				why = reasonNames[i]
			Else
				why = why + "+" + reasonNames[i]
			EndIf
		EndIf
		i += 1
	EndWhile
	If why == ""
		Return
	EndIf
	wakeCount += 1
	CheckHomeShip("wake")
	Line("SKTR|WAKE|n=" + wakeCount + " reasons=" + why + " bounty=" + MaxBounty() + " price=" + Price.GetValueInt() + Stamp())
EndFunction

Int Function MaxBounty()
	Int best = CrimeUC.GetCrimeGold()
	If CrimeFreestar.GetCrimeGold() > best
		best = CrimeFreestar.GetCrimeGold()
	EndIf
	If CrimeFleet.GetCrimeGold() > best
		best = CrimeFleet.GetCrimeGold()
	EndIf
	Return best
EndFunction

Function Ev(String asKind, String asDetail, String asSrc, String asWake)
	eventCount += 1
	Line("SKTR|EV|" + asKind + "|" + asDetail + " src=" + asSrc + " e=" + eventCount + Stamp())
	If asWake != ""
		Wake(asWake)
	EndIf
EndFunction

; current = the home ship; piloted = the ship the player pilots now when it is not the home ship (a taken ship
; before it is made home); stale = any other ship (a registration that should have been dropped).
String Function ShipSrc(SpaceshipReference akSender)
	If akSender == curShip
		Return "current"
	ElseIf akSender != None && akSender == pilotShip
		Return "piloted"
	EndIf
	Return "stale"
EndFunction

; ------------------------------------------------------------------ home ship

Function CheckHomeShip(String asWhy)
	SpaceshipReference now = Game.GetPlayerHomeSpaceShip()
	If now != curShip
		Repoint(now, asWhy)
	EndIf
	CheckPilotShip(asWhy)
EndFunction

; The ship the player pilots, when it is not the home ship, is heard too (src=piloted), so a test can tell "the
; player flew a ship that is not home" from "an event was lost".
Function CheckPilotShip(String asWhy)
	SpaceshipReference flying = Game.GetPlayer().GetSpaceship()
	If flying == curShip
		flying = None
	EndIf
	If flying != pilotShip
		SpaceshipReference old = pilotShip
		If old != None && old != curShip
			UnregisterShip(old)
		EndIf
		pilotShip = flying
		If flying != None
			RegisterShip(flying)
		EndIf
		Line("SKTR|SHIP|pilot why=" + asWhy + " from=" + old + " to=" + flying + Stamp())
	EndIf
EndFunction

Function Repoint(SpaceshipReference akNew, String asWhy)
	SpaceshipReference old = curShip
	If old != None
		UnregisterShip(old)
	EndIf
	curShip = akNew
	If akNew != None && akNew == pilotShip
		pilotShip = None
	EndIf
	ReferenceAlias homeAlias = GetAlias(0) as ReferenceAlias
	If akNew != None
		RegisterShip(akNew)
		If homeAlias != None
			homeAlias.ForceRefTo(akNew)
		EndIf
	ElseIf homeAlias != None
		homeAlias.Clear()
	EndIf
	Line("SKTR|SHIP|repoint why=" + asWhy + " from=" + old + " to=" + akNew + " alias=" + (homeAlias != None) + Stamp())
EndFunction

Function RegisterShip(SpaceshipReference akShip)
	RegisterForRemoteEvent(akShip, "OnShipGravJump")
	RegisterForRemoteEvent(akShip, "OnShipLanding")
	RegisterForRemoteEvent(akShip, "OnShipTakeOff")
	RegisterForRemoteEvent(akShip, "OnShipDock")
	RegisterForRemoteEvent(akShip, "OnShipUndock")
	RegisterForRemoteEvent(akShip, "OnShipFarTravel")
	RegisterForRemoteEvent(akShip, "OnKill")
EndFunction

Function UnregisterShip(SpaceshipReference akShip)
	UnregisterForRemoteEvent(akShip, "OnShipGravJump")
	UnregisterForRemoteEvent(akShip, "OnShipLanding")
	UnregisterForRemoteEvent(akShip, "OnShipTakeOff")
	UnregisterForRemoteEvent(akShip, "OnShipDock")
	UnregisterForRemoteEvent(akShip, "OnShipUndock")
	UnregisterForRemoteEvent(akShip, "OnShipFarTravel")
	UnregisterForRemoteEvent(akShip, "OnKill")
EndFunction

; ------------------------------------------------------------------ player events

Event Actor.OnLocationChange(Actor akSender, Location akOldLoc, Location akNewLoc)
	Ev("LOCCHANGE", "old=" + akOldLoc + " new=" + akNewLoc, "na", "loc")
EndEvent

Event Actor.OnPlayerLoadGame(Actor akSender)
	Debug.OpenUserLog(LogName)
	Ev("LOADGAME", "ship=" + Game.GetPlayerHomeSpaceShip(), "na", "load")
	CheckHomeShip("load")
	; timers are saved with the game; re-arm the fallback only as a wake-up (the real director keeps due times)
	StartTimer(FallbackSeconds, FALLBACK_ID)
EndEvent

Event Actor.OnHomeShipSet(Actor akSender, SpaceshipReference akShip, SpaceshipReference akPrevious)
	Ev("HOMESHIPSET", "ship=" + akShip + " previous=" + akPrevious, "na", "homeship")
	If akShip != curShip
		Repoint(akShip, "homeshipset")
	EndIf
EndEvent

Event Actor.OnPlayerCrimeGold(Actor akSender, ObjectReference akVictim, Form akFaction, Int aeCrimeGold, Int aeCrimeType)
	Ev("CRIMEGOLD", "faction=" + akFaction + " gold=" + aeCrimeGold + " type=" + aeCrimeType, "na", "crime")
EndEvent

Event Actor.OnKill(Actor akSender, ObjectReference akVictim)
	Ev("KILL", "victim=" + akVictim + " fleet=" + IsFleet(akVictim), "na", "kill")
	PriceKill(akVictim, "player")
EndEvent

Event Actor.OnEnterShipInterior(Actor akSender, ObjectReference akShip)
	Ev("SHIPENTER", "ship=" + akShip, "na", "shipenter")
	CheckPilotShip("shipenter")
EndEvent

Event Actor.OnPlayerBuyShip(Actor akSender, SpaceshipReference akShip)
	Ev("BUYSHIP", "ship=" + akShip, "na", "")
EndEvent

Event Actor.OnExitShipInterior(Actor akSender, ObjectReference akShip)
	Ev("SHIPEXIT", "ship=" + akShip, "na", "shipexit")
EndEvent

Event OnPlayerTeleport()
	Ev("TELEPORT", "loc=" + Game.GetPlayer().GetCurrentLocation(), "na", "teleport")
	CheckPilotShip("teleport")
EndEvent

Event OnPlayerFastTravel()
	Ev("FASTTRAVEL", "loc=" + Game.GetPlayer().GetCurrentLocation(), "na", "fasttravel")
EndEvent

Event OnPlayerWaitStart(Float afWaitStartTime, Float afDesiredWaitEndTime)
	Ev("WAITSTART", "from=" + afWaitStartTime + " to=" + afDesiredWaitEndTime, "na", "")
EndEvent

Event OnPlayerWaitStop(Bool abInterrupted)
	Ev("WAITSTOP", "interrupted=" + abInterrupted, "na", "wait")
EndEvent

Event OnPlayerSleepStart(Float afSleepStartTime, Float afDesiredSleepEndTime, ObjectReference akBed)
	Ev("SLEEPSTART", "from=" + afSleepStartTime + " to=" + afDesiredSleepEndTime, "na", "")
EndEvent

Event OnPlayerSleepStop(Bool abInterrupted, ObjectReference akBed)
	Ev("SLEEPSTOP", "interrupted=" + abInterrupted, "na", "wait")
EndEvent

; ------------------------------------------------------------------ home-ship events

Event SpaceshipReference.OnShipGravJump(SpaceshipReference akSender, Location aDestination, Int aState)
	String wake = ""
	If aState == 2
		wake = "jump"
	EndIf
	Ev("GRAVJUMP", "state=" + aState + " dest=" + aDestination, ShipSrc(akSender), wake)
EndEvent

Event SpaceshipReference.OnShipLanding(SpaceshipReference akSender, Bool abComplete)
	String wake = ""
	If abComplete
		wake = "landing"
	EndIf
	Ev("LANDING", "complete=" + abComplete, ShipSrc(akSender), wake)
EndEvent

Event SpaceshipReference.OnShipTakeOff(SpaceshipReference akSender, Bool abComplete)
	String wake = ""
	If abComplete
		wake = "takeoff"
	EndIf
	Ev("TAKEOFF", "complete=" + abComplete, ShipSrc(akSender), wake)
EndEvent

Event SpaceshipReference.OnShipDock(SpaceshipReference akSender, Bool abComplete, SpaceshipReference akDocking, SpaceshipReference akParent)
	String wake = ""
	If abComplete
		wake = "dock"
	EndIf
	Ev("DOCK", "complete=" + abComplete + " docking=" + akDocking + " parent=" + akParent, ShipSrc(akSender), wake)
EndEvent

Event SpaceshipReference.OnShipUndock(SpaceshipReference akSender, Bool abComplete, SpaceshipReference akUndocking, SpaceshipReference akParent)
	String wake = ""
	If abComplete
		wake = "undock"
	EndIf
	Ev("UNDOCK", "complete=" + abComplete + " undocking=" + akUndocking + " parent=" + akParent, ShipSrc(akSender), wake)
EndEvent

Event SpaceshipReference.OnShipFarTravel(SpaceshipReference akSender, Location aDepartureLocation, Location aArrivalLocation, Int aState)
	Ev("FARTRAVEL", "state=" + aState + " from=" + aDepartureLocation + " to=" + aArrivalLocation, ShipSrc(akSender), "")
EndEvent

Event SpaceshipReference.OnKill(SpaceshipReference akSender, ObjectReference akVictim)
	Ev("SHIPKILL", "victim=" + akVictim + " fleet=" + IsFleet(akVictim), ShipSrc(akSender), "kill")
	PriceKill(akVictim, "ship")
EndEvent

; ------------------------------------------------------------------ price (RT-20)

Bool Function IsFleet(ObjectReference akVictim)
	Actor a = akVictim as Actor
	If a != None
		Return a.IsInFaction(FleetGroup)
	EndIf
	Return False
EndFunction

; Adds the price once per victim. A space kill may reach us as the player's OnKill, the ship's OnKill, or both; the
; ledger must count it once, so the probe remembers the victims it priced in this session (test only; the real
; ledger keeps no victim, D24).
Function PriceKill(ObjectReference akVictim, String asVia)
	If akVictim == None || !IsFleet(akVictim)
		Return
	EndIf
	If priced.Find(akVictim) >= 0
		Line("SKTR|PRICE|again via=" + asVia + " victim=" + akVictim + " total=" + Price.GetValueInt() + Stamp())
		Return
	EndIf
	If priced.Length < 100
		priced.Add(akVictim)
	EndIf
	Price.SetValue(Price.GetValue() + PricePerFleetKill)
	Line("SKTR|PRICE|add=" + PricePerFleetKill + " via=" + asVia + " victim=" + akVictim + " total=" + Price.GetValueInt() + Stamp())
EndFunction

; ------------------------------------------------------------------ used by the driver

; A trial mark also re-checks the home and the piloted ship, so a ship the player just sat down in is heard from
; the trial's first event on (the PLAY sheet marks each trial after boarding and before acting).
Function MarkTrial(String asKind, Int aiN)
	CheckHomeShip("mark")
	Line("SKTR|TRIAL|kind=" + asKind + " n=" + aiN + " home=" + curShip + " piloted=" + pilotShip + Stamp())
EndFunction

Function Note(String asText)
	Line("SKTR|NOTE|" + asText + Stamp())
EndFunction

SpaceshipReference Function CurrentShip()
	Return curShip
EndFunction
