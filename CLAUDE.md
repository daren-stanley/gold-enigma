# Mecha cockpit hunt: notes for Claude

Read this, then `docs/SCOPE.md`. No keys or personal details in this repo.

- Daren works from his phone and tests on a Quest 3S. Keep replies short and end each release with a short headset checklist.
- Mockups get his approval before visual builds.
- Remind him when a new chat would save tokens.
- Update this file (status, next step) at the end of each session.

## Status (29 Dec 2026)
He is still testing step 4 but said it is "good enough to add more stages". Added, played through by a bot and in the simulator, **not yet on the headset**: Akihabara (find and destroy the nest) and Haruna downhill and uphill (reach the flag).
Comfort rule from him: no quick up or down movement of the view (a jump made him sick). On Haruna the view never rises or falls faster than about 1.9 m/s (`TUNE.climb`).
Not yet heard from him: hover, picking hunts with B, crouch (drops 1.9 m in half a second), gun camera, crabs that shoot back, FPS.

## Next step
Take his headset verdict on the new places: FPS in each, comfort on the slopes, how hard the nest is to find, run speed on Haruna (`run` in `js/hunts.js`), number of crabs. Then the step 4 items above.
After that the last part of step 4: transform to WADDLE and jet. It needs a mockup and his approval first.
Open question for him: he once asked to see the head from below when looking up. The approved Kestrel cockpit has a solid roof. A roof window would be a change in Oblivion.

## Places (stages)
- `js/stages.js`: `STAGES` (port, city, pass), loading, search tree, map picture, skies. Files are fetched when a hunt is picked and built under the blackout ("TRAVELLING"). `place`, `map`, `bvh`, `start` in `js/main.js` follow the place; `enter()` switches, `furnish()` puts out its boards.
- A hunt in `js/hunts.js` names its `stage` and `goal`. `goal()` sets it up, `quest()` runs it, both in `js/main.js`; the nest and the flag are in `js/nest.js`.
- Nest: 7 possible places, never the same twice running. Radar (Y) gives signal 1 to 5, a shot crab shows the way for 7 s, seeing it marks it for good. 6 eggs in a ring, two bullseyes or two missiles each; 4 guards get up again until it falls.
- Haruna: 2.9 km, 168 m of height, day. Off the road is allowed where the slope is under 0.95; the best shortcut crosses the lower hairpins. Trees block, guardrails do not.
- `data/city.*` and `data/pass.*` are made by `sh tools/stages.sh PATH_TO_SLIDEWAYS PATH_TO_SLIDEWAYSPOCKETGARAGE`. `tools/city-source.mjs` takes everything that belongs to the race out of a copy of the game (all barriers, medians, closures, taxi queue, hatching, start line), keeps buildings at full height and lifts the station footbridge to 13 m. Only the canal bridge parapets stay.
- `tools/ground.mjs` makes the walk maps, `tools/spots.mjs` places crabs, people and nests (`js/spots.js`).

## Step 4 so far (Claude's choices, Daren may change them)
- `js/glass.js`: `Glass` (tint that follows `G.boot`, paint splats beside the line of aim) and `Scope` (gun camera: right stick click, 3x, drawn every second frame into a target set up like the headset's own, so shaders are not built twice). The cockpit must be hidden in the picture: list in `gunCam`.
- Crouch and hover: `legs()`, right stick down crouches, up stands, up again (held) rises on boosters, let go holds the height, down sinks. Speed is the HOVER row in SETUP (1 m/s), top `TUNE.high`. `G.air` soles above ground, `G.duck` and `G.dip` body sunk on its knees, `mecha.walk(..., sink)`. `over()` stops him drifting into or on top of things, `roof()` stops the climb under a roof. Landing within 7 m of a crab stomps it. Running stands him up. Even crouched the mecha is far taller than the real 6.2 m doors, so `js/doors.js` stays.
- `js/shells.js`: crabs in plain sight, ahead of him and 14 to 105 m away flash red for 0.9 s, then lob a slow paint shell at where he stands. Harbour Run every 4.5 s, Dusk Swarm every 3 s (`fire` in `js/hunts.js`), Walk Test never. Shells can be shot down (+25).
- Armour 5, one plate back after 12 s without a hit. At 0: -300 and the cockpit restarts by itself (`G.down`). SETUP: HOVER speed, CRAB FIRE on or off.
- XR rule: never end the session inside a frame (`leave()`), three.js then reads `detectedPlanes` from a dead frame and throws. The getter is also switched off at the top of `js/main.js`.

## The mecha comes from Oblivion (agreed with Daren, 27 Dec 2026)
This repo owns the cockpit, port, walking and hunt. The Kestrel and the cel-shading kit are owned by daren-stanley/Oblivion, folder `kestrel/`.
`kestrel/` here is a copy (version in `kestrel/SOURCE`): never edit it, change it there and run `sh tools/kestrel.sh PATH_TO_OBLIVION`.
- `js/mecha.js` moves it: two-bone legs that step with `G.phase`, arms that hold the rifle, head follows the aim. The whole machine is two draws. `TUNE.eye` comes from the model (7.86 m).
- The cockpit tub moves with the cockpit frame, not with the bouncing body (`finish(shift)`).
- The left hand takes the rifle only while the trigger is touched, and never while he looks down, because the forearm crosses the window.
- `js/cockpit.js`: 0.95 m wide, tub hanging nose-down, seat level, screens in one row, open glass down to the feet. Oblivion will copy it for its own mecha view: keep it free of port and hunt code.

## The full hunt (step 3)
- `js/hunts.js`: the hunts on the dial, points, combo, best scores (`localStorage` `mechaBest`, last hunt `mechaHunt`). Walk Test (12 still crabs), Harbour Run (they slide on rails), Dusk Swarm (3 minutes, dusk, they get up after 8 s).
- Button B steps through the hunts before one begins, after one ends, or while he looks down at the hunt dial (`picking()`, `nextHunt()`); the one on show starts after `TUNE.pick` seconds. The glass says so.
- Dial: squeeze it, turn the wrist (`TUNE.detent`), let go to start. `choose()` and `swap()` do it under a short blackout.
- Points: ring 100, body or missile 50, stomp 75, worker -200. Combo up to x5 within 6 s. Hunts without a limit add 5 for each second under 240.
- `js/missiles.js`: left trigger locks what is in sight within `TUNE.cone` of the aim, letting go fires. 8 carried, one back every 9 s. A blast within 6 m of a worker hits him.
- Y radar: every crab within 150 m shows through walls for a few seconds (blue marks). The map only shows crabs seen or pinged. X floodlight, dusk only.
- `targets.survey()` works out at load how far each crab can slide without hitting anything or leaving its ledge.
- Dusk uses the night version that was already inside `data/port.bin`; collisions still use the day walls.

## Living cockpit (step 2), in `js/main.js`
- `ctl` lists what can be grabbed: loading lever, power lever, eject handle. Squeeze within `r` of a handle takes it, anywhere else takes the stick. Levers follow how far the hand moved since the squeeze (`TUNE.throw`), so a short reach is enough. `I.grip` = holding a stick, `I.hold` = that and powered up.
- Each session starts cold. `power()` and `boot()`: screens light left to right, then the display, live after `TUNE.boot` seconds (3.4). Pulling the red lever back shuts down.
- Loading lever: 0.35 s reload instead of 2.2. Eject: pull and hold 1.5 s, white-out, leaves VR and resets the hunt.
- Looked-at screen gets an amber edge. Map: Y/X zoom (not A/B, so reload always works). Right screen: SETUP, otherwise live speed and legs. A/B on the left screen are the usual reload and burst.
- PUSH WALK in SETUP, on by default: `push()`. New SETUP rows go at the end of `ROWS`.

## Game files
Zero build, three.js 0.170.0 and three-mesh-bvh 0.7.8 from jsDelivr.
- `index.html`: page, import map, phone controls. `js/main.js`: settings, input, walking, turning, gun, loop. Tuning values: `TUNE` and `ROWS` at the top.
- `js/cockpit.js`: cockpit and target art. `kestrel/bake.js` merges it by material; anything with `userData.dyn` stays movable.
- `js/hud.js`: glass display. Marks sit at the real distance of what they mark (no double vision) but are drawn at the depth of the glass, so the cockpit hides them.
- `js/targets.js`, `js/layout.js` (made by `tools/layout.mjs`), `js/sfx.js` (all sound is synthesised), `js/walk.js` (collision and floor).
- `js/doors.js` lifts the warehouse walls. After changing it or the port: `node tools/walk.mjs`, then `node tools/layout.mjs`.
- `data/port.bin` = SlidewaysPocketGarage `scenery/yokohama3.bin`; `js/scenery.js` = its `lib/scenery.js`. `data/walk.bin` comes from the port's own triangles, not from Slideways' `YKD`.
- `?test` stops the loop and exposes `window.T` for scripted checks.

## Decided while building (Claude's choices, Daren may change them)
- Looking down at the right-hand screen turns it into a SETUP page (Y/X row, B/A value; remembered). It shows FPS. Hold Y for 1.2 s to recentre the seat.
- Gun: 30 rounds, burst of 3 or single, 2.2 s reload. A crab falls to one ring hit or three body hits; walking into one counts. A worker costs 10 s.

## Tests
`tools/xr-test.mjs` plays it in a simulated Quest 3, `tools/shot.mjs` takes pictures from any spot. Setup in their first lines.

## Mockup files (`mockups/`), the first cockpit, kept for reference
`cockpit.js` models the cockpit, mecha and targets; `view.html` places them in the port; `views.mjs` lists the camera views; `shot.mjs` renders them; `sheet.py` + `sh.mjs` make the labelled controls picture.
Paths expect this folder at `/home/claude/mk` (with `npm i three@0.170.0`), SlidewaysPocketGarage at `/home/claude/daren-stanley/slidewayspocketgarage`, and `python3 -m http.server 8123` running in `/home/claude`.
