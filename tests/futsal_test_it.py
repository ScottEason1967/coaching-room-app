# Test it for futsal (Nov 2026, next stage package D): the same engine with futsal's own estimated distances.
# Honesty checks as for football: arrival times are shown correctly, nobody outruns Sharp, no repeated findings,
# labels show and do not overlap, a keeper who plays out leaves our goal empty, a flying keeper leaves theirs empty.
import asyncio, re
from playwright.async_api import async_playwright
U = 'http://localhost:8765/'
fails = []
def check(name, ok, extra=''):
    print(('ok   ' if ok else 'FAIL ') + name, extra)
    if not ok: fails.append(name)
MK = """import('./js/store.js').then(async S => { const T = S.team().id;
  const B = await import('./js/views/board.js'); const f0 = B.newBoardFrame(T, S.team().formation, '');
  const by = r => f0.items.filter(i => i.kind === 'us' && i.role === r);
  const mv = (f, role, k, x, y) => { const it = f.items.find(i => i.id === by(role)[k].id); it.x = x; it.y = y; };
  const ball = (f, x, y) => { const b = f.items.find(i => i.kind === 'ball'); b.x = x; b.y = y; };
  const arrow = (f, x1, y1, x2, y2) => f.arrows.push({ id: 'a' + Math.random(), style: 'pass', x1, y1, x2, y2 });
  const cl = o => JSON.parse(JSON.stringify(o));
  const f1 = cl(f0); f1.name = 'Keeper has it'; mv(f1, 'GK', 0, 10, 38); ball(f1, 10, 37); arrow(f1, 10, 37, 5, 30);
  const f2 = cl(f1); f2.name = 'Out to the ala'; f2.arrows = []; mv(f2, 'WNG', 0, 4, 29); ball(f2, 4.5, 29.5); arrow(f2, 4.5, 29.5, 10, 18);
  const f3 = cl(f2); f3.name = 'Into the pivot'; f3.arrows = []; mv(f3, 'PIV', 0, 10, 17); ball(f3, 10, 18); arrow(f3, 10, 18, 15, 9);
  [f1, f2, f3].forEach((f, i) => f.id = 'fr' + i);
  const b = S.create('board', T, { name: 'Play out v press', type: 'sketch', sharePlayers: false, frames: [f1, f2, f3] });
  // 5 v 4: our keeper is up the court as the extra player. 4 v 5: their goal empty (style 'fly').
  const g1 = cl(f1); g1.name = 'Power play'; mv(g1, 'GK', 0, 10, 14); ball(g1, 10, 14); g1.arrows = [];
  const pp = S.create('board', T, { name: 'Power play', type: 'sketch', sharePlayers: false, frames: [g1] });
  return [b.id, pp.id]; })"""
SIM = """async ([id, style, sharp]) => { const S = await import('./js/store.js'); const E = await import('./js/tester.js');
  const b = S.get(id); const R = E.simulate(b, S.playerMap(b.team), { style, sharp, shape: '', sport: S.get(b.team) });
  const d = (a, c) => Math.hypot(a.x - c.x, a.y - c.y);
  const W = 20, L = 40;
  return { findings: R.findings.map(f => ({ type: f.type, sev: f.sev, frames: f.frames, title: f.title, measure: f.measure })),
    pressGap: R.frames.map(F => Math.min(...F.opp.filter(o => !o.gk).map(o => d(o, F.fr.ball)))),
    maxMove: Math.max(0, ...R.frames.slice(1).map((F, k) => Math.max(...F.opp.map((o, i) => d(o, R.frames[k].opp[i]))))),
    inside: R.frames.every(F => F.opp.every(o => o.x >= 0 && o.x <= W && o.y >= 0 && o.y <= L)),
    count: R.frames[0].opp.length, theirKeepers: R.frames[0].opp.filter(o => o.gk).length, ourKeepers: R.frames[0].fr.us.filter(p => p.gk).length,
    speed: E.SHARP[sharp].speed }; }"""
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        pg = await b.new_page(viewport={'width': 1280, 'height': 900}, service_workers='block')
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto(U + 'index.html'); await pg.wait_for_timeout(700)
        await pg.evaluate("import('./js/store.js').then(S => S.setMeta('startHereDone', true))")
        await pg.evaluate("location.hash='#/team/new'"); await pg.wait_for_timeout(400)
        await pg.click('#tSp [data-sp="futsal"]'); await pg.fill('#tN', 'Newcastle Futsal'); await pg.click('#tGo'); await pg.wait_for_timeout(800)
        bid, pid = await pg.evaluate(MK)
        hi = await pg.evaluate(SIM, [bid, 'high', 'sharp'])
        check('five of theirs, one of them the keeper; ours has a keeper', hi['count'] == 5 and hi['theirKeepers'] == 1 and hi['ourKeepers'] == 1, hi['count'])
        check('full-pitch press: someone presses our keeper (within 2.5 m)', hi['pressGap'][0] <= 2.5, hi['pressGap'])
        check('nobody moves further between frames than Sharp allows', hi['maxMove'] <= hi['speed'] * 3 + .01, round(hi['maxMove'], 1))
        check('everyone of theirs stays inside the 20 x 40 court', hi['inside'])
        check('the full-pitch press finds problems in the play-out', len(hi['findings']) >= 1, [f['title'] for f in hi['findings']][:3])
        ok = True; seen = 0
        for style in ['high', 'mid', 'low', 'man', 'fly']:
            for sharp in ['steady', 'sharp', 'ruthless']:
                r = await pg.evaluate(SIM, [bid, style, sharp])
                if len({f['title'] for f in r['findings']}) != len(r['findings']): ok = False; print('   repeated:', style, sharp, [f['title'] for f in r['findings']])
                for f in r['findings']:
                    m = re.search(r'ball takes ([\d.]+) s.*needs? ([\d.]+) s', f['measure'])
                    if f['type'] == 'pass' and m:
                        seen += 1
                        if float(m.group(2)) > float(m.group(1)): ok = False; print('   inconsistent:', style, sharp, f)
        check('every pass they get to: the numbers show them arriving before the ball', ok, seen)
        check('no finding repeats within a run', ok)
        st = await pg.evaluate(SIM, [bid, 'high', 'steady']); ru = await pg.evaluate(SIM, [bid, 'high', 'ruthless'])
        check('Ruthless finds at least as many serious problems as Steady', sum(f['sev'] == 'serious' for f in ru['findings']) >= sum(f['sev'] == 'serious' for f in st['findings']))
        lo = await pg.evaluate(SIM, [bid, 'low', 'sharp'])
        check('low block: no serious problems playing out in our own half', not any(f['sev'] == 'serious' and min(f['frames']) < 2 for f in lo['findings']), [f['title'] for f in lo['findings']])
        fl = await pg.evaluate(SIM, [bid, 'fly', 'sharp'])
        check('flying keeper: all five of theirs are outfield, none is a keeper', fl['count'] == 5 and fl['theirKeepers'] == 0, fl['theirKeepers'])
        # 5 v 4: our keeper out on the court
        pw = await pg.evaluate(SIM, [pid, 'mid', 'sharp'])
        check('our keeper up the court is not counted as a keeper', pw['ourKeepers'] == 0, pw['ourKeepers'])
        rest = [f for f in pw['findings'] if f['type'] == 'rest']
        check('rest defence says our goal is empty when the keeper is out', all('goal is empty' in f['measure'] for f in rest), [f['measure'] for f in rest])
        check('the football line-gap finding never appears', not any(f['type'] == 'gap' for f in hi['findings'] + pw['findings']))
        # the screens
        await pg.evaluate("import('./js/store.js').then(async S => { const M = await import('./js/views/match.js'); const T = S.team().id; const m = M.createMatch(T); m.opponent = 'Tyneside FC'; m.date = new Date(Date.now() + 5 * 864e5).toISOString().slice(0, 10); m.tags = { press: 'full-pitch press', formation: '3-1' }; S.put(m); })")
        await pg.evaluate(f"location.hash='#/board/{bid}'"); await pg.wait_for_timeout(800)
        check('the board has a Test it button', await pg.locator('#testB').count() == 1)
        await pg.click('#testB'); await pg.wait_for_timeout(400)
        txt = await pg.inner_text('#testSheet')
        check('the sheet offers the match from its opposition file', 'Tyneside FC' in txt and await pg.locator('input[name="tOpp"]').first.is_checked(), txt[:120])
        check('and the five futsal styles, none of the football ones', all(s in txt for s in ['Full-pitch press', 'Mid-block', 'Low block', 'Player-to-player', 'Flying keeper']) and 'Man-mark our 6' not in txt and 'High press' not in txt)
        await pg.click('#tSharp [data-s="ruthless"]'); await pg.click('#tRun'); await pg.wait_for_timeout(1200)
        check('Run opens the test', (await pg.evaluate('location.hash')).startswith('#/test/'))
        check('the header names the opponent', 'Tyneside FC' in await pg.inner_text('#topbar') and 'Ruthless' in await pg.inner_text('#topbar'))
        check('their five are on the court', await pg.locator('#testPitch .testlayer rect').count() >= 5)
        check('findings are listed', await pg.locator('.tfind .tshow').count() >= 1)
        await pg.locator('.tshow').first.click(); await pg.wait_for_timeout(1200)
        check('Show me focuses one finding', await pg.locator('.tfind.on').count() == 1 and await pg.is_visible('#tFocus'))
        labs = await pg.evaluate("[...document.querySelectorAll('#testPitch .testmarks text')].map(t => t.textContent)")
        check('Show me labels the players involved', len(labs) >= 2, labs)
        boxes = await pg.evaluate('''[...document.querySelectorAll('#testPitch .testmarks g > rect[rx]')].filter(r => r.nextElementSibling && r.nextElementSibling.tagName === 'text').map(r => { const q = r.getBoundingClientRect(); return [q.left, q.top, q.right, q.bottom]; })''')
        over = any(a[0] < c[2] - 1 and a[2] > c[0] + 1 and a[1] < c[3] - 1 and a[3] > c[1] + 1 for i, a in enumerate(boxes) for c in boxes[i + 1:])
        check('no two labels overlap', not over, len(boxes))
        await pg.click('[data-act="all"]'); await pg.wait_for_timeout(200)
        await pg.click('[data-act="help"]'); await pg.wait_for_timeout(400)
        h = (await pg.inner_text('body')).lower()
        check('the help says the distances are estimates', 'estimate' in h, h[-300:])
        check('no page errors', not errs, errs)
        await b.close()
    print('FAILS:', fails)
asyncio.run(main())
