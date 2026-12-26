# Mecha cockpit hunt: notes for Claude

Read this, then `docs/SCOPE.md`. No keys or personal details in this repo.

- Daren works from his phone and tests on a Quest 3S. Keep replies short and end each release with a short headset checklist.
- Mockups get his approval before visual builds.
- Remind him when a new chat would save tokens.
- Update this file (status, next step) at the end of each session.

## Status (26 Dec 2026)
Build order step 1, the walk test, is built and tried on the headset. Daren: "a beautiful first attempt", can tolerate faster walking. Done since: WALK in SETUP goes up to 12 m/s; run (left stick click, 1.6 times walk) ends when the stick is let go. The new speeds are checked in a desktop browser only.
Not yet heard from him: FPS, bounce, turning.

## Next step
1. Awaiting his yes: push control. Moving the left controller forward, back or sideways from where it was gripped walks the mecha, as well as the thumbstick. Idea: SETUP row, off by default; measured in the seat frame, about 3 cm dead zone, full at about 10 cm, a haptic tick on leaving the dead zone, thumbstick wins. A new row changes the length of the saved `mechaWalk` list, so migrate it.
2. Then step 2, the living cockpit.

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
- Not in the walk test: zoom, missiles, floodlights, radar ping, levers, eject, dusk. The damage picture is decoration.

## Mockup files (`mockups/`)
`cockpit.js` models the cockpit, mecha and targets; `view.html` places them in the port; `views.mjs` lists the camera views; `shot.mjs` renders them; `sheet.py` + `sh.mjs` make the labelled controls picture.
Paths expect this folder at `/home/claude/mk` (with `npm i three@0.170.0`), SlidewaysPocketGarage at `/home/claude/daren-stanley/slidewayspocketgarage`, and `python3 -m http.server 8123` running in `/home/claude`.
