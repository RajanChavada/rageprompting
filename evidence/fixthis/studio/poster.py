def hour(h):
    period = "pm" if h >= 12 else "am"
    return f"{h % 12 or 12} {period}"
