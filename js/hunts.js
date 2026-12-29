// The hunts on the dial. move: crabs patrol on rails, night: dusk scenery, limit: seconds (without it the hunt ends when all are down),
// back: seconds until a fallen crab stands up again, fire: seconds between paint shells.
export const HUNTS = [
  { k: 'TEST 1', name: 'WALK TEST', tip: '12 CRABS. SPARE THE WORKERS' },
  { k: 'HARBOUR', name: 'HARBOUR RUN', tip: 'THEY SHOOT BACK. KEEP MOVING', move: 1, fire: 4.5 },
  { k: 'DUSK', name: 'DUSK SWARM', tip: '3 MINUTES. THEY KEEP COMING', move: 1, fire: 3, night: 1, limit: 180, back: 8 },
  // goal nest: find it and break its eggs. goal flag: reach it; turn: from the valley up. run: how much faster than walking he runs there. par: seconds, see POINTS
  { k: 'NEST', name: 'AKIHABARA NEST', tip: 'FIND THE NEST. Y: RADAR', stage: 'city', goal: 'nest', move: 1, fire: 4, par: 420 },
  { k: 'DOWNHILL', name: 'HARUNA DOWNHILL', tip: 'REACH THE FLAG AT THE BOTTOM', stage: 'pass', goal: 'flag', fire: 4.5, par: 480, run: 2.2 },
  { k: 'UPHILL', name: 'HARUNA UPHILL', tip: 'REACH THE FLAG AT THE TOP', stage: 'pass', goal: 'flag', turn: 1, fire: 4.5, par: 480, run: 2.2 },
];
export const POINTS = { ring: 100, egg: 150, goal: 1000, body: 50, stomp: 75, missile: 50, worker: -200, shell: 25, down: -300, par: 240, second: 5 }; // par: every second faster than this is worth 5, in hunts without a limit
const COMBO = 6, TOP = 5; // seconds to the next crab, highest multiplier
let best = {}; try { best = JSON.parse(localStorage.getItem('mechaBest')) || {}; } catch (e) { /* first visit */ }
export class Score {
  constructor() { this.reset(); }
  reset() { this.n = 0; this.combo = 0; this.t = 0; }
  update(dt) { if (this.t > 0) { this.t -= dt; if (this.t <= 0) this.combo = 0; } }
  crab(base) { this.combo = Math.min(TOP, this.combo + 1); this.t = COMBO; const p = base * this.combo; this.n += p; return '+' + p + (this.combo > 1 ? ' X' + this.combo : ''); }
  worker() { this.combo = 0; this.t = 0; this.n = Math.max(0, this.n + POINTS.worker); }
  best(k) { return best[k] || 0; }
  save(k) { if (this.n <= this.best(k)) return false; best[k] = this.n; try { localStorage.setItem('mechaBest', JSON.stringify(best)); } catch (e) { /* private window */ } return true; }
}
