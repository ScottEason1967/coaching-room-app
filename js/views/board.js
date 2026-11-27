// Tactics board: free movement, frames you can play through, arrows, opposition, set pieces.
import * as S from '../store.js';
import { PHASES, phaseKeys } from '../store.js';
import { esc, icon, uid, clone, actions, sheet, closeSheet, confirmSheet, toast, debounce, shareFile, fmtAgo } from '../util.js';
import { Canvas, boardItem, pitchFull, frameSvg, boardViewBox, ARROWS, svgToPng, surfaceBg, oppColour, TEAM_COL, GK_COL } from '../pitch.js';
import { pack, aspect, rotH } from '../sports/index.js';
import { printBoard } from '../print.js';
import { testSheet } from './test.js';
import { shareSheet } from './sharing.js';
import { saveBoardSketch } from './sketch.js';
import { nextNum, kindLabel, types as spTypes, takerLabel, jobRows, jobKey, sideOf } from '../setpieces.js';

// On a phone the pitch takes every touch, so it is kept short enough to leave room to scroll.
const PHONE = () => matchMedia('(max-width:899px)').matches;
export const BOARD_TYPES = { shape: 'Shape', phase: 'Phase of play', setpiece: 'Set piece' };
export const BOARD_LABEL = t => ({ ...BOARD_TYPES, sketch: 'Sketch' })[t] || 'Board';

// Best guess at an XI for a formation from player positions. Joe can swap anyone.
export function autoXI(T, formation, prefer) {
  const ps = prefer && prefer.length ? prefer.map(S.get).filter(Boolean) : S.players(T);
  const pool = ps.slice(); const used = new Set();
  const P = pack(S.get(T));
  const f = P.systems[formation] || P.systems[P.defaultSystem];
  const pick = role => {
    for (const pos of (P.similar[role] || [role])) { const p = pool.find(x => !used.has(x.id) && (x.pos === pos || x.pos2 === pos)); if (p) return p; }
    return pool.find(x => !used.has(x.id) && (role === 'GK' ? true : x.pos !== 'GK'));
  };
  return f.map(([role, x, y], i) => { const p = pick(role); if (p) used.add(p.id); return { id: 'u' + i, kind: 'us', pid: p ? p.id : null, role, x, y }; });
}

// The opposition in a shape, attacking down the screen. Positions (CB, ST…) on them unless asked for numbers.
// sport: a team record or sport id (football if none).
export function oppItems(shape, positions = true, sport = null) {
  const P = pack(sport); const { W, L } = P.surface;
  const c = P.oppShapes[shape] || P.systems[shape] || P.oppShapes[P.oppName(shape)] || [];
  return c.map((p, i) => ({ id: 'o' + i, kind: 'opp', label: positions ? p[0] : String(i + 1), x: W - p[1], y: L - p[2] }));
}
const oppOptions = (sel, sport) => Object.keys(pack(sport).oppShapes).map(f => `<option value="${esc(f)}" ${f === sel ? 'selected' : ''}>${esc(f)}</option>`).join('');

// Next frame follows the arrows drawn on this one: a run or press takes the player at its tail to its
// head, a dribble takes the player and the ball, a pass takes the ball. "At its tail" means the nearest
// player (or ball) within a token's reach of where the arrow starts. Locked arrows (keep) are left alone,
// and nothing moves twice. Returns a short description of what moved, or '' if nothing did.
export function followArrows(f, sc) {
  const PEOPLE = ['us', 'opp', 'att', 'def', 'gk', 'neu', 'coach'];
  const reach = 1.8 * (sc || 1), done = new Set(); let players = 0, ball = false;
  const near = (x, y, ok) => { let best = null; (f.items || []).forEach(it => { if (done.has(it.id) || !ok(it)) return; const d = Math.hypot(it.x - x, it.y - y); if (d <= reach && (!best || d < best.d)) best = { it, d }; }); return best && best.it; };
  (f.arrows || []).filter(a => !a.keep).forEach(a => {
    const dx = a.x2 - a.x1, dy = a.y2 - a.y1;
    const go = it => { it.x = +(it.x + dx).toFixed(2); it.y = +(it.y + dy).toFixed(2); done.add(it.id); };
    if (a.style === 'pass') { const bl = near(a.x1, a.y1, it => it.kind === 'ball'); if (bl) { bl.x = a.x2; bl.y = a.y2; done.add(bl.id); ball = true; } return; }
    const p = near(a.x1, a.y1, it => PEOPLE.includes(it.kind)); if (!p) return;
    if (a.style === 'dribble') { const bl = near(p.x, p.y, it => it.kind === 'ball'); if (bl) { go(bl); ball = true; } }
    go(p); players++;
  });
  const parts = []; if (players) parts.push(players === 1 ? '1 player' : players + ' players'); if (ball) parts.push('the ball');
  return parts.join(' and ');
}

export function newBoardFrame(T, formation, withOpp) {
  const t = S.get(T); const [bx, by] = pack(t).surface.ball;
  const items = autoXI(T, formation).concat([{ id: 'b', kind: 'ball', x: bx, y: by }]);
  if (withOpp) items.push(...oppItems(withOpp, true, t));
  return { id: uid(), name: 'Frame 1', phase: '', notes: '', items, arrows: [], oppShape: withOpp || '' };
}

export function newBoardSheet(T, onMade) {
  const t = S.get(T);
  const el = sheet(`<div class="stack"><div class="h2">New board</div>
    <label class="field"><span>Name</span><input type="text" id="nbN" placeholder="e.g. Corner for: inswinger" autofocus></label>
    <div class="field"><span>Type</span><div class="seg" id="nbT">${Object.entries(BOARD_TYPES).map(([k, l], i) => `<button data-v="${k}" class="${i ? '' : 'on'}">${l}</button>`).join('')}</div></div>
    <label class="field"><span>Our shape</span><select id="nbF">${Object.keys(pack(t).systems).map(f => `<option ${f === t.formation ? 'selected' : ''}>${esc(f)}</option>`).join('')}</select></label>
    <label class="field"><span>Opposition</span><select id="nbO"><option value="">None for now</option>${oppOptions('', t)}</select></label>
    <div class="row" style="justify-content:flex-end"><button class="btn" id="nbC">Cancel</button><button class="btn pri" id="nbM">Create</button></div></div>`);
  let type = 'shape';
  el.querySelectorAll('#nbT button').forEach(b => b.onclick = () => { type = b.dataset.v; el.querySelectorAll('#nbT button').forEach(x => x.classList.toggle('on', x === b)); });
  el.querySelector('#nbC').onclick = closeSheet;
  el.querySelector('#nbM').onclick = () => {
    const b = S.create('board', T, { name: el.querySelector('#nbN').value.trim() || BOARD_TYPES[type], type, sharePlayers: type === 'setpiece', ...(type === 'setpiece' ? { spNum: nextNum(T), spSide: 'att', bench: true } : {}), frames: [newBoardFrame(T, el.querySelector('#nbF').value, el.querySelector('#nbO').value)] });
    closeSheet(); onMade ? onMade(b) : (location.hash = '#/board/' + b.id);
  };
}

export function boardList(el, params, ctx) {
  const T = S.team().id; ctx.setTop({ title: 'Boards' });
  const bs = S.boards(T); const pm = S.playerMap(T);
  el.innerHTML = `<div class="stack"><div class="row between"><div><div class="h1">Tactics board</div><div class="small muted" style="margin-top:4px">Shapes, phases and set pieces for ${esc(S.team().name)}</div></div><button class="btn pri" data-act="new">${icon('plus')}New board</button></div>
    ${bs.length ? `<div class="grid3">${bs.map(b => `<a class="card link stack tight" href="#/board/${b.id}" style="text-decoration:none;display:flex">${frameSvg(b.frames[0] || { items: [], arrows: [] }, pm, { sport: S.get(b.team), orient: 'h', style: 'width:100%;height:auto;border-radius:12px' })}
      <div class="row between nowrap"><span class="h3">${esc(b.name)}</span><span class="pill ${b.type === 'setpiece' ? 'lamp' : 'grey'}">${BOARD_LABEL(b.type)}</span></div><span class="tiny muted">${b.frames.length} frame${b.frames.length === 1 ? '' : 's'} · edited ${fmtAgo(b.upd)}${b.sharePlayers ? ' · on player pages' : ''}</span></a>`).join('')}</div>`
    : `<div class="empty">No boards yet. Start with your base shape, then add frames for build-up, pressing and set pieces.</div>`}</div>`;
  actions(el, { new: () => newBoardSheet(T) });
}

const TOOLS = [['select', 'Move', 'hand'], ['arrow:pass', 'Pass'], ['arrow:run', 'Run'], ['arrow:dribble', 'Dribble'], ['arrow:press', 'Press'], ['add:opp', 'Opponent'], ['add:ball', 'Ball'], ['add:text', 'Label'], ['add:cone', 'Cone'], ['add:mannequin', 'Mannequin']];
const toolIcon = (k) => {
  if (k.startsWith('arrow:')) { const a = ARROWS[k.slice(6)]; return `<svg viewBox="0 0 24 24" aria-hidden="true"><line x1="4" y1="18" x2="18" y2="6" stroke="${a.c}" stroke-width="2.4" stroke-dasharray="${a.d ? a.d.split(' ').map(n => n * 3).join(' ') : ''}" stroke-linecap="round"/><path d="M18 6l-6 1 5 5z" fill="${a.c}"/></svg>`; }
  if (k === 'add:opp') return '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8" fill="#D63B3B" stroke="#fff" stroke-width="1.5"/></svg>';
  if (k === 'add:ball') return '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="7" fill="#fff" stroke="#111" stroke-width="1.5"/><circle cx="12" cy="12" r="2.4" fill="#111"/></svg>';
  if (k === 'add:text') return '<svg viewBox="0 0 24 24" aria-hidden="true"><text x="12" y="17" text-anchor="middle" font-size="15" font-weight="700" fill="currentColor">Aa</text></svg>';
  if (k === 'add:cone') return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4l6 14H6z" fill="#FF7A00"/><rect x="4" y="18" width="16" height="2.5" fill="#FF7A00"/></svg>';
  if (k === 'add:mannequin') return '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="9" width="16" height="6" rx="3" fill="#444"/><circle cx="12" cy="12" r="3.5" fill="#777" stroke="#fff"/></svg>';
  return icon('hand');
};

const RAIL = () => `<div class="toolrail" role="toolbar" aria-label="Board tools">${TOOLS.map(([k, l]) => `<button class="tool" data-tool="${k}">${toolIcon(k)}<span>${l}</span></button>`).join('')}</div>`;
// The bin floats on the pitch's top corner while something is selected, so deleting never means
// scrolling down to the panel under the pitch (Scott, 27 Nov 2026).
const PITCHWRAP = '<div class="pitchwrap" style="display:flex;justify-content:center;background:transparent"><svg class="pitch" id="pitch" role="img" aria-label="Tactics board"></svg><button class="pitchbin" data-railrm hidden aria-label="Delete what is selected"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h16"/><path d="M9 7V4h6v3"/><path d="M6 7l1 13h10l1-13"/></svg><span>Delete</span></button></div>';

export default function boardView(el, [id], ctx) {
  const b = S.get(id);
  if (!b) { ctx.setTop({ back: '#/sketch', title: 'Board' }); el.innerHTML = '<div class="empty">This board has been deleted.</div>'; return; }
  const T = b.team; const team = S.get(T); const PK = pack(team); const SURF = PK.surface;
  // A long, narrow surface (futsal) comes out tiny on a phone with the tools above it, so there the tools stand in a
  // column beside the court, and Full screen gives the court the whole screen.
  const LONG = aspect(team, 'v') < .6; let fsOn = false;
  let fi = Math.min(+(S.meta()['frame:' + id] || 0), b.frames.length - 1); if (fi < 0) fi = 0;
  if (!b.frames.length) b.frames.push(newBoardFrame(T, S.get(T).formation));
  const fr = () => b.frames[fi];
  const autoOrient = () => (innerWidth >= 700 && innerWidth > innerHeight) ? 'h' : 'v';
  let orient = S.meta().boardOrient || 'auto';
  const O = () => orient === 'auto' ? autoOrient() : orient;
  let playing = false; const undo = []; let snap = JSON.stringify(fr());
  const save = debounce(() => S.put(b), 300);
  const SPB = b.type === 'setpiece';
  const spTitle = () => (b.spKind || b.spNum) ? [kindLabel(team, b.spKind), b.spNum ? 'Routine ' + b.spNum : ''].filter(Boolean).join(' · ') : b.name;
  const top = () => ctx.setTop({ back: SPB ? '#/setpieces' : '#/sketch', title: SPB ? spTitle() : b.name, sub: SPB ? `${PK.name} · Set piece · ${sideOf(b) === 'def' ? 'defending' : 'attacking'} · ${b.frames.length} frame${b.frames.length === 1 ? '' : 's'}` : BOARD_LABEL(b.type) + ' · ' + b.frames.length + ' frame' + (b.frames.length === 1 ? '' : 's') });
  top();

  // Set-piece routine fields (number, name, type, side, call, taker, everyone's job, bench, player pages).
  function routineCard() {
    const ps = S.players(T); const tk = b.spTaker || ''; const isP = !!(tk && S.get(tk) && S.get(tk).kind === 'player');
    const src = b.src;
    return `<div class="card stack tight" id="routine"><div class="h3">Routine</div>
      <div class="row nowrap" style="gap:10px"><label class="field" style="width:86px"><span>Number</span><input type="number" inputmode="numeric" id="rNum" value="${esc(b.spNum || '')}"></label><label class="field grow"><span>Name</span><input type="text" id="rName" value="${esc(b.name)}"></label></div>
      <div class="grid2" style="grid-template-columns:repeat(2,minmax(0,1fr))"><label class="field"><span>Type</span><select id="rKind"><option value="">Not set</option>${spTypes(team).map(x => `<option value="${x.id}" ${x.id === b.spKind ? 'selected' : ''}>${esc(x.one)}</option>`).join('')}</select></label>
        <div class="field"><span>For</span><div class="seg" id="rSide"><button data-v="att" class="${sideOf(b) === 'att' ? 'on' : ''}">Attacking</button><button data-v="def" class="${sideOf(b) === 'def' ? 'on' : ''}">Defending</button></div></div></div>
      <label class="field"><span>Call</span><input type="text" id="rCall" value="${esc(b.spCall || '')}" placeholder="Word or signal" maxlength="30"></label>
      <label class="field"><span>Taker</span><select id="rTaker"><option value="">Not set</option>${ps.map(p => `<option value="${p.id}" ${p.id === tk ? 'selected' : ''}>${esc(p.num)} · ${esc(p.name)}</option>`).join('')}<option value="_t" ${tk && !isP ? 'selected' : ''}>Someone else (write it in)</option></select>
        <input type="text" id="rTakerT" value="${esc(tk && !isP ? tk : '')}" placeholder="Who takes it" maxlength="30" style="margin-top:6px;${tk && !isP ? '' : 'display:none'}"></label>
      <div class="eyebrow" style="margin-top:4px">Everyone’s job</div><div class="stack tight" id="rJobs"></div>
      <label class="check"><input type="checkbox" id="rBench" ${b.bench === false ? '' : 'checked'}> Add to bench sheet</label>
      <label class="check"><input type="checkbox" id="rSP" ${b.sharePlayers ? 'checked' : ''}> Show on player pages</label>
      ${src ? `<div class="tiny muted" id="rSrc">Source: ${esc(src.who || '')}${src.role ? ', ' + esc(src.role) : ''}${src.url ? ` · <a href="${esc(src.url)}" target="_blank" rel="noopener">original</a>` : ''}. Our own write-up; the library version never changes.</div>` : ''}</div>`;
  }
  const sketchBar = b.type === 'sketch' ? `<div class="card row nowrap" id="sketchBar" style="gap:10px;flex-wrap:wrap;border-color:var(--accent-line)"><span class="grow small" style="min-width:200px">A sketch: play about freely. When it’s worth keeping, <b>Save to</b> a set piece, a principle, a match plan or a drill.</span><button class="btn sm" data-act="delSketch">Delete</button><button class="btn sm pri" data-act="saveTo" id="saveToBtn">Save to…</button></div>` : '';
  el.innerHTML = `<div class="stack">${sketchBar}
    ${LONG ? '' : RAIL()}
    <div class="split wide-right" style="align-items:start">
      <div class="stack tight">
        <label class="row nowrap" style="gap:10px;align-items:center" id="oppRow"><span class="small" style="white-space:nowrap;font-weight:600">Opposition</span>
          <select id="oppSel" style="flex:1;min-width:0"></select></label>
        ${LONG ? `<div class="pitchrow" id="pitchrow">${RAIL()}<div class="fsbar"><button class="btn sm" data-act="fsOff">Done</button><span class="fsttl">${esc(b.name)}</span><button class="btn icon sm" data-act="fsPrev" aria-label="Previous frame">‹</button><span id="fsCount" class="fscount"></span><button class="btn icon sm" data-act="fsNext" aria-label="Next frame">›</button></div>${PITCHWRAP}</div>` : PITCHWRAP}
        <div class="row" style="gap:8px">
          <button class="btn sm" data-act="undo" id="undoB" disabled>${icon('rotate', 'style="transform:scaleX(-1)"')}Undo</button>
          ${PK.testIt ? `<button class="btn sm pri" data-act="test" id="testB">${icon('analysis')}Test it</button>` : ''}
          <button class="btn sm" data-act="play">${icon('play')}Play</button>
          <button class="btn sm" data-act="orient">${icon('rotate')}<span id="oLab"></span></button>
          ${LONG ? '<button class="btn sm pri fsbtn" data-act="fsOn">Full screen</button>' : ''}
          <button class="btn sm" data-act="shape">${icon('squad')}Shapes</button>
          <button class="btn sm" data-act="frameMenu">${icon('dup')}Frame</button>
          <button class="btn sm" data-act="zoom" id="zoomB">Zoom</button><span id="panB" class="row" style="gap:4px;display:none"><button class="btn icon sm" data-act="pan" data-arg="-1,0" aria-label="Left">◀</button><button class="btn icon sm" data-act="pan" data-arg="0,-1" aria-label="Up">▲</button><button class="btn icon sm" data-act="pan" data-arg="0,1" aria-label="Down">▼</button><button class="btn icon sm" data-act="pan" data-arg="1,0" aria-label="Right">▶</button></span>
          <div class="grow"></div>
          <button class="btn sm" data-act="png">${icon('image')}Image</button>
          <button class="btn sm" data-act="print">${icon('print')}Print</button>
          <button class="btn sm" data-act="share">${icon('share')}Link</button>
        </div>
        <div class="frames" id="frames"></div>
      </div>
      <div class="stack">
        <div class="card stack tight" id="insp"></div>
        ${SPB ? routineCard() : ''}
        <div class="card stack tight">
          <div class="h3">This frame</div>
          <label class="field"><span>Name</span><input type="text" id="fN"></label>
          <label class="field"><span>Phase</span><select id="fP"><option value="">Not set</option>${phaseKeys(team).map(k => [k, PHASES[k]]).map(([k, p]) => `<option value="${k}">${p.lab}</option>`).join('')}</select></label>
          <label class="field"><span>Coaching notes for this moment</span><textarea id="fT" placeholder="What should players see and do here?"></textarea></label>
        </div>
        <details class="card"><summary class="h3" style="cursor:pointer">Board settings</summary><div class="stack tight" style="margin-top:10px">
          <label class="field"><span>Board name</span><input type="text" id="bN" value="${esc(b.name)}"></label>
          <label class="field"><span>Type</span><select id="bT">${Object.entries(BOARD_TYPES).map(([k, l]) => `<option value="${k}" ${k === b.type ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
          <label class="check"><input type="checkbox" id="bSP" ${b.sharePlayers ? 'checked' : ''}> Show on player pages (set pieces)</label>
          ${PK.id === 'futsal' ? `<label class="field"><span>For position</span><select id="bPos"><option value="">Everyone</option>${PK.positions.map(x => `<option value="${esc(x)}" ${x === b.pos ? 'selected' : ''}>${esc((PK.posLabel || {})[x] || x)}</option>`).join('')}</select></label><div class="tiny muted">On player pages, only players in this position see a board tagged for it. Everyone sees one set to Everyone.</div>` : ''}
          <div class="tiny muted">Every frame’s coaching notes go on the player pages with it, and every player on the board is named. Write those notes for the players, not about them.</div>
          <div class="row"><button class="btn sm" data-act="dupBoard">${icon('dup')}Duplicate board</button><button class="btn sm danger" data-act="delBoard">${icon('trash')}Delete board</button></div>
        </div></details>
      </div>
    </div></div>`;

  const svg = el.querySelector('#pitch');
  const sizePitch = () => {
    const h = O() === 'h';
    const ar = aspect(team, h ? 'h' : 'v');
    svg.style.aspectRatio = String(ar);
    const pr = el.querySelector('#pitchrow'); const side = LONG && PHONE() && !h && !fsOn;
    if (pr) { pr.classList.toggle('side', side); pr.classList.toggle('fs', fsOn); }
    svg.style.width = fsOn ? `min(100%, calc((100dvh - 128px - env(safe-area-inset-top, 0px) - env(safe-area-inset-bottom, 0px)) * ${ar}))` : side ? `min(100%, calc((100dvh - 300px) * ${ar}))` : `min(100%, calc((100dvh - ${PHONE() ? 430 : 200}px) * ${ar}))`;
    el.querySelector('#oLab').textContent = h ? 'Upright' : 'Sideways';
    const fc = el.querySelector('#fsCount'); if (fc) fc.textContent = (fi + 1) + '/' + b.frames.length;
  };
  let pm = S.playerMap(T);
  const cv = new Canvas(svg, {
    model: () => fr(), size: () => [SURF.W, SURF.L], bg: () => pitchFull(team), scale: () => SURF.sc,
    viewBox: () => boardViewBox(O(), team), orient: O, rot: () => rotH(team),
    drawItem: (it, sc) => boardItem(it, sc, pm, team), sport: () => team,
    newItem: (kind, x, y) => {
      const it = { id: uid(), kind, x, y };
      if (kind === 'opp') it.label = String(fr().items.filter(i => i.kind === 'opp').length + 1);
      if (kind === 'text') it.label = 'Label';
      if (kind === 'ball') { fr().items = fr().items.filter(i => i.kind !== 'ball'); it.id = 'b'; }
      if (kind === 'opp' || kind === 'text' || kind === 'ball') setTimeout(() => setTool('select'), 0);
      return it;
    },
    changed: () => { undo.push(snap); if (undo.length > 40) undo.shift(); snap = JSON.stringify(fr()); el.querySelector('#undoB').disabled = false; save(); renderFrames(); },
    onSelect: () => { renderInsp(); el.querySelectorAll('[data-railrm]').forEach(x => x.hidden = !cv.sel); },
    locked: () => playing
  });
  const setTool = k => { cv.mode = k; el.querySelectorAll('[data-tool]').forEach(x => x.classList.toggle('on', x.dataset.tool === k)); };
  el.querySelectorAll('[data-tool]').forEach(x => x.onclick = () => setTool(x.dataset.tool));
  el.querySelectorAll('[data-railrm]').forEach(x => x.onclick = () => { if (cv.sel) cv.remove(); });
  setTool('select');

  function renderFrames() {
    el.querySelector('#frames').innerHTML = b.frames.map((f, i) => `<button class="frame ${i === fi ? 'on' : ''}" data-f="${i}">${frameSvg(f, pm, { orient: 'h', sport: team })}<span>${i + 1}. ${esc(f.name || 'Frame')}</span></button>`).join('')
      + `<button class="frame" data-act="addFrame" style="align-items:center;justify-content:center;min-height:120px">${icon('plus', 'style="width:22px;height:22px"')}<span>Next frame</span></button>`;
    el.querySelectorAll('[data-f]').forEach(x => x.onclick = () => selectFrame(+x.dataset.f));
    oppDropdown(); renderJobs();
  }
  // Opponents belong to the whole board: putting a shape on, changing it or taking them off applies to every
  // frame. If they have been moved by hand on any frame, that work would be lost, so ask first.
  function oppMoved() {
    return b.frames.some(f => {
      const o = f.items.filter(i => i.kind === 'opp'); if (!o.length) return false;
      if (!PK.oppShapes[f.oppShape]) return true;
      const ref = oppItems(f.oppShape, true, team);
      return o.length !== ref.length || o.some(i => { const r = ref.find(x => x.id === i.id); return !r || Math.abs(r.x - i.x) > .5 || Math.abs(r.y - i.y) > .5; });
    });
  }
  async function setOppAll(v, positions = true) {
    const had = b.frames.some(f => f.items.some(i => i.kind === 'opp'));
    if (had && oppMoved() && !await confirmSheet(v ? 'Reset the opponents on every frame?' : 'Take the opponents off every frame?',
      `You have moved opponents on ${b.frames.length > 1 ? 'some frames' : 'this board'}. ${v ? 'They will all go back into a ' + v + ' on every frame.' : 'Those moves will be lost.'}`, v ? 'Reset them' : 'Take them off')) { oppDropdown(); return false; }
    b.frames.forEach(f => { f.items = f.items.filter(i => i.kind !== 'opp').concat(v ? oppItems(v, positions, team) : []); f.oppShape = v; });
    cv.o.changed(); cv.render(); oppDropdown(); renderFrames();
    toast(v ? `Opponents in a ${v} on every frame` : 'Opponents taken off every frame');
    return true;
  }
  // Opposition dropdown on the board: pick a shape and all eleven go on every frame; pick None to take them off.
  function oppDropdown() {
    const sel = el.querySelector('#oppSel'); if (!sel) return;
    const f = fr(), on = f.items.some(i => i.kind === 'opp');
    const cur = on ? (f.oppShape && PK.oppShapes[f.oppShape] ? f.oppShape : '_custom') : '';
    sel.innerHTML = `<option value="">None</option>${cur === '_custom' ? '<option value="_custom" selected>On the board (placed by hand)</option>' : ''}${oppOptions(cur, team)}`;
    sel.value = cur;
    sel.onchange = () => { const v = sel.value; if (v === '_custom') return; setOppAll(v); };
  }

  function frameFields() {
    const f = fr(); const n = el.querySelector('#fN'), p = el.querySelector('#fP'), t = el.querySelector('#fT');
    n.value = f.name || ''; p.value = f.phase || ''; t.value = f.notes || '';
  }
  el.querySelector('#fN').oninput = e => { fr().name = e.target.value; save(); renderFramesSoon(); };
  el.querySelector('#fP').onchange = e => { fr().phase = e.target.value; save(); };
  el.querySelector('#fT').oninput = e => { fr().notes = e.target.value; save(); };
  const renderFramesSoon = debounce(renderFrames, 300);
  el.querySelector('#bN').oninput = e => { b.name = e.target.value; save(); };
  el.querySelector('#bT').onchange = e => { const was = b.type; b.type = e.target.value; if (b.type === 'setpiece' && !b.spNum) b.spNum = nextNum(T); if (was === 'setpiece' || b.type === 'setpiece') { save.flush(); ctx.refresh(); } else save(); };
  const bp = el.querySelector('#bPos'); if (bp) bp.onchange = () => { b.pos = bp.value; save(); };
  const setSP = v => { b.sharePlayers = v; el.querySelector('#bSP').checked = v; const r = el.querySelector('#rSP'); if (r) r.checked = v; save(); };
  el.querySelector('#bSP').onchange = e => setSP(e.target.checked);
  if (SPB) {
    const $ = s2 => el.querySelector(s2);
    $('#rSP').onchange = e => setSP(e.target.checked);
    $('#rBench').onchange = e => { b.bench = e.target.checked; save(); };
    $('#rNum').oninput = e => { b.spNum = e.target.value === '' ? '' : +e.target.value; save(); top(); };
    $('#rName').oninput = e => { b.name = e.target.value; $('#bN').value = b.name; save(); };
    $('#bN').addEventListener('input', e => { $('#rName').value = e.target.value; });
    $('#rKind').onchange = e => { b.spKind = e.target.value; save(); top(); };
    el.querySelectorAll('#rSide button').forEach(x => x.onclick = () => { b.spSide = x.dataset.v; el.querySelectorAll('#rSide button').forEach(y => y.classList.toggle('on', y === x)); save(); top(); });
    $('#rCall').oninput = e => { b.spCall = e.target.value; save(); };
    $('#rTaker').onchange = e => { const v = e.target.value; $('#rTakerT').style.display = v === '_t' ? '' : 'none'; b.spTaker = v === '_t' ? $('#rTakerT').value : v; save(); if (v === '_t') $('#rTakerT').focus(); };
    $('#rTakerT').oninput = e => { b.spTaker = e.target.value; save(); };
  }
  // One row per player on the first frame; rebuilt only when the players change, so typing is never interrupted.
  let jobSig = '';
  function renderJobs() {
    const box = el.querySelector('#rJobs'); if (!box) return;
    const rows = jobRows(b); const sig = JSON.stringify(rows);
    if (sig === jobSig) return; jobSig = sig;
    box.innerHTML = rows.length ? rows.map((r, i) => `<div class="row nowrap" style="gap:8px"><span class="badge-num" style="width:34px;height:34px;flex:none;font-size:13px">${esc(r.num || '·')}</span><span class="tiny muted" style="width:38px;flex:none">${esc(r.pos || '')}</span><input type="text" data-jk="${i}" aria-label="Job for ${esc(r.name || r.num || r.pos || 'player')}" placeholder="Job in the routine" value="${esc((b.spJobs || {})[r.key] || '')}" style="flex:1;min-width:0"></div>`).join('') : '<div class="small muted">Put players on the first frame and give each a job.</div>';
    box.querySelectorAll('[data-jk]').forEach(inp => inp.oninput = () => { b.spJobs ||= {}; b.spJobs[rows[+inp.dataset.jk].key] = inp.value; save(); });
  }

  function selectFrame(i) {
    fi = i; S.setMeta('frame:' + id, i); cv.sel = null; undo.length = 0; snap = JSON.stringify(fr());
    el.querySelector('#undoB').disabled = true; cv.render(); renderFrames(); frameFields(); renderInsp();
    const fc = el.querySelector('#fsCount'); if (fc) fc.textContent = (fi + 1) + '/' + b.frames.length;
  }

  // A locked arrow is copied, same id, onto every later frame, so it stays put from frame to frame
  // and play-through keeps it on screen. Unlocking takes the copies off the later frames.
  function setKeep(a, on) {
    b.frames.forEach((f2, j) => {
      if (j < fi) return;
      const k = f2.arrows.findIndex(x => x.id === a.id);
      if (j === fi) { if (k >= 0) f2.arrows[k].keep = on; return; }
      if (on && k < 0) f2.arrows.push({ ...clone(a), keep: true });
      else if (on) f2.arrows[k].keep = true;
      else if (k >= 0) f2.arrows.splice(k, 1);
    });
    a.keep = on;
  }
  function renderInsp() {
    const box = el.querySelector('#insp'); const it = cv.selected(); const f = fr();
    const onPitch = new Set(f.items.filter(i => i.kind === 'us').map(i => i.pid));
    const bench = S.players(T).filter(p => !onPitch.has(p.id));
    const benchHtml = `<div class="eyebrow" style="margin-top:4px">Not on the pitch · tap to bring on</div>${bench.length ? `<div class="chips">${bench.map(p => `<button class="chip" data-bench="${p.id}"><b>${esc(p.num)}</b> ${esc(p.short || p.name)}</button>`).join('')}</div>` : '<div class="small muted">Everyone is on.</div>'}`;
    if (!it) { box.innerHTML = `<div class="small muted">Tap a player, arrow or label to change it. Drag to move. Pick an arrow tool and drag on the pitch to draw.</div>${benchHtml}`; }
    else if (cv.selT === 'a') {
      const later = b.frames.length - 1 - fi;
      box.innerHTML = `<div class="h3">Arrow</div><div class="seg">${Object.entries(ARROWS).map(([k, a]) => `<button data-st="${k}" class="${it.style === k ? 'on' : ''}">${a.lab}</button>`).join('')}</div>
        <label class="check" id="keepArrow"><input type="checkbox" id="keepA" ${it.keep ? 'checked' : ''}> ${icon('lock', 'style="width:16px;height:16px"')} Keep on the next frames</label>
        <p class="tiny muted" style="margin:0">${it.keep ? `Locked: it stays in place on ${later ? 'the ' + (later === 1 ? 'next frame' : 'next ' + later + ' frames') + ' and on' : ''} any frame you add after this one, and doesn’t flash off when you play it through.` : 'Tick to keep this arrow in the same place on the frames after this one.'}</p>
        <button class="btn sm danger" data-act="rm">${icon('trash')}Remove arrow</button>`;
      box.querySelectorAll('[data-st]').forEach(x => x.onclick = () => { it.style = x.dataset.st; cv.o.changed(); cv.render(); renderInsp(); });
      box.querySelector('#keepA').onchange = e => { setKeep(it, e.target.checked); cv.o.changed(); cv.render(); renderFrames(); renderInsp(); };
    } else if (it.kind === 'us') {
      const p = S.get(it.pid);
      box.innerHTML = `<div class="row nowrap"><span class="badge-num">${esc(p ? p.num : '?')}</span><div class="grow"><div class="h3">${esc(p ? p.name : 'Unassigned')}</div><div class="tiny muted">${esc(p ? p.pos : it.role || '')}</div></div></div>
        <label class="field"><span>Swap for</span><select id="swap"><option value="">Choose a player</option>${S.players(T).filter(x => x.id !== it.pid).map(x => `<option value="${x.id}">${esc(x.num)} · ${esc(x.name)}${x.pos ? ` (${esc(x.pos)})` : ''}${onPitch.has(x.id) ? ' · on pitch' : ''}</option>`).join('')}</select></label>
        <p class="tiny muted" style="margin:0">Swapping changes every frame of this board. If they’re already on, the two swap places.</p>
        <button class="btn sm" data-act="rm">${icon('x')}Take off the pitch</button>${benchHtml}`;
      box.querySelector('#swap').onchange = e => {
        const nid = e.target.value; if (!nid) return; const oid = it.pid;
        // The same person in every frame: a board shows one team moving, so a swap applies to all of it.
        const oldKey = jobKey(it); const J = b.spJobs;
        b.frames.forEach(f2 => f2.items.forEach(x => { if (x.kind !== 'us') return; if (x.id === it.id || (oid && x.pid === oid)) x.pid = nid; else if (x.pid === nid) x.pid = oid; }));
        if (J) { const a = J[oldKey], c = J[nid]; if (a !== undefined) J[nid] = a; else delete J[nid]; if (c !== undefined && oid) J[oid] = c; else if (oldKey !== nid) delete J[oldKey]; }
        cv.o.changed(); cv.render(); renderInsp();
      };
    } else if (it.kind === 'opp' || it.kind === 'text') {
      box.innerHTML = `<div class="h3">${it.kind === 'opp' ? 'Opponent' : 'Label'}</div><label class="field"><span>${it.kind === 'opp' ? 'Number or role' : 'Text'}</span><input type="text" id="lab" value="${esc(it.label || '')}" maxlength="${it.kind === 'opp' ? 4 : 30}"></label><button class="btn sm danger" data-act="rm">${icon('trash')}Remove</button>`;
      const inp = box.querySelector('#lab'); inp.oninput = () => { it.label = inp.value; cv.render(); save(); };
      inp.onchange = () => cv.o.changed();
    } else {
      box.innerHTML = `<div class="h3">${esc(it.kind === 'ball' ? 'Ball' : it.kind[0].toUpperCase() + it.kind.slice(1))}</div><div class="small muted">Drag to move.</div><button class="btn sm danger" data-act="rm">${icon('trash')}Remove</button>`;
    }
    box.querySelectorAll('[data-bench]').forEach(x => x.onclick = () => {
      const f2 = fr(); const n = f2.items.filter(i => i.kind === 'us').length;
      if (n >= 11 && !confirm('There are already 11 on the pitch. Add another anyway?')) return;
      f2.items.push({ id: uid(), kind: 'us', pid: x.dataset.bench, x: PK.surface.bench[0] + (Math.random() - .5) * SURF.W * .15, y: PK.surface.bench[1] });
      cv.o.changed(); cv.render(); renderInsp();
    });
  }

  // Scroll so the whole pitch is on screen below the header (which stays stuck at the top), centred in
  // the space left if it fits. Done by hand: scrollIntoView on iPhone ignored the header and could leave
  // the pitch underneath it or off the top.
  function showWholePitch() {
    const hdr = document.getElementById('topbar'); const top = hdr ? hdr.offsetHeight : 0;
    const r = svg.getBoundingClientRect(), room = innerHeight - top;
    if (r.top >= top && r.bottom <= innerHeight) return;
    const off = r.height < room ? (room - r.height) / 2 : 0;
    window.scrollTo(0, Math.max(0, scrollY + r.top - top - off));
  }
  function play() {
    if (playing || b.frames.length < 2) { if (b.frames.length < 2) toast('Add a second frame to play it through'); return; }
    playing = true; let i = 0; const dur = 1100;
    // On a phone, bring the whole pitch into the middle of the screen before it plays.
    if (PHONE() && !fsOn) showWholePitch();
    const step = () => {
      if (i >= b.frames.length - 1) { playing = false; selectFrame(b.frames.length - 1); return; }
      const A = b.frames[i], B = b.frames[i + 1]; const t0 = performance.now();
      const tick = now => {
        const t = Math.min(1, (now - t0) / dur), e = t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
        const items = B.items.map(bi => { const ai = A.items.find(x => x.id === bi.id); return ai ? { ...bi, x: ai.x + (bi.x - ai.x) * e, y: ai.y + (bi.y - ai.y) * e } : bi; });
        // Arrows on both frames (locked ones) stay on screen; the rest swap over near the end.
        const both = new Set(A.arrows.filter(a => B.arrows.some(x => x.id === a.id)).map(a => a.id));
        cv.render({ items, arrows: t > .85 ? B.arrows : A.arrows.filter(a => both.has(a.id)) });
        if (t < 1) requestAnimationFrame(tick); else { i++; fi = i; renderFrames(); setTimeout(step, 600); }
      };
      requestAnimationFrame(tick);
    };
    fi = 0; cv.sel = null; cv.render(b.frames[0]); renderFrames(); setTimeout(step, 500);
  }

  actions(el, {
    saveTo: () => { save.flush(); saveBoardSketch(b, fi); },
    delSketch: async () => { if (await confirmSheet('Delete this sketch?', '')) { S.del(b.id); location.hash = '#/sketch'; } },
    undo: () => { if (!undo.length) return; const prev = JSON.parse(undo.pop()); const f = fr(); f.items = prev.items; f.arrows = prev.arrows; snap = JSON.stringify(f); cv.sel = null; save(); cv.render(); renderFrames(); renderInsp(); el.querySelector('#undoB').disabled = !undo.length; },
    play,
    fsOn: () => { fsOn = true; document.body.style.overflow = 'hidden'; document.body.classList.add('fsmode'); sizePitch(); cv.render(); },
    fsOff: () => { fsOn = false; document.body.style.overflow = ''; document.body.classList.remove('fsmode'); sizePitch(); cv.render(); },
    fsPrev: () => { if (fi > 0) selectFrame(fi - 1); },
    fsNext: () => { if (fi < b.frames.length - 1) selectFrame(fi + 1); },
    orient: () => { orient = O() === 'h' ? 'v' : 'h'; S.setMeta('boardOrient', orient); sizePitch(); cv.render(); },
    zoom: () => { cv.setZoom(!cv.zoom); el.querySelector('#zoomB').classList.toggle('on', cv.zoom); el.querySelector('#panB').style.display = cv.zoom ? 'inline-flex' : 'none'; },
    pan: a => { const [x, y] = a.split(',').map(Number); cv.pan(x * .4, y * .4); },
    rm: () => cv.remove(),
    addFrame: () => {
      const f = clone(fr()); f.id = uid(); f.name = SPB && ['Setup', 'Move', 'Finish'][b.frames.length] || 'Frame ' + (b.frames.length + 1); f.notes = '';
      const moved = followArrows(f, cv.o.scale());
      f.arrows = f.arrows.filter(a => a.keep);
      b.frames.splice(fi + 1, 0, f); S.put(b); selectFrame(fi + 1);
      toast(moved ? `New frame: ${moved} moved along the arrows. Drag anything to adjust.` : 'New frame: move players to show what happens next');
    },
    shape: () => shapeSheet(),
    frameMenu: () => frameMenu(),
    png: async () => { if (cv.zoom) { cv.setZoom(false); el.querySelector('#zoomB').classList.remove('on'); el.querySelector('#panB').style.display = 'none'; } try { const blob = await svgToPng(svg, 1400, surfaceBg(team)); await shareFile(blob, (b.name + ' - ' + (fr().name || 'frame')).replace(/[^\w\- ]+/g, '') + '.png', b.name); } catch (e) { toast('Could not make the image on this device'); } },
    print: () => printBoard(b),
    test: () => { save.flush(); testSheet(b); },
    share: () => shareSheet('board', b),
    dupBoard: () => { const c = clone(b); c.id = uid(); c.name = b.name + ' (copy)'; delete c.share; S.put(c); location.hash = '#/board/' + c.id; },
    delBoard: async () => { if (await confirmSheet('Delete this board?', 'Match plans that use it will lose it.')) { S.del(b.id); location.hash = '#/sketch'; } }
  });

  function frameMenu() {
    const s = sheet(`<div class="stack"><div class="h2">Frame ${fi + 1} of ${b.frames.length}</div>
      <button class="btn block" id="fmDup">${icon('dup')}Duplicate this frame</button>
      <button class="btn block" id="fmL" ${fi ? '' : 'disabled'}>Move earlier</button>
      <button class="btn block" id="fmR" ${fi < b.frames.length - 1 ? '' : 'disabled'}>Move later</button>
      <button class="btn block" id="fmKeepA">${icon('lock')}Keep all this frame’s arrows on the next frames</button>
      <button class="btn block" id="fmClrA">Clear arrows in this frame</button>
      <button class="btn block danger" id="fmDel" ${b.frames.length > 1 ? '' : 'disabled'}>${icon('trash')}Delete this frame</button>
      <button class="btn block" id="fmX">Close</button></div>`);
    const done = i => { S.put(b); closeSheet(); selectFrame(i); };
    s.querySelector('#fmDup').onclick = () => { const f = clone(fr()); f.id = uid(); f.name = (fr().name || 'Frame') + ' (copy)'; b.frames.splice(fi + 1, 0, f); done(fi + 1); };
    s.querySelector('#fmL').onclick = () => { const f = b.frames.splice(fi, 1)[0]; b.frames.splice(fi - 1, 0, f); done(fi - 1); };
    s.querySelector('#fmR').onclick = () => { const f = b.frames.splice(fi, 1)[0]; b.frames.splice(fi + 1, 0, f); done(fi + 1); };
    s.querySelector('#fmClrA').onclick = () => { fr().arrows = []; done(fi); };
    s.querySelector('#fmKeepA').onclick = () => { fr().arrows.forEach(a => setKeep(a, true)); done(fi); toast('Arrows locked: they stay in place on the next frames'); };
    s.querySelector('#fmDel').onclick = () => { b.frames.splice(fi, 1); done(Math.max(0, fi - 1)); };
    s.querySelector('#fmX').onclick = closeSheet;
  }

  function shapeSheet() {
    const t = S.get(T);
    const chip = (attr, f, on) => `<button class="btn sm ${on ? 'on' : ''}" ${attr}="${esc(f)}" style="min-width:76px">${esc(f.replace(' (6 + two 8s)', '').replace(' (block)', ' block'))}</button>`;
    const hasOpp = fr().items.some(i => i.kind === 'opp');
    // Futsal: a small picture of each shape, in two tabs (ours, theirs).
    const FUT = PK.id === 'futsal'; const { W: SW, L: SL } = SURF;
    const mini = (list, opp) => `<svg viewBox="${boardViewBox('v', team)}" style="width:52px;height:${Math.round(52 / aspect(team, 'v'))}px;flex:none;display:block;border-radius:4px;background:${surfaceBg(team)}" aria-hidden="true">${pitchFull(team)}${list.map(p => `<circle cx="${opp ? SW - p[1] : p[1]}" cy="${opp ? SL - p[2] : p[2]}" r="1.7" fill="${opp ? oppColour(team) : p[0] === 'GK' ? GK_COL : TEAM_COL}" stroke="#fff" stroke-width=".3"/>`).join('')}</svg>`;
    const SUB = { '3-1': 'Fixo, two alas, pivot', '4-0': 'Four across, no pivot', '2-2': 'Two back, two forward', '1-2-1': 'Diamond', '5 v 4 (power play)': 'Keeper plays out', '4 v 5 (defend)': 'Their keeper is out' };
    const card = (attr, f, list, opp, on) => `<button class="btn ${on ? 'on' : ''}" ${attr}="${esc(f)}" style="flex-direction:column;gap:6px;height:auto;min-height:150px;padding:8px 4px;white-space:normal">${mini(list, opp)}<b style="font-size:13px">${esc(f.replace(/ \(.*\)$/, ''))}</b><span class="tiny muted">${esc(SUB[f] || (f.match(/\((.*)\)$/) || [])[1] || '')}</span></button>`;
    const grid = h => `<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px" ${h}>`;
    const s = sheet(`<div class="stack"><div class="h2">Shapes</div>${FUT ? `<div class="seg" id="shTabs"><button data-tab="us" class="on">Ours</button><button data-tab="opp">Theirs</button></div>` : ''}
      <div class="stack tight" id="oppBox" ${FUT ? 'style="display:none"' : ''}><div class="label">Opponents: one tap puts all ${PK.players} on every frame</div>
        ${FUT ? `${grid('id="oppShapes"')}${Object.entries(PK.oppShapes).map(([f, l]) => card('data-opp', f, l, true, false)).join('')}</div>` : `<div class="row" style="gap:8px;flex-wrap:wrap" id="oppShapes">${Object.keys(PK.oppShapes).map(f => chip('data-opp', f, false)).join('')}</div>`}
        <div class="row" style="gap:8px"><label class="check small"><input type="checkbox" id="sOpos" checked> Show positions (CB, ST…) on them</label></div>
        ${hasOpp ? '<button class="btn sm danger" id="sOclr" style="align-self:flex-start">Take the opponents off</button>' : ''}</div>
      <div class="stack tight" id="usBox" style="${FUT ? '' : 'border-top:1px solid var(--line);padding-top:12px'}"><div class="label">Our team</div>
        ${FUT ? `${grid('id="usShapes"')}${Object.entries(PK.systems).map(([f, l]) => card('data-us', f, l, false, f === t.formation)).join('')}</div>` : `<div class="row" style="gap:8px;flex-wrap:wrap" id="usShapes">${Object.keys(PK.systems).map(f => chip('data-us', f, f === t.formation)).join('')}</div>`}
        <p class="tiny muted" style="margin:0">Keeps the same players on the pitch where it can and moves them into position. Arrows and the ball stay.</p></div>
      <p class="tiny muted" style="margin:0">Opponents go on every frame. Our team’s shape changes this frame only. Put the shapes on first, then use <b>Next frame</b> to show the movement.</p>
      <button class="btn" id="sX">Close</button></div>`);
    s.querySelectorAll('#shTabs [data-tab]').forEach(tb => tb.onclick = () => { s.querySelectorAll('#shTabs button').forEach(x => x.classList.toggle('on', x === tb)); s.querySelector('#usBox').style.display = tb.dataset.tab === 'us' ? '' : 'none'; s.querySelector('#oppBox').style.display = tb.dataset.tab === 'opp' ? '' : 'none'; });
    s.querySelectorAll('[data-us]').forEach(btn => btn.onclick = () => {
      const f = fr(); const cur = f.items.filter(i => i.kind === 'us').map(i => i.pid).filter(Boolean);
      const xi = autoXI(T, btn.dataset.us, cur.length >= PK.players ? cur : null);
      f.items = f.items.filter(i => i.kind !== 'us').concat(xi); cv.o.changed(); cv.render(); closeSheet(); renderInsp();
    });
    s.querySelectorAll('[data-opp]').forEach(btn => btn.onclick = () => { const pos = s.querySelector('#sOpos').checked; closeSheet(); setOppAll(btn.dataset.opp, pos); });
    s.querySelector('#sOclr')?.addEventListener('click', () => { closeSheet(); setOppAll(''); });
    s.querySelector('#sX').onclick = closeSheet;
  }

  const onResize = debounce(() => { if (svg.isConnected && orient === 'auto') { sizePitch(); cv.render(); } }, 150);
  window.addEventListener('resize', onResize);
  sizePitch(); cv.render(); renderFrames(); frameFields(); renderInsp();
  return () => { save.flush(); window.removeEventListener('resize', onResize); if (fsOn) { document.body.style.overflow = ''; document.body.classList.remove('fsmode'); } };
}
