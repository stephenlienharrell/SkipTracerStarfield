# WP-016 gate results: ship state reads (G-03, G-05, G-21, G-22)

Part file for `docs/gate-results.md` (the orchestrator merges it after the node is verified). Cloud leaf
leaf-wp-016.1 built the test and wrote this page; the answers come from one PC session, leaf-wp-016.2
(`docs/parts/WP-016/bor-run.md`). Until that run, every gate below is **open**: the answers block at the end is
filled by `tools/gates/wp-016/record-answer.mjs --write --update-doc` from the session log, never by hand.

## The questions the bor run answers (each Yes, Partial or No, with evidence and the branch it picks)

| Gate | Question | Yes branch | Fallback (No) |
|---|---|---|---|
| G-03 | Does Papyrus read `MS04_MantisShip_PartCount` on the player's home ship: >= 1 with the Razorleaf as home ship, 0 with another ship? | Marker detection works with other mods: read the AV on `Game.GetPlayerHomeSpaceShip()`; the vanilla condition form `MS04_Player_MantisCheck` can be used in our conditions | Razorleaf base-form check only |
| G-05 | Does Papyrus read ship speed and engine power allocation? | "Run silent" hiding (D58): engines at zero power read with `GetPartPower`, stillness from position samples | Land, dock, grav-jump or jammer only (the run-silent option is omitted, F-33) |
| G-21 | Does Papyrus detect a home-ship change and a stolen or unregistered home ship? | Ship-heat tells (D57): a stored home-ship ref per player plus `OnHomeShipSet`; unregistered = `SpaceshipRegistration` 0 | Jammer module and beacon scrub only |
| G-22 | Does a ship module carry an actor value that reads on the home ship? | Jammer and transponder modules carry an AV read on the home ship | Cargo items instead of modules (also the uninstall-safe branch, RT-14) |

Partial means part of the question is shown (the rule for each is below); the orchestrator's review (WP-026) picks
the branch for a Partial. A well-evidenced No meets the gate (MASTER-PLAN §1.1, gate-check WPs).

## How the session decides (rules of `tools/gates/wp-016/lib.mjs`, `answers()`)

One self-quitting game session from `coc NewAtlantisSpaceport` with the throwaway plugin `SkTr_Proto_WP016.esm`.
Five test ships are spawned in turn in front of the player (`PlaceShipAtMeOffset`), each read on its reference, then
made the home ship (`AddPlayerOwnedShip`, `Game.TrySetPlayerHomeSpaceShip`) and read again through
`Game.GetPlayerHomeSpaceShip()`:

| Tag | Ship | What it shows |
|---|---|---|
| vRazor | vanilla Razorleaf `MantisShip_Template` 02CC6C (winning record in BlueprintShips-Starfield.esm) | the marker on the real Mantis ship |
| vCamulus | vanilla Camulus `SE_ZW15LegendaryEclipticShipBuilt_Template` 054511 | a vanilla ship that is not the Mantis |
| cPlain | our copy of the Razorleaf without its ship-level marker entry | control: 0 for both AVs |
| cModAV | the same copy with one part (the shielded cargo hold 26512F) swapped for our module copy carrying our AV `SkTr_Proto016_ModuleAV` = 1 | G-22 |
| cModMantis | the same with a module copy carrying `MS04_MantisShip_PartCount` = 1 | the optional transponder module of D44/F-59 |

- **G-03 Yes** when the home-ship read is >= 1 with vRazor and 0 with vCamulus and `MS04_Player_MantisCheck.IsTrue()`
  agrees (true, false). Partial when the AV reads right on the home ship but the condition form disagrees, or reads
  right only on the references. No when the Razorleaf reads 0. The transponder result (cModMantis) is recorded with it.
- **G-05**: power is Yes when `GetPartCount(1)` >= 1 on the home ship, `GetPartPower(1, i)` reads every engine and
  `SetPartPower(1, 0, 0)` reads back 0 and then the old value. Speed is Yes when position samples every 0.5 s read
  < 0.5 m/s on a landed ship and > 1 m/s while a ship takes off (`TakeOff()`); Partial when the still ship reads
  still but the take-off does not move it, or when a vanilla message box paused the game during a sample. G-05 is
  Yes when both are Yes, No when neither is Yes or Partial, else Partial. The engine has no current-speed AV:
  `SpaceshipEnginePartMaxForwardSpeed` is the design maximum (vanilla `SY_TestPilot01_Script` sets it as such); it is
  logged for context only. Measured at a spaceport (landed and taking off), not in space.
- **G-21**: change is Yes when every home-ship switch (at least 2) fires the player's `OnHomeShipSet` with the new
  ship and the previous ship and a polled `GetPlayerHomeSpaceShip()` sees it; Partial when only one of the two works.
  Unregistered is Yes when every newly owned ship reads `SpaceshipRegistration` 0 and reads 1 after `SetValue`
  (vanilla's own test: `MQ_TutorialQuestScript.psc` reads `GetValue(SpaceshipRegistration) == 0` for unregistered
  owned ships; `QF_MS04` sets it to 1 when the Razorleaf is given). G-21 is Yes when both are Yes.
- **G-22 Yes** when our module's AV reads >= 1 on cModAV as the home ship and 0 on cPlain; Partial when it reads only
  on the reference or cModAV did not spawn; No when the module ship reads 0.

In-game controls (their own gate): `SetValue(SpaceshipRegistration, 1)` reads back 1 (GetValue on a ship reference sees
values), every AV read is a value (not -1, the unresolved-form marker), vCamulus reads 0 for the Mantis AV and cPlain 0
for both AVs.

## Already read in the cloud (evidence level READ)

- The Razorleaf's marker sits on the **ship form's own property sheet** (`BGSPropertySheet_Component`,
  `MS04_MantisShip_PartCount` = 1, research/xedit-lookups/2_mantis_full_dumps.txt:10440), not on any of its parts;
  vanilla parts do carry property sheets (for example mass), which is why G-22 asks whether a part's entry reaches
  the ship.
- The Papyrus API the test uses exists as called (28 checks, `tools/gates/wp-016/check-api.mjs`, pinned vanilla
  sources): `GetPartCount`/`GetPartPower`/`SetPartPower` (part types 0 weapons, 1 engine, 2 shields, 3 grav drive,
  4 generator), `Actor.OnHomeShipSet` and its alias forms, `ConditionForm.IsTrue`, `Game.TrySetPlayerHomeSpaceShip`,
  `GetPlayerOwnedShips`, `IsPlayerSpaceshipOwner`.
- `SQ_PlayerShip` handles every home-ship change: it disables the previous home ship when it is not docked and, the
  first time, sets its tutorial stage, whose fragment shows `Tutorial_NewHomeShip02`. A message box pauses
  `Utility.Wait`, so the harness waits with `Utility.WaitMenuPause` and logs any box.
- A coc start has no home ship (WP-005, PROVEN); the first switch therefore has no previous ship.

## Open questions this test does not answer (for the review, not decisions)

- Does the Razorleaf keep its marker after the player edits it in the ship builder? The marker is on the ship form,
  and an edited ship may get a new runtime base. Testing it needs the ship builder (screen) or a played save with the
  Razorleaf; it changes only whether D44's step (2) base-form fallback must also cover edited ships.
- Does a part the player installs through the ship builder reach the ship the same way as a part in a blueprint?
  That is G-53's test (WP-035, the Camulus Fire Control module); this session covers blueprint ships only.
- A ship captured by boarding is not made here; WP-015's release guard (boards and takes the pilot seat) can log its
  `SpaceshipRegistration` value to confirm captured ships read 0.

## Measured answers

<!-- answers:begin -->

Measured on bor from `tests/gates/WP-016/evidence/session/SkTr_Harness016.user.log` (controls ok).

| Gate | Answer | Why | Branch |
|---|---|---|---|
| G-03 | **Yes** | the AV reads >= 1 through Game.GetPlayerHomeSpaceShip() with the Razorleaf as home ship and 0 with the Camulus; the vanilla condition form MS04_Player_MantisCheck agrees | Marker detection works with other mods (read the AV on the home ship; MS04_Player_MantisCheck usable in conditions) |
| G-05 | **Yes** | power: Yes (GetPartCount(1)=1 engines, GetPartPower read 0, and followed SetPartPower to 0 and back); speed: Yes (position sampling: 0.000000 m/s landed, up to 393.149261 m/s taking off); measured at a spaceport (landed and taking off), not in space | "Run silent" hiding (engine power read with GetPartPower; stillness from position samples) |
| G-21 | **Yes** | home-ship change: Yes (5 switches, OnHomeShipSet with the right ship and previous ship on 5, polled change on 5); unregistered: Yes (SpaceshipRegistration 0 on every newly owned ship, settable to 1, as vanilla MQ_TutorialQuestScript tests it) | Ship-heat tells (D57): stored home-ship ref per player + OnHomeShipSet; unregistered = SpaceshipRegistration 0 |
| G-22 | **No** | a ship built with our module reads 0.000000 for the module's AV (the module's property sheet does not reach the ship) | Cargo items instead of modules (fallback; also the uninstall-safe branch, RT-14) |

G-03 transponder module (F-59): No. G-05 power Yes, speed Yes. G-21 change Yes, unregistered Yes.

<!-- answers:end -->
