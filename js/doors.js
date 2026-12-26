// The warehouse doors are 6 m high and the mecha 12 m, so the warehouse walls are lifted
// from door height up (the building has no roof in the way). Racks inside keep their size. Used by the game and by tools/walk.mjs, so what you see is what you can walk through.
export const LIFT = 8.5;
export function raiseDoors(P) {
  for (let i = 0; i < P.length; i += 3) { const x = P[i], y = P[i + 1], z = P[i + 2]; if (y > 5.6 && x > -79.5 && x < 82 && z > -54.5 && z < 28.5 && (x < -75.2 || x > 78.2 || z < -51 || z > 25)) P[i + 1] = y + LIFT; }
  return P;
}
