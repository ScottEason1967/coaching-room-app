# Futsal content (Nov 2026): a futsal team sees only futsal practice ideas, sessions, blocks, match-day
# templates and fields, opponent tags, match-plan prompts, examples and the futsal pathway. Every futsal
# idea links to its source. A football team sees exactly what it saw before.
import asyncio, re
from playwright.async_api import async_playwright
U = 'http://localhost:8765/'
fails = []
def check(name, ok, extra=''):
    print(('ok   ' if ok else 'FAIL ') + name, extra)
    if not ok: fails.append(name)
FOOT = re.compile(r"11v11|11 v 11|eleven|full-back|winger|striker|centre-back|\bCBs\b|the 9\b|the 6\b|the 8s?\b|4-4-2|4-3-3|3-5-2|throw-ins?|\bthrows\b|offside|crossing|Starting XI|UEFA C to Pro|Pro competences", re.I)
async def go(pg, h): await pg.evaluate(f"location.hash='{h}'"); await pg.wait_for_timeout(450)
async def text(pg): return await pg.evaluate("document.querySelector('.content').innerText + ' ' + [...document.querySelectorAll('.content input, .content textarea')].map(e => e.placeholder).join(' | ') + ' ' + [...document.querySelectorAll('.content option')].map(o => o.textContent).join(' | ')")

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        ctx = await b.new_context(viewport={'width': 390, 'height': 844}, service_workers='block')
        pg = await ctx.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto(U + 'index.html'); await pg.wait_for_timeout(800)
        await pg.evaluate("import('./js/store.js').then(S => S.setMeta('startHereDone', true))")
        # football first: the library is football's
        await go(pg, '#/ideas')
        fb = await text(pg)
        check('football: ideas show the football library', 'Playing out from the back' in fb and 'Power play' not in fb)
        # futsal team
        await go(pg, '#/team/new'); await pg.click('#tSp [data-sp="futsal"]'); await pg.fill('#tN', 'Newcastle Futsal'); await pg.click('#tGo'); await pg.wait_for_timeout(600)
        lib = await pg.evaluate("import('./js/templates.js').then(T => ({ n: T.DRILL_TEMPLATES.length, s: T.SESSION_TEMPLATES.length, sport: T.LIBRARY_SPORT, allSrc: T.DRILL_TEMPLATES.every(d => d.src && /^https:/.test(d.src.url) && d.sport === 'futsal'), themes: T.THEME_KEYS }))")
        check('futsal: library switches to futsal', lib['sport'] == 'futsal' and lib['n'] >= 25 and lib['s'] >= 10, lib)
        check('futsal: every practice is futsal and links to its source', lib['allSrc'])
        await go(pg, '#/ideas'); t = await text(pg)
        check('futsal: ideas page has no football', not FOOT.search(t) and 'Power play' in t, FOOT.findall(t))
        await go(pg, '#/idea/fz-pp'); t = await text(pg)
        bg = await pg.evaluate("getComputedStyle(document.querySelector('.content svg')).backgroundColor")
        check('futsal idea: Jorge Braz, a source link and a futsal court', 'Jorge Braz' in t and await pg.locator('#ideaSrc a[href^="https://www.fifatrainingcentre.com"]').count() == 1 and bg == 'rgb(201, 155, 99)', bg)
        await pg.click('#addD'); await pg.wait_for_timeout(600)
        d = await pg.evaluate("import('./js/store.js').then(S => { const d = S.all('drill').find(x => x.tplId === 'fz-pp'); return d && { sport: d.sport, preset: d.preset, src: d.src && d.src.who } })")
        check('futsal idea saved as a futsal drill on the full pitch', d and d['sport'] == 'futsal' and d['preset'] == 'full' and d['src'] == 'Jorge Braz', d)
        types = await pg.evaluate("[...document.querySelectorAll('[data-f=type] option')].map(o => o.textContent)")
        check('futsal drill: practice types say Game (5v5)', 'Game (5v5)' in types and 'Game (11v11)' not in types, types)
        await go(pg, '#/idea/fs-out'); t = await text(pg)
        check('futsal session idea lists its practices', 'Using the pivot to beat the press' in t and not FOOT.search(t))
        await go(pg, '#/ideas'); await pg.evaluate("document.querySelector('[data-act=only][data-arg=blocks], #ideaBlocks') || null")
        ladder = await pg.evaluate("import('./js/views/ideas.js').then(I => I.blockLadder('fpp').flat().map(t => t.id))")
        check('futsal block ladder for the power play uses futsal practices', ladder and all(x.startswith('fz-') for x in ladder), ladder)
        # match plan
        mid = await pg.evaluate("import('./js/views/match.js').then(M => import('./js/store.js').then(S => M.createMatch(S.team().id).id))")
        await pg.evaluate("import('./js/store.js').then(S => S.setMeta('matchTab', 'them'))"); await go(pg, '#/match/' + mid); t = await text(pg)
        check('futsal match: opponent tags are futsal (fly keeper, marking, futsal shapes)', 'Fly keeper' in t and '4-0' in t and '4-4-2' not in t and 'In the air' not in t)
        await pg.evaluate("import('./js/store.js').then(S => S.setMeta('matchTab', 'plan'))"); await go(pg, '#/home'); await go(pg, '#/match/' + mid); t = await text(pg)
        check('futsal match: lines, power play, fly keeper and set-play calls', all(x in t for x in ['Lines (quads)', 'Our power play', 'If they use a fly keeper', 'Set-play calls']), t[:120])
        check('futsal match plan: no football examples', not FOOT.search(t), FOOT.findall(t))
        await pg.evaluate("import('./js/store.js').then(S => S.setMeta('matchTab', 'day'))"); await go(pg, '#/home'); await go(pg, '#/match/' + mid); t = await text(pg)
        check('futsal match day: timeouts and fouls', 'Timeouts' in t and 'Fouls' in t and '10 m mark' in t)
        chal = await pg.evaluate(f"import('./js/challenges.js').then(C => import('./js/store.js').then(S => {{ const m = S.get('{mid}'); m.tags = {{ fly: 'use it a lot', press: 'full-pitch press', transition: 'dangerous on the counter' }}; return C.matchChallenges(m, m.team).map(q => q.text).join(' || ') }}))")
        check('futsal match check: power play, fly keeper and fouls prompts', 'power play' in chal and 'fly keeper' in chal and 'fouls' in chal and 'full-backs' not in chal and 'crossing' not in chal and '70th' not in chal, chal[:200])
        await go(pg, '#/mtemplates/' + mid); t = await text(pg)
        check('futsal match templates are futsal', 'Power play plan' in t and 'Doncaster' not in t and 'The FA matchday game plan' not in t)
        # pathway
        await pg.evaluate("import('./js/store.js').then(S => { const c = S.coach(); c.pathway = 'futsal'; S.put(c) })")
        await go(pg, '#/pathway'); t = await text(pg)
        check('futsal pathway: the futsal route and competences', all(x in t for x in ['National Futsal Course', 'UEFA Futsal B Diploma', 'Playing with and against a fly goalkeeper']) and 'UEFA Pro' not in t)
        await pg.click('[data-act=rate][data-arg="0:3"]'); await pg.wait_for_timeout(300)
        r = await pg.evaluate("import('./js/store.js').then(S => [S.coach().ratingsFutsal, S.coach().ratings])")
        check('futsal ratings kept apart from football ones', r[0].get('0') == 3 and r[1].get('0') != 3, r)
        await pg.click('[data-act=pathSp][data-arg=football]'); await pg.wait_for_timeout(400); t = await text(pg)
        check('pathway switch back to football', 'UEFA Pro' in t and 'National Futsal Course' not in t)
        # examples
        sid = await pg.evaluate("import('./js/views/session.js').then(M => import('./js/store.js').then(S => M.createSession(S.team().id, {}).id))")
        await go(pg, '#/session/' + sid); t = await text(pg)
        check('futsal session: futsal examples', 'the 6' not in t and 'CBs' not in t)
        # football team unchanged
        await pg.evaluate("import('./js/store.js').then(S => S.setTeam('t-thornaby'))"); await go(pg, '#/ideas'); t = await text(pg)
        check('football again: football library back', 'Playing out from the back' in t and 'Power play (5 v 4)' not in t)
        mid2 = await pg.evaluate("import('./js/views/match.js').then(M => import('./js/store.js').then(S => M.createMatch('t-thornaby').id))")
        await pg.evaluate("import('./js/store.js').then(S => S.setMeta('matchTab', 'them'))"); await go(pg, '#/match/' + mid2); t = await text(pg)
        check('football match: football tags unchanged', '4-4-2' in t and 'In the air' in t and 'Fly keeper' not in t)
        check('no page errors', not errs, errs)
        await b.close()
    print('FAILS:', fails)
asyncio.run(main())
