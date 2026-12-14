// Set pieces: the team's routines, the library routines to copy, and the bench sheet.
import * as S from '../store.js';
import { esc, icon, actions, toast, sheet, closeSheet, shareText } from '../util.js';
import { frameSvg } from '../pitch.js';
import { pack, sportId } from '../sports/index.js';
import { printBench } from '../print.js';
import { types, routines, nextNum, sideOf, routineLine, kindLabel, onBench, library, training, copyRoutine, takerLabel as takerOf } from '../setpieces.js';
import { newBoardFrame } from './board.js';

const SIDE = { att: 'Attacking', def: 'Defending' };

export function newRoutineSheet(T, side, kind, go) {
  const t = S.get(T); const ty = types(t);
  const el = sheet(`<div class="stack"><div class="h2">New routine</div>
    <label class="field"><span>Name</span><input type="text" id="nrN" placeholder="e.g. Far post, then the pivot" autofocus></label>
    <div class="field"><span>Type</span><div class="seg" id="nrK" style="grid-auto-flow:row;grid-template-columns:repeat(2,minmax(0,1fr))">${ty.map((x, i) => `<button data-v="${x.id}" class="${(kind ? x.id === kind : !i) ? 'on' : ''}">${esc(x.one)}</button>`).join('')}</div></div>
    <div class="field"><span>For</span><div class="seg" id="nrS">${Object.entries(SIDE).map(([k, l]) => `<button data-v="${k}" class="${k === side ? 'on' : ''}">${l}</button>`).join('')}</div></div>
    <div class="row" style="justify-content:flex-end"><button class="btn" id="nrC">Cancel</button><button class="btn pri" id="nrM">Create</button></div></div>`);
  let k = (ty.find(x => x.id === kind) || ty[0] || {}).id, sd = side;
  const seg = (sel, f) => el.querySelectorAll(sel + ' button').forEach(b => b.onclick = () => { f(b.dataset.v); el.querySelectorAll(sel + ' button').forEach(x => x.classList.toggle('on', x === b)); });
  seg('#nrK', v => k = v); seg('#nrS', v => sd = v);
  el.querySelector('#nrC').onclick = closeSheet;
  el.querySelector('#nrM').onclick = () => {
    const n = nextNum(T); const fr = newBoardFrame(T, t.formation, '',true); fr.name = 'Setup'; fr.phase = 'sp';
    const b = S.create('board', T, { name: el.querySelector('#nrN').value.trim() || 'Routine ' + n, type: 'setpiece', sharePlayers: false, bench: true, spNum: n, spKind: k, spSide: sd, spCall: '', spTaker: '', spJobs: {}, frames: [fr] });
    closeSheet(); go ? go(b) : (location.hash = '#/board/' + b.id);
  };
}

export default function setPieces(el, params, ctx) {
  const t = S.team(); const T = t.id; const P = pack(t); const FZ = sportId(t) === 'futsal';
  const side = S.meta().spSide === 'def' ? 'def' : 'att'; const ty = types(t);
  const kind = ty.some(x => x.id === S.meta().spKind) ? S.meta().spKind : '';
  const all = routines(T); const mine = all.filter(b => sideOf(b) === side && (!kind || b.spKind === kind));
  const benchN = all.filter(onBench).length;
  ctx.setTop({ back: '#/teamhome', title: 'Set pieces', sub: `${t.name} · ${all.length} routine${all.length === 1 ? '' : 's'}${benchN ? ' · bench sheet ready' : ''}` });
  const lib = side === 'att' ? library(t) : []; const trn = training(t, side);
  const made = new Set(all.map(b => b.fromLib).filter(Boolean));
  el.innerHTML = `<div class="stack" style="max-width:820px">
    <div class="seg" id="spSide">${Object.entries(SIDE).map(([k, l]) => `<button data-act="side" data-arg="${k}" class="${k === side ? 'on' : ''}">${l}</button>`).join('')}</div>
    <div class="chips" id="spTypes"><button class="chip ${kind ? '' : 'on'}" data-act="kind" data-arg="">All</button>${ty.map(x => `<button class="chip ${kind === x.id ? 'on' : ''}" data-act="kind" data-arg="${x.id}">${esc(x.lab)}</button>`).join('')}</div>
    <div class="eyebrow">Our routines</div>
    ${mine.length ? `<div class="list" id="spList">${mine.map(b => `<a class="item" href="#/board/${b.id}"><span class="badge-num" style="border-radius:8px">${esc(b.spNum || '·')}</span><span class="grow"><span class="t" style="display:block">${esc(b.name)}</span><span class="s">${esc(routineLine(b) || 'Set piece')}</span></span><span class="chev" aria-hidden="true">›</span></a>`).join('')}</div>`
      : `<div class="empty" id="spEmpty">${all.length ? 'No routines here yet.' : 'No routines yet.'} Start a new one${lib.length ? ' or copy one from the library below' : ''}.</div>`}
    <div class="row" style="gap:8px"><button class="btn pri grow" data-act="new" id="spNew">${icon('plus')}New routine</button><a class="btn grow" href="#/bench" id="spBench">${icon('print')}Bench sheet</a></div>
    ${side === 'att' ? `<div class="eyebrow">${FZ ? 'From the library: copy and make it yours' : 'From the library'}</div>
      ${lib.length ? `<div class="list" id="spLib">${lib.map(({ tpl, meta }) => `<div class="item" style="cursor:default"><span class="grow"><span class="t" style="display:block">${esc(tpl.name)}</span><span class="s">${esc(meta.short || tpl.src.who)}${made.has(tpl.id) ? ' · you have a copy' : ''}</span></span><button class="btn sm" data-act="copy" data-arg="${tpl.id}">Copy</button></div>`).join('')}</div>
        <p class="tiny muted" style="margin:0">Copying makes your own routine with the diagram as frame 1, the source’s player jobs and a link to where it comes from. The library version never changes.</p>`
        : `<div class="empty" id="spNoLib">No football set-piece routines in the library yet. We only add a routine when a published coaching source lays out who does what, so the library stays empty until then. Draw your own above.</div>`}`
      : `<p class="small muted" style="margin:0">Defending routines are your own: who marks whom, who blocks the lanes, who goes to the edge of the area. Library routines are all attacking.</p>`}
    ${trn.length ? `<div class="eyebrow">Training them</div><div class="list" id="spTrain">${trn.map(p => `<a class="item" href="#/idea/${p.id}"><span class="grow"><span class="t" style="display:block">${esc(p.name)}</span><span class="s">${esc((p.src.role || '').split(',')[0].replace(/ \(.*\)$/, '') || p.src.who)}</span></span><span class="chev" aria-hidden="true">›</span></a>`).join('')}</div>` : ''}
    <p class="tiny muted" style="margin:0">Assign players in the first frame to give them individual jobs. New routines stay off player pages until you enable sharing.</p></div>`;
  actions(el, {
    side: k => { S.setMeta('spSide', k); ctx.refresh(); },
    kind: k => { S.setMeta('spKind', k); ctx.refresh(); },
    new: () => newRoutineSheet(T, side, kind),
    copy: id => {
      const x = library(t).find(y => y.tpl.id === id); if (!x) return;
      const b = copyRoutine(T, x.tpl, x.meta); toast(`Copied as routine ${b.spNum}`); location.hash = '#/board/' + b.id;
    }
  });
}

// Bench sheet: one card per routine on the bench, a page for each side. Print, or share as text.
export function benchView(el, params, ctx) {
  const t = S.team(); const T = t.id; const pm = S.playerMap(T);
  const side = S.meta().benchSide === 'def' ? 'def' : 'att';
  const all = routines(T).filter(onBench); const list = all.filter(b => sideOf(b) === side);
  ctx.setTop({ back: '#/setpieces', title: 'Bench sheet', sub: `Print or hold up on the bench · ${sportId(t)}` });
  const card = b => `<div class="card stack tight" data-bench="${b.id}"><div class="row nowrap" style="gap:10px"><span class="badge-num" style="border-radius:8px">${esc(b.spNum || '·')}</span><div class="h3 grow">${esc(kindLabel(t, b.spKind) || b.name)}</div></div>
    ${frameSvg((b.frames || [])[0] || { items: [], arrows: [] }, pm, { sport: t, orient: 'h', style: 'width:100%;height:auto;border-radius:10px' })}
    <div class="small"><b>${esc(b.name)}</b></div><div class="small">Call: ${esc(b.spCall || 'not set')}</div><div class="small">Taker: ${esc(takerOf(b) || 'not set')}</div></div>`;
  el.innerHTML = `<div class="stack" style="max-width:820px">
    <div class="seg" id="bnSide">${Object.entries(SIDE).map(([k, l]) => `<button data-act="side" data-arg="${k}" class="${k === side ? 'on' : ''}">${l} (${all.filter(b => sideOf(b) === k).length})</button>`).join('')}</div>
    ${list.length ? `<div class="grid2" id="benchCards">${list.map(card).join('')}</div>` : `<div class="empty" id="benchEmpty">Nothing on the bench sheet for ${SIDE[side].toLowerCase()} yet. In a routine, tick “Add to bench sheet”.</div>`}
    <p class="tiny muted" style="margin:0">The sheet shows the first frame of each routine. Print gives one page for attacking and one for defending.</p>
    <div class="row" style="gap:8px"><button class="btn pri grow" data-act="print" id="bnPrint">${icon('print')}Print</button><button class="btn grow" data-act="share" id="bnShare">${icon('share')}Share</button></div></div>`;
  actions(el, {
    side: k => { S.setMeta('benchSide', k); ctx.refresh(); },
    print: () => { if (!all.length) return toast('Nothing on the bench sheet yet'); printBench(T); },
    share: () => { if (!all.length) return toast('Nothing on the bench sheet yet'); shareText('Bench sheet', benchText(T, all), ''); }
  });
}
export function benchText(T, all) {
  const t = S.get(T); const out = [`Bench sheet: ${t.name}`];
  ['att', 'def'].forEach(sd => { const l = all.filter(b => sideOf(b) === sd); if (!l.length) return; out.push('', SIDE[sd]); l.forEach(b => out.push(`${b.spNum || '·'}. ${b.name}${routineLine(b) ? ' (' + routineLine(b) + ')' : ''}`)); });
  return out.join('\n');
}
