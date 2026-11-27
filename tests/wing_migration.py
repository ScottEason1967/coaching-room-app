# England Futsal names (Nov 2026): the wing is WNG / "Wing" and the fix is "Fix" (code FIX). Older data holding ALA
# keeps working: a one-time migration at load rewrites it, writes only what changed, and a second load writes nothing.
import asyncio, json
from playwright.async_api import async_playwright
U = 'http://localhost:8765/'
fails = []
def check(name, ok, extra=''):
    print(('ok   ' if ok else 'FAIL ') + name, extra)
    if not ok: fails.append(name)
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        ctx = await b.new_context(viewport={'width': 390, 'height': 844}, service_workers='block')
        pg = await ctx.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto(U + 'index.html'); await pg.wait_for_timeout(800)
        await pg.evaluate("import('./js/store.js').then(S => S.setMeta('startHereDone', true))")
        # a futsal team holding ALA data, written into storage before the app loads, like an older version left it
        inject = """(() => { if (sessionStorage.getItem('inj')) return; sessionStorage.setItem('inj', '1');
          const db = JSON.parse(localStorage.getItem('coachingroom.v1') || 'null') || { recs: {}, dirty: {}, meta: { seeded: true }, base: {}, pend: {} };
 const T = 'fz-mig'; const now = '2026-01-01T00:00:00.000Z';
          const R = r => { db.recs[r.id] = { team: T, upd: now, ...r }; db.base[r.id] = JSON.parse(JSON.stringify(db.recs[r.id])); };
          db.recs[T] = { id: T, kind: 'team', name: 'Futsal Mig', sport: 'futsal', formation: '3-1', upd: now }; db.base[T] = { ...db.recs[T] };
          R({ id: 'pl-a', kind: 'player', name: 'Wendy Wing', num: '7', pos: 'ALA', pos2: 'ALA' });
          R({ id: 'pl-b', kind: 'player', name: 'Pat Piv', num: '9', pos: 'PIV', pos2: 'FIX' });
          R({ id: 'bd-1', kind: 'board', name: 'Old routine', type: 'setpiece', sharePlayers: true, pos: 'ALA', spJobs: { ALA: 'ALA: stay wide', pl: 'Runs' },
              frames: [{ id: 'f1', name: 'Frame 1', items: [{ id: 'i1', kind: 'us', x: 3, y: 20, label: 'ALA', role: 'ALA' }, { id: 'i2', kind: 'us', x: 10, y: 20, label: 'FIX', role: 'FIX' }], arrows: [] }] });
          R({ id: 'rl-' + T + '-ALA', kind: 'role', pos: 'ALA', attrs: ['Stays wide'], principles: null, shared: true });
          db.meta.activeTeam = T; localStorage.setItem('coachingroom.v1', JSON.stringify(db)); })();"""
        await pg.close(); pg = await ctx.new_page(); pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.add_init_script(inject)
        await pg.goto(U + 'index.html'); await pg.wait_for_timeout(1000)
        g = lambda js: pg.evaluate("import('./js/store.js').then(S => (" + js + "))")
        pl = await g("S.get('pl-a')")
        check('player pos and pos2 now WNG', pl['pos'] == 'WNG' and pl['pos2'] == 'WNG', pl)
        check('another position is untouched (FIX stays FIX)', (await g("S.get('pl-b')"))['pos2'] == 'FIX')
        bd = await g("S.get('bd-1')")
        it = bd['frames'][0]['items']
        check('board pos, token role and label, set-piece job key and job text', bd['pos'] == 'WNG' and it[0]['role'] == 'WNG' and it[0]['label'] == 'WNG' and it[1]['role'] == 'FIX'
              and list(bd['spJobs'].keys()) == ['WNG', 'pl'] and bd['spJobs']['WNG'] == 'WNG: stay wide', bd)
        check('role card moves to rl-<team>-WNG, keeps its wording, the old id is gone', (await g("S.get('rl-fz-mig-WNG')"))['attrs'] == ['Stays wide'] and (await g("S.get('rl-fz-mig-WNG')"))['pos'] == 'WNG'
              and await g("!S.get('rl-fz-mig-ALA') || !!S.get('rl-fz-mig-ALA').del"))
        check('it shows as Wing in the squad', 'Wing' in await pg.evaluate("(async () => { location.hash = '#/squad'; await new Promise(r => setTimeout(r, 600)); return document.querySelector('.content').innerText; })()"))
        raw1 = await pg.evaluate("localStorage.getItem('coachingroom.v1')")
        # second load: nothing is written again
        await pg.reload(); await pg.wait_for_timeout(900)
        raw2 = await pg.evaluate("localStorage.getItem('coachingroom.v1')")
        d1, d2 = json.loads(raw1), json.loads(raw2)
        same = all(d1['recs'][k].get('upd') == d2['recs'][k].get('upd') for k in d1['recs'] if k in d2['recs']) and set(d1['recs']) == set(d2['recs'])
        check('a second load writes nothing (same records, same stamps)', same)
        check('no ALA left in a live record (apart from sync stamps)', 'ALA' not in json.dumps({k: {f: x for f, x in v.items() if f != '_f'} for k, v in d2['recs'].items() if not v.get('del')}))
        # pasted squads still import the old words
        pos = await pg.evaluate("""import('./js/views/squad.js').then(async Q => { const sp = await import('./js/sports/index.js'); const T = (await import('./js/store.js')).team();
          return Q.parseSquad('1 Sam Keeper GK\\n4 Ali Shah Fixo\\n10 Ben Lee Ala\\n11 Tom Roe Alas\\n12 Dan Fox Winger\\n13 Jo Roe ALA (WING)', sp.pack(T)).map(r => r.num + ':' + r.pos); })""")
        check('pasted squads with Fixo, Ala, Alas, Winger, ALA (WING) still import', pos == ['1:GK', '4:FIX', '10:WNG', '11:WNG', '12:WNG', '13:WNG'], pos)
        check('no page errors', not errs, errs)
        await b.close()
    print('FAILS:', fails)
asyncio.run(main())
