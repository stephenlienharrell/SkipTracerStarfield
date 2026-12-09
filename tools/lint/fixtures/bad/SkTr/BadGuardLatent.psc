ScriptName SkTr:BadGuardLatent extends Quest
Guard LedgerGuard ProtectsFunctionLogic
Int Price

Function AddPrice(Int a)
    LockGuard LedgerGuard
        Price += a
        Utility.Wait(1.0)
    EndLockGuard
EndFunction
