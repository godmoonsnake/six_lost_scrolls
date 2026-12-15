# The Six Lost Scrolls of Nalanda

**Leathmind · Game for Good · Track 3 — Humanity XP: Open Innovation**  
**Social challenge — cultural preservation and responsible tourism**

How do you teach someone to listen to a stone pillar without encouraging them to strike a real monument? In Hampi, Meera hears a phrase and reconstructs it from painted carvings. If she gets stuck, Chotu can point out the first beat where her memory slipped. A Heritage Card takes the player from the fictional puzzle to the real place.

[Play on Windows](#run-the-game) · [Compare Chotu](#a-two-minute-judging-route) · [OpenVINO implementation](#how-chotu-works) · [Test evidence](#measured-results) · [Story guide](the-six-lost-scrolls.md)

![Hampi gameplay with Chotu responding to a sequence mistake](evidence/personal-order0.png)

## Judging guide

| Criterion | What to try | Where to verify it |
| --- | --- | --- |
| Creativity & gameplay innovation **3** | Learn a rhythm, route water, race a boat and read shadows. Reuse six scroll powers against the Collector. | [Demo route](content/demo-route.json) · [Regional mechanics](#six-regions-six-ways-to-play) · [Collector](src/collector.ts) |
| Meaningful Intel technology integration **3** | Compare two hints at the same game state. Change the mistake or coaching perspective and inspect the device and elapsed time. | [OpenVINO worker](production/chotu/rank.cjs) · [Device selection](desktop/chotu.cjs) · [Ten recorded comparisons](evidence/personal.json) |
| Real-world relevance & potential impact **2** | Visit a restored house in Journal Lane, open its Heritage Card and follow the source. Discuss what belongs in a game and what is safe at the site. | [Journal Lane](src/journalLane.ts) · [Regional sources](content/hub.json) · [Optional learning pilot](Impact-Pilot.html) |
| Technical execution & measurable demonstration **2** | Run local inference and repeat with the worker disabled. Check that help preserves the save and the challenge. | [Checkpoint test](tests/coach-route.cjs) · [Mistake test](tests/personal.cjs) · [Frame measurements](evidence/part11-frames.json) |

The numbers are rubric weights. The measurements below describe specific runs.

## A two-minute judging route

1. Launch the desktop build. In **Demo**, enable **Diagnostics**, leave **Capture** off and start the demo. The first challenge is Hampi. Capture hides the coaching panel.
2. In the three-beat round, try **3 → 1 → 2**. Open **Pause → Ask Chotu**. Click **Run fixed**, then **Try OpenVINO**. Record the source and milliseconds. Both choices can agree.
3. Repeat the same attempt. Then try **1 → 4 → 2**. Chotu can distinguish an ordering mistake from selecting a different carving. [First attempt](evidence/personal-order0.png) · [Repeated attempt](evidence/personal-order1.png) · [Different carving](evidence/personal-glyph2.png)
4. At the boulder chase, pause and switch from **Observe** to **Act**. Compare advice about watching the edge with planning the landing. The player still chooses when to jump.

**Recorded example** · [Full comparison](evidence/personal.json)

| Hampi, same attempt | What the player saw |
| --- | --- |
| Fixed | Keep the sounds you recognised. Listen again for their order. |
| OpenVINO-assisted, CPU | You had the right sounds, but their order changed. The first difference was on beat 1. Listen to the pair of sounds around the first change, then hum them back. |

## How Chotu works

1. **Observe the attempt.** Game rules identify a specific event such as a missed attack, an unanchored root or a misdirected reflection. [Observations](src/observations.ts) keep context such as repetition count and the previous problem.
2. **Choose an approach.** The [Electron worker](production/chotu/rank.cjs) combines the observation, recent history and selected perspective into a query. Intel OpenVINO GenAI's **TextRerankPipeline** scores two reviewed suggestions with an [INT8 TinyBERT cross-encoder](production/chotu/model/manifest.json). The [catalogue](production/chotu/observations.json) keeps the available advice bounded.
3. **Build the hint.** [Assistance](src/assistance.ts) checks the task, observation, model response and content version, then combines the observed mistake with a strategy. It can alternate recently repeated advice. Rules identify the mistake and format the text. The model ranks the strategies.
4. **Keep play available.** A missing worker, invalid response or 2.5-second timeout falls back to reviewed advice. Fixed comparison, offline fallback and successful inference are distinct outcomes. [Reward logic](src/rewards.ts) is separate from hint choice.

**Hardware.** The [adapter](desktop/chotu.cjs) checks the processor and available devices. On eligible systems it tries a supported NPU, then a supported integrated Intel GPU, then CPU. Other systems can use CPU. A successful local result identifies the runtime device. Canvas rendering and OpenVINO inference are separate workloads. A GPU drawing frames does not establish GPU inference.

**Privacy.** The desktop coaching path runs locally. The [legacy Hampi router](src/hintRouter.ts) defaults online hints off on desktop and on for web. The optional [server](server/main.mjs) handles that separate path. The offline demonstration command below blocks external web requests in the [Electron game session](desktop/main.cjs). The checkpoint logs cover renderer traffic only.

## Six regions, six ways to play

| Place | What the player does | Example of coaching in play |
| --- | --- | --- |
| [Karnataka · Hampi](src/game.ts) | Recall musical phrases, escape a boulder and align the Stone Chariot wheels | [Notice the first changed beat](evidence/personal-order0.png) |
| [Gujarat · Dholavira](src/desert.ts) | Connect reservoirs, match seals and escape the sandstorm | [Separate the water route from filling order](evidence/personal-flow3.png) |
| [Kerala](src/kerala.ts) | Practise Kalari movements, row to a beat and face the captain | [Check distance after a missed move](evidence/personal-whiff4.png) |
| [Meghalaya](src/meghalaya.ts) | Extend living roots, climb wet holds and cross a collapsing bridge | [Trace the branch to its anchor](evidence/personal-anchor5.png) |
| [Rajasthan · Abhaneri](src/abhaneri.ts) | Perform a puppet scene, descend the stepwell and evade patrols | [Watch which rings move together](evidence/personal-strings6.png) |
| [Odisha · Konark](src/konark.ts) | Redirect sunlight, read Odissi poses and escape across the roof | [Find where the beam first strays](evidence/personal-mirror7.png) |
| [Nalanda finale](src/collector.ts) | Combine six powers against the Collector and reach the [ending](src/ending.ts) | [Reconsider reach before using another power](evidence/personal-reach9.png) |

The full campaign includes Dholavira. The shorter demo samples selected challenges. Film sequences and credits run uninterrupted.

### Cultural preservation and impact

Regional practices shape the actions players perform. The Keepers introduce traditions, while Journal Lane gives players a place to revisit them. The [opening](src/opening.ts) separates the fictional adventure from real heritage and asks visitors never to touch or climb historic stone. See the [outfit research notes](content/scarf-review.json) for design context.

For a small learning study, open [Impact-Pilot.html](Impact-Pilot.html) locally and compare recall and respectful visiting choices before and after play. This is a proposed way to measure learning. No visitor behaviour change, tourism growth or conservation outcome has been demonstrated.

## Run the game

Use Windows x64, Node.js 24 x64 and npm. The source archive requires a build. Initial dependency installation needs internet access. The model and tokenizer are in this repository. Run PowerShell from the repository root.

~~~powershell
npm ci
npm run hints:install
npm run build
$env:SCROLLS_LOCAL_HINTS = "1"
$env:SCROLLS_PROOF_OFFLINE = "1"
npx electron .
~~~

**F11** toggles fullscreen. Use **Quit** to close. For the comparison run, close the game, set the following in the same PowerShell window and relaunch.

~~~powershell
$env:SCROLLS_LOCAL_HINTS = "0"
npx electron .
~~~

Reset the variable to **1** before packaging. For a web preview use **npm run dev**. The browser preview lacks the Electron OpenVINO worker. For Windows distribution use **npm run make:win** after the build. See the [packaging config](forge.config.js).

## Measured results

| Evidence | Result | Scope |
| --- | --- | --- |
| [Unit suite](tests) and [build](package.json) | 250 tests passed across 20 files. Type checking and production build passed. | Source prepared for this repository |
| [Personalised hints](evidence/personal.json) | 10/10 local CPU results, 3–7 ms | Recorded game responses across six regions and Nalanda |
| [Earlier local route](evidence/local.json) | 57/57 local CPU responses, median 6 ms, p95 9 ms, maximum 14 ms | Earlier Part 11 checkpoint run, including Journal Lane and three Collector phases |
| [Earlier worker-disabled route](evidence/missing.json) | 57/57 reviewed fallbacks | Same checkpoint route. Both logs show zero observed renderer HTTP(S) calls |
| [Earlier Canvas runs](evidence/part11-frames.json) | Hampi HIGH had 4 active intervals above 50 ms, LOW had 2 | Callback timing excludes transitions. Frame spikes remain |

The recorded desktop used **AMD Ryzen 7 9700X and NVIDIA RTX 5070**. These CPU results demonstrate Intel OpenVINO software running locally. Intel GPU/NPU inference, Intel laptop performance and battery savings remain unverified. Timings describe individual requests and exclude model startup. The comparison examples cannot establish a learning benefit.

### Reproduce the checks

~~~powershell
npm test
npx electron tests/intel-proof.cjs
$env:SCROLLS_LOCAL_HINTS = "1"
npm run make:win
node tests/personal.cjs
node tests/coach-route.cjs
node tests/coach-route.cjs --missing
~~~

The last three checks use the packaged Windows executable under **out/**. See [campaign scripts](package.json), [device selection tests](tests/chotu-selection.cjs) and [diagnostics](src/diagnostics.ts). For a separate unplugged Hampi study, the [battery harness](tools/battery/measure.cjs) uses [PowerShell 7 telemetry](tools/battery/meter.ps1). Run only on a battery-equipped Windows laptop with a verified local device. Allow 90 minutes plus setup for three 15-minute trials per mode.

~~~powershell
node tools/battery/measure.cjs battery "out/The Six Lost Scrolls-win32-x64/SixLostScrolls.exe" Auto
~~~

## Leathmind

| Team member | Contribution |
| --- | --- |
| Pranav Halaharavi | Sound Designer, Audio Engineer and Lead Engineer |
| Noah Jonathan J | Lead Engineer |
| Rahul J | Lead Engineer |
| P. Shashidhar Nag Reddy | Story and Content Creator and Lead Engineer |

[Model origin and conversion](production/chotu/model/manifest.json) · [Model license](production/chotu/model/LICENSE) · [Three.js license](public/three-LICENSE.txt)

[Repository license](LICENSE) · [Side-by-side coaching examples](evidence/Chotu-comparison.html)
