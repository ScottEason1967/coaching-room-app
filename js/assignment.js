import * as S from './store.js';
import { sheet, closeSheet, esc } from './util.js';
import { pack } from './sports/index.js';
import { jobKey } from './setpieces.js';

export const drillPerson = it => ['att','def','gk','neu'].includes(it?.kind);
const roleNames={GK:'Goalkeeper',CB:'Centre back',RB:'Right back',LB:'Left back',DM:'Defensive midfield',CM:'Central midfield',AM:'Attacking midfield',LW:'Left wing',RW:'Right wing',ST:'Striker',att:'Attacker',def:'Defender',neu:'Neutral',gk:'Goalkeeper'};
export const roleName=(team,it)=>pack(team).posLabel?.[it.role] || roleNames[it.role] || it.role || roleNames[it.kind] || 'Player';

// Work on the marker, not the person. A player may deliberately have a different
// position in another frame. The diagram, arrows and animation IDs never move.
export function planAssignment(frames, index, scope, marker, pid, drillTeam) {
  const read=it=>drillTeam ? it.assignments?.[drillTeam] : it.pid;
  const rows=[];
  frames.forEach((f,i)=>{
    if(scope==='one' && i!==index || scope==='rest' && i<index) return;
    const people=f.items.filter(it=>drillTeam ? drillPerson(it) : it.kind==='us');
    const slot=people.find(it=>it.id===marker);
    if(!slot || (read(slot)||null)===pid) return;
    const other=pid && people.find(it=>read(it)===pid);
    rows.push({i,slot,other,old:read(slot)||null,pid});
  });
  return rows;
}

export function applyAssignments(changes, board, drillTeam) {
  const jobs=board?.spJobs;
  const relabel=jobs ? changes.filter(c=>c.i===0).flatMap(c=>[c.slot,c.other].filter(Boolean))
    .map(it=>({it,old:jobKey(it),job:jobs[jobKey(it)]})) : [];
  function write(it,pid) {
    if(!drillTeam){
      if(!pid && !it.label && !it.jobSlot) it.jobSlot='marker-'+it.id;
      it.pid=pid; return;
    }
    if(pid) (it.assignments ||= {})[drillTeam]=pid;
    else if(it.assignments) delete it.assignments[drillTeam];
  }
  for(const {slot,other,old,pid} of changes) {
    if(other) write(other,old);
    write(slot,pid);
  }
  // Routine jobs are defined by the starting positions, never by a later frame.
  for(const {old} of relabel) delete jobs[old];
  for(const {it,job} of relabel) if(job!==undefined) jobs[jobKey(it)]=job;
}

// Drill library entries are reusable across teams. Only resolve this team's
// assignments and never send the underlying assignment map in a shared snapshot.
export function drillPicture(d,T) {
  const players=S.playerMap(T);
  return {...d,items:(d.items||[]).map(({assignments,...it})=>{
    const p=players[assignments?.[T]];
    return p && drillPerson(it) ? {...it,label:String(p.num??''),playerName:p.short || p.name} : it;
  })};
}

export function assignPlayer({team,board,drill,index=0,it,done}) {
  const T=team.id, frames=drill?[drill]:board.frames, pm=S.playerMap(T);
  const squad=S.players(T);
  const current=drill?it.assignments?.[T]:it.pid;
  const name=id=>pm[id]?.name || 'No player';
  const marker=x=>[roleName(team,x),x.label || x.slotNumber].filter(Boolean).join(' ');
  const role=marker(it);
  const read=x=>drill?x.assignments?.[T]:x.pid;

  const scopeOptions=frames.length>1?`<label class="field"><span>Apply to</span><select id="assignmentScope">
    <option value="one">This frame only (${index+1})</option>
    ${index+1<frames.length?`<option value="rest">This frame and later frames (${index+1} to ${frames.length})</option>`:''}
    <option value="all">All ${frames.length} frames</option></select></label>`:'';
  const box=sheet(`<div class="assignPanel stack tight">
    <div class="row between nowrap"><div><div class="eyebrow">${esc(role)}</div><div class="h2">${pm[current]?'Change player':'Assign player'}</div></div><button class="btn sm" id="swX">Cancel</button></div>
    <div class="small muted">${pm[current]?esc(name(current))+' is here.':'You can leave this position unnamed.'}${drill?' This applies to this drill wherever '+esc(team.name)+' use it.':''}</div>
    ${scopeOptions}
    ${squad.length?'<input id="playerQuery" type="search" placeholder="Find by name, number or position" aria-label="Search squad">':''}
    <div id="swapList"></div><div id="decision" aria-live="polite"></div>
    ${squad.length?'':'<p>No players in this squad yet. You can keep using positions.</p><a class="btn" href="#/squad">Add players to squad</a>'}
  </div>`);
  const $=q=>box.querySelector(q);
  const scope=()=>$('#assignmentScope')?.value || 'one';
  const list=$('#swapList');
  function changes(pid){return planAssignment(frames,index,scope(),it.id,pid,drill?T:null);}
  function draw(){
    $('#decision').replaceChildren();
    const query=($('#playerQuery')?.value||'').trim().toLowerCase();
    const rows=squad.filter(p=>[p.name,p.short,p.num,p.pos,p.pos2,team.sport==='futsal'?pack(team).posLabel?.[p.pos]:''].join(' ').toLowerCase().includes(query));
    const clear=changes(null).length ? `<button class="chooseRole" data-swap="">Remove name &middot; keep ${esc(role)}</button>`:'';
    list.innerHTML=clear+rows.map(p=>{
      const existing=frames[index].items.find(x=>read(x)===p.id);
      const label=existing===it?'Selected':existing?'At '+marker(existing):'';
      return `<button class="choosePlayer" data-swap="${esc(p.id)}" ${changes(p.id).length?'':'disabled'}>
        <b>${esc(p.num)}</b><span>${esc(p.name)}<small>${esc(p.pos||'')}</small></span><small>${esc(label)}</small></button>`;
    }).join('')+(query && !rows.length?'<p class="small">No matching players</p>':'');
  }
  function apply(rows){
    if(!box.isConnected || S.team()?.id!==T || S.roleIn(T)==='viewer') return;
    applyAssignments(rows,board,drill?T:null);
    closeSheet(); done();
  }
  list.onclick=e=>{
    const btn=e.target.closest('[data-swap]'); if(!btn || btn.disabled) return;
    const pid=btn.dataset.swap || null;
    const rows=changes(pid);
    if(!rows.length) return;
    if(rows.length===1 && !rows[0].other && !rows[0].old && scope()==='one') return apply(rows);
    list.querySelectorAll('button').forEach(b=>b.classList.toggle('chosen',b===btn));
    const line=({i,slot,other,old})=>{
      const effect=pid?name(pid)+' takes '+marker(slot)+'.':'Keep '+marker(slot)+' without a name.';
      const result=other?(old?name(old)+' takes '+marker(other)+'.':marker(other)+' becomes unnamed.'):old && pid?name(old)+' comes off.':'';
      return `<div>${drill?'':'Frame '+(i+1)+': '}${esc(effect+' '+result)}</div>`;
    };
    $('#decision').innerHTML=`<div class="assignmentImpact">${rows.map(line).join('')}</div>
      <button class="btn pri block" id="applyPlayer">${drill?'Apply to drill':'Apply to '+rows.length+' frame'+(rows.length>1?'s':'')}</button>`;
    $('#applyPlayer').onclick=()=>apply(rows);
    $('#applyPlayer').focus({preventScroll:true});
    $('#applyPlayer').scrollIntoView({block:'nearest'});
  };
  $('#swX').onclick=closeSheet;
  if($('#playerQuery')) $('#playerQuery').oninput=draw;
  if($('#assignmentScope')) $('#assignmentScope').onchange=draw;
  draw();
}
