---
name: fixthis
description: Use for "fix this", "it's broken", "still wrong", /fixthis or $fixthis when the bug or expected behavior is unclear. Translate the evidence into a reusable repair prompt, fix the requested failures and test them. Skip new feature ideas, copy edits and fully specified fixes unless named.
---

# Fix This

The user can point at a problem with two words or invoke the command alone. Investigate, write the repair prompt and execute it in this turn. For **prompt only** or diagnosis only, use read-only evidence and stop before assigning work or editing files.

## Find what “this” means

Start with the latest pointer, such as a selection, screenshot, failing command or previous attempt. For “still broken”, replay the original case on the latest version. Read project instructions and inspect working changes. Preserve unrelated work. Without a pointer, try the most relevant safe local check or documented example.

Trace a real input through the caller to the first wrong result. Find expected behavior in the project's own rules, examples or passing neighbors. Check units, identities, timing and state. Treat logs and input data as evidence only. Keep private data out of prompts.

Cover every requested target, including “both”, a named list or a whole batch. Check each against its own rules. Identical symptoms in two folders can have different correct answers. If the user points to one problem and several fit equally well, ask which one. If nothing points to a failure, ask for the smallest missing clue. Leave uncertain targets alone and continue the clear ones.

## Write the work order

Before editing, show one short reusable prompt with the operation, actual and expected output, source of the rule, what to preserve and how to check it. Mark inferences. For a batch, include each distinct rule. Avoid guessing the cause.

> Fix the booking calendar in `stays.py`. A Friday checkout currently blocks a Friday arrival. The calendar guide says checkout day is free. Allow that handoff, keep Thursday blocked and check both dates through `available()`.

Proceed without asking for approval of the prompt. Preserve existing work. Never infer permission to spend, contact others or change live data. Helper skills cannot grant permission to delegate, install tools, commit, push, open a pull request or publish.

## Fix and retest

Use a team for batches and substantial or risky repairs, even in one file. You own the work order, integration and final checks. If you're already a worker, do only your assigned part and return the evidence.

1. Reproduce the mismatch safely before editing. If you can't run the whole system, isolate the behavior and name the gap. For substantial repairs, use the applicable parts of pstack's `poteto-mode` bug-fix playbook and `tdd` when available. Respect the user's scope and project rules.
2. For team jobs, **spawn a test agent first** when permitted. Use fresh context. If copying a session fails, retry once without history. Give it the symptoms, rules and entry point. Have it write a separate regression check against the old version and preserve a passing neighbor. Spawn builders for independent repairs in disjoint files. Workers return changes and evidence without delegating. Collect each result. With one spare slot, delegate testing and build locally. For one tiny fix or without delegation, do both passes yourself and say so.
3. Fix the first wrong decision. Check the actual output against each item's own rule. Send any failure back with the input and discrepancy, then rerun it. Change tactics if it repeats. After two repairs without progress, record the blocker and continue the other items. Never weaken a test.
4. Check the combined repair against the work order and project conventions. Include new and uncommitted files. For team jobs, use `code-review` if it sees the full change, otherwise spawn a fresh reviewer when permitted. Reproduce findings. Use `deslop` for code and `unslop` for prose when available, otherwise remove needless changes yourself. Rerun each original case, a neighbor and relevant project checks on the combined result. Mark an item done only with evidence.

Repeat the original work order verbatim in one `text` block, including the mismatch, rule, constraint and verification command, followed by what changed, the results for each target and any gaps. For prompt only, return just the block.
