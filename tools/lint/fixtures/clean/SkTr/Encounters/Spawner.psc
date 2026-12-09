ScriptName SkTr:Encounters:Spawner extends Quest
{ Fixture (leaf-prep-b1-tooling:G13): an encounter script that holds refs only in aliases and locals. }

RefCollectionAlias Property Alias_Grunts Auto Const Mandatory
Int Property SlotCount = 4 Auto Const

Function Clear()
    Int i = 0
    While i < Alias_Grunts.GetCount()
        ObjectReference r = Alias_Grunts.GetAt(i)
        r.Disable()
        r.Delete()
        i += 1
    EndWhile
    Alias_Grunts.RemoveAll()
EndFunction
