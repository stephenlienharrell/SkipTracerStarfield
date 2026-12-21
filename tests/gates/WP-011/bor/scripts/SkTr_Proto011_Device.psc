ScriptName SkTr_Proto011_Device extends Quest
{Dev-only device quest of the WP-011 test plugin SkTr_Proto_WP011.esm (gate G-10, tracker device terminal;
leaf-wp-011.2). Never shipped: it lives in tests/gates/WP-011/bor/scripts/, not scripts/Source/, so tools/build.ps1
never compiles or packs it. Vanilla script types only.

What it does:
  - on its first start it gives the player both device items (a weapon-type and an aid-type copy of vanilla items)
    and registers for: the player's OnItemEquipped (remote), OnTerminalMenuItemRun on both placed terminals (remote),
    OnTerminalMenuEnter on its four menus (remote) and OnMenuOpenCloseEvent for the candidate menu names below;
  - using a device item (favourites hotkey, inventory, or the harness's EquipItem) opens the terminal: it rebuilds
    the dynamic content on the chosen terminal ref (40 dynamic entries on the home page, 2 pages of 20, dynamic body
    texts on the home and dossier pages, two text replacement labels), then activates the ref for the player;
  - two terminal bases (Copy: a copy of a vanilla desk terminal, Bare: no model) and two ways (inplace: the ref
    stays in its own unloaded cell; moveto: the ref is moved to the player first and back after) are tried;
  - whether a menu is open is measured, not guessed: a 0.25 s Papyrus timer does not run while a menu is open
    (handbook, WP-006 b11), so MenuModeNow() starts one and waits 1 s with Utility.WaitMenuPause (which runs in menu
    mode); the terminal's own OnTerminalMenuEnter is logged as a second, independent sign;
  - auto mode (set by the WP-011 harness, plugin SkTr_Proto_WP011_Auto.esm): the harness names the terminal, the
    way and the scenario, uses an item, reads the result and closes the menu by one of the close probes;
    person mode (session D, no harness): the device tries the four combinations in a fixed order until one opens,
    then watches for the close; menu item 9 "End test session" ends session D after the terminal closes; menu item
    8 makes the vanilla Frontier the home ship after the close (a coc start owns no ship; see GiveShip).
It only logs facts; tools/gates/wp-011/check-session.mjs and check-partd.mjs decide. A failing check's word is never
printed (tools/pc/sktr_game.py treats it as a harness failure). Lines (user log LogName and the Papyrus log):
  SKTR|H011|init|weapon=<n> aid=<n>
  SKTR|H011|equip|seq=<n> base=<weapon|aid> auto=<bool>
  SKTR|H011|built|seq=<n> term=<copy|bare> entries=<n> page1=<n> page2=<n> bodies=<n> ms=<n>
  SKTR|H011|open|seq=<n> route=<r> scenario=<s> term=<t> method=<inplace|moveto> act=<bool> menu=<bool> entered=<bool>
       checks=<1-4> ms=<n> termLoaded=<bool> sameCell=<bool> interior=<bool> combat=<bool> gravity=<f> controls=<bool> space=<bool>
       pilot=<bool> ship=<none|home|other> devices=<n>
  SKTR|H011|enter|seq=<n> menu=<home|page1|page2|dossier|other> term=<copy|bare|other>
  SKTR|H011|menuevent|name=<menu name> opening=<bool>
  SKTR|H011|itemrun|id=<n> menu=<m> term=<t>
  SKTR|H011|close|seq=<n> how=<disable|movehome|reactivate|person> closed=<bool> ms=<n>
  SKTR|H011|ship|given=<bool> waited=<s> ship=<ref>  (session D: menu item 8 "Setup: give me the Frontier")
  SKTR|DONE|H011D|opens=<n> closes=<n>        (session D only, after "End test session" and the close)}

Form Property DeviceAid Auto Const
{SkTr_P011_Device_Aid: the aid-type device (ALCH copy); consumed on use, so it is given back}
Form Property DeviceWeapon Auto Const
{SkTr_P011_Device_Weapon: the weapon-type device (WEAP copy); unequipped again after the terminal closes}
Int Property EntryCount = 40 Auto Const
{dynamic entries on the home page (WP-011 acceptance: 40, final audit RT-29)}
Faction Property F00 Auto Const
Faction Property F01 Auto Const
Faction Property F02 Auto Const
Faction Property F03 Auto Const
Faction Property F04 Auto Const
Faction Property F05 Auto Const
Faction Property F06 Auto Const
Faction Property F07 Auto Const
Faction Property F08 Auto Const
Faction Property F09 Auto Const
GlobalVariable Property GHours Auto Const
GlobalVariable Property GNum Auto Const
ObjectReference Property HoldMarker Auto Const
Int Property HomeShipQuestId = 95394 Auto Const
{local FormID of the vanilla quest SQ_PlayerShip in Starfield.esm: QUST 000174A2 = 95394 (WP-005, WP-006)}
ActorBase Property LockerBase Auto Const
ObjectReference Property LockerMarker Auto Const
String Property LogName = "SkTr_Harness011" Auto Const
TerminalMenu Property MenuDossier Auto Const
TerminalMenu Property MenuHome Auto Const
TerminalMenu Property MenuPage1 Auto Const
TerminalMenu Property MenuPage2 Auto Const
Int Property PageSize = 20 Auto Const
ObjectReference Property TermBareRef Auto Const
ObjectReference Property TermCopyRef Auto Const
ObjectReference Property TermHome Auto Const
{an XMarker beside the terminals in their own cell: where a moved terminal goes back to}
Cell Property ZeroGCell Auto Const
ObjectReference Property ZeroGMarker Auto Const

Int Property TERM_COPY = 0 AutoReadOnly
Int Property TERM_BARE = 1 AutoReadOnly
Int Property WAY_INPLACE = 0 AutoReadOnly
Int Property WAY_MOVETO = 1 AutoReadOnly
Int Property CLOSE_DISABLE = 1 AutoReadOnly
Int Property CLOSE_MOVEHOME = 2 AutoReadOnly
Int Property CLOSE_REACTIVATE = 3 AutoReadOnly
Int Property TIMER_PROBE = 11 AutoReadOnly
Int Property ITEM_END = 9 AutoReadOnly
Int Property ITEM_SHIP = 8 AutoReadOnly

; auto mode: set by the harness
Bool bAuto = False
Int iReqTerm = 0
Int iReqWay = 0
String sScenario = "person"
; results the harness reads after it used an item
Int iEquipSeq = 0
Int iHandledSeq = 0
Bool bLastOpen = False
Int iLastTerm = 0
Int iLastWay = 0
; counters and state
Int iOpenSeq = 0
Int iEnteredSeq = -1
Int iOpens = 0
Int iCloses = 0
Bool bTimerFired = False
Bool bEndRequested = False
Bool bShipRequested = False
Bool bWatching = False
Bool bMovedOut = False
Bool bWeaponOut = False

Function Line(String s)
	Debug.TraceUser(LogName, s)
	Debug.Trace("SkTr_Proto011_Device " + s)
EndFunction

Event OnQuestInit()
	Debug.OpenUserLog(LogName)
	Actor p = Game.GetPlayer()
	If p.GetItemCount(DeviceWeapon) < 1
		p.AddItem(DeviceWeapon, 1, True)
	EndIf
	If p.GetItemCount(DeviceAid) < 1
		p.AddItem(DeviceAid, 1, True)
	EndIf
	RegisterAll()
	Line("SKTR|H011|init|weapon=" + p.GetItemCount(DeviceWeapon) + " aid=" + p.GetItemCount(DeviceAid))
EndEvent

Function RegisterAll()
	RegisterForRemoteEvent(Game.GetPlayer(), "OnItemEquipped")
	RegisterForRemoteEvent(TermCopyRef, "OnTerminalMenuItemRun")
	RegisterForRemoteEvent(TermBareRef, "OnTerminalMenuItemRun")
	RegisterForRemoteEvent(MenuHome, "OnTerminalMenuEnter")
	RegisterForRemoteEvent(MenuPage1, "OnTerminalMenuEnter")
	RegisterForRemoteEvent(MenuPage2, "OnTerminalMenuEnter")
	RegisterForRemoteEvent(MenuDossier, "OnTerminalMenuEnter")
	; b23 (bor): the game refused all four candidate names of the terminal menu (TerminalMenu, TerminalMenuButtons,
	; Terminal, TerminalHolotapeMenu) as "not a valid menu name"; OnTerminalMenuEnter tells an open terminal instead
EndFunction

; ---------------------------------------------------------------- the harness's interface (auto mode)

Function BeginAuto()
	bAuto = True
	Line("SKTR|H011|auto|on=true")
EndFunction

Function EndAuto()
	bAuto = False
	sScenario = "person"
	Line("SKTR|H011|auto|on=false")
EndFunction

Function Request(Int aiTerm, Int aiWay, String asScenario)
	iReqTerm = aiTerm
	iReqWay = aiWay
	sScenario = asScenario
EndFunction

Int Function EquipSeq()
	Return iEquipSeq
EndFunction

Int Function HandledSeq()
	Return iHandledSeq
EndFunction

Bool Function LastOpen()
	Return bLastOpen
EndFunction

Int Function Opens()
	Return iOpens
EndFunction

Int Function Closes()
	Return iCloses
EndFunction

; ---------------------------------------------------------------- item use

Event Actor.OnItemEquipped(Actor akSender, Form akBaseObject, ObjectReference akReference)
	If akBaseObject != DeviceAid && akBaseObject != DeviceWeapon
		Return
	EndIf
	iEquipSeq += 1
	String route = "item_aid"
	If akBaseObject == DeviceWeapon
		route = "item_weapon"
		bWeaponOut = True
	EndIf
	Line("SKTR|H011|equip|seq=" + iEquipSeq + " base=" + route + " auto=" + bAuto)
	If akBaseObject == DeviceAid && akSender.GetItemCount(DeviceAid) < 1
		akSender.AddItem(DeviceAid, 1, True)
	EndIf
	If bAuto
		bLastOpen = TryOpen(iReqTerm, iReqWay, route)
		iLastTerm = iReqTerm
		iLastWay = iReqWay
		iHandledSeq = iEquipSeq
		Return
	EndIf
	OpenAdaptive(route)
EndEvent

; Person mode: the four combinations in a fixed order until one opens, then watch for the close.
Function OpenAdaptive(String asRoute)
	Int i = 0
	Bool opened = False
	While i < 4 && !opened
		Int term = TERM_COPY
		If i >= 2
			term = TERM_BARE
		EndIf
		Int way = WAY_INPLACE
		If i == 1 || i == 3
			way = WAY_MOVETO
		EndIf
		opened = TryOpen(term, way, asRoute)
		If opened
			iLastTerm = term
			iLastWay = way
		EndIf
		i += 1
	EndWhile
	If opened && !bWatching
		Var[] params = new Var[1]
		params[0] = iOpenSeq
		CallFunctionNoWait("WatchClose", params)
	EndIf
EndFunction

; Session D: wait (in menu mode) until the person closes the terminal; then tidy up; end the session on request.
Function WatchClose(Int aiSeq)
	bWatching = True
	Float t0 = Utility.GetCurrentRealTime()
	Float waited = 0.0
	Bool open = True
	While open && waited < 3600.0
		Utility.WaitMenuPause(0.5)
		open = MenuModeNow()
		waited = Utility.GetCurrentRealTime() - t0
	EndWhile
	If !open
		iCloses += 1
	EndIf
	Line("SKTR|H011|close|seq=" + aiSeq + " how=person closed=" + !open + " ms=" + ((waited * 1000.0) as Int))
	AfterClose()
	bWatching = False
	If bShipRequested
		bShipRequested = False
		GiveShip()
	EndIf
	If bEndRequested
		Line("SKTR|DONE|H011D|opens=" + iOpens + " closes=" + iCloses)
		Utility.Wait(1.0)
		Debug.QuitGame()
	EndIf
EndFunction

; After a close: the moved terminal goes home, the weapon goes back in the inventory.
Function AfterClose()
	If bMovedOut
		GoHome(TermRef(iLastTerm))
	EndIf
	If bWeaponOut
		Game.GetPlayer().UnequipItem(DeviceWeapon, False, True)
		bWeaponOut = False
	EndIf
EndFunction

; ---------------------------------------------------------------- opening

ObjectReference Function TermRef(Int aiTerm)
	If aiTerm == TERM_BARE
		Return TermBareRef
	EndIf
	Return TermCopyRef
EndFunction

String Function TermName(Int aiTerm)
	If aiTerm == TERM_BARE
		Return "bare"
	EndIf
	Return "copy"
EndFunction

String Function WayName(Int aiWay)
	If aiWay == WAY_MOVETO
		Return "moveto"
	EndIf
	Return "inplace"
EndFunction

; Direct route (the harness activates without an item: isolates the terminal from the item).
Bool Function OpenDirect(Int aiTerm, Int aiWay)
	iLastTerm = aiTerm
	iLastWay = aiWay
	bLastOpen = TryOpen(aiTerm, aiWay, "direct")
	Return bLastOpen
EndFunction

Bool bAct = False
Function ActivateTerm(Int aiTerm)
	bAct = TermRef(aiTerm).Activate(Game.GetPlayer())
	Line("SKTR|H011|step|seq=" + iOpenSeq + " at=activate-returned act=" + bAct)
EndFunction

Int iResumedSeq = 0
; b23 (bor): with the terminal open, Utility.WaitMenuPause did not return for 200 s in S1. This probe uses no latent wait: it
; counts native calls instead, says whether scripts run at all in the open terminal, then tries each close call.
Function SpinProbe(Int aiSeq, Int aiTerm)
	Spin(aiSeq, 100)
	Spin(aiSeq, 900)
	Int how = 1
	While how <= 3 && iResumedSeq != aiSeq
		Var[] params = new Var[2]
		params[0] = how
		params[1] = aiTerm
		CallFunctionNoWait("CloseProbe", params)
		Line("SKTR|H011|step|seq=" + aiSeq + " at=spin-close how=" + CloseName(how))
		Spin(aiSeq, 1000)
		how += 1
	EndWhile
EndFunction

Function Spin(Int aiSeq, Int aiCalls)
	Actor p = Game.GetPlayer()
	Int i = 0
	Float x = 0.0
	While i < aiCalls && iResumedSeq != aiSeq
		x = p.GetPositionX()
		i += 1
	EndWhile
	Line("SKTR|H011|step|seq=" + aiSeq + " at=spin calls=" + i + " real=" + Utility.GetCurrentRealTime() + " resumed=" + (iResumedSeq == aiSeq))
EndFunction

Bool Function TryOpen(Int aiTerm, Int aiWay, String asRoute)
	iOpenSeq += 1
	Int seq = iOpenSeq
	ObjectReference t = TermRef(aiTerm)
	Actor p = Game.GetPlayer()
	Rebuild(t, seq, aiTerm)
	Cell tc = t.GetParentCell()
	Bool termLoaded = tc != None && tc.IsLoaded()
	Bool sameCell = tc != None && tc == p.GetParentCell()
	If aiWay == WAY_MOVETO
		t.MoveTo(p, 0.0, 0.0, 0.0, True, False)
		bMovedOut = True
	EndIf
	Float t0 = Utility.GetCurrentRealTime()
	String ctx = Context()
	bAct = False
	; b23 (bor): in S1 this thread stopped at Activate with the terminal open on screen; Activate now has its own thread
	Var[] params = new Var[1]
	params[0] = aiTerm
	CallFunctionNoWait("ActivateTerm", params)
	Line("SKTR|H011|step|seq=" + seq + " at=asked")
	Var[] spinParams = new Var[2]
	spinParams[0] = seq
	spinParams[1] = aiTerm
	CallFunctionNoWait("SpinProbe", spinParams)
	; a menu that opens late (an unloaded cell's ref) is still seen: up to four checks over about 6 s
	Bool menu = False
	Int checks = 0
	While !menu && checks < 4
		Utility.WaitMenuPause(0.5)
		iResumedSeq = seq
		menu = MenuModeNow()
		checks += 1
		Line("SKTR|H011|step|seq=" + seq + " at=checked n=" + checks + " menu=" + menu + " returned=" + bAct)
	EndWhile
	Int ms = ((Utility.GetCurrentRealTime() - t0) * 1000.0) as Int
	If menu
		iOpens += 1
	ElseIf bMovedOut
		GoHome(t)
	EndIf
	Line("SKTR|H011|open|seq=" + seq + " route=" + asRoute + " scenario=" + sScenario + " term=" + TermName(aiTerm) + " method=" + WayName(aiWay) + " act=" + bAct + " menu=" + menu + " entered=" + (iEnteredSeq == seq) + " checks=" + checks + " ms=" + ms + " termLoaded=" + termLoaded + " sameCell=" + sameCell + " " + ctx)
	Return menu
EndFunction

String Function Context()
	Actor p = Game.GetPlayer()
	String ship = "none"
	SpaceshipReference cur = p.GetCurrentShipRef()
	If cur != None
		ship = "other"
		If cur == Game.GetPlayerHomeSpaceShip()
			ship = "home"
		EndIf
	EndIf
	Int devices = p.GetItemCount(DeviceWeapon) + p.GetItemCount(DeviceAid)
	Return "interior=" + p.IsInInterior() + " combat=" + p.IsInCombat() + " gravity=" + p.GetGravityScale() + " controls=" + p.GetPlayerControls() + " space=" + p.IsInSpace() + " pilot=" + (p.GetSpaceship() != None) + " ship=" + ship + " devices=" + devices
EndFunction

; The dynamic content: cleared and rebuilt on the ref before every open (so a rebuild while open is never needed).
Function Rebuild(ObjectReference akTerm, Int aiSeq, Int aiTerm)
	Float t0 = Utility.GetCurrentRealTime()
	MenuHome.ClearDynamicMenuItems(akTerm)
	MenuHome.ClearDynamicBodyTextItems(akTerm)
	MenuPage1.ClearDynamicMenuItems(akTerm)
	MenuPage2.ClearDynamicMenuItems(akTerm)
	MenuDossier.ClearDynamicBodyTextItems(akTerm)
	akTerm.AddTextReplacementData("Target", F00)
	akTerm.AddTextReplacementValue("Hours", GHours.GetValue())
	Int i = 0
	Int page1 = 0
	Int page2 = 0
	While i < EntryCount
		GNum.SetValue((i + 1) as Float)
		Form[] tags = new Form[2]
		tags[0] = Fac(i)
		tags[1] = GNum
		Int template = 0
		If i % 5 == 4
			template = 1
		EndIf
		MenuHome.AddDynamicMenuItem(akTerm, template, 1000 + i, tags)
		If i < PageSize
			MenuPage1.AddDynamicMenuItem(akTerm, 0, 2000 + i, tags)
			page1 += 1
		Else
			MenuPage2.AddDynamicMenuItem(akTerm, 0, 3000 + i, tags)
			page2 += 1
		EndIf
		i += 1
	EndWhile
	Form[] b = new Form[2]
	b[0] = F01
	b[1] = GNum
	MenuHome.AddDynamicBodyTextItem(akTerm, 1, 100, b)
	MenuHome.AddDynamicBodyTextItem(akTerm, 2, 101, b)
	MenuDossier.AddDynamicBodyTextItem(akTerm, 1, 200, b)
	MenuDossier.AddDynamicBodyTextItem(akTerm, 2, 201, b)
	Int ms = ((Utility.GetCurrentRealTime() - t0) * 1000.0) as Int
	Line("SKTR|H011|built|seq=" + aiSeq + " term=" + TermName(aiTerm) + " entries=" + i + " page1=" + page1 + " page2=" + page2 + " bodies=4 lastnum=" + GNum.GetValue() + " ms=" + ms)
EndFunction

Faction Function Fac(Int i)
	Int k = i % 10
	If k == 0
		Return F00
	ElseIf k == 1
		Return F01
	ElseIf k == 2
		Return F02
	ElseIf k == 3
		Return F03
	ElseIf k == 4
		Return F04
	ElseIf k == 5
		Return F05
	ElseIf k == 6
		Return F06
	ElseIf k == 7
		Return F07
	ElseIf k == 8
		Return F08
	EndIf
	Return F09
EndFunction

; ---------------------------------------------------------------- menu mode and closing

; True while a menu holds Papyrus timers (the terminal, or any other menu): the 0.25 s timer cannot fire in the
; 1 s that WaitMenuPause waits.
Bool Function MenuModeNow()
	bTimerFired = False
	StartTimer(0.25, TIMER_PROBE)
	Utility.WaitMenuPause(1.0)
	If bTimerFired
		Return False
	EndIf
	CancelTimer(TIMER_PROBE)
	Return True
EndFunction

Event OnTimer(Int aiTimerID)
	If aiTimerID == TIMER_PROBE
		bTimerFired = True
	EndIf
EndEvent

; One close probe, run with CallFunctionNoWait by the harness so a call that waits for menu mode to end (a latent
; Disable or MoveTo) only holds this thread, never the harness's.
Function CloseProbe(Int aiHow, Int aiTerm)
	ObjectReference t = TermRef(aiTerm)
	If aiHow == CLOSE_DISABLE
		t.Disable(False)
		Utility.WaitMenuPause(0.3)
		t.Enable(False)
	ElseIf aiHow == CLOSE_MOVEHOME
		t.MoveTo(TermHome, 0.0, 0.0, 0.0, True, False)
	ElseIf aiHow == CLOSE_REACTIVATE
		t.Activate(Game.GetPlayer())
	EndIf
EndFunction

String Function CloseName(Int aiHow)
	If aiHow == CLOSE_DISABLE
		Return "disable"
	ElseIf aiHow == CLOSE_MOVEHOME
		Return "movehome"
	EndIf
	Return "reactivate"
EndFunction

; The harness's close: one probe, then measure. Returns True when the menu is closed.
Bool Function TryClose(Int aiHow, Int aiSeqTag)
	Float t0 = Utility.GetCurrentRealTime()
	Var[] params = new Var[2]
	params[0] = aiHow
	params[1] = iLastTerm
	CallFunctionNoWait("CloseProbe", params)
	Utility.WaitMenuPause(1.5)
	Bool closed = !MenuModeNow()
	If closed
		iCloses += 1
		AfterClose()
	EndIf
	Line("SKTR|H011|close|seq=" + aiSeqTag + " how=" + CloseName(aiHow) + " closed=" + closed + " ms=" + (((Utility.GetCurrentRealTime() - t0) * 1000.0) as Int))
	Return closed
EndFunction

Function GoHome(ObjectReference akTerm)
	akTerm.MoveTo(TermHome, 0.0, 0.0, 0.0, True, False)
	bMovedOut = False
EndFunction

Int Function OpenSeq()
	Return iOpenSeq
EndFunction

; ---------------------------------------------------------------- terminal events

Event TerminalMenu.OnTerminalMenuEnter(TerminalMenu akSender, TerminalMenu akTerminalBase, ObjectReference akTerminalRef)
	iEnteredSeq = iOpenSeq
	Line("SKTR|H011|enter|seq=" + iOpenSeq + " menu=" + MenuName(akTerminalBase) + " term=" + RefName(akTerminalRef))
EndEvent

Event ObjectReference.OnTerminalMenuItemRun(ObjectReference akSender, Int auiMenuItemID, TerminalMenu akTerminalBase, ObjectReference akTerminalRef)
	Line("SKTR|H011|itemrun|id=" + auiMenuItemID + " menu=" + MenuName(akTerminalBase) + " term=" + RefName(akTerminalRef))
	If auiMenuItemID == ITEM_END && akTerminalBase == MenuHome
		bEndRequested = True
	ElseIf auiMenuItemID == ITEM_SHIP && akTerminalBase == MenuHome
		bShipRequested = True
	EndIf
EndEvent

Event OnMenuOpenCloseEvent(String asMenuName, Bool abOpening)
	Line("SKTR|H011|menuevent|name=" + asMenuName + " opening=" + abOpening)
EndEvent

String Function MenuName(TerminalMenu akMenu)
	If akMenu == MenuHome
		Return "home"
	ElseIf akMenu == MenuPage1
		Return "page1"
	ElseIf akMenu == MenuPage2
		Return "page2"
	ElseIf akMenu == MenuDossier
		Return "dossier"
	EndIf
	Return "other"
EndFunction

String Function RefName(ObjectReference akRef)
	If akRef == TermCopyRef
		Return "copy"
	ElseIf akRef == TermBareRef
		Return "bare"
	EndIf
	Return "other"
EndFunction

; ---------------------------------------------------------------- session D setup: a home ship on a coc start

; Session D starts with coc (no MQ101), so the player owns no ship; the pilot-seat and space openings need one. The
; same steps as the WP-006 harness's GiveShip (proven on bor, WP-006 b19: homeship-given PASS, the Frontier
; 0003F7E8): SQ_PlayerShip.ResetHomeShip(Frontier_ModularREF), then debugMovePlayerShip to the New Atlantis landing
; marker (vanilla SQ_PlayerShipScript.psc 455-469, 1209-1223, 1244-1249; MQ101Script.psc 144-145). Logs
;   SKTR|H011|ship|given=<bool> waited=<s> ship=<ref>
Function GiveShip()
	If Game.GetPlayerHomeSpaceShip() != None
		Line("SKTR|H011|ship|given=true waited=0 ship=" + Game.GetPlayerHomeSpaceShip() + " already=true")
		Return
	EndIf
	SQ_PlayerShipScript sq = Game.GetFormFromFile(HomeShipQuestId, "Starfield.esm") as SQ_PlayerShipScript
	If sq == None
		Line("SKTR|H011|ship|given=false waited=0 ship=none quest=none")
		Return
	EndIf
	SpaceshipReference frontier = sq.Frontier_ModularREF as SpaceshipReference
	ObjectReference marker = sq.NewAtlantisShipLandingMarker
	If frontier == None
		Line("SKTR|H011|ship|given=false waited=0 ship=none frontier=none")
		Return
	EndIf
	sq.ResetHomeShip(frontier)
	Float waited = 0.0
	While Game.GetPlayerHomeSpaceShip() != frontier && waited < 20.0
		Utility.Wait(1.0)
		waited += 1.0
	EndWhile
	If marker != None
		sq.debugMovePlayerShip(frontier, marker)
		If Game.GetPlayerHomeSpaceShip() != frontier
			sq.ResetHomeShip(frontier)
			Utility.Wait(5.0)
		EndIf
	EndIf
	Line("SKTR|H011|ship|given=" + (Game.GetPlayerHomeSpaceShip() == frontier) + " waited=" + waited + " ship=" + Game.GetPlayerHomeSpaceShip())
EndFunction

; ---------------------------------------------------------------- capture helpers (the harness's capture scenario)

ObjectReference Function HoldPoint()
	Return HoldMarker
EndFunction

ObjectReference Function ZeroGPoint()
	Return ZeroGMarker
EndFunction

Cell Function ZeroGCellOf()
	Return ZeroGCell
EndFunction

; Gear to a locker actor placed (disabled) in the capture cell; the device items come back to the player.
Actor Function StoreGear()
	Actor p = Game.GetPlayer()
	Actor locker = LockerMarker.PlaceActorAtMe(LockerBase, 4, None, False, True, False, None, True)
	p.RemoveAllItems(locker, False, False)
	locker.RemoveItem(DeviceWeapon, 1, True, p)
	locker.RemoveItem(DeviceAid, 1, True, p)
	Return locker
EndFunction

Function ReturnGear(Actor akLocker)
	If akLocker != None
		akLocker.RemoveAllItems(Game.GetPlayer(), False, False)
		akLocker.Delete()
	EndIf
EndFunction

Form Function WeaponItem()
	Return DeviceWeapon
EndFunction

Form Function AidItem()
	Return DeviceAid
EndFunction
