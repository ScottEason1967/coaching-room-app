# Three phone problems Scott hit on 27 Nov 2026 while building frames:
# 1. Saving frames quickly showed "someone else changed this" with nobody else signed in: an edit made
#    while the previous upload was still on its way was treated as a clash. Uploads are slowed here so
#    edits land mid-upload; no clash may be reported and the last edit must reach the server. (Before
#    the fix the edit made mid-upload was also marked as sent and never went up, so frames were lost.)
# 2. Play on a phone must leave the whole pitch on screen below the header.
# 3. Full screen: the Done button must sit below the iPhone status bar and take you back out.
import asyncio, json
from playwright.async_api import async_playwright
from mockserver import Server
U = 'http://localhost:8765/'
srv = Server(); MOCK = open('mocksb.js').read(); slow = {'on': False}
fails = []
def check(name, ok, extra=''):
    print(('ok   ' if ok else 'FAIL ') + name, extra)
    if not ok: fails.append(name)

async def handler(op, p):
    if slow['on'] and op == 'query' and '"upsert"' in p: await asyncio.sleep(1.2)
    return srv.handle(op, p)

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        dev = {k: v for k, v in p.devices['iPhone 13'].items() if k != 'default_browser_type'}
        ctx = await b.new_context(**dev, service_workers='block')
        await ctx.expose_function('__srv', handler)
        await ctx.route('**/js/config.js', lambda r: r.fulfill(content_type='text/javascript', body="export default {url:'https://example.supabase.co',anonKey:'test-anon',exampleData:true};"))
        await ctx.route('**/vendor/supabase.js', lambda r: r.fulfill(content_type='text/javascript', body='/* blocked in test */'))
        await ctx.add_init_script(MOCK)
        pg = await ctx.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        srv.op_signup({'email': 'scott@example.com', 'password': 'correct-horse-1'})
        await pg.goto(U + 'index.html#/cloud'); await pg.wait_for_timeout(500)
        await pg.fill('#cE', 'scott@example.com'); await pg.fill('#cP', 'correct-horse-1'); await pg.click('#cIn'); await pg.wait_for_timeout(1500)
        await pg.evaluate("import('./js/store.js').then(S => S.setMeta('startHereDone', true))")
        await pg.evaluate("location.hash='#/team/new'"); await pg.wait_for_timeout(500)
        await pg.click('#tSp [data-sp="futsal"]'); await pg.fill('#tN', 'Newcastle Futsal'); await pg.click('#tGo'); await pg.wait_for_timeout(800)
        bid = await pg.evaluate("""import('./js/store.js').then(S => { const t = S.team(); return S.create('board', t.id, { name: 'Kick-in', type: 'sketch', frames: [
            { id: 'f1', name: 'a', items: [{ id: 'i1', kind: 'ball', x: 10, y: 20 }], arrows: [] },
            { id: 'f2', name: 'b', items: [{ id: 'i1', kind: 'ball', x: 10, y: 30 }], arrows: [] }] }).id })""")
        await pg.evaluate("import('./js/cloud.js').then(c => c.sync())"); await pg.wait_for_timeout(1500)
        toasts = []
        await pg.expose_function('__toast', lambda t: toasts.append(t))
        await pg.evaluate("new MutationObserver(() => document.querySelectorAll('.toast').forEach(t => { if (!t.dataset.seen) { t.dataset.seen = 1; window.__toast(t.textContent) } })).observe(document.body, { childList: true, subtree: true })")

        # 1. edits while uploads are in flight
        slow['on'] = True
        for n in range(6):
            await pg.evaluate(f"""import('./js/store.js').then(S => {{ const b = S.get('{bid}'); b.frames.push({{ id: 'n{n}', name: 'Frame {n}', items: [{{ id: 'i1', kind: 'ball', x: 10, y: {n}+5 }}], arrows: [] }}); S.put(b); }})""")
            await pg.evaluate("import('./js/cloud.js').then(c => { c.sync() })")   # not waited for: the next edit lands mid-upload
            await pg.wait_for_timeout(400)
        slow['on'] = False
        await pg.wait_for_timeout(1500); await pg.evaluate("import('./js/cloud.js').then(c => c.sync())"); await pg.wait_for_timeout(1500)
        conf = await pg.evaluate("import('./js/store.js').then(S => S.conflicts().length)")
        row = srv.items.get(bid); nfr = len(row['data']['frames']) if row else 0
        check('quick frame edits during uploads: no clash reported', conf == 0 and not [t for t in toasts if 'newer change' in t], (conf, toasts))
        check('every frame reached the server', nfr == 8, nfr)

        # 2. play keeps the whole pitch on screen
        await pg.evaluate(f"location.hash='#/board/{bid}'"); await pg.wait_for_timeout(900)
        await pg.evaluate("window.scrollTo(0, document.body.scrollHeight)"); await pg.wait_for_timeout(300)
        await pg.click('[data-act=play]'); await pg.wait_for_timeout(500)
        g = await pg.evaluate("(() => { const r = document.querySelector('#pitch').getBoundingClientRect(); return { top: r.top, bottom: r.bottom, hdr: document.getElementById('topbar').offsetHeight, vh: innerHeight } })()")
        check('play on a phone: whole pitch below the header and on screen', g['top'] >= g['hdr'] - 1 and g['bottom'] <= g['vh'] + 1, g)
        await pg.wait_for_timeout(12000)

        # 3. full screen and back (as on an iPhone home-screen app: 47 px under the status bar)
        await pg.add_style_tag(content=':root{--safe-t:47px !important}')
        await pg.click('[data-act=fsOn]'); await pg.wait_for_timeout(500)
        d = await pg.evaluate("(() => { const r = document.querySelector('.fsbar [data-act=fsOff]').getBoundingClientRect(); return { top: r.top, h: r.height } })()")
        check('full screen: Done sits below the status bar', d['top'] >= 47 and d['h'] >= 36, d)
        await pg.click('.fsbar [data-act=fsOff]'); await pg.wait_for_timeout(400)
        out = await pg.evaluate("!document.body.classList.contains('fsmode') && !document.querySelector('#pitchrow').classList.contains('fs')")
        check('Done takes you out of full screen', out)
        check('no page errors', not errs, errs)
        await b.close()
    print('FAILS:', fails)
asyncio.run(main())
