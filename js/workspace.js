import * as S from './store.js';
import { esc, icon, today, addDays, fmtD, sheet, closeSheet, toast } from './util.js';
import { newSession } from './views/session.js';
import { newMatch } from './views/match.js';
import { canCreate } from './newboard.js';

const groups = [
  ['Workspace', ['home','Home','home'], ['teamhome','Team','team'], ['training','Training','training'], ['matches','Match','match'], ['analysis','Analysis','analysis']],
  ['Coaching', ['sketch','Boards','board'], ['setpieces','Set pieces','flag'], ['squad','Squad','squad'], ['model','Game model','model'], ['training/drills','Drills','grid'], ['training/programme','Programme','plans']],
  ['Management', ['staff','Staff','staff'], ['pathway','Pathway','ladder'], ['more','Settings','cog']]
];
const more = [['training/sessions','Sessions','training'],['roles','Player roles','team'],['teams','Teams','team'],['cloud','Cloud sync and backup','cloud'],['logbook','Logbook','book'],['ideas/drills','Practice library','grid'],['mtemplates','Match templates','match']];
const searchIcon = '<svg width="19" height="19" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/></svg>';
const star = '<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="m12 2 3 6.5 7 1-5.1 5 1.2 7L12 18l-6.1 3.5 1.2-7-5.1-5 7-1z"/></svg>';
export const findButton = `<button class="btn icon find" type="button" aria-label="Search this team" title="Search (Ctrl K)">${searchIcon}<span>Search</span><kbd>Ctrl K</kbd></button>`;

export function renderRail({name,params}) {
  let rail = document.querySelector('#rail');
  if (!rail) {
    rail = document.createElement('nav');
    rail.id='rail'; rail.setAttribute('aria-label','Workspace');
    document.querySelector('#app').prepend(rail);
  }
  const section = {player:'squad',principle:'model',board:'sketch',session:'training',block:'training/programme',drill:'training/drills',review:'analysis',match:'matches',bench:'setpieces',mtemplates:'matches',cloud:'more',team:'more'};
  const active = name==='training' && ['drills','programme'].includes(params[0] || S.meta().trainTab)
    ? 'training/'+(params[0] || S.meta().trainTab) : section[name] || name;
  const due = S.team() ? S.reviewsDue(S.team().id).length : 0;
  rail.innerHTML = `<a class="wordmark" href="#/home">${icon('board')}<span>COACHING ROOM</span></a>` +
    groups.map(([title,...rows])=>`<div class="railGroup"><div>${title}</div>${rows.map(([path,label,ic])=>
      `<a href="#/${path}" ${active===path?'aria-current="page"':''}>${icon(ic)}<span>${label}</span>${path==='analysis' && due ? `<b>${due}</b>`:''}</a>`).join('')}</div>`).join('');
  rail.querySelector('[aria-current]')?.scrollIntoView({block:'nearest'});
}

// Index only the current team and the coach's existing drill library. Keep pins local.
function index(T) {
  const rows=[];
  function add(path,label,ic,type,detail='',terms='') {
    rows.push({path,label,ic,type,detail,key:[label,type,detail,terms].join(' ').toLowerCase()});
  }
  for(const [path,label,ic] of [...groups.flatMap(g=>g.slice(1)),...more]) add(path,label,ic,'Page');
  const put=(route,type,ic,items,describe)=>items.forEach(item=>{
    const [label,detail,terms]=describe(item);
    add(route+'/'+encodeURIComponent(item.id),label || type,ic,type,detail,terms);
  });
  put('board','Board','board',S.boards(T),b=>[b.name,b.type==='setpiece'?'Set piece':b.frames.length+(b.frames.length===1?' frame':' frames'),b.frames.map(f=>f.name).join(' ')]);
  put('player','Player','squad',S.players(T),p=>[p.name,[p.num,p.pos].filter(Boolean).join(' / '),p.short]);
  put('session','Session','training',S.sessions(T),s=>[s.theme,fmtD(s.date),s.venue]);
  put('match','Match','match',S.matches(T),m=>[m.opponent,fmtD(m.date),m.comp]);
  put('drill','Drill','grid',S.drills(),d=>[d.name,d.type,d.objective]);
  put('principle','Principle','model',S.principles(T),p=>[p.title,p.status]);
  put('block','Block','plans',S.blocks(T),b=>[b.title,fmtD(b.start)]);
  put('review','Review','analysis',S.reviews(T),r=>{
    const ref=S.get(r.refId);
    return [ref?.opponent || ref?.theme,fmtD(r.date),r.change];
  });
  return rows;
}
const pins = T => S.meta()['pins:'+T] || [];
const link = r => `<a class="jump" href="#/${r.path}">${icon(r.ic)}<span>${esc(r.label)}<small>${esc([r.type,r.detail].filter(Boolean).join(' · '))}</small></span></a>`;
export function shortcuts(T) {
  if (!pins(T).length) return '';
  const map=new Map(index(T).map(r=>[r.path,r]));
  const favourites=pins(T).map(k=>map.get(k)).filter(Boolean);
  return favourites.length ? `<section class="saved"><h2>Pinned</h2>${favourites.map(link).join('')}</section>` : '';
}
export function find(team) {
  if (!team || document.querySelector('#scrim')) return;
  const T=team.id, rows=index(T);
  const box=sheet(`<div class="finder"><div class="row nowrap"><label class="grow h3" for="lookup">Search ${esc(team.name)}</label><button class="btn icon" aria-label="Close search">${icon('x')}</button></div>
    <input id="lookup" type="search" placeholder="Player, board, fixture, drill or page" autocomplete="off" autofocus>
    <div class="tiny muted" role="status"></div><div class="hits"></div></div>`);
  const field=box.querySelector('input'), hits=box.querySelector('.hits');
  box.querySelector('button').onclick=closeSheet;
  function draw() {
    const terms=field.value.trim().toLowerCase().split(/\s+/);
    const paths=new Set(rows.map(r=>r.path));
    const saved=pins(T).filter(path=>paths.has(path));
    const matches=rows.filter(r=>terms.every(word=>r.key.includes(word)));
    matches.sort((a,b)=>Number(saved.includes(b.path))-Number(saved.includes(a.path)) ||
      Number(b.label.toLowerCase().startsWith(terms[0]))-Number(a.label.toLowerCase().startsWith(terms[0])));
    box.querySelector('[role=status]').textContent = !matches.length ? 'No matches. Try a shorter name.' :
      terms[0] ? matches.length+' results' : 'Use the star to pin a shortcut to Home.';
    hits.innerHTML=matches.map(r=>`<div>${link(r)}<button class="pin" aria-label="Pin ${esc(r.label)} to Home" aria-pressed="${saved.includes(r.path)}">${star}</button></div>`).join('');
    hits.querySelectorAll('.pin').forEach((btn,i)=>btn.onclick=()=>{
      const path=matches[i].path, list=pins(T).filter(path=>paths.has(path));
      if(!list.includes(path) && list.length>=6) return toast('Unpin a shortcut first. Home holds six.');
      const next=list.includes(path)?list.filter(k=>k!==path):[path,...list];
      S.setMeta('pins:'+T,next);
      btn.setAttribute('aria-pressed',String(next.includes(path)));
      const slot=document.querySelector('#favourites');
      if(slot) slot.innerHTML=shortcuts(T);
    });
    hits.scrollTop=0;
  }
  hits.onclick=e=>{ if(e.target.closest('a')) closeSheet(); };
  hits.onkeydown=e=>{
    if(!['ArrowDown','ArrowUp'].includes(e.key)) return;
    e.preventDefault();
    const links=[...hits.querySelectorAll('a')];
    const pos=links.indexOf(e.target)+(e.key==='ArrowUp'?-1:1);
    (links[Math.min(pos,links.length-1)] || field).focus();
  };
  field.oninput=draw;
  field.onkeydown=e=>{
    if(e.key==='Enter' && !e.isComposing) hits.querySelector('a')?.click();
    if(e.key==='ArrowDown'){ e.preventDefault(); hits.querySelector('a')?.focus(); }
  };
  draw();
}

export function planner(host,T) {
  const now=today();
  let start=addDays(now,-((new Date(now+'T12:00').getDay()+6)%7));
  const events=[
    ...S.sessions(T).map(s=>({kind:'session',id:s.id,date:s.date,time:s.time,title:s.theme || 'Training',cancelled:s.cancelled})),
    ...S.matches(T).map(m=>({kind:'match',id:m.id,date:m.date,time:m.ko,title:m.opponent?'v '+m.opponent:'Fixture',cancelled:m.cancelled}))
  ].filter(e=>e.date && !e.cancelled).sort((a,b)=>(a.time||'99').localeCompare(b.time||'99'));
  const date=d=>new Date(d+'T12:00');
  const label=d=>date(d).toLocaleDateString('en-GB',{day:'numeric',month:'short'});
  function show() {
    const end=addDays(start,6);
    host.innerHTML=`<div class="weekHead"><h2 aria-live="polite">${label(start)} to ${label(end)} ${date(end).getFullYear()}</h2>
      <button data-week="-1" aria-label="Previous week">${icon('back')}</button><button data-week="0">Today</button><button data-week="1" aria-label="Next week">${icon('chev')}</button></div>
      <div class="days">${Array.from({length:7},(_,i)=>{
        const d=addDays(start,i), list=events.filter(e=>e.date===d);
        return `<button data-date="${d}" aria-label="${fmtD(d)}, ${list.length} events" ${d===now?'aria-current="date"':''}>
          <small>${date(d).toLocaleDateString('en-GB',{weekday:'short'})}</small><b>${date(d).getDate()}</b>
          <span>${list.slice(0,3).map(e=>`<i class="${e.kind}"></i>`).join('')}</span></button>`;
      }).join('')}</div>
      <div class="agenda">${events.filter(e=>e.date>=start && e.date<=end).sort((a,b)=>a.date.localeCompare(b.date)).map(e=>
      `<a href="#/${e.kind}/${encodeURIComponent(e.id)}"><i class="${e.kind}"></i><b>${esc(e.title)}</b><span>${label(e.date)} ${esc(e.time||'')}</span></a>`).join('') || '<p>No fixtures or sessions this week.</p>'}</div>`;
  }
  host.onclick=e=>{
    const btn=e.target.closest('button'); if(!btn) return;
    if(btn.dataset.week!=null) {
      const n=+btn.dataset.week;
      start=n?addDays(start,n*7):addDays(now,-((date(now).getDay()+6)%7));
      show(); host.querySelector('[data-week="'+n+'"]').focus({preventScroll:true}); return;
    }
    const d=btn.dataset.date, list=events.filter(e=>e.date===d);
    const dialog=sheet(`<div class="stack"><div class="h2">${fmtD(d)}</div>
      ${list.map(e=>link({path:e.kind+'/'+encodeURIComponent(e.id),ic:e.kind==='match'?'match':'training',label:e.title,type:e.kind==='match'?'Match':'Training',detail:e.time})).join('') || '<p class="muted">Nothing scheduled.</p>'}
      ${canCreate(T)?'<button class="btn pri" data-new="session">Plan session</button><button class="btn" data-new="match">Add fixture</button>':''}
      <button class="btn" data-close>Close</button></div>`);
    dialog.querySelector('[data-close]').onclick=closeSheet;
    dialog.querySelectorAll('[data-new]').forEach(b=>b.onclick=()=>{
      closeSheet();
      if(S.team()?.id!==T || !canCreate(T)) return;
      if(b.dataset.new==='session') newSession(d); else newMatch(d);
    });
  };
  show();
}
