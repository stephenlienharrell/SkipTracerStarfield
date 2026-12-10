# Dev session (real-saves check, G31)
recorded_utc: 2026-12-10T04:16:15Z
profile: SkTr-dev
started_utc: 2026-12-10T03:42:00Z
finished_utc: 2026-12-10T04:15:47Z
what: dev Starfield through MO2 (SkTr-dev, coc qasmoke start). Session 1 (03:42-04:07Z): FH-8b runs, coc NewAtlantisSpaceport, console "save SkTr_G31_devsession" (save in qasmoke is refused: "No save created"), qqq. Sessions 2 and 3 (04:08-04:15Z) were FH-8b reruns without saves, quit with qqq. Before listing 03:41:47Z, after listing after all three.
result_saves: Stephen's real Saves\ and INIs hash equal before and after. The save SkTr_G31_devsession.sfs is in MO2\profiles\SkTr-dev\saves.
finding: the dev game rewrites StarfieldConsoleHistory.log in the real Documents\My Games\Starfield top level (2212 -> 2218 bytes). It is a console log, not a save or INI. ContentCatalog.txt in %LOCALAPPDATA% did not change this time (hash E9CC9870... before and after).
