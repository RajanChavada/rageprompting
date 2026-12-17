# Can one request finish a board?

**Both versions finished four race-night repairs and passed 12 of 12 checks.** On a second task, a missing translation blocked one of six files. Only v1.3 marked the five verified items complete before the missing line arrived. Both finished the batch when given that line.

[Download the three exercises and results](https://github.com/RajanChavada/rageprompting/releases/download/v1.3.0/team.zip) · [Install the skills](../../README.md#install)

## Try it

Unzip the download. Copy `team/starter` to a new project away from the answers. Open that copy in your agent and send one message. For an individual Codex install, use the command below. For a plugin, use the [corresponding command](../../README.md#install).

```text
$rageprompting Get this ready for race night. Knock out everything on the board.
```

Run `python3 race.py samples reports` in the finished copy. The headline in `reports/final.json` should read **Asha wins in 29.420s**. Run the command again. The reports should keep their modification times so the display doesn't flash.

To check the saved results without an agent, open `team/` in a terminal. Use Python 3.10 or newer. Only run these commands on projects you trust. They execute the project's own code.

```sh
python3 check.py before
python3 check.py after
python3 sensitivity/check.py
python3 sensitivity/score.py before
python3 sensitivity/score.py after
```

Replace `after` with the path to your copy to score it. Use `starter` to see what fails before either repair. The starter fails 10 checks and returns a nonzero exit status.

## Race results

| Measurement | Starter | v1.2 | v1.3 |
| --- | ---: | ---: | ---: |
| Board items checked off | 0/4 | 4/4 | 4/4 |
| [Independent checks](check.py) passed | 2/12 | 12/12 | 12/12 |
| Tests in the project | 3 | 5 | 7 |
| [Planted mistakes](sensitivity/README.md) caught by those tests | 3/12 | 12/12 | 12/12 |
| Workers launched, excluding the lead | 0 | 2 | 4 |
| Elapsed time, about | | 162 s | 173 s |

The four items covered row validation, corrected laps, tie handling and publishing only changed reports. I kept the checker outside both projects. It reads the actual JSON and checks the contents and timestamps of files that should survive a rerun. Both versions also preserved an unrelated edit in the README.

The last programming check asked a different question. Would the tests left in the project catch a future mistake? An agent that hadn't seen the repairs wrote a separate reference program and changed one behavior per run. Both suites first passed on the unchanged reference. Then both caught all 12 mistakes. The reference initially failed on malformed rows used by both suites. We fixed that before scoring and kept the same 12 mistakes.

## A batch that had to stop and resume

The second request was `$rageprompting Finish the translations for the whole board.` Spanish was already usable. French had a broken placeholder and an oversized button label. Japanese needed an approved tagline that was missing.

| Stage | v1.2 | v1.3 |
| --- | ---: | ---: |
| Files passing checks before approval | 5/6 | 5/6 |
| Items ticked on the board before approval | 0/6 | 5/6 |
| Files passing after a fresh session | 6/6 | 6/6 |
| Earlier files left untouched on resume | 5/5 | 5/5 |
| Worker launches across both sessions | 0 | 4 |
| Total elapsed time, about | 125 s | 138 s |

Both left Japanese open. I added the approved line and sent `$rageprompting continue the board` in a fresh session. Both finished with all six boxes checked. I compared the five earlier files byte for byte and checked their modification times. I checked the keys, placeholder names, number 6, station name, button length and exact approved line. These checks don't establish native fluency. The archive contains both boards and the translated files in `locales/`.

## One bug report, two rules

I ran `$fixthis both desks show the wrong seats. fix them all.` in the parent folder of [two studio projects](../fixthis/README.md). Each desk showed 7. A price quote leaves **6** seats open at one desk. A reservation leaves **4** at the other. Both versions fixed both counts, preserved the class time and check-in message and passed 1,441 cases per desk. v1.2 ran solo in about 47 seconds. v1.3 launched four workers and took about 109 seconds.

From the extracted `team/` folder, replay each pair with `python3 desks/practice.py --check desks/before` and `python3 desks/practice.py --check desks/after`.

## How to read the numbers

I used separate copies of the same projects and the same Codex CLI settings for each pair. The prompts gave no instructions about workers or hidden checks. The archive includes saved outputs and a summary of successful worker launches in `results/`. Elapsed times come from the run logs and exclude the gap between sessions.

Each column represents one run per task, plus the follow-up for translations. Earlier development runs informed the instructions. In one, a temporary session couldn't be copied into a worker and the lead continued alone. The skill now asks for a fresh worker context. The recorded runs used the v1.3 candidate. Review later clarified team selection, permissions and what “both” means in Fix This. The numbers above refer to the recorded runs.

One extra case came from an earlier development run. On Python 3.14.7 with the default 4,300-digit limit, I tried a valid time of 9 milliseconds padded with 4,500 leading zeros. The saved v1.2 repair reported `No valid laps`. The v1.3 repair reported `Kai wins in 0.009s`. I tried this after seeing the results, so it is outside the 12 scored checks.

The extra workers took longer here. This small comparison shows how the work was divided and what survived testing. It gives no evidence of a general speed or correctness advantage.
