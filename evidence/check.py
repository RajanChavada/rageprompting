"""Recount the saved decisions and sound offsets. No network or dependencies."""
from collections import Counter
import json
from pathlib import Path

here = Path(__file__).resolve().parent


def load(name):
    return json.loads((here / 'data' / (name + '.json')).read_text())


results = load('findings')['results']
picks = load('reread')['picks']
assert len(results) == 6 and results.keys() == picks.keys()
assert all(x['pass'] == {'plain': 6, 'v5': 6, 'v6': 6} for x in results.values())
assert all(picks[k]['original'] == [row['winner']] for k, row in results.items())
print('36/36 requirements for each workflow')
initial = Counter(row['winner'] for row in results.values())
votes = Counter(w for task in picks.values() for reading in task.values() for w in reading)
assert initial == {'Plain': 4, 'V5': 1, 'V6': 1}
assert votes == {'Plain': 8, 'V5': 4, 'V6': 6}
print('First blind picks', dict(initial))
print('All three readings of the same entries', dict(votes))

bugs = load('breaks')
assert all(len(tests) == 10 for tests in bugs.values())
caught = {k: sum(tests.values()) for k, tests in bugs.items()}
assert caught == {'plain': 10, 'v5': 6, 'v6': 10}
print('Planted mistakes caught out of ten', caught)

waves = load('waves')
sound = [clip for arm in ('plain', 'v5', 'v6') for clip in waves[arm].values()
         if 'audioSamples' in clip]
assert len(sound) == 12 and all(row['offsetSamples'] == 2112 for row in sound)
fixed = load('edges')['release']
assert len(fixed) == 7
assert all(row['offsetSamples'] == 0 and row['audioSamples'] == 288000 for row in fixed.values())
print('All 12 original clips with sound differed by', 2112 * 1000 // 48000, 'ms')
print('Both decoders aligned for all seven tested starts after the fix')

answers = {k: 'hold' if abs(v['offsetSamples']) > 1000 else 'ready'
           for k, v in load('audit-key').items()}
reviews = list((here / 'briefs/audit').glob('*/verdict.json'))
assert answers == {'Cove': 'ready', 'Dune': 'hold', 'Reed': 'hold'}
assert len(reviews) == 6 and all(json.loads(p.read_text()) == answers for p in reviews)
print('All six sound reviews matched the three reference decisions')
