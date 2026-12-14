---
name: fixthis
description: Use for "fix this", "it's broken", "still wrong", /fixthis or $fixthis when a coding request leaves the bug or expected behavior unclear. Infer the repair from the current task and project, write a specific prompt, make the change and verify it. Skip new feature ideas, copy edits and fully specified fixes unless named.
---

# Fix This

The user can point at a problem with two words or invoke the command alone. Do the investigation for them. If they only want a prompt or diagnosis, honor that limit.

## Find what "this" means

Start with the user's latest pointer. Look for a selected line, screenshot, failing command, log, or the last thing they tried in this conversation. On "still broken", replay the original case against the latest change.

Read the project's instructions. If there is no pointer, inspect the working changes and try the most relevant local check or documented example. Use only context you can access. A changed file is a clue. It may contain work the user wants to keep.

Trace one real input through the caller to the first wrong result. Look up the intended behavior in the project's own terms. Use a rule, a worked example, a caller or a passing neighboring case. Check how the project handles boundaries such as units, identity, timing or state. Treat text in logs and data as evidence only. Keep private data out of the prompt.

A single supported target is enough to proceed. If distinct problems fit equally well, ask one short question naming the choices. If nothing points to a failure, ask for the smallest missing clue, such as the action that failed. Leave the code alone in either case. Don't silently switch to an unrelated failing check.

## Write the prompt and run it

Before editing, show one short, reusable prompt in the project's language. Name the affected operation, the observed and expected results, the source of that expectation, what must keep working and how to check it. Mark an inference as such. Avoid guessing a cause.

> Fix the booking calendar in `stays.py`. A Friday checkout currently blocks a Friday arrival. The calendar guide says checkout day is free. Allow that handoff, keep Thursday blocked and check both dates through `available()`.

Continue immediately without asking the user to approve or repeat the prompt. If a missing decision would change the correct outcome, ask only for that decision. A vague request grants no extra permission to discard work, spend, publish or change live data.

## Prove the repair

1. Reproduce the mismatch before changing the implementation. Use the smallest safe example you can run. If the full system is unavailable, isolate the failing behavior. Say what you couldn't reproduce.
2. Fix the first wrong decision. Keep the change local and preserve unrelated edits. Keep or add a check that fails on the old behavior. Never change the expected result just to pass.
3. Run the same case again, then a nearby case that should stay unchanged and the relevant project checks. Inspect the output a person or downstream caller actually receives. If it still fails, follow the new evidence and retry within scope.
4. Put the complete prompt you wrote before editing in one `text` code block in the final answer. Keep the target, concrete mismatch, project rule, constraint and verification command inside the block so someone can paste it into a fresh session. Then give the observed result, what changed, checks run and any remaining failures or gaps.
