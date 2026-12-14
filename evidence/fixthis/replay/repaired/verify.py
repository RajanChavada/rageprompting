import json
from pathlib import Path
from shutil import copyfile
from subprocess import run
from tempfile import TemporaryDirectory

here = Path(__file__).resolve().parent
starter = here.parent / 'starter'
with TemporaryDirectory() as folder:
    old = Path(folder)
    copyfile(starter / 'reel.mjs', old / 'reel.mjs')
    copyfile(here / 'reel.test.mjs', old / 'reel.test.mjs')
    baseline = run(['node', '--test', 'reel.test.mjs'], cwd=old, capture_output=True, text=True, timeout=10)
    if baseline.returncode != 1 or 'ERR_ASSERTION' not in baseline.stdout:
        raise RuntimeError('The new tests did not catch the original bug', baseline)
    run(['node', '--test', 'reel.test.mjs'], cwd=here, check=True, timeout=10)
    for project, passes in [(starter, 54), (here, 128)]:
        result = run(['node', here.parent / 'check.mjs', project], capture_output=True, text=True, timeout=10)
        if result.returncode not in (0, 1) or result.stderr:
            raise RuntimeError(result.stderr)
        original, later = map(json.loads, result.stdout.splitlines())
        if original['group'] != 'original' or later['group'] != 'starred':
            raise ValueError('Unexpected groups', result.stdout)
        print(project.name, original['passed'], 'of', original['total'])
        if (original['passed'], original['total']) != (passes, 128):
            raise ValueError('Unexpected score', project, original)
