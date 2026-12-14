# Rageprompting

[![Rageprompting. Give your agent a rough goal. Make it prove the result.](assets/cover.jpg)](https://rajanchavada.github.io/rageprompting/)

Give [Rageprompting](skills/rageprompting/SKILL.md) a rough idea and it builds a version you can try. Say [Fix This](skills/fixthis/SKILL.md) after a failure and it uses the project's rules to write a repair prompt, make the change and test it.

[Try Fix This](#fix-this) · [Take the blind test](https://rajanchavada.github.io/rageprompting/) · [Play Low Tide](https://rajanchavada.github.io/rageprompting/apps/low-tide/) · [Read the original results](evidence/README.md)

## Install

Pick one install method. The plugin bundles both skills. If you already installed the individual skills, you can keep using the short commands.

### Claude Code

Run this in your terminal to install from the [GitHub marketplace](.claude-plugin/marketplace.json).

```sh
claude plugin install rageprompting --marketplace RajanChavada/rageprompting
```

In a new session, use `/rageprompting:fixthis` after a failure or `/rageprompting:rageprompting` followed by your idea.

### Codex

Add the [marketplace](.agents/plugins/marketplace.json) and install the plugin.

```sh
codex plugin marketplace add RajanChavada/rageprompting
codex plugin add rageprompting@rajan-chavada
```

In a new session, use `$rageprompting:fixthis` or `$rageprompting:rageprompting`.

### ChatGPT

Download the [ChatGPT plugin ZIP](https://github.com/RajanChavada/rageprompting/releases/latest/download/rageprompting-chatgpt.zip). Open [Plugins](https://chatgpt.com/plugins) on the web and choose **Add ZIP file** if your account allows uploads. Select the ZIP without extracting it. [Imported copies need a new upload for updates.](https://help.openai.com/en/articles/20001256-plugins-in-chatgpt)

Try `Fix this` with a failing example and the relevant files. The plugin adds instructions. Editing files and running tests require project access and tools in that session.

### Individual skills for Cursor, Claude Code or Codex

Run this in your project and choose your agent when prompted.

```sh
npx skills add RajanChavada/rageprompting --skill rageprompting fixthis
```

Already have Rageprompting? Add just Fix This.

```sh
npx skills add RajanChavada/rageprompting --skill fixthis
```

For a manual install, download [both skills](https://github.com/RajanChavada/rageprompting/releases/latest/download/both.zip), [Fix This](https://github.com/RajanChavada/rageprompting/releases/latest/download/fixthis.zip) or [Rageprompting](https://github.com/RajanChavada/rageprompting/releases/latest/download/rageprompting.zip). Extract the folders into the project folder below. Start a new session.

| Agent | Project folder | Repair | Build |
| --- | --- | --- | --- |
| Codex | `.agents/skills/` | `$fixthis` | `$rageprompting` |
| Claude Code | `.claude/skills/` | `/fixthis` | `/rageprompting` |
| Cursor | `.cursor/skills/` | `/fixthis` | `/rageprompting` |

## Fix This

Run the repair command by itself after a failure. You can also type `fix this`. Automatic selection missed one of our nine attempts, so use the command when you want the full workflow.

The agent looks at the evidence you gave it, the code and the project's own rules. It writes a prompt you can reuse, then makes the change and checks the result in the same turn. Here is one prompt it wrote for a pottery studio.

> Fix available() in seats.py. The booking example returns 8 seats instead of 6. With 10 seats, 4 paid guests, 2 on hold and 2 cancelled, the desk prints “Seats left 7” instead of “Seats left 4”. Follow README.md by counting every paid and held guest, ignoring cancellations and keeping the result at or above zero. Preserve the noon poster and check-in message. Verify with python3 -B examples.py && python3 -B desk.py.

If two failures fit, it asks which one you mean. If it can't find a failure, it asks for one clue. To get only the expanded prompt, say `fix this, prompt only`.

[Try the booking experiment](evidence/fixthis/README.md) · [Recheck the clip picker repair](evidence/fixthis/README.md#replay)

## Rageprompting

These examples use the short Claude Code command. With the plugin, use the build command for your agent above.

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

## How Rageprompting builds

1. **Define the win.** Name the outcome, the failure that would ruin it and the evidence you'll get back.
2. **Try alternatives.** For an open brief, make three small working attempts with the same input. For a fixed change, start with the fix.
3. **Build and push.** Save a first cut. Improve the weakest moment. Replay the same situation and keep the change only if it helps.
4. **Check the delivery.** Open the exported file or use the finished feature. Try a failure and recover. Show that the check can catch a bad result.

[Challenge mode](skills/rageprompting/references/challenge.md) asks a fresh reviewer to disprove the main promise if delegation is available and allowed. Working alone, the agent tries another program or an independent reference and a new case.

One lead owns the result. When a job splits, the lead names each owner and what they must hand back. The skill is a set of instructions. It uses the tools and permissions your agent already has.

## Did Rageprompting beat a plain prompt?

[![Three six-second moon jelly animations. Which swims most convincingly?](assets/choose.gif)](https://rajanchavada.github.io/rageprompting/)

**Plain won four of the first six blind picks.** The default skill won motion design. Challenge mode won the video opening. All three passed 36 of 36 requirements across code, writing, photo direction, video, 3D animation and motion design.

The surprise came later. Three agents built a camera for the same radio. All three passed the planned checks. On our Mac, Apple's decoder started the music **44 milliseconds** farther into the song than FFmpeg did. We fixed the timing in the MP4 and tested seven starting points. Both decoders agreed at all seven.

These were small tests with AI judges from one model family. The prompts shared delivery requirements. We haven't shown that a particular tone makes an agent better.

[See every pick and reproduce the checks](evidence/README.md) · [Read the skill](skills/rageprompting/SKILL.md) · [Get the original submissions](https://github.com/RajanChavada/rageprompting/releases/latest/download/originals.zip)

## Why the name?

[xQc's coding streams](https://www.youtube.com/watch?v=uaCyO5FRyyo) and [Lauren Tan's posts](https://x.com/poteto/status/2126754224843473374) inspired the experiment. The part I wanted to keep was the quick feedback. Let the agent choose how to build it. Get specific the moment something feels wrong.

[MIT](LICENSE) covers the skills and original code. The artwork, sound and movies are separate. Third-party code keeps its own license.
