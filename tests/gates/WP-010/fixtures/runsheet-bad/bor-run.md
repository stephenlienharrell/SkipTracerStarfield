# Control run sheet (check-runsheet.mjs must flag it)

```
node tools\gates\wp-010\check-nothing.mjs > tests\gates\WP-010\evidence\x.txt
type tests\gates\WP-010\evidence\x.txt | findstr OK
python3 tools\pc\sktr_xedit.py check-script tools\xedit\SkTr_WP010Records.pas
node tools/gates/wp-010/check-pas.mjs
```
