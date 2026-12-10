ScriptName SkTr_Harness005 extends Quest
{Dev-only test driver for WP-005's in-game runs (leaf-wp-005.2). Never shipped: it lives in
tests/gates/WP-005/bor/harness/, not scripts/Source/, so tools/build.ps1 never compiles or packs it; its quest is in
the dev-only plugin SkTr_Harness005.esm (records generator, config in this folder) that only the WP-005 runs enable.
It reaches Skip Tracer only through Game.GetFormFromFile with the local IDs of plugin/records/formids.lock.json, so the
plugin has no master but Starfield.esm and the same harness runs with Skip Tracer absent (the vanilla save).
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
Int Property FallbackShipId Auto Const
{0: never used. Else a ship reference FormID (load-order form, Game.GetForm) the harness makes the player's home ship
when there is none after 30 seconds, for a scratch start that has no ship; logged as a FAIL-free NOTE line.}
Float Property HoldSeconds = 20.0 Auto Const
{SHOT and JOURNAL: seconds to hold before DONE, for window captures or a look at the journal}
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
	Else
		RunWithCore(sid)
	EndIf
	If Stale(sid)
		Return
	EndIf
	If SaveName != ""
		DoSave()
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
	Float waited = 0.0
	Bool fallbackTried = False
	While !core.IsReady() && waited < ReadyTimeout
		If !fallbackTried && waited >= 30.0 && FallbackShipId != 0 && Game.GetPlayerHomeSpaceShip() == None
			fallbackTried = True
			ObjectReference ship = Game.GetForm(FallbackShipId) as ObjectReference
			Line("SKTR|H005|NOTE home ship set by the harness id=" + FallbackShipId + " ok=" + Game.TrySetPlayerHomeSpaceShip(ship))
		EndIf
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

Function DoSave()
	If SaveMethod == "request"
		Game.RequestSave()
	Else
		Game.RequestSaveByName(SaveName)
	EndIf
	Utility.Wait(8.0)
	Line("SKTR|H005|NOTE save requested name=" + SaveName + " method=" + SaveMethod)
EndFunction
