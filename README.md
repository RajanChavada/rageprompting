# Rageprompting

[![Rageprompting. Give your agent a rough goal. Make it prove the result.](assets/cover.jpg)](https://rajanchavada.github.io/rageprompting/)

An agent skill for **Codex, Claude Code and Cursor**. Give it a rough goal. It tries a few approaches, builds one, pushes on the weakest part and checks the result someone will actually use.

[Take the blind test](https://rajanchavada.github.io/rageprompting/) · [Play Low Tide](https://rajanchavada.github.io/rageprompting/apps/low-tide/) · [Read the results](evidence/README.md) · [Download the skill](https://github.com/RajanChavada/rageprompting/releases/latest/download/rageprompting.zip)

## Install

Run this in the project where you want to use the skill. Choose your agent when prompted.

```sh
npx skills add RajanChavada/rageprompting --skill rageprompting
```

Prefer a manual install? Copy [skills/rageprompting](skills/rageprompting) into the folder for your agent. Keep the whole folder, including `references/`. Start a new session in the project.

| Agent | Project folder | Start a task |
| --- | --- | --- |
| Codex | `.agents/skills/` | `$rageprompting` |
| Claude Code | `.claude/skills/` | `/rageprompting` |
| Cursor | `.cursor/skills/` | `/rageprompting` |

## Try it

```text
/rageprompting Make a radio that picks up life at the bottom of the ocean.
Give me a reason to turn the dial again.
```

When you see the first version, interrupt it with the part that bugs you.

```text
I just found the perfect shot. Why can't I take it home as a movie?
```

For something you plan to ship, put `--challenge` first.

```text
/rageprompting --challenge Play the saved movie outside the app.
I want the exact six seconds of picture and music I picked.
Show me where it breaks. Fix it and replay the file.
```

[Low Tide](https://rajanchavada.github.io/rageprompting/apps/low-tide/) is the finished demo. Choose **Tune in**, drag to frame a shot and press **M** to save a six-second MP4. Visit all three stations and try the fourth transmission in reverse.

## What the agent does

1. **Define the win.** Name the outcome, the failure that would ruin it and the evidence you'll get back.
2. **Try alternatives.** For an open brief, make three small working attempts with the same input. For a fixed change, start with the fix.
3. **Build and push.** Save a first cut. Improve the weakest moment. Replay the same situation and keep the change only if it helps.
4. **Check the delivery.** Open the exported file or use the finished feature. Try a failure and recover. Show that the check can catch a bad result.

[Challenge mode](skills/rageprompting/references/challenge.md) asks a fresh reviewer to disprove the main promise if delegation is available and allowed. Working alone, the agent tries another program or an independent reference and a new case.

One lead owns the result. When a job splits, the lead names each owner and what they must hand back. The skill is a set of instructions. It uses the tools and permissions your agent already has.

## Did the skill beat a plain prompt?

[![Three six-second moon jelly animations. Which swims most convincingly?](assets/choose.gif)](https://rajanchavada.github.io/rageprompting/)

**Plain won four of the first six blind picks.** The default skill won motion design. Challenge mode won the video opening. All three passed 36 of 36 requirements across code, writing, photo direction, video, 3D animation and motion design.

The surprise came later. Three agents built a camera for the same radio. All three passed the planned checks. On our Mac, Apple's decoder started the music **44 milliseconds** farther into the song than FFmpeg did. We fixed the timing in the MP4 and tested seven starting points. Both decoders agreed at all seven.

These were small tests with AI judges from one model family. The prompts shared delivery requirements. We haven't shown that a particular tone makes an agent better.

[See every pick and reproduce the checks](evidence/README.md) · [Read the skill](skills/rageprompting/SKILL.md) · [Get the original submissions](https://github.com/RajanChavada/rageprompting/releases/latest/download/originals.zip)

## Why the name?

[xQc's coding streams](https://www.youtube.com/watch?v=uaCyO5FRyyo) and [Lauren Tan's posts](https://x.com/poteto/status/2126754224843473374) inspired the experiment. The part I wanted to keep was the quick feedback. Let the agent choose how to build it. Get specific the moment something feels wrong.

[MIT](LICENSE) covers the skill and original code. The artwork, sound and movies are separate. Third-party code keeps its own license.
