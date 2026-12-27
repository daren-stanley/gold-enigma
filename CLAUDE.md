# Mecha cockpit hunt: notes for Claude

Read this, then `docs/SCOPE.md`. No keys or personal details in this repo.

- Daren works from his phone and tests on a Quest 3S. Keep replies short and end each release with a short headset checklist.
- Mockups get his approval before visual builds.
- Remind him when a new chat would save tokens.
- Update this file (status, next step) at the end of each session.

## Status (26 Dec 2026)
Step 1, the walk test: tried on the headset, "a beautiful first attempt", can tolerate faster walking (now up to 12 m/s, run on left stick click). Step 2, the living cockpit: first version built and live, checked only in a simulated Quest 3 (`tools/xr-test.mjs`), **not yet on the headset**.
Not yet heard from him: FPS, bounce, turning, how the new speeds feel.

## Next step
Take his verdict on the walk speeds and on step 2 (lever reach first), tune, then step 3, the full hunt (hunt dial, scoring, radar, missiles, moving targets, dusk).

## The mecha comes from Oblivion (agreed with Daren, 27 Dec 2026)
This repo owns the cockpit, port, walking and hunt. The mecha (the Kestrel: head, arms, rifle, body, legs, transformation) and the
cel-shading kit are owned by daren-stanley/Oblivion, folder `kestrel/`. Don't restyle `mechaParts()` or `head()` here any more.
Once the Kestrel is approved and built there, copy `kestrel/` in with a small script and swap out both functions. Never edit the copy.
**Cockpit change coming (his idea, 27 Dec 2026; mockup not yet approved):** the cockpit here is 1.4 m wide, far too big for one pilot. The new one is 0.95 m
inside and hangs nose-down in the chest, with the seat level and a tall window down to the feet; the screens sit beside the knees. Sketch: Oblivion
`mockups/kestrel/seat.js`. Hold big cockpit work (new levers, dial) until he approves it. Eye height becomes about 8.6 m, and the rifle is aimed one-handed.
Later, Oblivion copies this cockpit for its own mecha view, so keep `js/cockpit.js` free of port and hunt code.

## Living cockpit (step 2), in `js/main.js`
- `ctl` lists what can be grabbed: loading lever, power lever, eject handle. Squeeze within `r` of a handle takes it, anywhere else takes the stick. Levers follow how far the hand moved since the squeeze (`TUNE.throw`), so a short reach is enough. `I.grip` = holding a stick, `I.hold` = that and powered up.
- Each session starts cold. `power()` and `boot()`: screens light left to right, then the display, live after `TUNE.boot` seconds. Pulling the red lever back shuts down.
- Loading lever: 0.35 s reload instead of 2.2. Eject: pull and hold 1.5 s, white-out, leaves VR and resets the hunt.
- Looked-at screen gets an amber edge. Map: Y/X zoom (not A/B, so reload always works). Right screen: SETUP, otherwise live speed and legs. A/B on the left screen are the usual reload and burst.
- PUSH WALK in SETUP, off by default: `push()`. New SETUP rows go at the end of `ROWS`.
- The hunt dial is still decoration.

## Game files
Zero build, three.js 0.170.0 and three-mesh-bvh 0.7.8 from jsDelivr.
- `index.html`: page, import map, phone controls. `js/main.js`: settings, input, walking, turning, gun, loop. Tuning values: `TUNE` and `ROWS` at the top.
- `js/cockpit.js`: cockpit, mecha and target art, a lighter copy of `mockups/cockpit.js`. `js/bake.js` merges it by material; anything with `userData.dyn` stays movable.
- `js/hud.js`: glass display. Marks sit at the real distance of what they mark (no double vision) but are drawn at the depth of the glass, so the cockpit hides them.
- `js/targets.js`, `js/layout.js` (made by `tools/layout.mjs`), `js/sfx.js` (all sound is synthesised), `js/walk.js` (collision and floor).
- `js/doors.js` lifts the warehouse walls. After changing it or the port: `node tools/walk.mjs`, then `node tools/layout.mjs`.
- `data/port.bin` = SlidewaysPocketGarage `scenery/yokohama3.bin`; `js/scenery.js` = its `lib/scenery.js`. `data/walk.bin` comes from the port's own triangles, not from Slideways' `YKD`.
- `?test` stops the loop and exposes `window.T` for scripted checks.

## Decided while building (Claude's choices, Daren may change them)
- Looking down at the right-hand screen turns it into a SETUP page (Y/X row, B/A value; remembered). It shows FPS. Hold Y for 1.2 s to recentre the seat.
- Gun: 30 rounds, burst of 3 or single, 2.2 s reload. A crab falls to one ring hit or three body hits; walking into one counts. A worker costs 10 s.
- Not built yet: zoom, missiles, floodlights, radar ping, hunt dial, dusk.

## Mockup files (`mockups/`)
`cockpit.js` models the cockpit, mecha and targets; `view.html` places them in the port; `views.mjs` lists the camera views; `shot.mjs` renders them; `sheet.py` + `sh.mjs` make the labelled controls picture.
Paths expect this folder at `/home/claude/mk` (with `npm i three@0.170.0`), SlidewaysPocketGarage at `/home/claude/daren-stanley/slidewayspocketgarage`, and `python3 -m http.server 8123` running in `/home/claude`.
