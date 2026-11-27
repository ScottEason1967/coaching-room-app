# Futsal, phase 2 (Nov 2026): the futsal board on a phone (tools in a column beside the court, Full screen),
# the light-timber court with red lines and arrows that show on it, the futsal shapes (5 v 4, 4 v 5, presses),
# the futsal drill kit. Football boards must be exactly as before.
import asyncio
from playwright.async_api import async_playwright
exec(open('staff.py').read().split('async def main():')[0])   # srv, device, sync, go, U, check, fails

async def setup_futsal(pg):
    await pg.goto(U + 'index.html'); await pg.wait_for_timeout(700)
    await pg.evaluate("import('./js/store.js').then(S => S.setMeta('startHereDone', true))")
    await go(pg, '#/team/new'); await pg.click('#tSp [data-sp="futsal"]'); await pg.fill('#tN', 'Newcastle Futsal'); await pg.click('#tGo'); await pg.wait_for_timeout(500)
    await pg.evaluate("""async () => { const S = await import('./js/store.js'); const Q = await import('./js/views/squad.js'); const sp = await import('./js/sports/index.js');
      const T = S.team(); Q.parseSquad('1 Sam Keeper GK\\n4 Ali Shah Fixo\\n5 Jay Moss Fixo\\n7 Joe Eason Pivot\\n10 Ben Lee Ala\\n11 Tom Roe Ala\\n12 Dan Fox Universal', sp.pack(T)).forEach(r => S.create('player', T.id, { ...r, goals: [], obs: [] })); }""")
    return await pg.evaluate("""async () => { const S = await import('./js/store.js'); const B = await import('./js/views/board.js'); const T = S.team();
      const f1 = B.newBoardFrame(T.id, '3-1', 'Half-pitch press'); f1.arrows = [{ id: 'a1', style: 'pass', x1: 10, y1: 31, x2: 16, y2: 25.5 }, { id: 'a2', style: 'run', x1: 10, y1: 15, x2: 6, y2: 9 }];
      const f2 = B.newBoardFrame(T.id, '3-1', 'Half-pitch press'); f2.name = 'Frame 2'; const f3 = B.newBoardFrame(T.id, '3-1', ''); f3.name = 'Frame 3';
      return S.create('board', T.id, { name: '3-1 build-up', type: 'shape', sharePlayers: false, frames: [f1, f2, f3] }).id; }""")

async def run(b):
    errs = []
    pg = await b.new_page(viewport={'width': 390, 'height': 844}, service_workers='block'); pg.on('pageerror', lambda e: errs.append(str(e)))
    bid = await setup_futsal(pg)
    await go(pg, '#/board/' + bid); await pg.wait_for_timeout(500)
    m = await pg.evaluate("""(() => { const s = document.querySelector('#pitch').getBoundingClientRect(); const r = document.querySelector('#pitchrow .toolrail').getBoundingClientRect();
      const pr = document.querySelector('#pitchrow'); const tools = [...document.querySelectorAll('#pitchrow .tool')].map(t => { const b = t.getBoundingClientRect(); return [Math.round(b.left), Math.round(b.right), Math.round(b.height)]; });
      return { cw: s.width, ch: s.height, cl: s.left, cr: s.right, cb: s.bottom, rt: r.top, rl: r.left, rr: r.right, side: pr.classList.contains('side'), iw: innerWidth, tools, bg: document.querySelector('#pitch').parentNode.style.background, sw: document.documentElement.scrollWidth }; })()""")
    # Editor redesign (27 Nov): the tools are one bottom toolbar under the court (Move, Pass, Run, Dribble, Press, Shoot, Add), not a column beside it.
    check('phone: tools stand in one bar under the court, on screen', (not m['side']) and m['rt'] >= m['cb'] - 1 and m['rl'] >= -1 and m['rr'] <= m['iw'] + 1, m)
    check('phone: the court is clearly bigger than the old 209 px', m['cw'] >= 240, round(m['cw']))
    check('phone: every tool is at least 44 px high and on screen (seven of them)', all(t[2] >= 44 and t[1] <= m['iw'] for t in m['tools']) and len(m['tools']) == 7, m['tools'][:2])
    check('phone: nothing sideways to scroll', m['sw'] <= m['iw'], m['sw'])
    svg = await pg.evaluate("""(() => { const s = document.querySelector('#pitch'); const arr = [...s.querySelectorAll('[data-t="a"] line:last-child')].map(l => l.getAttribute('stroke'));
      const opp = [...s.querySelectorAll('[data-t="i"] circle[fill="#2B2F38"]')].length; const t = s.querySelectorAll('[data-t="i"] circle[fill="#D63B3B"]').length;
      const line = s.innerHTML.includes('#B3261E'); const white = (s.innerHTML.match(/stroke="#fff" stroke-width="0.12"/g) || []).length;
      return { bg: getComputedStyle(s.closest('.pitchwrap')).backgroundColor, arr, opp, red: t, line, court: s.innerHTML.includes('#D2A56E') }; })()""")
    check('futsal court: light timber with red lines', svg['court'] and svg['line'], svg)
    check('futsal arrows are dark on the timber (pass, run), not white or yellow', svg['arr'] == ['#1B1F27', '#0B3FB5'], svg['arr'])
    check('their players are charcoal, not red like the lines', svg['opp'] == 5 and svg['red'] == 0, [svg['opp'], svg['red']])
    await pg.screenshot(path='/tmp/futsal-phone-board.png')
    # Full screen
    await pg.click('[data-act="fsOn"]'); await pg.wait_for_timeout(400)
    f = await pg.evaluate("""(() => { const s = document.querySelector('#pitch').getBoundingClientRect(); const pr = document.querySelector('#pitchrow'); const tr = document.querySelector('#pitchrow .toolrail').getBoundingClientRect(); const bar = document.querySelector('#pitchrow .fsbar').getBoundingClientRect();
      return { w: s.width, top: s.top, bottom: s.bottom, fs: pr.classList.contains('fs'), tb: tr.bottom, tt: tr.top, barTop: bar.top, ih: innerHeight, over: document.body.style.overflow, count: document.querySelector('#fsCount').textContent }; })()""")
    check('full screen: the court is at least 360 px wide and fully on screen', f['fs'] and f['w'] >= 360 and f['top'] >= 40 and f['bottom'] <= f['tt'] + 1 and f['tb'] <= f['ih'] + 1, f)
    check('full screen: the page behind does not scroll', f['over'] == 'hidden')
    check('full screen: shows which frame', f['count'] == '1/3', f['count'])
    await pg.click('[data-act="fsNext"]'); await pg.wait_for_timeout(300)
    check('full screen: next frame works', await pg.inner_text('#fsCount') == '2/3')
    await pg.click('[data-tool="arrow:run"]'); await pg.wait_for_timeout(100)
    check('full screen: tools still work (Run selected)', await pg.evaluate("document.querySelector('[data-tool=\"arrow:run\"]').classList.contains('on')"))
    await pg.screenshot(path='/tmp/futsal-fullscreen.png')
    await pg.click('[data-act="fsOff"]'); await pg.wait_for_timeout(300)
    check('full screen: Done goes back', await pg.evaluate("!document.querySelector('#pitchrow').classList.contains('fs') && document.body.style.overflow === ''"))
    # Sideways
    await pg.click('[data-act="orient"]'); await pg.wait_for_timeout(300)
    check('sideways: tools go back above the court', await pg.evaluate("!document.querySelector('#pitchrow').classList.contains('side')"))
    await pg.click('[data-act="orient"]'); await pg.wait_for_timeout(300)
    # Shapes sheet
    await pg.click('[data-act="shape"]'); await pg.wait_for_timeout(400)
    n_us = await pg.locator('#usShapes [data-us]').count(); names = await pg.locator('#usShapes [data-us]').evaluate_all("els => els.map(e => e.dataset.us)")
    check('shapes: six of ours as small pictures', n_us == 6 and '5 v 4 (power play)' in names and '4 v 5 (defend)' in names and '1-2-1' in names, names)
    check('shapes: Theirs tab holds the presses and the flying keeper', await pg.evaluate("(() => { document.querySelector('[data-tab=\"opp\"]').click(); return [...document.querySelectorAll('#oppShapes [data-opp]')].map(e => e.dataset.opp); })()") == ['Diamond (1-2-1)', 'Box (2-2)', '3-1', '4-0', 'Full-pitch press', 'Half-pitch press', 'Low block (4-0)', 'Flying keeper (4 v 5)'])
    await pg.screenshot(path='/tmp/futsal-shapes-theirs.png')
    await pg.click('#oppShapes [data-opp="Full-pitch press"]'); await pg.wait_for_timeout(400)
    opp = await pg.evaluate(f"import('./js/store.js').then(S => S.get('{bid}').frames[0].items.filter(i => i.kind === 'opp').map(i => [i.label, Math.round(i.x), Math.round(i.y)]))")
    check('full-pitch press: five of them, the pivot up at our keeper', len(opp) == 5 and min(o[2] for o in opp if o[0] == 'PIV') >= 30 and sum(1 for o in opp if o[2] > 20) >= 4, opp)
    await pg.click('[data-act="shape"]'); await pg.wait_for_timeout(600)
    await pg.screenshot(path='/tmp/futsal-shapes-ours.png')
    await pg.click('#usShapes [data-us="5 v 4 (power play)"]'); await pg.wait_for_timeout(600)
    us = await pg.evaluate(f"import('./js/store.js').then(S => S.get('{bid}').frames[1].items.filter(i => i.kind === 'us').map(i => [i.role, Math.round(i.y), i.pid]))")
    gk = [u for u in us if u[0] == 'GK'][0]
    check('5 v 4 (put on frame 2): five players, our keeper plays out up the pitch', len(us) == 5 and gk[1] < 26 and all(u[2] for u in us), us)
    pos = await pg.evaluate("(() => { const s = document.querySelector('#pitch'); return s.querySelectorAll('circle[fill=\"#2FB67A\"]').length; })()")
    check('5 v 4: the keeper is still drawn green', pos >= 1, pos)
    await pg.screenshot(path='/tmp/futsal-power-play.png')
    # Base system list
    await go(pg, '#/team/' + await pg.evaluate("import('./js/store.js').then(S => S.team().id)")); await pg.wait_for_timeout(300)
    opts = await pg.locator('[data-f="formation"] option').all_inner_texts()
    check('base system list: the four shapes, not the power play', opts == ['3-1', '4-0', '2-2', '1-2-1'], opts)
    # Drill kit
    d = await pg.evaluate("import('./js/views/drill.js').then(D => D.newDrill().id)")
    await go(pg, '#/drill/' + d)
    kit = await pg.locator('[data-tool]').evaluate_all("els => els.map(e => e.dataset.tool)")
    check('futsal drill kit: a 3 m goal, no football goal, hurdles or ladders', 'fgoal' in kit and 'goal' not in kit and 'ladder' not in kit and 'hurdle' not in kit, kit)
    # Print, image
    await go(pg, '#/board/' + bid)
    html = await pg.evaluate("import('./js/pitch.js').then(P => import('./js/store.js').then(S => P.frameSvg(S.get('" + bid + "').frames[0], S.playerMap(S.team().id), { sport: S.team() })))")
    check('printed and shared pictures use the timber court too', '#C99B63' in html and '#D2A56E' in html and '#2B2F38' in html)
    check('no page errors (futsal)', not errs, errs)
    await pg.close()

    # Football is exactly as before
    fp = await b.new_page(viewport={'width': 390, 'height': 844}, service_workers='block'); fe = []; fp.on('pageerror', lambda e: fe.append(str(e)))
    await fp.goto(U + 'index.html'); await fp.wait_for_timeout(700)
    await fp.evaluate("import('./js/store.js').then(S => S.setMeta('startHereDone', true))")
    await go(fp, '#/board/bd-shape'); await fp.wait_for_timeout(500)
    ff = await fp.evaluate("""(() => { const s = document.querySelector('#pitch'); const h = s.innerHTML; const r = s.getBoundingClientRect();
      return { row: !!document.querySelector('#pitchrow'), fsb: !!document.querySelector('.fsbtn'), grass: h.includes('#1F6B3F'), timber: h.includes('#D2A56E'), bg: s.parentNode.style.background, opp: h.includes('#D63B3B'), tool: !!document.querySelector('.toolrail') && !document.querySelector('#pitchrow'), w: r.width }; })()""")
    check('football board: no tool column, no Full screen, grass and red opponents as before', not ff['row'] and not ff['fsb'] and ff['grass'] and not ff['timber'] and ff['tool'], ff)
    ar = await fp.evaluate("""import('./js/pitch.js').then(P => import('./js/store.js').then(S => { const f = S.get('bd-shape').frames[0]; const h = P.frameSvg(f, S.playerMap('t-thornaby'), { sport: 't-thornaby' }); return { bg: h.includes('background:#16502F'), arrows: P.arrowColour('pass', null) + P.arrowColour('run', 't-thornaby'), opp: P.oppColour(null) }; }))""")
    check('football: the same background, white pass arrows, yellow runs, red opposition', ar['bg'] and ar['arrows'] == '#FFFFFF#FFD23F' and ar['opp'] == '#D63B3B', ar)
    check('no page errors (football)', not fe, fe)
    await fp.close()

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(ignore_default_args=['--hide-scrollbars'])
        await run(b)
        await b.close()
    print('FAILS:', fails)
asyncio.run(main())
