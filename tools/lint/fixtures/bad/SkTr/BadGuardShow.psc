ScriptName SkTr:BadGuardShow extends Quest
Guard MemoryGuard ProtectsFunctionLogic
Message Property SkTr_MSG_Alert Auto Const Mandatory
Int Seen

Function Announce()
    LockGuard MemoryGuard
        Seen += 1
        SkTr_MSG_Alert.Show()
    EndLockGuard
EndFunction
