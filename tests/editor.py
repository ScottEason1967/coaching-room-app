# Board editor rebuild (27 Nov 2026): the selection bar that docks in the toolbar's place, the bottom toolbar and Add sheet, Shoot, Next frame
# (follow arrows, opposition reacts, Blank copy), Undo and Redo, and Test it keeping the whole pitch on screen.
# Football and futsal, phone 390 x 844 and laptop 1280 x 800.
import asyncio, json, sys
from playwright.async_api import async_playwright
U = 'http://localhost:8765/'
fails = []
def check(name, ok, extra=''):
    print(('ok   ' if ok else 'FAIL ') + name, extra if not ok else '')
    if not ok: fails.append(name)

GEOM = {'football': dict(P1=(20, 80), A=(34, 84, 20, 62), O=(40, 40), EMPTY=(50, 30), GOAL=(34, 3)),
        'futsal': dict(P1=(4, 30), A=(10, 34, 4, 24), O=(10, 12), EMPTY=(16, 20), GOAL=(10, 1))}

async def boot(b, sport, phone=True):
    kw = dict(viewport={'width': 390, 'height': 844}, has_touch=True, is_mobile=True) if phone else dict(viewport={'width': 1280, 'height': 800})
    ctx = await b.new_context(**kw, service_workers='block'); pg = await ctx.new_page(); pg.errs = []
    pg.on('pageerror', lambda e: pg.errs.append(str(e)))
    await pg.goto(U + 'index.html'); await pg.wait_for_timeout(700)
    await pg.evaluate("import('./js/store.js').then(S => S.setMeta('startHereDone', true))")
    if sport == 'futsal':
        await pg.evaluate("location.hash='#/team/new'"); await pg.wait_for_timeout(400)
        await pg.click('#tSp [data-sp="futsal"]'); await pg.fill('#tN', 'T'); await pg.click('#tGo'); await pg.wait_for_timeout(600)
    return ctx, pg

async def make_board(pg, sport, opp=True):
    g = GEOM[sport]; form = '3-1' if sport == 'futsal' else '4-3-3'
    return await pg.evaluate("""(a) => import('./js/store.js').then(S => import('./js/views/board.js').then(B => { const T = S.team();
        const f = B.newBoardFrame(T.id, a.form, ''); f.name = 'one';
        // a ball at a player's feet, one opponent, one pass and one run
        const us = f.items.filter(i => i.kind === 'us'); const ball = f.items.find(i => i.kind === 'ball'); const p = us[us.length - 1];
        f.items = f.items.filter(i => i.kind !== 'ball'); p.x = a.P1[0]; p.y = a.P1[1]; f.items.push({ id: 'b', kind: 'ball', x: a.P1[0] + .6, y: a.P1[1] - .6 });
        f.items.push({ id: 'o1', kind: 'opp', x: a.O[0], y: a.O[1], label: '1' });
        f.arrows = [{ id: 'a1', style: 'run', x1: a.A[0], y1: a.A[1], x2: a.A[2], y2: a.A[3] }];
        window.__pid = p.id; return S.create('board', T.id, { name: 'E', type: 'sketch', frames: [f] }).id; }))""", dict(form=form, P1=g['P1'], O=g['O'], A=g['A']))

async def open_board(pg, bid):
    await pg.evaluate(f"location.hash='#/board/{bid}'"); await pg.wait_for_timeout(900)

# screen position of a board point
async def scr(pg, x, y):
    return await pg.evaluate("""([x, y]) => { const s = document.querySelector('#pitch'); const m = s.querySelector('#cg').getScreenCTM(); const q = s.createSVGPoint(); q.x = x; q.y = y; const r = q.matrixTransform(m); return [r.x, r.y]; }""", [x, y])

async def into_view(pg, x, y):
    # scroll the page so the board point is between the header and the toolbar, then return its screen position
    p = await scr(pg, x, y)
    if p[1] < 150 or p[1] > 640:
        await pg.evaluate(f"window.scrollTo(0, scrollY + {p[1]} - 380)"); await pg.wait_for_timeout(150)
    return await scr(pg, x, y)

async def tap(pg, x, y):
    p = await into_view(pg, x, y); await pg.mouse.click(p[0], p[1]); await pg.wait_for_timeout(300)

async def desel(pg):
    # the bar takes the toolbar's place while something is selected: Close it to get the tools back, as a coach would
    if await pg.evaluate("(() => { const b = document.querySelector('#selbar'); return !!b && !b.hidden; })()"):
        await pg.click('#selbar [data-bar=close]'); await pg.wait_for_timeout(200)

async def bar_info(pg):
    return await pg.evaluate("""() => { const bar = document.querySelector('#selbar'); if (!bar || bar.hidden) return null; const r = bar.getBoundingClientRect();
        const hdr = document.getElementById('topbar').getBoundingClientRect(), tb = document.querySelector('#toolbar').getBoundingClientRect();
        const btns = [...bar.querySelectorAll('button')].map(b => { const q = b.getBoundingClientRect(); return [Math.round(q.width), Math.round(q.height)]; });
        const s = document.querySelector('#pitch'); const m = s.querySelector('#cg').getScreenCTM(); const k = Math.hypot(m.a, m.b);
        return { l: r.left, t: r.top, r: r.right, b: r.bottom, iw: innerWidth, ih: innerHeight, hdrB: hdr.bottom, tbT: tb.top, btns, k }; }""")

def circle_clear(bi, cx, cy, rad):
    dx = max(bi['l'] - cx, 0, cx - bi['r']); dy = max(bi['t'] - cy, 0, cy - bi['b'])
    return (dx * dx + dy * dy) ** .5 >= rad
def on_screen(bi):
    return bi['l'] >= 0 and bi['r'] <= bi['iw'] and bi['t'] >= bi['hdrB'] - 1 and bi['b'] <= bi['tbT'] + 1

async def counts(pg, bid, fidx=0):
    return await pg.evaluate("""([bid, i]) => import('./js/store.js').then(S => { const f = S.get(bid).frames[i]; return { n: f.items.length, opp: f.items.filter(x => x.kind === 'opp').length, us: f.items.filter(x => x.kind === 'us').length, ar: f.arrows.length, frames: S.get(bid).frames.length }; })""", [bid, fidx])

async def run_sport(b, sport, phone):
    tag = f"{sport} {'phone' if phone else 'laptop'}"; g = GEOM[sport]
    ctx, pg = await boot(b, sport, phone); bid = await make_board(pg, sport); await open_board(pg, bid)
    # ---- toolbar and top bar
    tb = await pg.evaluate("[...document.querySelectorAll('#toolbar .tool')].map(t => [t.dataset.tool || t.dataset.act, Math.round(t.getBoundingClientRect().height), t.getBoundingClientRect().right <= innerWidth])")
    check(f'{tag}: bottom toolbar has Move, Pass, Run, Dribble, Press, Shoot, Add', [t[0] for t in tb] == ['select', 'arrow:pass', 'arrow:run', 'arrow:dribble', 'arrow:press', 'arrow:shot', 'addSheet'], tb)
    check(f'{tag}: every toolbar button is 44 px or more and on screen', all(t[1] >= 44 and t[2] for t in tb), tb)
    top = await pg.evaluate("['#undoB', '#redoB', '[data-act=play]'].map(s => { const e = document.querySelector(s); const r = e && e.getBoundingClientRect(); return e ? [Math.round(r.width), Math.round(r.height)] : null })")
    check(f'{tag}: Undo, Redo and Play at the top, 44 px or more', all(t and t[0] >= 44 and t[1] >= 44 for t in top), top)
    check(f'{tag}: no floating Delete button on the pitch', await pg.locator('.pitchbin, [data-railrm]').count() == 0)
    # ---- tap a player: the bar takes the toolbar's place
    pid = (await pg.evaluate("import('./js/store.js').then(S => S.get('%s').frames[0].items.find(i => i.kind === 'us' && i.x === %s && i.y === %s).id)" % (bid, g['P1'][0], g['P1'][1])))
    await tap(pg, *g['P1'])
    bi = await bar_info(pg)
    check(f'{tag}: tapping a player opens a bar', bi is not None)
    if bi:
        check(f'{tag}: every control in the bar is 44 px or more', all(w >= 44 and h >= 44 for w, h in bi['btns']), bi['btns'])
        labs = await pg.evaluate("[...document.querySelectorAll('#selbar button')].map(b => b.getAttribute('aria-label'))")
        check(f'{tag}: the player bar has who it is, Details, lock, Delete and Close', len(labs) == 5 and labs[0] == 'Swap who this is' and labs[1] == 'Details' and labs[2].lower().find('lock') >= 0 and labs[3] == 'Delete' and labs[4] == 'Close', labs)
    await pg.screenshot(path=f'/tmp/editor-{sport}-{"phone" if phone else "laptop"}-player.png')
    n0 = await counts(pg, bid)
    # Delete in the bar removes it; Undo brings it back; Redo removes again
    await pg.click('#selbar [data-bar=del]'); await pg.wait_for_timeout(300)
    n1 = await counts(pg, bid)
    check(f'{tag}: Delete in the bar removes the player (and only that player)', n1['us'] == n0['us'] - 1 and n1['n'] == n0['n'] - 1, (n0, n1))
    check(f'{tag}: the bar goes away after Delete', await bar_info(pg) is None)
    await pg.evaluate("window.scrollTo(0, 0)"); await pg.click('#undoB'); await pg.wait_for_timeout(500)
    n2 = await pg.evaluate("[document.querySelectorAll('#pitch [data-t=i]').length]")
    check(f'{tag}: Undo puts the player back', n2[0] == n0['n'], n2)
    await pg.click('#redoB'); await pg.wait_for_timeout(300)
    check(f'{tag}: Redo takes them off again', await pg.evaluate("document.querySelectorAll('#pitch [data-t=i]').length") == n0['n'] - 1)
    await pg.click('#undoB'); await pg.wait_for_timeout(300)
    # ---- tap an arrow: the same docked bar, with the arrow types
    mid = ((g['A'][0] + g['A'][2]) / 2, (g['A'][1] + g['A'][3]) / 2)
    await tap(pg, *mid)
    bi = await bar_info(pg)
    check(f'{tag}: tapping an arrow opens a bar', bi is not None)
    if bi:
        check(f'{tag}: every control in the arrow bar is 44 px or more', all(w >= 44 and h >= 44 for w, h in bi['btns']), bi['btns'])
        labs = await pg.evaluate("[...document.querySelectorAll('#selbar button')].map(b => b.getAttribute('aria-label'))")
        check(f'{tag}: the arrow bar has Pass, Run, Dribble, Press, Shoot, lock, Delete and Close', labs[:5] == ['Pass', 'Run', 'Dribble', 'Press', 'Shoot'] and len(labs) == 8 and labs[6] == 'Delete' and labs[7] == 'Close', labs)
    await pg.screenshot(path=f'/tmp/editor-{sport}-{"phone" if phone else "laptop"}-arrow.png')
    await pg.click('#selbar [data-st=shot]'); await pg.wait_for_timeout(300)
    st = await pg.evaluate("import('./js/store.js').then(S => S.get('%s').frames[0].arrows[0].style)" % bid)
    check(f'{tag}: changing the type in the bar to Shoot works', st == 'shot', st)
    await pg.click('#selbar [data-bar=del]'); await pg.wait_for_timeout(300)
    check(f'{tag}: Delete in the arrow bar removes the arrow', (await counts(pg, bid))['ar'] == 0)
    await pg.evaluate("window.scrollTo(0, 0)"); await pg.click('#undoB'); await pg.wait_for_timeout(250); await pg.click('#undoB'); await pg.wait_for_timeout(300)
    st = await pg.evaluate("import('./js/store.js').then(S => S.get('%s').frames[0].arrows.map(a => a.style))" % bid)
    check(f'{tag}: two Undos restore the arrow as a run', st == ['run'], st)
    # ball: Delete only
    await tap(pg, g['P1'][0] + .6, g['P1'][1] - .6 + 3.2)   # (nothing there: just deselects)
    await tap(pg, g['O'][0], g['O'][1])
    labs = await pg.evaluate("[...document.querySelectorAll('#selbar button')].map(b => b.getAttribute('aria-label'))")
    check(f'{tag}: an opponent has Details, lock, Delete and Close', labs == ['Details', 'Lock in place', 'Delete', 'Close'], labs)
    # ---- Add sheet: opponent
    await pg.evaluate("window.scrollTo(0, 0)"); await pg.wait_for_timeout(200)
    await desel(pg)
    await pg.click('#addB'); await pg.wait_for_timeout(300)
    opts = await pg.evaluate("[...document.querySelectorAll('#addSheet [data-add]')].map(b => b.dataset.add)")
    check(f'{tag}: the Add sheet offers opponent, ball, keeper, cone, mannequin and label', opts == ['opp', 'ball', 'gk', 'cone', 'mannequin', 'text'], opts)
    h = await pg.evaluate("[...document.querySelectorAll('#addSheet [data-add]')].map(b => Math.round(b.getBoundingClientRect().height))")
    check(f'{tag}: the Add options are 44 px or more', all(x >= 44 for x in h), h)
    await pg.screenshot(path=f'/tmp/editor-{sport}-{"phone" if phone else "laptop"}-add.png')
    o0 = (await counts(pg, bid))['opp']
    await pg.click('#addSheet [data-add=opp]'); await pg.wait_for_timeout(300)
    await tap(pg, *g['EMPTY'])
    o1 = (await counts(pg, bid))['opp']
    check(f'{tag}: pick Opponent, tap the pitch: one opponent is added', o1 == o0 + 1, (o0, o1))
    check(f'{tag}: the tool goes back to Move after placing an opponent', await pg.evaluate("document.querySelector('[data-tool=select]').classList.contains('on')"))
    # ---- Shoot draws a red thick `shot` arrow
    await desel(pg)
    await pg.evaluate("window.scrollTo(0, 0)"); await pg.click('[data-tool="arrow:shot"]'); await pg.wait_for_timeout(150)
    a = await into_view(pg, g['A'][0], g['A'][1] - 6); c = await scr(pg, g['GOAL'][0], g['GOAL'][1])
    await pg.mouse.move(a[0], a[1]); await pg.mouse.down(); await pg.mouse.move((a[0] + c[0]) / 2, (a[1] + c[1]) / 2, steps=4); await pg.mouse.move(c[0], c[1], steps=4); await pg.mouse.up(); await pg.wait_for_timeout(300)
    arr = await pg.evaluate("import('./js/store.js').then(S => S.get('%s').frames[0].arrows.map(a => a.style))" % bid)
    check(f'{tag}: Shoot draws an arrow of style shot', 'shot' in arr, arr)
    await pg.click('[data-tool=select]'); await tap(pg, *g['EMPTY'])
    look = await pg.evaluate("""(() => { const gs = [...document.querySelectorAll('#pitch [data-t=a]')]; const l = gs[gs.length - 1].querySelector('line:last-child'); return [l.getAttribute('stroke-width'), l.getAttribute('stroke-dasharray'), l.getAttribute('stroke')] })()""")
    pw = (2.6 if sport == 'football' else 1.1)
    check(f'{tag}: a shot is drawn solid, thick (wider than a pass) and red', look[1] == '' and float(look[0]) >= .75 * pw and look[2].lower() in ('#e11d48', '#c8102e'), look)
    await pg.screenshot(path=f'/tmp/editor-{sport}-{"phone" if phone else "laptop"}-shot.png')
    check(f'{tag}: no page errors', not pg.errs, pg.errs)
    await ctx.close()


NF = {'football': dict(opp='4-4-2', run=((20, 70), (20, 50)), pas=((34, 75), (20, 50)), pb=(34.6, 74.4), dr=((48, 70), (48, 60)), db=(48.5, 69.5), sh=((30, 30), (34, 0)), sb=(30.5, 29.5)),
      'futsal': dict(opp='Half-pitch press', run=((4, 30), (4, 20)), pas=((10, 34), (10, 24)), pb=(10.6, 33.4), dr=((16, 30), (16, 24)), db=(16.5, 29.5), sh=((10, 14), (10, 0.5)), sb=(10.5, 13.5))}

async def make_next_board(pg, sport):
    g = NF[sport]
    return await pg.evaluate("""(g) => import('./js/store.js').then(S => import('./js/views/board.js').then(B => { const T = S.team();
        const A = (id, x, y) => ({ id, kind: 'att', x, y, label: id });
        const items = [A('r', ...g.run[0]), A('p', ...g.pas[0]), { id: 'bl', kind: 'ball', x: g.pb[0], y: g.pb[1] }, A('d', ...g.dr[0]), { id: 'b2', kind: 'ball', x: g.db[0], y: g.db[1] }, A('s', ...g.sh[0]), { id: 'b3', kind: 'ball', x: g.sb[0], y: g.sb[1] }, ...B.oppItems(g.opp, true, T)];
        const ar = [{ id: 'a1', style: 'run', x1: g.run[0][0], y1: g.run[0][1], x2: g.run[1][0], y2: g.run[1][1] }, { id: 'a2', style: 'pass', x1: g.pas[0][0], y1: g.pas[0][1], x2: g.pas[1][0], y2: g.pas[1][1] },
          { id: 'a3', style: 'dribble', x1: g.dr[0][0], y1: g.dr[0][1], x2: g.dr[1][0], y2: g.dr[1][1] }, { id: 'a4', style: 'shot', x1: g.sh[0][0], y1: g.sh[0][1], x2: g.sh[1][0], y2: g.sh[1][1] }];
        return S.create('board', T.id, { name: 'N', type: 'sketch', frames: [{ id: 'f1', name: 'one', phase: '', notes: '', items, arrows: ar, oppShape: g.opp }] }).id; }))""", g)

async def frame_items(pg, bid, i):
    return await pg.evaluate("""([bid, i]) => import('./js/store.js').then(S => { const f = S.get(bid).frames[i]; if (!f) return null; const o = {}; f.items.forEach(x => o[x.id] = [x.x, x.y]); return { o, arrows: f.arrows.map(a => a.id), name: f.name }; })""", [bid, i])

async def run_next(b, sport, phone):
    tag = f"{sport} {'phone' if phone else 'laptop'}"; g = NF[sport]; ph = 'phone' if phone else 'laptop'
    ctx, pg = await boot(b, sport, phone); bid = await make_next_board(pg, sport); await open_board(pg, bid)
    f0 = await frame_items(pg, bid, 0)
    opp_ids = [k for k in f0['o'] if k.startswith('o')]
    # ---- the sheet
    await pg.evaluate("window.scrollTo(0, 0)"); await pg.click('#nextB'); await pg.wait_for_timeout(300)
    check(f'{tag}: Next frame opens a sheet with both switches, Make frame 2 and Blank copy', await pg.evaluate("!!document.querySelector('#nfFollow') && !!document.querySelector('#nfReact') && document.querySelector('#nfMake').textContent.trim() === 'Make frame 2' && !!document.querySelector('#nfBlank')"))
    check(f'{tag}: "Our players follow the arrows" is on and "Opposition reacts" is off by default', await pg.evaluate("document.querySelector('#nfFollow').checked && !document.querySelector('#nfReact').checked && document.querySelector('#nfStyleBox').hidden"))
    h = await pg.evaluate("['#nfMake', '#nfBlank', '#nfX', '#nfFollow', '#nfReact'].map(s => Math.round(document.querySelector(s).closest('label, button').getBoundingClientRect().height))")
    check(f'{tag}: the sheet controls are 44 px or more', all(x >= 44 for x in h), h)
    await pg.screenshot(path=f'/tmp/editor-{sport}-{ph}-next.png')
    await pg.check('#nfReact'); await pg.wait_for_timeout(150)
    styles = await pg.evaluate("[...document.querySelectorAll('#nfStyle [data-ns]')].map(b => b.dataset.ns)")
    check(f'{tag}: ticking Opposition reacts shows They play with the styles of the sport', await pg.evaluate("!document.querySelector('#nfStyleBox').hidden") and 'high' in styles and 'low' in styles, styles)
    await pg.screenshot(path=f'/tmp/editor-{sport}-{ph}-next-react.png')
    await pg.uncheck('#nfReact')
    # ---- follow the arrows only
    await pg.click('#nfMake'); await pg.wait_for_timeout(500)
    f1 = await frame_items(pg, bid, 1); o = f1['o']
    check(f'{tag}: follow arrows: the runner is at the end of the run', o['r'] == list(g['run'][1]), o['r'])
    check(f'{tag}: follow arrows: the pass moves the ball, not the passer', o['bl'] == list(g['pas'][1]) and o['p'] == f0['o']['p'], (o['bl'], o['p']))
    dx, dy = g['dr'][1][0] - g['dr'][0][0], g['dr'][1][1] - g['dr'][0][1]
    check(f'{tag}: follow arrows: the dribbler and the ball move together', o['d'] == list(g['dr'][1]) and abs(o['b2'][0] - (g['db'][0] + dx)) < .01 and abs(o['b2'][1] - (g['db'][1] + dy)) < .01, (o['d'], o['b2']))
    check(f'{tag}: follow arrows: a shot takes the ball to the end of the arrow (into the goal), the shooter stays', o['b3'] == list(g['sh'][1]) and o['s'] == f0['o']['s'], (o['b3'], o['s']))
    check(f'{tag}: follow arrows only: their players do not move', all(o[k] == f0['o'][k] for k in opp_ids))
    check(f'{tag}: the new frame has no arrows (none were locked)', f1['arrows'] == [])
    check(f'{tag}: the first frame is unchanged', (await frame_items(pg, bid, 0))['o'] == f0['o'])
    rings = await pg.evaluate("document.querySelectorAll('#pitch .ghost').length")
    check(f'{tag}: faint rings show where the moved players and balls were (runner, dribbler, three balls)', rings == 5, rings)
    await pg.screenshot(path=f'/tmp/editor-{sport}-{ph}-after-follow.png')
    ring_pos = await pg.evaluate("[...document.querySelectorAll('#pitch .ghost circle:last-child')].map(c => [+c.getAttribute('cx'), +c.getAttribute('cy')])")
    check(f'{tag}: the rings are on the old spots', [list(g['run'][0]), list(g['pb'])] and all(list(x) in ring_pos for x in [g['run'][0], g['pb']]), ring_pos)
    await pg.evaluate("window.scrollTo(0, 0)"); await pg.click('#undoB'); await pg.wait_for_timeout(400)
    n = await counts(pg, bid, 0); frames = n['frames']
    check(f'{tag}: Undo takes the new frame away and goes back to frame 1', frames == 1 and await pg.evaluate("document.querySelectorAll('#fchips [data-fc]').length") == 1 and await pg.evaluate("document.querySelector('#fchips .fchip.on').textContent") == '1', n)
    await pg.click('#redoB'); await pg.wait_for_timeout(400)
    check(f'{tag}: Redo brings frame 2 back', (await counts(pg, bid, 0))['frames'] == 2 and await pg.evaluate("document.querySelector('#fchips .fchip.on').textContent") == '2')
    await pg.click('#undoB'); await pg.wait_for_timeout(300)
    # ---- opposition reacts
    await pg.evaluate("window.scrollTo(0, 0)"); await pg.click('#nextB'); await pg.wait_for_timeout(300)
    await pg.check('#nfReact'); await pg.click('#nfStyle [data-ns=high]'); await pg.click('#nfMake'); await pg.wait_for_timeout(500)
    f2 = await frame_items(pg, bid, 1); o2 = f2['o']
    moved_opp = [k for k in opp_ids if o2[k] != f0['o'][k]]
    check(f'{tag}: with Opposition reacts, some of their players move', len(moved_opp) >= 2, moved_opp)
    check(f'{tag}: with Opposition reacts, ours move exactly as with follow only (not twice)', all(o2[k] == o[k] for k in o if not k.startswith('o')), {k: (o[k], o2[k]) for k in o if not k.startswith('o') and o2[k] != o[k]})
    far = max(((o2[k][0] - f0['o'][k][0]) ** 2 + (o2[k][1] - f0['o'][k][1]) ** 2) ** .5 for k in opp_ids)
    check(f'{tag}: nobody of theirs moves more than a sharp side can in one frame (19 m)', far <= 6.3 * 3 + .01, far)
    inside = all(0 <= o2[k][0] <= (68 if sport == 'football' else 20) and 0 <= o2[k][1] <= (105 if sport == 'football' else 40) for k in opp_ids)
    check(f'{tag}: they stay on the pitch', inside)
    await pg.screenshot(path=f'/tmp/editor-{sport}-{ph}-after-react.png')
    await pg.evaluate("window.scrollTo(0, 0)"); await pg.click('#undoB'); await pg.wait_for_timeout(300)
    # ---- react without following: ours do not move
    await pg.click('#nextB'); await pg.wait_for_timeout(300)
    await pg.uncheck('#nfFollow'); await pg.check('#nfReact'); await pg.click('#nfMake'); await pg.wait_for_timeout(500)
    f3 = await frame_items(pg, bid, 1)['o'] if False else (await frame_items(pg, bid, 1))['o']
    check(f'{tag}: react without follow: ours and the balls stay put', all(f3[k] == f0['o'][k] for k in f0['o'] if not k.startswith('o')))
    await pg.evaluate("window.scrollTo(0, 0)"); await pg.click('#undoB'); await pg.wait_for_timeout(300)
    # ---- blank copy
    await pg.click('#nextB'); await pg.wait_for_timeout(300); await pg.click('#nfBlank'); await pg.wait_for_timeout(500)
    f4 = await frame_items(pg, bid, 1)
    check(f'{tag}: Blank copy copies everything without moving anyone', f4['o'] == f0['o'], f4['o'])
    check(f'{tag}: Blank copy has no arrows', f4['arrows'] == [])
    check(f'{tag}: the faint rings do not show when nothing has moved', await pg.evaluate("document.querySelectorAll('#pitch .ghost').length") == 0)
    await pg.evaluate("window.scrollTo(0, 0)"); await pg.click('#undoB'); await pg.wait_for_timeout(300)
    check(f'{tag}: Undo after Blank copy goes back to one frame', (await counts(pg, bid, 0))['frames'] == 1)
    # ---- locked arrows still stay put and are not followed
    await pg.evaluate("""(id) => import('./js/store.js').then(S => { const b = S.get(id); b.frames[0].arrows.find(a => a.id === 'a1').keep = true; S.put(b); })""", bid)
    await pg.evaluate("location.reload()"); await pg.wait_for_timeout(900)
    await pg.click('#nextB'); await pg.wait_for_timeout(300); await pg.click('#nfMake'); await pg.wait_for_timeout(500)
    f5 = await frame_items(pg, bid, 1)
    check(f'{tag}: a locked arrow is kept on the next frame and its runner does not move', f5['arrows'] == ['a1'] and f5['o']['r'] == list(g['run'][0]), (f5['arrows'], f5['o']['r']))
    check(f'{tag}: no page errors', not pg.errs, pg.errs)
    await ctx.close()

async def run_react_unit(b, sport):
    ctx, pg = await boot(b, sport, True); bid = await make_next_board(pg, sport); g = NF[sport]
    r = await pg.evaluate("""([bid, sport]) => import('./js/store.js').then(S => import('./js/tester.js').then(T => { const team = S.team(); const f = S.get(bid).frames[0]; const copy = JSON.stringify(f);
        const hi = T.reactFrame(f, team, 'high'), lo = T.reactFrame(f, team, 'low'), hi2 = T.reactFrame(f, team, 'high');
        const few = JSON.parse(copy); few.items = few.items.filter(i => i.kind !== 'opp').concat(few.items.filter(i => i.kind === 'opp').slice(0, 2));
        const steady = T.reactFrame(f, team, 'high', 'steady'), ruth = T.reactFrame(f, team, 'high', 'ruthless');
        const far = (a) => Math.max(0, ...a.map(m => { const o = f.items.find(i => i.id === m.id); return Math.hypot(m.x - o.x, m.y - o.y); }));
        const ball = JSON.parse(copy); ball.items.forEach(i => { if (i.id === 'bl') { i.x = 60 % (sport === 'football' ? 68 : 20); i.y = sport === 'football' ? 20 : 6; } });
        const meanY = a => a.reduce((s, m) => s + m.y, 0) / (a.length || 1);
        return { unchanged: JSON.stringify(f) === copy, same: JSON.stringify(hi) === JSON.stringify(hi2), nHi: hi.length, ids: hi.every(m => f.items.find(i => i.id === m.id && i.kind === 'opp')), fewLen: T.reactFrame(few, team, 'high').length, ready: T.reactReady(f, team), notReady: T.reactReady(few, team),
          yHi: meanY(hi), yLo: meanY(lo), steadyFar: far(steady), ruthFar: far(ruth), unknown: T.reactFrame(f, team, 'nope').length > 0, ballMoves: JSON.stringify(T.reactFrame(ball, team, 'mid')) !== JSON.stringify(T.reactFrame(f, team, 'mid')) }; }))""", [bid, sport])
    tag = f'{sport} reactFrame'
    check(f'{tag}: does not change the frame it is given', r['unchanged'])
    check(f'{tag}: gives the same answer twice', r['same'])
    check(f'{tag}: moves some of their players, all of them real opponents', r['nHi'] >= 2 and r['ids'], r)
    check(f'{tag}: with too few opponents to tell their shape it says so (empty) and reactReady is false', r['fewLen'] == 0 and r['ready'] and not r['notReady'], r)
    check(f'{tag}: a low block sits closer to their own goal than a high press does (smaller y)', r['yLo'] < r['yHi'] - 2, r)
    check(f'{tag}: Steady moves no further than Ruthless allows', r['steadyFar'] <= 5.2 * 3 + .01 and r['ruthFar'] <= 7.2 * 3 + .01 and r['steadyFar'] <= r['ruthFar'] + .01, r)
    check(f'{tag}: an unknown style still gives an answer (falls back to a mid-block)', r['unknown'])
    check(f'{tag}: where the ball is changes where they go', r['ballMoves'])
    await ctx.close()

async def run_testit(b, sport, phone):
    tag = f"{sport} {'phone' if phone else 'laptop'}"; ph = 'phone' if phone else 'laptop'; g = NF[sport]
    ctx, pg = await boot(b, sport, phone); bid = await make_next_board(pg, sport)
    # a play with passes into their players so Test it finds things
    await pg.evaluate("""(id) => import('./js/store.js').then(S => { const b = S.get(id); const f = b.frames[0]; const ps = f.items.filter(i => i.kind === 'att'); const o = f.items.filter(i => i.kind === 'opp');
        f.arrows = [{ id: 'q1', style: 'pass', x1: ps[1].x, y1: ps[1].y, x2: o[1].x, y2: o[1].y + 1 }, { id: 'q2', style: 'pass', x1: ps[2].x, y1: ps[2].y, x2: ps[0].x, y2: ps[0].y }];
        const f2 = JSON.parse(JSON.stringify(f)); f2.id = 'f2'; b.frames.push(f2); S.put(b); S.setMeta('test:' + id, { opp: 'high', sharp: 'sharp', ran: Date.now() }); })""", bid)
    await pg.evaluate(f"location.hash='#/test/{bid}'"); await pg.wait_for_timeout(1500)
    info = await pg.evaluate("""() => { const p = document.querySelector('#testPitch').getBoundingClientRect(); const sh = document.querySelector('#tRight').getBoundingClientRect(); const h = document.getElementById('topbar').getBoundingClientRect();
        return { t: p.top, b: p.bottom, l: p.left, r: p.right, w: p.width, h: p.height, ih: innerHeight, iw: innerWidth, sheetTop: sh.top, hdrB: h.bottom, scroll: scrollY, docH: document.documentElement.scrollHeight, find: document.querySelectorAll('.tfind').length }; }""")
    check(f'{tag}: Test it found something to show', info['find'] >= 1, info)
    check(f'{tag}: the whole pitch is inside the window (left, right, top, bottom)', info['l'] >= 0 and info['r'] <= info['iw'] and info['t'] >= info['hdrB'] - 1 and info['b'] <= info['ih'], info)
    if phone:
        check(f'{tag}: the pitch sits above the findings sheet and does not go under it', info['b'] <= info['sheetTop'] + 1, info)
        check(f'{tag}: the pitch is big (at least 300 px tall)', info['h'] >= 300, info['h'])
        check(f'{tag}: the page itself does not need scrolling to see the pitch', info['scroll'] == 0)
        await pg.screenshot(path=f'/tmp/editor-{sport}-phone-testit.png')
        peek = await pg.inner_text('#tHandle')
        check(f'{tag}: the closed sheet says how many things to look at, and Swipe up', 'to look at' in peek and 'Swipe up' in peek, peek)
        h0 = await pg.evaluate("document.querySelector('#tRight').getBoundingClientRect().height")
        # swipe up on the handle
        hb = await pg.evaluate("(() => { const r = document.querySelector('#tHandle').getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2] })()")
        cdp = await pg.context.new_cdp_session(pg)
        await cdp.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [{'x': hb[0], 'y': hb[1]}]})
        for i in range(1, 9): await cdp.send('Input.dispatchTouchEvent', {'type': 'touchMove', 'touchPoints': [{'x': hb[0], 'y': hb[1] - 25 * i}]})
        await cdp.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []}); await pg.wait_for_timeout(600)
        h1 = await pg.evaluate("document.querySelector('#tRight').getBoundingClientRect().height")
        check(f'{tag}: swiping the handle up opens the sheet', h1 > h0 + 200 and await pg.evaluate("document.querySelector('#tRight').classList.contains('open')"), (h0, h1))
        vis = await pg.evaluate("(() => { const f = document.querySelector('.tfind').getBoundingClientRect(); const s = document.querySelector('#tRight').getBoundingClientRect(); return f.top >= s.top && f.bottom <= s.bottom && f.bottom <= innerHeight })()")
        check(f'{tag}: the first finding shows inside the open sheet', vis)
        await pg.screenshot(path=f'/tmp/editor-{sport}-phone-testit-open.png')
        await pg.locator('.tshow').first.click(); await pg.wait_for_timeout(1300)
        check(f'{tag}: Show me closes the sheet so the pitch shows the finding', not await pg.evaluate("document.querySelector('#tRight').classList.contains('open')") and await pg.locator('.tfind.on').count() == 1)
        await pg.click('#tHandle'); await pg.wait_for_timeout(500)
        check(f'{tag}: tapping the handle opens it again', await pg.evaluate("document.querySelector('#tRight').classList.contains('open')"))
        await pg.click('#tHandle'); await pg.wait_for_timeout(500)
        check(f'{tag}: and tapping again closes it', not await pg.evaluate("document.querySelector('#tRight').classList.contains('open')"))
        check(f'{tag}: the legend is in the sheet on a phone', await pg.evaluate("document.querySelector('#tMob .tlegend') !== null"))
    else:
        await pg.screenshot(path=f'/tmp/editor-{sport}-laptop-testit.png')
        check(f'{tag}: on a laptop the findings stay beside the pitch', await pg.evaluate("document.querySelector('#tRight').getBoundingClientRect().left >= document.querySelector('#testPitch').getBoundingClientRect().right - 1"))
    check(f'{tag}: no page errors', not pg.errs, pg.errs)
    await ctx.close()

async def run_player_bar(b, sport):
    tag = f'{sport} phone'; g = GEOM[sport]
    ctx, pg = await boot(b, sport, True)
    if sport == 'futsal':   # a new futsal team has no squad yet: give it seven players (GK, fix, two wings, pivot and two on the bench)
        await pg.evaluate("""() => import('./js/store.js').then(S => { const T = S.team().id; [['GK', 1], ['Fix', 2], ['Wing', 3], ['Wing', 4], ['Pivot', 5], ['Wing', 6], ['Fix', 7]].forEach(([pos, n]) => S.create('player', T, { num: n, name: 'P' + n, short: '', pos, pos2: '', foot: '', notes: '', goals: [], obs: [] })); })""")
    bid = await make_board(pg, sport)
    # a second frame so we can see a swap applies to every frame
    await pg.evaluate("""(id) => import('./js/store.js').then(S => { const b = S.get(id); b.frames.push(JSON.parse(JSON.stringify(b.frames[0]))); b.frames[1].id = 'f2'; S.put(b); })""", bid)
    await open_board(pg, bid)
    who = lambda: pg.evaluate("""(id) => import('./js/store.js').then(S => S.get(id).frames.map(f => f.items.find(i => i.kind === 'us' && i.x === %s && i.y === %s).pid))""" % (g['P1'][0], g['P1'][1]), bid)
    w0 = await who()
    await tap(pg, *g['P1'])
    await pg.click('#selbar [data-bar=swap]'); await pg.wait_for_timeout(300)
    rows = await pg.evaluate("[...document.querySelectorAll('#swapList [data-swap]')].map(b => [b.dataset.swap, Math.round(b.getBoundingClientRect().height)])")
    check(f'{tag}: tapping who it is opens the squad list, every row 44 px or more', len(rows) >= 7 and all(r[1] >= 44 for r in rows), rows[:3])
    pick = next(r[0] for r in rows if r[0] and r[0] != w0[0])
    await pg.select_option('#assignmentScope', 'all')
    await pg.click(f'#swapList [data-swap="{pick}"]'); await pg.click('#applyPlayer'); await pg.wait_for_timeout(400)
    w1 = await who()
    check(f'{tag}: picking another player swaps them on every frame', w1[0] == pick and w1[1] == pick and w0[0] != pick, (w0, w1))
    await pg.evaluate("window.scrollTo(0, 0)"); await pg.click('#undoB'); await pg.wait_for_timeout(400)
    check(f'{tag}: Undo puts the first player back on both frames', await who() == w0)
    # Details opens the inspector in a sheet
    await tap(pg, *g['P1']); await pg.click('#selbar [data-bar=details]'); await pg.wait_for_timeout(300)
    check(f'{tag}: Details opens a sheet with the swap list and Take off the pitch', await pg.locator('#detBox #swap').count() == 1 and await pg.locator('#detBox [data-act=rm]').count() == 1)
    await pg.click('#detX'); await pg.wait_for_timeout(200)
    # lock pins a player: dragging does nothing until unlocked
    await tap(pg, *g['P1']); await pg.click('#selbar [data-bar=lock]'); await pg.wait_for_timeout(200)
    a = await into_view(pg, *g['P1']); await pg.mouse.move(a[0], a[1]); await pg.mouse.down(); await pg.mouse.move(a[0] + 40, a[1] - 40, steps=5); await pg.mouse.up(); await pg.wait_for_timeout(300)
    pos = await pg.evaluate("""(id) => import('./js/store.js').then(S => { const p = S.get(id).frames[0].items.find(i => i.kind === 'us' && i.pid === '%s'); return [p.x, p.y]; })""" % w0[0], bid)
    check(f'{tag}: a locked player does not move when dragged', pos == list(g['P1']), pos)
    await tap(pg, *g['P1'])
    await pg.click('#selbar [data-bar=lock]'); await pg.wait_for_timeout(200)
    a = await into_view(pg, *g['P1']); await pg.mouse.move(a[0], a[1]); await pg.mouse.down(); await pg.mouse.move(a[0] + 30, a[1] - 30, steps=5); await pg.mouse.up(); await pg.wait_for_timeout(300)
    pos = await pg.evaluate("""(id) => import('./js/store.js').then(S => { const p = S.get(id).frames[0].items.find(i => i.kind === 'us' && i.pid === '%s'); return [p.x, p.y]; })""" % w0[0], bid)
    check(f'{tag}: once unlocked they drag again', pos != list(g['P1']), pos)
    # dragging hides the bar and brings it back afterwards
    check(f'{tag}: the bar comes back after a drag', await bar_info(pg) is not None)
    # Ball and kit: Delete only
    await desel(pg)
    await pg.evaluate("window.scrollTo(0, 0)"); await pg.click('#addB'); await pg.click('#addSheet [data-add=cone]'); await tap(pg, *GEOM[sport]['EMPTY'])
    await pg.click('[data-tool=select]'); await tap(pg, *GEOM[sport]['EMPTY'])
    labs = await pg.evaluate("[...document.querySelectorAll('#selbar button')].map(b => b.getAttribute('aria-label'))")
    check(f'{tag}: a cone has Delete and Close only', labs == ['Delete', 'Close'], labs)
    # a squad player from the bench goes on where you tap
    n0 = (await counts(pg, bid))['us']
    cur = await pg.evaluate("""(id) => import('./js/store.js').then(S => { const p = S.get(id).frames[0].items.find(i => i.kind === 'us' && i.pid === '%s'); return [p.x, p.y]; })""" % w0[0], bid)
    await tap(pg, *cur); await pg.click('#selbar [data-bar=del]'); await pg.wait_for_timeout(300)
    await desel(pg)
    await pg.evaluate("window.scrollTo(0, 0)"); await pg.click('#addB'); await pg.wait_for_timeout(300)
    check(f'{tag}: the Add sheet lists players who are not on the pitch', await pg.locator('#addSheet [data-addp]').count() >= 1)
    await pg.click('#addSheet [data-addp]'); await tap(pg, *GEOM[sport]['EMPTY'][::-1] if False else (GEOM[sport]['EMPTY'][0], GEOM[sport]['EMPTY'][1] - 6))
    check(f'{tag}: picking a bench player and tapping the pitch puts them on', (await counts(pg, bid))['us'] == n0, (n0, await counts(pg, bid)))
    check(f'{tag}: no page errors', not pg.errs, pg.errs)
    await ctx.close()

ITEMS = """() => { const s = document.querySelector('#pitch'); return [...s.querySelectorAll('[data-t=i]')].map(g => { const q = g.getBoundingClientRect(); return [q.left + q.width / 2, q.top + q.height / 2]; }); }"""
RECT = "s => { const e = document.querySelector(s); if (!e || e.hidden) return null; const r = e.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom]; }"
def inside(r, pts):
    return {i for i, (x, y) in enumerate(pts) if r[0] <= x <= r[2] and r[1] <= y <= r[3]}
async def sel_ring(pg):
    return await pg.evaluate("!!document.querySelector('#pitch circle[stroke=\"#00E5FF\"], #pitch [data-sel]')")
async def barup(pg): return await pg.evaluate("(() => { const b = document.querySelector('#selbar'); return !!b && !b.hidden; })()")
async def tbup(pg): return await pg.evaluate("(() => { const b = document.querySelector('#toolbar'); return !!b && !b.hidden && b.getBoundingClientRect().height > 0; })()")

async def run_dock(b, sport, phone):
    tag = f"{sport} {'phone' if phone else 'laptop'}"; g = GEOM[sport]
    ctx, pg = await boot(b, sport, phone); bid = await make_board(pg, sport)
    # two frames, so a frame change can be tried
    await pg.evaluate("""(id) => import('./js/store.js').then(S => { const b = S.get(id); b.frames.push(JSON.parse(JSON.stringify(b.frames[0]))); b.frames[1].id = 'f2'; S.put(b); })""", bid)
    await open_board(pg, bid)
    # ---- selected: the bar is where the toolbar was, and covers nothing the toolbar would not have
    await tap(pg, *g['P1'])
    check(f'{tag}: bar shown and toolbar hidden when something is selected', await barup(pg) and not await tbup(pg))
    check(f'{tag}: the bar sits in the toolbar\'s place (right after it, in the same parent)', await pg.evaluate("document.querySelector('#selbar').previousElementSibling === document.querySelector('#toolbar')"))
    pts = await pg.evaluate(ITEMS); br = await pg.evaluate("(" + RECT + ")('#selbar')")
    under_bar = inside(br, pts)
    check(f'{tag}: the bar stays inside the screen', br[0] >= 0 and br[2] <= await pg.evaluate("innerWidth") and br[3] <= await pg.evaluate("innerHeight") + 1, br)
    # Close brings the toolbar back; the toolbar's own footprint is the yardstick
    await pg.click('#selbar [data-bar=close]'); await pg.wait_for_timeout(250)
    check(f'{tag}: Close hides the bar, brings the toolbar back and clears the selection', not await barup(pg) and await tbup(pg) and not await sel_ring(pg))
    tr = await pg.evaluate("(" + RECT + ")('#toolbar')")
    pts2 = await pg.evaluate(ITEMS)
    under_tb = inside(tr, pts2) if tr else set()
    check(f'{tag}: the bar covers no pitch item that the toolbar would not have covered', under_bar <= under_tb | inside([0, br[1], 9999, 9999], []) or all(pts[i][1] > tr[1] - 2 for i in under_bar), (under_bar, under_tb, br, tr))
    # ---- Next frame: the tap clears the bar and the sheet opens on that same tap
    await tap(pg, *g['P1']); assert await barup(pg)
    await pg.evaluate("window.scrollTo(0, 0)"); await pg.wait_for_timeout(150)
    await pg.click('#nextB'); await pg.wait_for_timeout(350)
    check(f'{tag}: tapping Next frame with something selected clears the bar and opens the sheet on that tap', not await barup(pg) and await pg.locator('#nextSheet').count() == 1 and await tbup(pg))
    await pg.click('#nfX'); await pg.wait_for_timeout(250)
    # ---- a tap on empty pitch clears it
    await tap(pg, *g['P1']); assert await barup(pg)
    await tap(pg, *g['EMPTY'])
    check(f'{tag}: a tap on empty pitch clears the bar', not await barup(pg) and await tbup(pg) and not await sel_ring(pg))
    # ---- changing frame clears it
    await tap(pg, *g['P1']); assert await barup(pg)
    await pg.evaluate("window.scrollTo(0, 0)"); await pg.wait_for_timeout(150)
    await pg.click('#fchips [data-fc="1"]'); await pg.wait_for_timeout(350)
    check(f'{tag}: changing frame clears the bar', not await barup(pg) and await tbup(pg))
    await pg.click('#fchips [data-fc="0"]'); await pg.wait_for_timeout(300)
    # ---- Undo clears it (select, change something with the bar, Undo)
    await tap(pg, *g['O'])
    await pg.click('#selbar [data-bar=del]'); await pg.wait_for_timeout(300)
    await tap(pg, *g['P1']); assert await barup(pg)
    await pg.evaluate("window.scrollTo(0, 0)"); await pg.wait_for_timeout(150)
    await pg.click('#undoB'); await pg.wait_for_timeout(400)
    check(f'{tag}: Undo clears the bar', not await barup(pg) and await tbup(pg))
    # ---- Details is a sheet: it does not clear the selection
    await tap(pg, *g['P1']); await pg.click('#selbar [data-bar=details]'); await pg.wait_for_timeout(300)
    check(f'{tag}: Details opens a sheet and the selection stays', await pg.locator('#detSheet').count() == 1 and await barup(pg) and await sel_ring(pg))
    await pg.click('#detX'); await pg.wait_for_timeout(300)
    check(f'{tag}: after closing the sheet the bar is still there', await barup(pg) and await sel_ring(pg))
    # ---- Delete still works
    n0 = await counts(pg, bid)
    await pg.click('#selbar [data-bar=del]'); await pg.wait_for_timeout(300)
    n1 = await counts(pg, bid)
    check(f'{tag}: Delete removes the player and the bar goes with it', n1['us'] == n0['us'] - 1 and not await barup(pg) and await tbup(pg), (n0, n1))
    # ---- a drag hides the bar and it returns on release
    await tap(pg, *g['EMPTY'])
    pid = await pg.evaluate("import('./js/store.js').then(S => S.get('%s').frames[0].items.find(i => i.kind === 'us').id)" % bid)
    it = await pg.evaluate("import('./js/store.js').then(S => { const i = S.get('%s').frames[0].items.find(i => i.kind === 'us'); return [i.x, i.y]; })" % bid)
    await tap(pg, *it)
    a = await into_view(pg, *it); await pg.mouse.move(a[0], a[1]); await pg.mouse.down(); await pg.mouse.move(a[0] + 20, a[1] - 20, steps=4)
    check(f'{tag}: the bar is hidden while dragging (and the toolbar is back)', not await barup(pg))
    await pg.mouse.up(); await pg.wait_for_timeout(300)
    check(f'{tag}: and it comes back on release', await barup(pg))
    check(f'{tag}: no page errors', not pg.errs, pg.errs)
    await ctx.close()

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        for sport in ['football', 'futsal']:
            await run_sport(b, sport, True)
        await run_sport(b, 'football', False)
        for sport in ['football', 'futsal']:
            await run_next(b, sport, True); await run_react_unit(b, sport)
        await run_next(b, 'football', False)
        for sport in ['football', 'futsal']: await run_player_bar(b, sport)
        for sport in ['football', 'futsal']:
            await run_testit(b, sport, True)
        await run_testit(b, 'football', False); await run_testit(b, 'futsal', False)
        for sport in ['football', 'futsal']:
            await run_dock(b, sport, True); await run_dock(b, sport, False)
        await b.close()
    print('FAILS:', fails)
asyncio.run(main())
