ScriptName SkTr:BadGuardOrder extends Quest
Guard LedgerGuard ProtectsFunctionLogic
Guard RosterGuard ProtectsFunctionLogic
Int Count

Function Move()
    LockGuard RosterGuard
        LockGuard LedgerGuard
            Count += 1
        EndLockGuard
    EndLockGuard
EndFunction
