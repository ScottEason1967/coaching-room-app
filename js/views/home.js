// Home: what's next, then big tiles for the week (Training > Match > Analysis) and the team.
import * as S from '../store.js';
import { esc, icon, fmtD, fmtAgo, today, actions, sheet, closeSheet, badgeSrc } from '../util.js';
import { frameSvg } from '../pitch.js';
import { pack, sportId } from '../sports/index.js';
import { newSketch, startFrom, canCreate } from '../newboard.js';
import { matchChallenges, openCount } from '../challenges.js';
import { startReview } from './review.js';
import { planner, shortcuts } from '../workspace.js';
import { newMatch } from './match.js';

// The "Start here" guide: opened from the button in the top bar, and once automatically on first use.
export function openStartHere() {
  const el = sheet(`<section class="stack" id="startHere" aria-label="Start here">
    <div class="h2">Start here</div>
    <p class="small" style="margin:0">The Coaching Room joins up your game model, training, matches and analysis into one loop, so each session is built from what you learned in the last one.</p>
    <div class="eyebrow">Set it up, in this order</div>
    <ol class="small" style="margin:0;padding-left:20px;display:flex;flex-direction:column;gap:6px">
      <li><a href="#/model">Rewrite the three principles in your own words</a> and mark them agreed.</li>
      <li><a href="#/squad">Paste your squad.</a></li>
      <li><a href="#/training/programme">Plan your first block</a>: four to six weeks on one or two principles.</li>
      <li><a href="#/cloud">Sign in for sync and links.</a></li>
      <li>Install it on your phone: in Safari tap Share, then Add to Home Screen.</li>
    </ol>
    <div class="eyebrow">The weekly loop</div>
    <ol class="small" style="margin:0;padding-left:20px;display:flex;flex-direction:column;gap:4px">
      <li>Training: plan the session from the block, then coach it.</li>
      <li>Analysis: write it up the same night.</li>
      <li>Match: opposition analysis, then the match day plan.</li>
      <li>Analysis: the match, on Monday.</li>
    </ol>
    <p class="small" style="margin:0">The analysis is what makes it work: the one thing you decide to change there is what your next session is built from.</p>
    <p class="small muted" style="margin:0">Every screen has a <b>?</b> at the top right. Tap it for a guide to that screen.</p>
    <div class="row"><button class="btn pri" id="startDone">Got it</button></div></section>`);
  const done = () => { S.setMeta('startHereDone', true); closeSheet(); if (/^#\/?(home)?$/.test(location.hash)) window.dispatchEvent(new HashChangeEvent('hashchange')); };
  el.querySelectorAll('a').forEach(a => a.addEventListener('click', () => { S.setMeta('startHereDone', true); closeSheet(); }));
  el.querySelector('#startDone').onclick = done;
}

const daysTo = d => Math.round((new Date(d + 'T12:00') - new Date(today() + 'T12:00')) / 864e5);

export default function home(el, params, ctx) {
  const t = S.team(); const T = t.id; const td = today();
  ctx.setTop({ home: true, title: 'Coaching Room' });
  const due = S.reviewsDue(T);
  const ps = S.principles(T); const agreed = ps.filter(p => p.status === 'agreed').length;
  const nm = S.nextMatch(T); const ns = S.nextSession(T); const lc = S.lastChange(T);
  // A session planned after that analysis, with "this session acts on it" ticked, closes the loop.
  const acted = lc ? S.sessions(T).filter(s => s.addresses && !s.cancelled && (s.addressesReview === lc.id || s.fromReview === lc.id)).sort((a, b) => (a.date || '').localeCompare(b.date || ''))[0] : null;
  const cb = S.currentBlock(T); const wk = cb ? S.weekOf(cb, td) : 0;
  const mList = nm ? matchChallenges(nm, T) : []; const mOpen = openCount(mList);
  const pl = S.players(T); const dummy = pl.filter(p => /^Player \d+$/.test(p.name)).length;
  const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  const md = nm && nm.date ? daysTo(nm.date) : null;

  // The board comes first: the last board edited, drawn big, then four ways to start and the next three boards.
  const P = pack(t); const FZ = sportId(t) === 'futsal'; const canMake = canCreate(T); const pm = S.playerMap(T);
  const boards = S.boards(T).slice().sort((a, b) => (b.upd || '').localeCompare(a.upd || ''));
  const last = boards[0]; const recent = boards.slice(1, 4);
  const tiles = [['blank', 'Blank pitch', 'Place your own markers'], ['shape', 'Positions only', 'Choose a formation'], ['setpiece', 'Set piece', FZ ? 'Kick-in, corner, free kick' : 'Corner, free kick, throw-in'], FZ ? ['power', 'Power play', '5 v 4 with the keeper'] : ['against', 'Against their shape', 'Pick their formation']];
  const frameIndex = last ? Math.max(0,Math.min(+S.meta()['frame:'+last.id] || 0,last.frames.length-1)) : 0;
  const hero = last ? `<section class="hero" id="hero" aria-label="Your last board"><a class="heropic" href="#/board/${last.id}" aria-label="Open ${esc(last.name)}">${frameSvg(last.frames[frameIndex] || { items: [], arrows: [] }, pm, { sport: t, orient: 'h', style: 'width:100%;height:auto;display:block' })}</a>
      <div class="herobody"><div class="h2" id="heroName">${esc(last.name)}</div><div class="tiny muted">Frame ${frameIndex+1} of ${last.frames.length} · edited ${fmtAgo(last.upd)}${last.type === 'setpiece' ? ' · set piece' : last.type === 'sketch' ? ' · sketch' : ''}</div>
      <div class="row" style="gap:8px"><a class="btn pri" id="heroOpen" href="#/board/${last.id}">Continue</a>${canMake ? '<button type="button" class="btn" id="heroNew" data-act="newSketch">+ New sketch</button>' : ''}</div></div></section>`
    : `<section class="hero empty" id="hero" aria-label="No boards yet"><div class="heropic" style="opacity:.6">${frameSvg({ items: [], arrows: [] }, pm, { sport: t, orient: 'h', style: 'width:100%;height:auto;display:block' })}</div>
      <div class="herobody"><div class="h2">No boards yet</div><div class="tiny muted">A blank pitch is waiting.</div>${canMake ? '<div class="row"><button type="button" class="btn pri" id="heroNew" data-act="newSketch">+ New sketch</button></div>' : ''}</div></section>`;

  el.innerHTML = `<div class="stack home" style="gap:10px">
    ${S.meta().startHereDone ? '' : `<div class="card row nowrap" id="startHereCard" style="gap:12px"><span class="grow small"><b>New here?</b> The start here guide sets the app up in five steps.</span><button class="btn sm pri" data-act="guide">Start here</button><button class="btn sm" data-act="guideHide">Hide</button></div>`}
    <div class="homegrid"><div class="stack" style="gap:10px">
    ${due.length ? `<section class="mustbox" aria-label="Analysis due"><div class="mh"><span>Analysis due</span><span class="pill lamp">${due.length}</span></div>
      <div class="small" style="padding:0 14px 8px;color:var(--lamp-text)">Close the loop before you plan anything new. Your next session is built from what you write here.</div>
      ${due.map(d => `<button class="gr" data-act="rev" data-arg="${d.rec.id}"><span class="lbl">${d.kind === 'match' ? 'v ' + esc(d.rec.opponent) : esc(d.rec.theme || 'Session')}<small>${d.kind === 'match' ? 'Match' : 'Session'} · ${fmtD(d.rec.date)}${d.started ? ' · started' : ''}</small></span><span class="btn sm lamp">${d.started ? 'Finish' : 'Start'}</span></button>`).join('')}</section>` : ''}

    <div class="sectionTitle"><h2>Tactics board</h2><button type="button" class="btn sm mobileWeek" data-act="showWeek">Planner</button><a href="#/sketch">All boards ${icon('chev')}</a></div>
    ${hero}
    ${canMake ? `<div class="ghead">Start a sketch from</div>
    <section class="starts" aria-label="Start a sketch from">${tiles.map(([k, l, sub]) => `<button type="button" class="starttile" id="st-${k}" data-act="startFrom" data-arg="${k}"><b>${l}</b><small>${sub}</small></button>`).join('')}</section>` : ''}
    ${canMake && pl.length?`<button class="btn" id="st-squad" data-act="startFrom" data-arg="squad">${icon('squad')}Start with a suggested squad line-up</button>`:''}
    ${recent.length ? `<div class="ghead">Recent boards</div><section class="recent" id="recentBoards" aria-label="Recent boards">${recent.map(b => `<a class="rb" href="#/board/${b.id}">${frameSvg(b.frames[0] || { items: [], arrows: [] }, pm, { sport: t, orient: 'h', style: 'width:100%;height:auto;border-radius:10px;display:block' })}<span class="rn">${esc(b.name)}</span><span class="tiny muted">${b.frames.length} frame${b.frames.length === 1 ? '' : 's'}</span></a>`).join('')}</section>` : ''}
    </div><div class="stack" style="gap:10px">
    <section id="weekPlanner" aria-label="Weekly planner"></section>
    <div class="ghead">Coming up</div>
    <section class="week2" aria-label="This week">
      ${nm ? `<a class="wk" href="#/match/${nm.id}" id="nextMatch" aria-label="Next match: ${esc(t.name)} v ${esc(nm.opponent || 'opponent not set')}"><small>Next match</small><b>${nm.opponent ? esc(nm.opponent) : 'Opponent not set'}</b><span>${nm.date ? fmtD(nm.date) : 'No date yet'}${mOpen ? ' · ' + mOpen + ' must-do' : ''}</span></a>`
        : `<button type="button" class="wk" data-act="newMatch" id="nextMatch" aria-label="Next match"><small>Next match</small><b>No fixture</b><span>Add the next fixture</span></button>`}
      <a class="wk" href="${ns ? '#/session/' + ns.id : '#/training/sessions'}" id="nextSession" aria-label="Next session"><small>Next session</small><b>${ns ? esc(ns.theme || 'No theme yet') : 'Not planned yet'}</b><span>${ns ? fmtD(ns.date) + (ns.time ? ' · ' + esc(ns.time) : '') : 'Plan it from your block'}</span></a>
    </section>
    ${lc ? `<section aria-label="Carried forward" class="card row nowrap small" style="gap:12px;align-items:flex-start"><span style="flex:none;color:#B38F00">${icon('bulb', 'style="width:20px;height:20px"')}</span><span><b>Carried forward</b> from your analysis of ${fmtD(lc.date)}: “${esc(lc.change)}”<br><span class="muted">${acted ? `<a href="#/session/${acted.id}">Acted on in the session of ${fmtD(acted.date)}</a>. The next analysis will tell you whether it worked.` : 'Not acted on yet. Plan the next session from it.'}</span></span></section>` : ''}
    <div id="favourites">${shortcuts(T)}</div>
    <div class="saved"><h2>Team preparation</h2>
      <a class="jump" href="#/training/programme">${icon('plans')}<span>${esc(cb?.title || 'Training programme')}<small>${cb ? 'Week '+wk+' of '+cb.weeks : 'No active block'}</small></span>${icon('chev')}</a>
      <a class="jump" href="#/model">${icon('model')}<span>Game model<small>${agreed} of ${ps.length} principles agreed</small></span>${icon('chev')}</a>
      <a class="jump" href="#/squad">${icon('squad')}<span>Squad<small>${pl.length} players</small></span>${icon('chev')}</a>
    </div>
    ${!standalone && !S.meta().hideInstall ? `<div class="card row nowrap small muted" style="gap:12px"><span class="grow">Put it on your home screen: in Safari tap Share, then <b>Add to Home Screen</b>. On a laptop use the install icon in the address bar.</span><button class="btn sm" data-act="hideInstall">Hide</button></div>` : ''}
    </div></div>
  </div>`;

  planner(el.querySelector('#weekPlanner'), T);
  actions(el, {
    showWeek: () => { const week=el.querySelector('#weekPlanner'); week.scrollIntoView({block:'center'}); week.querySelector('button').focus({preventScroll:true}); },
    rev: id => { const d = due.find(x => x.rec.id === id); startReview(d.kind, d.rec); },
    newMatch: () => newMatch(),
    newSketch: () => newSketch(T),
    startFrom: k => startFrom(k, T),
    guide: () => openStartHere(),
    guideHide: () => { S.setMeta('startHereDone', true); ctx.refresh(); },
    hideInstall: () => { S.setMeta('hideInstall', true); ctx.refresh(); }
  });
}
