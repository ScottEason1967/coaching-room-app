# Scott, 27 Nov 2026: on a phone, tapping an arrow didn't select it. Most arrows start at a player, and the
# player's large touch circle won every tap near the line. Now the nearest thing to the finger wins, arrows
# included, and Delete in the bar that opens beside the selection removes it (no scrolling to the panel below).
# Editor redesign (27 Nov): the floating pitch Delete button is gone; the selection bar's Delete replaces it.
# Also: Next frame moves players and the ball along the arrows drawn on the frame before (Scott's idea).
import asyncio
from playwright.async_api import async_playwright
U = 'http://localhost:8765/'
fails = []
def check(name, ok, extra=''):
    print(('ok   ' if ok else 'FAIL ') + name, extra)
    if not ok: fails.append(name)
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        dev = {k: v for k, v in p.devices['iPhone 13'].items() if k != 'default_browser_type'}
        for sport in ['futsal', 'football']:
            ctx = await b.new_context(**dev, service_workers='block'); pg = await ctx.new_page(); errs = []
            pg.on('pageerror', lambda e: errs.append(str(e)))
            await pg.goto(U + 'index.html'); await pg.wait_for_timeout(800)
            await pg.evaluate("import('./js/store.js').then(S => S.setMeta('startHereDone', true))")
            await pg.evaluate("location.hash='#/team/new'"); await pg.wait_for_timeout(400)
            await pg.click(f'#tSp [data-sp="{sport}"]'); await pg.fill('#tN', 'T'); await pg.click('#tGo'); await pg.wait_for_timeout(600)
            # a player at the arrow's start and another close to its line, as on a real board
            if sport == 'futsal': P1, P2, A = (6, 30), (9.5, 24.5), (6, 30, 14, 20)
            else: P1, P2, A = (20, 80), (29, 66), (20, 80, 40, 55)
            bid = await pg.evaluate(f"""import('./js/store.js').then(S => S.create('board', S.team().id, {{ name: 'B', type: 'sketch', frames: [{{ id: 'f1', name: 'a',
                items: [{{ id: 'p1', kind: 'opp', x: {P1[0]}, y: {P1[1]}, label: '' }}, {{ id: 'p2', kind: 'opp', x: {P2[0]}, y: {P2[1]}, label: '' }}],
                arrows: [{{ id: 'a1', style: 'run', x1: {A[0]}, y1: {A[1]}, x2: {A[2]}, y2: {A[3]} }}] }}] }}).id)""")
            await pg.evaluate(f"location.hash='#/board/{bid}'"); await pg.wait_for_timeout(900)
            await pg.click('[data-tool=select]')
            # tap a point on the arrow 70% along its length (near the second player but closer to the line)
            pos = await pg.evaluate(f"""(() => {{ const s = document.querySelector('#pitch'); const m = s.getScreenCTM();
                const pt = s.createSVGPoint(); pt.x = {A[0]} + .7 * ({A[2]} - {A[0]}); pt.y = {A[1]} + .7 * ({A[3]} - {A[1]}); const q = pt.matrixTransform(m); return [q.x, q.y] }})()""")
            await pg.evaluate(f"window.scrollTo(0, scrollY + {pos[1]} - 400)"); await pg.wait_for_timeout(200)
            pos = await pg.evaluate(f"""(() => {{ const s = document.querySelector('#pitch'); const m = s.getScreenCTM();
                const pt = s.createSVGPoint(); pt.x = {A[0]} + .7 * ({A[2]} - {A[0]}); pt.y = {A[1]} + .7 * ({A[3]} - {A[1]}); const q = pt.matrixTransform(m); return [q.x, q.y] }})()""")
            await pg.mouse.click(pos[0], pos[1]); await pg.wait_for_timeout(300)
            h = await pg.evaluate("document.querySelector('#insp .h3') && document.querySelector('#insp .h3').textContent")
            check(f'{sport}: tapping the arrow line selects the arrow', h == 'Arrow', h)
            dis = await pg.evaluate("(() => { const b = document.querySelector('#selbar [data-bar=del]'); return !!b && !document.querySelector('#selbar').hidden && b.getBoundingClientRect().height >= 44 })()")
            check(f'{sport}: the selection bar (with Delete) shows beside the arrow once it is selected', dis is True)
            check(f'{sport}: no Delete button floats on the pitch any more', await pg.locator('.pitchbin, [data-railrm]').count() == 0)
            await pg.click('#selbar [data-bar=del]'); await pg.wait_for_timeout(300)
            n = await pg.evaluate(f"import('./js/store.js').then(S => [S.get('{bid}').frames[0].arrows.length, S.get('{bid}').frames[0].items.length])")
            check(f'{sport}: Delete removes the arrow and nothing else', n == [0, 2], n)
            # tapping right on the player still picks the player
            pos = await pg.evaluate(f"""(() => {{ const s = document.querySelector('#pitch'); const m = s.getScreenCTM();
                const pt = s.createSVGPoint(); pt.x = {P1[0]}; pt.y = {P1[1]}; const q = pt.matrixTransform(m); return [q.x, q.y] }})()""")
            await pg.evaluate(f"window.scrollTo(0, scrollY + {pos[1]} - 400)"); await pg.wait_for_timeout(200)
            pos = [pos[0], 400]
            await pg.mouse.click(pos[0], pos[1]); await pg.wait_for_timeout(300)
            sel = await pg.evaluate("[document.querySelector('#insp .h3') ? document.querySelector('#insp .h3').textContent : '', document.querySelector('#insp').innerText.slice(0, 60)]")
            check(f'{sport}: tapping a player still selects the player', sel[0] != 'Arrow' and 'Tap a player, arrow' not in sel[1], sel)
            check(f'{sport}: no page errors', not errs, errs)
            await ctx.close()
        # Next frame follows the arrows: run moves the runner, pass moves the ball, dribble moves both, locked arrows don't
        ctx = await b.new_context(**dev, service_workers='block'); pg = await ctx.new_page(); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto(U + 'index.html'); await pg.wait_for_timeout(800)
        await pg.evaluate("import('./js/store.js').then(S => S.setMeta('startHereDone', true))")
        await pg.evaluate("location.hash='#/team/new'"); await pg.wait_for_timeout(400)
        await pg.click('#tSp [data-sp="futsal"]'); await pg.fill('#tN', 'T'); await pg.click('#tGo'); await pg.wait_for_timeout(600)
        bid = await pg.evaluate("""import('./js/store.js').then(S => S.create('board', S.team().id, { name: 'B', type: 'sketch', frames: [{ id: 'f1', name: 'a',
            items: [{ id: 'r', kind: 'opp', x: 4, y: 30 }, { id: 'p', kind: 'opp', x: 10, y: 34 }, { id: 'bl', kind: 'ball', x: 10.6, y: 33.4 },
                    { id: 'd', kind: 'opp', x: 16, y: 30 }, { id: 'b2', kind: 'ball', x: 16.5, y: 29.5 }, { id: 'k', kind: 'opp', x: 10, y: 10 }],
            arrows: [{ id: 'a1', style: 'run', x1: 4, y1: 30, x2: 4, y2: 20 }, { id: 'a2', style: 'pass', x1: 10, y1: 34, x2: 4, y2: 20 },
                     { id: 'a3', style: 'dribble', x1: 16, y1: 30, x2: 16, y2: 24 }, { id: 'a4', style: 'run', x1: 10, y1: 10, x2: 10, y2: 4, keep: true }] }] }).id)""")
        await pg.evaluate(f"location.hash='#/board/{bid}'"); await pg.wait_for_timeout(900)
        await pg.click('[data-act=addFrame]'); await pg.wait_for_timeout(300); await pg.click('#nfMake'); await pg.wait_for_timeout(500)   # Next frame now opens a sheet; Make frame keeps 'follow the arrows' (on by default)
        f = await pg.evaluate(f"import('./js/store.js').then(S => {{ const f = S.get('{bid}').frames[1]; const o = {{}}; f.items.forEach(i => o[i.id] = [i.x, i.y]); return {{ o, a: f.arrows.map(a => a.id) }} }})")
        o = f['o']
        check('next frame: runner moved to the end of the run', o['r'] == [4, 20], o['r'])
        check('next frame: ball passed to the end of the pass, passer stays', o['bl'] == [4, 20] and o['p'] == [10, 34], (o['bl'], o['p']))
        check('next frame: dribbler and their ball both moved', o['d'] == [16, 24] and o['b2'] == [16.5, 23.5], (o['d'], o['b2']))
        check('next frame: a locked arrow moves nothing and stays', o['k'] == [10, 10] and f['a'] == ['a4'], (o['k'], f['a']))
        check('first frame unchanged', (await pg.evaluate(f"import('./js/store.js').then(S => S.get('{bid}').frames[0].items[0].y)")) == 30)
        check('follow arrows: no page errors', not errs, errs)
        await ctx.close()
        await b.close()
    print('FAILS:', fails)
asyncio.run(main())
