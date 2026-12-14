// Pitch, kit and touch canvas. Shared by the app and the player/staff view page.
// Board coordinates are metres on the team's playing surface (football 68 x 105, futsal 20 x 40),
// vertical, our goal at the bottom. The sizes come from sports/.
import { esc, uid } from './util.js';
import { pack, viewBoxFor, rotH } from './sports/index.js';
import football from './sports/football.js';

export const TEAM_COL = '#3D7BFF', GK_COL = '#2FB67A', OPP_COL = '#D63B3B';
import { GRASS_A, GRASS_B } from './sports/draw.js';

// The full playing surface for a team (or sport id); football if none is given.
export function pitchFull(t) { return pack(t).surface.draw(); }
// Colours that depend on the surface. Football has no theme and uses the constants below.
const themeOf = t => pack(t).theme || null;
export const surfaceBg = t => (themeOf(t) || {}).bg || '#16502F';
export const oppColour = t => (themeOf(t) || {}).opp || OPP_COL;
export const arrowColour = (style, t) => ((themeOf(t) || {}).arrows || {})[style] || (ARROWS[style] || ARROWS.pass).c;

export function areaBg(w, h, preset, sport) {
  if (preset === 'full') return pitchFull(sport);
  let s = ''; const band = Math.max(2, h / 10); const th = themeOf(sport); const lc = th ? th.line : '#fff';
  for (let y = 0, i = 0; y < h; y += band, i++) s += `<rect x="0" y="${y}" width="${w}" height="${Math.min(band, h - y)}" fill="${i % 2 ? (th ? th.courtA : GRASS_A) : (th ? th.courtB : GRASS_B)}"/>`;
  const L = `stroke="${lc}" stroke-width="0.3" fill="none" opacity=".85"`;
  if (preset === 'half') {
    s += pack(sport).surface.half.draw();
  } else {
    const g = w > 40 || h > 40 ? 10 : 5;
    for (let x = g; x < w; x += g) s += `<line x1="${x}" y1="0" x2="${x}" y2="${h}" stroke="${lc}" stroke-width=".08" opacity=".3"/>`;
    for (let y = g; y < h; y += g) s += `<line x1="0" y1="${y}" x2="${w}" y2="${y}" stroke="${lc}" stroke-width=".08" opacity=".3"/>`;
    s += `<rect x="0" y="0" width="${w}" height="${h}" stroke="${lc}" stroke-width=".25" fill="none" stroke-dasharray="1 .6"/>`;
  }
  return s;
}

export const ARROWS = {
  pass: { c: '#FFFFFF', d: '1.2 .8', w: .45, lab: 'Pass' },
  run: { c: '#FFD23F', d: '', w: .5, lab: 'Run' },
  dribble: { c: '#FF9F43', d: '.3 .5', w: .55, lab: 'Dribble' },
  press: { c: '#FF5C5C', d: '', w: .5, lab: 'Press' },
  shot: { c: '#E11D48', d: '', w: .8, lab: 'Shoot' }   // drawn red, solid and thick; following it moves the ball to its end
};
// Marker ids are prefixed per SVG so hidden or printed copies never clash.
let pfxN = 0; export const newPfx = () => 'm' + (++pfxN).toString(36) + Math.random().toString(36).slice(2, 5);
export function arrowDefs(pf = 'm', sport = null) {
  return `<defs>${Object.entries(ARROWS).map(([k, a]) => `<marker id="${pf}-${k}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="4" markerHeight="4" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="${arrowColour(k, sport)}"/></marker>`).join('')}<marker id="${pf}-sel" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="4" markerHeight="4" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="#00E5FF"/></marker></defs>`;
}
export function arrowSvg(a, sc, sel, pf = 'm', sport = null) {
  const st = ARROWS[a.style] || ARROWS.pass; const col = arrowColour(ARROWS[a.style] ? a.style : 'pass', sport);
  return `<g data-id="${a.id}" data-t="a"><line x1="${a.x1}" y1="${a.y1}" x2="${a.x2}" y2="${a.y2}" stroke="transparent" stroke-width="${3.2 * sc}"/><line x1="${a.x1}" y1="${a.y1}" x2="${a.x2}" y2="${a.y2}" stroke="${sel ? '#00E5FF' : col}" stroke-width="${st.w * sc}" stroke-dasharray="${st.d ? st.d.split(' ').map(n => n * sc).join(' ') : ''}" marker-end="url(#${pf}-${sel ? 'sel' : (ARROWS[a.style] ? a.style : 'pass')})" stroke-linecap="round"/></g>`;
}

export function tokenSvg(s, fill, num, name, tc = '#fff') {
  let h = `<circle r="${1 * s}" fill="${fill}" stroke="#fff" stroke-width="${.13 * s}"/>`;
  if (num !== '' && num != null) h += `<text font-size="${.95 * s}" text-anchor="middle" dy=".36em" fill="${tc}" font-weight="700" font-family="Barlow Condensed,Arial Narrow,sans-serif">${esc(num)}</text>`;
  if (name) h += `<text y="${1.85 * s}" font-size="${.72 * s}" text-anchor="middle" fill="#fff" stroke="rgba(0,0,0,.75)" stroke-width="${.22 * s}" paint-order="stroke" font-weight="600" font-family="Inter,Arial,sans-serif">${esc(name)}</text>`;
  return h;
}

export const EQUIP = {
  disc: { lab: 'Disc', draw: (it, s) => `<ellipse rx="${.55 * s}" ry="${.55 * s}" fill="${it.color || '#F2B705'}" stroke="#000" stroke-opacity=".35" stroke-width="${.08 * s}"/><circle r="${.18 * s}" fill="rgba(0,0,0,.25)"/>` },
  cone: { lab: 'Cone', draw: (it, s) => `<path d="M0 ${-1 * s} L${.7 * s} ${.6 * s} L${-.7 * s} ${.6 * s} Z" fill="${it.color || '#FF7A00'}" stroke="#000" stroke-opacity=".4" stroke-width="${.08 * s}"/><rect x="${-.85 * s}" y="${.55 * s}" width="${1.7 * s}" height="${.25 * s}" fill="${it.color || '#FF7A00'}"/>` },
  mannequin: { lab: 'Mannequin', draw: (it, s) => `<rect x="${-.75 * s}" y="${-.3 * s}" width="${1.5 * s}" height="${.6 * s}" rx="${.25 * s}" fill="#1a1a1a"/><circle r="${.35 * s}" fill="#444" stroke="#fff" stroke-width="${.06 * s}"/>` },
  pole: { lab: 'Pole', draw: (it, s) => `<circle r="${.3 * s}" fill="${it.color || '#E8E8E8'}" stroke="#000" stroke-width="${.1 * s}"/><circle r="${.1 * s}" fill="#000"/>` },
  hurdle: { lab: 'Hurdle', draw: (it, s) => `<rect x="${-.8 * s}" y="${-.15 * s}" width="${1.6 * s}" height="${.3 * s}" fill="${it.color || '#FFD23F'}" stroke="#000" stroke-width="${.06 * s}"/>` },
  ladder: { lab: 'Ladder', draw: (it, s) => { let r = `<rect x="${-.5 * s}" y="${-2 * s}" width="${1 * s}" height="${4 * s}" fill="none" stroke="#FFD23F" stroke-width="${.12 * s}"/>`; for (let i = 1; i < 8; i++) r += `<line x1="${-.5 * s}" x2="${.5 * s}" y1="${(-2 + i * .5) * s}" y2="${(-2 + i * .5) * s}" stroke="#FFD23F" stroke-width="${.1 * s}"/>`; return r; } },
  minigoal: { lab: 'Mini goal', draw: () => `<rect x="-0.9" y="-0.4" width="1.8" height="0.8" fill="rgba(255,255,255,.25)" stroke="#fff" stroke-width=".18"/>` },
  goal: { lab: 'Goal', draw: () => `<rect x="-3.66" y="-1" width="7.32" height="2" fill="rgba(255,255,255,.3)" stroke="#fff" stroke-width=".25"/>` },
  fgoal: { lab: 'Goal (3 m)', draw: () => `<rect x="-1.5" y="-.5" width="3" height="1" fill="rgba(255,255,255,.3)" stroke="#fff" stroke-width=".15"/>` },
  ball: { lab: 'Ball', draw: (it, s) => ballSvg(s) },
  att: { lab: 'Attacker', text: true, draw: (it, s) => tokenSvg(s, TEAM_COL, it.label || '', (it.playerName || it.role || '').slice(0,12)) },
  def: { lab: 'Defender', text: true, draw: (it, s) => tokenSvg(s, OPP_COL, it.label || '', (it.playerName || it.role || '').slice(0,12)) },
  neu: { lab: 'Neutral', text: true, draw: (it, s) => tokenSvg(s, '#F2B705', it.label || '', (it.playerName || it.role || '').slice(0,12), '#1b1400') },
  gk: { lab: 'Keeper', text: true, draw: (it, s) => tokenSvg(s, GK_COL, it.label || '', (it.playerName || it.role || '').slice(0,12)) },
  coach: { lab: 'Coach', text: true, draw: (it, s) => tokenSvg(s, '#222', it.label || 'C') },
  zone: { lab: 'Zone', draw: it => `<rect x="${-(it.zw || 6) / 2}" y="${-(it.zh || 4) / 2}" width="${it.zw || 6}" height="${it.zh || 4}" fill="rgba(255,255,255,.14)" stroke="#fff" stroke-width=".15" stroke-dasharray=".6 .4"/>` },
  text: { lab: 'Label', text: true, draw: (it, s) => `<text font-size="${1.1 * s}" text-anchor="middle" dy=".35em" fill="#fff" stroke="#000" stroke-width="${.18 * s}" paint-order="stroke" font-weight="700" font-family="Inter,Arial,sans-serif">${esc(it.label || 'Text')}</text>` }
};
export const CONE_COLOURS = ['#F2B705', '#FF7A00', '#3D7BFF', '#D63B3B', '#FFFFFF', '#2FB67A'];

// Formations in board coordinates: [role, x, y]. Order: GK, back line, midfield, front.
// A football that reads as a football at a glance: white ball, black centre panel, panels at the rim,
// seams between them, a dark outline and a soft shadow so it stands out on the grass.
function ballSvg(s) {
  const R = .6 * s, pt = (r, deg) => { const a = deg * Math.PI / 180; return [r * Math.cos(a), r * Math.sin(a)]; };
  const P = (r, deg) => pt(r, deg).map(v => v.toFixed(3)).join(',');
  const ring = [0, 1, 2, 3, 4].map(k => -90 + k * 72);
  const inner = .34 * R;
  const centre = `<polygon points="${ring.map(a => P(inner, a)).join(' ')}" fill="#151515"/>`;
  // Seams: from each corner of the centre panel out to a junction, then branching to the two rim
  // panels either side, which outlines the white hexagons the way a real ball looks.
  const ln = (a, b) => `<line x1="${a[0].toFixed(3)}" y1="${a[1].toFixed(3)}" x2="${b[0].toFixed(3)}" y2="${b[1].toFixed(3)}" stroke="#151515" stroke-width="${.04 * s}" stroke-linecap="round"/>`;
  const seams = ring.map(a => { const j = pt(.6 * R, a); return ln(pt(inner, a), j) + ln(j, pt(.78 * R, a + 21)) + ln(j, pt(.78 * R, a - 21)); }).join('');
  // Rim panels: the half-hidden pentagons round the edge, opposite each side of the centre panel.
  const rim = ring.map(a => a + 36).map(c => `<polygon points="${[P(R, c - 24), P(.78 * R, c - 15), P(.68 * R, c), P(.78 * R, c + 15), P(R, c + 24)].join(' ')}" fill="#151515"/>`).join('');
  return `<ellipse cx="${.1 * s}" cy="${.16 * s}" rx="${R}" ry="${R * .88}" fill="rgba(0,0,0,.35)"/>`
    + `<circle r="${R}" fill="#fff"/>${rim}${seams}${centre}<circle r="${R}" fill="none" stroke="#151515" stroke-width="${.07 * s}"/>`;
}

// Football's formations, shapes and areas live in sports/football.js; kept here under their old names
// so nothing that imports them changes.
export const FORMATIONS = football.systems, OPP_SHAPES = football.oppShapes, AREAS = football.areas;

export function drillScale(w, h) { return Math.max(.6, Math.min(2.2, Math.max(w, h) / 34)); }
export const BOARD_SC = 2.6;

// Board item drawing. players: id -> {num, name, short, pos}
export function boardItem(it, sc, players, sport = null) {
  if (it.kind === 'us') {
    const p = players && players[it.pid];
    const gk = p ? p.pos === 'GK' : it.role === 'GK';
    const name = p ? (p.short || p.name || '') : (it.role || '');
    return tokenSvg(sc, gk ? GK_COL : TEAM_COL, p ? p.num : (it.label || it.slotNumber || ''), name.length > 12 ? name.slice(0, 11) + '…' : name);
  }
  if (it.kind === 'opp') return tokenSvg(sc, oppColour(sport), it.label || '', '');
  const e = EQUIP[it.kind]; return e ? e.draw(it, sc) : '';
}
const isText = it => it.kind === 'us' || it.kind === 'opp' || (EQUIP[it.kind] && EQUIP[it.kind].text);

export function boardViewBox(orient, sport) { return viewBoxFor(sport, orient); }
export const boardScale = sport => pack(sport).surface.sc;

// Static SVG of one board frame (thumbnails, print, share page).
export function frameSvg(f, players, { orient = 'v', cls = '', style = '', overlay = '', underlay = '', hide = null, attrs = '', sport = null } = {}) {
  const sc = pack(sport).surface.sc; const pf = newPfx();
  const items = (f.items || []).filter(it => !hide || !hide(it)).map(it => `<g transform="translate(${it.x} ${it.y}) rotate(${(it.r || 0) + (orient === 'h' && isText(it) ? -90 : 0)})">${boardItem(it, sc, players, sport)}</g>`).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${boardViewBox(orient, sport)}" class="${cls}" style="background:${surfaceBg(sport)};${style}" ${attrs}>${arrowDefs(pf, sport)}<g transform="${orient === 'h' ? rotH(sport) : ''}">${pitchFull(sport)}${(f.arrows || []).map(a => arrowSvg(a, sc, false, pf, sport)).join('')}${underlay}${items}${overlay}</g></svg>`;
}
export function drillSvg(d, { cls = '', style = '' } = {}) {   // d.sport: futsal drills draw a futsal pitch
  const sc = drillScale(d.w, d.h); const pf = newPfx();
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-2 -2 ${d.w + 4} ${d.h + 4}" class="${cls}" style="background:${surfaceBg(d.sport)};${style}">${arrowDefs(pf, d.sport)}${areaBg(d.w, d.h, d.preset, d.sport)}${(d.arrows || []).map(a => arrowSvg(a, sc, false, pf, d.sport)).join('')}${(d.items || []).map(it => `<g transform="translate(${it.x} ${it.y}) rotate(${it.r || 0})">${(EQUIP[it.kind] || EQUIP.disc).draw(it, sc)}</g>`).join('')}</svg>`;
}

/* ---------- Touch canvas ----------
   o = { model(), size() -> [w,h], bg(), drawItem(it,sc), scale(), viewBox(), orient(),
         newItem(kind,x,y), changed(), onSelect(), locked() } */
export class Canvas {
  constructor(svg, o) {
    this.svg = svg; this.o = o; this.mode = 'select'; this.sel = null; this.selT = null; this.pf = newPfx();
    this.zoom = false; this.zc = null; // zoomed in: show half the area, centred on zc
    svg.addEventListener('pointerdown', e => this.down(e));
    svg.addEventListener('pointermove', e => this.move(e));
    svg.addEventListener('pointerup', e => this.up(e));
    svg.addEventListener('pointercancel', e => this.up(e));
    svg.addEventListener('contextmenu', e => e.preventDefault());
  }
  get m() { return this.o.model(); }
  baseBox() { return this.o.viewBox().trim().split(/\s+/).map(Number); }
  viewBoxNow() {
    const [x, y, w, h] = this.baseBox(); if (!this.zoom) return `${x} ${y} ${w} ${h}`;
    const nw = w / 2, nh = h / 2; const c = this.zc || [x + w / 2, y + h / 2];
    const nx = this.clamp(c[0] - nw / 2, x, x + w - nw), ny = this.clamp(c[1] - nh / 2, y, y + h - nh);
    this.zc = [nx + nw / 2, ny + nh / 2];
    return `${nx} ${ny} ${nw} ${nh}`;
  }
  setZoom(on) { this.zoom = !!on; if (!on) this.zc = null; this.render(); }
  // Move the zoom window by a fraction of its size.
  pan(dx, dy) { if (!this.zoom) return; const v = this.viewBoxNow().split(' ').map(Number); this.zc = [v[0] + v[2] / 2 + dx * v[2], v[1] + v[3] / 2 + dy * v[3]]; this.render(); }
  pt(e) {
    const g = this.svg.querySelector('#cg') || this.svg;
    const p = this.svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY;
    return p.matrixTransform(g.getScreenCTM().inverse());
  }
  clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  itemTransform(it) {
    const h = this.o.orient && this.o.orient() === 'h' && isText(it);
    return `translate(${it.x} ${it.y}) rotate(${(it.r || 0) + (h ? -90 : 0)})`;
  }
  render(over) {
    const m = over || this.m; const sc = this.o.scale();
    const vb = this.viewBoxNow(); this.svg.setAttribute('viewBox', vb);
    // A finger needs about 44 px. Hit circles are at least 22 px in radius on screen whatever the drawing scale.
    const rc = this.svg.getBoundingClientRect(); const vv = vb.split(' '); const pxPer = Math.min((rc.width || 0) / (+vv[2] || 1), (rc.height || 1e9) / (+vv[3] || 1)); const minR = pxPer ? 22 / pxPer : 0; this.minR = minR;
    const rot = this.o.orient && this.o.orient() === 'h' ? (this.o.rot ? this.o.rot() : rotH()) : '';
    const sp = this.o.sport ? this.o.sport() : null;
    let h = arrowDefs(this.pf, sp) + `<g id="cg" transform="${rot}"><g>${this.o.bg()}</g><g>`;
    (m.arrows || []).forEach(a => h += arrowSvg(a, sc, this.sel === a.id, this.pf, sp));
    // Faint rings: where players and the ball were on the frame before (drawn only on the real frame, never mid-play, never in pictures).
    if (!over && this.o.ghosts) (this.o.ghosts() || []).forEach(g => { const r = (g.ball ? .8 : 1.25) * sc; h += `<g class="ghost" pointer-events="none"><circle cx="${g.x}" cy="${g.y}" r="${r}" fill="none" stroke="rgba(0,0,0,.35)" stroke-width="${.2 * sc}"/><circle cx="${g.x}" cy="${g.y}" r="${r}" fill="none" stroke="#fff" stroke-opacity=".8" stroke-width="${.12 * sc}" stroke-dasharray="${.35 * sc} ${.25 * sc}"/></g>`; });
    if (this.origin) h += `<circle pointer-events="none" cx="${this.origin.x}" cy="${this.origin.y}" r="${2.1*sc}" fill="none" stroke="#fff" stroke-width="${.24*sc}" stroke-dasharray="${.5*sc} ${.25*sc}"/>`;
    if (this.drawing) h += arrowSvg(this.drawing, sc, false, this.pf, sp);
    h += '</g><g>';
    (m.items || []).forEach(it => {
      const big = it.kind === 'us' || it.kind === 'opp' || ['att', 'def', 'neu', 'gk', 'coach'].includes(it.kind);
      const hit = `<circle r="${Math.max((big ? 1.5 : it.kind === 'ball' ? .75 : 1.1) * sc, minR)}" fill="transparent"/>`;
      h += `<g data-id="${it.id}" data-t="i" transform="${this.itemTransform(it)}">${hit}${this.o.drawItem(it, sc)}${this.sel === it.id ? `<circle r="${1.5 * sc}" fill="none" stroke="#00E5FF" stroke-width="${.18 * sc}" stroke-dasharray="${.5 * sc} ${.3 * sc}"/>` : ''}</g>`;
    });
    h += '</g></g>'; this.svg.innerHTML = h;
  }
  // Bigger hit circles overlap on a phone, so the one drawn last would steal taps meant for its
  // neighbour. Pick the item whose centre is nearest the finger instead of trusting the DOM target.
  nearest(pt) {
    const sc = this.o.scale(); let best = null;
    (this.m.items || []).forEach(it => {
      if (it.kind === 'zone') return;
      const big = it.kind === 'us' || it.kind === 'opp' || ['att', 'def', 'neu', 'gk', 'coach'].includes(it.kind);
      const r = Math.max((big ? 1.5 : it.kind === 'ball' ? .75 : 1.1) * sc, this.minR || 0);
      const d = Math.hypot(pt.x - it.x, pt.y - it.y);
      if (d <= r && (!best || d < best.d)) best = { it, d };
    });
    // Arrows count too: most start at a player, and a player's big touch circle used to win every tap
    // near the line, so an arrow could hardly be selected on a phone. The closer of the two wins.
    const ar = Math.max(1.6 * sc, this.minR || 0);
    (this.m.arrows || []).forEach(a => {
      const dx = a.x2 - a.x1, dy = a.y2 - a.y1, L = dx * dx + dy * dy || 1;
      const t = Math.max(0, Math.min(1, ((pt.x - a.x1) * dx + (pt.y - a.y1) * dy) / L));
      const d = Math.hypot(pt.x - (a.x1 + t * dx), pt.y - (a.y1 + t * dy));
      if (d <= ar && (!best || d < best.d)) best = { it: a, d, arrow: true };
    });
    return best;
  }
  down(e) {
    if (this.o.locked && this.o.locked()) return;
    if (e.button && e.button !== 0) return;
    const pt = this.pt(e); let t = e.target.closest('[data-id]'); const W = this.o.size();
    if (!this.mode.startsWith('add:') && !this.mode.startsWith('arrow:')) { const near = this.nearest(pt); if (near) t = this.svg.querySelector(`[data-id="${near.it.id}"][data-t="${near.arrow ? 'a' : 'i'}"]`) || t; }
    try { this.svg.setPointerCapture(e.pointerId); } catch (_) {}
    if (this.mode.startsWith('add:')) {
      const it = this.o.newItem(this.mode.slice(4), +this.clamp(pt.x, 0, W[0]).toFixed(2), +this.clamp(pt.y, 0, W[1]).toFixed(2));
      if (it) { this.m.items.push(it); this.sel = it.id; this.selT = 'i'; this.o.changed(); this.render(); this.o.onSelect && this.o.onSelect(); }
      return;
    }
    if (this.mode.startsWith('arrow:')) {
      const style = this.mode.slice(6);
      const start = this.origin || this.o.arrowStart?.(pt, style, this.minR) || pt;
      this.pressPoint = { x:e.clientX, y:e.clientY };
      this.drawing = { id: uid(), style, x1: +start.x.toFixed(2), y1: +start.y.toFixed(2), x2: pt.x, y2: pt.y };
      return;
    }
    if (t) {
      this.sel = t.dataset.id; this.selT = t.dataset.t;
      if (this.selT === 'i') { const it = this.m.items.find(i => i.id === this.sel); if (it && !(this.o.pinned && this.o.pinned(it.id))) this.drag = { id: it.id, dx: pt.x - it.x, dy: pt.y - it.y, moved: false }; }
      this.render(); this.o.onSelect && this.o.onSelect();
    } else if (this.sel) { this.sel = null; this.selT = null; this.render(); this.o.onSelect && this.o.onSelect(); }
  }
  move(e) {
    if (!this.drag && !this.drawing) return;
    e.preventDefault();
    const pt = this.pt(e);
    if (this.drag) {
      const it = this.m.items.find(i => i.id === this.drag.id); if (!it) return; const W = this.o.size();
      it.x = +this.clamp(pt.x - this.drag.dx, -2, W[0] + 2).toFixed(2); it.y = +this.clamp(pt.y - this.drag.dy, -2, W[1] + 2).toFixed(2); if (!this.drag.moved && this.o.dragging) this.o.dragging(true); this.drag.moved = true;
      const g = this.svg.querySelector(`[data-id="${it.id}"]`); if (g) g.setAttribute('transform', this.itemTransform(it));
    } else { if (!this.drawing.moved && this.o.dragging) this.o.dragging(true); this.drawing.moved = true; this.drawing.x2 = +pt.x.toFixed(2); this.drawing.y2 = +pt.y.toFixed(2); this.render(); }
  }
  up(e) {
    if (this.drag) { const mv = this.drag.moved; if (mv) this.o.changed(); this.drag = null; if (mv && this.o.dragging) this.o.dragging(false); }
    if (this.drawing) {
      const a = this.drawing; this.drawing = null; delete a.moved; if (this.o.dragging) this.o.dragging(false);
      // Only board editors opt into snapped starts and two-tap drawing.
      if (this.o.arrowStart) {
        if (e.type === 'pointercancel') { this.render(); return; }
        const tap = Math.hypot(e.clientX-this.pressPoint.x, e.clientY-this.pressPoint.y) < 5;
        if (tap && !this.origin) {
          this.origin = {x:a.x1, y:a.y1};
          this.sel = null; this.render(); this.o.onSelect(); return;
        }
        this.origin = null;
        const end = this.pt(e);
        a.x2 = +end.x.toFixed(2); a.y2 = +end.y.toFixed(2);
      }
      if (Math.hypot(a.x2 - a.x1, a.y2 - a.y1) > .8) { this.m.arrows.push(a); this.sel = a.id; this.selT = 'a'; this.o.changed(); }
      this.render(); this.o.onSelect && this.o.onSelect();
    }
  }
  selected() {
    if (!this.sel) return null;
    return this.selT === 'a' ? this.m.arrows.find(a => a.id === this.sel) : this.m.items.find(i => i.id === this.sel);
  }
  remove() {
    if (!this.sel) return; const m = this.m;
    m.items = m.items.filter(i => i.id !== this.sel); m.arrows = m.arrows.filter(a => a.id !== this.sel);
    this.sel = null; this.o.changed(); this.render(); this.o.onSelect && this.o.onSelect();
  }
}

// Render any SVG element to a PNG blob.
export function svgToPng(svgEl, width = 1400, bg = '#16502F') {
  return new Promise((res, rej) => {
    try {
      const c0 = svgEl.cloneNode(true);
      c0.querySelectorAll('[stroke="#00E5FF"], .ghost').forEach(n => n.remove());
      const vb = svgEl.viewBox.baseVal; const H = Math.round(width * vb.height / vb.width);
      c0.setAttribute('width', width); c0.setAttribute('height', H); c0.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
      const img = new Image();
      img.onload = () => { const c = document.createElement('canvas'); c.width = width; c.height = H; const x = c.getContext('2d'); x.fillStyle = bg; x.fillRect(0, 0, width, H); x.drawImage(img, 0, 0, width, H); c.toBlob(b => b ? res(b) : rej(new Error('no blob')), 'image/png'); };
      img.onerror = rej;
      img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(c0));
    } catch (e) { rej(e); }
  });
}
