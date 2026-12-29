# Mecha cockpit hunt: scope

WebXR game for Meta Quest 3S. The player sits in the one-seat cockpit of a Kestrel (shared with Oblivion), walks it round a container port and shoots plywood targets. No menus: the cockpit is the menu. Working title only.

## Decided by Daren
- Fully immersive, seated play. No wrist menu; HUD and cockpit controls are the real controls.
- Setting: Yokohama Bay track from Slideways.
- Cockpit: fighter-jet mood, not toy-like. Our own layout, no direct copies. Two pillars stretching overhead like a canopy; no "ears" on the dash. Looking up shows the mecha's head from below.
- The mecha holds the gun in its hands. The arms point it wherever the pointer goes; past the view limit the body turns to keep the pointer in view.
- Walking: subtle bounce and loud thuds, but the pilot's view stays level with the horizon and heavily damped.
- 27 Dec 2026: the Kestrel is the mecha; cockpit sized for one pilot, hanging nose-down with the seat level, so he can look down without leaning.
- 27 Dec 2026: no jump, it made him nauseous. A slow up and down hover on boosters instead.
- Targets: plywood crab enemies with scoring rings, plus dock workers you must not shoot.

- 29 Dec 2026: more places from Slideways. Akihabara with all barriers removed: find and destroy the nest. Haruna: get from the top to the flag at the bottom, or the reverse.

## Proposed, to tune on the headset
| Item | Start value |
|---|---|
| Eye height | 7.9 m, set by the Kestrel |
| Walk / run | walk 3 to 12 m/s in SETUP (starts at 5); run is 1.6 times that and ends when you stop |
| Free aim, left and right | 35 degrees each way (about at the canopy pillars) |
| Body turn past the limit | eases in, up to 40 degrees/s; 30 degree snap turn as an option |
| Bounce | 25 cm on the mecha, 1-2 cm on the cockpit frame (dial, down to 0), 0 on the view |
| Light | day and dusk |

The pointer is the right controller's direction relative to the cockpit. Holding it past the limit keeps the body turning; bringing it back inside stops the turn.
At wide angles the left hand may not reach the rifle: let it release the foregrip.

## Controls (proposed)
**Hold (fight).** Squeeze both grips to take the sticks.

| | Left: legs | Right: gun |
|---|---|---|
| Thumbstick | walk in any direction (or push the controller) | sideways: turn faster; down: crouch; up: stand, then hold to rise on boosters; let go to hover, down to sink |
| Stick click | run (ends when you stop) | gun camera zoom |
| Trigger | hold to lock, release for missiles | half steadies, full fires |
| Lower button | X floodlights | A slow reload |
| Upper button | Y radar ping | B single / burst; before and after a hunt: next hunt |

**Glance (systems).** Look down at a screen (weapons, map, damage): it gets an amber edge. Map: Y/X zoom. Right-hand screen: SETUP, with Y/X and B/A.
**Reach (big actions).** Let go and grab: loading lever (fast reload), power lever (start), hunt dial, eject handle (pull and hold to exit).

## Build order
1. **Walk test:** cockpit, port, walking, thuds, aiming with body turn, gun, 12 targets. Daren judges comfort before anything else.
2. **Living cockpit:** levers, screens, start-up, eject. Built.
3. **Full hunt:** scoring, radar, missiles, moving targets, dusk. Built 27 Dec 2026, he says it plays nicely.
4. **Moves and return fire:** gun camera, crouch, hover (was a jump), crabs that shoot paint. Built 27 Dec 2026, to be judged on the headset. Still to do: transform (mockup first).
5. **More places:** Akihabara and Haruna. Built 29 Dec 2026, to be judged on the headset.
6. **Later:** reuse the cockpit in Oblivion.

## Technical notes
- three.js 0.170.0, no build step, like Oblivion and SlidewaysPocketGarage.
- The port is already baked: `tracks/yokohama3.json`, `scenery/yokohama3.bin`, `lib/scenery.js` in daren-stanley/SlidewaysPocketGarage (about 102k triangles, 26-30 draws).
- Wall data for collisions: `YKD` in Slideways `tools/track/docklands/yoko_data.js`.
- The mockup scene needed about 1,100 draws and 325k triangles. The walk test merges and thins it to about 100 draws and 177k triangles per eye.
- Port limits: road 14-22 m wide, crane crossbeams at about 13 m, warehouse doors 6.2 m (raised to 14.6 m in `js/doors.js` until crouch exists).
