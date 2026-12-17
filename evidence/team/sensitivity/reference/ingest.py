import csv


def positive(text):
    return text.isascii() and text.isdecimal() and bool(text.strip("0"))


def number(text):
    return int(text.lstrip("0") or "0")


def read_laps(path):
    laps = {}
    with path.open(encoding="utf-8", newline="") as source:
        rows = csv.reader(source)
        next(rows, None)
        for row in rows:
            if len(row) != 4:
                continue
            driver, lap, ms, status = (value.strip() for value in row)
            if not driver or not positive(lap):
                continue
            key = (driver, number(lap))
            if status == "OK" and positive(ms):
                laps[key] = number(ms)
    return laps
