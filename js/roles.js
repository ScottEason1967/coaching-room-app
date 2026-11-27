// Role cards (futsal): the England Futsal Pride DNA wording, or the team's own wording where they have edited it.
// A team's edits live in a `role` record (id rl-<team>-<position>): attrs and principles are arrays of lines, or
// missing/null while the Pride DNA wording is in use; shared is false when the card is kept off player pages.
// The Pride DNA text itself (sports/futsal-roles.js) is never changed.
import * as S from './store.js';
import { ROLES, ROLE_ORDER, ROLE_THEMES } from './sports/futsal-roles.js';
import * as FZ from './sports/futsal-library.js';

export const roleId = (T, pos) => `rl-${T}-${pos}`;
export const roleRec = (T, pos) => S.get(roleId(T, pos));
export const hasCard = pos => !!ROLES[pos];
const lines = a => Array.isArray(a) ? a.map(x => String(x).trim()).filter(Boolean) : null;
// The card as it should be shown: ownAttrs / ownPrinc say whether the team's wording is in use.
export function roleContent(T, pos) {
  const base = ROLES[pos]; if (!base) return null; const r = roleRec(T, pos) || {};
  const a = lines(r.attrs), p = lines(r.principles);
  return { pos, lab: base.lab, attrs: a && a.length ? a : base.attrs, principles: p && p.length ? p : base.principles, ownAttrs: !!(a && a.length), ownPrinc: !!(p && p.length), shared: r.shared !== false };
}
// Save the team's wording (null for a field to go back to the Pride DNA's). Creates the record the first time.
export function saveRole(T, pos, patch) {
  const cur = roleRec(T, pos) || { id: roleId(T, pos), kind: 'role', team: T, pos };
  return S.put({ ...cur, ...patch });
}
export const resetRole = (T, pos) => saveRole(T, pos, { attrs: null, principles: null });
// Practices from the futsal library that fit a role, by theme. Set-piece routines are left out (they have their own screen).
export function practicesFor(pos, n = 5) {
  const th = ROLE_THEMES[pos] || []; const seen = new Set(); const out = [];
  FZ.DRILL_TEMPLATES.filter(d => d.type !== 'Set piece').forEach(d => { if (d.themes.some(t => th.includes(t)) && !seen.has(d.id)) { seen.add(d.id); out.push(d); } });
  return out.slice(0, n);
}
export { ROLE_ORDER };
