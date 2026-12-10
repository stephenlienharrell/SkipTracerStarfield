# Vanilla lines the WP-005 harness relies on to give a coc start a home ship (data, not instructions)

Source: GitHub `rux616/modding-sf1-scripts-vanilla`, tag `Starfield-v1.16.244.0-23518663` (game 1.16.244, the version
on bor), folder `Source/`. Blob SHA-1s at that tag: `SQ_PlayerShipScript.psc` 489731d86ddc2eb0658f7567a89e5f0e6c961497,
`MQ101Script.psc` e908a6bf8d491e292e4e186ac4e996da3adff358, `Game.psc` 50b69b844b8a83cdbab443a32e43c3e4145555ce.
Copied 2026-12-10 by the WP-005 fix builder (leading whitespace trimmed); quoted only as far as needed to cite.
FormIDs from the SF1Edit lookups of Starfield.esm (project research/xedit-lookups/raw, alias_hits and dumps):
`SQ_PlayerShip "Aliases for the Player's Current Ship" [QUST:000174A2]`; `Frontier_ModularREF [REFR:0003F7E8]` (places
`Constellation_Frontier_Template [GBFM:0000B730]`, in the Argos Extractors Mining Outpost world).
Evidence level READ: nothing here has run on the PC yet. `tools/gates/wp-005/check-homeship.mjs` keeps the harness's
calls and the cites in the harness and in `docs/parts/WP-005/handbook-notes.md` in step with these lines; with
`--vanilla <Source folder>` it also compares every line below with the vanilla files on disk.

```
MQ101Script.psc:117: ; all of this requires SQ_PlayerShip to be running and this quest to NOT still be starting
MQ101Script.psc:119: if SQ_PlayerShip.IsRunning() == false
MQ101Script.psc:144: SpaceshipReference FrontierShipREF = Alias_BarrettShip.GetShipRef()
MQ101Script.psc:145: SQ_PlayerShip.ResetHomeShip(FrontierShipREF)
SQ_PlayerShipScript.psc:148: ObjectReference Property Frontier_ModularREF Mandatory Const Auto
SQ_PlayerShipScript.psc:154: ObjectReference Property NewAtlantisShipLandingMarker Mandatory Const Auto
SQ_PlayerShipScript.psc:410: Function ResetPlayerShip(SpaceshipReference newPlayerShip)
SQ_PlayerShipScript.psc:455: Function ResetHomeShip(SpaceshipReference newHomeShip)
SQ_PlayerShipScript.psc:456: Trace(self, "ResetHomeShip newHomeShip=" + newHomeShip)
SQ_PlayerShipScript.psc:457: ; if no player ship, call that first
SQ_PlayerShipScript.psc:458: if PlayerShip.GetRef() == None
SQ_PlayerShipScript.psc:459: ResetPlayerShip(newHomeShip)
SQ_PlayerShipScript.psc:460: endif
SQ_PlayerShipScript.psc:461: SpaceshipReference oldHomeShip = HomeShip.GetShipRef()
SQ_PlayerShipScript.psc:462: if newHomeShip != oldHomeShip && newHomeShip.HasKeyword(CannotBeHomeShip) == false && newHomeShip.HasKeyword(IsStarstation) == false && newHomeShip.HasKeyword(SpaceshipImmobile) == false
SQ_PlayerShipScript.psc:463: Game.TrySetPlayerHomeSpaceShip(newHomeShip)
SQ_PlayerShipScript.psc:469: endFunction
SQ_PlayerShipScript.psc:783: Event Actor.OnHomeShipSet(Actor akSource, SpaceshipReference akShip, SpaceshipReference akPrevious)
SQ_PlayerShipScript.psc:789: HomeShip.ForceRefTo(akShip)
SQ_PlayerShipScript.psc:1149: SpaceshipReference Function DebugGetHomeShip()
SQ_PlayerShipScript.psc:1167: Debug.MessageBox(warnstring)
SQ_PlayerShipScript.psc:1209: SpaceshipReference Function DebugCreateHomeShipLanded(ObjectReference ReferenceToPutShipAt = None)
SQ_PlayerShipScript.psc:1210: ResetHomeShip(Frontier_ModularREF as SpaceshipReference)
SQ_PlayerShipScript.psc:1213: ReferenceToPutShipAt = NewAtlantisShipLandingMarker
SQ_PlayerShipScript.psc:1216: SpaceshipReference homeshipRef = DebugGetHomeShip()
SQ_PlayerShipScript.psc:1220: debugMovePlayerShip(homeshipRef, ReferenceToPutShipAt)
SQ_PlayerShipScript.psc:1223: EndFunction
SQ_PlayerShipScript.psc:1227: function debugInitializeHomeShip(SpaceshipReference frontierRef)
SQ_PlayerShipScript.psc:1228: SpaceshipReference homeShipRef = HomeShip.GetShipRef()
SQ_PlayerShipScript.psc:1229: if homeShipRef == None
SQ_PlayerShipScript.psc:1230: ResetHomeShip(frontierRef)
SQ_PlayerShipScript.psc:1244: function debugMovePlayerShip(SpaceshipReference frontierRef, ObjectReference ShipLandingMarker)
SQ_PlayerShipScript.psc:1245: SpaceshipReference shipRef = frontierRef
SQ_PlayerShipScript.psc:1246: shipRef.moveto(ShipLandingMarker)
SQ_PlayerShipScript.psc:1247: shipRef.setlinkedref(ShipLandingMarker, CurrentInteractionLinkedRefKeyword )
SQ_PlayerShipScript.psc:1248: shipRef.Enable()
SQ_PlayerShipScript.psc:1249: endfunction
Game.psc:483: bool Function TrySetPlayerHomeSpaceShip(ObjectReference akHomeShip) native global
Game.psc:486: SpaceshipReference Function GetPlayerHomeSpaceShip() native global
```
