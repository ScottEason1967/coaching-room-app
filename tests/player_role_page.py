# Player pages with role material (Nov 2026, next stage package C): a futsal pivot opens their link with a PIN and
# sees the pivot role card, boards tagged for pivots and their own jobs in the set pieces; other positions' boards,
# other players' jobs and private notes stay out. Same link-and-PIN pattern as sync_and_links.py.
import asyncio, json
from playwright.async_api import async_playwright
from mockserver import Server
U = 'http://localhost:8765/'
srv = Server(); MOCK = open('mocksb.js').read()
fails = []
def check(name, ok, extra=''):
    print(('ok   ' if ok else 'FAIL ') + name, extra)
    if not ok: fails.append(name)
async def device(b, w, h):
    ctx = await b.new_context(viewport={'width': w, 'height': h}, has_touch=True, service_workers='block')
    await ctx.expose_function('__srv', lambda op, p: srv.handle(op, p))
    await ctx.route('**/js/config.js', lambda r: r.fulfill(content_type='text/javascript', body="export default {url:'https://example.supabase.co',anonKey:'test-anon',exampleData:true};"))
    await ctx.route('**/vendor/supabase.js', lambda r: r.fulfill(content_type='text/javascript', body='/* blocked in test */'))
    await ctx.add_init_script(MOCK)
    pg = await ctx.new_page(); pg.errs = []
    pg.on('pageerror', lambda e: pg.errs.append(str(e)))
    return pg
def rec(pg, id): return pg.evaluate(f"(JSON.parse(localStorage.getItem('coachingroom.v1')).recs['{id}']||null)")
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        A = await device(b, 390, 844)
        srv.op_signup({'email': 'coach@example.com', 'password': 'correct-horse-1'})
        await A.goto(U + 'index.html'); await A.wait_for_timeout(700)
        await A.fill('#cE', 'coach@example.com'); await A.fill('#cP', 'correct-horse-1'); await A.click('#cIn'); await A.wait_for_timeout(1500)
        await A.evaluate("import('./js/store.js').then(S => S.setMeta('startHereDone', true))")
        await A.evaluate("location.hash='#/team/new'"); await A.wait_for_timeout(500)
        await A.click('#tSp [data-sp="futsal"]'); await A.fill('#tN', 'Newcastle Futsal'); await A.click('#tGo'); await A.wait_for_timeout(800)
        ids = await A.evaluate("""import('./js/store.js').then(S => { const T = S.team().id; const mk = (n, m, ps) => S.create('player', T, { num: n, name: m, short: '', pos: ps, pos2: '', foot: '', notes: n === 9 ? 'PRIVATE NOTE never shared' : '', goals: [], obs: [] }).id;
          return { gk: mk(1, 'Ali', 'GK'), fix: mk(4, 'Ben', 'FIX'), ala: mk(7, 'Cal', 'ALA'), joe: mk(9, 'Joe', 'PIV'), ala2: mk(11, 'Eli', 'ALA'), T }; })""")
        # a routine copied from the library (the pivot is named in the source), a pivot board, an ala board, an untagged board
        await A.evaluate("location.hash='#/setpieces'"); await A.wait_for_timeout(400)
        await A.click('[data-act="copy"][data-arg="fz-ki-2"]'); await A.wait_for_timeout(700)
        await A.evaluate("""import('./js/store.js').then(async S => { const B = await import('./js/views/board.js'); const T = S.team().id;
          const mk = (name, pos) => S.create('board', T, { name, type: 'shape', pos, sharePlayers: true, frames: [B.newBoardFrame(T, S.team().formation, '')] });
          mk('Pivot: play to feet', 'PIV'); mk('Ala: 1v1 wide', 'ALA'); mk('Everyone: our 3-1', ''); })""")
        # ordinary teammate's job must not show on Joe's page
        await A.evaluate("location.hash='#/player/" + ids['joe'] + "'"); await A.wait_for_timeout(400)
        await A.click('[data-act="link"]'); await A.wait_for_timeout(300); await A.click('#shMake'); await A.wait_for_timeout(900)
        pl = await rec(A, ids['joe']); tok = pl['share']['token']; pin = pl['share']['pin']
        snap = json.dumps(srv.shares[tok]['data'])
        check('snapshot has no private note', 'PRIVATE' not in snap)
        C = await device(b, 390, 844)
        await C.goto(U + 'view.html#' + tok); await C.wait_for_timeout(600)
        await C.fill('.pinbox input[data-i="0"]', pin); await C.wait_for_timeout(800)
        t = await C.inner_text('#vp'); up = t.upper()
        check('pivot page shows the pivot role card', await C.locator('#roleCard').count() == 1 and 'PIVOT' in up and 'Retains possession under pressure' in t and 'Connects with team-mates in the attacking third' in t, t[:300])
        check('role card names the source with a link', await C.locator('#roleCard a[href="https://www.englandfutsal.com/player-resources"]').count() == 1)
        check('pivot page shows boards tagged for pivots', 'PIVOT: PLAY TO FEET' in up)
        check('boards tagged for another position are not on the pivot page', 'ALA: 1V1 WIDE' not in up)
        check('untagged shared boards still show', 'EVERYONE: OUR 3-1' in up)
        check('their own set-piece job shows, on the routine and in the list', await C.locator('#setJobs').count() == 1 and 'Pivot: moves from the centre out to the wing' in t and 'Your job' in t.replace('YOUR JOB', 'Your job') or 'YOUR JOB' in up)
        check('another player\'s job (take the shot) is not shown as their job', 'Takes the shot if the pivot sets it up' not in await C.inner_text('#setJobs'))
        check('private note not on the page', 'PRIVATE' not in t)
        await C.screenshot(path='shots/player-role-page.png', full_page=True)
        # an ala sees the ala board, not the pivot one, and the ala card
        alaPl = await A.evaluate("import('./js/store.js').then(S => { const p = S.get('" + ids['ala'] + "'); return p.id })")
        await A.evaluate("location.hash='#/player/" + ids['ala'] + "'"); await A.wait_for_timeout(400)
        await A.click('[data-act="link"]'); await A.wait_for_timeout(300); await A.click('#shMake'); await A.wait_for_timeout(900)
        pa = await rec(A, ids['ala']); sa = json.dumps(srv.shares[pa['share']['token']]['data'])
        check('ala snapshot: ala card, ala board, no pivot board', '"lab": "Ala (wing)"' in sa and 'Ala: 1v1 wide' in sa and 'Pivot: play to feet' not in sa)
        # the team's wording and the share switches
        await A.evaluate("""import('./js/roles.js').then(R => { const T = %s; R.saveRole(T, 'PIV', { attrs: ['Hold it up with our back to goal'] }); })""" % json.dumps(ids['T']))
        await A.evaluate("import('./js/views/sharing.js').then(m => m.refreshPlayers(%s))" % json.dumps(ids['T'])); await A.wait_for_timeout(900)
        await C.click('#rf'); await C.wait_for_timeout(800); t = await C.inner_text('#vp')
        check('the team\'s own wording replaces the Pride DNA text on the page', 'Hold it up with our back to goal' in t and 'Retains possession under pressure' not in t and 'our wording' in t)
        await A.evaluate("""import('./js/roles.js').then(R => { const T = %s; R.saveRole(T, 'PIV', { shared: false }); })""" % json.dumps(ids['T']))
        await A.evaluate("import('./js/views/sharing.js').then(m => m.refreshPlayers(%s))" % json.dumps(ids['T'])); await A.wait_for_timeout(900)
        await C.click('#rf'); await C.wait_for_timeout(800); t = await C.inner_text('#vp')
        check('role card off for the position: not on the page, jobs and boards stay', await C.locator('#roleCard').count() == 0 and 'PIVOT: PLAY TO FEET' in t.upper() and await C.locator('#setJobs').count() == 1)
        await A.evaluate("""import('./js/roles.js').then(R => { const T = %s; R.saveRole(T, 'PIV', { shared: true }); const t = import('./js/store.js').then(S => { const tm = S.get(T); tm.playerShare = { principles: true, keys: true, setpieces: true, roles: false }; S.put(tm); }); })""" % json.dumps(ids['T']))
        await A.wait_for_timeout(300)
        await A.evaluate("import('./js/views/sharing.js').then(m => m.refreshPlayers(%s))" % json.dumps(ids['T'])); await A.wait_for_timeout(900)
        await C.click('#rf'); await C.wait_for_timeout(800)
        check('the Squad switch "Role card for their position" turns every card off', await C.locator('#roleCard').count() == 0)
        for pg in (A, C):
            if pg.errs: print(pg.errs)
        check('no page errors', not A.errs and not C.errs, A.errs + C.errs)
        await b.close()
    print('FAILS:', fails)
asyncio.run(main())
