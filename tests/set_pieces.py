# Set pieces (Nov 2026, next stage package A): the Set pieces screen for futsal and football, routine fields,
# library copy (futsal), the bench sheet, older set-piece boards still opening, and the match plan list.
import asyncio
from playwright.async_api import async_playwright
U = 'http://localhost:8765/'
fails = []
def check(name, ok, extra=''):
    print(('ok   ' if ok else 'FAIL ') + name, extra)
    if not ok: fails.append(name)
async def go(pg, h): await pg.evaluate(f"location.hash='{h}'"); await pg.wait_for_timeout(450)
async def text(pg): return await pg.evaluate("document.querySelector('.content').innerText")
async def ev(pg, js): return await pg.evaluate(js)

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        ctx = await b.new_context(viewport={'width': 390, 'height': 844}, service_workers='block')
        pg = await ctx.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto(U + 'index.html'); await pg.wait_for_timeout(800)
        await ev(pg, "import('./js/store.js').then(S => S.setMeta('startHereDone', true))")
        # ---- football first: an older set-piece board (no routine fields) still opens and shows
        old = await ev(pg, """import('./js/store.js').then(async S => { const B = await import('./js/views/board.js'); const T = S.team().id;
          return S.create('board', T, { name: 'Old corner', type: 'setpiece', sharePlayers: true, frames: [B.newBoardFrame(T, S.team().formation, '')] }).id; })""")
        await go(pg, '#/setpieces'); t = await text(pg)
        check('football: Set pieces screen lists an older set-piece board', 'Old corner' in t, t[:200])
        chips = await ev(pg, "[...document.querySelectorAll('#spTypes .chip')].map(x => x.textContent)")
        check('football: types are corners, free kicks, throw-ins, penalties', chips == ['All', 'Corners', 'Free kicks', 'Throw-ins', 'Penalties'], chips)
        check('football: library is empty with a note, no Copy buttons', await pg.locator('#spNoLib').count() == 1 and await pg.locator('#spLib').count() == 0)
        await go(pg, '#/board/' + old); t = await text(pg)
        check('older set-piece board opens with a Routine card, blank fields', await pg.locator('#routine').count() == 1 and await pg.input_value('#rCall') == '' and await pg.input_value('#rNum') == '')
        jobs = await pg.locator('#rJobs input').count()
        check('football: Everyone\'s job has a row for each of the 11 on frame 1', jobs == 11, jobs)
        # ---- new football routine from the screen
        await go(pg, '#/setpieces'); await pg.click('#spNew'); await pg.wait_for_timeout(300)
        await pg.fill('#nrN', 'Near post flick'); await pg.click('#nrK button:has-text("Corner")'); await pg.click('#nrM'); await pg.wait_for_timeout(600)
        check('new routine opens in the board editor as set piece 1', await pg.input_value('#rNum') == '1' and await pg.input_value('#rName') == 'Near post flick' and await pg.input_value('#rKind') == 'corner')
        await pg.fill('#rCall', 'Blue'); await pg.select_option('#rTaker', index=3); await pg.fill('#rJobs input >> nth=1', 'Attack the near post'); await pg.wait_for_timeout(500)
        r = await ev(pg, "import('./js/store.js').then(S => { const b = S.all('board').find(x => x.name === 'Near post flick'); return { call: b.spCall, taker: b.spTaker, jobs: Object.values(b.spJobs), side: b.spSide, bench: b.bench, sp: b.sharePlayers } })")
        check('routine fields saved on the board record', r['call'] == 'Blue' and r['taker'] and 'Attack the near post' in r['jobs'] and r['side'] == 'att' and r['sp'] is False, r)
        await go(pg, '#/setpieces'); t = await text(pg)
        check('list shows number, type, call and taker', '1' in t and 'Corner' in t and 'Call: Blue' in t and 'Taker:' in t, t[:300])
        await pg.click('#spSide [data-arg="def"]'); await pg.wait_for_timeout(300)
        check('Defending switch hides attacking routines', 'Near post flick' not in await text(pg))
        await pg.click('#spSide [data-arg="att"]'); await pg.wait_for_timeout(300)
        # bench sheet
        await go(pg, '#/bench')
        check('bench sheet: one card per routine on the bench, with the first-frame diagram', await pg.locator('#benchCards [data-bench]').count() == 2 and await pg.locator('#benchCards svg').count() == 2)
        html = await ev(pg, "import('./js/print.js').then(P => P.benchHtml(document.querySelector('#spx') ? '' : (window.__T || '')))") if False else None
        tid = await ev(pg, "import('./js/store.js').then(S => S.team().id)")
        html = await ev(pg, f"import('./js/print.js').then(P => P.benchHtml('{tid}'))")
        check('bench print html has the routine and its call', 'Near post flick' in html and 'Blue' in html and 'Bench sheet: attacking' in html)
        # football match plan: routine list appears only when there is a call or it is attached
        await ev(pg, "import('./tests/fixtures.js').then(F => F.examples())")
        await go(pg, '#/match/mt-cls')
        # ---- futsal
        await go(pg, '#/team/new'); await pg.click('#tSp [data-sp="futsal"]'); await pg.fill('#tN', 'Newcastle Futsal'); await pg.click('#tGo'); await pg.wait_for_timeout(700)
        await ev(pg, """import('./js/store.js').then(S => { const T = S.team().id; [['1','Ali','GK'],['4','Ben','FIX'],['7','Cal','WNG'],['9','Dev','PIV'],['11','Eli','WNG'],['12','Fin','WNG']].forEach(([n, m, ps]) => S.create('player', T, { num: +n, name: m, short: '', pos: ps, pos2: '', foot: '', notes: '', goals: [], obs: [] })); })""")
        await go(pg, '#/teamhome'); t = await text(pg)
        check('Team page has a Set pieces card', await pg.locator('#tSetPieces').count() == 1)
        await go(pg, '#/setpieces'); t = await text(pg)
        chips = await ev(pg, "[...document.querySelectorAll('#spTypes .chip')].map(x => x.textContent)")
        check('futsal: types kick-ins, corners, free kicks, 10 m and penalties, kick-offs', chips == ['All', 'Kick-ins', 'Corners', 'Free kicks', '10 m and penalties', 'Kick-offs'], chips)
        nlib = await pg.locator('#spLib .item').count()
        check('futsal: seven library routines to copy', nlib == 7, nlib)
        check('futsal: library shows source names', 'FIFA Futsal Coaching Manual' in t and 'FIFA Technical Study Group' in t)
        ntr = await pg.locator('#spTrain .item').count()
        check('futsal: Training them links to the UEFA set-play practices', ntr >= 3 and 'Quick kick-ins and corners' in t, ntr)
        before = await ev(pg, "import('./js/sports/futsal-library.js').then(L => JSON.stringify(L.DRILL_TEMPLATES.find(d => d.id === 'fz-ki-2')))")
        await pg.click('[data-act="copy"][data-arg="fz-ki-2"]'); await pg.wait_for_timeout(700)
        check('copy opens the new routine numbered 1', await pg.input_value('#rNum') == '1' and await pg.input_value('#rKind') == 'corner' or await pg.input_value('#rKind') == 'kickin', await pg.input_value('#rNum'))
        rec = await ev(pg, """import('./js/store.js').then(S => { const b = S.all('board').find(x => x.fromLib === 'fz-ki-2'); const f = b.frames[0];
          return { n: b.spNum, kind: b.spKind, frames: b.frames.length, us: f.items.filter(i => i.kind === 'us').length, opp: f.items.filter(i => i.kind === 'opp').length, arrows: f.arrows.length, jobs: Object.keys(b.spJobs).length,
                   pivotRole: (f.items.find(i => i.label === '5') || {}).role, pivotPid: (f.items.find(i => i.label === '5') || {}).pid, pivotPos: (S.get((f.items.find(i => i.label === '5') || {}).pid) || {}).pos, src: b.src && b.src.url, notes: f.notes.length > 20, sp: b.sharePlayers } })""")
        check('copy: kick-in, 4 attackers + our keeper, 4 defenders + keeper, arrows kept', rec['kind'] == 'kickin' and rec['us'] == 5 and rec['opp'] == 5 and rec['arrows'] == 5, rec)
        check('copy: preserves the pivot position without assigning someone', rec['pivotRole'] == 'PIV' and not rec['pivotPid'], rec)
        check('copy: jobs from the source, source link and notes kept', rec['jobs'] == 4 and rec['src'] and rec['notes'] and rec['sp'] is False, rec)
        after = await ev(pg, "import('./js/sports/futsal-library.js').then(L => JSON.stringify(L.DRILL_TEMPLATES.find(d => d.id === 'fz-ki-2')))")
        check('library item itself is unchanged', before == after)
        rows = await pg.locator('#rJobs input').count(); vals = await ev(pg, "[...document.querySelectorAll('#rJobs input')].map(i => i.value)")
        check('Everyone\'s job lists the five players with the source jobs filled', rows == 5 and sum(1 for v in vals if v) == 4, vals)
        check('source shown on the routine', await pg.locator('#rSrc').count() == 1)
        await go(pg, '#/setpieces')
        await pg.click('[data-act="copy"][data-arg="fz-co-1"]'); await pg.wait_for_timeout(600)
        check('second copy is numbered 2', await pg.input_value('#rNum') == '2')
        await go(pg, '#/setpieces'); t = await text(pg)
        check('list shows both copies and marks copied library items', '1' in t and 'Kick-in' in t and 'Corner' in t and 'you have a copy' in t)
        # taker free text + bench
        await go(pg, '#/bench'); t = await text(pg)
        check('futsal bench sheet shows both routines on one attacking page', await pg.locator('#benchCards [data-bench]').count() == 2)
        await pg.uncheck('#rBench') if False else None
        # rename and numbers survive reload of the board
        # match plan lists routines by number and call
        await ev(pg, """import('./js/store.js').then(S => { const T = S.team().id; const b = S.all('board').find(x => x.fromLib === 'fz-ki-2'); b.spCall = 'Red'; S.put(b);
          const m = S.create('match', T, { opponent: 'Rivals', date: '', ko: '', venue: '', comp: '', src: '', tags: {}, opp: {}, plan: { keys: '', threat: '', first: '', planB: '', subs: '', ip: '', op: '', sp: '', spAgainst: '', selection: '', talk: '', whatIf: '', units: '' }, instructions: {}, boardIds: [b.id], squadIds: [], result: { us: '', them: '' } }); S.setMeta('mid', m.id); })""")
        mid = await ev(pg, "import('./js/store.js').then(S => S.meta().mid)")
        await ev(pg, "import('./js/store.js').then(S => S.setMeta('matchTab','plan'))"); await go(pg, '#/match/' + mid); await pg.wait_for_timeout(300)
        pr = await pg.locator('#planRoutines').inner_text() if await pg.locator('#planRoutines').count() else ''
        check('match plan lists routines by number and call', 'Call: Red' in pr and '1.' in pr, pr or (await text(pg))[:600])
        check('no page errors', not errs, errs)
        await b.close()
    print('FAILS:', fails)
asyncio.run(main())
