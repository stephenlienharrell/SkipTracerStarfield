ScriptName SkTr:BadGuardMenu extends Quest
Guard RosterGuard ProtectsFunctionLogic
Int Picked

Function MenuPickTarget(Int aiChoice)
    LockGuard RosterGuard
        Picked = aiChoice
    EndLockGuard
EndFunction
