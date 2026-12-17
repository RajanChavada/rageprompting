# Rageprompting

[![Rageprompting. Give your agent a rough goal. Make it prove the result.](assets/cover.jpg)](https://rajanchavada.github.io/rageprompting/)

Give your agent one job. It reads the project, splits up the work, checks each result and sends failures back for repair. You can leave the choice of agents, tests and tools to the lead.

```text
/rageprompting Get this ready for race night. Knock out everything on the board.
```

[Try that exact task](evidence/team/README.md) · [Fix a bug](#fix-this) · [Take the blind test](https://rajanchavada.github.io/rageprompting/) · [Play Low Tide](https://rajanchavada.github.io/rageprompting/apps/low-tide/)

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

## Give it the work

With the individual skills in Codex, start in your project and send one message. Use the matching command above for a different install.

| When | What to type |
| --- | --- |
| You have a backlog | `$rageprompting Finish the open items in TASKS.md.` |
| You have a folder to process | `$rageprompting Translate the release notes for every locale we support. Keep all the placeholders.` |
| A missing input arrived | `$rageprompting Continue the board.` |
| A test just failed | `$fixthis` |
| Several apps broke | `$fixthis Both desks show the wrong seats. Fix them all.` |
| You want the repair prompt alone | `$fixthis prompt only` |

A larger job starts with a separate tester when the host allows it. Builders work on different files. The lead combines the work, sends back failing examples, reviews the result and reruns the checks. A blocked item stays open while independent jobs continue.

These are instructions for your agent. They use the tools and permissions available in that session. Small fixes and hosts without delegation use a single agent. More workers can cost more time and tokens. You can set a limit in your message. To resume in a fresh session, keep the checklist and outputs in the project.

## Fix This

Run the repair command by itself after a failure. You can also type `fix this`. Automatic selection missed one of our nine attempts, so use the command when you want the full workflow.

The agent looks at the evidence you gave it, the code and the project's own rules. It writes a prompt you can reuse, then makes the change and checks the result in the same turn. Here is one prompt it wrote for a pottery studio.

> Fix available() in seats.py. The booking example returns 8 seats instead of 6. With 10 seats, 4 paid guests, 2 on hold and 2 cancelled, the desk prints “Seats left 7” instead of “Seats left 4”. Follow README.md by counting every paid and held guest, ignoring cancellations and keeping the result at or above zero. Preserve the noon poster and check-in message. Verify with python3 -B examples.py && python3 -B desk.py.

If two failures fit and you asked for one, it asks which one you mean. If it can't find a failure, it asks for one clue. To get only the expanded prompt, say `fix this, prompt only`.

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

## What happens between the prompt and the result

1. **Read the project.** Turn the brief, local rules and existing failures into a check for each task. Record the starting behavior and what must keep working.
2. **Make and test in parallel.** A tester derives expected results from the brief. Builders each own a separate part. For an open idea the team tries three directions. For a specific fix it goes straight to the defect.
3. **Retry what failed.** Replay the failing input after each repair. Change tactics when a failure repeats. Check off verified local tasks and keep going on the others. For an open brief, try to improve the weakest moment and keep the change only if the result improves.
4. **Review the combined work.** Check the request and the project's conventions separately. Cut excess code and copy. Rerun the real workflow, including failure and recovery.

The lead can use pstack's `poteto-mode` playbooks. It also looks for installed skills such as `tdd`, `code-review`, `deslop` for code and `unslop` for writing. If a helper is missing, the agent does that step directly. [Challenge mode](skills/rageprompting/references/challenge.md) adds a fresh attempt to break the finished delivery using a case kept out of development.

**What changed in our tests?** Both versions passed 12 race checks and caught 12 planted mistakes. With a translation blocked, v1.3 left the five finished items checked off. v1.2 left the board empty until the next session. The team took longer in all three comparisons. [See the results and run the checks](evidence/team/README.md)

## Did Rageprompting beat a plain prompt?

[![Three six-second moon jelly animations. Which swims most convincingly?](assets/choose.gif)](https://rajanchavada.github.io/rageprompting/)

**Plain won four of the first six blind picks.** The default skill won motion design. Challenge mode won the video opening. All three passed 36 of 36 requirements across code, writing, photo direction, video, 3D animation and motion design.

The surprise came later. Three agents built a camera for the same radio. All three passed the planned checks. On our Mac, Apple's decoder started the music **44 milliseconds** farther into the song than FFmpeg did. We fixed the timing in the MP4 and tested seven starting points. Both decoders agreed at all seven.

These were small tests with AI judges from one model family. The prompts shared delivery requirements. We haven't shown that a particular tone makes an agent better.

[See every pick and reproduce the checks](evidence/README.md) · [Read the skill](skills/rageprompting/SKILL.md) · [Get the original submissions](https://github.com/RajanChavada/rageprompting/releases/latest/download/originals.zip)

## Why the name?

[xQc's coding streams](https://www.youtube.com/watch?v=uaCyO5FRyyo) and [Lauren Tan's posts](https://x.com/poteto/status/2126754224843473374) inspired the experiment. The part I wanted to keep was the quick feedback. Let the agent choose how to build it. Get specific the moment something feels wrong.

[MIT](LICENSE) covers the skills and original code. The artwork, sound and movies are separate. Third-party code keeps its own license.
