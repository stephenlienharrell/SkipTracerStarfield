ScriptName SkTr:BadGuardCall extends Quest
Guard LedgerGuard ProtectsFunctionLogic
SkTr:RosterQuest Property Roster Auto Const Mandatory
Int Price

Function AddPrice(Int a)
    LockGuard LedgerGuard
        Price += a
        Roster.NoteBounty(Price)
    EndLockGuard
EndFunction
