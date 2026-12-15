# The Six Lost Scrolls — production plan

**Status • Collector duel controls, Leathmind opening, Journal Lane and Chapters I–VI playable build 1.6.1.** A1 and the [A2–A5 preview](Hampi-Review.html) were approved for development. The [asset register](art-direction/hampi/manifest.json) records the remaining publication checks.

### Part 2 · Step A diagnostics only

The diagnostic switch is off by default. In a development Electron launch, SCROLLS_DIAGNOSTICS=overlay adds a pointer-transparent readout and SCROLLS_DIAGNOSTICS=log records the same measurements without visible UI. The log is canvas-session.jsonl under the profile folder. The 5-second p99 and worst interval track application post-render calls. Native image decode duration is measured offline in the Chromium trace. The overlay reports resource load time separately. Renderer and combined working sets are sampled every two seconds.

After building, run `node tests/journey.cjs --profile` and `node tests/perf-run.cjs --chase` under the desired power configuration. Each run prints a fresh directory. Run `python tests/canvas-report.py <directory>` to produce frames.csv and summary.json. Check the active GPU, acceleration status and battery field before assigning a hardware tier. SCROLLS_TEST_EXE optionally names a separate Electron binary. SCROLLS_FOREGROUND=1 disables occlusion detection for a separate diagnostic repeat only. SCROLLS_TRACE=0 disables native event capture. Raw trace files can be large. Frame intervals do not certify display presentation timing. Keep the ordinary run and foreground repeat separate.

### Part 1 · Chotu on device

The current Hampi pillar integration supersedes the older hosted-only deployment notes below. Run `npm ci` and `npm run hints:install` on Windows x64 before packaging. Run `npm run build`, `npm run make:win` and `npm run test:hints` in that order. The browser build never bundles OpenVINO. The desktop package copies `production/chotu` outside the application archive for native library loading. Set `SCROLLS_LOCAL_HINTS=0` before packaging to omit the optional backend or before launch to disable it. Set `VITE_HINT_DEMO=0` before the renderer build to hide the extra explanation.

At startup the desktop broker warms eligible devices in separate Electron utility processes. It compares median latency over five warm calls. The per-profile chotu-cache-v1 directory stores compiled models, medians and failed devices. AMD and older Intel processors use CPU directly. Eligible Core Ultra systems probe NPU first, then eligible Intel integrated graphics, then CPU. Subsequent launches warm the cached winner. A failed process falls through to the next healthy candidate. No inference runs on the renderer or Electron main thread.

Settings stores Online hints per profile, separate from the save. It defaults off on desktop and on in HTTP builds. With permission and connectivity, desktop reserves the final 500 ms of a shared 2.5 s deadline for online fallback. If local selection fails earlier, the server gets all remaining time. Use VITE_HINT_URL for the deployed endpoint. The default desktop address is the development service on 127.0.0.1 port 8787. Configure HINT_ORIGINS on the server. Web deployments use /v1/hints by default. No secret is shipped.

The request bytes are unchanged. The server must expose X-Hint-Version with the SHA-256 digest of the JSON pair [sequence,hints]. The renderer checks this same digest, tier, family and variant for either source. Missing or incorrect metadata returns the existing offline line. Update the packaged story copy and renderer digest together after reviewed content changes. The router test checks both copies. Only tiered pillar errors have reviewed alternatives. Other puzzles retain their existing hints.

TinyBERT ranks two reviewed lines, with both candidates constrained to the mistake family already determined by the game. The static export, license, training provenance and model card are in `production/chotu/model`. Selection quality is evaluated separately from the game's rule-based family check. Device timing on Intel remains a hardware release check.

### Nalanda melee

The Collector steps in when Meera stays close and counters after the eclipse if she is within 330 pixels. The two patterns in each phase alternate. In phase I he pairs jab with side kick or cross with sweep. Phase II adds a third hit. Phase III mixes all four. He commits to one direction per chain. The wind-up bar counts down to contact. Duck a jab with S, jump a sweep with W, roll through with Space or tap L just before impact to break the entire chain. Parrying buys two seconds. A missed chain leaves 1.85 seconds to attack if the ward is broken. E and Q retain their existing functions.

`src/collectorMelee.ts` defines the patterns and animates the original painted rush pose. `src/collector.ts` resolves spacing, impact, recovery and ward interruptions. Test with `npm test`, then `npm run build`, `node tests/scroll-wheel.cjs` and `node tests/collector.cjs --film` for the full route.

### Leathmind opening

This entry flow supersedes the older opening and menu descriptions below. The six-second boot shows Leathmind and Six Lost Scrolls. Cue 01 runs for 74 seconds and the ink reveal for five. Subsequent visits start at the open journal. New Game opens six ten-second primer pages, then dissolves into Journal Lane. Continue keeps the existing campaign checkpoint. Journal on the title screen and Replay & cards in the lane journal play both sequences without starting an adventure. Use the arrows to turn primer pages. Esc, Enter or clicking the canvas skips, with a one-second guard at the start of the cold open.

`src/opening.ts` owns the cue clock, labelled captions, audio and single completion path. First viewing and captions use separate local settings with suffixes .01 and .cc for each profile. No campaign schema change is required. `src/openingArt.ts` composes the original study, heroes, landscapes, journal and atlas poses in the Phaser canvas. `src/monsoon.ts` adds synthesized rain to the existing wind. The six regional tracks and Hampi notes supply the title music. Click Enable sound if the browser requires user interaction. Missing media switches the opening to captioned panels. Reduced motion suppresses fast effects and the flying page turn.

The shot list in `src/openingArt.ts` blends adjacent moving shots. `src/screenActing.ts` uses the original portraits and the Kalari rig, with an optional cinematic pose passed to the renderer. Combat still uses its existing pose function. Dialogue drives mouth and beak opening from amplitude at 40 Hz. The envelopes do not encode individual phonemes.

Recreate the temporary Microsoft George radio line using `production/radio.ps1` and `python production/radio.py`. To regenerate the six additional temporary lines, run `production/performances.ps1` under Windows PowerShell with Heera, Mark, Susan and David available, then run `python production/performances.py` with NumPy, SciPy and SoundFile. Keep the resulting WAV files and `content/performance.json` together. Replace temporary voices with cleared narration before public release. Run `node tests/opening-film.cjs` after the build to capture the captioned film preview separately.

Run `npm run build`, `npm test` and `npm run test:opening` for the full first launch and replay checks. After packaging, use `node tests/entry-controls.cjs --desktop` with an isolated profile.

### Journal Lane

This route supersedes the standalone map and travel screens in the original plan below. Start at Dadu’s study after the opening. The banyan has Chotu’s perch and a Keeper notice board. Visit any of the six galleries without earning progress. Enter the first available chapter or replay a restored house. Chapter completion returns Meera to that door. The Konark beach returns her to Odisha. Bring all six powers to the Nalanda gate to open the existing seal challenge and finale.

Move with WASD or arrows. Hold Shift to sprint or Z to walk. Click paving to walk there or click a nameplate to approach a door. E interacts, arrows select and Esc backs out or pauses. M opens travel, Tab the journal, G the emote wheel and H Chotu’s guidance. Reduced motion disables rain, zoom and paint wipes.

The Phaser scene in `src/journalLane.ts` reads the campaign through the existing save hooks. `src/laneRules.ts` handles routes, collision and house states. `content/hub.json` owns the six facades, doors and lobby collections. Art sources live in `art-direction/hub`. Run `node production/hub.cjs` with Sharp available only when refreshing the shipped WebP exports. The version 1 save adds lanePos, laneFace and a six-bit visited mask. Legacy maps resume at the study, completed regional journals at their house and active checkpoints in their chapter.

Run `npm run build` before browser tests or packaging. Keep the assets folder next to both HTML files. Open index.html for the campaign or preview.html for the isolated Karnataka preview. Use the same browser profile and origin to retain saves. Run `npm test`, then `node tests/lane.cjs` and `node tests/journey.cjs`. The full browser suite is `npm run test:e2e`. On Windows, run `npm run make:win` and test the packaged application with `node tests/lane.cjs --desktop`.

### Nalanda duel

The Last Library reveal leads to three playable phases before the reunion. The route runs from 15 to 19, 20, 21, 22 and back to 16–18. Each phase has its own checkpoint. The title shortcut uses a temporary save, while Fight again in the completed campaign journal starts a saved rematch. Continue after the ending returns to the Nalanda gate.

Move with A and D, jump with W, duck with S, roll with Space and parry with L. Alternate J and K for palms and kicks. During the last 150 ms of attack recovery, a single early follow-up is queued. H pauses for phase help.

Tap E or click the highlighted scroll to counter the current ward. The prompt explains range, recharge and incoming orbs. Only valid casts consume the selected power. Q pauses the duel and opens the six-scroll wheel. Choose with arrows or A/D and press E, or click a power. Q or Esc cancels. Movement, enemy timers and cooldowns stop while choosing. Other chapters retain their controls.

Echo pushes out from Meera’s hands. Water raises a shield. Kalari uses the original spin. Roots grow from the floor as Meera lowers her stance. Strings pulls the Collector over 400 ms and Sunbeam reflects a real projectile. The Collector retreats over 550 ms when a health segment breaks. After the third phase, E starts the binding animation and leads to the original reunion. Reduced motion suppresses camera shake and the retreat arc.

1. Break the voice ward with Echo and a close Kalari spin. During an eclipse, move through the rush into the gold circle.
2. Gather Water, bind with Roots and pull with Strings. Watch for falling seals.
3. Reflect violet orbs with Light. Each prism hides a different defence. Survive the crossing waves, then use Strings to bind the defeated Collector.

Run `node tests/scroll-wheel.cjs` for pointer and wheel controls, `node tests/collector.cjs --film` to record the shortcut or `node tests/konark.cjs` to check the campaign. Use `--desktop` on the packaged Collector test. The original painted Meera rig is shared with Kerala. The new sprite sources, scene prompts and synthesized battle score are in `art-direction/konark/duel.json` and `production/collector.py`.

### Konark and the Last Library

Continue from the Abhaneri journal or select Konark on the title screen. The shortcut selects Chapter VI as the active checkpoint. E advances illustrated scenes. H pauses the current challenge for instructions. The roof, both Collector phases, both escape runs and Nalanda have individual checkpoints. Use Slower pace for additional time.

1. Three sun positions use coupled mirrors with 6, 7 and 9 turns available. A and D select a dial, W and S rotate, E confirms and R resets. Each mirror turns the ray by twice its own angle.
2. Repeat five poses, then reverse and mirror seven. A, W and D choose the gesture, Space mirrors and E commits. These illustrations are stylized game cues. Obtain Odissi practitioner review before educational use.
3. Traverse the roof with the five earlier abilities. Claim Light. Defeat the Collector’s rooftop team and redirect sunlight into three lenses, then four during the storm. Dodge falling stones, duck the sweep and escape through two collapsing courses to land on the stone horse.
4. Solve the six coupled scroll seals at Nalanda in five moves. The illustrated finale reveals the Collector, brings back the Keepers and reunites Meera with Dadu. The journal stores the ending separately from obtaining Light. The rooftop events and the hidden library are fictional.

Run `npm test`, `npm run build` and `node tests/konark.cjs`. Add `--film` for a silent canvas capture or `--desktop` after packaging. Rules are in `src/konarkRules.ts`. Artwork sources and prompts are in `art-direction/konark`. The two synthesized tracks are reproducible with `production/sun.py`. Voice acting, a photographic credits montage and optional cross-region bonus routes remain outside this build.

### Abhaneri preview

Use the Meghalaya journal or the Abhaneri title button. The shortcut selects Chapter V as the active save. Each act, stair layer, patrol and duel has its own checkpoint. E advances illustrated dialogue and gateways. H pauses a challenge to show its instructions.

1. Kathputli uses four coupled strings with five heights. Read the current height, target and signed change. A / D selects, W / S pulls, E performs, R resets. Minimum solutions require 5, 7 and 8 pulls. The three clues persist across sessions.
2. Navigate two 35-node layers in 22 and 26 moves. Change the light at brass dials with Space, prepare a crossing with Q or F, and take three moves of air from pools with E. The lower story order is reversed.
3. Steal the bells and clappers on three terraces per route. Space hides at screens. Use F to distract and Q to bind. Hold W to sneak over brass plates and watch the second light. E takes an item and S descends. The clock starts with the first movement.
4. Leap between lifts with A / D. Dodge with Space and counter with J. A successful hit destabilizes the lift. After four hits, watch the reflection reveal, then use Q to light the four linked anchors and Space to swing out.

Rules and checkpoints live in `src/abhaneriRules.ts`, `src/abhaneri.ts` and `src/rules.ts`. Run `npm test`, `npm run build` and `node tests/abhaneri.cjs`. Add `--film` for a silent canvas capture or `--desktop` after Windows packaging. Source art is in `art-direction/abhaneri`. Generate the two original synthesized tracks with `production/baori.py`. Chapter VI and the cross-region bonus routes are future work.

### Meghalaya preview

Enter Chapter IV from Kerala’s journal or select Meghalaya on the title screen. The shortcut moves the active checkpoint to Meghalaya. The three illustrated dialogue scenes use E to advance and have a skip button. Each stage saves on entry. Hard is the default. A mistake consumes a heart and returns Meera to the most recent ledge or arch. The third loss offers a retry with optional Slower pace. Leaving a stage resets its intermediate checkpoints.

1. W and S steer diagonally for two sap. D grows straight for one. Touch every numbered bud in 18 seconds on the first crossing and 16 on the second. The second crossing has exactly 18 sap. A or R unwinds, and H marks the next bud.
2. Cross the gorge with running jumps and slides. F removes the trunk. On the falls, A, W and D select relative holds, S braces against torrents, Space swings and F frees the bird or stops the motor. Grip drains across moves until moss restores it. Kerala’s scroll extends grip by 10%. Checkpoints are at 10 and 20 of 30 holds.
3. Keep D held through the burning span. Jump small gaps with W, slide with S use Q beside green buds and swing with F at purple knots. At the hollow tree, earn Patience and demonstrate Root Call by growing a ladder and a crossing.

Run `npm test` and `node tests/meghalaya.cjs` after `npm run build`. Use `--desktop` after packaging to check the Windows build. Art sources and prompts live in `art-direction/meghalaya`, runtime files in `assets/meghalaya` and the rain and flute synthesis in `production/mist.py`. The return alcove, enemy restraint and Chapter V remain future work.

### Revised Hampi route

Version 0.3.0 supersedes the introductory counts below. Venkanna opens the first gateway to Lantern Watch. Hide behind columns with S, send Chotu to distract both scouts with F, then take two keys to the central arch. Detection costs a heart and returns Meera to the entrance. Keys persist until all hearts are lost. Finish three memory rounds, then strike four Guardian seals as their rings turn gold. A miss preserves cleared seals. The chase now has six gaps, five beams and a saved midpoint before the faster section. At two forks use F to hook a gold anchor and take the upper path. Slide beneath the obstruction, then press E to collect a relic. Each grants one extra heart per Guardian verse. The lower route requires two consecutive jumps.

The Stone Guardian guards the chariot. Remember each call, jump or slide when the countdown turns teal and spend the two earned charges at the correct stones with E. R replays the phrase and resets its progress. Each cleared verse saves. Replaying after completing Hampi rotates the melodies.

The chariot teaches independent turns before a linked second constellation. H suggests the next turn. The final Echo Strike trial includes a pressure plate. Use F after activating the first seal to leave a double. Jump and strike the high seal, then break the wall before the double fades in 4.5 seconds (8 seconds on slower pace). Use E or click a glowing gateway to leave each cleared area. Gateways lead through Hampi to the journal. Choose Dholavira from the journal to continue.

Use A/D to move or select, W to jump or strike the selected pillar, S to slide, and W/S to turn the selected wheel. Space, arrows and numbered pillars remain available. E interacts and Q casts Echo Strike. Use Settings for slower timing.

### Dholavira preview route

Version 0.5.0 supersedes the earlier Dholavira outline. Choose Dholavira on a fresh title screen or travel from the Hampi journal. Continue resumes the last gateway destination. Old completed Chapter II saves stay on the journal with Replay II available. New game resets both chapters. Browser progress may be separate for each file location. The packaged app uses its own profile.

- Find the four seals on the ledges, use Q to break the buried gate and enter with E. WASD and arrows control movement and selection.
- Click or press E to rotate channels. Matching letter pairs turn in opposite directions. Connect IN to OUT through every numbered well in order, then use F. H suggests an orientation. R resets the current tank. Each larger tank adds paired gears. Place seals with 1–4. Four fixed stones determine one solution across rows, columns, boxes and both marked diagonals.
- Study the 23 by 11 districts before moving. Cross the blue switch to open the central bars, collect every key, then reach the arch. Each key powers either three seconds of freeze with Q or a shortcut with F beside a marked wall. H traces the next six steps. The unmodified routes take 66, 74 and 106 steps in 23, 29 and 36 seconds. A failed run grants two more seconds on retry up to eight. The animated sand front signals time pressure and the countdown determines failure.
- Collect three numbered air pockets during the dive. The next gateway saves the rising cistern at checkpoint 12. Climb 13 ledges above the rising water. Red platforms crumble after 1.05 seconds and return after 2.45. Blue platforms carry Meera sideways. Ring four bells with Q on their ledges to lower the water and unlock successive flights. Exit at the summit to journal checkpoint 11. Slower pace extends storm and dive time and reduces flood speed.
- See src/desert.ts for rendering and input, src/desertRules.ts for puzzles and navigation, src/squall.ts for layered animated dust, art-direction/dholavira/prompts.json for artwork and production/rann.py for the score. The journal links to [UNESCO](https://whc.unesco.org/en/list/1645/). The seal rules, Keeper and magic are fictional. Regional review, first-time difficulty testing, optional collectibles and a full Lieutenant scene remain pending.
- Run npm test, node tests/desert.cjs and node tests/storm.cjs after the browser build. Run node tests/desert.cjs --desktop after packaging. The installer is unsigned and clean-machine installation is unverified.

### Kerala preview route

Version 0.7.1 keeps the free movement and combat system introduced in 0.7.0. The fighters now use the original painted character sheets bound to the moving joints in src/paintedRig.ts. Choose Captain duel on the title screen for a standalone match that leaves adventure progress intact. See [combat notes](KERALA-BOSS.md).

After the race, enter the prize ceremony. The Collector’s hired captain steals the crew’s cash prize. Meera chases him across the boats. The theft and pursuit use illustrated panels followed by a conversation on the deck. Press E to advance, use Skip or let the introduction play. Retries resume the fight. After the duel, E closes the return scene. The Captain duel shortcut includes the story. Source artwork and prompts are in art-direction/kerala/prize-prompts.json.

Version 0.6.0 adds Chapter III. Start from the Kerala button on a fresh title screen, or travel from the Dholavira journal. Continue loads the last gateway destination, including individual duel rounds. Replay III keeps the optional shell. The chapter uses src/kerala.ts and src/keralaRules.ts. Checkpoints 0 to 10 cover arrival, the two lessons, the dive, the race, three deck rounds, the reward, the boathouse and the journal.

- Use A/D to move, double tap to dash, W to jump, S to crouch and Space to roll. J strikes, K kicks and L guards. Try J J K on contact, S + K to sweep, W then K for an aerial kick, Q at full focus and F while airborne. Land a palm and kick and perform a roll, then win the practice bout against Amma.
- Swim with WASD through the current to four numbered pearls. Each restores twelve seconds of air. Optional gold shell stores one sprint for the start of each race attempt.
- Version 0.6.1 makes Vallam Kali a 370 m race. Row with Space or E, steer with A and D, and avoid obstacles at the bow. Each good stroke contributes 8.8 m of travel, each perfect one 11.2 m, with exponential drag between strokes. F spends three perfect strokes for four beats of protection and 5 m more per successful pull. Hazards occupy fixed course positions. The rival finishes after 48 beats with two more beats per retry, up to six extra. Cross the finish early to win.
- In the continuous deck duel, crouch or jump through waves. The captain braces against repeated attacks. Retreat, roll through or guard, then move in during recovery. Clear all three phases to return the stolen prize money and receive Strength. In the boathouse use Q by the cracked screen, push the chest right with D and use F at the plate before walking to the arch.
- [Kerala Tourism](https://www.keralatourism.org/event/pamba-boatrace/97/) supports the journal entry about rowing in unison and vanchipattu. The game uses original synthesized percussion and music from production/kerala.py. A reviewed vocal recording, local cultural review and first-time player balancing remain open. Original illustrations and prompts are in art-direction/kerala. The dive reuses Dholavira swimming art.
- Run node tests/kerala.cjs after the browser build and node tests/kerala.cjs --desktop after packaging. Tests migrate a completed Chapter II checkpoint, collect the shell, row, fight through the three phases and verify the journal after relaunch. The Windows installer is unsigned.

### Run and verify the preview

- Open [the browser build](dist/index.html) with its assets directory alongside it. Extract the entire [offline ZIP](out/Six-Lost-Scrolls-0.7.1-Browser.zip) when moving it to another computer. Windows x64 builds are under out/make/squirrel.windows/x64. Use the unsigned build for internal review.
- On Node 24 with npm 11 run `npm ci`, then `npm run dev`. Use `npm test`, `npm run build`, `npm run test:e2e` with Chrome installed, and on Windows `npm run make:win` followed by `node tests/journey.cjs --desktop`. The latter uses an isolated profile. Run `node tests/hints.mjs` with port 8787 free for simulated model responses.
- The included builds use local hints. To exercise the model in development, set OPENAI_API_KEY and a verified HINT_MODEL in the server environment, run `npm run hints` and start Vite separately. Use VITE_HINT_URL for an external HTTPS gateway and HINT_ORIGINS for its allowlist. Keep secrets out of the renderer. Confirm access, deployment limits and live hint relevance before the event.
- The first slice uses one Phaser Canvas scene with fixed-step movement, authored JSON collision spans, browser audio and a versioned localStorage checkpoint. Tiled and Arcade integration, IndexedDB migration with recovery, additional accessibility options, performance tuning, independent clean-machine install, signing and live AI acceptance remain open. Keep browser and desktop progress separate.

### Hampi handoff

- Open the review page from the project root with the adjacent assets directory intact. Use Motion to inspect cycles, Interface to inspect labels and Sound cues to audition the 27 clips. The chamber camera shows Meera at 214 logical units for the puzzle. Traversal uses 112.
- [Artwork sources](art-direction/hampi/) include the original PNGs, generation prompts and 48 kHz masters under audio. [Runtime candidates](assets/hampi/) include atlas rectangles, animation tags, layer placements, captions and localized copy in English. The assembled views use the same exports as the handoff. The six destination labels await their reviewed geographic map.
- Current backgrounds are approximately 1672 × 941 paintings. Preserve native detail. The vista, arches, tile pieces, foliage and effects allow independent scrolling in the chase. Other rooms use fixed paintings with separate actors and props. Additional sky masks, extended edges and higher-resolution layers remain for camera travel beyond those compositions.
- Most special actions are key poses. Review limb continuity, add in-betweens and tune foot contact during movement integration. Replace the temporary Microsoft Ravi read with cleared narration. The synthesized score and Chotu calls are timing references for regional performance review. Confirm fonts, recordings, competition disclosures and regional review before publication.

[The story and theme guide](the-six-lost-scrolls.md) governs characters, dialogue intent, regional identities, story outcomes and film order. This document governs playable scope, adaptations, production order and acceptance. The three supplied six-panel sheets set the visual target for 18 challenges. Counts, timings and budgets below are initial production decisions to test. Record approved changes here before dependent work starts.

## 1. Experience and delivery

Build a single-player, family-friendly painted adventure across India. A player should be able to name the person who taught them a skill, use it under pressure, then recognize it in a different place. The journal gradually changes from Dadu’s investigation to Meera’s account of the people she met. The Collector values ownership. Meera learns stewardship.

| Delivery | Included | Completion |
| --- | --- | --- |
| First playable and Track 3 candidate | A 5–10 minute Hampi route including a brief opening, arrival, traversal, Venkanna, Song of the Pillars, adaptive help, checkpointed boulder escape, short wheel alignment, victory, Echo Strike and one sourced Heritage Card | A new player reaches the journal with Sound recorded, can replay, and sees a clear end-of-preview message. Other regions are labelled as future chapters. |
| Complete Hampi | Expand the same route with a bazaar patrol, secret, full chase, Stone Guardian, full constellation lock and return path | All three illustrated challenges, the Guardian and the first power work together. This chapter sets the quality bar for the other five. |
| Full adventure | Six regions in story order, 18 challenges, traversal and encounters, six powers, backtracking, collections, 14 film slots and Nalanda | A fresh save reaches the reunion, public library epilogue, credits and postgame journal. No optional collectible or network access gates the ending. |

**Preview cut order.** Reduce film polish, remove optional rooms, compress the wheel lock into its victory cue, then shorten or remove the chase if necessary. Keep movement, the Keeper’s lesson, accessible puzzle, live Chotu demonstration, scroll, power use, journal and source. Apply cuts to the preview profile only. The complete campaign retains every encounter below.

**Humanity XP — Open Innovation.** Carry forward the cultural preservation objective from the existing plan. The organizer screenshot and full rules are absent from this repository. Before submission planning is locked, the release owner must confirm the track wording, deadline, judging platform, connectivity, runtime AI requirement, permitted tools, disclosure, licensing, size and upload limits. Record evidence and any required changes. Treat this as a delivery assumption until confirmed. See [UNESCO on transmission](https://ich.unesco.org/en/transmission-00078).

## 2. Story and progression decisions

- Open with *The Fire and the Promise*. Frame the 1193 escape and six couriers as the journal’s legend. Successive custodians moved the scrolls and devised new tests over centuries. This explains the later monuments and traditions. In monsoon Pune, 17-year-old Meera Rao finds Professor Arjun Rao’s recording, meets his mynah Chotu and takes the journal. Keep Arjun present through recordings and writing until Nalanda.
- The map shows six glowing destinations and a scroll shelf. Only Hampi is open initially. Offer the next unlocked destination and any completed region. Preview a locked destination’s required power. Show a short skippable travel transition. Revisits start at a safe arrival point with a shortcut to cleared rooms.
- Use side-view traversal throughout. For legibility, switch to fixed puzzle close-ups, a top-down city grid, a rear-view boat lane course and an angled stepwell with authored paths. Return to the same player state and camera anchor at each exit. No free 3D navigation.
- Keep Chotu’s nervous humour sparse during danger. Give him one reachable perch or remote action per region, starting with retrieving a practice-room key. Each Keeper demonstrates a skill, reacts to the player’s attempt and leaves a personal note. Meera sends a location update through the journal after each victory, setting up the Keepers’ arrival at Nalanda.
- The masked Lieutenant first appears in Dholavira. Show the Collector through radio, gloves, silhouette and helicopter until his face reveal in the Last Library. Preserve his calm menace, the Lieutenant’s decision to walk away, Chotu’s key rescue, the community intervention, reunion and sequel tease. Keep all outcomes nonlethal and free of gore. Introduce basic patrols in Hampi, alert scouts in Dholavira, heavy rivals in Kerala, entangling hazards in Meghalaya and lantern patrols in Abhaneri. Combine familiar patterns in Konark. Before training, rely on evasion, hiding and distractions.
- Stage hazards, breakable passages, rapid root growth and supernatural tests in invented spaces, replicas or visions. Show protected monuments intact. Venkanna plays a practice replica. Never prompt visitors to strike historic stone. Keep the story’s affection for living traditions and avoid blanket claims about their disappearance.

**Normal transitions**

1. Boot → title → New Game or Continue → opening once → journal → travel → arrival → exploration and Keeper → regional challenges → victory → local power trial → journal. In the campaign each region includes at least one optional discovery and one avoidable patrol or interference encounter.
2. At the final challenge exit, save a pending victory. On victory completion or skip, commit the scroll, gift, core card, note and trial checkpoint together. Derive powers from scroll IDs. Finishing the trial opens onward travel. If interrupted, resume at the last committed step.
3. The sixth pickup is provisional through the roof escape. Victory shows the six-scroll sky map. Use Sunbeam at the Nalanda threshold as the sixth trial, then automatically start *The Last Library*. Offer a save-and-quit prompt at the threshold. Continue resumes there if interrupted. Finishing or skipping the finale unlocks credits and free return travel.
4. Reserve cue 01 for opening, 02–13 for arrival and victory pairs in route order, 14 for the finale. The film team supplies final media separately. Captioned panels cover every missing or failed clip. Skip, ended and fallback share one completion handler. Journal playback has no campaign side effects.

## 3. Playable route

Each row contains three numbered challenge slots. Place checkpoints before each slot and between distinct boss stages. Preserve completed stages on failure. Introduce the lesson in a safe interaction before applying time pressure.

| Region and Keeper | Challenge sequence and success conditions | Reward, trial and reuse |
| --- | --- | --- |
| 1 · Hampi, Karnataka · Thatha Venkanna | **01 Song of the Pillars** repeats a growing four-pillar melody. **02 Boulder chase** runs through gaps, low beams and collapsing flooring. **03 Chariot chamber** uses timed pillar responses to clear three Guardian armour rings, then turns two wheels until the constellation connects. The wheels reveal the scroll. | Sound → Echo Strike. Open a marked fictional passage, then clear a buried access route in Dholavira. Also briefly stun pursuers. |
| 2 · Dholavira, Gujarat · Rukhsana | **04 Bring Back the Water** toggles three sluices to fill three stepped tanks in the carved order, unlocking the stair. Show flow direction and reset only the current routing attempt. **05 Seals** finds and matches bull, unicorn-like creature, elephant and sign impressions by shape. **06 Sandstorm** follows Rukhsana’s subtitled directions through three grid junctions ahead of an advancing sand front. The Lieutenant triggers the escape. The last full tank reveals the scroll. | Rivers → Water Walker. Swim through a safe outlet, then dive to a Kerala backwater entrance. Surface to refill breath. |
| 3 · Alappuzha, Kerala · Gurukkal Amma | **07 Kalari training** teaches dodge, block and strike, with a high kick as a strike variation. Pass one prompted and one mixed sequence. **08 Vallam Kali** rows to vanchipattu across three lanes. Avoid logs, rival interference and motorboat wakes. Three perfect beats earn a sprint. Win the race before **09 Deck duel** against the hired captain. Answer three stance patterns on the moving boat. Victory starts with a brief finish-line reprise. | Strength → Kalari Arts. Push a heavy obstacle, then move a fallen barrier in Meghalaya. Add spinning kick and ground slam as stylized encounter actions. |
| 4 · Meghalaya · Bah Kyn and his grandmother | **10 Grow the Bridge** guides connected roots across marked sockets in a time-lapse vision, first freely then on a timer. **11 Waterfall climb** links holds, swings and wet ledges with shorter grip time. Stop the cutters and free a trapped animal along the route. **12 Bridge collapse** outruns the Lieutenant’s fire while triggering growth ahead. Reach the cliff confrontation and hollow tree. | Patience → Root Call. Grow a ladder at a marked bed, then bridge a broken stair in Abhaneri. Roots can briefly restrain a pursuer. |
| 5 · Abhaneri, Rajasthan · Bhanwar Lal ji | **13 Kathputli** adjusts string heights to stage three story beats. Save each earned clue in order. **14 Chand Baori** follows those symbols through a stair graph with viewpoint switches, flooded paths and false loops. **15 Lieutenant** sneaks between shadows past patrols, then confronts her on moving platforms using learned actions. Use the reflection to find the scroll overhead. | Stories → Puppet Strings. Pull a distant lever, then swing to a Konark mirror platform. Allow marked objects to be pulled and opponents briefly unbalanced. |
| 6 · Konark, Odisha · Guru Sanjukta | Use all five prior powers on the approach. **16 Catch the Sun** routes beams through three mirrors to target spokes at successive sun angles. Hold each time of day until solved. **17 Dancing Walls** matches a reviewed sequence of three Odissi silhouettes with discrete pose controls. **18 Final Grab** takes the scroll under the helicopter, escapes falling ledges, searchlight sweeps and rotating wheels, then lands on the stone horse. | Light → Sunbeam. Illuminate the Nalanda entrance and activate its light seal. On revisits, reveal dark routes or briefly dazzle pursuers. |

**Full-game collection rules.** Grant one core card and one small Keeper gift per first victory. Hide one extra card and one transcribed Dadu recording in each region. Individual cards remain readable immediately. All 12 unlock the illustrated gallery. Give Hampi a Root Call return route, Dholavira a dive cache, Kerala a Strings anchor, Meghalaya a Sunbeam alcove, Abhaneri a light clue and Konark a post-trial shortcut. Keep return rewards optional. Gifts in order improve recovery, breath, stamina, grip, swing timing and light duration. Start with a 10% improvement to the corresponding duration or recovery rate. Add three uniquely identified coins per region and a journal trader after the route works. Limit purchases to two extra hearts at six coins each and a six-coin collectible locator. Never require purchases.

## 4. Controls, fairness and the Hampi reference build

Target desktop keyboard first, with pointer alternatives in puzzles and menus. Use one action map for prompts and remapping. A/D or arrows move, Space jumps or confirms the active rhythm action, Down slides or dives, Shift dodges, E interacts or grabs, Q uses a contextual power, J strikes, K blocks, H asks Chotu, R replays the cue, Tab opens the journal and Esc pauses or backs out. In fixed challenges show the active bindings and suppress conflicting world inputs. Offer number keys 1–4 for pillars, left/right to select a wheel and up/down to turn. Provide selection and confirmation alternatives for every drag.

- **Movement.** Use a 1280 × 720 logical viewport, fit with letterboxing, 32-unit collision grid and fixed 60 Hz physics. Start at 260 units/s, gravity 1600 units/s² and jump velocity −600 units/s. Allow 100 ms of late jump grace and 120 ms of jump buffering. Start with gaps of 96–144 units. Snap to authored ledges with clear headroom. Check clearance before standing. Keep camera look-ahead in the run direction.
- **Failure.** Start with three hearts. Ordinary hits cost one and grant one second of recovery. Falls, chase capture or empty health restore the encounter checkpoint within two seconds with full hearts. Puzzle errors allow immediate retry without health cost. After two failures offer a slower pace or longer timing window. Never silently change difficulty.
- **Accessibility.** Provide captions with speaker labels, scalable text, high contrast, reduced motion, independent music/effects/voice controls and visual equivalents for every audio cue. Pause timers, playback and inputs on focus loss. Resume on confirmation with a count-in for timed sequences. No camera, microphone or compulsory audio.
- **Timing.** Schedule notes against the audio clock, with a monotonic clock for silent mode. Start rhythm scoring at ±90 ms perfect and ±180 ms good, with an assist window of ±280 ms. Offer latency adjustment. Hampi’s memory rounds grade order alone. Keep the Guardian’s timed responses and the boat race separate from memory scoring.

### First playable beats

| Target | Implementation and verification |
| --- | --- |
| 0–1 min | Short captioned opening, journal destination, sunrise arrival. Check skip and resume at arrival. |
| 1–2 min | Teach one jump, ledge, slide and Chotu interaction with a safe landing. Venkanna demonstrates listening and points to the replicas. |
| 2–5 min | Four fixed pillars pair unique tones with elephant, peacock, lion and bull glyphs, numbers and light pulses. Play a three-note motif, then extend to four and five notes. Use 650 ms spacing, separate Listen and Repeat states, show progress and ignore taps during playback. Evaluate after the last input so Chotu can distinguish a swap from a repeated error. A mismatch preserves cleared rounds, offers replay and enables contextual help. |
| 5–7 min | Escape over two gaps and under one beam with advance cues. Retry from the corridor entrance. Preview goes straight to two eight-stop wheels. Rotate in 45° steps until each marked star meets its fixed sky target. Full Hampi inserts the Guardian first. |
| 7–9 min | Wheel alignment reveals Sound. Play victory, grant once, use Echo Strike on a marked barrier and return to the filled shelf. Display Venkanna’s note, the real-site fact, fictional elements and a reviewed source link. Verify reload and replay. |

## 5. Asset generation phase

Start with Hampi and shared character identity. Approve the look before producing variants. Complete the first playable asset pack before engineering. Produce later regional packs against the tested Hampi pipeline before implementing each region. Keep final film production on its own handoff schedule.

### Art direction and batches

| Order | Deliverables | Approval test |
| --- | --- | --- |
| A1 · Identity | Meera front, profile, back and action silhouettes, scale lineup with Chotu and Venkanna, expression sheet, outfit swatches, one Hampi gameplay composition and one journal spread | Match the supplied paintings at gameplay scale. Use the illustrated deep teal tunic and red scarf, with the guide’s earthy leather boots, satchel, cream trim and moving braid. Preserve her age and proportions. Approve one consistent design for all views. |
| A2 · Environments | Hampi sunrise bazaar, replica hall, escape corridor, starlit chariot chamber and exit passage. Produce clean sky, distant scenery, architecture, playable surfaces, foreground occluders and light overlays as independent layers. Include seamless corridor extensions, tile edges, landing markers and collision annotations. | Inspect at 1280 × 720 and 1920 × 1080. Check seams, feet on ground, readable gaps, unobstructed faces, camera margins and contrast. No hearts, arrows, text, characters or movable props baked into scenery. |
| A3 · Actors and props | Meera idle, run, jump, fall, land, ledge grab, climb, slide, roll, interact, hurt, recover, Echo and celebration. Chotu perch, flap, scout, retrieve and hum. Venkanna idle, speak and demonstrate. Separate pillar bodies, four glyphs, glows, stone door, rotating boulder, debris, low beam, wheel hubs, two wheels, stars, passage states and scroll. Reserve Guardian and patrol sets for complete Hampi. | Review contact sheets and frame sequences for consistent anatomy, looping, foot contact, scarf direction and alpha edges. Test wheel pivots and prop states over clean backgrounds. |
| A4 · Interface and narrative | Title, pause, settings, prompts, hearts, captions, hint panel, six map pins, shelf states, card, recording controls, chapter completion, icon, credits and panels for cues 01–03. Keep text editable. | Readable at laptop scale and 150% UI size. All cues distinguishable in greyscale. Verify map geography, script coverage, dialogue order and attribution. |
| A5 · Sound | Meera motif, calm and chase loops, four isolated pillar tones, matching Chotu phrases, footsteps, jump, landing, stone movement, reward, Echo, UI, ambience and recording with transcript. Use studio sounds. | Tones remain distinct over ducked music. Check loops, peak levels, captions, synchronization, performance releases and redistribution rights. |
| A6 · Expansion | For each later region, approve a colour key, Keeper and opponent sheets, challenge-specific camera and prop states, ability animations, traversal kit, card pair, recording, musical variation and two film handoffs. Add Nalanda, Pune and credits to the cinematic package. | Every challenge has start, action, feedback, failure and success coverage. Validate reusable character scale and region-specific movement before making extra frames. |

**Regional direction.** Hampi uses orange stone, river light, veena and flute. Dholavira uses salt white, sand and pale blue with wind, clay and flute. Kerala pairs rain-green backwaters and red accents with chenda and a reviewed rowing song. Meghalaya blends blue-green mist, moss, fireflies, bamboo flute and rainfall. Rajasthan moves from saffron, pink and turquoise fair lights to deep blue shadows, dholak, puppet voice and echoes. Konark moves from dark stone and dawn gold to storm grey, bells, ocean and Odissi accompaniment. Reprise Meera’s motif in each region and combine the six arrangements at Nalanda.

### Production contract

- **Masters and exports.** Keep editable layered masters, prompts, approved references, stems and consent records outside the shipping tree. Use Krita for painting, Aseprite for frame timing, Tiled for maps, REAPER or Audacity for audio and Resolve or Shotcut for film assembly. Use original generated artwork with manual cleanup and reviewed performance material. Maintain one approved reference per character. Replace inconsistent frames before packing.
- **Scale and pivots.** Paint at 2× logical scale, allowing for camera travel plus 10% overscan at exposed edges. Meera stands about 112 logical units tall in traversal. Use bottom-centre feet, centre wheel hubs and named hand, shoulder and tether sockets. Keep hitboxes independent of costume and frame bounds. Start at 8 run frames and 6 idle frames, 12 fps, with separate takeoff, airborne and landing poses. Preserve full-colour painted edges.
- **Runtime formats.** Export sRGB WebP scenery, straight-alpha PNG sprites and JSON atlases up to 2048² per page. Split long backgrounds into chunks. Use local licensed WOFF2 fonts, UTF-8 strings and captions. Keep 48 kHz WAV masters, export short WAV cues and compressed Ogg music. Test one 1080p H.264/AAC MP4 with WebVTT in both clients before encoding all films. Retain panel fallback. Load only current region plus shared assets and the next required cue.
- **IDs and rights.** Use lowercase IDs such as hampi.pillar.elephant.glow and exports under assets/<region>/<kind>/. Each manifest entry records ID, owner, revision, path, hash, dimensions or duration, scale, pivot, frame tags, origin, license or written permission, required credit, AI tool and prompt reference, edits, cultural reviewer and approval status. Check missing states, duplicate IDs and file case before integration. Package approved exports only. Clear photography separately for the final credits.
- **Cultural review.** Each card contains a Keeper observation, one or two sourced facts, a clear fiction note and a responsible action. Track claim, source URL, relevant passage, access date and review decision separately from media rights. Verify names, titles, pronunciation, attire, dance poses and musical practice with regional expertise. Check contested dates, exact ages, superlatives, sundial precision and claims of decline before use. Seal matching implies no translation. Explain generations of root care alongside the magical time-lapse. Start with [Hampi](https://culture.gov.in/group-monuments-hampi), [Stone Chariot](https://vijayanagara.nic.in/en/tourist-place/stone-chariot-hampi/) and [Dholavira](https://whc.unesco.org/en/list/1645/). Require reviewed evidence for every other region before copy lock.

## 6. Engineering architecture

**Decision.** One npm repository, strict TypeScript, Node LTS, Vite, Phaser with Arcade Physics, Tiled JSON, HTML/CSS overlays, a Node HTTPS hint service and Electron Forge with Squirrel.Windows for Windows x64. Use Vitest and Playwright. Pin a compatible toolchain and commit the lockfile at technical proof. Use GPT‑6.3 Astra in Codex for implementation. Verify the separately configured runtime model against actual account access during engineering. Keep Vite’s renderer build independent of Forge.

| Boundary | Responsibility |
| --- | --- |
| src/core | Pure TypeScript campaign reducer, transitions, abilities, checkpoints, challenge rules, rewards and save migrations. No browser or Phaser imports. |
| src/game | Boot, preload, exploration, challenge and film scenes. Shared camera, controls, animation, collision, particles and audio scheduler. Scene shutdown disposes listeners, timers, sounds and pending hints. |
| src/ui | Accessible DOM title, journal, dialogue, captions, pause, settings, credits and focus restoration. One input owner at a time. |
| content and assets | Validated region definitions, dialogue, strings, cards, film cues, approved hints, Tiled maps and local media. Separate preview and campaign manifests reference shared content IDs. |
| server | HTTPS POST /v1/hints, policy and content validation, model adapter, request limits and operational counts. Deploy separately from clients. |
| desktop | Minimal Electron main process, stable app origin, navigation policy, packaging and installer startup. Share the renderer and all gameplay rules. |
| tests | Fixtures for old saves, challenge replays, map checks, AI responses and end-to-end journeys. |

**Content contract.** Use region IDs hampi, dholavira, kerala, meghalaya, abhaneri and konark. A region lists prerequisites, maps, spawn and checkpoint IDs, Keeper, ordered challenges, arrival and victory cues, reward, trial, optional returns and card IDs. A challenge provides enter, input, fixed update, snapshot, retry and dispose operations. Emit typed events for cue playback, progress, failure and completion. Only the campaign reducer grants rewards. Check all references, graph reachability, required powers and trial exits at build time.

**Maps.** Author named Tiled layers collision, oneWay, hazards, spawns, checkpoints, interactables, gates, cameraBounds and artAnchors. Use simple rectangular colliders and explicit ledge markers. Use a deterministic grid for water and storm routing, a node graph for stairs and roots, lane indices for boats and a bounded ray path for mirrors. Stop repeated mirror states and mark loops visibly. Keep specialty logic local until shared by two regions.

**Save contract.** Use IndexedDB with one profile per origin, separate preview and campaign slots and a last-good snapshot. Persist schema and content versions, current phase, region, map, checkpoint, cleared stages, pending cue, trial flags, scrolls, gifts, cards, recordings, clues, claimed coin IDs, purchases, settings and finale state. Save atomically on checkpoint, pickup, reward, trial exit and settings change. Rebuild transient physics and timers on resume. Validate and migrate on boot, recover invalid data from backup, then offer a confirmed reset. Warn visibly when storage fails and allow session play. Never overwrite an unknown newer schema. Map preview completion to a complete-Hampi replay option without duplicating rewards. Browser and desktop saves stay local and independent.

## 7. Chotu’s adaptive hints

Use the Keeper’s vocabulary and Chotu’s personality. Allow help on request without punishing experimentation. Give a nudge first, then an observable next action on a repeated request. Always offer replay. Author and review candidate lines for each puzzle and tier before integration.

1. On H, send content version, puzzle ID, round, bounded recent action codes, attempt count, tier and previously shown hint IDs. Pause timed puzzles during help. Send no name, voice, journal text or free-form input.
2. The server validates the payload and derives allowed hints from reviewed content. Use the OpenAI Responses API with preferred model ID gpt-6.3-astra, configured server-side. Ask the model to infer the misunderstanding from the sequence and choose one hint ID among multiple safe candidates. Validate structured output, membership, tier and version. Render only the matching local line. The model never controls progress.
3. Keep credentials on the server. Limit request size, rate and daily spend, permit one pending request per puzzle, enforce a 2.5-second client deadline and discard stale responses on retry or exit. On timeout, invalid choice, mismatched version, missing access or offline play, select a reviewed local hint. Show live or local provenance in demo mode. If hosted access is unavailable, verify an organizer-permitted alternative before claiming live AI readiness.
4. Test a three-note target 1–3–2. At equal attempt counts compare a player reversing the last two notes with one repeatedly confusing the same glyph. Use two failed rounds in each fixture. Compare 1–2–3 then 1–2–3 against 1–4–2 then 1–4–2. Retain these inputs across retries. The first nudge should concern order and the second the sound-to-symbol association. Compare live choices with a fixed hint ladder on a reviewed fixture set. Require correct relevance for both demo cases and zero out-of-tier lines. Use stubs in CI and a separate live release check. [Structured outputs](https://developers.openai.com/api/docs/guides/structured-outputs)

## 8. Delivery sequence and exit checks

| Phase | Work in order | Gate to proceed |
| --- | --- | --- |
| 0 · Plan | Review this plan, Hampi scope and proposed visual synthesis. Assign art, gameplay, cultural review, AI and release owners. | Owner approved asset generation on 14 December 2026. |
| 1 · Assets | Confirm event constraints and rights. Produce A1, review, then A2–A5. Prepare the Hampi export inventory and reviewed narrative, card and hint content. | Owner accepts the look and first playable pack. All mandatory IDs, source records and permissions accounted for. |
| 2 · Technical proof | Scaffold, pin dependencies, load one representative painted room, test controls, map collision, audio unlock, captions, one video, live hint round trip and local fallback. Build an x64 installer immediately. | Same renderer works in browser and on a clean Windows machine without a dev server. Record model availability, media compatibility, performance and package size. Resolve any live AI requirement before demo sign-off. |
| 3 · Hampi playable | Build the beats in section 4, including failure recovery, accessibility, saves, offline completion and preview replay. | Fresh start to journal in both builds. Reload at each checkpoint, skip all cues, finish muted and offline, then repeat with live hints. |
| 4 · Submission | Playtest, tune, verify learning and AI, freeze a release tag and rehearse the judge route. | Release checklist below passes. Submit only under confirmed event rules and publication authorization. |
| 5 · Campaign | Complete Hampi first. For each following row in section 3, produce A6, build the defining interaction, connect traversal and encounters, integrate reward and trial, test a return visit and migrate a prior save. | Each region passes independently and from a continuous save before starting the next. Six powers lead to Nalanda. |
| 6 · Finish | Integrate the finale, gallery, trader, final films, regional music, credits and postgame. | All 18 challenges, 14 cue transitions, return routes and collections pass. Verify both a clean campaign and upgraded progress through credits. |

### Engineering workflow and acceptance

- Keep the default branch playable. Use short branches with one verifiable player outcome. Each change lists affected IDs, expected input and result, test evidence and any cultural or rights review. Review movement feel and visual continuity in a browser preview before merging.
- Standardize npm ci, npm run dev, npm run typecheck, npm run lint, npm run validate:content, npm test, npm run test:e2e, npm run build and npm run make:win. Run checks from a clean checkout. Test reachable solutions, retries, clock drift, stale hints, missing media, duplicate grants, migrations and every gate. Automate New Game through journal return and Continue with stubbed hints.
- Target 60 fps on a recorded Windows 11 x64 integrated-graphics laptop at 1080p. Initial budgets are 95th-percentile frame time under 20 ms during a 60-second chase, local retry under two seconds, local cold launch under five seconds and first browser transfer under 25 MB before optional films. Measure memory across five room reloads and investigate sustained growth. Reduce texture residency and effects first. Track installed size against event limits.
- Verify Edge and Chrome plus installed Windows. Test keyboard-only play, mute, captions, assist, reduced motion, window resizing, focus loss, denied storage, reconnect, repeated skip and network failure mid-hint. For the preview, observe at least five first-time players. Aim for four completing without facilitator intervention within ten minutes and four recalling a sourced fact. Record counts, time, misconceptions and fiction-versus-history confusion anonymously. Report actual results and retest weak points.
- Judge walkthrough uses two equivalent-attempt mistakes, distinct live nudges, Keeper-assisted solution, Sound, Echo and the journal source. Repeat disconnected with the local indicator. A fallback-only run cannot certify the live model milestone.

### Windows and browser release

1. Build Vite with relative asset URLs. Serve the same renderer over HTTPS for web and a stable registered secure app origin in Electron. Bundle fonts, media, panels and local hints. Require a loaded browser chapter for disconnected web play. Test offline first launch in the installed build.
2. Enable sandboxing and context isolation, disable renderer Node integration, restrict navigation, permissions and network destinations, and open only reviewed external links in the system browser. Test the hint service from both allowed origins. Keep secrets and editable masters out of the package.
3. Configure product metadata, stable app ID, Squirrel startup handling and signing. On Windows run electron-forge make --platform=win32 --arch=x64 after the renderer build. Stage Setup.exe from out/make, verify signing for public release, compute SHA-256 and keep a zipped packaged-folder backup if permitted. [Forge maker](https://www.electronforge.io/config/makers/squirrel.windows)
4. Install as a standard user on a clean disconnected Windows 11 x64 machine. Check audio, films, completion, save and relaunch. Reconnect for live hints. Test upgrade over the previous version and uninstall. Match browser, installer, content and server contract versions. Archive test evidence, credits, disclosures, sources, installation notes and checksum with the tested tag. Publish only the approved artifacts.






