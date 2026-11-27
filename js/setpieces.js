// Set pieces: the team's routines (set-piece boards with a number, call, taker and a job for each player),
// the library routines that can be copied in, and the bench sheet. Both sports use this; the types come from
// the sport pack (setPieceTypes). A routine is a board with type 'setpiece' and these fields:
//   spNum, spCall, spTaker (player id or free text), spKind (a type id), spSide ('att' | 'def'),
//   spJobs ({player id or token label: job text}), bench (on the bench sheet, default true), src (library source).
// Older set-piece boards have none of these: missing means blank, side 'att', on the bench sheet.
import * as S from './store.js';
import { uid, clone } from './util.js';
import { pack, sportId } from './sports/index.js';
import { tplById } from './templates.js';
import { SET_PIECES, SET_PIECE_TRAINING } from './sports/futsal-library.js';

export const types = t => (pack(t).setPieceTypes || []).map(([id, lab, one]) => ({ id, lab, one }));
export const kindLabel = (t, k) => { const x = types(t).find(y => y.id === k); return x ? x.one : ''; };
export const sideOf = b => b.spSide === 'def' ? 'def' : 'att';
export const routines = T => S.boards(T).filter(b => b.type === 'setpiece').sort((a, b) => (+a.spNum || 1e6) - (+b.spNum || 1e6) || (a.created || '').localeCompare(b.created || ''));
export const nextNum = T => routines(T).reduce((m, b) => Math.max(m, +b.spNum || 0), 0) + 1;
export const onBench = b => b.bench !== false;

// Who takes it: a player on the squad (shown as "7 Name") or whatever was typed.
export function takerLabel(b) {
  const v = b.spTaker; if (!v) return '';
  const p = S.get(v); if (p && p.kind === 'player') return (p.num ? p.num + ' ' : '') + (p.short || p.name);
  return String(v);
}
// "Kick-in · Call: Word · Taker: 7 Name", leaving out what is not set.
export function routineLine(b, T = b.team) {
  const k = kindLabel(S.get(T), b.spKind);
  return [k, b.spCall ? 'Call: ' + b.spCall : '', takerLabel(b) ? 'Taker: ' + takerLabel(b) : ''].filter(Boolean).join(' · ');
}

// One row per player on the first frame. Key: the player's id, else the number on the token, else the role.
export const jobKey = it => it.pid || it.label || it.role || it.id;
export function jobRows(b) {
  const pm = S.playerMap(b.team); const f = (b.frames || [])[0]; if (!f) return [];
  return f.items.filter(i => i.kind === 'us').map(i => {
    const p = i.pid ? pm[i.pid] : null;
    return { key: jobKey(i), num: p ? p.num : (i.label || ''), pos: p ? p.pos : (i.role || ''), name: p ? (p.short || p.name) : '', pid: i.pid || '' };
  });
}
// The jobs one player has in the team's routines (for role cards and player pages).
export function jobsFor(T, { pid, pos }, { sharedOnly = false } = {}) {
  const out = [];
  routines(T).forEach(b => {
    if (sharedOnly && !b.sharePlayers) return;
    const f = (b.frames || [])[0]; if (!f) return;
    const match = i => pid ? (i.pid === pid || (!i.pid && pos && i.role === pos)) : (pos && (i.pid ? (S.get(i.pid) || {}).pos === pos : i.role === pos));
    const mine = f.items.filter(i => i.kind === 'us' && match(i));
    mine.forEach(i => { const job = (b.spJobs || {})[jobKey(i)]; if (job && job.trim()) out.push({ b, job: job.trim() }); });
  });
  return out;
}

/* ---------- Library ---------- */
export function library(sport) {
  if (sportId(sport) !== 'futsal') return [];
  return Object.keys(SET_PIECES).map(id => ({ tpl: tplById(id), meta: SET_PIECES[id] })).filter(x => x.tpl);
}
export const training = (sport, side) => ((sportId(sport) === 'futsal') ? (SET_PIECE_TRAINING[side] || []) : []).map(tplById).filter(Boolean);

// Turns a library routine into the team's own set-piece board. The library item is never changed.
// Drill coordinates are a half pitch attacking the goal at the top; the board is the same way up, so
// they carry over as they are. Attackers become our players: a squad player where the source names a
// position (meta.roles) and the squad has one, else a numbered token. Defenders become opponents.
export function copyRoutine(T, tpl, meta) {
  const team = S.get(T); const P = pack(team); const { W, L } = P.surface;
  const squad = S.players(T); const used = new Set();
  const pick = pos => squad.find(p => !used.has(p.id) && (p.pos === pos || p.pos2 === pos));
  const src = tpl.items(); const items = []; let oi = 0;
  src.forEach(it => {
    const id = uid();
    if (it.kind === 'att') {
      const role = (meta.roles || {})[it.label] || ''; const p = role ? pick(role) : null; if (p) used.add(p.id);
      items.push(p ? { id, kind: 'us', pid: p.id, role, label: it.label || '', x: it.x, y: it.y } : { id, kind: 'us', pid: null, role, label: it.label || '', x: it.x, y: it.y });
    } else if (it.kind === 'def') items.push({ id, kind: 'opp', label: String(++oi), x: it.x, y: it.y });
    else if (it.kind === 'gk') items.push({ id, kind: 'opp', label: 'GK', x: it.x, y: it.y });
    else if (it.kind === 'ball') items.push({ id: 'b', kind: 'ball', x: it.x, y: it.y });
  });
  // Our own keeper, so the board shows a full team.
  const gk = squad.find(p => !used.has(p.id) && p.pos === P.keeper);
  items.push({ id: uid(), kind: 'us', pid: gk ? gk.id : null, role: P.keeper, x: P.surface.ball[0], y: L - 1.6 });
  const arrows = (tpl.arrows ? tpl.arrows() : []).map(a => ({ ...clone(a), id: uid() }));
  const notes = [tpl.how, tpl.prog].filter(Boolean).join('\n\n');
  const jobs = {}; Object.entries(meta.jobs || {}).forEach(([n, j]) => {
    const it = items.find(i => i.kind === 'us' && i.label === n); if (it) jobs[jobKey(it)] = j;
  });
  const b = S.create('board', T, {
    name: (n => n.charAt(0).toUpperCase() + n.slice(1))(tpl.name.replace(/^(Kick-in|Corner|Free kick): /, '')), type: 'setpiece', sharePlayers: true, bench: true,
    spNum: nextNum(T), spKind: meta.kind, spSide: 'att', spCall: '', spTaker: meta.taker ? 'Player ' + meta.taker : '', spJobs: jobs,
    src: { ...tpl.src }, fromLib: tpl.id,
    frames: [{ id: uid(), name: 'Setup', phase: 'sp', notes, items, arrows, oppShape: '' }]
  });
  return b;
}
