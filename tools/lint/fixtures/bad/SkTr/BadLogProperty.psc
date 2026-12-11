ScriptName SkTr:BadLogProperty extends Quest
{ Fixture (leaf-wp-007.1:G6): WP-005-style Log property calls that build text outside the level check. }
SkTr:Log Property Log Auto Const Mandatory
Int Price

Function Report()
    Log.Info("Ledger", "price is now " + Price)
    If Price > 0
        Log.Warn("Ledger", "still " + Price)
    EndIf
EndFunction
