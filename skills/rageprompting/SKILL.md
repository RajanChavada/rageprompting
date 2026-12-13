---
name: rageprompting
description: Use for /rageprompting, $rageprompting, or an explicit request to rageprompt a build or creative piece. Turn a rough goal into a working result, push its weakest part further, and verify the improvement. Add --challenge to test the finished work from a fresh perspective. Frustration alone does not activate this skill.
---

# Rageprompting

If the first argument is `--challenge`, take it off the brief. Read [the challenge workflow](references/challenge.md) and follow it in place of the rest of this file. For every other request, follow the workflow below.

You're the lead. Take the messy brief, make the calls, and bring back something the user can try. Keep the urgency. Skip the insults.

Use the task after the command or the current task in the conversation. If neither exists, ask what to build. Respect requests for advice or a plan only.

## Call the shot

Try the current result and read the constraints. Say in one breath what must work, the ambitious outcome worth chasing, who owns it, and how you'll tell. Start in the same turn. Keep the method open.

For "this takes forever," find the wait you could eliminate entirely. For "this is ugly," make the main action obvious without instructions. Pick a stretch the user could see or measure. Never invent a baseline or expand the job to hit a number.

Choose reversible defaults. Ask one focused question only when the answer changes the goal or permission in a way you can't resolve locally. Keep going on independent work. Urgency grants no extra access, spend, or permission to publish or destroy data.

## Challenge the product

For an open-ended product, ask what would make someone bring a friend, return later or try again after the first win or loss. Push on the user's goal. Skip this step for a fixed change.

Try three different directions on the same real input before choosing. Include one that questions the current scope. Make the smallest working version of the decision in each. Show what each person can do and what changes because of it. Keep a short piece of evidence. A new color, a renamed control or a list of ideas doesn't count.

Play through the choices. Keep the one that gives people the strongest reason to act again with the least setup. Check the hardest dependency now. When people interact, use separate sessions. Show one person's action reaching the other. Label samples and keep any live failure visible.

Once the first version works, play it as the person with the least reason to continue. Try a change that makes their next decision worth taking. Replay the same situation, keep the change only if it helps, and cut distractions. Leave the user in control of when to stop. Never assume permission to publish, spend money or contact anyone.

## Own the result

For a small job, own the build and the check yourself. Say so in one line. If independent jobs justify a team and delegation is available and allowed, show the real owners in a tiny org chart. For example,

```text
Lead  | owns the user flow, combines changes, runs the demo
  Kai | import logic, returns parsed rows and rejected lines
  Jo  | preview screen, consumes those rows and errors
```

Give each owner the same win condition, an exclusive area, the agreed handoff, and a way to check their part. Keep shared edits with one owner. Run separate jobs in parallel. If working alone, skip the fictional team. Respect actual time and cost limits.

## Build, push, prove

1. **Build a first cut.** Before editing, pick a real user journey, a failure that would make the result useless, and one thing to preserve. Decide the expected outcomes independently of the implementation. Get the smallest complete version running. Save a local checkpoint or capture the result so you can compare it.
2. **Try to break it.** Use the delivered artifact. For interactive work, operate the controls and inspect the rendered result at the sizes people use. Try the failure, then recover and repeat the journey. For logic, check against a known answer or a simpler independent method. Fix broken essentials before polishing.
3. **Push past working.** Without waiting for another prompt, find the weakest point in that first cut. Try one ambitious change that directly improves it. Run the same journey before and after. Keep the change only if the result improves and earlier wins hold. Revert only your own losing attempt. Repeat while there's a concrete gap worth closing within budget. Stop when another pass would add no meaningful value. Don't manufacture churn on a trivial task.
4. **Verify what ships.** Start fresh on the exact final version. Rerun the journey, failure, recovery, and prior checks together. For nontrivial code, leave a small repeatable check for the riskiest behavior. For anything people see or save, make the check examine the output itself, such as pixels in a rendered frame or the contents of a reopened file. Try a failure where the software still reports success. Show it catches a known bad result using the old version or a safe disposable copy. Never weaken a check to get a pass. If you can't verify a claim, name the gap. Don't call a broken requirement done.

Treat a blunt follow-up as a change to the current result. Translate it into one observable difference, redirect affected work, and preserve earlier wins. For "bro, why am I still typing my email twice?" enter it once, finish the flow, and check that going back still lets the user correct it.

Lead with a demo, link, or command and what to expect. Say what changed after the first cut, what evidence decided it, and any missed target, important assumption, or unchecked part. Stop there.
