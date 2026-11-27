# Sports, phase 1 (Nov 2026): a team's sport decides its pitch, positions and systems. Football must be
# exactly as before; a futsal team gets a futsal pitch, positions and shapes; a team can have its own
# header colour; Newcastle Futsal's badge is built in; a brand-new account starts by setting up its own
# team and never sees the Thornaby example; a fresh device never overwrites the profile in the account.
import asyncio, re
from playwright.async_api import async_playwright
exec(open('staff.py').read().split('async def main():')[0])   # srv, device, sync, go, U, check, fails

FUTSAL = """async () => { const S = await import('./js/store.js'); return S.teams().find(t => t.sport === 'futsal') || null; }"""

async def local_checks(b):
    for w, h in [(1280, 900), (390, 844)]:
        pg = await b.new_page(viewport={'width': w, 'height': h}, service_workers='block')
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto(U + 'index.html'); await pg.wait_for_timeout(700)
        await pg.evaluate("import('./js/store.js').then(S => S.setMeta('startHereDone', true))")
        if w > 900:
            # Football unchanged
            fb = await pg.evaluate("""async () => { const P = await import('./js/pitch.js'); const S = await import('./js/store.js'); const B = await import('./js/views/board.js');
              const svg = P.frameSvg(S.get('bd-shape').frames[0], S.playerMap('t-thornaby'));
              const xi = B.autoXI('t-thornaby', '4-3-3 (6 + two 8s)'); const opp = B.oppItems('4-4-2');
              return { vb: svg.match(/viewBox="([^"]+)"/)[1], box: svg.includes('width="68" height="105"'), n: xi.length, gk: [xi[0].x, xi[0].y], opp: [opp.length, opp[0].x, opp[0].y], sport: S.team().sport || '' }; }""")
            check('football board: same pitch and viewBox as before', fb['vb'] == '-3 -4 74 113' and fb['box'], fb)
            check('football: eleven players from the 4-3-3, keeper where he was', fb['n'] == 11 and fb['gk'] == [34, 100], fb['gk'])
            check('football: opposition 4-4-2 mirrored as before', fb['opp'] == [11, 34, 5], fb['opp'])
            check('an existing team with no sport set is football', fb['sport'] in ('', 'football'))
            # Add a futsal team
            await go(pg, '#/team/new')
            check('Add a team asks for the sport first', await pg.locator('#tSp [data-sp="futsal"]').count() == 1)
            fb_opts = await pg.locator('#tF option').all_inner_texts()
            await pg.click('#tSp [data-sp="futsal"]')
            fs_opts = await pg.locator('#tF option').all_inner_texts()
            check('the system list follows the sport', '4-4-2' in fb_opts and '3-1' in fs_opts and '4-4-2' not in fs_opts, fs_opts)
            check('no copying a football game model into a futsal team', await pg.locator('#tP').count() == 0)
            await pg.fill('#tN', 'Newcastle Futsal'); await pg.click('#tGo'); await pg.wait_for_timeout(600)
            t = await pg.evaluate(FUTSAL)
            check('the futsal team is made with its sport and a futsal system', t and t['sport'] == 'futsal' and t['formation'] == '3-1', t and [t.get('sport'), t.get('formation')])
            # Squad
            await pg.evaluate("""async () => { const S = await import('./js/store.js'); const Q = await import('./js/views/squad.js'); const sp = await import('./js/sports/index.js');
              const T = S.team(); Q.parseSquad('1 Sam Keeper GK\\n4 Ali Shah Fixo\\n7 Joe Eason Pivot\\n10 Ben Lee Ala\\n11 Tom Roe Universal\\n12 Dan Fox', sp.pack(T)).forEach(r => S.create('player', T.id, { ...r, goals: [], obs: [] })); }""")
            pos = await pg.evaluate("import('./js/store.js').then(S => S.players(S.team().id).map(p => p.num + ':' + p.pos))")
            check('a pasted futsal squad maps positions (pasted Pivot, Fixo, Ala still import: Fix, Wing)', pos == ['1:GK', '4:FIX', '7:PIV', '10:WNG', '11:UNI', '12:'], pos)
            await go(pg, '#/home'); await go(pg, '#/squad')
            labels = await pg.locator('#squadList select').first.locator('option').all_inner_texts()
            check('the position list shows futsal names', 'Pivot' in labels and 'Fix' in labels and 'CB' not in labels, labels)
            check('the squad summary groups by futsal position', 'Pivot' in await pg.inner_text('#squadSum') and 'Midfield' not in await pg.inner_text('#squadSum'))
            # Board
            bid = await pg.evaluate("""async () => { const S = await import('./js/store.js'); const B = await import('./js/views/board.js'); const T = S.team();
              return S.create('board', T.id, { name: 'Rotation', type: 'shape', sharePlayers: false, frames: [B.newBoardFrame(T.id, '3-1', 'Diamond (1-2-1)')] }).id; }""")
            await go(pg, '#/board/' + bid); await pg.wait_for_timeout(400)
            fz = await pg.evaluate("""(() => { const s = document.querySelector('#pitch'); const it = [...s.querySelectorAll('[data-t="i"]')];
              return { vb: s.getAttribute('viewBox'), area: !!s.querySelector('path[d*="A 6 6"]') }; })()""")
            items = await pg.evaluate(f"import('./js/store.js').then(S => S.get('{bid}').frames[0].items.map(i => i.kind + ':' + Math.round(i.x) + ',' + Math.round(i.y)))")
            us = [i for i in items if i.startswith('us:')]; opp = [i for i in items if i.startswith('opp:')]
            vb = [float(x) for x in fz['vb'].split()]
            check('futsal board: a 20 x 40 m pitch with the futsal penalty area', fz['area'] and sorted([round(vb[2], 1), round(vb[3], 1)]) == [21.8, 43.0], fz)
            check('futsal board: five a side, keeper in our goal, ball near our keeper', len(us) == 5 and len(opp) == 5 and 'us:10,38' in us and any(i.startswith('ball:10,37') for i in items), items)
            check('futsal board: our pivot played as the pivot', await pg.evaluate(f"""import('./js/store.js').then(S => {{ const f = S.get('{bid}').frames[0]; const u = f.items.find(i => i.kind === 'us' && i.role === 'PIV'); return !!u && S.get(u.pid) && S.get(u.pid).name === 'Joe Eason'; }})"""))
            check('futsal board: has Test it (switched on for futsal in the next stage, package D)', await pg.locator('#testB').count() == 1)
            await go(pg, '#/test/' + bid)
            check('Test it on a futsal board opens (no longer the coming-soon notice)', await pg.locator('#testOff').count() == 0)
            # Drill in a futsal team
            d = await pg.evaluate("""async () => { const D = await import('./js/views/drill.js'); const d = D.newDrill(); return { sport: d.sport, w: d.w, h: d.h, id: d.id }; }""")
            await go(pg, '#/drill/' + d['id'])
            areas = await pg.locator('#area option').all_inner_texts()
            check('a drill made in a futsal team is a futsal drill with futsal areas', d['sport'] == 'futsal' and 'Full pitch' in areas and 'Final third' not in areas, [d, areas])
            # Team page
            await go(pg, '#/teamhome')
            check('Team page groups the squad by futsal position', 'Pivot' in await pg.inner_text('#tSquad'))
            # Header colour and badge
            nav0 = await pg.evaluate("Math.round(document.querySelector('#topbar .topnav').getBoundingClientRect().left)")
            badge = await pg.evaluate("(() => { const i = document.querySelector('#topbar .hbadge img'); return i ? [i.getAttribute('src'), getComputedStyle(i).borderRadius] : null; })()")
            check('Newcastle Futsal badge built in, shown square with rounded corners', badge and badge[0].endswith('badge-newcastle-futsal.jpg') and badge[1] not in ('50%', '0px'), badge)
            await go(pg, '#/team/' + t['id'])
            await pg.click('[data-col="#0287E4"]'); await pg.wait_for_timeout(300)
            bg = await pg.evaluate("getComputedStyle(document.querySelector('#topbar')).backgroundImage")
            check('a team header colour is used (darkened for readable white text)', 'gradient' in bg and 'rgb(2, 116, 195)' in bg and 'rgb(14, 26, 51)' not in bg, bg[:120])
            check('the sport is shown in Team details', 'Futsal' in await pg.inner_text('#tSport'))
            await pg.evaluate("import('./js/store.js').then(S => S.setTeam('t-thornaby'))"); await go(pg, '#/teamhome')
            bg2 = await pg.evaluate("getComputedStyle(document.querySelector('#topbar')).backgroundImage")
            nav1 = await pg.evaluate("Math.round(document.querySelector('#topbar .topnav').getBoundingClientRect().left)")
            check('Thornaby keeps the navy header', 'rgb(14, 26, 51)' in bg2, bg2[:80])
            check('the tabs stay put whichever team', nav0 == nav1, [nav0, nav1])
            cw = await pg.evaluate("import('./js/util.js').then(U => [U.contrastWhite(U.readableColour('#0287E4')), U.contrastWhite(U.readableColour('#FFE000'))])")
            check('any chosen colour gives white text at least 4.5:1', all(c >= 4.5 for c in cw), cw)
        else:
            await go(pg, '#/team/new'); await pg.click('#tSp [data-sp="futsal"]'); await pg.fill('#tN', 'Newcastle Futsal'); await pg.click('#tGo'); await pg.wait_for_timeout(500)
            bid = await pg.evaluate("""async () => { const S = await import('./js/store.js'); const B = await import('./js/views/board.js'); const T = S.team();
              return S.create('board', T.id, { name: 'Shape', type: 'shape', sharePlayers: false, frames: [B.newBoardFrame(T.id, '3-1', '')] }).id; }""")
            await go(pg, '#/board/' + bid); await pg.wait_for_timeout(400)
            r = await pg.evaluate("(() => { const b = document.querySelector('#pitch').getBoundingClientRect(); return [b.width, b.height, innerWidth]; })()")
            check('phone: the futsal board fits the screen width', r[0] <= r[2] and r[1] > r[0], r)
            await pg.screenshot(path='/tmp/futsal-board-390.png')
        check(f'{w}: no page errors', not errs, errs)
        await pg.close()

async def cloud_checks(b):
    # A brand-new account signing in on a fresh device
    srv.op_signup({'email': 'coach@newcastle.example', 'password': 'futsal-pass-1'})
    pg = await device(b, example=False); await pg.set_viewport_size({'width': 1280, 'height': 900})
    await pg.goto(U + 'index.html'); await pg.wait_for_timeout(600)
    await pg.fill('#cE', 'coach@newcastle.example'); await pg.fill('#cP', 'futsal-pass-1'); await pg.click('#cIn'); await pg.wait_for_timeout(1800)
    body = await pg.evaluate('document.body.innerText')
    check('new account: starts on Set up your team', 'set up your team' in body.lower() and await pg.locator('#newTeam').count() == 1, body[:200])
    check('new account: nothing of Thornaby, Joe or the dummy squad', not re.search(r'Thornaby|Player 1\b', body) and 'JE' not in await pg.evaluate("document.querySelector('#topbar').innerText"))
    uid = srv.users['coach@newcastle.example'][1]['id']
    check('new account: no example data uploaded', not any(r['owner'] == uid and r['kind'] in ('team', 'player', 'board', 'principle') for r in srv.items.values()))
    await pg.fill('#tMe', 'Rob Smith'); await pg.click('#tSp [data-sp="futsal"]'); await pg.fill('#tN', 'Newcastle Futsal'); await pg.click('#tGo'); await pg.wait_for_timeout(500)
    await sync(pg)
    teams = [r for r in srv.items.values() if r['owner'] == uid and r['kind'] == 'team']
    check('new account: the futsal team reaches the account', len(teams) == 1 and teams[0]['data'].get('sport') == 'futsal', [t['data'].get('name') for t in teams])
    check('new account: their name on their profile', (srv.items.get('coach:' + uid) or {}).get('data', {}).get('name') == 'Rob Smith')
    check('new account: no page errors', not pg.errs, pg.errs)
    await pg.context.close()

    # An existing account on a fresh device must not overwrite its profile
    srv.op_signup({'email': 'joe@example.com', 'password': 'joe-pass-123'})
    J = await device(b)
    await J.goto(U + 'index.html'); await J.wait_for_timeout(600)
    await J.fill('#cE', 'joe@example.com'); await J.fill('#cP', 'joe-pass-123'); await J.click('#cIn'); await J.wait_for_timeout(1500)
    await J.evaluate("""import('./js/store.js').then(S => { const c = S.coach(); c.name = 'Joe Eason'; c.ratings = { plan: 3 }; c.ratingLog = [{ at: '2026-11-01', k: 'plan', v: 3 }]; S.put(c); })""")
    await sync(J); jid = srv.users['joe@example.com'][1]['id']
    await J.context.close()
    N = await device(b, example=False)
    await N.goto(U + 'index.html'); await N.wait_for_timeout(600)
    await N.fill('#cE', 'joe@example.com'); await N.fill('#cP', 'joe-pass-123'); await N.click('#cIn'); await N.wait_for_timeout(2000)
    await sync(N); await N.wait_for_timeout(300)
    prof = srv.items['coach:' + jid]['data']
    check('fresh device: the profile in the account is untouched', prof.get('name') == 'Joe Eason' and prof.get('ratings') == {'plan': 3} and len(prof.get('ratingLog') or []) == 1, {k: prof.get(k) for k in ('name', 'ratings')})
    local = await N.evaluate("import('./js/store.js').then(S => [S.coach().name, S.teams().map(t => t.name)])")
    check('fresh device: shows the account’s own profile and teams', local[0] == 'Joe Eason' and 'Thornaby FC Women' in local[1], local)
    check('fresh device: no page errors', not N.errs, N.errs)

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(ignore_default_args=['--hide-scrollbars'])
        await local_checks(b)
        await cloud_checks(b)
        await b.close()
    print('FAILS:', fails)
asyncio.run(main())
