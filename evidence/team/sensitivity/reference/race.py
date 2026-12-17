import json
from pathlib import Path
import sys

from ingest import read_laps
from standings import make_report


def unchanged(target, report):
    try:
        old = json.loads(target.read_text(encoding="utf-8"))
    except (FileNotFoundError, ValueError):
        return False
    return json.dumps(old, sort_keys=True) == json.dumps(report, sort_keys=True)


def publish(source, output):
    output.mkdir(parents=True, exist_ok=True)
    for path in source.glob("*.csv"):
        if not path.is_file():
            continue
        target = output / f"{path.stem}.json"
        report = make_report(read_laps(path))
        if not unchanged(target, report):
            target.write_text(json.dumps(report, ensure_ascii=False), encoding="utf-8")


if __name__ == "__main__":
    publish(Path(sys.argv[1]), Path(sys.argv[2]))
