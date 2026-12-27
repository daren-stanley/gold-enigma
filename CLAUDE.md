# Mecha cockpit hunt: notes for Claude

Read this, then `docs/SCOPE.md`. No keys or personal details in this repo.

- Daren works from his phone and tests on a Quest 3S. Keep replies short and end each release with a short headset checklist.
- Mockups get his approval before visual builds.
- Remind him when a new chat would save tokens.
- Update this file (status, next step) at the end of each session.

## Status (27 Dec 2026)
Built, merged, checked in a simulated Quest 3 and on a phone-sized page, **not yet on the headset**: the Kestrel, the one-seat cockpit and step 3, the full hunt.
His verdicts so far: walk test "a beautiful first attempt", tolerates faster walking; pushing the controller to walk "worked perfectly" (now on by default).
Not yet heard from him: FPS, bounce, turning, lever reach. About 90-100 draws and 190k triangles per eye.

## Next step
Take his headset verdict: cockpit size and reach, looking down, FPS (dusk with the floodlight is the heaviest), missiles, dial, scores. Tune.
Then: gun camera zoom (right stick click, not built), and step 4 (crouch, jump, transform to WADDLE and jet, targets that fire back).
Open question for him: he once asked to see the head from below when looking up. The approved Kestrel cockpit has a solid roof, so the head is hidden. A roof window would be a change in Oblivion.

## The mecha comes from Oblivion (agreed with Daren, 27 Dec 2026)
This repo owns the cockpit, port, walking and hunt. The Kestrel and the cel-shading kit are owned by daren-stanley/Oblivion, folder `kestrel/`.
`kestrel/` here is a copy (version in `kestrel/SOURCE`): never edit it, change it there and run `sh tools/kestrel.sh PATH_TO_OBLIVION`.
- `js/mecha.js` moves it: two-bone legs that step with `G.phase`, arms that hold the rifle, head follows the aim. The whole machine is two draws. `TUNE.eye` comes from the model (7.86 m).
- The cockpit tub moves with the cockpit frame, not with the bouncing body (`finish(shift)`).
- The left hand takes the rifle only while the trigger is touched, and never while he looks down, because the forearm crosses the window.
- `js/cockpit.js`: 0.95 m wide, tub hanging nose-down, seat level, screens in one row, open glass down to the feet. Oblivion will copy it for its own mecha view: keep it free of port and hunt code.

## The full hunt (step 3)
- `js/hunts.js`: the three hunts on the dial, points, combo, best scores (`localStorage` `mechaBest`, last hunt `mechaHunt`). Walk Test (12 still crabs), Harbour Run (they slide on rails), Dusk Swarm (3 minutes, dusk, they get up after 8 s).
- Dial: squeeze it, turn the wrist (`TUNE.detent`), let go to start. `choose()` and `swap()` do it under a short blackout.
- Points: ring 100, body or missile 50, stomp 75, worker -200. Combo up to x5 within 6 s. Hunts without a limit add 5 for each second under 240.
- `js/missiles.js`: left trigger locks what is in sight within `TUNE.cone` of the aim, letting go fires. 8 carried, one back every 9 s. A blast within 6 m of a worker hits him.
- Y radar: every crab within 150 m shows through walls for a few seconds (blue marks). The map only shows crabs seen or pinged. X floodlight, dusk only.
- `targets.survey()` works out at load how far each crab can slide without hitting anything or leaving its ledge.
- Dusk uses the night version that was already inside `data/port.bin`; collisions still use the day walls.

## Living cockpit (step 2), in `js/main.js`
- `ctl` lists what can be grabbed: loading lever, power lever, eject handle. Squeeze within `r` of a handle takes it, anywhere else takes the stick. Levers follow how far the hand moved since the squeeze (`TUNE.throw`), so a short reach is enough. `I.grip` = holding a stick, `I.hold` = that and powered up.
- Each session starts cold. `power()` and `boot()`: screens light left to right, then the display, live after `TUNE.boot` seconds. Pulling the red lever back shuts down.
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
- Not built yet: gun camera zoom.

## Tests
`tools/xr-test.mjs` plays it in a simulated Quest 3, `tools/shot.mjs` takes pictures from any spot. Setup in their first lines.

## Mockup files (`mockups/`), the first cockpit, kept for reference
`cockpit.js` models the cockpit, mecha and targets; `view.html` places them in the port; `views.mjs` lists the camera views; `shot.mjs` renders them; `sheet.py` + `sh.mjs` make the labelled controls picture.
Paths expect this folder at `/home/claude/mk` (with `npm i three@0.170.0`), SlidewaysPocketGarage at `/home/claude/daren-stanley/slidewayspocketgarage`, and `python3 -m http.server 8123` running in `/home/claude`.
