ScriptName SkTr:CoreQuest extends Quest
{ Fixture (leaf-prep-b1-tooling:G13): clean code for every script rule. ; Debug.Notification in a doc comment does not count. }

Guard LedgerGuard ProtectsFunctionLogic
Guard MemoryGuard ProtectsFunctionLogic
Guard RosterGuard ProtectsFunctionLogic

Message Property SkTr_MSG_Alert Auto Const Mandatory
Keyword Property SkTr_KW_Spawned Auto Const Mandatory
ReferenceAlias Property Alias_Hunter Auto Const Mandatory
Int[] PriceHistory
Int Price = 0
Int DataVersion = 1
SkTr:Log Property Log Auto Const Mandatory

Function Init()
    If Log.InfoOn()
        Log.Info("Core", "init version " + DataVersion)
    EndIf
    If Price > 0 && Log.ErrorOn()
        Log.Error("Core", "price " + Price + " before init")
    EndIf
    Log.Info("Core", "plain text needs no check")
    PriceHistory = new Int[0]
EndFunction

Function AddPrice(Int aiAmount)
    Int newPrice
    LockGuard LedgerGuard
        Price += aiAmount
        PriceHistory.Add(aiAmount)
        newPrice = Price
    EndLockGuard
    ; act after the guard: copy out, unlock, then act (rule c)
    Actor hunter = Alias_Hunter.GetActorRef()
    If hunter
        hunter.SetLinkedRef(Game.GetPlayer(), SkTr_KW_Spawned, False)
        hunter.SetLinkedRef(None, abPromoteParentRefr = false)
    EndIf
EndFunction

Function Nested()
    LockGuard LedgerGuard
        LockGuard MemoryGuard
            Price = Price + 1
        EndLockGuard
    EndLockGuard
    LockGuard RosterGuard, LedgerGuard
        Price = Math.Max(Price, 0) as Int
    EndLockGuard
EndFunction

; @menu
Function PickFromTerminal(Int aiChoice)
    TryLockGuard RosterGuard
        Price = aiChoice
    EndTryLockGuard
EndFunction

Function MenuShowAlert()
    Int choice = SkTr_MSG_Alert.Show()
    TryLockGuard LedgerGuard
        Price = choice
    EndLockGuard
EndFunction
