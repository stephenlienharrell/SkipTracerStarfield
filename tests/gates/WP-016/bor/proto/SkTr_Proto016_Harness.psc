ScriptName SkTr_Proto016_Harness extends Quest
{Dev-only test driver for WP-016 (ship state reads: G-03, G-05, G-21, G-22; leaf-wp-016.2). Never shipped: it lives in
tests/gates/WP-016/bor/proto/, not scripts/Source/, so tools/build.ps1 never compiles or packs it; its quest is in the
throwaway plugin SkTr_Proto_WP016.esm that only the WP-016 session enables. Vanilla script types only; every form is
resolved by Game.GetFormFromFile from the int IDs below (tools/gates/wp-016/check-harness.mjs keeps them equal to the
spec and the vanilla facts).

Run once per session (coc start). It waits for the player's 3D, then for each test ship in turn (vanilla Razorleaf,
vanilla Camulus, our plain Razorleaf copy, our copy with the own-AV module, our copy with the Mantis-AV module):
  spawn it PlaceShipAtMeOffset at the New Atlantis ship landing marker; read the AVs on the reference; make it the player's home ship
  (AddPlayerOwnedShip, TrySetPlayerHomeSpaceShip) and wait for OnHomeShipSet; read the AVs again through
  Game.GetPlayerHomeSpaceShip() and the vanilla condition form MS04_Player_MantisCheck (ConditionForm.IsTrue); read and
  set SpaceshipRegistration; read engine power with GetPartCount/GetPartPower and set one engine to 0 and back;
  sample the home ship's speed from its position; then the ship before it is removed from the fleet and deleted.
Last, one more plain copy is spawned (not owned) and told to TakeOff while its position is sampled (the moving case).
At the end the first home ship (if the save had one) is made home again. It only logs facts; tools/gates/wp-016/
check-session.mjs and record-answer.mjs decide. The words of a failing check are never printed (tools/pc/sktr_game.py
treats them as a harness failure). Lines (user log LogName via Debug.TraceUser, and the Papyrus log):
  SKTR|H016|START when=start
  SKTR|H016|ready|p3d=<bool> waited=<s>
  SKTR|H016|forms|resolved=<n> of=<n> missing=<names>
  SKTR|H016|home0|ship=<ref> owned=<n>
  SKTR|H016|mute|sq=<bool>     (fact only)
  SKTR|H016|spawn|tag=<tag> ok=<bool> base_same=<bool> p3d=<bool> waited=<s>
  SKTR|H016|read|tag=<tag> via=<ref|home> mantis=<f> modav=<f> reg=<f> maxspeed=<f> weapons=<n> engines=<n> shields=<n> grav=<n> reactors=<n> razor_base=<bool>
  SKTR|H016|home|tag=<tag> owned=<bool> try=<bool> is_home=<bool> event=<bool> ev_ship=<bool> ev_prev=<bool> prev_none=<bool> poll_changed=<bool> waited=<s>
  SKTR|H016|cndf|tag=<tag> none=<bool> player=<bool>
  SKTR|H016|reg|tag=<tag> before=<f> after=<f> restored=<f>
  SKTR|H016|power|tag=<tag> engines=<n> p=<list> set0=<n> restored=<n>
  SKTR|H016|powerup|tag=<tag> set2=<n> back=<n>     (fact only)
  SKTR|H016|speed|tag=<tag> phase=<landed|takeoff> samples=<n> max=<f> mean=<f> moved=<f> landed_after=<bool> paused=<bool>
  SKTR|H016|event|n=<n> ship=<ref> prev=<ref>       (each Actor.OnHomeShipSet on the player)
  SKTR|H016|menu|name=MessageBoxMenu opening=<bool> n=<n>
  SKTR|H016|cleanup|tag=<tag> removed=<bool> disabled=<bool>
  SKTR|H016|restore|home0=<none|ref> try=<bool> is_home=<bool>
  SKTR|DONE|H016|ships=<n> events=<n> menus=<n>
then, with QuitWhenDone, Debug.QuitGame (WP-205 P2). Nothing is saved.}

Int Property AvMantisId = 360275 Auto Const
{057F53:Starfield.esm AVIF MS04_MantisShip_PartCount}
Int Property AvMaxSpeedId = 2591112 Auto Const
{278988:Starfield.esm AVIF SpaceshipEnginePartMaxForwardSpeed}
Int Property AvModuleId = 4624 Auto Const
{001210 own AVIF SkTr_Proto016_ModuleAV (added by the ship tool)}
Int Property AvRegId = 808369 Auto Const
{0C55B1:Starfield.esm AVIF SpaceshipRegistration}
Int Property CndfMantisId = 360276 Auto Const
{057F54:Starfield.esm CNDF MS04_Player_MantisCheck}
Float Property EventTimeout = 20.0 Auto Const
Int Property LandingMarkerId = 144901 Auto Const
{023605:Starfield.esm REFR NewAtlantisShipLandingMarker; a ship spawned on the ground needs a ship landing marker (ObjectReference.psc:844), and only while no enabled ship stands on it (bor b22)}
String Property LogName = "SkTr_Harness016" Auto Const
String Property OwnPlugin = "SkTr_Proto_WP016.esm" Auto Const
Bool Property QuitWhenDone = True Auto Const
Float Property ReadyTimeout = 300.0 Auto Const
Float Property SampleSeconds = 6.0 Auto Const
Float Property SampleStep = 0.5 Auto Const
Float Property SettleSeconds = 10.0 Auto Const
Int Property ShipCamulusId = 345361 Auto Const
{054511:Starfield.esm GBFM SE_ZW15LegendaryEclipticShipBuilt_Template (a vanilla ship that is not the Mantis)}
Int Property ShipModAvId = 4628 Auto Const
{001214 own GBFM SkTr_Proto016_ShipModAV}
Int Property ShipModMantisId = 4629 Auto Const
{001215 own GBFM SkTr_Proto016_ShipModMantis}
Int Property ShipPlainId = 4627 Auto Const
{001213 own GBFM SkTr_Proto016_ShipPlain}
Int Property ShipRazorId = 183404 Auto Const
{02CC6C:Starfield.esm GBFM MantisShip_Template (the Razorleaf)}
Float Property SpawnTimeout = 30.0 Auto Const
Float Property TakeoffSeconds = 12.0 Auto Const
String Property VanillaPlugin = "Starfield.esm" Auto Const

Bool bRan = False
Int iEvents = 0
Int iMenus = 0
Bool bMenuOpen = False
SpaceshipReference evShip
SpaceshipReference evPrev
Actor player
ActorValue avMantis
ActorValue avModule
ActorValue avReg
ActorValue avMaxSpeed
ConditionForm cndMantis
Form razorBase

Function Line(String s)
	Debug.TraceUser(LogName, s)
	Debug.Trace("SkTr_Proto016_Harness " + s)
EndFunction

Event OnQuestInit()
	Debug.OpenUserLog(LogName)
	player = Game.GetPlayer()
	RegisterForRemoteEvent(player, "OnHomeShipSet")
	RegisterForMenuOpenCloseEvent("MessageBoxMenu")
	Run()
EndEvent

Event Actor.OnHomeShipSet(Actor akSource, SpaceshipReference akShip, SpaceshipReference akPrevious)
	iEvents += 1
	evShip = akShip
	evPrev = akPrevious
	Line("SKTR|H016|event|n=" + iEvents + " ship=" + akShip + " prev=" + akPrevious)
EndEvent

; a vanilla message box (for example SQ_PlayerShip's new-home-ship tutorial, SQ_PlayerShipScript.psc:861-863 and its
; stage 10 fragment) pauses the game: every wait here is WaitMenuPause so the run goes on, and each box is logged so a
; speed sample taken while the game was paused is not read as "still"
Event OnMenuOpenCloseEvent(String asMenuName, Bool abOpening)
	If abOpening
		iMenus += 1
	EndIf
	bMenuOpen = abOpening
	Line("SKTR|H016|menu|name=" + asMenuName + " opening=" + abOpening + " n=" + iMenus)
EndEvent

Form Function Get(Int aiId, String asPlugin)
	Return Game.GetFormFromFile(aiId, asPlugin)
EndFunction

Function Run()
	If bRan
		Return
	EndIf
	bRan = True
	Line("SKTR|H016|START when=start")
	Float waited = 0.0
	While !player.Is3DLoaded() && waited < ReadyTimeout
		Utility.WaitMenuPause(0.5)
		waited += 0.5
	EndWhile
	Line("SKTR|H016|ready|p3d=" + player.Is3DLoaded() + " waited=" + waited)
	Utility.WaitMenuPause(SettleSeconds)

	avMantis = Get(AvMantisId, VanillaPlugin) as ActorValue
	avReg = Get(AvRegId, VanillaPlugin) as ActorValue
	avMaxSpeed = Get(AvMaxSpeedId, VanillaPlugin) as ActorValue
	avModule = Get(AvModuleId, OwnPlugin) as ActorValue
	cndMantis = Get(CndfMantisId, VanillaPlugin) as ConditionForm
	razorBase = Get(ShipRazorId, VanillaPlugin)
	Form[] bases = new Form[5]
	String[] tags = new String[5]
	bases[0] = razorBase
	tags[0] = "vRazor"
	bases[1] = Get(ShipCamulusId, VanillaPlugin)
	tags[1] = "vCamulus"
	bases[2] = Get(ShipPlainId, OwnPlugin)
	tags[2] = "cPlain"
	bases[3] = Get(ShipModAvId, OwnPlugin)
	tags[3] = "cModAV"
	bases[4] = Get(ShipModMantisId, OwnPlugin)
	tags[4] = "cModMantis"
	String missing = ""
	Int resolved = 0
	If avMantis
		resolved += 1
	Else
		missing += "avMantis,"
	EndIf
	If avReg
		resolved += 1
	Else
		missing += "avReg,"
	EndIf
	If avMaxSpeed
		resolved += 1
	Else
		missing += "avMaxSpeed,"
	EndIf
	If avModule
		resolved += 1
	Else
		missing += "avModule,"
	EndIf
	If cndMantis
		resolved += 1
	Else
		missing += "cndMantis,"
	EndIf
	Int b = 0
	While b < bases.Length
		If bases[b]
			resolved += 1
		Else
			missing += tags[b] + ","
		EndIf
		b += 1
	EndWhile
	Line("SKTR|H016|forms|resolved=" + resolved + " of=10 missing=" + missing)

	SpaceshipReference home0 = Game.GetPlayerHomeSpaceShip()
	SpaceshipReference[] owned0 = Game.GetPlayerOwnedShips()
	Int ownedCount = 0
	If owned0
		ownedCount = owned0.Length
	EndIf
	Line("SKTR|H016|home0|ship=" + home0 + " owned=" + ownedCount)

	MuteTutorial()
	SpaceshipReference prior = None
	String priorTag = ""
	Int ships = 0
	Int i = 0
	While i < bases.Length
		SpaceshipReference ship = None
		If bases[i]
			ship = Spawn(bases[i], tags[i], prior)
		Else
			Line("SKTR|H016|spawn|tag=" + tags[i] + " ok=False base_same=False p3d=False waited=0.0")
		EndIf
		If ship
			ships += 1
			Read(tags[i], ship, False)
			MakeHome(tags[i], ship)
			Registration(tags[i], ship)
			If i == 0
				Power(tags[i], ship)
				Speed(tags[i], ship, " phase=landed samples=", SampleSeconds)
			EndIf
			If i == 1
				; fact only (the judge reads fly): the same take-off on a vanilla ship, before any copied ship is tried
				Speed(tags[i], ship, " phase=landed samples=", SampleSeconds)
				ship.TakeOff()
				Speed(tags[i], ship, " phase=takeoff samples=", TakeoffSeconds)
				Power(tags[i], ship)
			EndIf
		EndIf
		If ship
			If prior
				Cleanup(priorTag, prior)
			EndIf
			prior = ship
			priorTag = tags[i]
		EndIf
		i += 1
	EndWhile

	; the moving case: a plain copy, not owned, told to take off
	If bases[2]
		SpaceshipReference fly = Spawn(bases[2], "fly", prior)
		If fly
			Speed("fly", fly, " phase=landed samples=", SampleSeconds)
			fly.TakeOff()
			Speed("fly", fly, " phase=takeoff samples=", TakeoffSeconds)
			Power("fly", fly)
			fly.Disable()
			fly.Delete()
			Line("SKTR|H016|cleanup|tag=fly removed=True disabled=" + fly.IsDisabled())
			fly = None
		EndIf
	EndIf

	If home0
		Int ev0 = iEvents
		Bool ok = Game.TrySetPlayerHomeSpaceShip(home0)
		WaitEvent(ev0)
		Line("SKTR|H016|restore|home0=" + home0 + " try=" + ok + " is_home=" + (Game.GetPlayerHomeSpaceShip() == home0))
		If prior
			Cleanup(priorTag, prior)
			prior = None
		EndIf
	Else
		Line("SKTR|H016|restore|home0=none try=False is_home=False kept=" + priorTag)
	EndIf
	prior = None
	Line("SKTR|DONE|H016|ships=" + ships + " events=" + iEvents + " menus=" + iMenus)
	If QuitWhenDone
		Utility.WaitMenuPause(3.0)
		Debug.QuitGame()
	EndIf
EndFunction

; SQ_PlayerShip opens a message box on the first home-ship switch that has a previous ship (SQ_PlayerShipScript.psc:863-866;
; seen on bor b22, try 3). An unattended run cannot close it, so the quest is stopped for this unsaved session; the engine
; event itself still reaches this script (try 4).
Function MuteTutorial()
	SQ_PlayerShipScript sq = Get(95394, VanillaPlugin) as SQ_PlayerShipScript ; 0174A2 QUST SQ_PlayerShip
	If sq
		sq.Stop()
	EndIf
	Line("SKTR|H016|mute|sq=" + (sq != None))
EndFunction

SpaceshipReference Function Spawn(Form akBase, String asTag, SpaceshipReference akParked)
	SpaceshipReference s = None
	ObjectReference marker = Get(LandingMarkerId, VanillaPlugin) as ObjectReference
	; free the pad: the ship before it is only disabled here (still owned and home, so the switch has a previous ship)
	If akParked
		akParked.Disable()
		Utility.WaitMenuPause(3.0)
	EndIf
	If marker
		s = marker.PlaceShipAtMeOffset(akBase, 0.0, 0.0, 0.0, 4, False, False, False, True, None, None, True)
	EndIf
	Float waited = 0.0
	If s
		While !s.Is3DLoaded() && waited < SpawnTimeout
			Utility.WaitMenuPause(0.5)
			waited += 0.5
		EndWhile
		Utility.WaitMenuPause(2.0)
		Line("SKTR|H016|spawn|tag=" + asTag + " ok=True base_same=" + (s.GetBaseObject() == akBase) + " p3d=" + s.Is3DLoaded() + " waited=" + waited)
	Else
		Line("SKTR|H016|spawn|tag=" + asTag + " ok=False base_same=False p3d=False waited=0.0")
	EndIf
	Return s
EndFunction

Float Function Val(SpaceshipReference akShip, ActorValue akAv)
	If akAv
		Return akShip.GetValue(akAv)
	EndIf
	Return -1.0
EndFunction

; the game folds a whole string literal to the case it met first ("ref" is logged as "Ref"), so via= and phase= are
; written inside longer literals
Function Read(String asTag, SpaceshipReference akShip, Bool abHome)
	String via = " via=ref mantis="
	If abHome
		via = " via=home mantis="
	EndIf
	Line("SKTR|H016|read|tag=" + asTag + via + Val(akShip, avMantis) + " modav=" + Val(akShip, avModule) + " reg=" + Val(akShip, avReg) + " maxspeed=" + Val(akShip, avMaxSpeed) + " weapons=" + akShip.GetPartCount(0) + " engines=" + akShip.GetPartCount(1) + " shields=" + akShip.GetPartCount(2) + " grav=" + akShip.GetPartCount(3) + " reactors=" + akShip.GetPartCount(4) + " razor_base=" + (akShip.GetBaseObject() == razorBase))
EndFunction

Float Function WaitEvent(Int aiBefore)
	Float waited = 0.0
	While iEvents == aiBefore && waited < EventTimeout
		Utility.WaitMenuPause(0.5)
		waited += 0.5
	EndWhile
	Return waited
EndFunction

Function MakeHome(String asTag, SpaceshipReference akShip)
	SpaceshipReference prev = Game.GetPlayerHomeSpaceShip()
	Int ev0 = iEvents
	Game.AddPlayerOwnedShip(akShip)
	Bool owned = Game.IsPlayerSpaceshipOwner(akShip)
	Bool ok = Game.TrySetPlayerHomeSpaceShip(akShip)
	Float waited = WaitEvent(ev0)
	SpaceshipReference home = Game.GetPlayerHomeSpaceShip()
	Bool fired = iEvents > ev0
	Line("SKTR|H016|home|tag=" + asTag + " owned=" + owned + " try=" + ok + " is_home=" + (home == akShip) + " event=" + fired + " ev_ship=" + (fired && evShip == akShip) + " ev_prev=" + (fired && evPrev == prev) + " prev_none=" + (prev == None) + " poll_changed=" + (home != prev) + " waited=" + waited)
	If home
		Read(asTag, home, True)
	EndIf
	Bool viaNone = False
	Bool viaPlayer = False
	If cndMantis
		viaNone = cndMantis.IsTrue(None, None)
		viaPlayer = cndMantis.IsTrue(player, None)
	EndIf
	Line("SKTR|H016|cndf|tag=" + asTag + " none=" + viaNone + " player=" + viaPlayer)
EndFunction

Function Registration(String asTag, SpaceshipReference akShip)
	If !avReg
		Return
	EndIf
	Float before = akShip.GetValue(avReg)
	akShip.SetValue(avReg, 1.0)
	Float after = akShip.GetValue(avReg)
	akShip.SetValue(avReg, before)
	Line("SKTR|H016|reg|tag=" + asTag + " before=" + before + " after=" + after + " restored=" + akShip.GetValue(avReg))
EndFunction

Function Power(String asTag, SpaceshipReference akShip)
	Int n = akShip.GetPartCount(1)
	String powers = ""
	Int k = 0
	While k < n && k < 8
		powers += akShip.GetPartPower(1, k) + ","
		k += 1
	EndWhile
	Int set0 = -1
	Int restored = -1
	If n > 0
		Int p0 = akShip.GetPartPower(1, 0)
		akShip.SetPartPower(1, 0, 0)
		Utility.WaitMenuPause(1.0)
		set0 = akShip.GetPartPower(1, 0)
		akShip.SetPartPower(1, 0, p0)
		Utility.WaitMenuPause(1.0)
		restored = akShip.GetPartPower(1, 0)
		; fact only (no gate reads it): a parked ship's engine rests at 0, so also show a value above 0 being set and read
		akShip.SetPartPower(1, 0, 2)
		Utility.WaitMenuPause(1.0)
		Int set2 = akShip.GetPartPower(1, 0)
		akShip.SetPartPower(1, 0, p0)
		Utility.WaitMenuPause(1.0)
		Line("SKTR|H016|powerup|tag=" + asTag + " set2=" + set2 + " back=" + akShip.GetPartPower(1, 0))
	EndIf
	Line("SKTR|H016|power|tag=" + asTag + " engines=" + n + " p=" + powers + " set0=" + set0 + " restored=" + restored)
EndFunction

; speed from the position: the largest and the mean distance per second between samples SampleStep apart
Function Speed(String asTag, SpaceshipReference akShip, String asPhase, Float afSeconds)
	Int menus0 = iMenus
	Bool paused = bMenuOpen
	Float x0 = akShip.GetPositionX()
	Float y0 = akShip.GetPositionY()
	Float z0 = akShip.GetPositionZ()
	Float xs = x0
	Float ys = y0
	Float zs = z0
	Float maxV = 0.0
	Float sumV = 0.0
	Int n = 0
	Float t = 0.0
	While t < afSeconds
		Utility.WaitMenuPause(SampleStep)
		t += SampleStep
		If bMenuOpen
			paused = True
		EndIf
		Float x1 = akShip.GetPositionX()
		Float y1 = akShip.GetPositionY()
		Float z1 = akShip.GetPositionZ()
		Float d = Math.Sqrt((x1 - x0) * (x1 - x0) + (y1 - y0) * (y1 - y0) + (z1 - z0) * (z1 - z0))
		Float v = d / SampleStep
		If v > maxV
			maxV = v
		EndIf
		sumV += v
		n += 1
		x0 = x1
		y0 = y1
		z0 = z1
	EndWhile
	Float mean = 0.0
	If n > 0
		mean = sumV / n
	EndIf
	Float moved = Math.Sqrt((x0 - xs) * (x0 - xs) + (y0 - ys) * (y0 - ys) + (z0 - zs) * (z0 - zs))
	Line("SKTR|H016|speed|tag=" + asTag + asPhase + n + " max=" + maxV + " mean=" + mean + " moved=" + moved + " landed_after=" + akShip.IsLanded() + " paused=" + (paused || iMenus != menus0))
EndFunction

Function Cleanup(String asTag, SpaceshipReference akShip)
	Bool removed = Game.RemovePlayerOwnedShip(akShip)
	akShip.Disable()
	akShip.Delete()
	Line("SKTR|H016|cleanup|tag=" + asTag + " removed=" + removed + " disabled=" + akShip.IsDisabled())
EndFunction
