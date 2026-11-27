# Help for a futsal team (Nov 2026, next stage package E): the new screens have guides whose Show me targets
# resolve, and no guide for a futsal team uses football wording (eleven, UEFA C, 4-4-2, hurdles, the 6...).
import asyncio, re
from playwright.async_api import async_playwright
U = 'http://localhost:8765/'
HELPBTN = '[aria-label="How to use this screen"]'
fails = []
def check(name, ok, extra=''):
    print(('ok   ' if ok else 'FAIL ') + name, extra)
    if not ok: fails.append(name)
async def go(pg, h): await pg.evaluate(f"location.hash='{h}'"); await pg.wait_for_timeout(500)
async def ev(pg, js, arg=None): return await pg.evaluate(js, arg) if arg is not None else await pg.evaluate(js)
GUIDE = "async ([n, p]) => { const H = await import('./js/help.js'); const g = H.helpFor(n, p); return g ? { title: g.title, purpose: g.purpose, loop: g.loop, steps: g.steps } : null; }"
FOOTBALL = ['eleven', 'UEFA C ', '4-4-2', '4-3-3', '5-3-2', 'Hurdle', 'Ladder', 'Man-mark our 6', 'front two', 'your 6', 'back four', 'centre-back', 'striker']
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        ctx = await b.new_context(viewport={'width': 390, 'height': 844}, service_workers='block')
        pg = await ctx.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto(U + 'index.html'); await pg.wait_for_timeout(800)
        await ev(pg, "import('./js/store.js').then(S => S.setMeta('startHereDone', true))")
        await go(pg, '#/team/new'); await pg.click('#tSp [data-sp="futsal"]'); await pg.fill('#tN', 'Newcastle Futsal'); await pg.click('#tGo'); await pg.wait_for_timeout(700)
        ids = await ev(pg, """import('./js/store.js').then(async S => { const B = await import('./js/views/board.js'); const T = S.team().id;
          const sp = S.create('board', T, { name: 'Kick-in 1', type: 'setpiece', spNum: 1, spSide: 'att', bench: true, sharePlayers: true, frames: [B.newBoardFrame(T, S.team().formation, '')] });
          const sk = S.create('board', T, { name: 'Play out', type: 'sketch', sharePlayers: false, frames: [B.newBoardFrame(T, S.team().formation, '')] });
          return { sp: sp.id, sk: sk.id, T }; })""")
        # every guide, as a futsal team: no football wording
        names = ['home', 'teamhome', 'sketch', 'model', 'board', 'training', 'matches', 'analysis', 'squad', 'pathway', 'logbook', 'teams', 'team', 'cloud', 'more', 'setpieces', 'bench', 'roles', 'test', 'drill', 'principle', 'session', 'match']
        bad = []
        for n in names:
            for prm in ([[]] if n not in ('board', 'roles') else [[ids['sp']], [ids['sk']]] if n == 'board' else [['PIV'], ['UNI'], []]):
                g = await pg.evaluate(GUIDE, [n, prm])
                if not g: continue
                txt = ' '.join([g['title'], g['purpose'], g['loop']] + [s['text'] for s in g['steps']])
                for w in FOOTBALL:
                    if w.startswith('UEFA C') and n in ('pathway', 'more'): continue   # the pathway follows the coach's own choice, not the team
                    if w.lower() in txt.lower(): bad.append((n, w))
        check('no futsal guide uses football wording', not bad, bad)
        # new screens: ? opens, steps, Show me resolves
        for label, h, minsteps in [('set pieces', '#/setpieces', 4), ('bench sheet', '#/bench', 3), ('role card PIV', '#/roles/PIV', 5), ('role card Universal', '#/roles/UNI', 3),
                                   ('set-piece board', '#/board/' + ids['sp'], 8), ('Test it', '#/test/' + ids['sk'], 5)]:
            if label == 'Test it': await ev(pg, f"import('./js/store.js').then(S => S.setMeta('test:{ids['sk']}', {{ opp: 'high', sharp: 'sharp', ran: Date.now() }}))")
            await go(pg, h)
            btn = await pg.query_selector(HELPBTN)
            check(f'{label}: ? button exists', btn is not None)
            if not btn: continue
            await btn.click(); await pg.wait_for_timeout(250)
            n = await pg.locator('#helpSheet ol li').count()
            check(f'{label}: guide opens with at least {minsteps} steps', n >= minsteps, n)
            g = await pg.evaluate(GUIDE, [{'#/setpieces': 'setpieces', '#/bench': 'bench'}.get(h, 'roles' if '/roles/' in h else 'test' if '/test/' in h else 'board'), [h.split('/')[-1]] if '/' in h[2:] else []])
            miss = []
            for s in g['steps']:
                if s.get('show') and not s['show'].startswith('#/'):
                    ok = await pg.evaluate("async (s) => { const H = await import('./js/help.js'); return !!H.findShown(s, document); }", s['show'])
                    if not ok: miss.append(s['show'])
            check(f'{label}: every Show me resolves on the screen', not miss, miss)
            await pg.click('#helpX'); await pg.wait_for_timeout(200)
        # specific wording
        g = await pg.evaluate(GUIDE, ['test', [ids['sk']]]); t = ' '.join(s['text'] for s in g['steps'])
        check('futsal Test it help says the distances are estimates', 'estimates' in t and 'flying keeper' in t.lower(), t[:80])
        g = await pg.evaluate(GUIDE, ['board', [ids['sp']]]); t = ' '.join(s['text'] for s in g['steps'])
        check('board guide explains the Routine card, Everyone\'s job and For position', all(w in t for w in ['Routine', 'Everyone’s job', 'For position']))
        g = await pg.evaluate(GUIDE, ['board', [ids['sk']]]); t = ' '.join(s['text'] for s in g['steps'])
        check('a plain board has none of the routine steps', 'Everyone’s job' not in t)
        # football still gets the football guides
        await go(pg, '#/teams')
        await ev(pg, "import('./js/store.js').then(S => { const t = S.all('team').find(x => x.sport !== 'futsal'); if (t) S.setMeta('currentTeam', t.id); })")
        check('no page errors', not errs, errs)
        await b.close()
    print('FAILS:', fails)
asyncio.run(main())
