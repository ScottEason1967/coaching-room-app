// Tactics board: free movement, frames you can play through, arrows, opposition, set pieces.
import * as S from '../store.js';
import { PHASES, phaseKeys } from '../store.js';
import { esc, icon, uid, clone, actions, sheet, closeSheet, confirmSheet, toast, debounce, shareFile, fmtAgo } from '../util.js';
import { Canvas, boardItem, pitchFull, frameSvg, boardViewBox, ARROWS, svgToPng, surfaceBg, oppColour, arrowColour, TEAM_COL, GK_COL } from '../pitch.js';
import { pack, aspect, rotH } from '../sports/index.js';
import { printBoard } from '../print.js';
import { testSheet } from './test.js';
import { stylesFor, reactFrame, reactReady } from '../tester.js';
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
// player (or ball) within a token's reach of where the arrow starts; a shot takes the ball to its end, like a pass (into the goal if it
// is drawn there). Locked arrows (keep) are left alone,
// and nothing moves twice. Returns a short description of what moved, or '' if nothing did.
export function followArrows(f, sc, out) {
  const PEOPLE = ['us', 'opp', 'att', 'def', 'gk', 'neu', 'coach'];
  const reach = 1.8 * (sc || 1), done = new Set(); let players = 0, ball = false;
  const near = (x, y, ok) => { let best = null; (f.items || []).forEach(it => { if (done.has(it.id) || !ok(it)) return; const d = Math.hypot(it.x - x, it.y - y); if (d <= reach && (!best || d < best.d)) best = { it, d }; }); return best && best.it; };
  (f.arrows || []).filter(a => !a.keep).forEach(a => {
    const dx = a.x2 - a.x1, dy = a.y2 - a.y1;
    const go = it => { it.x = +(it.x + dx).toFixed(2); it.y = +(it.y + dy).toFixed(2); done.add(it.id); };
    if (a.style === 'pass' || a.style === 'shot') { const bl = near(a.x1, a.y1, it => it.kind === 'ball'); if (bl) { bl.x = a.x2; bl.y = a.y2; done.add(bl.id); ball = true; } return; }
    const p = near(a.x1, a.y1, it => PEOPLE.includes(it.kind)); if (!p) return;
    if (a.style === 'dribble') { const bl = near(p.x, p.y, it => it.kind === 'ball'); if (bl) { go(bl); ball = true; } }
    go(p); players++;
  });
  if (out) out.moved = done;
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

// One bottom toolbar: Move, the arrow tools and Add. Everything else you can put on the pitch (opponent, ball,
// keeper, cone, mannequin, label, players on the bench) sits under Add.
const TOOLS = [['select', 'Move'], ['arrow:pass', 'Pass'], ['arrow:run', 'Run'], ['arrow:dribble', 'Dribble'], ['arrow:press', 'Press'], ['arrow:shot', 'Shoot']];
const SVGI = (d, w = 22) => `<svg width="${w}" height="${w}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const I_UNDO = SVGI('<path d="M9 14L4 9l5-5"/><path d="M4 9h10a6 6 0 010 12h-3"/>', 20), I_REDO = SVGI('<path d="M15 14l5-5-5-5"/><path d="M20 9H10a6 6 0 000 12h3"/>', 20);
const I_PLAY = '<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 4l13 8-13 8z"/></svg>';
const I_LOCK = SVGI('<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 018 0v4"/>', 18), I_BIN = SVGI('<path d="M4 7h16"/><path d="M9 7V4h6v3"/><path d="M6 7l1 13h10l1-13"/>', 18);
const toolIcon = (k) => {
  if (k.startsWith('arrow:')) { const a = ARROWS[k.slice(6)]; return `<svg viewBox="0 0 24 24" aria-hidden="true"><line x1="4" y1="18" x2="18" y2="6" stroke="${a.c}" stroke-width="${a.w > .6 ? 3.4 : 2.4}" stroke-dasharray="${a.d ? a.d.split(' ').map(n => n * 3).join(' ') : ''}" stroke-linecap="round"/><path d="M19 5l-6 1 5 5z" fill="${a.c}"/></svg>`; }
  if (k === 'add') return SVGI('<circle cx="12" cy="12" r="9"/><path d="M12 8v8M8 12h8"/>');
  return icon('hand');
};
const ADD_KINDS = [['opp', 'Opponent'], ['ball', 'Ball'], ['gk', 'Keeper'], ['cone', 'Cone'], ['mannequin', 'Mannequin'], ['text', 'Label']];
const addIcon = k => {
  if (k === 'opp') return '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8" fill="#D63B3B" stroke="#fff" stroke-width="1.5"/></svg>';
  if (k === 'gk') return '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8" fill="#2FB67A" stroke="#fff" stroke-width="1.5"/></svg>';
  if (k === 'ball') return '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="7" fill="#fff" stroke="#111" stroke-width="1.5"/><circle cx="12" cy="12" r="2.4" fill="#111"/></svg>';
  if (k === 'text') return '<svg viewBox="0 0 24 24" aria-hidden="true"><text x="12" y="17" text-anchor="middle" font-size="15" font-weight="700" fill="currentColor">Aa</text></svg>';
  if (k === 'cone') return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4l6 14H6z" fill="#FF7A00"/><rect x="4" y="18" width="16" height="2.5" fill="#FF7A00"/></svg>';
  return '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="9" width="16" height="6" rx="3" fill="#444"/><circle cx="12" cy="12" r="3.5" fill="#777" stroke="#fff"/></svg>';
};
const TOOLBAR = () => `<nav class="toolrail edtools" id="toolbar" aria-label="Board tools">${TOOLS.map(([k, l]) => `<button class="tool" data-tool="${k}" aria-label="${l}">${toolIcon(k)}<span>${l}</span></button>`).join('')}<button class="tool" data-act="addSheet" id="addB" aria-label="Add to the pitch">${toolIcon('add')}<span>Add</span></button></nav>`;
// The bar that opens beside whatever is tapped (#selbar) lives in the host, next to the pitch, so it can move out of the way.
const PITCHHOST = '<div class="pitchhost" id="pitchhost"><div class="pitchwrap" style="display:flex;justify-content:center;background:transparent"><svg class="pitch" id="pitch" role="img" aria-label="Tactics board"></svg></div><div class="selbar" id="selbar" role="toolbar" aria-label="Change what you tapped" hidden></div></div>';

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
  // Undo and Redo cover the whole board (every frame, and the routine jobs), so a swap, a new frame or a shape is one step back.
  let playing = false; const undo = [], redo = []; const pinned = new Set();   // pinned: players locked in place for this visit (not saved)
  const boardSnap = () => JSON.stringify({ frames: b.frames, fi, jobs: b.spJobs || null });
  let snap = boardSnap();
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
    <div class="split wide-right" style="align-items:start">
      <div class="stack tight">
        <div class="edtop" id="edtop"><button class="edb" data-act="undo" id="undoB" disabled aria-label="Undo">${I_UNDO}<span>Undo</span></button><button class="edb" data-act="redo" id="redoB" disabled aria-label="Redo">${I_REDO}<span>Redo</span></button><button class="edb pri" data-act="play" id="playB" aria-label="Play">${I_PLAY}<span>Play</span></button><span class="grow"></span>
          ${PK.testIt ? `<button class="edb" data-act="test" id="testB">${icon('analysis')}<span>Test it</span></button>` : ''}</div>
        <div class="fchips" id="fchips"></div>
        ${LONG ? `<div class="pitchrow" id="pitchrow"><div class="fsbar"><button class="btn sm" data-act="fsOff">Done</button><span class="fsttl">${esc(b.name)}</span><button class="btn icon sm" data-act="fsPrev" aria-label="Previous frame">‹</button><span id="fsCount" class="fscount"></span><button class="btn icon sm" data-act="fsNext" aria-label="Next frame">›</button></div>${PITCHHOST}${TOOLBAR()}</div>` : PITCHHOST + TOOLBAR()}
        <label class="row nowrap" style="gap:10px;align-items:center" id="oppRow"><span class="small" style="white-space:nowrap;font-weight:600">Opposition</span>
          <select id="oppSel" style="flex:1;min-width:0"></select></label>
        <div class="row" style="gap:8px">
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
  const bar = el.querySelector('#selbar');
  const hideBar = () => { bar.hidden = true; };
  const sizePitch = () => {
    const h = O() === 'h';
    const ar = aspect(team, h ? 'h' : 'v');
    svg.style.aspectRatio = String(ar);
    const pr = el.querySelector('#pitchrow'); if (pr) pr.classList.toggle('fs', fsOn);
    svg.style.width = fsOn ? `min(100%, calc((100dvh - 128px - env(safe-area-inset-top, 0px) - env(safe-area-inset-bottom, 0px)) * ${ar}))` : `min(100%, calc((100dvh - ${PHONE() ? (LONG ? 310 : 350) : 260}px) * ${ar}))`;
    el.querySelector('#oLab').textContent = h ? 'Upright' : 'Sideways';
    const fc = el.querySelector('#fsCount'); if (fc) fc.textContent = (fi + 1) + '/' + b.frames.length;
  };
  let pm = S.playerMap(T);
  const cv = new Canvas(svg, {
    model: () => fr(), size: () => [SURF.W, SURF.L], bg: () => pitchFull(team), scale: () => SURF.sc,
    viewBox: () => boardViewBox(O(), team), orient: O, rot: () => rotH(team),
    drawItem: (it, sc) => boardItem(it, sc, pm, team), sport: () => team,
    newItem: (kind, x, y) => {
      // 'us:<id>' puts a squad player from the bench on the pitch where you tapped.
      if (kind.startsWith('us:')) { setTimeout(() => setTool('select'), 0); return { id: uid(), kind: 'us', pid: kind.slice(3), x, y }; }
      const it = { id: uid(), kind, x, y };
      if (kind === 'opp') it.label = String(fr().items.filter(i => i.kind === 'opp').length + 1);
      if (kind === 'text') it.label = 'Label';
      if (kind === 'gk') it.label = 'GK';
      if (kind === 'ball') { fr().items = fr().items.filter(i => i.kind !== 'ball'); it.id = 'b'; }
      if (kind === 'opp' || kind === 'text' || kind === 'ball' || kind === 'gk') setTimeout(() => setTool('select'), 0);
      return it;
    },
    changed: () => commit(),
    onSelect: () => { renderInsp(); placeBar(); },
    dragging: on => { dragOn = on; if (on) hideBar(); else placeBar(); },
    pinned: id => pinned.has(id),
    ghosts: () => ghosts(),
    locked: () => playing
  });
  let dragOn = false;
  const syncUR = () => { el.querySelector('#undoB').disabled = !undo.length; el.querySelector('#redoB').disabled = !redo.length; };
  function commit() { undo.push(snap); if (undo.length > 40) undo.shift(); redo.length = 0; snap = boardSnap(); syncUR(); save(); renderFrames(); }
  // Where players and the ball were on the frame before, for the faint rings (only those that have moved).
  function ghosts() {
    if (playing || fi < 1) return [];
    const prev = b.frames[fi - 1]; if (!prev) return []; const out = [];
    fr().items.forEach(it => { const p = prev.items.find(x => x.id === it.id); if (p && p.kind !== 'text' && p.kind !== 'zone' && Math.hypot(p.x - it.x, p.y - it.y) > .6 && (isPerson(p) || p.kind === 'ball')) out.push({ x: p.x, y: p.y, ball: p.kind === 'ball' }); });
    return out;
  }
  const isPerson = it => ['us', 'opp', 'att', 'def', 'gk', 'neu', 'coach'].includes(it.kind);
  const setTool = k => { cv.mode = k; el.querySelectorAll('[data-tool]').forEach(x => x.classList.toggle('on', x.dataset.tool === k)); const ab = el.querySelector('#addB'); if (ab) ab.classList.toggle('on', k.startsWith('add:')); if (cv.sel && k !== 'select') { cv.sel = null; cv.render(); renderInsp(); } placeBar(); };
  el.querySelectorAll('[data-tool]').forEach(x => x.onclick = () => setTool(x.dataset.tool));
  setTool('select');

  function renderFrames() {
    el.querySelector('#frames').innerHTML = b.frames.map((f, i) => `<button class="frame ${i === fi ? 'on' : ''}" data-f="${i}">${frameSvg(f, pm, { orient: 'h', sport: team })}<span>${i + 1}. ${esc(f.name || 'Frame')}</span></button>`).join('')
      + `<button class="frame" data-act="addFrame" style="align-items:center;justify-content:center;min-height:120px">${icon('plus', 'style="width:22px;height:22px"')}<span>Next frame</span></button>`;
    el.querySelectorAll('[data-f]').forEach(x => x.onclick = () => selectFrame(+x.dataset.f));
    el.querySelector('#fchips').innerHTML = b.frames.map((f, i) => `<button class="fchip ${i === fi ? 'on' : ''}" data-fc="${i}" aria-label="Frame ${i + 1}${f.name ? ': ' + esc(f.name) : ''}">${i + 1}</button>`).join('') + `<button class="fchip nxt" data-act="nextFrame" id="nextB">+ Next frame</button>`;
    el.querySelectorAll('[data-fc]').forEach(x => x.onclick = () => selectFrame(+x.dataset.fc));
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

  function selectFrame(i, keepUndo) {
    fi = i; S.setMeta('frame:' + id, i); cv.sel = null;
    if (!keepUndo) { undo.length = 0; redo.length = 0; }
    snap = boardSnap(); syncUR(); cv.render(); renderFrames(); frameFields(); renderInsp();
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
  // Swapping changes the same person in every frame: a board shows one team moving, so a swap applies to all of it.
  function doSwap(it, nid) {
    if (!nid) return; const oid = it.pid;
    const oldKey = jobKey(it); const J = b.spJobs;
    b.frames.forEach(f2 => f2.items.forEach(x => { if (x.kind !== 'us') return; if (x.id === it.id || (oid && x.pid === oid)) x.pid = nid; else if (x.pid === nid) x.pid = oid; }));
    if (J) { const a = J[oldKey], c = J[nid]; if (a !== undefined) J[nid] = a; else delete J[nid]; if (c !== undefined && oid) J[oid] = c; else if (oldKey !== nid) delete J[oldKey]; }
    cv.o.changed(); cv.render(); renderInsp();
  }
  function renderInsp(box = el.querySelector('#insp'), onDone) {
    const it = cv.selected(); const f = fr();
    const onPitch = new Set(f.items.filter(i => i.kind === 'us').map(i => i.pid));
    const bench = S.players(T).filter(p => !onPitch.has(p.id));
    const benchHtml = `<div class="eyebrow" style="margin-top:4px">Not on the pitch · tap to bring on</div>${bench.length ? `<div class="chips">${bench.map(p => `<button class="chip" data-bench="${p.id}"><b>${esc(p.num)}</b> ${esc(p.short || p.name)}</button>`).join('')}</div>` : '<div class="small muted">Everyone is on.</div>'}`;
    if (!it) { box.innerHTML = `<div class="small muted">Tap a player, arrow or label to change it. Drag to move. Pick an arrow tool and drag on the pitch to draw. <b>Add</b> puts an opponent, the ball or kit on.</div>${benchHtml}`; }
    else if (cv.selT === 'a') {
      const later = b.frames.length - 1 - fi;
      box.innerHTML = `<div class="h3">Arrow</div><div class="seg">${Object.entries(ARROWS).map(([k, a]) => `<button data-st="${k}" class="${it.style === k ? 'on' : ''}">${a.lab}</button>`).join('')}</div>
        <label class="check" id="keepArrow"><input type="checkbox" id="keepA" ${it.keep ? 'checked' : ''}> ${icon('lock', 'style="width:16px;height:16px"')} Keep on the next frames</label>
        <p class="tiny muted" style="margin:0">${it.keep ? `Locked: it stays in place on ${later ? 'the ' + (later === 1 ? 'next frame' : 'next ' + later + ' frames') + ' and on' : ''} any frame you add after this one, and doesn’t flash off when you play it through.` : 'Tick to keep this arrow in the same place on the frames after this one.'}</p>
        <button class="btn sm danger" data-act="rm">${icon('trash')}Remove arrow</button>`;
      box.querySelectorAll('[data-st]').forEach(x => x.onclick = () => setArrowStyle(it, x.dataset.st));
      box.querySelector('#keepA').onchange = e => toggleKeep(it, e.target.checked);
    } else if (it.kind === 'us') {
      const p = S.get(it.pid);
      box.innerHTML = `<div class="row nowrap"><span class="badge-num">${esc(p ? p.num : '?')}</span><div class="grow"><div class="h3">${esc(p ? p.name : 'Unassigned')}</div><div class="tiny muted">${esc(p ? p.pos : it.role || '')}</div></div></div>
        <label class="field"><span>Swap for</span><select id="swap"><option value="">Choose a player</option>${S.players(T).filter(x => x.id !== it.pid).map(x => `<option value="${x.id}">${esc(x.num)} · ${esc(x.name)}${x.pos ? ` (${esc(x.pos)})` : ''}${onPitch.has(x.id) ? ' · on pitch' : ''}</option>`).join('')}</select></label>
        <p class="tiny muted" style="margin:0">Swapping changes every frame of this board. If they’re already on, the two swap places.</p>
        <button class="btn sm" data-act="rm">${icon('x')}Take off the pitch</button>${benchHtml}`;
      box.querySelector('#swap').onchange = e => { doSwap(it, e.target.value); if (onDone) onDone(); };
    } else if (it.kind === 'opp' || it.kind === 'text') {
      box.innerHTML = `<div class="h3">${it.kind === 'opp' ? 'Opponent' : 'Label'}</div><label class="field"><span>${it.kind === 'opp' ? 'Number or role' : 'Text'}</span><input type="text" id="lab" value="${esc(it.label || '')}" maxlength="${it.kind === 'opp' ? 4 : 30}"></label><button class="btn sm danger" data-act="rm">${icon('trash')}Remove</button>`;
      const inp = box.querySelector('#lab'); inp.oninput = () => { it.label = inp.value; cv.render(); save(); };
      inp.onchange = () => cv.o.changed();
    } else {
      box.innerHTML = `<div class="h3">${esc(it.kind === 'ball' ? 'Ball' : it.kind === 'gk' ? 'Keeper' : it.kind[0].toUpperCase() + it.kind.slice(1))}</div><div class="small muted">Drag to move.</div><button class="btn sm danger" data-act="rm">${icon('trash')}Remove</button>`;
    }
    box.querySelectorAll('[data-bench]').forEach(x => x.onclick = () => {
      const f2 = fr(); const n = f2.items.filter(i => i.kind === 'us').length;
      if (n >= 11 && !confirm('There are already 11 on the pitch. Add another anyway?')) return;
      f2.items.push({ id: uid(), kind: 'us', pid: x.dataset.bench, x: PK.surface.bench[0] + (Math.random() - .5) * SURF.W * .15, y: PK.surface.bench[1] });
      cv.o.changed(); cv.render(); renderInsp(); if (onDone) onDone();
    });
    if (box !== el.querySelector('#insp')) box.querySelectorAll('[data-act="rm"]').forEach(x => x.onclick = () => { cv.remove(); if (onDone) onDone(); });
  }
  const setArrowStyle = (a, st) => { a.style = st; cv.o.changed(); cv.render(); renderInsp(); placeBar(); };
  const toggleKeep = (a, on) => { setKeep(a, on); cv.o.changed(); cv.render(); renderFrames(); renderInsp(); placeBar(); };

  // ---- The bar that opens beside what you tapped. It sits next to the item, never on it and, where it can, not on other
  // players either; near an edge it flips above, below or to the other side, and it always stays on screen.
  function barHtml(it) {
    const b1 = (act, inner, label, extra = '') => `<button type="button" data-bar="${act}" aria-label="${esc(label)}" ${extra}>${inner}</button>`;
    const del = b1('del', `${I_BIN}<span>Delete</span>`, 'Delete', 'class="del"');
    if (cv.selT === 'a') return Object.entries(ARROWS).map(([k, a]) => b1('st', `<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><line x1="4" y1="18" x2="16" y2="8" stroke="${arrowColour(k, team)}" stroke-width="${a.w > .6 ? 3.6 : 2.6}" stroke-dasharray="${a.d ? a.d.split(' ').map(n => n * 3).join(' ') : ''}" stroke-linecap="round"/><path d="M19 5l-7 1.5 5.5 5.5z" fill="${arrowColour(k, team)}"/></svg>`, a.lab, `data-st="${k}" aria-pressed="${it.style === k}" class="${it.style === k ? 'on' : ''}" title="${a.lab}"`)).join('')
      + b1('keep', I_LOCK, it.keep ? 'Unlock: stop keeping this arrow on the next frames' : 'Lock: keep this arrow on the next frames', `aria-pressed="${!!it.keep}" class="${it.keep ? 'on' : ''}"`) + del;
    if (it.kind === 'us') { const p = S.get(it.pid); return b1('swap', p ? `${esc(p.num)} · ${esc((p.short || p.name || '').slice(0, 12))} ▾` : `${esc((it.role || 'Player').slice(0, 12))} · who? ▾`, 'Swap who this is', 'class="who"') + b1('details', 'Details', 'Details') + b1('lock', I_LOCK, pinned.has(it.id) ? 'Unlock this player so they can be dragged' : 'Lock this player in place', `aria-pressed="${pinned.has(it.id)}" class="${pinned.has(it.id) ? 'on' : ''}"`) + del; }
    if (it.kind === 'opp') return b1('details', 'Details', 'Details') + b1('lock', I_LOCK, pinned.has(it.id) ? 'Unlock' : 'Lock in place', `aria-pressed="${pinned.has(it.id)}" class="${pinned.has(it.id) ? 'on' : ''}"`) + del;
    if (it.kind === 'text') return b1('details', 'Details', 'Details') + del;
    return del;
  }
  // The selected thing's shape on screen, relative to the host: a circle for a token, a line for an arrow.
  function geom() {
    const it = cv.selected(); const g = svg.querySelector('#cg'); if (!it || !g) return null;
    const m = g.getScreenCTM(); if (!m) return null; const H = el.querySelector('#pitchhost').getBoundingClientRect(); const k = Math.hypot(m.a, m.b);
    const P = (x, y) => { const q = svg.createSVGPoint(); q.x = x; q.y = y; const r = q.matrixTransform(m); return [r.x - H.left, r.y - H.top]; };
    if (cv.selT === 'a') { const a = P(it.x1, it.y1), c = P(it.x2, it.y2); return { seg: [a, c], r: 8 }; }
    const c = P(it.x, it.y); return { c, r: Math.max(1.5 * SURF.sc * k, 22) };
  }
  function placeBar() {
    if (dragOn || playing || cv.mode !== 'select' || !cv.sel) { hideBar(); return; }
    const it = cv.selected(); const gm = it && geom(); if (!gm) { hideBar(); return; }
    { const H0 = el.querySelector('#pitchhost').getBoundingClientRect(); const c0 = gm.c || gm.seg[0]; if (c0[0] < -30 || c0[1] < -30 || c0[0] > H0.width + 30 || c0[1] > H0.height + 30) { hideBar(); return; } }   // zoomed in and it is out of view
    bar.innerHTML = barHtml(it); bar.hidden = false; bar.style.visibility = 'hidden'; bar.style.left = '0px'; bar.style.top = '0px';
    const bw = bar.offsetWidth, bh = bar.offsetHeight; const host = el.querySelector('#pitchhost'); const H = host.getBoundingClientRect();
    // Room on screen (host coordinates): under the sticky header, above the toolbar, inside the window.
    const hdr = document.getElementById('topbar'); const tbEl = el.querySelector('#toolbar');
    const top = Math.max(0, hdr ? hdr.getBoundingClientRect().bottom : 0) + 4, bot = Math.min(innerHeight, tbEl ? tbEl.getBoundingClientRect().top : innerHeight) - 4;
    const R = { l: 6 - H.left, r: innerWidth - 6 - H.left, t: top - H.top, b: bot - H.top };
    const clampR = (l, t) => [Math.max(R.l, Math.min(R.r - bw, l)), Math.max(R.t, Math.min(R.b - bh, t))];
    const hitsSel = (l, t) => { const pad = 6; if (gm.seg) { const [A, C] = gm.seg; for (let i = 0; i <= 30; i++) { const x = A[0] + (C[0] - A[0]) * i / 30, y = A[1] + (C[1] - A[1]) * i / 30; if (x > l - pad - gm.r * .4 && x < l + bw + pad + gm.r * .4 && y > t - pad - gm.r * .4 && y < t + bh + pad + gm.r * .4) return true; } return false; }
      const dx = Math.max(l - gm.c[0], 0, gm.c[0] - (l + bw)), dy = Math.max(t - gm.c[1], 0, gm.c[1] - (t + bh)); return Math.hypot(dx, dy) < gm.r + pad; };
    // Every other item's touch circle (the same size the canvas uses to decide a tap: 1.5, 0.75 or 1.1 tokens, at least 22 px).
    const others = []; const gg = svg.querySelector('#cg'); const mm = gg.getScreenCTM(); const k = Math.hypot(mm.a, mm.b);
    cv.m.items.forEach(o => { if (o.id === cv.sel || o.zone || o.kind === 'zone') return; const q = svg.createSVGPoint(); q.x = o.x; q.y = o.y; const r = q.matrixTransform(mm);
      const big = isPerson(o); others.push([r.x - H.left, r.y - H.top, Math.max((big ? 1.5 : o.kind === 'ball' ? .75 : 1.1) * SURF.sc * k, 22)]); });
    const hits = (l, t) => { let c = 0, m = 0; others.forEach(([x, y, r]) => { const dx = Math.max(l - x, 0, x - (l + bw)), dy = Math.max(t - y, 0, y - (t + bh)); if (Math.hypot(dx, dy) < r) c++; if (x >= l && x <= l + bw && y >= t && y <= t + bh) m++; }); return [c, m]; };
    const gap = 8; const cand = [];
    const anchors = gm.seg ? [gm.seg[0], gm.seg[1], [(gm.seg[0][0] + gm.seg[1][0]) / 2, (gm.seg[0][1] + gm.seg[1][1]) / 2]] : [gm.c];
    // Above, below, right and left of the item, then the same spots shifted along the edge, then further out.
    anchors.forEach(([x, y]) => { const r = gm.seg ? 6 : gm.r;
      for (let j = 0; j < 6; j++) { const e = j * 18;
        for (let sh = -4; sh <= 4; sh++) { const dx = sh * bw / 4, dy = sh * bh * .6;
          cand.push([x - bw / 2 + dx, y + r + gap + e], [x - bw / 2 + dx, y - r - gap - bh - e], [x + r + gap + e, y - bh / 2 + dy], [x - r - gap - bw - e, y - bh / 2 + dy]); } } });
    let best = null;
    cand.forEach(([l0, t0], i) => { const [l, t] = clampR(l0, t0); if (hitsSel(l, t)) return;
      const [c, m] = hits(l, t); const inside = l >= 0 && t >= 0 && l + bw <= H.width && t + bh <= H.height;
      const sc2 = m * 1000 + c * 20 + (inside ? 0 : 4) + Math.hypot(l - l0, t - t0) / 40 + i * .0005 + Math.hypot(l + bw / 2 - anchors[0][0], t + bh / 2 - anchors[0][1]) / 200;
      if (!best || sc2 < best.s) best = { l, t, s: sc2, c, m }; });
    if (!best) { const [l, t] = clampR(gm.seg ? gm.seg[0][0] - bw / 2 : gm.c[0] - bw / 2, gm.seg ? Math.min(gm.seg[0][1], gm.seg[1][1]) - gap - bh : gm.c[1] - gm.r - gap - bh); best = { l, t }; }
    bar.style.left = Math.round(best.l) + 'px'; bar.style.top = Math.round(best.t) + 'px'; bar.style.visibility = ''; bar.dataset.covers = best.c == null ? '' : best.c + ',' + best.m;   // touch circles and item centres under the bar
    bar.querySelectorAll('[data-bar]').forEach(x => x.onclick = () => barAct(x.dataset.bar, x));
  }
  const placeBarSoon = debounce(placeBar, 60);
  function barAct(a, x) {
    const it = cv.selected(); if (!it) return;
    if (a === 'del') { cv.remove(); return; }
    if (a === 'st') return setArrowStyle(it, x.dataset.st);
    if (a === 'keep') return toggleKeep(it, !it.keep);
    if (a === 'lock') { pinned.has(it.id) ? pinned.delete(it.id) : pinned.add(it.id); toast(pinned.has(it.id) ? 'Locked: it stays put until you unlock it' : 'Unlocked'); return placeBar(); }
    if (a === 'swap') return swapSheet(it);
    if (a === 'details') { const s2 = sheet('<div class="stack" id="detSheet"><div class="stack tight" id="detBox"></div><button class="btn" id="detX">Close</button></div>'); renderInsp(s2.querySelector('#detBox'), closeSheet); s2.querySelector('#detX').onclick = closeSheet; }
  }
  // Swap who a player is: the squad as big tap targets, those already on the pitch marked.
  function swapSheet(it) {
    const onPitch = new Set(fr().items.filter(i => i.kind === 'us').map(i => i.pid));
    const s2 = sheet(`<div class="stack"><div class="h2">Who is this?</div><div class="stack tight" id="swapList">${S.players(T).map(x => `<button class="btn block ${x.id === it.pid ? 'on' : ''}" data-swap="${x.id}" style="justify-content:flex-start;gap:10px;min-height:48px"><b style="min-width:26px">${esc(x.num)}</b><span class="grow" style="text-align:left">${esc(x.name)}${x.pos ? ` (${esc(x.pos)})` : ''}</span>${onPitch.has(x.id) && x.id !== it.pid ? '<span class="tiny muted">on pitch</span>' : ''}</button>`).join('')}</div>
      <p class="tiny muted" style="margin:0">Changes every frame of this board. If they are already on, the two swap places.</p><button class="btn" id="swX">Close</button></div>`);
    s2.querySelectorAll('[data-swap]').forEach(btn => btn.onclick = () => { closeSheet(); if (btn.dataset.swap !== it.pid) doSwap(it, btn.dataset.swap); });
    s2.querySelector('#swX').onclick = closeSheet;
  }
  // Add: pick one, then tap the pitch. Players who are not on the pitch are here too.
  function addSheet() {
    const onPitch = new Set(fr().items.filter(i => i.kind === 'us').map(i => i.pid)); const bench = S.players(T).filter(p => !onPitch.has(p.id));
    const s2 = sheet(`<div class="stack" id="addSheet"><div class="h2">Add to the pitch</div><div class="small muted" style="margin-top:-6px">Pick one, then tap the pitch where it goes.</div>
      <div class="addgrid">${ADD_KINDS.map(([k, l]) => `<button type="button" class="addopt" data-add="${k}"><span class="addic">${addIcon(k)}</span><span>${l}</span></button>`).join('')}</div>
      <div class="eyebrow">Players not on the pitch</div>${bench.length ? `<div class="chips">${bench.map(p => `<button type="button" class="chip" data-addp="${p.id}" style="min-height:44px"><b>${esc(p.num)}</b> ${esc(p.short || p.name)}</button>`).join('')}</div>` : '<div class="small muted">Everyone is on.</div>'}
      <button class="btn" id="adX">Close</button></div>`);
    const pick = (mode, msg) => { closeSheet(); setTool(mode); toast(msg); };
    s2.querySelectorAll('[data-add]').forEach(x => x.onclick = () => pick('add:' + x.dataset.add, 'Tap the pitch to place it' + (['cone', 'mannequin'].includes(x.dataset.add) ? '. Tap Move when you are done' : '')));
    s2.querySelectorAll('[data-addp]').forEach(x => x.onclick = () => pick('add:us:' + x.dataset.addp, 'Tap the pitch to put them on'));
    s2.querySelector('#adX').onclick = closeSheet;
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

  // Back to a saved copy of the whole board. Names, phases and notes typed since stay as they are.
  function restore(str) {
    const o = JSON.parse(str); const now = new Map(b.frames.map(f => [f.id, f]));
    o.frames.forEach(f => { const c = now.get(f.id); if (c) { f.name = c.name; f.notes = c.notes; f.phase = c.phase; } });
    b.frames = o.frames; if (o.jobs) b.spJobs = o.jobs; fi = Math.max(0, Math.min(o.fi, b.frames.length - 1));
    snap = str; S.setMeta('frame:' + id, fi); cv.sel = null; syncUR(); save(); top();
    cv.render(); renderFrames(); frameFields(); renderInsp(); const fc = el.querySelector('#fsCount'); if (fc) fc.textContent = (fi + 1) + '/' + b.frames.length;
  }
  // A new frame after this one. `how`: follow (our players follow the arrows), react (their players react in this style), or neither (a blank copy).
  function addFrame(how = {}) {
    const f = clone(fr()); f.id = uid(); f.name = SPB && ['Setup', 'Move', 'Finish'][b.frames.length] || 'Frame ' + (b.frames.length + 1); f.notes = '';
    const out = {}; const moved = how.follow ? followArrows(f, cv.o.scale(), out) : '';
    let reacted = 0;
    if (how.react) reactFrame(f, team, how.react, 'sharp', pm).forEach(m => { const it = f.items.find(i => i.id === m.id); if (it && !(out.moved && out.moved.has(it.id))) { it.x = m.x; it.y = m.y; reacted++; } });
    f.arrows = f.arrows.filter(a => a.keep);
    b.frames.splice(fi + 1, 0, f); fi++; S.setMeta('frame:' + id, fi); commit(); S.put(b);
    cv.sel = null; cv.render(); frameFields(); renderInsp(); top(); const fc = el.querySelector('#fsCount'); if (fc) fc.textContent = (fi + 1) + '/' + b.frames.length;
    const bits = [moved ? `${moved} moved along the arrows` : '', reacted ? `${reacted} of theirs reacted (an estimate)` : ''].filter(Boolean);
    toast(bits.length ? `Frame ${fi + 1} made: ${bits.join('; ')}. Drag anything to adjust.` : `Frame ${fi + 1} made: move players to show what happens next`);
  }
  // The Next frame sheet: two ways to show a move (drag players on the next frame, or draw arrows). This picks how the new frame starts.
  function nextFrameSheet() {
    const n = fi + 2; const STY = stylesFor(team); const ready = reactReady(fr(), team);
    const keys = Object.keys(STY); const remembered = S.meta().nfStyle; let style = STY[remembered] ? remembered : (STY.mid ? 'mid' : keys[0]);
    const row = (id, on, title, sub, dis = '') => `<label class="swrow"><input type="checkbox" role="switch" id="${id}" ${on ? 'checked' : ''} ${dis}><span class="swtxt"><b>${title}</b><small>${sub}</small></span></label>`;
    const s2 = sheet(`<div class="stack" id="nextSheet"><div class="h2">Next frame</div>
      <div class="small muted" style="margin-top:-6px">Show a move by dragging players on the new frame, or by drawing arrows. This sets how the new frame starts.</div>
      ${row('nfFollow', true, 'Our players follow the arrows', 'Runs and dribbles move the player, passes and shots move the ball')}
      ${row('nfReact', false, 'Opposition reacts', ready ? 'They move as a team playing this way would. An estimate you can drag to fix.' : 'Put their team on the board first (Opposition, under the pitch), then they can react.', ready ? '' : 'disabled')}
      <div class="stack tight" id="nfStyleBox" hidden><div class="label">They play</div><div class="seg" id="nfStyle" role="radiogroup">${keys.map(k => `<button type="button" role="radio" aria-checked="${k === style}" class="${k === style ? 'on' : ''}" data-ns="${k}">${esc(STY[k].lab)}</button>`).join('')}</div><div class="tiny muted" id="nfSays">${esc(STY[style].says)}</div></div>
      <button class="btn pri block" id="nfMake" style="min-height:50px;font-size:16px">Make frame ${n}</button>
      <button class="btn block" id="nfBlank">Blank copy</button>
      <div class="tiny muted" style="margin:0">Blank copy is a plain copy of this frame without its arrows: nobody moves.</div>
      <button class="btn" id="nfX">Cancel</button></div>`);
    const react = s2.querySelector('#nfReact');
    react.onchange = () => { s2.querySelector('#nfStyleBox').hidden = !react.checked; };
    s2.querySelectorAll('[data-ns]').forEach(x => x.onclick = () => { style = x.dataset.ns; s2.querySelectorAll('[data-ns]').forEach(y => { y.classList.toggle('on', y === x); y.setAttribute('aria-checked', y === x); }); s2.querySelector('#nfSays').textContent = STY[style].says; });
    s2.querySelector('#nfMake').onclick = () => { const r = react.checked && !react.disabled; if (r) S.setMeta('nfStyle', style); closeSheet(); addFrame({ follow: s2.querySelector('#nfFollow').checked, react: r ? style : '' }); };
    s2.querySelector('#nfBlank').onclick = () => { closeSheet(); addFrame({}); };
    s2.querySelector('#nfX').onclick = closeSheet;
  }

  actions(el, {
    saveTo: () => { save.flush(); saveBoardSketch(b, fi); },
    delSketch: async () => { if (await confirmSheet('Delete this sketch?', '')) { S.del(b.id); location.hash = '#/sketch'; } },
    undo: () => { if (!undo.length || playing) return; redo.push(snap); restore(undo.pop()); },
    redo: () => { if (!redo.length || playing) return; undo.push(snap); restore(redo.pop()); },
    addSheet,
    nextFrame: () => nextFrameSheet(),
    play,
    fsOn: () => { fsOn = true; document.body.style.overflow = 'hidden'; document.body.classList.add('fsmode'); sizePitch(); cv.render(); },
    fsOff: () => { fsOn = false; document.body.style.overflow = ''; document.body.classList.remove('fsmode'); sizePitch(); cv.render(); },
    fsPrev: () => { if (fi > 0) selectFrame(fi - 1); },
    fsNext: () => { if (fi < b.frames.length - 1) selectFrame(fi + 1); },
    orient: () => { orient = O() === 'h' ? 'v' : 'h'; S.setMeta('boardOrient', orient); sizePitch(); cv.render(); },
    zoom: () => { cv.setZoom(!cv.zoom); el.querySelector('#zoomB').classList.toggle('on', cv.zoom); el.querySelector('#panB').style.display = cv.zoom ? 'inline-flex' : 'none'; },
    pan: a => { const [x, y] = a.split(',').map(Number); cv.pan(x * .4, y * .4); },
    rm: () => cv.remove(),
    addFrame: () => nextFrameSheet(),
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
    const done = i => { S.put(b); closeSheet(); commit(); selectFrame(i, true); };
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
  window.addEventListener('resize', onResize); window.addEventListener('scroll', placeBarSoon, { passive: true });
  const r0 = cv.render.bind(cv); cv.render = o => { r0(o); if (!o) placeBarSoon(); };
  document.body.classList.add('editing');
  sizePitch(); cv.render(); renderFrames(); frameFields(); renderInsp();
  return () => { save.flush(); window.removeEventListener('resize', onResize); window.removeEventListener('scroll', placeBarSoon); document.body.classList.remove('editing'); if (fsOn) { document.body.style.overflow = ''; document.body.classList.remove('fsmode'); } };
}
