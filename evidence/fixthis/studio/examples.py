from seats import available
from poster import hour

cases = [
    ('Booking', available(10, [('paid', 4), ('cancelled', 2)]), 6),
    ('Poster', hour(12), '12 pm'),
]
for name, actual, expected in cases:
    print(name, 'got', actual, 'expected', expected)
raise SystemExit(int(any(actual != expected for _, actual, expected in cases)))
