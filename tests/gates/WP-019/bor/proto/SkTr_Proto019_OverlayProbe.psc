ScriptName SkTr_Proto019_OverlayProbe extends ObjectReference
{Dev-only probe for WP-019 G-30 (leaf-wp-019.2). Attached in the Creation Kit to the probe activator
SkTr_Proto019_OverlayProbeAct, one reference of which sits inside the test overlay of the dev-only plugin
SkTr_Proto_WP019_PCM.esm (docs/parts/WP-019/bor-run.md Part B, CK session). The Planet Content Manager places the
overlay on a planet; when the probe's 3D loads it writes one line to the harness user log, so the session log shows
that our content was placed, where, and in which location. Never shipped (lives in tests/gates/WP-019/bor/proto/).
Lines (user log LogName, shared with SkTr_Proto019_Harness):
  SKTR|H019|overlay|loaded ref=<self> loc=<location> overlay_kw=<bool> test_kw=<bool> planet=<planet> dist=<m>
  SKTR|H019|overlay|unloaded ref=<self>}

Keyword Property LocTypeOverlay Auto Const
{vanilla LocTypeOverlay (the overlay location keyword of the community PCM tutorial); filled in the CK}
String Property LogName = "SkTr_Harness019" Auto Const
Keyword Property TestKeyword Auto Const
{our own test location keyword SkTr_Proto019_OverlayKW, filled in the CK}

Event OnLoad()
	Debug.OpenUserLog(LogName)
	Location here = GetCurrentLocation()
	Bool overlayKw = False
	Bool testKw = False
	If here
		If LocTypeOverlay
			overlayKw = here.HasKeyword(LocTypeOverlay)
		EndIf
		If TestKeyword
			testKw = here.HasKeyword(TestKeyword)
		EndIf
	EndIf
	String s = "SKTR|H019|overlay|loaded ref=" + Self + " loc=" + here + " overlay_kw=" + overlayKw + " test_kw=" + testKw + " planet=" + GetCurrentPlanet() + " dist=" + GetDistance(Game.GetPlayer())
	Debug.TraceUser(LogName, s)
	Debug.Trace("SkTr_Proto019_OverlayProbe " + s)
EndEvent

Event OnUnload()
	String s = "SKTR|H019|overlay|unloaded ref=" + Self
	Debug.TraceUser(LogName, s)
	Debug.Trace("SkTr_Proto019_OverlayProbe " + s)
EndEvent
