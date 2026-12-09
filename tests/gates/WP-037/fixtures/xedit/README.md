# xEdit run fixtures (WP-037, leaf-wp-037.1:G7, G18)

- `fake_sf1edit.py`: stands in for SF1Edit64.exe (see its docstring). It checks the command line
  sktr_xedit.py builds (-D:, -P:, -autoload, -script:, -autoexit, the script copied to Edit Scripts).
- `good-report.txt`: a SkTr_Report line that passes the plan/03 §6.5 header gate.
- `bad-report.txt`: fails it (a third master, MEDIUM=0, LOCALIZED=1, one override).
The report line format is the one tools/pc/xedit/SkTr_Report.pas writes (fields defined with WP-007).
