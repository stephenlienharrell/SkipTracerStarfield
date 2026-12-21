ScriptName SkTr_Proto011_Auto extends Quest
{Dev-only test driver of WP-011 session S1 (gate G-10, tracker device terminal; leaf-wp-011.2). Never shipped: it lives
in tests/gates/WP-011/bor/scripts/ and its quest is in the dev-only plugin SkTr_Proto_WP011_Auto.esm, enabled only for
session S1 (a coc start in New Atlantis, the city). It finds the device quest of SkTr_Proto_WP011.esm at run time
(Game.GetFormFromFile with the local FormID from that plugin's lock, so this plugin has no master but Starfield.esm)
and drives it. Vanilla script types only.

Phases (each step logs facts; tools/gates/wp-011/check-session.mjs decides):
  P0 probe (city, on foot): for each terminal (copy, bare) and way (inplace, moveto), open directly (no item); when
     open, hold it ShotSeconds for a window capture (the runner captures on the shot line), then try the close
     probes in order (disable, movehome, reactivate) until one closes; the first that closes is that terminal's
     closer. A terminal that opens and that no probe closes ends the session (the menu cannot be left by script:
     session D does the open/close work by hand);
  P1 city on foot: the aid item, the weapon item and the direct route, each with the first terminal/way that opened
     in P0 (the "best" pair) and with every other pair that opened;
  P2 combat (city): a hostile vanilla NPC (CombatBase), unarmed, placed 8 m from the player (distances are metres,
     bor b22), the player's health raised for the scenario (combat is the state under test, not damage; a ghosted
     player is no combat target, bor b22 WP-018 try 1); combat is ordered until the player is in combat (at most
     15 s); aid, weapon and direct;
  P3 cycles (city): Cycles open/close cycles through the aid item with the best pair and its closer;
  P4 zero-g: the player moved to the device plugin's zero-g cell, gravity scale 0 on that cell; aid, weapon, direct;
  P5 captured: the player moved to the capture cell, all gear to a locker actor, the two device items given back,
     a controls layer (movement, fighting, activate, VATS, running off; menus and favourites left on, the
     condition for reaching the device while captured); aid, weapon, direct; then everything restored;
  then SKTR|DONE|H011|... and, with QuitWhenDone, Debug.QuitGame.
Lines (user log LogName, shared with the device quest; and the Papyrus log):
  SKTR|H011|START when=<start>
  SKTR|H011|ready|p3d=<bool> waited=<s> device=<bool>
  SKTR|H011|phase|name=<P0..P5> ...
  SKTR|H011|shot|name=<name> seq=<n>
  SKTR|H011|result|scenario=<s> route=<r> term=<t> method=<m> opened=<bool> closed=<bool|na> closer=<how|none>
  SKTR|H011|best|term=<t> method=<m> closer=<how>      SKTR|H011|noclose|term=<t> method=<m>
  SKTR|H011|cycle|n=<i> opened=<bool> closed=<bool>
  SKTR|H011|scene|name=<combat|zerog|captured> ...facts...
  SKTR|DONE|H011|opens=<n> closes=<n> results=<n> cycles=<ok>/<n> stuck=<bool>}

Int Property Cycles = 50 Auto Const
{open/close cycles of P3 (WP-011 acceptance: 50)}
ActorBase Property CombatBase Auto Const
{a hostile vanilla NPC: LvlCrimsonFleet_Recruit_Aggro 15E25F:Starfield.esm (plugin/records/wp044-grunts.yaml)}
String Property DevicePlugin = "SkTr_Proto_WP011.esm" Auto Const
Int Property DeviceQuestId Auto Const
{local FormID of SkTr_P011_Device in tests/gates/WP-011/bor/proto/formids.lock.json (check-harness.mjs compares)}
String Property LogName = "SkTr_Harness011" Auto Const
Bool Property QuitWhenDone = True Auto Const
Float Property ReadyTimeout = 300.0 Auto Const
Float Property SettleSeconds = 10.0 Auto Const
Float Property ShotSeconds = 3.0 Auto Const
{seconds an open terminal is held in P0 so the runner's window capture sees it}

Int Property CLOSE_FIRST = 1 AutoReadOnly
Int Property CLOSE_LAST = 3 AutoReadOnly

SkTr_Proto011_Device dev = None
Bool bRan = False
Int iResults = 0
Bool bStuck = False
; best pair (the first that opened in P0) and the closer per terminal (0 = none found)
Int iBestTerm = -1
Int iBestWay = -1
Int iCloserCopy = 0
Int iCloserBare = 0
Bool[] bOpened

Function Line(String s)
	Debug.TraceUser(LogName, s)
	Debug.Trace("SkTr_Proto011_Auto " + s)
EndFunction

Event OnQuestInit()
	Debug.OpenUserLog(LogName)
	Run("start")
EndEvent

Function Run(String asWhen)
	If bRan
		Return
	EndIf
	bRan = True
	Line("SKTR|H011|START when=" + asWhen)
	Actor p = Game.GetPlayer()
	Float waited = 0.0
	While !p.Is3DLoaded() && waited < ReadyTimeout
		Utility.Wait(0.5)
		waited += 0.5
	EndWhile
	Utility.Wait(SettleSeconds)
	dev = Game.GetFormFromFile(DeviceQuestId, DevicePlugin) as SkTr_Proto011_Device
	Line("SKTR|H011|ready|p3d=" + p.Is3DLoaded() + " waited=" + waited + " device=" + (dev != None))
	If dev == None
		Finish(0)
		Return
	EndIf
	dev.BeginAuto()
	bOpened = new Bool[4]
	Probe()
	If !bStuck && iBestTerm >= 0
		City()
		Combat()
		Int ok = CycleAll()
		ZeroG()
		Captured()
		dev.EndAuto()
		Finish(ok)
		Return
	EndIf
	dev.EndAuto()
	Finish(0)
EndFunction

Function Finish(Int aiCyclesOk)
	Int opens = 0
	Int closes = 0
	If dev != None
		opens = dev.Opens()
		closes = dev.Closes()
	EndIf
	Line("SKTR|DONE|H011|opens=" + opens + " closes=" + closes + " results=" + iResults + " cycles=" + aiCyclesOk + "/" + Cycles + " stuck=" + bStuck)
	If QuitWhenDone
		Utility.Wait(2.0)
		Debug.QuitGame()
	EndIf
EndFunction

String Function TermName(Int aiTerm)
	If aiTerm == 1
		Return "bare"
	EndIf
	Return "copy"
EndFunction

String Function WayName(Int aiWay)
	If aiWay == 1
		Return "moveto"
	EndIf
	Return "inplace"
EndFunction

String Function CloserName(Int aiHow)
	If aiHow == 1
		Return "disable"
	ElseIf aiHow == 2
		Return "movehome"
	ElseIf aiHow == 3
		Return "reactivate"
	EndIf
	Return "none"
EndFunction

Int Function CloserOf(Int aiTerm)
	If aiTerm == 1
		Return iCloserBare
	EndIf
	Return iCloserCopy
EndFunction

; ---------------------------------------------------------------- P0: which pair opens, which probe closes

Function Probe()
	Line("SKTR|H011|phase|name=P0")
	Int term = 0
	While term < 2 && !bStuck
		Int way = 0
		While way < 2 && !bStuck
			dev.Request(term, way, "probe")
			Bool opened = dev.OpenDirect(term, way)
			Int closer = 0
			If opened
				bOpened[term * 2 + way] = True
				If iBestTerm < 0
					iBestTerm = term
					iBestWay = way
				EndIf
				Shot("probe-" + TermName(term) + "-" + WayName(way))
				closer = CloseAny(term)
				If closer == 0
					bStuck = True
					Line("SKTR|H011|noclose|term=" + TermName(term) + " method=" + WayName(way))
				EndIf
			EndIf
			Result("probe", "direct", term, way, opened, closer)
			way += 1
		EndWhile
		term += 1
	EndWhile
	If iBestTerm >= 0
		Line("SKTR|H011|best|term=" + TermName(iBestTerm) + " method=" + WayName(iBestWay) + " closer=" + CloserName(CloserOf(iBestTerm)))
	Else
		Line("SKTR|H011|best|term=none method=none closer=none")
	EndIf
EndFunction

; The close probes in order; the first that closes is kept as the terminal's closer. 0 = none closed.
Int Function CloseAny(Int aiTerm)
	Int known = CloserOf(aiTerm)
	If known > 0
		If dev.TryClose(known, dev.OpenSeq())
			Return known
		EndIf
	EndIf
	Int how = CLOSE_FIRST
	While how <= CLOSE_LAST
		If how != known && dev.TryClose(how, dev.OpenSeq())
			If aiTerm == 1
				iCloserBare = how
			Else
				iCloserCopy = how
			EndIf
			Return how
		EndIf
		how += 1
	EndWhile
	Return 0
EndFunction

Function Shot(String asName)
	Line("SKTR|H011|shot|name=" + asName + " seq=" + dev.OpenSeq())
	Utility.WaitMenuPause(ShotSeconds)
EndFunction

Function Result(String asScenario, String asRoute, Int aiTerm, Int aiWay, Bool abOpened, Int aiCloser)
	iResults += 1
	String closed = "na"
	If abOpened
		closed = "" + (aiCloser > 0)
	EndIf
	Line("SKTR|H011|result|scenario=" + asScenario + " route=" + asRoute + " term=" + TermName(aiTerm) + " method=" + WayName(aiWay) + " opened=" + abOpened + " closed=" + closed + " closer=" + CloserName(aiCloser))
EndFunction

; ---------------------------------------------------------------- one open by a route, then the close

; Route: "item_aid", "item_weapon" (EquipItem: the device quest opens on OnItemEquipped) or "direct".
Bool Function OpenBy(String asScenario, String asRoute, Int aiTerm, Int aiWay, Bool abShot)
	If bStuck
		Return False
	EndIf
	dev.Request(aiTerm, aiWay, asScenario)
	Bool opened = False
	If asRoute == "direct"
		opened = dev.OpenDirect(aiTerm, aiWay)
	Else
		Int before = dev.EquipSeq()
		Form item = dev.AidItem()
		If asRoute == "item_weapon"
			item = dev.WeaponItem()
		EndIf
		Game.GetPlayer().EquipItem(item, False, True)
		Float waited = 0.0
		While dev.HandledSeq() <= before && waited < 8.0
			Utility.WaitMenuPause(0.25)
			waited += 0.25
		EndWhile
		If dev.HandledSeq() > before
			opened = dev.LastOpen()
		Else
			Line("SKTR|H011|noequip|scenario=" + asScenario + " route=" + asRoute + " waited=" + waited)
		EndIf
	EndIf
	Int closer = 0
	If opened
		If abShot
			Shot(asScenario + "-" + asRoute)
		EndIf
		closer = CloseAny(aiTerm)
		If closer == 0
			bStuck = True
			Line("SKTR|H011|noclose|term=" + TermName(aiTerm) + " method=" + WayName(aiWay))
		EndIf
	EndIf
	Result(asScenario, asRoute, aiTerm, aiWay, opened, closer)
	Return opened
EndFunction

; Aid, weapon and direct with the best pair (shots for the item routes), then the direct route with every other pair
; that opened in P0 when abAllPairs.
Function ThreeRoutes(String asScenario, Bool abAllPairs)
	OpenBy(asScenario, "item_aid", iBestTerm, iBestWay, True)
	OpenBy(asScenario, "item_weapon", iBestTerm, iBestWay, True)
	OpenBy(asScenario, "direct", iBestTerm, iBestWay, False)
	If abAllPairs
		Int k = 0
		While k < 4
			Int term = k / 2
			Int way = k % 2
			If bOpened[k] && !(term == iBestTerm && way == iBestWay)
				OpenBy(asScenario, "item_aid", term, way, False)
			EndIf
			k += 1
		EndWhile
	EndIf
EndFunction

; ---------------------------------------------------------------- P1 .. P5

Function City()
	Line("SKTR|H011|phase|name=P1 scenario=city")
	ThreeRoutes("city", True)
EndFunction

Function Combat()
	If bStuck
		Return
	EndIf
	Actor p = Game.GetPlayer()
	Line("SKTR|H011|phase|name=P2 scenario=combat")
	ActorValue hp = Game.GetHealthAV()
	p.ModValue(hp, 100000.0)
	Actor enemy = p.PlaceActorAtMe(CombatBase, 4, None, False, False, True, None, True)
	Float waited = 0.0
	If enemy != None
		enemy.RemoveAllItems()
		enemy.MoveTo(p, 8.0, 0.0, 0.0, True, False)
		enemy.SetValue(Game.GetAggressionAV(), 2.0)
		While !p.IsInCombat() && waited < 15.0
			enemy.StartCombat(p, True)
			Utility.Wait(1.0)
			waited += 1.0
		EndWhile
	EndIf
	Line("SKTR|H011|scene|name=combat enemy=" + (enemy != None) + " playerCombat=" + p.IsInCombat() + " waited=" + waited)
	ThreeRoutes("combat", False)
	Line("SKTR|H011|scene|name=combat-end playerCombat=" + p.IsInCombat())
	If enemy != None
		enemy.Disable(False)
		enemy.Delete()
	EndIf
	p.ModValue(hp, -100000.0)
	p.RestoreValue(hp, 100000.0)
	Utility.Wait(3.0)
EndFunction

Int Function CycleAll()
	If bStuck
		Return 0
	EndIf
	Line("SKTR|H011|phase|name=P3 scenario=cycles n=" + Cycles)
	Int ok = 0
	Int i = 1
	While i <= Cycles && !bStuck
		Bool opened = OpenBy("cycles", "item_aid", iBestTerm, iBestWay, False)
		Line("SKTR|H011|cycle|n=" + i + " opened=" + opened + " closed=" + (opened && !bStuck))
		If opened && !bStuck
			ok += 1
		EndIf
		i += 1
	EndWhile
	Return ok
EndFunction

Function ZeroG()
	If bStuck
		Return
	EndIf
	Actor p = Game.GetPlayer()
	Line("SKTR|H011|phase|name=P4 scenario=zerog")
	p.MoveTo(dev.ZeroGPoint(), 0.0, 0.0, 0.0, True, False)
	Utility.Wait(5.0)
	Cell c = dev.ZeroGCellOf()
	c.SetGravityScale(0.0)
	Utility.Wait(2.0)
	Line("SKTR|H011|scene|name=zerog cell=" + (p.GetParentCell() == c) + " gravity=" + p.GetGravityScale())
	ThreeRoutes("zerog", False)
	c.SetGravityScale(1.0)
EndFunction

Function Captured()
	If bStuck
		Return
	EndIf
	Actor p = Game.GetPlayer()
	Line("SKTR|H011|phase|name=P5 scenario=captured")
	p.MoveTo(dev.HoldPoint(), 0.0, 0.0, 0.0, True, False)
	Utility.Wait(5.0)
	Actor locker = dev.StoreGear()
	InputEnableLayer layer = InputEnableLayer.Create()
	; movement, fighting, sneaking off; menus on, activate off, VATS off, favourites on, running off
	layer.DisablePlayerControls(True, True, False, False, True, False, True, False, True, False, True)
	Utility.Wait(1.0)
	Int others = p.GetItemCount(None) - p.GetItemCount(dev.WeaponItem()) - p.GetItemCount(dev.AidItem())
	Line("SKTR|H011|scene|name=captured locker=" + (locker != None) + " devices=" + (p.GetItemCount(dev.WeaponItem()) + p.GetItemCount(dev.AidItem())) + " otherItems=" + others + " controls=" + p.GetPlayerControls())
	ThreeRoutes("captured", False)
	layer.EnablePlayerControls()
	layer.Delete()
	layer = None
	dev.ReturnGear(locker)
	Line("SKTR|H011|scene|name=captured-end items=" + p.GetItemCount(None) + " controls=" + p.GetPlayerControls())
EndFunction
