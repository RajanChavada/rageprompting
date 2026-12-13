# Where the plain prompt won

[Pick before seeing the answers](https://rajanchavada.github.io/rageprompting/) · [Scoring rules](protocol.md) · [Exact requests](briefs) · [Originals and tests](https://github.com/RajanChavada/rageprompting/releases/latest/download/originals.zip)

Each task had three separate authors. **Plain** got the request, delivery requirements, tools and general coding guidance. **Default** added [V5](v5.md). **Challenge** used [V6](v6.md) in its place. All worked solo. A fresh AI reader per task saw the three results under neutral labels. Some of the six requirements per task involved visual or writing judgments.

The first reader made the original pick. Two [repeat readers](reread.md) saw the same outputs under new labels and in different orders. The 18 picks below cover six sets of work.

| Task and review | First pick | [River](review/river.md) | [Delta](review/delta.md) |
| --- | --- | --- | --- |
| [Subtitle code](review/captions.md) | Plain | Plain | Plain |
| [Reversible story](review/writing.md) | Plain | Challenge | Challenge |
| [Cover photo direction](review/photography.md) | Plain | Plain | Challenge |
| [Eight-second film opening](review/video.md) | Challenge | Challenge | Challenge |
| [3D moon jelly](review/animation.md) | Plain | Plain | Default |
| [Tuning indicator](review/motion.md) | Default | Default | Default |

| Workflow | Requirements | First picks | All picks | Planted code mistakes caught |
| --- | ---: | ---: | ---: | ---: |
| Plain | 36/36 | 4/6 | 8/18 | 10/10 |
| Default | 36/36 | 1/6 | 4/18 | 6/10 |
| Challenge | 36/36 | 1/6 | 6/18 | 10/10 |

The last column is a separate test. We put [ten mistakes](data/breaks.json) into separate copies of each subtitle tool after seeing the code. We ran each author's own tests. Default missed a time past 100 hours, negative frames, duplicate fields and rejection of a valid frame rate.

Challenge needed four first picks and no lost requirements to replace the default. It won one, so it stays optional. One output per task and method cannot settle which works best elsewhere. No human audience voted. All agents used one model family. The artistic photos are synthetic and each direction got one generation. We did not isolate tone, track costs or hold elapsed time equal.

## The movie passed. The sound was wrong.

The [camera test](briefs/camera/method.md) came later. We gave three new agents the same working radio. The [blind reviewer](review/camera.md) preferred Plain's controls. We used those in the finished radio.

Our first test checked that each movie contained the right station music. It allowed a match anywhere in the song. When we compared the same downloads in two decoders, [all 12 with audio](data/waves.json) started 2,112 samples apart. At 48,000 samples per second, that is 44 milliseconds. Six other movies were intentionally silent.

Adding music to the end gave us the right duration and left the error intact. We [changed the MP4 timing information](https://github.com/RajanChavada/rageprompting/blob/gh-pages/apps/low-tide/src/movie.js) so the decoder knew which earlier audio packet it needed. [Seven test starts](data/edges.json) then agreed on this Mac.

[Try the sound test blind](https://github.com/RajanChavada/rageprompting/releases/latest/download/cases.zip). Six new reviewers got the three clips, the expected song cues and a Mac playback target. Three also got a hint. All six measured both bad clips and cleared the good one. The same clips went to everyone. We saw no advantage from the hint in this test.

[Review rules](briefs/audit/protocol.md) · [All six reviews and their code](briefs/audit) · [Answer key](data/audit-key.json)

## Reproduce the results

From a checkout, run `python3 evidence/check.py` to recount the [initial results](data/findings.json), [repeat readings](data/reread.json) and sound measurements using only the standard library.

For a fresh run, extract [originals.zip](https://github.com/RajanChavada/rageprompting/releases/latest/download/originals.zip), open `studio/originals.md` and run `python3 -B verify.py` in `studio/`. Use `--run` with the listed tools to exercise the original six tasks. The archive contains 39 submissions across the initial builds, repairs, writing follow-up, cameras and sound reviews. They are related trials. It never calls a model to recreate a judgment.

To repeat the decoder comparison, put the separate `cases.zip` in `studio/audit/` and run `python3 -B audit/check.py` from `studio/` on a Mac with Xcode and the listed tools. The launch film shows the left channel of Reed and Cove, two different clips. The lines show peaks every half millisecond. The code checks both stereo channels.

The saved measurements come from one Mac. Small browser windows simulated phone sizes. We did not verify physical phones or speaker output.
