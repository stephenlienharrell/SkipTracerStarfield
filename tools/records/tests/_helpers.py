import json
import sys
import tempfile
from pathlib import Path

HERE = Path(__file__).resolve().parent
RECORDS = HERE.parent
REPO = RECORDS.parent.parent
sys.path.insert(0, str(RECORDS))

from recordslib import planner  # noqa: E402

EXAMPLES = RECORDS / "examples"
FIXTURES = REPO / "tests" / "gates" / "WP-141" / "records" / "fixtures"


def config(**over):
    cfg = planner.load_config()
    cfg.update(over)
    return cfg


def plan_specs(records, lock=None, frozen=False, cfg=None):
    """Plan a list of spec records (one in-memory file)."""
    return planner.Planner(cfg or config()).plan([(f"mem#{i}", r) for i, r in enumerate(records)], lock, frozen)


def codes_of(records, **kw):
    try:
        plan_specs(records, **kw)
    except planner.PlanError as e:
        return e.codes()
    return []


def tmpdir():
    return Path(tempfile.mkdtemp(prefix="sktr-records-"))


def write_spec(d, name, records):
    p = Path(d) / name
    p.parent.mkdir(parents=True, exist_ok=True)
    p.write_text(json.dumps({"records": records}), encoding="utf-8")
    return p
