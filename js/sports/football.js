// Football: the full-size pitch and everything that depends on it. Values here are exactly what the
// app used before sports were added, so football boards, formations and tests are unchanged.
import { GRASS_A, GRASS_B } from './draw.js';

function pitchFull() {
  let s = '';
  for (let i = 0; i < 20; i++) s += `<rect x="0" y="${i * 5.25}" width="68" height="5.25" fill="${i % 2 ? GRASS_A : GRASS_B}"/>`;
  const L = 'stroke="#fff" stroke-width="0.35" fill="none" opacity=".85"';
  s += `<rect x="0" y="0" width="68" height="105" ${L}/><line x1="0" y1="52.5" x2="68" y2="52.5" ${L}/><circle cx="34" cy="52.5" r="9.15" ${L}/><circle cx="34" cy="52.5" r=".45" fill="#fff"/>`;
  [0, 1].forEach(t => {
    const y0 = t ? 105 : 0, d = t ? -1 : 1;
    s += `<rect x="${34 - 20.16}" y="${t ? 105 - 16.5 : 0}" width="40.32" height="16.5" ${L}/><rect x="${34 - 9.16}" y="${t ? 105 - 5.5 : 0}" width="18.32" height="5.5" ${L}/>`;
    s += `<circle cx="34" cy="${y0 + d * 11}" r=".45" fill="#fff"/>`;
    s += `<path d="M ${34 - 7.3} ${y0 + d * 16.5} A 9.15 9.15 0 0 ${t ? 1 : 0} ${34 + 7.3} ${y0 + d * 16.5}" ${L}/>`;
    s += `<rect x="${34 - 3.66}" y="${t ? 105 : -2}" width="7.32" height="2" fill="rgba(255,255,255,.3)" stroke="#fff" stroke-width=".3"/>`;
  });
  return s;
}

function halfPitch() {
  const L = 'stroke="#fff" stroke-width="0.3" fill="none" opacity=".85"'; let s = '';
    s += `<rect x="0" y="0" width="68" height="52.5" ${L}/><rect x="${34 - 20.16}" y="0" width="40.32" height="16.5" ${L}/><rect x="${34 - 9.16}" y="0" width="18.32" height="5.5" ${L}/><circle cx="34" cy="11" r=".45" fill="#fff"/><path d="M ${34 - 7.3} 16.5 A 9.15 9.15 0 0 0 ${34 + 7.3} 16.5" ${L}/><path d="M ${34 - 9.15} 52.5 A 9.15 9.15 0 0 1 ${34 + 9.15} 52.5" ${L}/><rect x="${34 - 3.66}" y="-2" width="7.32" height="2" fill="rgba(255,255,255,.3)" stroke="#fff" stroke-width=".3"/>`;
  return s;
}

export const FORMATIONS = {
  '4-3-3 (6 + two 8s)': [['GK', 34, 100], ['RB', 58, 82], ['CB', 42, 88], ['CB', 26, 88], ['LB', 10, 82], ['6', 34, 72], ['8', 46, 58], ['8', 22, 58], ['RW', 58, 38], ['LW', 10, 38], ['CF', 34, 30]],
  '4-4-2': [['GK', 34, 100], ['RB', 58, 82], ['CB', 42, 88], ['CB', 26, 88], ['LB', 10, 82], ['RM', 58, 58], ['CM', 40, 62], ['CM', 28, 62], ['LM', 10, 58], ['ST', 40, 36], ['ST', 28, 36]],
  '4-2-3-1': [['GK', 34, 100], ['RB', 58, 82], ['CB', 42, 88], ['CB', 26, 88], ['LB', 10, 82], ['DM', 41, 70], ['DM', 27, 70], ['RAM', 56, 50], ['10', 34, 50], ['LAM', 12, 50], ['ST', 34, 32]],
  '4-5-1 (block)': [['GK', 34, 100], ['RB', 56, 84], ['CB', 41, 86], ['CB', 27, 86], ['LB', 12, 84], ['RM', 58, 66], ['CM', 44, 68], ['DM', 34, 72], ['CM', 24, 68], ['LM', 10, 66], ['ST', 34, 52]],
  '3-5-2': [['GK', 34, 100], ['CB', 48, 86], ['CB', 34, 88], ['CB', 20, 86], ['RWB', 62, 62], ['CM', 46, 62], ['DM', 34, 70], ['CM', 22, 62], ['LWB', 6, 62], ['ST', 40, 36], ['ST', 28, 36]]
};
// Extra shapes for the opposition's quick buttons (y: 100 is their own goal line end, as above).
export const OPP_SHAPES = {
  '4-4-2': FORMATIONS['4-4-2'],
  '4-3-3': [['GK', 34, 100], ['RB', 58, 82], ['CB', 42, 88], ['CB', 26, 88], ['LB', 10, 82], ['CM', 46, 62], ['DM', 34, 70], ['CM', 22, 62], ['RW', 58, 38], ['LW', 10, 38], ['ST', 34, 32]],
  '4-2-3-1': FORMATIONS['4-2-3-1'],
  '4-1-4-1': [['GK', 34, 100], ['RB', 58, 82], ['CB', 42, 88], ['CB', 26, 88], ['LB', 10, 82], ['DM', 34, 72], ['RM', 58, 54], ['CM', 42, 58], ['CM', 26, 58], ['LM', 10, 54], ['ST', 34, 34]],
  '4-5-1 low block': FORMATIONS['4-5-1 (block)'],
  '3-5-2': FORMATIONS['3-5-2'],
  '3-4-3': [['GK', 34, 100], ['CB', 48, 86], ['CB', 34, 88], ['CB', 20, 86], ['RM', 60, 62], ['CM', 42, 66], ['CM', 26, 66], ['LM', 8, 62], ['RW', 54, 38], ['LW', 14, 38], ['ST', 34, 32]],
  '5-3-2': [['GK', 34, 100], ['RWB', 60, 78], ['CB', 46, 86], ['CB', 34, 88], ['CB', 22, 86], ['LWB', 8, 78], ['CM', 48, 62], ['CM', 34, 66], ['CM', 20, 62], ['ST', 40, 38], ['ST', 28, 38]]
};

export const AREAS = {
  box10: ['10 x 10 m', 10, 10], box15: ['15 x 15 m', 15, 15], box20: ['20 x 20 m', 20, 20], ssg30: ['30 x 20 m', 30, 20],
  ssg40: ['40 x 30 m', 40, 30], third: ['Final third', 68, 35], half: ['Half pitch', 68, 52.5], full: ['Full pitch', 68, 105], custom: ['Custom', 20, 20]
};

// Positions: every player's position comes from this one list, so the squad stays consistent.
const POSITIONS = ['GK', 'RB', 'CB', 'LB', 'FB', '6', '8', 'CM', '10', 'RW', 'LW', 'W', 'CF'];
// Positions typed in a pasted list are mapped onto the same list; anything else is ignored.
const POS_MAP = { ST: 'CF', 9: 'CF', DM: '6', AM: '10', RWB: 'RB', LWB: 'LB', RM: 'RW', LM: 'LW' };
// Squad grouping on the Team page and the Squad summary.
const UNIT = { GK: 'gk', RB: 'def', CB: 'def', LB: 'def', FB: 'def', 6: 'mid', 8: 'mid', CM: 'mid', 10: 'mid', RW: 'att', LW: 'att', W: 'att', CF: 'att' };
const UNITS = [['gk', 'GK'], ['def', 'Defence'], ['mid', 'Midfield'], ['att', 'Attack']];
// Who can fill a role when a board picks the team from the squad.
const SIMILAR = { GK: ['GK'], RB: ['RB', 'FB', 'RWB'], LB: ['LB', 'FB', 'LWB'], CB: ['CB'], '6': ['6', 'DM', 'CM'], '8': ['8', 'CM', '10'], RW: ['RW', 'W', 'RM'], LW: ['LW', 'W', 'LM'], CF: ['CF', 'ST', '9'], ST: ['ST', 'CF'], CM: ['CM', '8', '6'], DM: ['DM', '6', 'CM'], RM: ['RM', 'RW', 'W'], LM: ['LM', 'LW', 'W'], '10': ['10', '8', 'CM'], RAM: ['RW', '10', 'W'], LAM: ['LW', '10', 'W'], RWB: ['RB', 'RWB', 'FB'], LWB: ['LB', 'LWB', 'FB'] };

export default {
  id: 'football', name: 'Football', players: 11, keeper: 'GK',
  surface: { W: 68, L: 105, sc: 2.6, draw: pitchFull, half: { draw: halfPitch, W: 68, L: 52.5 }, ball: [34, 96], bench: [34, 60] },
  positions: POSITIONS, posMap: POS_MAP, unit: UNIT, units: UNITS, similar: SIMILAR,
  systems: FORMATIONS, defaultSystem: '4-3-3 (6 + two 8s)', oppShapes: OPP_SHAPES,
  oppName: f => f.replace(' (6 + two 8s)', '').replace(' (block)', ' low block'),
  areas: AREAS, testIt: true,
  setPieceTypes: [['corner', 'Corners', 'Corner'], ['freekick', 'Free kicks', 'Free kick'], ['throwin', 'Throw-ins', 'Throw-in'], ['penalty', 'Penalties', 'Penalty']],
  posRe: 'GK|RB|CB|LB|FB|RWB|LWB|DM|CM|AM|6|8|10|RM|LM|RW|LW|W|CF|ST|9'
};
