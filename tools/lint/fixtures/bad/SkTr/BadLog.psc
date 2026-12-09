ScriptName SkTr:BadLog extends Quest
Int Price

Function Report()
    SkTr:Log.Info("Ledger", "price is now " + Price)
EndFunction
