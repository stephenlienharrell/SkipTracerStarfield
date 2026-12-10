ScriptName SkTr_Harness005 extends Quest
{CONTROL FIXTURE for tools/gates/wp-005/check-homeship.mjs (leaf-wp-005.1): a broken copy of the WP-005 harness.
It calls a vanilla helper that can open a MessageBox, sets the home ship around SQ_PlayerShip and gives the ship
outside "If GiveHomeShip". Never compiled.
Dev-only test driver for WP-005's in-game runs (leaf-wp-005.2). Never shipped: it lives in
tests/gates/WP-005/bor/harness/, not scripts/Source/, so tools/build.ps1 never compiles or packs it; its quest is in
the dev-only plugin SkTr_Harness005.esm (records generator, config in this folder) that only the WP-005 runs enable.
It reaches Skip Tracer only through Game.GetFormFromFile with the local IDs of plugin/records/formids.lock.json, so the
plugin has no master but Starfield.esm and the same harness runs with Skip Tracer absent (the vanilla save).
On a coc start it gives the player the vanilla Frontier as home ship through the vanilla quest SQ_PlayerShip
(GiveShip, GiveHomeShip); so its compile imports the vanilla sources (SQ_PlayerShipScript).
Each session runs one Mode, a Const property: its value comes from the plugin, not the save, so the driver
(wp005_runs.py) swaps the plugin file between sessions and the plugin list stays the same (no missing-content prompt).
Lines go to the user log LogName: SKTR|H005|<item>|PASS or FAIL <detail>, then SKTR|DONE|H005|..., then the game quits
itself (Debug.QuitGame, proven in WP-205 P2). Console commands are not available here (Debug.ExecuteConsole does
nothing in retail, P2c): the start command (coc or load) is in the startup bat.}

Int Property CoreFormId Auto Const
{local FormID of SkTr_Core in CorePlugin (plugin/records/formids.lock.json)}
String Property CorePlugin = "SkipTracer.esm" Auto Const
Int Property DebugModeFormId Auto Const
{local FormID of SkTr_G_DebugMode in CorePlugin}
Bool Property GiveHomeShip = False Auto Const
{True for the coc-start sessions (vanilla, which makes the base save, scratch, flagsrel): a coc start skips MQ101, so the
player has no home ship and SkTr_Core waits for one (MASTER-PLAN 2.10). The harness then gives the player the vanilla
Frontier through the vanilla quest SQ_PlayerShip, as MQ101 does (GiveShip below). False for every session that loads a
save (the ship comes with the save) and for Stephen's menu New Game.}
Float Property HoldSeconds = 20.0 Auto Const
{SHOT and JOURNAL: seconds to hold before DONE, for window captures or a look at the journal}
Int Property HomeShipQuestId Auto Const
{local FormID of the vanilla quest SQ_PlayerShip in Starfield.esm: QUST 000174A2 (SF1Edit lookup of Starfield.esm,
research/xedit-lookups; the vanilla fragment file is QF_SQ_PlayerShip_000174A2.psc). Decimal 95394 in the spec.}
String Property LogName = "SkTr_Harness005" Auto Const
String Property Mode = "CHECK" Auto Const
{VANILLA | FIRST | CHECK | CHECK_SAVE | CHECK_SETDEBUG_SAVE | SHOT | JOURNAL}
Float Property ReadyTimeout = 300.0 Auto Const
{seconds to wait for the player's 3D, then again for SkTr_Core to report ready}
String Property SaveMethod = "byname" Auto Const
{byname: Game.RequestSaveByName(SaveName); request: Game.RequestSave() (the driver then takes the newest save)}
String Property SaveName = "" Auto Const
{empty: no save}
String Property SessionId = "" Auto Const
{the session this plugin variant was built for. A save keeps the harness's running stack, so a load resumes the run
that made the save; that run reads SessionId again after each wait and ends quietly when it is not its own}
Float Property SettleSeconds = 20.0 Auto Const
{seconds after ready before the last check, so every load and init line is in the Papyrus log}

Int passCount = 0
Int failCount = 0
Bool bRunning = False

Function Line(String s)
	Debug.TraceUser(LogName, s)
	Debug.Trace("SkTr_Harness005 " + s)
EndFunction

Function Check(String asItem, Bool abOk, String asDetail = "")
	If abOk
		passCount += 1
		Line("SKTR|H005|" + asItem + "|PASS " + asDetail)
	Else
		failCount += 1
		Line("SKTR|H005|" + asItem + "|FAIL " + asDetail)
	EndIf
EndFunction

Event OnQuestInit()
	Debug.OpenUserLog(LogName)
	RegisterForRemoteEvent(Game.GetPlayer(), "OnPlayerLoadGame")
	Run("start")
EndEvent

Event Actor.OnPlayerLoadGame(Actor akSender)
	Debug.OpenUserLog(LogName)
	bRunning = False ; a new session: the flag in the save belongs to the run that made it
	Run("load")
EndEvent

Function Run(String asWhen)
	If bRunning
		Return
	EndIf
	bRunning = True
	String sid = SessionId
	passCount = 0
	failCount = 0
	Line("SKTR|H005|START session=" + sid + " mode=" + Mode + " when=" + asWhen + " save=" + SaveName + " method=" + SaveMethod)
	If Mode == "SHOT"
		Line("SKTR|H005|shot-now")
	EndIf
	Actor p = Game.GetPlayer()
	Float waited = 0.0
	While !p.Is3DLoaded() && waited < ReadyTimeout
		Utility.Wait(0.5)
		waited += 0.5
	EndWhile
	Check("3d", p.Is3DLoaded(), "waited=" + waited + " cell=" + p.GetParentCell())
	If Mode == "VANILLA"
		Check("core-absent", !Game.IsPluginInstalled(CorePlugin), CorePlugin)
		LogHomeShip()
		If GiveHomeShip
			GiveShip()
		EndIf
	Else
		RunWithCore(sid)
	EndIf
	If Stale(sid)
		Return
	EndIf
	If SaveName != "" && !(Mode == "VANILLA" && failCount > 0)
		DoSave()
	ElseIf SaveName != ""
		Line("SKTR|H005|NOTE no save: the base save needs every check above to pass")
	EndIf
	If Stale(sid)
		Return
	EndIf
	Line("SKTR|DONE|H005|mode=" + Mode + " when=" + asWhen + " pass=" + passCount + " fail=" + failCount)
	Utility.Wait(3.0)
	Debug.QuitGame()
EndFunction

; True when this run was resumed from a save in a later session (its session id is not the plugin's now).
Bool Function Stale(String asSid)
	If asSid != SessionId
		Line("SKTR|H005|NOTE run of session " + asSid + " resumed from the save and ended (now " + SessionId + ")")
		Return True
	EndIf
	Return False
EndFunction

Function RunWithCore(String asSid)
	Check("core-present", Game.IsPluginInstalled(CorePlugin), CorePlugin)
	SkTr:CoreQuest core = Game.GetFormFromFile(CoreFormId, CorePlugin) as SkTr:CoreQuest
	Check("core-form", core != None, "id=" + CoreFormId)
	If core == None
		Return
	EndIf
	LogHomeShip()
	GiveShip()
	Float waited = 0.0
	While !core.IsReady() && waited < ReadyTimeout
		Utility.Wait(1.0)
		waited += 1.0
	EndWhile
	Check("core-ready", core.IsReady(), "waited=" + waited)
	LogHomeShip()
	Utility.Wait(SettleSeconds)
	If Stale(asSid)
		Return
	EndIf
	Check("core-still-ready", core.IsReady(), "after settle=" + SettleSeconds)
	If Mode == "CHECK_SETDEBUG_SAVE"
		GlobalVariable dbg = Game.GetFormFromFile(DebugModeFormId, CorePlugin) as GlobalVariable
		Check("debugmode-form", dbg != None, "id=" + DebugModeFormId)
		If dbg != None
			dbg.SetValue(1.0)
			Check("debugmode-on", dbg.GetValueInt() == 1)
		EndIf
	ElseIf Mode == "SHOT" || Mode == "JOURNAL"
		Line("SKTR|H005|hold-now seconds=" + HoldSeconds)
		Utility.Wait(HoldSeconds)
	EndIf
EndFunction

Function LogHomeShip()
	Line("SKTR|H005|NOTE homeship=" + Game.GetPlayerHomeSpaceShip())
EndFunction

; Give the player a home ship on a coc start, the way the game itself does it. Evidence level READ until a PC run
; proves it. Vanilla sources: rux616/modding-sf1-scripts-vanilla, tag Starfield-v1.16.244.0-23518663 (game 1.16.244),
; folder Source/:
; - MQ101Script.psc:144-145, the Frontier hand-over of MQ101:
;     SpaceshipReference FrontierShipREF = Alias_BarrettShip.GetShipRef()
;     SQ_PlayerShip.ResetHomeShip(FrontierShipREF)
;   and MQ101Script.psc:119-121: it waits until SQ_PlayerShip.IsRunning() first.
; - SQ_PlayerShipScript.psc:455-469, ResetHomeShip(newHomeShip): fills the PlayerShip alias when empty
;   (ResetPlayerShip, 410) and calls Game.TrySetPlayerHomeSpaceShip(newHomeShip) (463); the quest's
;   Actor.OnHomeShipSet handler (783) fills the HomeShip aliases.
; - SQ_PlayerShipScript.psc:148, Property Frontier_ModularREF (autofill; REFR 0003F7E8, the Frontier, in the SF1Edit
;   lookup), and 154, Property NewAtlantisShipLandingMarker (autofill).
; - SQ_PlayerShipScript.psc:1209-1223, the vanilla dev helper DebugCreateHomeShipLanded: ResetHomeShip(Frontier_ModularREF),
;   then debugMovePlayerShip (SQ_PlayerShipScript.psc:1244-1249: MoveTo, SetLinkedRef, Enable) to NewAtlantisShipLandingMarker.
;   The harness repeats those two steps itself and does not call DebugCreateHomeShipLanded, because that goes through
;   DebugGetHomeShip (1149-1172), which opens a Debug.MessageBox (1167) when the alias stays empty: a box that waits
;   for a click would stall an unattended run.
; - Game.psc:483 TrySetPlayerHomeSpaceShip, 486 GetPlayerHomeSpaceShip (native global).
; A FAIL here stops the run (the vanilla session makes no base save without a ship); bor-run.md then says to take the
; base save from Stephen's own game instead (run --base-save, open item N25).
Function GiveShip()
	If Game.GetPlayerHomeSpaceShip() != None
		Check("homeship-given", True, "already ship=" + Game.GetPlayerHomeSpaceShip())
		Return
	EndIf
	SQ_PlayerShipScript sq = Game.GetFormFromFile(HomeShipQuestId, "Starfield.esm") as SQ_PlayerShipScript
	Check("homeship-quest", sq != None, "id=" + HomeShipQuestId)
	If sq == None
		Check("homeship-given", False, "no SQ_PlayerShip")
		Return
	EndIf
	Float waited = 0.0
	While !sq.IsRunning() && waited < 60.0
		Utility.Wait(1.0)
		waited += 1.0
	EndWhile
	Line("SKTR|H005|NOTE sq_playership running=" + sq.IsRunning() + " waited=" + waited)
	SpaceshipReference frontier = sq.Frontier_ModularREF as SpaceshipReference
	ObjectReference marker = sq.NewAtlantisShipLandingMarker
	Line("SKTR|H005|NOTE frontier=" + frontier + " marker=" + marker)
	If frontier == None
		Check("homeship-given", False, "Frontier_ModularREF is None")
		Return
	EndIf
	sq.DebugCreateHomeShipLanded()
	Game.TrySetPlayerHomeSpaceShip(frontier)
	Bool ok = WaitHomeShip(frontier, 20.0)
	If !ok && marker != None
		; second try: place and enable the ship first (as debugMovePlayerShip does), then hand it over again
		Line("SKTR|H005|NOTE homeship not set after ResetHomeShip; placing the ship and trying once more")
		sq.debugMovePlayerShip(frontier, marker)
		sq.ResetHomeShip(frontier)
		ok = WaitHomeShip(frontier, 20.0)
	ElseIf ok && marker != None
		sq.debugMovePlayerShip(frontier, marker)
		Utility.Wait(5.0)
	EndIf
	Check("homeship-given", ok, "ship=" + Game.GetPlayerHomeSpaceShip() + " cell=" + frontier.GetParentCell())
EndFunction

Bool Function WaitHomeShip(SpaceshipReference akShip, Float afSeconds)
	Float waited = 0.0
	While Game.GetPlayerHomeSpaceShip() != akShip && waited < afSeconds
		Utility.Wait(1.0)
		waited += 1.0
	EndWhile
	Return Game.GetPlayerHomeSpaceShip() == akShip
EndFunction

Function DoSave()
	If SaveMethod == "request"
		Game.RequestSave()
	Else
		Game.RequestSaveByName(SaveName)
	EndIf
	Utility.Wait(8.0)
	Line("SKTR|H005|NOTE save requested name=" + SaveName + " method=" + SaveMethod)
EndFunction
