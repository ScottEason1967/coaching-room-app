// Practice ideas: session and drill templates from top-level coaching, sorted by what they train.
// Routes: #/ideas, #/ideas/p/<principle> (for one principle), #/ideas/s/<session> (adding to a session),
// #/ideas/t/<theme>; #/idea/<template>[/s|p/<id>] for one idea.
import * as S from '../store.js';
import { PHASES, PHASE_KEYS, phaseKeys } from '../store.js';
import { esc, icon, uid, actions, sheet, closeSheet, toast, today } from '../util.js';
import { drillSvg } from '../pitch.js';
import { THEMES, THEME_KEYS, themesFor, themeOf, DRILL_TEMPLATES, SESSION_TEMPLATES, drillsForTheme, sessionsForTheme, tplById, sessionTplById } from '../templates.js';
import { createSession } from './session.js';
import { weekDate } from './block.js';
import { reviewGate } from './review.js';

const tplDrill = t => ({ w: t.w, h: t.h, preset: t.preset || 'custom', sport: t.sport, items: t.items(), arrows: t.arrows ? t.arrows() : [] });
const credit = s => s ? `${esc(s.who)}${s.role ? ', ' + esc(s.role) : ''}` : '';
const themeChips = ths => ths.length > 6 ? '<span class="pill grey">Any theme</span>' : ths.map(k => `<span class="pill grey">${esc(THEMES[k].lab)}</span>`).join('');

// Principles of this team that a template trains (same theme), so a new drill arrives linked.
function linkFor(T, tpl, extra = []) {
  const ids = new Set(extra);
  if (!tpl.general) S.principles(T).forEach(p => { if (tpl.themes.includes(themeOf(p))) ids.add(p.id); });
  return [...ids];
}
// Copy a library practice into Joe's drills. The library itself never changes. A copy he has not
// touched is reused, so planning from templates twice doesn't pile up duplicates; one he has edited
// is his and is never reused or overwritten.
function drillFromTemplate(tpl, T, pids, { draft = false } = {}) {
  const have = draft ? null : S.drills().find(d => d.tplId === tpl.id && d.tplPristine);
  if (have) {
    const cur = new Set(S.drillLinks(have, T)); pids.forEach(x => cur.add(x));
    have.links = { ...(have.links || {}), [T]: [...cur] }; S.put(have); return { d: have, existed: true };
  }
  const d = S.create('drill', null, {
    tplId: tpl.id, name: tpl.name, type: tpl.type, area: tpl.preset || 'custom', preset: tpl.preset || 'custom', w: tpl.w, h: tpl.h, ...(tpl.sport ? { sport: tpl.sport } : {}),
    items: tpl.items(), arrows: tpl.arrows ? tpl.arrows() : [], objective: tpl.objective, org: tpl.org + (tpl.sizeNote ? ' ' + tpl.sizeNote : ''), how: tpl.how, points: tpl.points,
    prog: tpl.prog, reg: tpl.reg, transition: tpl.transition || '', questions: tpl.questions || '', stepIn: tpl.stepIn || '', success: tpl.success || '',
    direction: /rondo|Warm-up/i.test(tpl.name + tpl.type) && !/goal/i.test(tpl.how) ? 'non' : 'dir',
    corners: { ...(tpl.corners || {}) }, interventions: [], players: tpl.players, minutes: tpl.minutes,
    links: pids.length ? { [T]: pids } : {}, src: tpl.src, tplPristine: !draft, ...(draft ? { draft: true } : {})
  });
  return { d, existed: false };
}
function addBlocks(s, drills) {
  drills.forEach(d => s.blocks.push({ id: uid(), drillId: d.id, minutes: +d.minutes || 15, talk: 3, note: '' }));
  S.put(s);
}

// Block templates: four weeks on one theme, built from the library. Each week takes three practices
// from a ladder that runs from the least game-like (warm-up, skill) to the most (phase of play, game),
// so week 1 sets the picture and week 4 plays it under match pressure.
const RANK = { 'Warm-up': 0, 'Technical (unopposed)': 1, 'Skill (opposed)': 2, 'Functional': 3, 'Set piece': 3, 'Small-sided game': 4, 'Phase of play': 5, 'Game (11v11)': 6, 'Game (5v5)': 6 };
export const BLOCK_WEEKS = ['The picture: shape and roles, numbers up', 'Opposed, numbers up: read the triggers', 'Equal numbers, directional, with transitions', 'Phase of play and game: the trigger live under match pressure'];
const WEEK_SHORT = ['the picture', 'opposed, numbers up', 'equal numbers', 'under match pressure'];
export function blockLadder(th) {
  const ids = [...new Set([...sessionsForTheme(th).flatMap(x => x.parts), ...drillsForTheme(th).map(t => t.id)])];
  const pool = ids.map(tplById).filter(Boolean).filter(t => !t.general || drillsForTheme(th).includes(t));
  const ladder = pool.map((t, i) => ({ t, i })).sort((a, b) => ((RANK[a.t.type] ?? 4) - (RANK[b.t.type] ?? 4)) || a.i - b.i).map(x => x.t);
  const n = ladder.length; const per = Math.min(3, n);
  return BLOCK_WEEKS.map((w, k) => { const at = n <= per ? 0 : Math.round(k * (n - per) / 3); return ladder.slice(at, at + per); });
}
export function planBlockFromTemplate(th) {
  const T = S.team().id;
  reviewGate(T, () => {
    const pids = S.principles(T).filter(p => themeOf(p) === th).map(p => p.id).slice(0, 2);
    const last = S.blocks(T)[0];
    const start = last && S.blockEnd(last) > today() ? S.blockEnd(last) : today();
    const b = S.create('block', T, { title: THEMES[th].lab, principleIds: pids, start, weeks: 4, aim: '', weeksPlan: BLOCK_WEEKS.slice(), outcome: '', fromTemplate: 'blk:' + th });
    blockLadder(th).forEach((parts, k) => {
      const se = createSession(T, { date: weekDate(T, b, k), theme: `${THEMES[th].lab}: ${WEEK_SHORT[k]}`, principleIds: pids.slice(), fromTemplate: 'blk:' + th });
      addBlocks(se, parts.map(t => drillFromTemplate(t, T, linkFor(T, t, pids)).d));
    });
    toast('Block planned with four sessions. Check the dates and make it yours.');
    location.hash = '#/block/' + b.id;
  }, 'plan a new block');
}

function themePicker(p, onDone) {
  const opts = themesFor(p.phase);
  const el = sheet(`<div class="stack"><div class="h2">What is “${esc(p.title || 'this principle')}” about?</div>
    <p class="small muted" style="margin:0">Your principle stays in your words. This tag just links it to practice ideas that train it.</p>
    <div class="list">${opts.map(k => `<button class="item" data-th="${k}"><span class="grow t">${esc(THEMES[k].lab)}</span>${themeOf(p) === k ? '<span class="pill good">Now</span>' : ''}</button>`).join('')}
    <button class="item" data-th="none"><span class="grow t muted">None of these</span></button></div>
    <button class="btn" id="tpX">Cancel</button></div>`);
  el.querySelectorAll('[data-th]').forEach(b => b.onclick = () => { p.theme = b.dataset.th; S.put(p); closeSheet(); onDone && onDone(); });
  el.querySelector('#tpX').onclick = closeSheet;
}
export { themePicker };

export default function ideasView(el, params, ctx) {
  const T = S.team().id;
  const [kind, cid] = params;
  // From Training: "Pick a template" shows only whole sessions, "Pick from the library" only practices.
  const only = kind === 'sessions' || kind === 'drills' || kind === 'blocks' ? kind : null;
  S.setMeta('ideaFrom', only || '');
  const wkc = only === 'sessions' && S.meta().ideaWeek && Date.now() - S.meta().ideaWeek.at < 36e5 ? S.meta().ideaWeek : null;
  if (!only && S.meta().ideaWeek) S.setMeta('ideaWeek', null);
  const sess = kind === 's' ? S.get(cid) : null;
  const prin = kind === 'p' ? S.get(cid) : null;
  const ps = S.principles(T);
  // The theme shown: the URL's, a choice made earlier in this same context, the principle's or the
  // session's, or the last one picked.
  const key = sess ? 's:' + sess.id : prin ? 'p:' + prin.id : '';
  const m = S.meta();
  let th = only ? (m.ideaTheme || '') : kind === 't' ? cid
    : key && m.ideaCtx === key ? (m.ideaCtxTheme || '')
    : prin ? themeOf(prin) : sess ? (sess.principleIds || []).map(x => themeOf(S.get(x))).find(Boolean) || '' : (m.ideaTheme || '');
  // Several themes can be picked at once: the list shows practices for any of them, each labelled.
  const ths = String(th || '').split(',').filter(t => THEMES[t]); th = ths.join(',');
  const has = t => ths.includes(t);
  const toggled = t => !t ? '' : (has(t) ? ths.filter(x => x !== t) : ths.concat(t)).join(',');
  const union = f => { const seen = new Set(); return (ths.length ? ths : ['']).flatMap(f).filter(x => !seen.has(x.id) && seen.add(x.id)); };
  const tags = x => ths.length > 1 ? `<div class="chips" style="gap:4px">${x.themes.filter(has).map(t => `<span class="pill grey">${esc(THEMES[t].lab)}</span>`).join('')}</div>` : '';
  const heading = ths.length ? ths.map(t => THEMES[t].lab).join(' + ') : 'Everything';
  const suffix = sess ? `/s/${sess.id}` : prin ? `/p/${prin.id}` : '';
  ctx.setTop({ back: sess ? '#/session/' + sess.id : prin ? '#/principle/' + prin.id : wkc ? '#/block/' + wkc.block : '#/training/' + (only === 'blocks' ? 'programme' : only || 'drills'), title: only === 'blocks' ? 'Block templates' : only === 'sessions' ? 'Session templates' : only === 'drills' ? 'Drill library' : 'Practice ideas', sub: sess ? 'Adding to a session' : prin ? 'For: ' + (prin.title || 'principle') : 'From top-level coaching' });

  const pChip = p => { const pt = themeOf(p); return `<button class="chip ${pt && has(pt) ? 'on' : ''}" data-act="pick" data-arg="${p.id}" aria-pressed="${!!(pt && has(pt))}">${esc(p.title || 'Untitled')}</button>`; };
  const drills = union(drillsForTheme), sessions = union(sessionsForTheme);
  const inLib = new Set(S.drills().map(d => d.tplId).filter(Boolean));

  el.innerHTML = `<div class="stack">
    ${wkc && S.get(wkc.block) ? `<div class="banner small">Pick a session and it goes into week ${wkc.week + 1} of “${esc(S.get(wkc.block).title || 'your block')}”.</div>` : ''}
    ${sess ? `<div class="banner small">Pick a practice or a whole session and it goes into the session for ${esc(S.get(sess.id) ? new Date(sess.date + 'T12:00').toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }) : '')}.</div>` : ''}
    ${only === 'blocks' ? `<details class="gl" id="blockFilter"><summary class="gr"><span class="lbl">Filter by principle or theme<small>${ths.length ? esc(heading) : 'Showing all 15'}</small></span><span class="chev">›</span></summary><div class="fold"><div class="card stack tight" id="ideaFilter">
      <div class="label">Train one of your principles</div>
      ${ps.length ? phaseKeys(T).filter(k => ps.some(p => p.phase === k && themeOf(p))).map(k => `<div class="tiny muted">${PHASES[k].lab}</div><div class="chips">${ps.filter(p => p.phase === k && themeOf(p)).map(pChip).join('')}</div>`).join('') : '<div class="small muted">No principles yet. <a href="#/model">Write your game model</a> and the ideas sort themselves by it.</div>'}
      ${ps.some(p => !themeOf(p)) ? `<div class="tiny muted" style="margin-top:4px">The app can’t tell what these train from their wording. Tap one to choose, and its ideas show here:</div><div class="chips">${ps.filter(p => !themeOf(p)).map(pChip).join('')}</div>` : ''}
      <div class="label" style="margin-top:6px">Or pick what to work on <span class="muted" style="font-weight:400">(pick as many as you like)</span></div>
      ${phaseKeys(T).filter(k => themesFor(k).length).map(k => `<div class="tiny muted">${PHASES[k].lab}</div><div class="chips">${themesFor(k).map(t => `<button class="chip ${has(t) ? 'on' : ''}" data-act="theme" data-arg="${t}" aria-pressed="${has(t)}">${esc(THEMES[t].lab)}</button>`).join('')}</div>`).join('')}
    </div></div></details>` : `<div class="card stack tight" id="ideaFilter">
      <div class="label">Train one of your principles</div>
      ${ps.length ? phaseKeys(T).filter(k => ps.some(p => p.phase === k && themeOf(p))).map(k => `<div class="tiny muted">${PHASES[k].lab}</div><div class="chips">${ps.filter(p => p.phase === k && themeOf(p)).map(pChip).join('')}</div>`).join('') : '<div class="small muted">No principles yet. <a href="#/model">Write your game model</a> and the ideas sort themselves by it.</div>'}
      ${ps.some(p => !themeOf(p)) ? `<div class="tiny muted" style="margin-top:4px">The app can’t tell what these train from their wording. Tap one to choose, and its ideas show here:</div><div class="chips">${ps.filter(p => !themeOf(p)).map(pChip).join('')}</div>` : ''}
      <div class="label" style="margin-top:6px">Or pick what to work on <span class="muted" style="font-weight:400">(pick as many as you like)</span></div>
      ${phaseKeys(T).filter(k => themesFor(k).length).map(k => `<div class="tiny muted">${PHASES[k].lab}</div><div class="chips">${themesFor(k).map(t => `<button class="chip ${has(t) ? 'on' : ''}" data-act="theme" data-arg="${t}" aria-pressed="${has(t)}">${esc(THEMES[t].lab)}</button>`).join('')}</div>`).join('')}
    </div>`}
    <div class="row between"><div class="h2" style="margin:0" id="ideaHeading">${esc(heading)}</div>${ths.length ? '<button class="btn sm" data-act="theme" data-arg="">Clear the filter</button>' : ''}</div>
    ${only === 'blocks' ? `<div class="stack" id="ideaBlocks">${(ths.length ? ths : THEME_KEYS).map(k => { const wk = blockLadder(k); const who = [...new Set(wk.flat().map(t => t.src.who))].slice(0, 3);
        return `<div class="card stack tight"><div class="row between nowrap"><span class="h3">${esc(THEMES[k].lab)}</span><span class="pill grey">4 weeks · ${wk.reduce((a, x) => a + x.length, 0)} practices</span></div>
        <div class="gl" style="background:var(--bg)">${wk.map((parts, i) => `<div class="gr" style="cursor:default;min-height:0"><span class="ix">${String(i + 1).padStart(2, '0')}</span><span class="lbl">${esc(BLOCK_WEEKS[i])}<small>${parts.map(t => esc(t.name)).join(' · ')}</small></span></div>`).join('')}</div>
        <div class="row between"><span class="tiny muted grow">From sessions by ${who.map(esc).join(', ')}</span><button class="btn sm pri" data-act="useB" data-arg="${k}">${icon('plus')}Plan this block</button></div></div>`; }).join('')}</div>` : ''}
    ${sessions.length && only !== 'drills' && only !== 'blocks' ? `<div class="eyebrow">Whole sessions</div><div class="grid3" id="ideaSessions">${sessions.map(st => `<a class="card link stack tight" href="#/idea/${st.id}${suffix}" style="text-decoration:none;display:flex">
        <div class="row nowrap" style="gap:6px">${st.parts.slice(0, 4).map(pid => { const t = tplById(pid); return t ? drillSvg(tplDrill(t), { style: 'width:25%;height:54px;border-radius:6px' }) : ''; }).join('')}</div>
        <span class="h3">${esc(st.name)}</span>${tags(st)}<span class="small muted">${esc(st.why)}</span><span class="tiny muted">${st.parts.length} practices · ${esc(st.src)}</span></a>`).join('')}</div>` : ''}
    ${only === 'blocks' ? '' : only === 'sessions' ? (sessions.length ? '' : '<div class="empty">No whole sessions for this yet. Show everything to see them all.</div>') : `<div class="eyebrow">Practices</div>
    <div class="grid3" id="ideaDrills">${drills.map(t => `<a class="card link stack tight" href="#/idea/${t.id}${suffix}" style="text-decoration:none;display:flex">${drillSvg(tplDrill(t), { style: 'width:100%;height:150px;border-radius:12px' })}
      <div class="row between nowrap"><span class="h3">${esc(t.name)}</span>${inLib.has(t.id) ? '<span class="pill good">In your drills</span>' : ''}</div>${tags(t)}
      <span class="tiny muted">${esc(t.type)} · ${t.players} players · ${t.minutes} min · ${esc(t.src.who)}</span></a>`).join('')}</div>`}
    <p class="tiny muted" style="margin:0">Written in our own words from sessions the coaches published, with a link to each original. Adapt the numbers and sizes to your squad.</p>
  </div>`;

  actions(el, {
    useB: k => planBlockFromTemplate(k),
    theme: t0 => {
      const t = toggled(t0);
      if (only) { S.setMeta('ideaTheme', t); ctx.refresh(); return; }
      if (key) { S.setMeta('ideaCtx', key); S.setMeta('ideaCtxTheme', t); ctx.refresh(); return; }
      S.setMeta('ideaTheme', t); ctx.go(t ? '#/ideas/t/' + t : '#/ideas');
    },
    pick: pid => {
      const p = S.get(pid); if (!p) return;
      const go = () => {
        const t = toggled(themeOf(p));
        if (only) { S.setMeta('ideaTheme', t); ctx.refresh(); return; }
        if (sess || prin) { S.setMeta('ideaCtx', key || ''); S.setMeta('ideaCtxTheme', t); if (sess) { ctx.refresh(); return; } }
        if (!key) { S.setMeta('ideaTheme', t); ctx.go(t ? '#/ideas/t/' + t : '#/ideas'); return; }
        ctx.refresh();
      };
      if (!themeOf(p)) themePicker(p, go); else go();
    }
  });
}

export function ideaView(el, [tid, kind, cid], ctx) {
  const T = S.team().id;
  const sess = kind === 's' ? S.get(cid) : null;
  const prin = kind === 'p' ? S.get(cid) : null;
  const suffix = sess ? `/s/${sess.id}` : prin ? `/p/${prin.id}` : '';
  const from = S.meta().ideaFrom;
  const back = suffix || !from ? `#/ideas${suffix}` : `#/ideas/${from}`;
  const st = sessionTplById(tid), t = tplById(tid);
  if (!st && !t) { ctx.setTop({ back, title: 'Practice idea' }); el.innerHTML = '<div class="empty">That idea isn’t in the library.</div>'; return; }

  if (st) {
    ctx.setTop({ back, title: st.name, sub: 'Session idea' });
    el.innerHTML = `<div class="stack" style="max-width:820px">
      <div class="card stack tight"><div class="small">${esc(st.why)}</div><div class="chips">${themeChips(st.themes)}</div><div class="tiny muted">Based on: ${esc(st.src)}</div></div>
      <div class="list">${st.parts.map((pid, i) => { const p = tplById(pid); return p ? `<a class="item" href="#/idea/${p.id}${suffix}">${drillSvg(tplDrill(p), { style: 'width:84px;height:60px;border-radius:8px;flex:none' })}<span class="grow"><span class="t" style="display:block">${i + 1}. ${esc(p.name)}</span><span class="s">${esc(p.type)} · ${p.minutes} min · ${esc(p.src.who)}</span></span></a>` : ''; }).join('')}</div>
      <div class="row"><button class="btn pri" data-act="useS" id="useS">${icon('plus')}${sess ? 'Add these practices to the session' : 'Plan a session from this'}</button></div>
      <p class="tiny muted" style="margin:0">Each practice goes into your drills as your own copy, linked to any of your principles with the same theme. The library version never changes.</p></div>`;
    actions(el, {
      useS: () => {
        const extra = sess ? (sess.principleIds || []) : [];
        const made = st.parts.map(pid => tplById(pid)).filter(Boolean).map(p => drillFromTemplate(p, T, linkFor(T, p, extra)).d);
        if (sess) { addBlocks(sess, made); toast(`${made.length} practices added`); location.hash = '#/session/' + sess.id; return; }
        reviewGate(T, () => {
          const pids = [...new Set(S.principles(T).filter(p => st.themes.includes(themeOf(p))).map(p => p.id))];
          // Picked from a week of a training block: the session goes into that week, on the block's principles.
          const wkc = S.meta().ideaWeek; const blk = wkc && Date.now() - wkc.at < 36e5 ? S.get(wkc.block) : null;
          const s = createSession(T, { theme: st.name, principleIds: blk ? [...new Set([...(blk.principleIds || []), ...pids])] : pids, fromTemplate: st.id, ...(blk ? { date: weekDate(T, blk, wkc.week) } : {}) });
          if (blk) S.setMeta('ideaWeek', null);
          addBlocks(s, made); toast('Session planned from the idea: check the date and the challenge'); location.hash = '#/session/' + s.id;
        }, 'plan a new session');
      }
    });
    return;
  }

  ctx.setTop({ back, title: t.name, sub: t.type });
  const sec = (lab, txt) => txt ? `<div class="stack tight"><div class="label">${lab}</div><div class="small" style="white-space:pre-line">${esc(txt)}</div></div>` : '';
  el.innerHTML = `<div class="split wide-right"><div class="stack">
      <div class="card" style="padding:8px">${drillSvg(tplDrill(t), { style: 'width:100%;max-height:60vh;border-radius:12px' })}</div>
      <div class="row" style="gap:8px">
        ${sess ? `<button class="btn pri" data-act="addS" id="addS">${icon('plus')}Add to this session</button>` : ''}
        <button class="btn ${sess ? '' : 'pri'}" data-act="addD" id="addD">${icon('pen')}Edit and save as my own</button>
      </div>
    </div><div class="stack">
      <div class="card stack tight">
        <div class="small">${esc(t.objective)}</div>
        <div class="tiny muted">${[`${t.w} x ${t.h} m`, t.players ? `${t.players} players` : '', t.minutes ? `${t.minutes} min` : '', t.sizeNote ? esc(t.sizeNote) : ''].filter(Boolean).join(' · ')}</div>
        <div class="chips">${themeChips(t.themes)}</div>
      </div>
      <div class="card stack">
        ${sec('Set-up', t.org)}${sec('How it works', t.how)}${sec('Coaching points', t.points)}${sec('Transition', t.transition)}
        ${sec('Questions to ask', t.questions)}${sec('I step in when…', t.stepIn)}${sec('Success looks like', t.success)}
        ${sec('Progress', t.prog)}${sec('Regress', t.reg)}
      </div>
      <div class="card stack tight" id="ideaSrc"><div class="label">Where it comes from</div>
        <div class="small">${credit(t.src)}${t.src.where ? ` · ${esc(t.src.where)}` : ''}</div>
        ${t.src.note ? `<div class="tiny muted">${esc(t.src.note)}</div>` : ''}
        <a class="small" href="${esc(t.src.url)}" target="_blank" rel="noopener">See the original session</a>
        <div class="tiny muted">Our own write-up of the idea. The diagram is our layout; check the original for the coach’s.</div>
      </div>
    </div></div>`;
  actions(el, {
    addS: () => { const { d } = drillFromTemplate(t, T, linkFor(T, t, sess.principleIds || [])); addBlocks(sess, [d]); toast('Added to the session'); location.hash = '#/session/' + sess.id; },
    addD: () => {
      const { d } = drillFromTemplate(t, T, linkFor(T, t, prin ? [prin.id] : []), { draft: true });
      location.hash = '#/drill/' + d.id;
    }
  });
}
