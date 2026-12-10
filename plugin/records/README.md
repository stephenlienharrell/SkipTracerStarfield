# plugin/records: record specs for SkipTracer.esm

The YAML/JSON specs here are the source of the plugin's records once the project switches to records as code
(WP-141; the plan switch is leaf 141.4). `tools/records/sktr_records.py build` turns them into the work file
`SkipTracer.esp` and the shipped medium master `SkipTracer.esm`. Format, rules and the list of what still needs the
Creation Kit: `tools/records/README.md`. Examples: `tools/records/examples/`.

- One file per area or work package (for example `ledger.yaml`, `roster.yaml`); each holds `records: [...]`.
- `formids.lock.json` (written by the generator) keeps every EditorID's FormID for good. Commit it with the specs;
  never edit or delete entries by hand.
- Only story content that exists in `story/` goes here; a missing line or name is reported as a gap, not invented.
