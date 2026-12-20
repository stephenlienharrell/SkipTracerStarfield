# WP-079: questions for Stephen

Written 2026-12-17 by the WP-079 builder. WP-079 turns the approved story drafts into build-ready text (`docs/text/`). Where no draft or decision covers a text, the builder does not write the story; it asks here. Each question is short, lists the options seen, and says which text rows wait on it (row ids are in `docs/text/text-index.csv`). Nothing here changes `story/decisions.md`; answers go through the story process. **All 18 questions were answered by Stephen on 2026-12-20** (his words and the reading of each are in the project files, `plan/asks/2026-12-17-story-text-questions.md`, section "Answers"; the second "1 b" is 10 b); each answer is under its question, and the approved drafts are in `approved-2026-12-20.md`.

A lean is only a suggestion. None of these blocks the M2 build of the quest skeletons; each blocks only the rows named.

## Q-01 The two Broker slates for betrayers (D227)

D227 asks WP-079 to draft both texts for your review. Both name the Counting Room's orbit (`[orbit]`, filled per arc) and neither says the words of Mags's closing beat.

- Debt slate (betrayer carries the price as a debt): "Your debt sold before the ink dried. I buy my own paper back. / Here's where: [orbit]. / Bring the money or don't. The room's open either way. - B."
- Receipt (betrayer pays at once): "RECEIPT - LOT [lot] / Account: [codename] / Settled at list price, at once. Stamped COLLECTED. / Curious where it went? [orbit]. The room's open. - B."

Options: (a) approve both as written; (b) approve with your edits; (c) ask for new drafts.
Rows: `SkTr_TXT_D227_DebtSlate`, `SkTr_TXT_D227_Receipt`.

**Answered 2026-12-20 (Stephen):** (a) both D227 slates approved as written. `SkTr_TXT_D227_DebtSlate` and `SkTr_TXT_D227_Receipt` are now basis `approved`, status cleared.

## Q-02 The Counting Room's orbit names

The narrative puts the Counting Room in "a non-aligned orbit", a different one per arc, but no file names either orbit. The objectives and the D227 slates print `[orbit]`.

Options: (a) the locations builder (WP-094) picks a non-aligned vanilla system per arc and the text prints its name; (b) you name the two orbits; (c) print coordinates only, no name.
Rows: `SkTr_TXT_Story_FollowTheMoney_S110_Obj1`, `SkTr_TXT_Story_FollowTheMoney_S110_Log`, `SkTr_TXT_Story_TopOfTheBoard_S120_Obj1`, both Q-01 rows.

**Answered 2026-12-20 (Stephen):** (a) WP-094 picks a non-aligned vanilla system per arc and the text prints its name. The rows keep `[orbit]` and say so in their notes.

## Q-03 Journal titles for five quests that have none

These quests show in the journal but no file names them: the capture escape, the kidnapping, a named hunter's closing raid, the Eleos contract and the Hollow Wake contract.

Options (one per line; Claude's suggestions, pick or replace):
- escape: "Slipped" / "Out of the Cell" / "Jailbreak"
- kidnapping: "Ransom" / "Held for Ransom" / "Taken"
- closing raid: "Last Address: [hunter]" / "Track: [hunter]" / "Closing the File"
- Eleos contract: "Time Still Running" / "The Eleos Warrant"
- Hollow Wake contract: "Dead Freighter" / "The Hollow Wake"

Rows: the objectives of `SkTr_Story_Escape`, `SkTr_Story_Kidnap`, `SkTr_Story_ClosingRaid`, `SkTr_Contract_Eleos`, `SkTr_Contract_HollowWake` (titles missing; stage maps mark them).

**Answered 2026-12-20 (Stephen):** (a) Out of the Cell; Held for Ransom; Last Address: [hunter]; The Eleos Warrant; The Hollow Wake. Rows `SkTr_TXT_Story_Escape_Title`, `SkTr_TXT_Story_Kidnap_Title`, `SkTr_TXT_Story_ClosingRaid_Title`, `SkTr_TXT_Contract_Eleos_Title`, `SkTr_TXT_Contract_HollowWake_Title`.

## Q-04 Job slates from Mags at the dock

`plumb-and-mags.md` Mags 8 says "every job's detail is on its slate", but no slate text exists for the small dock jobs (cargo runs, protection, a rival crew's stash) or for the *Big Score*, *Top of the Board* and *Delivery* briefings.

Options: (a) Claude drafts the slates in `story/content/` for your review; (b) no slates: her voiced lines plus the quest objectives carry the briefing; (c) one short template slate per job type ("JOB: [type]. Where: [place]. Pay: [amount]. - M.C.").
Rows: stage map `SkTr_Story_FleetJobs` (no text rows yet).

**Answered 2026-12-20 (Stephen):** (b) no dock job slates: Mags's voiced lines and the quest objectives carry the briefing. Recorded on the `SkTr_Story_FleetJobs` stage map and in `docs/text/coverage.json`.

## Q-05 Venator: the Broker's card for Fleet players, and band-4 hails

G-18 says Fleet players get the Venator title "from the Broker (TEXT card)", but the card has no copy, and no Venator-specific band-4 hail exists beyond broker.md B-4 ("You're top of the board. I'm told the view is nice. - B.").

Options: (a) Claude drafts the card (for example "Top mark. They call it Venator. I call it inventory. - B."); (b) reuse the B-4 band-4 hail as the card; (c) Fleet players get the same plain title message as everyone else.
Rows: `SkTr_TXT_Venator_Earned` (note).

**Answered 2026-12-20 (Stephen):** (a) the Broker's card, approved: `SkTr_TXT_Venator_BrokerCard`.

## Q-06 Gossip from vanilla people (the bartender)

The narrative has "a bartender mentions that someone was asking about your ship". Vanilla people may only speak their own recorded lines (D25, D140), and no line was picked for this.

Options: (a) device text only, as built (`SkTr_TXT_Tell_AskedAboutShip`); (b) the dialogue process looks for a whole vanilla bartender line; (c) drop the bartender beat.
Rows: `SkTr_TXT_Tell_AskedAboutShip`.

**Answered 2026-12-20 (Stephen):** (b) the dialogue process looks for a whole vanilla bartender line; `SkTr_TXT_Tell_AskedAboutShip` stays as the device text if none fits.

## Q-07 Which Broker card follows Delgado's Deal (T2)

Two approved files disagree: the narrative (sections 6 and 10) and `broker.md` B-15 give "He paid. You took it. Everyone owes someone. - B."; `deal-scenes.md` DS-1 beat D-7 gives "He paid with my money. I'll take it out of his. - B."

Options: (a) the narrative's line; (b) the Deal scene's line; (c) both, one as the epilogue card and one the day after.
Rows: `SkTr_TXT_Deal_DS1_BrokerCard` (and index row `TEXT_Broker_B15_2`).

**Answered 2026-12-20 (Stephen):** (c) both: the B-15 card (`TEXT_Broker_B15_2`) is the epilogue card and `SkTr_TXT_Deal_DS1_BrokerCard` follows the day after.

## Q-08 The "not before" milestones in the settings

F-04 lists the "not before" start milestones as an inferred list ("after leaving Vectera, after One Small Step, after level N").

Options: (a) those three; (b) add more (name them); (c) only "after leaving Vectera" plus a level number.
Rows: `SkTr_TXT_Settings_NotBefore`.

**Answered 2026-12-20 (Stephen):** (a) after leaving Vectera, after One Small Step, after level N: `SkTr_TXT_Settings_NotBefore_Vectera`, `_OneSmallStep`, `_Level`.

## Q-09 Flavour text for reward items

No file has flavour text for the 18 signature uniques or the named items. The descriptions built here say only what the item does.

Options: (a) Claude drafts one short line per item for your review; (b) function-only descriptions, as built; (c) no description.
Rows: every `SkTr_TXT_Item_*` row (note).

**Answered 2026-12-20 (Stephen):** (a) one flavour line per item, approved with Stephen's five edits: the 28 `SkTr_TXT_Item_*_Flavour` rows.

## Q-10 The name of the F4 Commendations line

D234 (Q-05) makes the Fleet records an F4 betrayer hands over "a Commendations line", but the line has no name. The row uses "Fleet Records Delivered" as a stand-in.

Options: (a) "Fleet Records Delivered"; (b) "Turned Evidence"; (c) "Collected Twice".
Rows: `SkTr_TXT_Commendation_F4Records`.

**Answered 2026-12-20 (Stephen):** (b) "Turned Evidence" (`SkTr_TXT_Commendation_F4Records`).

## Q-11 Who is the *Sworn* target?

The narrative says the *Sworn* target (a quartermaster running stolen Aurora out of a Freestar settlement) has a name and dossier in `story/content/`. The only name there is Corwin Ashe, listed in misc-gaps G-21 as the "*Sworn* quartermaster" who "hands out the starting kit", which reads like a Tracker kit officer, not the target.

Options: (a) Corwin Ashe is the target (and the kit comes from someone else); (b) Corwin Ashe hands out the kit, and the target needs a name and dossier (Claude drafts); (c) the target stays unnamed (the objectives already say "the target").
Rows: the `SkTr_Story_Sworn` objectives (they say "the target").

**Answered 2026-12-20 (Stephen):** (b) Corwin Ashe hands out the kit; the target is Halden Vane, dossier `SkTr_TXT_Story_Sworn_Dossier`.

## Q-12 The escort captain's slate in *Big Score*

The narrative says the escort captain's name and slate are in `story/content/`. The name is there (Captain Rafe Dunmore, G-21); the slate text is not. The slate is the midpoint proof: the Broker's stamp on a sale to the Alliance, dated the day before the Fleet bought the route.

Options: (a) Claude drafts it; (b) the Broker's midpoint card alone carries it, and the journal entry states the proof.
Rows: `SkTr_TXT_Story_BigScore_S060_Obj1` (reads "Read the escort captain's slate").

**Answered 2026-12-20 (Stephen):** (a) the escort captain's slate, approved: `SkTr_TXT_Story_BigScore_EscortSlate`.

## Q-13 The parley invitations

G-12 says the parley arrives "as a courier slate inviting the player to the diner". No slate text exists for Brask's noodle-counter invitation or for Patience's channel.

Options: (a) Claude drafts both (in each hunter's own voice; they mention only their own history with the player); (b) the hail or comms line opens the parley and no slate is used.
Rows: `SkTr_TXT_Story_FollowTheMoney_S005_Obj1`, `SkTr_TXT_Story_BigScore_S080_Obj1`.

**Answered 2026-12-20 (Stephen):** (a) both invitations, approved: `SkTr_TXT_Story_FollowTheMoney_ParleyBrask`, `SkTr_TXT_Story_BigScore_ParleyPatience`.

## Q-14 The T3 Mercy slate "in the leader's handwriting"

Narrative section 10 (T3): "You get a slate months later from someone with the leader's handwriting. It is not a thank-you." No text exists.

Options: (a) Claude drafts it; (b) drop the slate and keep only the Broker's card.
Rows: epilogue stage 130 in `docs/text/stage-maps.json` (no text row).

**Answered 2026-12-20 (Stephen):** (a) the T3 Mercy slate, approved: `SkTr_TXT_Epilogue_T3_LeaderSlate` (stage 130).

## Q-15 Save-keyed clients from the vanilla Fleet questline (D230)

D230 lets Burden of Proof evidence, Mathis, Rake and Estelle outcomes change who a slate says hired the hunter, and why. No CLIENT or REASON text exists for them, nor a REASON line for the side clients of D69 (Ryujin, R. Hope, Hephaestus).

Options: (a) Claude drafts the CLIENT and REASON lines (client and reason only, D230); (b) only the existing side-client names, with the hunter's own REASON line.
Rows: `SkTr_TXT_SideClient_1`, `SkTr_TXT_SideClient_2` and the missing ones.

**Answered 2026-12-20 (Stephen):** (a) CLIENT and REASON lines, approved: the 14 `SkTr_TXT_FleetOutcome_*` rows and the side-client REASON rows `SkTr_TXT_SideClient_Ryujin_Reason`, `_RHope_Reason`, `_Hephaestus_Reason`.

## Q-16 Board-contract postings for ordinary targets

The narrative sketches board targets (a clerk who swears the GalBank account was hers; a Freestar deserter; a Tracker who quit and runs a clinic in Cydonia; a target who offers more to leave), but only the Eleos and Hollow Wake postings have text.

Options: (a) Claude drafts a small set of postings for your review; (b) the vanilla bounty generator's targets with our CLIENT line only; (c) the hand-built ones only.
Rows: `SkTr_TXT_Contract_Eleos`, `SkTr_TXT_Contract_HollowWake` exist; others missing.

**Answered 2026-12-20 (Stephen):** (a) six board postings, approved: `SkTr_TXT_Board_Okafor`, `_Saeks`, `_Kell`, `_Petrakis`, `_Achterberg`, `_Marrow`.

## Q-17 Juno Sayle's red book

`juno-sayle.md` SJ-2 step 4: a kill loots "the red book (a lore item; the 'Account' pages list only the player)". No book text exists.

Options: (a) the book prints her invoice (T-J3) as its Account page; (b) Claude drafts a short book.
Rows: none yet.

**Answered 2026-12-20 (Stephen):** (a) the red book prints Juno's invoice (T-J3) as its Account page: `SkTr_TXT_Juno_RedBook`.

## Q-18 Who gives *Sworn*

The narrative (section 6) and warning W1 say Agent No. 1 offers *Sworn*; misc-gaps G-17 (D220) says Plumb gives it in person at the Trackers' office.

Options: (a) Agent No. 1 offers it and Plumb is introduced in the same scene (the dialogue index already has both); (b) Plumb alone gives it.
Rows: `SkTr_TXT_Story_Sworn_S010_Obj1` (reads "Get your Sworn contract at Trackers HQ", true either way), `SkTr_TXT_Warn_W1_Sworn`.

**Answered 2026-12-20 (Stephen):** (a) Agent No. 1 offers *Sworn* and Plumb is introduced in the same scene (notes on `SkTr_TXT_Story_Sworn_S010_Obj1`, `when` of `SkTr_TXT_Warn_W1_Sworn`, Sworn stage 10).
