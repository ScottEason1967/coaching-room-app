// Futsal: the pitch from the FIFA Futsal Laws of the Game 2025-26 (Law 1), drawn 20 m wide and 40 m
// long (inside the Law's range of 16-25 m by 25-42 m), our goal at the bottom as on the football board.
// Positions, systems and areas here are the foundation; the set-piece designer, role cards, content
// and Test it for futsal come in later phases (see coaching-room-notes/FUTSAL-BUILD-BRIEF.md).
import { GRASS_A, GRASS_B } from './draw.js';

const W = 20, L = 40, CX = W / 2;
const LINE = 'stroke="#fff" stroke-width="0.12" fill="none" opacity=".9"';

// One end's markings. t = 0: their end (top), t = 1: ours (bottom).
function end(t) {
  const y0 = t ? L : 0, d = t ? -1 : 1;          // d points into the pitch
  const pL = CX - 1.5, pR = CX + 1.5;            // outside of each post (goal 3 m wide)
  let s = '';
  // Penalty area: 6 m from the outside of each post, quarter circles of 6 m radius towards the
  // touchlines, joined by a straight line between them (Law 1).
  s += `<path d="M ${pL - 6} ${y0} A 6 6 0 0 ${t ? 1 : 0} ${pL} ${y0 + d * 6} L ${pR} ${y0 + d * 6} A 6 6 0 0 ${t ? 1 : 0} ${pR + 6} ${y0}" ${LINE}/>`;
  // Penalty mark (6 m), the 10 m mark and the two marks 5 m either side of it.
  s += `<circle cx="${CX}" cy="${y0 + d * 6}" r=".09" fill="#fff"/><circle cx="${CX}" cy="${y0 + d * 10}" r=".09" fill="#fff"/>`;
  s += `<circle cx="${CX - 5}" cy="${y0 + d * 10}" r=".07" fill="#fff"/><circle cx="${CX + 5}" cy="${y0 + d * 10}" r=".07" fill="#fff"/>`;
  // The 5 m line in the penalty area (the keeper's distance for the 10 m kick): 40 cm long.
  s += `<line x1="${CX - .2}" y1="${y0 + d * 5}" x2="${CX + .2}" y2="${y0 + d * 5}" ${LINE}/>`;
  // Goal: 3 m wide, drawn 1 m deep behind the line.
  s += `<rect x="${pL}" y="${t ? L : -1}" width="3" height="1" fill="rgba(255,255,255,.3)" stroke="#fff" stroke-width=".1"/>`;
  // Corner arcs (25 cm) and the marks 5 m from them outside the pitch (defenders' distance at a corner).
  [0, W].forEach(x => {
    const sx = x ? -1 : 1;
    s += `<path d="M ${x + sx * .25} ${y0} A .25 .25 0 0 ${(x ? 1 : 0) ^ t} ${x} ${y0 + d * .25}" ${LINE}/>`;
    s += `<line x1="${x + sx * 5.25}" y1="${y0 - d * .05}" x2="${x + sx * 5.25}" y2="${y0 - d * .45}" ${LINE}/>`;
  });
  return s;
}

function pitchFull() {
  let s = '';
  for (let i = 0; i < 16; i++) s += `<rect x="0" y="${i * 2.5}" width="${W}" height="2.5" fill="${i % 2 ? GRASS_A : GRASS_B}"/>`;
  s += `<rect x="0" y="0" width="${W}" height="${L}" ${LINE}/><line x1="0" y1="${L / 2}" x2="${W}" y2="${L / 2}" ${LINE}/>`;
  s += `<circle cx="${CX}" cy="${L / 2}" r="3" ${LINE}/><circle cx="${CX}" cy="${L / 2}" r=".09" fill="#fff"/>`;
  s += end(0) + end(1);
  // Substitution zones on the bench-side touchline: 5 m long, starting 5 m from the halfway line, one in
  // each half. Ends marked by 80 cm lines (40 cm on the pitch, 40 cm off).
  [L / 2 - 10, L / 2 - 5, L / 2 + 5, L / 2 + 10].forEach(y => { s += `<line x1="${W - .4}" y1="${y}" x2="${W + .4}" y2="${y}" ${LINE}/>`; });
  return s;
}
function halfPitch() {
  let s = `<rect x="0" y="0" width="${W}" height="${L / 2}" ${LINE}/>` + end(0);
  s += `<path d="M ${CX - 3} ${L / 2} A 3 3 0 0 1 ${CX + 3} ${L / 2}" ${LINE}/>`;
  return s;
}

// Systems in board coordinates [role, x, y], our goal at the bottom. Starter shapes: move them.
const SYSTEMS = {
  '3-1': [['GK', 10, 38.4], ['FIX', 10, 31], ['ALA', 16.5, 25.5], ['ALA', 3.5, 25.5], ['PIV', 10, 15]],
  '4-0': [['GK', 10, 38.4], ['UNI', 2.8, 25], ['UNI', 7.6, 28.5], ['UNI', 12.4, 28.5], ['UNI', 17.2, 25]],
  '2-2': [['GK', 10, 38.4], ['FIX', 6, 30], ['FIX', 14, 30], ['ALA', 6, 19], ['PIV', 14, 19]]
};
const OPP_SHAPES = {
  'Diamond (1-2-1)': [['GK', 10, 38.4], ['FIX', 10, 30], ['ALA', 15.5, 25], ['ALA', 4.5, 25], ['PIV', 10, 19]],
  'Box (2-2)': [['GK', 10, 38.4], ['FIX', 6.5, 29], ['FIX', 13.5, 29], ['ALA', 6.5, 21], ['PIV', 13.5, 21]],
  '3-1': SYSTEMS['3-1'],
  '4-0': SYSTEMS['4-0']
};

const AREAS = {
  box5: ['5 x 5 m', 5, 5], box10: ['10 x 10 m', 10, 10], ssg20: ['20 x 15 m', 20, 15],
  half: ['Half pitch', 20, 20], full: ['Full pitch', 20, 40], custom: ['Custom', 10, 10]
};

const POSITIONS = ['GK', 'FIX', 'ALA', 'PIV', 'UNI'];
const POS_LABEL = { GK: 'Goalkeeper', FIX: 'Fixo', ALA: 'Ala', PIV: 'Pivot', UNI: 'Universal' };
const POS_MAP = { KEEPER: 'GK', GOALKEEPER: 'GK', FIXO: 'FIX', DEF: 'FIX', DEFENDER: 'FIX', WING: 'ALA', WINGER: 'ALA', PIVOT: 'PIV', PIVO: 'PIV', PIVÔ: 'PIV', UNIVERSAL: 'UNI' };
const UNIT = { GK: 'gk', FIX: 'fix', ALA: 'ala', PIV: 'piv', UNI: 'uni' };
const UNITS = [['gk', 'GK'], ['fix', 'Fixo'], ['ala', 'Ala'], ['piv', 'Pivot'], ['uni', 'Universal']];
const SIMILAR = { GK: ['GK'], FIX: ['FIX', 'UNI'], ALA: ['ALA', 'UNI'], PIV: ['PIV', 'UNI'], UNI: ['UNI', 'ALA', 'FIX', 'PIV'] };

export default {
  id: 'futsal', name: 'Futsal', players: 5, keeper: 'GK',
  surface: { W, L, sc: .85, draw: pitchFull, half: { draw: halfPitch, W, L: L / 2 }, ball: [10, 36.6], bench: [10, 24] },
  positions: POSITIONS, posLabel: POS_LABEL, posMap: POS_MAP, unit: UNIT, units: UNITS, similar: SIMILAR,
  systems: SYSTEMS, defaultSystem: '3-1', oppShapes: OPP_SHAPES, oppName: f => f,
  areas: AREAS,
  testIt: false          // Test it is calibrated for football; futsal follows in a later phase
};
