# Create an account from the sign-in screen (Nov 2026). Scott signs out of Joe's account on the same
# device, makes his own, sets up Newcastle Futsal and invites the coach as admin. Nothing of Joe's comes
# with him and Joe's data is untouched. Also: the header starts below the iOS fade in the home-screen app.
import asyncio, re
from playwright.async_api import async_playwright
exec(open('staff.py').read().split('async def main')[0])

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        srv.op_signup({'email': 'joe@example.com', 'password': 'joe-pass-123'})
        pg = await device(b, example=True)
        await pg.goto(U + 'index.html'); await pg.wait_for_timeout(600)
        check('sign-in screen offers to create an account', await pg.locator('#cNew').count() == 1)
        await pg.fill('#cE', 'joe@example.com'); await pg.fill('#cP', 'joe-pass-123'); await pg.click('#cIn'); await pg.wait_for_timeout(1500)
        await sync(pg); jid = srv.users['joe@example.com'][1]['id']
        joe_before = sorted(k for k, r in srv.items.items() if r['owner'] == jid)
        sa = await pg.evaluate("[...document.styleSheets].flatMap(ss => { try { return [...ss.cssRules] } catch (e) { return [] } }).some(r => r.media && /standalone/.test(r.media.mediaText) && /#topbar\\.hdr/.test(r.cssText) && /26px/.test(r.cssText))")
        check('home-screen app: header content starts below the iOS fade', sa)
        await pg.evaluate("import('./js/cloud.js').then(c => c.signOut())"); await pg.wait_for_timeout(600)
        await pg.click('#cNew'); await pg.wait_for_timeout(200)
        check('create-account form shows', await pg.locator('#gN').count() == 1 and await pg.locator('#cUp').count() == 1)
        await pg.screenshot(path='shots/signup-gate.png')
        # existing email is refused politely
        await pg.fill('#gN', 'Scott'); await pg.fill('#cE', 'joe@example.com'); await pg.fill('#cP', 'another-pass-1'); await pg.click('#cUp'); await pg.wait_for_timeout(800)
        m = await pg.inner_text('#gM')
        check('an email already in use is explained', 'already an account' in m, m)
        await pg.click('#cNew') if await pg.locator('#cNew').count() else None
        if await pg.locator('#gN').count() == 0: await pg.click('#cNew')
        await pg.fill('#gN', 'Scott Eason'); await pg.fill('#cE', 'scott@example.com'); await pg.fill('#cP', 'scott-pass-1'); await pg.click('#cUp'); await pg.wait_for_timeout(1800)
        body = await pg.evaluate('document.body.innerText')
        check('new account lands on Set up your team', await pg.locator('#newTeam').count() == 1, body[:160])
        check('nothing of Thornaby or Joe on the new account', not re.search(r'Thornaby|Player 1\b', body), body[:200])
        await pg.click('#tSp [data-sp="futsal"]'); await pg.fill('#tN', 'Newcastle Futsal'); await pg.click('#tGo'); await pg.wait_for_timeout(600)
        await sync(pg); sid = srv.users['scott@example.com'][1]['id']
        teams = [r for r in srv.items.values() if r['owner'] == sid and r['kind'] == 'team']
        check('Newcastle Futsal made under Scott', len(teams) == 1 and teams[0]['data'].get('sport') == 'futsal' and teams[0]['data'].get('name') == 'Newcastle Futsal', [t['data'] for t in teams])
        tid = teams[0]['id'] if teams else None
        check('Scott owns it', any(x['team_id'] == tid and x['user_id'] == sid and x['role'] == 'owner' for x in srv.members))
        check('Scott’s name on his profile', (srv.items.get('coach:' + sid) or {}).get('data', {}).get('name') == 'Scott Eason')
        check('no Thornaby record uploaded under Scott', not any(r['owner'] == sid and 'thornaby' in str(r['data']).lower() for r in srv.items.values()))
        check('Joe’s cloud data unchanged', sorted(k for k, r in srv.items.items() if r['owner'] == jid) == joe_before)
        await pg.evaluate("import('./js/store.js').then(S => S.setMeta('startHereDone', true))")
        tok = await invite(pg, 'Newcastle Coach', 'coach@newcastle.example', 'admin')
        check('Scott can invite the coach as admin', srv.invites[tok]['role'] == 'admin' and srv.invites[tok]['team_id'] == tid, srv.invites[tok])
        C = await join(b, tok, 'Newcastle Coach', 'coach@newcastle.example', 'coach-pass-1')
        cid = srv.users['coach@newcastle.example'][1]['id']
        check('the coach joins as admin', any(x['team_id'] == tid and x['user_id'] == cid and x['role'] == 'admin' for x in srv.members))
        check('no page errors', not pg.errs and not C.errs, pg.errs + C.errs)
        await b.close()
    print('FAILS:', fails)
asyncio.run(main())
