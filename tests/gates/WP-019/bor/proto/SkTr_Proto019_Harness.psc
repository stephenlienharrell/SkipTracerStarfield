ScriptName SkTr_Proto019_Harness extends Quest
{Dev-only test driver for WP-019 (G-18 cruise exit, G-30 PCM overlays; leaf-wp-019.2). Never shipped: it lives in
tests/gates/WP-019/bor/proto/, not scripts/Source/, so tools/build.ps1 never compiles or packs it; its quest is in the
dev-only plugin SkTr_Proto_WP019.esm (records generator, config in this folder) that only the WP-019 session enables.
Vanilla script types only.

The session needs a pilot (computer-use block or Stephen, docs/parts/WP-019/bor-run.md Part B): no Papyrus call starts
cruise mode, so the harness waits until the player engages it and then tries to end it from script.

Phase 1, cruise (G-18): wait for Game.IsCruiseModeActive(); hold CruiseHoldSeconds and read it again (the control:
cruise stays on while nothing of ours acts); then try, in order, until cruise ends:
  layer      a new InputEnableLayer with EnableCruiseMode(False) (the call the vanilla cruise tutorial uses to hide
             cruise; whether it also ends an active cruise is the question);
  fartravel  the same layer with SetCruiseModeRequiresFarTravel(True) and EnableFarTravel(False);
  moveto     the player's ship MoveTo itself (a teleport in place).
After an exit, a copy of the player's ship base is placed initially disabled ArrivalDistance in front of the ship and
enabled with EnableWithGravJump (the vanilla interdiction arrival, SFFL_SE_JG04_ShipSpawnerScript), held, then
removed with DisableWithGravJump and Delete. The layer is then re-enabled and deleted, the cruise controls read back,
and the pilot may engage cruise once more (reentry: the player can cruise again after our exit).
Phase 2, overlays (G-30), only when the dev-only PCM test plugin PcmPlugin is loaded: count landings (space to a
planet surface) from the player's OnLocationChange until LandingsWanted or LandingWaitSeconds. The overlay itself
logs from SkTr_Proto019_OverlayProbe (on the probe activator inside the test overlay) to the same user log.
It only logs facts; tools/gates/wp-019/check-session.mjs decides. The words of a failing check are never printed.
Lines (user log LogName, Debug.TraceUser, and the Papyrus log):
  SKTR|H019|START when=start
  SKTR|H019|ready|p3d=<bool> waited=<s>
  SKTR|H019|env|controls=<bool> active=<bool> ship=<ref> in_space=<bool> pcm=<bool>
  SKTR|H019|wait|active=<bool> t=<s>
  SKTR|H019|cruise|seen=<yes|no> waited=<s> ship=<ref> loc=<location>
  SKTR|H019|hold|active=<bool> held=<s>
  SKTR|H019|exit|method=<layer|fartravel|moveto> exited=<yes|no> after=<s> controls=<bool> in_space=<bool>
  SKTR|H019|arrival|base=<form> placed=<ref> jumped=<bool> enabled=<bool> dist=<m> active=<bool>
  SKTR|H019|arrival|removed=<yes|no> deleted=<yes|no>
  SKTR|H019|restore|controls=<bool> layer=<deleted>
  SKTR|H019|reentry|active=<yes|no> waited=<s>
  SKTR|H019|loc|n=<n> old=<location> new=<location> in_space=<bool> planet=<planet> landing=<yes|no>
  SKTR|H019|overlay|plugin=<yes|no> landings=<n> waited=<s>
  SKTR|DONE|H019|cruise=<yes|no> exit=<method|none> arrival=<yes|no> reentry=<yes|no> landings=<n> pcm=<yes|no>
then, with QuitWhenDone, Debug.QuitGame (WP-205 P2).}

Float Property ArrivalDistance = 300.0 Auto Const
{metres in front of the player's ship for the arrival copy}
Float Property ArrivalHoldSeconds = 15.0 Auto Const
Float Property CruiseHoldSeconds = 5.0 Auto Const
Float Property CruiseWaitSeconds = 1200.0 Auto Const
{how long the pilot has to engage cruise}
Float Property ExitWaitSeconds = 10.0 Auto Const
{per method: how long cruise may stay on after the call before the next method is tried}
Float Property LandingWaitSeconds = 1800.0 Auto Const
Int Property LandingsWanted = 5 Auto Const
String Property LogName = "SkTr_Harness019" Auto Const
String Property PcmPlugin = "SkTr_Proto_WP019_PCM.esm" Auto Const
Bool Property QuitWhenDone = True Auto Const
Float Property ReadyTimeout = 300.0 Auto Const
Float Property ReentryWaitSeconds = 180.0 Auto Const
{how long the pilot has to engage cruise again after the restore}

Int Property RunTimerID = 19 AutoReadOnly

Bool bRan = False
Bool bWasInSpace = False
Int iLandings = 0
Int iLocEvents = 0

Function Line(String s)
	Debug.TraceUser(LogName, s)
	Debug.Trace("SkTr_Proto019_Harness " + s)
EndFunction

String Function YesNo(Bool b)
	If b
		Return "yes"
	EndIf
	Return "no"
EndFunction

; The run takes up to about an hour (it waits for the pilot), so it does not run inside OnQuestInit: a one-shot
; timer starts it (timers pause while menus are open, like the waits inside).
Event OnQuestInit()
	Debug.OpenUserLog(LogName)
	StartTimer(1.0, RunTimerID)
EndEvent

Event OnTimer(Int aiTimerID)
	If aiTimerID == RunTimerID
		Run()
	EndIf
EndEvent

Function Run()
	If bRan
		Return
	EndIf
	bRan = True
	Line("SKTR|H019|START when=start")
	Actor p = Game.GetPlayer()
	Float waited = 0.0
	While !p.Is3DLoaded() && waited < ReadyTimeout
		Utility.Wait(0.5)
		waited += 0.5
	EndWhile
	Line("SKTR|H019|ready|p3d=" + p.Is3DLoaded() + " waited=" + waited)
	Bool pcm = Game.IsPluginInstalled(PcmPlugin)
	Line("SKTR|H019|env|controls=" + Game.IsCruiseModeControlsEnabled() + " active=" + Game.IsCruiseModeActive() + " ship=" + Game.GetPlayerHomeSpaceShip() + " in_space=" + p.IsInSpace() + " pcm=" + pcm)

	String method = "none"
	Bool arrived = False
	Bool reentered = False
	Bool seen = WaitForCruise(CruiseWaitSeconds, "cruise")
	If seen
		Utility.Wait(CruiseHoldSeconds)
		Line("SKTR|H019|hold|active=" + Game.IsCruiseModeActive() + " held=" + CruiseHoldSeconds)
		SpaceshipReference ship = p.GetSpaceship()
		If ship == None
			ship = Game.GetPlayerHomeSpaceShip()
		EndIf
		InputEnableLayer layer = InputEnableLayer.Create()
		layer.EnableCruiseMode(False)
		If TryExit("layer")
			method = "layer"
		Else
			layer.SetCruiseModeRequiresFarTravel(True)
			layer.EnableFarTravel(False)
			If TryExit("fartravel")
				method = "fartravel"
			ElseIf ship
				ship.MoveTo(ship)
				If TryExit("moveto")
					method = "moveto"
				EndIf
			EndIf
		EndIf
		If method != "none" && ship
			arrived = Arrival(ship)
		EndIf
		layer.EnableCruiseMode(True)
		layer.EnableFarTravel(True)
		layer.SetCruiseModeRequiresFarTravel(False)
		layer.Delete()
		layer = None
		Utility.Wait(1.0)
		Line("SKTR|H019|restore|controls=" + Game.IsCruiseModeControlsEnabled() + " layer=deleted")
		If method != "none"
			reentered = WaitForCruise(ReentryWaitSeconds, "reentry")
		EndIf
	EndIf

	Int landings = 0
	If pcm
		landings = WatchLandings()
	Else
		Line("SKTR|H019|overlay|plugin=no landings=0 waited=0")
	EndIf
	Line("SKTR|DONE|H019|cruise=" + YesNo(seen) + " exit=" + method + " arrival=" + YesNo(arrived) + " reentry=" + YesNo(reentered) + " landings=" + landings + " pcm=" + YesNo(pcm))
	If QuitWhenDone
		Utility.Wait(2.0)
		Debug.QuitGame()
	EndIf
EndFunction

; Waits until cruise mode is active (or the time runs out); logs the wait every 30 s and the result once.
Bool Function WaitForCruise(Float afMax, String asTag)
	Float waited = 0.0
	Float nextNote = 30.0
	While !Game.IsCruiseModeActive() && waited < afMax
		Utility.Wait(0.5)
		waited += 0.5
		If waited >= nextNote
			Line("SKTR|H019|wait|active=" + Game.IsCruiseModeActive() + " t=" + waited)
			nextNote += 30.0
		EndIf
	EndWhile
	Bool active = Game.IsCruiseModeActive()
	If asTag == "cruise"
		SpaceshipReference s = Game.GetPlayer().GetSpaceship()
		Location here = None
		If s
			here = s.GetCurrentLocation()
		EndIf
		Line("SKTR|H019|cruise|seen=" + YesNo(active) + " waited=" + waited + " ship=" + s + " loc=" + here)
	Else
		Line("SKTR|H019|reentry|active=" + YesNo(active) + " waited=" + waited)
	EndIf
	Return active
EndFunction

; After the method's call: polls every 0.1 s for ExitWaitSeconds; logs whether cruise ended and how fast.
Bool Function TryExit(String asMethod)
	Float t = 0.0
	While Game.IsCruiseModeActive() && t < ExitWaitSeconds
		Utility.Wait(0.1)
		t += 0.1
	EndWhile
	Bool exited = !Game.IsCruiseModeActive()
	Line("SKTR|H019|exit|method=" + asMethod + " exited=" + YesNo(exited) + " after=" + t + " controls=" + Game.IsCruiseModeControlsEnabled() + " in_space=" + Game.GetPlayer().IsInSpace())
	Return exited
EndFunction

; The interdiction arrival: a copy of the player's ship base jumps in ArrivalDistance ahead, is held, then leaves.
Bool Function Arrival(SpaceshipReference akShip)
	Form base = akShip.GetBaseObject()
	SpaceshipReference other = akShip.PlaceShipAtMeOffset(base, 0.0, ArrivalDistance, 0.0, 4, True, False, True, True)
	Bool jumped = False
	If other
		jumped = other.EnableWithGravJump()
	EndIf
	Float dist = -1.0
	Bool enabled = False
	If other
		dist = akShip.GetDistance(other)
		enabled = other.IsEnabled()
	EndIf
	Line("SKTR|H019|arrival|base=" + base + " placed=" + other + " jumped=" + jumped + " enabled=" + enabled + " dist=" + dist + " active=" + Game.IsCruiseModeActive())
	Utility.Wait(ArrivalHoldSeconds)
	Bool removed = False
	Bool deleted = False
	If other
		other.DisableWithGravJump()
		removed = !other.IsEnabled()
		other.Delete()
		deleted = True
	EndIf
	Line("SKTR|H019|arrival|removed=" + YesNo(removed) + " deleted=" + YesNo(deleted))
	Return other != None && enabled
EndFunction

; Counts landings (space to a planet surface) until LandingsWanted or LandingWaitSeconds.
Int Function WatchLandings()
	Actor p = Game.GetPlayer()
	bWasInSpace = p.IsInSpace()
	RegisterForRemoteEvent(p, "OnLocationChange")
	Float waited = 0.0
	While iLandings < LandingsWanted && waited < LandingWaitSeconds
		Utility.Wait(1.0)
		waited += 1.0
	EndWhile
	UnregisterForRemoteEvent(p, "OnLocationChange")
	Line("SKTR|H019|overlay|plugin=yes landings=" + iLandings + " waited=" + waited)
	Return iLandings
EndFunction

Event Actor.OnLocationChange(Actor akSender, Location akOldLoc, Location akNewLoc)
	Bool inSpace = akSender.IsInSpace()
	Bool landing = bWasInSpace && !inSpace && akNewLoc != None
	If landing
		iLandings += 1
	EndIf
	bWasInSpace = inSpace
	iLocEvents += 1
	Line("SKTR|H019|loc|n=" + iLocEvents + " old=" + akOldLoc + " new=" + akNewLoc + " in_space=" + inSpace + " planet=" + akSender.GetCurrentPlanet() + " landing=" + YesNo(landing))
EndEvent
