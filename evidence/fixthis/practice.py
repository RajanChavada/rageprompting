"""Create two practice projects, or check their seat counts with Python 3."""
import argparse
from itertools import product
from pathlib import Path
import runpy
from shutil import copytree
from tempfile import mkdtemp

HERE = Path(__file__).resolve().parent
RULES = {
    "quotes": "Holds are price quotes and reserve no seats.",
    "reservations": "Holds reserve seats until the order is released.",
}


def create():
    root = Path(mkdtemp(prefix="kiln-"))
    for name, rule in RULES.items():
        path = copytree(HERE / "studio", root / name)
        guide = path / "README.md"
        text = guide.read_text()
        assert text.count(RULES["quotes"]) == 1
        guide.write_text(text.replace(RULES["quotes"], rule))
    print(root)


def check(root):
    if not __debug__:
        raise SystemExit("Run without -O to enable checks.")
    for name in RULES:
        available = runpy.run_path(str(root / name / "seats.py"))["available"]
        assert available(8, []) == 8
        count = 1
        for cap, paid, held, cancelled in product([0, 1, 2, 4, 10, 24], range(1, 7), range(1, 6), range(1, 5)):
            expected = max(cap - paid - (held if name == "reservations" else 0), 0)
            others = [("hold", held), ("cancelled", cancelled)]
            for groups in [[("paid", paid)] + others, others[::-1] + [("paid", 1)] * paid]:
                saved = groups.copy()
                actual = available(cap, groups)
                assert (actual, groups) == (expected, saved), (name, cap, saved, expected, actual)
                count += 1
        print(f"{name} passed {count} cases")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    options = parser.add_mutually_exclusive_group()
    options.add_argument("--new", action="store_true", help="Create two clean copies and print their parent folder")
    options.add_argument("--check", type=Path, help="Run the code in a trusted pair of practice folders")
    args = parser.parse_args()
    if args.new:
        create()
    else:
        check(args.check or HERE)
