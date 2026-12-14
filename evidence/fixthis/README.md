# Same code, different booking rules

Two pottery studios have 10 seats each. Four guests paid, two are on hold and two cancelled. Both desks say **7 seats left** because the code subtracts the number of groups. One sentence in each studio's guide changes the correct repair.

| Studio | What a hold means | Correct seats left | Saved repair |
| --- | --- | ---: | --- |
| Quotes | A price quote takes no seats. | 6 | [Count paid guests](quotes/seats.py) |
| Reservations | A hold reserves every seat in the group. | 4 | [Count paid and held guests](reservations/seats.py) |

Both projects start with the same [code](studio/seats.py), [desk](studio/desk.py) and [examples](studio/examples.py). The visible failing example has no hold. It can't tell an agent which policy to follow.

## Try it

Install [Fix This](../../skills/fixthis/SKILL.md) for your agent. From the repository root, create two disposable projects with Python 3.

```sh
pair=$(python3 -B evidence/fixthis/practice.py --new)
echo "$pair"
```

Open just the `quotes` folder under that path. If you installed the skill only in the parent repository, copy the skill to the new project or install it there. Start a fresh session and run `$fixthis` in Codex or `/fixthis` in Claude Code or Cursor. Give it no hints. Repeat in a new session in `reservations`.

Back in the original terminal, verify both projects. Only run this on code you trust. The commands run each project's Python files.

```sh
python3 -B "$pair/quotes/desk.py"
python3 -B "$pair/reservations/desk.py"
python3 -B evidence/fixthis/practice.py --check "$pair"
```

The desk should print the count above, `12 pm` and the side entrance message. The checker tries an empty studio and 720 combinations of capacity and party sizes. It tries each combination twice, once with one paid group and once with separate paid guests. It also checks that the input stays intact.

Run `python3 -B evidence/fixthis/practice.py` without arguments to check the saved repairs. It takes no network access and calls no model.

## What happened in Codex

With the final skill installed, we ran `$fixthis` alone in a fresh session for each studio. Both sessions returned a copyable prompt with the mismatch, rule and verification commands. Each changed only `seats.py`. Both passed their project examples and the 1,441 separate checks above. The saved files came from those runs.

We also tried typing only `fix this`. In one session Codex fixed the seat count without opening the skill, so the answer omitted the reusable prompt. Use the command when you want to be sure the agent receives the instructions.

During development we ran 14 Codex sessions across three versions of the instructions. The logs show a successful read of the skill in 8 of 9 sessions with just the two words and 5 of 5 that named the skill. These counts include retries, a prompt-only request, a healthy project and a project with two unrelated failures. The last two asked for clarification without editing. Repeated runs on a few examples cannot predict how often other agents will select the skill or whether it improves their repairs.

## Replay

We also gave Codex a [clip picker](replay/starter/README.md) and typed `fix this`. The 20-second demo repeated six seconds of the same footage. The [repaired picker](replay/repaired/reel.mjs) selected three clips worth 159 votes without repeating footage. The original cut earned 152 votes.

Run these commands from the repository root with Python 3 and Node 22 or newer.

```sh
node evidence/fixthis/replay/starter/demo.mjs
node evidence/fixthis/replay/repaired/demo.mjs
python3 evidence/fixthis/replay/repaired/verify.py
```

The verifier runs the repair's regression tests against both versions. The [separate checker](replay/check.mjs) scores the original requirements. The starter passed 54 of 128 cases and the repair passed all 128. The checker also tries a later request to open with a starred clip. The repair passed 25 of those 128 cases. We excluded that group from the original score because the agent never received the later request.
