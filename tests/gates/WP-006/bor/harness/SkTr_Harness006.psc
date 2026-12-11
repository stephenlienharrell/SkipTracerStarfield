ScriptName SkTr_Harness006 extends Quest
{Dev-only test driver for WP-006's in-game runs (leaf-wp-006.2). Never shipped: it lives in tests/gates/WP-006/bor/harness/,
not scripts/Source/, so tools/build.ps1 never compiles or packs it; its quest is in the dev-only plugin SkTr_Harness006.esm
(records generator, config in this folder) that only the WP-006 runs enable. It reaches Skip Tracer through
Game.GetFormFromFile with the local IDs of plugin/records/formids.lock.json (tools/gates/wp-006/check-harness006.mjs keeps
them equal), and calls the debug backend through SkTr:Debug.Run, the global function "cgf" calls (plan/03 §8.1): the same
code path as the console, minus the console itself (the console part is the computer-use block of
docs/parts/WP-006/bor-run.md). Each session runs one Mode (a Const property set per variant by wp006_runs.py):
  REFUSE  debug mode 0: every verb once through Run; each must write one refusal line and nothing else
  VERBS   debug mode 1: every verb through Run, the mark, two dumps, the audit control, a 50-step sequence, the fallback
          stage set twice, "wait", then debug mode 0 again (hand-off rule)
  CELL    the start cell check only (coc SkTr_HoldingCell)
  HOLD    debug mode 1 and SkTr_G_DbgArg1 = 1; the player is moved TerminalStandOff m in front of the debug terminal
          (on the line from the start to the terminal) and turned to face it; the console FormID of SkTr_DebugCmd is
          logged (the console keeps no EditorIDs: "setstage <that ID> 20"); then hold HoldSeconds for the computer-use
          block, then quit
Every session first checks the coc start: the player is in the cell the bat named (TargetCellFormId), 3D loaded, and stands
on the floor (height steady over 5 s). Lines go to the user log LogName: SKTR|H006|<item>|PASS or FAIL <detail>, then
SKTR|DONE|H006|..., then the game quits itself (Debug.QuitGame, WP-205 P2). Console commands are not available to a
script (Debug.ExecuteConsole does nothing in retail, WP-205 P2c): the coc is in the startup bat.}

Int Property CoreFormId Auto Const
{local FormID of SkTr_Core}
String Property CorePlugin = "SkipTracer.esm" Auto Const
Int Property DbgArg1FormId Auto Const
{local FormID of SkTr_G_DbgArg1}
Int Property DebugCmdFormId Auto Const
{local FormID of SkTr_DebugCmd}
Int Property DebugModeFormId Auto Const
{local FormID of SkTr_G_DebugMode}
Bool Property GiveHomeShip = True Auto Const
{coc starts skip MQ101: the harness gives the vanilla Frontier as home ship so SkTr_Core can init (as in WP-005)}
Float Property HoldSeconds = 600.0 Auto Const
Int Property HomeShipQuestId Auto Const
{local FormID of the vanilla quest SQ_PlayerShip in Starfield.esm: QUST 000174A2 = 95394 (WP-005)}
String Property LogName = "SkTr_Harness006" Auto Const
String Property Mode = "VERBS" Auto Const
Float Property ReadyTimeout = 300.0 Auto Const
String Property SessionId = "" Auto Const
Float Property TerminalStandOff = 1.5 Auto Const
{metres between the player and the debug terminal at hold-now}
Float Property SettleSeconds = 5.0 Auto Const
{seconds after each group of verbs, so their timer events run before the next group}
Int Property TargetCellFormId Auto Const
{local FormID of the cell the startup bat cocs to (SkTr_TestCell or SkTr_HoldingCell)}
Int Property TerminalRefFormId Auto Const
{local FormID of SkTr_TestCell_DebugTerminalRef (the placed debug terminal)}

Int passCount = 0
Int failCount = 0
Bool bRunning = False

Function Line(String s)
	Debug.TraceUser(LogName, s)
	Debug.Trace("SkTr_Harness006 " + s)
EndFunction

Function Check(String asItem, Bool abOk, String asDetail = "")
	If abOk
		passCount += 1
		Line("SKTR|H006|" + asItem + "|PASS " + asDetail)
	Else
		failCount += 1
		Line("SKTR|H006|" + asItem + "|FAIL " + asDetail)
	EndIf
EndFunction

Event OnQuestInit()
	Debug.OpenUserLog(LogName)
	Run()
EndEvent

Function Run()
	If bRunning
		Return
	EndIf
	bRunning = True
	passCount = 0
	failCount = 0
	Line("SKTR|H006|START session=" + SessionId + " mode=" + Mode)
	Actor p = Game.GetPlayer()
	Float waited = 0.0
	While !p.Is3DLoaded() && waited < ReadyTimeout
		Utility.Wait(0.5)
		waited += 0.5
	EndWhile
	CheckStartCell(p)
	If Mode != "CELL"
		If GiveHomeShip
			GiveShip()
		EndIf
		SkTr:CoreQuest core = Game.GetFormFromFile(CoreFormId, CorePlugin) as SkTr:CoreQuest
		Check("core-form", core != None, "id=" + CoreFormId)
		If core != None
			waited = 0.0
			While !core.IsReady() && waited < ReadyTimeout
				Utility.Wait(1.0)
				waited += 1.0
			EndWhile
			Check("core-ready", core.IsReady(), "waited=" + waited)
			Utility.Wait(SettleSeconds)
			If Mode == "REFUSE"
				RunRefuse()
			ElseIf Mode == "VERBS"
				RunVerbs()
			ElseIf Mode == "HOLD"
				RunHold()
			EndIf
		EndIf
	EndIf
	Line("SKTR|DONE|H006|mode=" + Mode + " pass=" + passCount + " fail=" + failCount)
	Utility.Wait(3.0)
	Debug.QuitGame()
EndFunction

; coc works: the player is in the named cell, loaded, and not falling (the floor holds).
Function CheckStartCell(Actor p)
	Cell want = Game.GetFormFromFile(TargetCellFormId, CorePlugin) as Cell
	Check("cell-form", want != None, "id=" + TargetCellFormId)
	Check("coc-cell", want != None && p.GetParentCell() == want, "in=" + p.GetParentCell() + " want=" + want)
	Check("coc-3d", p.Is3DLoaded())
	Float z0 = p.GetPositionZ()
	Utility.Wait(5.0)
	Float z1 = p.GetPositionZ()
	Check("coc-floor", Math.Abs(z1 - z0) < 0.5, "z0=" + z0 + " z1=" + z1)
EndFunction

GlobalVariable Function DebugMode()
	Return Game.GetFormFromFile(DebugModeFormId, CorePlugin) as GlobalVariable
EndFunction

Function SetDebugMode(Int aiValue)
	GlobalVariable g = DebugMode()
	Check("debugmode-form", g != None, "id=" + DebugModeFormId)
	If g != None
		g.SetValue(aiValue as Float)
		Check("debugmode-" + aiValue, g.GetValueInt() == aiValue)
	EndIf
EndFunction

; Every verb of docs/parts/WP-006/console-cheatsheet.md once (tools/gates/wp-006/check-harness006.mjs keeps the list equal).
Function AllVerbs()
	SkTr:Debug.Run("mark", "WP006-REFUSED")
	SkTr:Debug.Run("dump")
	SkTr:Debug.Run("audit")
	SkTr:Debug.Run("dump-refs")
	SkTr:Debug.Run("probe")
	SkTr:Debug.Run("band", "3")
	SkTr:Debug.Run("price", "fleet", "100")
	SkTr:Debug.Run("crime", "uc", "50")
	SkTr:Debug.Run("side", "tracker")
	SkTr:Debug.Run("flag", "space", "1")
	SkTr:Debug.Run("leader", "1")
	SkTr:Debug.Run("spawn", "1")
	SkTr:Debug.Run("force", "strike")
	SkTr:Debug.Run("openseason")
	SkTr:Debug.Run("tell", "1")
	SkTr:Debug.Run("stage", "1", "2")
	SkTr:Debug.Run("contracts_done", "1")
	SkTr:Debug.Run("say", "1")
	SkTr:Debug.Run("seq", "selftest50")
	SkTr:Debug.Run("verify-mirrors")
	SkTr:Debug.Run("phase", "1")
	SkTr:Debug.Run("audit-control")
	SkTr:Debug.Run("audit-clear")
	SkTr:Debug.Run("hb", "0")
	SkTr:Debug.Run("loglevel")
	SkTr:Debug.Run("wait", "1")
EndFunction

Function RunRefuse()
	SetDebugMode(0)
	Line("SKTR|H006|NOTE refuse-begin")
	AllVerbs()
	Utility.Wait(SettleSeconds)
	Line("SKTR|H006|NOTE refuse-end")
EndFunction

Function RunVerbs()
	SetDebugMode(1)
	SkTr:Debug.Run("mark", "WP006-MARK")
	SkTr:Debug.Run("dump")
	SkTr:Debug.Run("audit")
	Utility.Wait(SettleSeconds)
	SkTr:Debug.Run("audit-control")
	Utility.Wait(SettleSeconds)
	SkTr:Debug.Run("audit")
	Utility.Wait(SettleSeconds)
	SkTr:Debug.Run("audit-clear")
	SkTr:Debug.Run("dump-refs")
	SkTr:Debug.Run("probe")
	SkTr:Debug.Run("band", "3")
	SkTr:Debug.Run("price", "fleet", "100")
	SkTr:Debug.Run("price", "tracker", "100")
	SkTr:Debug.Run("crime", "uc", "50")
	SkTr:Debug.Run("side", "tracker")
	SkTr:Debug.Run("flag", "space", "1")
	SkTr:Debug.Run("leader", "1")
	Utility.Wait(SettleSeconds)
	SkTr:Debug.Run("spawn", "1")
	SkTr:Debug.Run("force", "strike")
	SkTr:Debug.Run("force", "capture")
	SkTr:Debug.Run("openseason")
	SkTr:Debug.Run("tell", "1")
	SkTr:Debug.Run("stage", "1", "2")
	SkTr:Debug.Run("contracts_done", "1")
	SkTr:Debug.Run("say", "1")
	SkTr:Debug.Run("verify-mirrors")
	SkTr:Debug.Run("phase", "1")
	SkTr:Debug.Run("hb", "1")
	Utility.Wait(SettleSeconds)
	SkTr:Debug.Run("hb", "0")
	SkTr:Debug.Run("loglevel")
	SkTr:Debug.Run("wait", "2")
	Utility.Wait(SettleSeconds)
	SkTr:Debug.Run("dump")
	Utility.Wait(SettleSeconds)
	SkTr:Debug.Run("seq", "selftest50")
	Utility.Wait(40.0)
	; the setstage fallback, twice in a row on one stage (code 1 = dump; Quest.SetStage is what "setstage" runs)
	Quest cmd = Game.GetFormFromFile(DebugCmdFormId, CorePlugin) as Quest
	Check("debugcmd-form", cmd != None, "id=" + DebugCmdFormId)
	If cmd != None
		Check("debugcmd-not-running", !cmd.IsRunning(), "before the first setstage")
		cmd.SetStage(10)
		Utility.Wait(SettleSeconds)
		cmd.SetStage(10)
		Utility.Wait(SettleSeconds)
		Check("debugcmd-stage", cmd.GetStage() == 10, "stage=" + cmd.GetStage())
	EndIf
	SetDebugMode(0)
	Utility.Wait(SettleSeconds)
EndFunction

Function RunHold()
	SetDebugMode(1)
	GlobalVariable a1 = Game.GetFormFromFile(DbgArg1FormId, CorePlugin) as GlobalVariable
	Check("dbgarg1-form", a1 != None, "id=" + DbgArg1FormId)
	If a1 != None
		a1.SetValue(1.0)
	EndIf
	FaceTerminal()
	ConsoleIds()
	Line("SKTR|H006|hold-now seconds=" + HoldSeconds)
	Utility.Wait(HoldSeconds)
	SetDebugMode(0)
EndFunction

; Puts the player TerminalStandOff m from the debug terminal, on the terminal's side of the start, and turns the player to
; face it (GetHeadingAngle is the turn from the current facing to the target), so the computer-use block sees the
; terminal straight ahead in the first screenshot and only has to press the activate key (WP-006 b10 X7: the terminal
; could not be found on screen).
Function FaceTerminal()
	Actor p = Game.GetPlayer()
	ObjectReference term = Game.GetFormFromFile(TerminalRefFormId, CorePlugin) as ObjectReference
	Check("terminal-ref", term != None, "id=" + TerminalRefFormId)
	If term == None
		Return
	EndIf
	Float dx = p.GetPositionX() - term.GetPositionX()
	Float dy = p.GetPositionY() - term.GetPositionY()
	Float d = Math.Sqrt(dx * dx + dy * dy)
	If d > 0.01
		p.MoveTo(term, dx / d * TerminalStandOff, dy / d * TerminalStandOff, 0.0, False)
		Utility.Wait(1.0)
	EndIf
	p.SetAngle(0.0, 0.0, p.GetAngleZ() + p.GetHeadingAngle(term))
	Utility.Wait(1.0)
	Line("SKTR|H006|NOTE terminal dist=" + p.GetDistance(term) + " heading=" + p.GetHeadingAngle(term) + " player=" + p.GetPositionX() + "," + p.GetPositionY() + "," + p.GetPositionZ() + " angle=" + p.GetAngleZ() + " terminal=" + term.GetPositionX() + "," + term.GetPositionY() + "," + term.GetPositionZ() + " terminal_angle=" + term.GetAngleZ())
EndFunction

; The console takes a quest by its load-order FormID (FD<medium slot><local ID>), never by EditorID at runtime (b10 X7:
; "Item 'SkTr_DebugCmd' not found"). Logs the ID the game itself gives the quest; wp006_runs.py console-id derives the
; same from the profile and compares.
Function ConsoleIds()
	Quest cmd = Game.GetFormFromFile(DebugCmdFormId, CorePlugin) as Quest
	Check("debugcmd-console-id", cmd != None, "id=" + DebugCmdFormId)
	If cmd != None
		Line("SKTR|H006|NOTE console setstage " + Utility.IntToHex(cmd.GetFormID()) + " 20 quest=" + cmd)
	EndIf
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
	Line("SKTR|H006|NOTE sq_playership running=" + sq.IsRunning() + " waited=" + waited)
	SpaceshipReference frontier = sq.Frontier_ModularREF as SpaceshipReference
	ObjectReference marker = sq.NewAtlantisShipLandingMarker
	Line("SKTR|H006|NOTE frontier=" + frontier + " marker=" + marker)
	If frontier == None
		Check("homeship-given", False, "Frontier_ModularREF is None")
		Return
	EndIf
	sq.ResetHomeShip(frontier)
	Bool ok = WaitHomeShip(frontier, 20.0)
	If !ok && marker != None
		; second try: place and enable the ship first (as debugMovePlayerShip does), then hand it over again
		Line("SKTR|H006|NOTE homeship not set after ResetHomeShip; placing the ship and trying once more")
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
