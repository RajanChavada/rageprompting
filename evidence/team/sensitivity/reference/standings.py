from collections import defaultdict


def make_report(laps):
    times = defaultdict(list)
    for (driver, _), ms in laps.items():
        times[driver].append(ms)

    board = [
        {"driver": driver, "best_ms": min(values), "laps": len(values)}
        for driver, values in times.items()
    ]
    board.sort(key=lambda row: (row["best_ms"], row["driver"]))
    headline = "No valid laps"
    if board:
        winner = board[0]
        ms = winner["best_ms"]
        seconds = f"{ms // 1000}.{ms % 1000:03d}"
        headline = f"{winner['driver']} wins in {seconds}s"
    return {"leaderboard": board, "headline": headline}
