ScriptName SkTrProto:Echo extends ScriptObject
{WP-008 throwaway (plan/03 section 8.1, audit TP-34): the namespaced global script that proves cgf in Starfield.
Dev-only, never shipped: it lives under tests/gates/WP-008/bor/papyrus/, never under scripts/Source/, and runs only
with the throwaway plugin SkTr_Proto_WP008.esm in the dev MO2 mod SkTr-Proto-WP008.
Console lines (startup bat or a console visit):
  cgf "SkTrProto:Echo.Run" "hy-phen-ated"                      one argument, hyphenated, the two trailing ones left out
  cgf "SkTrProto:Echo.Run" "three-args" "b-two" "c-three"      all three
  cgf "SkTrProto:Echo.StartSeq" "W08" "20"                     asks the sequence quest for 20 steps
Every call writes one SKTR|ECHO|... line to Papyrus.0.log (Debug.Trace: the user log may not be open yet when the
call comes from the startup bat at the main menu).
No waits and no latent calls here: a global called by cgf never resumes after Utility.Wait (FH-9), so Run and
StartSeq only read and set globals and return. The sequence itself runs in SkTrProto:W08Seq's OnTimer event.
Globals are found by FormID because a global function has no properties; the IDs are the ones in
tests/gates/WP-008/bor/records/main/formids.lock.json (tools/gates/wp-008/check-specs.mjs compares them). This is a
throwaway exception to D131 (shipped scripts reach our forms through properties only).}

String Function PluginName() Global
    Return "SkTr_Proto_WP008.esm"
EndFunction

GlobalVariable Function Glob(Int aiLocalId) Global
    Return Game.GetFormFromFile(aiLocalId, PluginName()) as GlobalVariable
EndFunction

Float Function ValueOf(GlobalVariable akGlobal) Global
    If akGlobal
        Return akGlobal.GetValue()
    EndIf
    Return -1.0
EndFunction

; SkTr_Proto_W08_G_Order (0x801): a later line of the same console visit sets it to 2. If Run logs order=0 the call
; ran at once, before the next line; order=2 means it ran after the whole visit (after the console closed).
Function Run(String asA, String asB = "", String asC = "") Global
    GlobalVariable order = Glob(0x801)
    GlobalVariable count = Glob(0x80A)
    Float n = ValueOf(count)
    If count
        n += 1.0
        count.SetValue(n)
    EndIf
    Debug.Trace("SKTR|ECHO|run|a=" + asA + "|b=" + asB + "|c=" + asC + "|order=" + ValueOf(order) + "|count=" + n + "|rt=" + Utility.GetCurrentRealTime() + "|gametime=" + Utility.GetCurrentGameTime())
EndFunction

; Asks the always-running sequence quest SkTr_Proto_W08_Seq for asSteps steps (SkTr_Proto_W08_G_SeqRequest, 0x805)
; and marks the console as the starter (SkTr_Proto_W08_G_SeqStarter, 0x806 = 1). The quest polls the request on its
; own timer, so nothing here waits or starts a quest (Quest.Start blocks until the quest has started).
Function StartSeq(String asName, String asSteps = "20") Global
    GlobalVariable req = Glob(0x805)
    GlobalVariable who = Glob(0x806)
    Int steps = asSteps as Int
    If steps <= 0
        steps = 20
    EndIf
    If req && who
        who.SetValue(1.0)
        req.SetValue(steps as Float)
    EndIf
    Debug.Trace("SKTR|ECHO|startseq|name=" + asName + "|steps=" + steps + "|request_global=" + req + "|rt=" + Utility.GetCurrentRealTime())
EndFunction
