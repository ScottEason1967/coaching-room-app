# Futsal set plays, goalkeeping and position material (Nov 2026): kick-in, corner and free-kick routines
# from FIFA's futsal manual with numbered players and arrows on the diagram, UEFA set-play training games,
# FIFA goalkeeping practices, set-play and goalkeeper sessions, and the extra set-play and 4 v 5 principles.
import asyncio
from playwright.async_api import async_playwright
U = 'http://localhost:8765/'
fails = []
def check(name, ok, extra=''):
    print(('ok   ' if ok else 'FAIL ') + name, extra)
    if not ok: fails.append(name)
async def go(pg, h): await pg.evaluate(f"location.hash='{h}'"); await pg.wait_for_timeout(450)
async def text(pg): return await pg.evaluate("document.querySelector('.content').innerText")

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        ctx = await b.new_context(viewport={'width': 390, 'height': 844}, service_workers='block')
        pg = await ctx.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto(U + 'index.html'); await pg.wait_for_timeout(800)
        await pg.evaluate("import('./js/store.js').then(S => S.setMeta('startHereDone', true))")
        await go(pg, '#/team/new'); await pg.click('#tSp [data-sp="futsal"]'); await pg.fill('#tN', 'Newcastle Futsal'); await pg.click('#tGo'); await pg.wait_for_timeout(600)
        lib = await pg.evaluate("import('./js/templates.js').then(T => ({ keys: T.THEME_KEYS, sp: T.DRILL_TEMPLATES.filter(d => d.themes.includes('fspa')).length, gk: T.DRILL_TEMPLATES.filter(d => d.themes.includes('fgk')).length, src: T.DRILL_TEMPLATES.every(d => d.src && /^https:/.test(d.src.url)) }))")
        check('futsal library: set-play and goalkeeping themes', all(k in lib['keys'] for k in ['fspa', 'fspd', 'fgk']), lib['keys'])
        check('at least 10 set-play and 6 goalkeeping practices, all sourced', lib['sp'] >= 10 and lib['gk'] >= 6 and lib['src'], lib)
        await go(pg, '#/idea/fz-ki-1'); t = await text(pg)
        arrows = await pg.locator('.content svg g[data-t=a]').count()
        nums = await pg.evaluate("[...document.querySelectorAll('.content svg text')].map(e => e.textContent).join(',')")
        check('kick-in idea: FIFA source, numbered players and arrows', 'FIFA' in t and arrows >= 4 and '5' in nums and '3' in nums, (arrows, nums))
        await pg.click('#addD'); await pg.wait_for_timeout(600)
        d = await pg.evaluate("import('./js/store.js').then(S => { const d = S.all('drill').find(x => x.tplId === 'fz-ki-1'); return d && { a: d.arrows.length, preset: d.preset, type: d.type } })")
        check('saved kick-in keeps its arrows on the half pitch', d and d['a'] >= 4 and d['preset'] == 'half', d)
        await go(pg, '#/idea/fz-gk-edge'); t = await text(pg)
        check('goalkeeper idea: FIFA goalkeeping manual', 'Goalkeeping Coaching Manual' in t and 'three seconds' in t)
        await go(pg, '#/idea/fs-kickins'); t = await text(pg)
        check('kick-ins session lists its practices', 'Kick-in: shoot or find the far post' in t and 'Quick kick-ins and corners' in t)
        await go(pg, '#/idea/fs-keepers'); t = await text(pg)
        check('goalkeepers session lists its practices', 'Keeper: block and keep play going' in t)
        n = await pg.evaluate("import('./js/sports/index.js').then(I => { const p = I.pack('futsal'); const c = {}; p.starterPrinciples.forEach(s => c[s.phase] = (c[s.phase] || 0) + 1); return c })")
        check('set-play and 4 v 5 drafts stay at five or fewer per moment', n.get('sp') == 4 and n.get('pk') == 4 and max(n.values()) <= 5, n)
        # football library untouched
        await pg.evaluate("import('./js/store.js').then(S => S.setTeam('t-thornaby'))"); await go(pg, '#/ideas')
        fb = await pg.evaluate("import('./js/templates.js').then(T => T.THEME_KEYS.includes('fspa'))")
        check('football library has no futsal set-play theme', not fb)
        check('no page errors', not errs, errs)
        await b.close()
    print('FAILS:', fails)
asyncio.run(main())
