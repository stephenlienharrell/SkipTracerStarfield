ScriptName SkTr:RosterAlias_Hunter extends ReferenceAlias
{ Fixture (leaf-prep-b1-tooling:G13): ref arrays are allowed in alias scripts. }

Actor[] Escorts
ObjectReference Property HoldingMarker Auto Const

Event OnAliasInit()
    Escorts = new Actor[0]
EndEvent
