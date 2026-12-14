// Starting a new sketch board: one place for Home's tiles, the "+ Board" button and the Sketch screen.
import * as S from './store.js';
import { esc, sheet, closeSheet, toast } from './util.js';
import { pack } from './sports/index.js';
import { uid } from './util.js';
import { newBoardFrame } from './views/board.js';
import { newRoutineSheet } from './views/setpieces.js';

export const canCreate = T => !!T && S.roleIn(T) !== 'viewer';
const go = b => { location.hash = '#/board/' + b.id; };
function make(T, name, frame) {
  const n = S.boards(T).filter(b => b.type === 'sketch').length + 1;
  const b = S.create('board', T, { name: name ? name : 'Sketch ' + n, type: 'sketch', sharePlayers: false, frames: [frame] });
  go(b); return b;
}
// A new sketch with the team in its usual shape (what "+ Board" and "+ New sketch" start).
export function newSketch(T = S.team() && S.team().id) {
  if (!T) return null;
  if (!canCreate(T)) { toast('You can look but not change this team'); return null; }
  return make(T, '', newBoardFrame(T, S.get(T).formation, '', true));
}
export const blankFrame = () => ({ id: uid(), name: 'Frame 1', phase: '', notes: '', items: [], arrows: [], oppShape: '' });

// The four "Start a sketch from" tiles. kind: blank | shape | setpiece | power (futsal) | against (football)
export function startFrom(kind, T = S.team().id) {
  if (!canCreate(T)) { toast('You can look but not change this team'); return; }
  const t = S.get(T); const P = pack(t);
  if (kind === 'squad') return make(T, 'Squad line-up', newBoardFrame(T, t.formation, ''));
  if (kind === 'blank') return make(T, '', blankFrame());
  if (kind === 'setpiece') return newRoutineSheet(T, 'att', '');
  if (kind === 'power') {
    const f = newBoardFrame(T, '5 v 4 (power play)', 'Low block (4-0)',true); return make(T, 'Power play', f);
  }
  const mine = kind === 'shape'; const list = Object.keys(mine ? P.systems : P.oppShapes);
  const el = sheet(`<div class="stack" id="${mine ? 'shapeSheet' : 'againstSheet'}"><div class="h2">${mine ? 'Our shape' : 'Against their shape'}</div>
    <div class="small muted" style="margin-top:-6px">${mine ? 'Start with positions. Tap any marker to assign a squad player.' : 'Start with unnamed positions against the opposition shape you choose.'}</div>
    <div class="row" style="gap:8px;flex-wrap:wrap">${list.map(f => `<button class="btn" data-shape="${esc(f)}" style="min-width:84px">${esc(f.replace(' (6 + two 8s)', '').replace(' (block)', ' block'))}</button>`).join('')}</div>
    <button class="btn" id="shX">Cancel</button></div>`);
  el.querySelectorAll('[data-shape]').forEach(b => b.onclick = () => { const f = b.dataset.shape; closeSheet();
    make(T, mine ? f.replace(/ \(.*\)$/, '') : 'Against ' + f.replace(/ \(.*\)$/, ''), newBoardFrame(T, mine ? f : t.formation, mine ? '' : f,true)); });
  el.querySelector('#shX').onclick = closeSheet;
}
