// Sports. A team's sport is a field on the team record (team.sport); missing means football, so every
// team made before sports existed is football without any change to its data.
// Everything sport-specific (the playing surface, positions, systems, areas, what Test it can do) comes
// from the team's pack. Nothing outside this folder should hard-code a pitch size or a position.
import football from './football.js';
import futsal from './futsal.js';

export const SPORTS = { football, futsal };
export const SPORT_LIST = Object.values(SPORTS);
export const sportId = t => (t && typeof t === 'object' && SPORTS[t.sport]) ? t.sport : (typeof t === 'string' && SPORTS[t]) ? t : 'football';
// A pack from a team record, a sport id, or nothing (football).
export const pack = t => SPORTS[sportId(t)];
export const surface = t => pack(t).surface;
// The SVG viewBox for a whole board, vertical or turned on its side, with a little margin round the pitch.
export function viewBoxFor(t, orient) {
  const { W, L } = surface(t); const mx = W * 3 / 68, my = L * 4 / 105;
  return orient === 'h' ? `${-my} ${-mx} ${L + 2 * my} ${W + 2 * mx}` : `${-mx} ${-my} ${W + 2 * mx} ${L + 2 * my}`;
}
// Turns the vertical board on its side for landscape screens.
export const rotH = t => `matrix(0,1,-1,0,${surface(t).L},0)`;
// Width / height of the board as drawn, for sizing it on screen.
export function aspect(t, orient) { const v = viewBoxFor(t, orient).split(' ').map(Number); return v[2] / v[3]; }
