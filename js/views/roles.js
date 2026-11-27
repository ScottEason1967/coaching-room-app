// Role cards (futsal): position chips, the Pride DNA attributes and principles, this position's set-piece jobs,
// practices that fit, and "Edit for our team". Layout R1 (Pivot), content from the England Futsal Pride DNA.
import * as S from '../store.js';
import { esc, icon, actions, sheet, closeSheet, toast, confirmSheet } from '../util.js';
import { sportId } from '../sports/index.js';
import { PILLARS, PRIDE_SRC, ROLES, ROLE_ORDER } from '../sports/futsal-roles.js';
import { roleContent, saveRole, resetRole, practicesFor, roleRec } from '../roles.js';
import { jobsFor, routineLine } from '../setpieces.js';

const CHIPS = ROLE_ORDER.concat('UNI');
const UNI_LAB = 'Universal';
const WORDING = own => `<span class="pill ${own ? 'lamp' : 'grey'}">${own ? 'Our wording' : 'Pride DNA wording'}</span>`;
const sec = (title, own, items, id) => `<div class="card stack tight" ${id ? `id="${id}"` : ''}><div class="row between nowrap"><div class="h3">${title}</div>${own == null ? '' : WORDING(own)}</div><ul class="small" style="margin:0;padding-left:18px;color:var(--text2)">${items.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>`;

export default function roles(el, [pos0], ctx) {
  const t = S.team(); const T = t.id;
  if (sportId(t) !== 'futsal') { ctx.setTop({ back: '#/model', title: 'Role cards' }); el.innerHTML = '<div class="empty">Role cards are for futsal teams. They come from England Futsal’s Pride DNA.</div>'; return; }
  const pos = CHIPS.includes(pos0) ? pos0 : CHIPS.includes(S.meta().rolePos) ? S.meta().rolePos : 'PIV';
  S.setMeta('rolePos', pos);
  const lab = pos === 'UNI' ? UNI_LAB : ROLES[pos].lab;
  ctx.setTop({ back: '#/model', title: 'The ' + lab.toLowerCase().replace(' (wing)', ''), sub: `${t.name} · role card${pos === 'UNI' ? '' : ' · shown on each ' + lab.toLowerCase().replace(' (wing)', '') + '’s player page'}` });
  const c = pos === 'UNI' ? null : roleContent(T, pos);
  const jobs = pos === 'UNI' ? [] : jobsFor(T, { pos });
  const prac = pos === 'UNI' ? [] : practicesFor(pos);
  el.innerHTML = `<div class="stack" style="max-width:820px">
    <div class="chips scroll" id="roleChips" role="tablist" aria-label="Positions">${CHIPS.map(k => `<a class="chip ${k === pos ? 'on' : ''}" role="tab" aria-selected="${k === pos}" href="#/roles/${k}" data-pos="${k}">${k === 'UNI' ? UNI_LAB : ROLES[k].lab}</a>`).join('')}</div>
    ${c ? `${sec('Role-specific attributes', c.ownAttrs, c.attrs, 'roleAttrs')}${sec('Key principles', c.ownPrinc, c.principles, 'rolePrinc')}`
      : `<div class="card small" id="uniNote">Universal players have no role of their own in the Pride DNA. Everyone is held to the four pillars below, and a universal player can use the card of the position they are covering.</div>`}
    <div class="card stack tight" id="pillars"><div class="row between nowrap"><div class="h3">The Pride DNA</div><span class="pill grey">Pride DNA wording</span></div>
      ${PILLARS.map(p => `<details><summary style="cursor:pointer;padding:4px 0"><b>${esc(p.lab)}</b> <span class="muted small">· ${esc(p.line)}</span></summary><ul class="small" style="margin:4px 0 6px;padding-left:18px;color:var(--text2)">${p.focus.map(f => `<li>${esc(f)}</li>`).join('')}</ul></details>`).join('')}</div>
    ${c ? `<div class="eyebrow">In our set pieces</div>${jobs.length ? `<div class="list" id="roleJobs">${jobs.map(({ b, job }) => `<a class="item" href="#/board/${b.id}"><span class="badge-num" style="border-radius:8px">${esc(b.spNum || '·')}</span><span class="grow"><span class="t" style="display:block">${esc(b.name)}</span><span class="s">${esc(routineLine(b))}${routineLine(b) ? ' · ' : ''}your job: ${esc(job)}</span></span><span class="chev" aria-hidden="true">›</span></a>`).join('')}</div>`
        : `<div class="empty" id="roleNoJobs">No jobs for this position in your routines yet. Give a ${esc(lab.toLowerCase().replace(' (wing)', ''))} a job in a routine’s “Everyone’s job” box (see <a href="#/setpieces">Set pieces</a>).</div>`}
      <div class="eyebrow">Practices for this role</div>
      <div class="list" id="rolePrac">${prac.map(p => `<a class="item" href="#/idea/${p.id}"><span class="grow"><span class="t" style="display:block">${esc(p.name)}</span><span class="s">${esc(p.src.who)}${p.src.where ? ' · ' + esc(p.src.where) : ''}</span></span><span class="chev" aria-hidden="true">›</span></a>`).join('')}</div>
      <p class="tiny muted" style="margin:0">Matched by theme from the practice library; the match is ours, not the Pride DNA’s.</p>
      <div class="row" style="gap:8px"><button class="btn pri grow" data-act="edit" id="roleEdit">${icon('pen')}Edit for our team</button></div>
      <label class="check"><input type="checkbox" id="roleShare" ${c.shared ? 'checked' : ''}> Show on player pages</label>` : ''}
    <div class="tiny muted" id="roleSrc">Source: <a href="${esc(PRIDE_SRC.url)}" target="_blank" rel="noopener">${esc(PRIDE_SRC.name)}</a> (${esc(PRIDE_SRC.where)}), pillars pp. 6 to 10 and role pages pp. 26 to 34. Starts as the Pride DNA’s own wording, like the game model’s sourced drafts. Edits save as your own wording and never change the Pride DNA text.</div></div>`;
  const sh = el.querySelector('#roleShare'); if (sh) sh.onchange = () => { saveRole(T, pos, { shared: sh.checked }); toast(sh.checked ? 'On player pages' : 'Off player pages'); };
  actions(el, { edit: () => editSheet(T, pos, c, () => ctx.refresh()) });
}

function editSheet(T, pos, c, done) {
  const el = sheet(`<div class="stack" id="roleEditSheet"><div class="h2">Edit the ${esc(ROLES[pos].lab.toLowerCase().replace(' (wing)', ''))} card for our team</div>
    <p class="small muted" style="margin:0">One point per line. This saves your own wording for ${esc((S.get(T) || {}).name || 'the team')}. The Pride DNA text is not changed, and you can reset to it.</p>
    <label class="field"><span>Role-specific attributes ${WORDING(c.ownAttrs)}</span><textarea id="reA" style="min-height:120px">${esc(c.attrs.join('\n'))}</textarea></label>
    <label class="field"><span>Key principles ${WORDING(c.ownPrinc)}</span><textarea id="reP" style="min-height:120px">${esc(c.principles.join('\n'))}</textarea></label>
    <div class="row" style="justify-content:space-between"><button class="btn danger" id="reR" ${c.ownAttrs || c.ownPrinc ? '' : 'disabled'}>Reset to the Pride DNA</button><div class="row"><button class="btn" id="reX">Cancel</button><button class="btn pri" id="reS">Save</button></div></div></div>`);
  const same = (txt, base) => txt.split('\n').map(x => x.trim()).filter(Boolean).join('\n') === base.join('\n');
  el.querySelector('#reX').onclick = closeSheet;
  el.querySelector('#reS').onclick = () => {
    const a = el.querySelector('#reA').value, p = el.querySelector('#reP').value; const base = ROLES[pos];
    const ls = x => x.split('\n').map(y => y.trim()).filter(Boolean);
    saveRole(T, pos, { attrs: same(a, base.attrs) ? null : ls(a), principles: same(p, base.principles) ? null : ls(p) });
    closeSheet(); toast('Saved as your wording'); done();
  };
  el.querySelector('#reR').onclick = async () => {
    closeSheet(); if (await confirmSheet('Go back to the Pride DNA wording?', 'Your own wording for this position is removed.', 'Reset', false)) { resetRole(T, pos); toast('Back to the Pride DNA wording'); done(); }
  };
}
