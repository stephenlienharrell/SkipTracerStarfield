# WP-012 Part C stopped at the scar pick (bor, b22)

`wp012_runs.py picks` refuses: Starfield.esm holds no HDPT with "scar" in its EditorID (lookup012.txt: 19 matches, all
beards). The run sheet makes another scar a decision, so no stand-in was picked and Parts C, D and F did not run.

Read-only scan of Starfield.esm (all 230 HDPT records, by PNAM type): eyebrows 25, hair 92, heads 9, eyes 7 + 7, teeth 3,
misc 27 (eyelashes, tears), jewelry 34, eyelashes top 4, facial hair 19, hair front 3. None is a scar, wound or tattoo.
Scars are AVMD records (material modulation): ComplexGroup_Scars 008743, SimpleGroup_Scars_color 0154B6,
SimpleGroup_Scars_normal 01921D, SimpleGroup_scars_ao 019223, SimpleGroup_scars_rough 019229.
So ChangeHeadPart cannot add a scar with vanilla records.

Decision needed (either way the rest of the package can run):
- a stand-in head part that proves ChangeHeadPart persists (for example 1227D4 Human_Male_Jewelry_Bridge_01_M, or a beard
  such as 1150DC Human_Male_Beard_Wildman; hunter A's sex and copied appearance must match), with gate B3 and the pick rule
  reworded by the cloud; or
- drop the scar step from G-11 and set scars at build time in the hunter's face data.
