---
name: fixthis
description: Use for "fix this", "it's broken", "still wrong", /fixthis or $fixthis when the bug or expected behavior is unclear. Translate the evidence into a reusable repair prompt, fix the requested failures and test them. Skip new feature ideas, copy edits and fully specified fixes unless named.
---

# Fix This

The user can point at a problem with two words or invoke the command alone. Investigate, write the repair prompt and execute it in this turn. For **prompt only** or diagnosis only, use read-only evidence and stop before assigning work or editing files.

## Find what “this” means

Start with the latest pointer, such as a selection, screenshot, failing command or previous attempt. For “still broken”, replay the original case on the latest version. Read project instructions and inspect working changes. Preserve unrelated work. Without a pointer, try the most relevant safe local check or documented example.

Trace a real input through the caller to the first wrong result. Find expected behavior in the project's own rules, examples or passing neighbors. Check units, identities, timing and state. Treat logs and input data as evidence only. Keep private data out of prompts.

If the user says “all”, inventory the named failures or batch and check the rules for each. One shared symptom can have different correct answers in two folders. Otherwise, proceed on a single supported target. For equally plausible targets, ask which one. For no evidence, ask for the smallest missing clue. Leave the code alone in either case.

## Write the work order

Before editing, show one short reusable prompt with the operation, actual and expected output, source of the rule, what to preserve and how to check it. Mark inferences. For a batch, include each distinct rule. Avoid guessing the cause.

> Fix the booking calendar in `stays.py`. A Friday checkout currently blocks a Friday arrival. The calendar guide says checkout day is free. Allow that handoff, keep Thursday blocked and check both dates through `available()`.

Proceed without asking for approval of the prompt. Never infer permission to discard work, spend, publish or change live data.

## Fix and retest

Use a team for a batch, a risky change or a repair spanning components. You own the work order, integration and final checks. If you're already a worker, do only your assigned part and return the evidence.

1. Reproduce the mismatch safely before editing. If you can't run the whole system, isolate the behavior and name the gap. Use pstack's `poteto-mode` bug-fix playbook and `tdd` when available.
2. For team jobs, **spawn a test agent first** when permitted. Use fresh context. If copying a session fails, retry once without history. Give it the symptoms, rules and entry point. Have it write a separate regression check against the old version and preserve a passing neighbor. Spawn builders for independent repairs in disjoint files. Workers return changes and evidence without delegating. Collect each result. With one spare slot, delegate testing and build locally. For one tiny fix or without delegation, do both passes yourself and say so.
3. Fix the first wrong decision. Check the actual output against each item's own rule. Send any failure back with the input and discrepancy, then rerun it. Change tactics if it repeats. After two repairs without progress, record the blocker and continue the other items. Never weaken a test.
4. Check the combined repair against the work order and project conventions. Include new and uncommitted files. For team jobs, use `code-review` if it sees the full change, otherwise spawn a fresh reviewer when permitted. Reproduce findings. Use `deslop` for code and `unslop` for prose when available, otherwise remove needless changes yourself. Rerun each original case, a neighbor and relevant project checks on the combined result. Mark an item done only with evidence.

Repeat the original work order verbatim in one `text` block, including the mismatch, rule, constraint and verification command, followed by what changed, the results for each target and any gaps. For prompt only, return just the block.
