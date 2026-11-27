# Role cards (Nov 2026, next stage package B): futsal only, England Futsal Pride DNA wording, the team's own
# wording saved as a `role` record without touching the Pride DNA text, set-piece jobs and practices on the card.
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
        # football: no role cards anywhere
        await go(pg, '#/model')
        check('football: no Role cards link on the game model', await pg.locator('#roleCardsLink').count() == 0)
        await go(pg, '#/squad')
        check('football: no Role cards on the squad screen', await pg.locator('#squadRoles').count() == 0)
        await go(pg, '#/roles'); t = await text(pg)
        check('football: the role card screen only says it is for futsal', 'for futsal teams' in t and await pg.locator('#roleChips').count() == 0, t[:120])
        # futsal team with a squad
        await go(pg, '#/team/new'); await pg.click('#tSp [data-sp="futsal"]'); await pg.fill('#tN', 'Newcastle Futsal'); await pg.click('#tGo'); await pg.wait_for_timeout(700)
        await ev(pg, """import('./js/store.js').then(S => { const T = S.team().id; [['1','Ali','GK'],['4','Ben','FIX'],['7','Cal','ALA'],['9','Dev','PIV'],['11','Eli','ALA']].forEach(([n, m, ps]) => S.create('player', T, { num: +n, name: m, short: '', pos: ps, pos2: '', foot: '', notes: '', goals: [], obs: [] })); })""")
        await go(pg, '#/model')
        check('futsal: Role cards link on the game model', await pg.locator('#roleCardsLink').count() == 1)
        await go(pg, '#/squad')
        check('futsal: Role cards link and share option on the squad screen', await pg.locator('#squadRoles').count() == 1 and await pg.locator('[data-o="roles"]').is_checked())
        await go(pg, '#/roles/PIV'); t = await text(pg)
        chips = await ev(pg, "[...document.querySelectorAll('#roleChips .chip')].map(x => x.textContent)")
        check('position chips: goalkeeper, fixo, ala, pivot (and universal)', chips == ['Goalkeeper', 'Fixo', 'Ala (wing)', 'Pivot', 'Universal'], chips)
        check('pivot card: Pride DNA attributes and key principles', 'Retains possession under pressure' in t and 'Connects with team-mates in the attacking third' in t and 'Pride DNA wording' in t, t[:200])
        names = await ev(pg, "[...document.querySelectorAll('#pillars summary b')].map(x => x.textContent)")
        check('four pillars shown', names == ['Technical Excellence', 'Game Sense', 'Athletic Dominance', 'Emotional Intelligence'], names)
        src = await ev(pg, "document.querySelector('#roleSrc a') && document.querySelector('#roleSrc a').href")
        check('source line links to the England Futsal player resources page', src == 'https://www.englandfutsal.com/player-resources' and 'Pride DNA Framework: How We Play' in t, src)
        pr = await ev(pg, "[...document.querySelectorAll('#rolePrac .item .t')].map(x => x.textContent)")
        check('practices for the pivot come from the library (fpivot / ffinish)', len(pr) >= 3 and 'Using the pivot to beat the press' in pr and not any('Kick-in' in x for x in pr), pr)
        check('no set-piece jobs yet: says so', await pg.locator('#roleNoJobs').count() == 1)
        # jobs from a copied routine appear for the pivot
        await go(pg, '#/setpieces'); await pg.click('[data-act="copy"][data-arg="fz-ki-2"]'); await pg.wait_for_timeout(600)
        await go(pg, '#/roles/PIV'); t = await text(pg)
        check('In our set pieces lists the pivot\'s job from the routine', await pg.locator('#roleJobs .item').count() == 1 and 'your job: Pivot: moves from the centre' in t, t[-700:])
        await go(pg, '#/roles/GK'); t = await text(pg)
        check('goalkeeper card has its own text', 'Quality distribution' in t and 'Retains possession' not in t)
        await go(pg, '#/roles/UNI'); t = await text(pg)
        check('universal: pillars only, no edit button', await pg.locator('#uniNote').count() == 1 and await pg.locator('#roleEdit').count() == 0 and await pg.locator('#pillars').count() == 1)
        # edit for our team
        await go(pg, '#/roles/PIV'); await pg.click('#roleEdit'); await pg.wait_for_timeout(300)
        check('edit sheet starts with the Pride DNA lines, reset disabled', 'Retains possession under pressure' in await pg.input_value('#reA') and await pg.is_disabled('#reR'))
        await pg.fill('#reA', 'Hold it up with our back to goal\nTurn and shoot'); await pg.click('#reS'); await pg.wait_for_timeout(500)
        t = await text(pg)
        rec = await ev(pg, "import('./js/store.js').then(S => { const r = S.all('role')[0]; return r && { pos: r.pos, attrs: r.attrs, principles: r.principles, team: r.team } })")
        check('our wording saved as a role record; principles still the Pride DNA', rec and rec['attrs'] == ['Hold it up with our back to goal', 'Turn and shoot'] and rec['principles'] is None, rec)
        check('card shows Our wording for attributes and Pride DNA wording for principles', 'Hold it up with our back to goal' in t and 'Our wording' in t and 'Pride DNA wording' in t)
        pride = await ev(pg, "import('./js/sports/futsal-roles.js').then(R => R.ROLES.PIV.attrs[0])")
        check('the Pride DNA text itself is unchanged', pride == 'Retains possession under pressure', pride)
        await pg.click('#roleEdit'); await pg.wait_for_timeout(300); await pg.click('#reR'); await pg.wait_for_timeout(400)
        await pg.click('#cfOk') if await pg.locator('#cfOk').count() else None
        await pg.wait_for_timeout(300)
        btn = pg.locator('.sheet button:has-text("Reset")')
        if await btn.count(): await btn.last.click(); await pg.wait_for_timeout(500)
        t = await text(pg)
        check('reset goes back to the Pride DNA wording', 'Retains possession under pressure' in t and 'Hold it up with our back' not in t, t[:200])
        # share toggle
        await pg.uncheck('#roleShare'); await pg.wait_for_timeout(300)
        r2 = await ev(pg, "import('./js/roles.js').then(R => { const T = window.__T; return null })") if False else None
        shared = await ev(pg, "import('./js/store.js').then(S => import('./js/roles.js').then(R => R.roleContent(S.team().id, 'PIV').shared))")
        check('Show on player pages can be turned off per position', shared is False, shared)
        check('no page errors', not errs, errs)
        await b.close()
    print('FAILS:', fails)
asyncio.run(main())
