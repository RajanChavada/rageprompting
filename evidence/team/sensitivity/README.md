# What the tests catch

Run with Python 3.10 or later from this folder. Only score trusted projects. Their tests run with your permissions.

```sh
python3 check.py
python3 score.py PATH_TO_TRUSTED_RACE_PROJECT
```

The scorer copies the project's tests and fixtures into a new temporary folder for each run. It replaces the three race modules with the same reference implementation. It runs `python3 -m unittest` once on that reference and once for each of 12 single changes. The command-line self-check in `check.py` catches all 12.

| Task | Three mistakes |
| --- | --- |
| Check rows | Accept lap zero, accept lowercase status, accept non-ASCII decimal digits |
| Honor corrections | Keep the first valid entry, treat 004 and 4 as different laps, let an invalid correction erase a valid entry |
| Rank drivers and display results | Break ties by input order, use floating-point seconds without padding, show the wrong empty headline |
| Publish reports | Rewrite identical reports, ignore a stale report, reset unrelated JSON to an empty object |

The reference must pass at least one test with no failures or errors. Skips and expected failures do not count. A failed assertion earns credit only when the number of active tests stays the same and the run reports no errors. A crash, timeout (30 seconds per run), change in test count, or unreadable test summary earns no credit and appears under `invalid`. A failed reference run gives a JSON error and exits with code 2.

Count the names under `caught` out of 12. Compare them with the starter suite to see which checks were added. This is a sample of mistakes. It cannot establish general test quality or whether the submitted program works. The scorer uses the complete suite, including starter tests and any tests of the three original Python functions. It does not repeat runs to detect flaky tests. The unrelated-file change only acts inside the temporary project, which also serves as the test process's temporary folder.
