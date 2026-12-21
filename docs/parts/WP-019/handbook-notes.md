# WP-019 handbook notes (general lessons; added to general/bethesda-modding-handbook.md "Lessons from WP-019")

- **No Papyrus call starts or ends Starfield's in-system cruise.** The script API has `Game.IsCruiseModeActive()`,
  `Game.IsCruiseModeControlsEnabled()`, `InputEnableLayer.EnableCruiseMode(bool)` (the vanilla cruise tutorial hides
  cruise with its own layer), `SetCruiseModeRequiresFarTravel`, `OnShipCruiseArrival` and the change-location story
  event's `abIsSpaceCruiseEvent`; nothing named exit/stop/end. Whether disabling cruise on a layer drops an active
  cruise is an in-game test. [READ (vanilla sources 1.16.244); test INFERRED]
- **Vanilla cruise interdictions are Story Manager space encounters**: the Free Lanes add-on hangs its own SE branch
  under the base game's `SE_GeneralBranch` (by its own parent field, no override of the parent) and reuses 21 older
  base-game space encounters there; the encounter scripts only grav-jump ships in (`EnableWithGravJump`) and start
  combat. The drop out of cruise is engine or data, not script. [READ (SF1Edit, scripts)]
- **Planet Content Manager records**: `PCMT` root lists branches; `PCBN` branch lists children (`PCCB`) and also names
  its own parent (`PRTN`) and previous sibling (`PRVN`); `PCCN` content node points to an overlay worldspace, a pack-in
  or a leveled pack-in and names its parent. Because parents list children, check whether a new node needs a parent
  override before relying on the Story Manager habit of "child names parent". Mutagen 0.54.4 models all three.
  [READ (xEdit wbDefinitionsSF1.pas, Mutagen reflection)]
- **Long-running test harness**: start the run from a one-shot `StartTimer` in `OnQuestInit` instead of looping inside
  `OnQuestInit`; events (here `OnLocationChange`) still arrive while the run waits in `Utility.Wait`. [INFERRED]
- **A harness that waits for a human or computer-use pilot** (poll a state such as cruise every 0.5 s with a long
  timeout, then act and log) lets one test serve both; add a hold-and-recheck control so a state that ends by itself is
  never counted as your script's effect. [INFERRED]
- **`AddWorldSpaceToPlanetBiome`** (console) forces an overlay onto a planet for a quick look, but bypasses the PCM's
  choice, so it cannot prove PCM placement. [REPORTED (community tutorial)]
