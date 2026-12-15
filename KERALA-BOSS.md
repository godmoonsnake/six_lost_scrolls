# The captain of the backwaters

**Playable in 0.7.1**  
Open Captain duel for a standalone fight or play through Kerala. Both training sessions and the boss use the new combat system. The controller runs at 60 Hz. Contact depends on the fighters’ positions, facing, elevation, pose and guard. Slower pace reduces the opponent’s speed and damage.

The shipped build uses full-color cutouts of the original characters from stance.webp and opponents.webp, joint animation, colored cloth, a moving scarf, procedural limb poses and impact effects. It uses the deck and hall paintings from Chapter III. The rig and contact system share pose coordinates. The earlier proposal below is a design reference. Individual move values and the proposed atlas pipeline differ from this implementation.

- src/combat.ts contains movement, resources, move properties, pose geometry, enemy behavior, hit resolution and phase changes.
- src/paintedRig.ts binds the original artwork to the combat skeleton. src/fightArt.ts draws bodies, trails, rain, waves, sparks and HUD. production/combat.py produces original sound effects.
- src/kerala.ts manages transitions, checkpoints and the follow camera. Slots 5, 6 and 7 now represent one encounter with automatic saves. Each transition restores up to 25 HP. A retry starts at the saved phase. Practice never writes campaign progress.
- src/game.ts routes keyboard and individual touch pointers. Tests cover spatial misses, evasion, jumps, blocking, combos and save progression.

## Original design targets

## The encounter the player should remember

Rain hits the deck. The captain steps between Meera and the pennant at the bow. His first rush carries him across half the boat. Meera can vault past him, brace against him or retreat until he stops. If she vaults, he slides past and turns slowly. Now she has time to land a short combo. A wave rolls through, both fighters shift across the boards, and the captain grabs his footing. The player can spend the opening on damage or step back and recover stamina.

That exchange teaches the whole fight. Watch the opponent, choose where to stand, commit to a move and respond to what actually connects. Take inspiration from the readable side-view footwork of Shadow Fight 2. Keep original characters, animations, effects, interface and encounter rules.

## Controls

| Input | Action | Decision |
|---|---|---|
| A / D or horizontal arrows | Walk in either direction, hold for a run | Close a gap, retreat or bait a missed attack |
| Tap a direction twice | Dash in that direction | Spend stamina to change spacing quickly |
| W / Up | Jump, with horizontal steering | Cross a low wave or switch sides |
| S / Down | Crouch, hold to brace | Reduce drift when the deck tilts |
| J | Fast palm strike | Start a short chain or interrupt a slow windup |
| K | Kick | Longer reach and more recovery |
| Hold L | Guard | Trade guard strength for safety |
| Space + direction | Evasive roll | Pass through an opponent during the middle of a roll |
| Q | Spinning kick | Spend a full focus meter on a crowd-pleasing finish |
| F in the air | Ground slam | Commit to a landing point, with a visible recovery |
| Esc | Pause | Review controls, retry phase or adjust assist |

Facing follows the opponent on the ground and stays locked during committed moves. Keep actions on the right hand and movement on the left. Offer a left thumb pad plus jump, strike, kick, guard, roll and contextual special on touch. Capture each pointer separately so moving while attacking works. Preserve the existing race bindings outside combat.

## Movement and animation

Keep the 1280 × 720 camera and fixed 60 Hz simulation. Fight across about 1,040 logical pixels of deck. Start at 205 px/s walk, 320 px/s run, a 145 px dash and a 0.78 second jump. A roll travels 150 px in 0.46 seconds. Give jump and combo inputs a 100 ms buffer. Lock direction through the contact frames. Plant the supporting foot on the moving deck and make body position drive the camera.

Build layered 2D rigs with separate torso, hips, limbs, hands, feet, braid, scarf and cloth. Animate weight transfer, anticipation, contact, follow-through and recovery. Use hand-drawn replacement frames for foreshortened turns. Export transparent atlases plus per-frame timing, foot anchors, root displacement, hurt areas, contact shapes, sound cues and cancel windows. Load the captain only for the duel. Keep the existing paintings as background plates and character design references.

| Character | Required clips for first playable |
|---|---|
| Meera | Breathe, step forward/back, run, dash, crouch, takeoff, airborne, land, roll, guard, guard recoil, two palm strikes, high kick, sweep, hit reaction, stumble, recover |
| Captain | Idle, advance, retreat, pivot, guard, rush, sweep, overhead feint, double swing, miss recovery, stagger, kneel, yield |
| Both | Brace, deck slip, turn and victory or respectful acknowledgement |
| Second pass | Meera aerial kick, spin, slam, scarf follow-through, captain phase changes, wave spray and crowd reactions |

A miss must visibly pass through empty space. A hit needs overlap between the active animation shape and a vulnerable body shape. Resolve once per swing. On connection, use a 40–65 ms impact pause, a short recoil, cloth movement and a distinct sound for hit, guard or miss. Reduced motion disables shake, zoom and decorative rocking. The simulation stays identical.

## Tuning targets for the prototype

| Move | Startup / active / recovery in frames | Reach | Stamina | Damage |
|---|---|---|---|---|
| Palm | 7 / 4 / 12 | 92 px | 6 | 6 |
| Second palm | 8 / 4 / 15 | 100 px | 7 | 7 |
| Kick | 15 / 6 / 22 | 158 px | 13 | 13 |
| Crouch + K sweep | 18 / 6 / 25 | 135 px | 16 | 10 |
| Jump + K | 10 / 8 / landing + 12 | 125 px | 14 | 12 |
| Spin | 22 / 12 / 30 | 180 px | Full focus | 25 |
| Slam | Until landing / 8 / 30 | 145 px either side | 25 | 17 |

Start with 100 health, 100 stamina and 60 guard. Restore 24 stamina/second after 0.55 seconds without spending. Dash costs 12, roll costs 20. A depleted guard causes a brief stagger. No stamina is required to walk or jump. A fresh guard just before contact gives a small advantage. Simple held guard still works. Restore focus from clean hits, successful evasions and guard counters. Cap focus at 100.

Allow J → J → K on contact, S + K → J after a stagger and W + K → J after landing. On a miss, finish recovery. Scale successive damage to 100%, 80%, 65%. End a chain after three hits and allow a protected recovery. Never let either character be pinned indefinitely at the rail.

## One continuous boss fight

Give the captain a single 270-point health bar with three marked sections. The fight flows across thresholds with short in-engine reactions. Save checkpoints at 180 and 90 health, using the existing Chapter III slots 5, 6 and 7. A retry starts the current section with full resources except focus. Keep at least one clear opening after every heavy sequence.

| Phase | Captain behavior | Arena and counterplay |
|---|---|---|
| 1 • The challenge | Closes distance, guards repeated palms, commits to a long rush when far away | Calm deck. Learn to bait a miss, cross sides or use reach. First rush has a long shoulder windup. |
| 2 • Crosswind | Mixes a low sweep, delayed second action and short retreat | Rain, a visibly rising wake and a crew warning precede deck drift by 1.4 s. Jump, brace or use drift to reposition. Both characters are affected. |
| 3 • Last bend | Alternates a feint with a committed two-move sequence. Slows briefly after a blocked heavy move. | Crowd builds, drum motif accelerates. Give the player room to earn a spin finish. Any legal final hit wins. |

Choose attacks from distance, recent behavior, cooldowns and deck position. Sample the player's previous behavior with a 250 ms delay. Never read the current button press. Limit repeated moves to two. Prevent a wave and an unavoidable captain attack from coinciding. Allow at least two responses to each major move. The captain yields, the crew crosses the finish and Gurukkal Amma awards Strength. Keep the outcome nonlethal.

## Delivery order and acceptance

1. **Movement sandbox.** Add a dedicated combat controller to Chapter III. Implement held inputs, jump physics, collision, turning, camera bounds and simultaneous touch controls. Verify that Meera can circle the captain, jump past him and retreat without a prompt.
2. **Animated sparring.** Rig both characters. Author one complete rush, guard, roll, palm chain and kick. Add a development overlay for foot anchors, collision shapes and active frames. Verify that range alone can make the same attack hit or miss.
3. **Training with Gurukkal Amma.** Teach movement and guard against a slow partner. Then require a dodge, an interrupted rush and a two-hit combo in any order. H offers a demonstration. Never force a repeating key sequence.
4. **Boss and environment.** Add stamina, focus, guard break, the full move set, adaptive captain behavior, wave physics, checkpoints and a single victory transition. Replace the current call timer and prompt HUD in combat only.
5. **Polish and test.** Check keyboard, touch, mute, reduced motion, slower assist, pause, focus loss, retries and old saves. Test missed attacks, mirrored poses, simultaneous hits, corner escape, guard exhaustion, wave fairness and one-time scroll grant. Verify that race steering and rowing still work after changing combat inputs.

Aim for a first successful duel of 90–150 seconds. Playtest with five new players. Target at least four finishing within three attempts using any available assistance. Record what they thought hit them, when they felt trapped and whether at least two different strategies succeeded. Tune readability and recovery before adding health.


