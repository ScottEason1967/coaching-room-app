# Home, board first (HOME-BRIEF): hero = last edited board, "+ New sketch" and "+ Board" make a sketch,
# four start tiles per sport, recent boards (next three by edit time), This week tiles, empty state, viewer, laptop tabs.
from playwright.sync_api import sync_playwright
U = 'http://localhost:8765/'
FAILS = []
def check(label, ok):
    print(('ok   ' if ok else 'FAIL ') + label)
    if not ok: FAILS.append(label)
G = lambda pg, js: pg.evaluate("import('./js/store.js').then(S => (" + js + "))")
FR = "[{id:'f1',name:'Frame 1',phase:'',notes:'',items:[],arrows:[],oppShape:''}]"
def mk(pg, name, upd):
    return G(pg, f"(() => {{ const b = S.create('board', S.team().id, {{name:'{name}', type:'sketch', frames:{FR}, sharePlayers:false}}); return b.id; }})()")
with sync_playwright() as p:
    b = p.chromium.launch()
    for sport in ['football', 'futsal']:
        ctx = b.new_context(viewport={'width': 390, 'height': 844}); pg = ctx.new_page(); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.goto(U + '#/home'); pg.wait_for_timeout(900)
        if sport == 'futsal':
            G(pg, "S.put({...S.team(), sport:'futsal', formation:'3-1'})"); pg.reload(); pg.wait_for_timeout(900)
        for r in G(pg, "S.boards(S.team().id).map(b=>b.id)"): G(pg, f"S.del('{r}')")
        pg.goto(U + '#/home'); pg.wait_for_timeout(500); pg.reload(); pg.wait_for_timeout(900)
        check(sport + ': empty state shows a blank pitch and + New sketch', pg.locator('#hero.empty').count() == 1 and pg.locator('#heroNew').count() == 1 and pg.locator('#recentBoards').count() == 0)
        tiles = pg.locator('.starttile').all_inner_texts()
        check(sport + ': four start tiles', len(tiles) == 4 and 'Blank pitch' in tiles[0] and 'Our shape' in tiles[1] and 'Set piece' in tiles[2])
        check(sport + ': fourth tile is ' + ('Power play' if sport == 'futsal' else 'Against their shape'), ('Power play' if sport == 'futsal' else 'Against their shape') in tiles[3])
        check(sport + ': This week tiles are links', pg.locator('#nextMatch').count() == 1 and pg.locator('#nextSession').count() == 1)
        # three boards edited in order: A oldest, then B, C newest; plus D, E -> hero C, recent D? build explicit order
        ids = []
        for n in ['A', 'B', 'C', 'D', 'E']:
            ids.append(mk(pg, 'Board ' + n, 0)); pg.wait_for_timeout(30)
        # touch B last so it is the newest
        G(pg, f"S.put({{...S.get('{ids[1]}')}})") ; pg.reload(); pg.wait_for_timeout(900)
        check(sport + ': hero is the last edited board', 'board b' in pg.inner_text('#heroName').lower())
        rec = pg.locator('#recentBoards .rn').all_inner_texts()
        check(sport + ': recent shows the next three, newest first', rec == ['Board E', 'Board D', 'Board C'])
        pg.click('#heroOpen'); pg.wait_for_timeout(600)
        check(sport + ': Open goes to that board', pg.url.endswith('/board/' + ids[1]))
        pg.goto(U + '#/home'); pg.wait_for_timeout(500); n0 = len(G(pg, "S.boards(S.team().id)"))
        pg.click('#heroNew'); pg.wait_for_timeout(700)
        check(sport + ': + New sketch makes a sketch and opens it', '/board/' in pg.url and len(G(pg, "S.boards(S.team().id)")) == n0 + 1)
        pg.goto(U + '#/home'); pg.wait_for_timeout(500); n0 = len(G(pg, "S.boards(S.team().id)"))
        pg.click('#navPlus'); pg.wait_for_timeout(700)
        check(sport + ': round + Board in the bottom bar makes a sketch', '/board/' in pg.url and len(G(pg, "S.boards(S.team().id)")) == n0 + 1)
        pg.goto(U + '#/home'); pg.wait_for_timeout(500)
        pos = pg.evaluate("[...document.querySelectorAll('#bottomnav > *')].map(e => e.id === 'navPlus' ? 'plus' : e.className.split(' ')[0])")
        check(sport + ': bottom bar order Home, Team, +, Training, Match, Analysis', pos == ['home', 'team', 'plus', 'training', 'match', 'analysis'])
        pg.click('#st-blank'); pg.wait_for_timeout(700)
        bid = pg.url.split('/board/')[1]
        check(sport + ': Blank pitch tile makes an empty board', G(pg, f"S.get('{bid}').frames[0].items.length") == 0)
        pg.goto(U + '#/home'); pg.wait_for_timeout(500)
        pg.click('#st-shape'); pg.wait_for_timeout(400)
        check(sport + ': Our shape asks for a shape', pg.locator('#shapeSheet [data-shape]').count() >= 2)
        pg.click('#shapeSheet [data-shape]'); pg.wait_for_timeout(700)
        check(sport + ': picking a shape opens a board with players', '/board/' in pg.url and G(pg, "S.get(location.hash.split('/board/')[1]).frames[0].items.length") > 3)
        pg.goto(U + '#/home'); pg.wait_for_timeout(500)
        pg.click('#st-setpiece'); pg.wait_for_timeout(500)
        check(sport + ': Set piece tile opens the set piece sheet', pg.locator('.sheet').count() >= 1 or pg.locator('[role=dialog]').count() >= 1)
        pg.keyboard.press('Escape'); pg.goto(U + '#/home'); pg.wait_for_timeout(500)
        last = 'power' if sport == 'futsal' else 'against'
        pg.click('#st-' + last); pg.wait_for_timeout(500)
        if sport == 'football':
            check('football: Against their shape asks for a formation', pg.locator('#againstSheet [data-shape]').count() >= 2)
            pg.click('#againstSheet [data-shape]'); pg.wait_for_timeout(700)
        else: pg.wait_for_timeout(300)
        bid = pg.url.split('/board/')[1]
        check(sport + ': ' + last + ' tile opens a board with the other side on', any(i['kind'] == 'opp' for i in G(pg, f"S.get('{bid}').frames[0].items")))
        check(sport + ': no page errors', not errs)
        ctx.close()
    # viewer: cannot create
    ctx = b.new_context(viewport={'width': 390, 'height': 844}); pg = ctx.new_page()
    pg.goto(U + '#/home'); pg.wait_for_timeout(900)
    G(pg, "S.setMeta('roles', { [S.team().id]: 'viewer' })"); pg.reload(); pg.wait_for_timeout(900)
    check('viewer: no + Board, no + New sketch, no start tiles', pg.locator('#navPlus').count() == 0 and pg.locator('#heroNew').count() == 0 and pg.locator('.starttile').count() == 0)
    check('viewer: bottom bar has five tabs', pg.evaluate("document.querySelectorAll('#bottomnav > *').length") == 5)
    ctx.close()
    # laptop: tabs centred, + Board in top bar, no bottom bar
    ctx = b.new_context(viewport={'width': 1280, 'height': 800}); pg = ctx.new_page()
    pg.goto(U + '#/home'); pg.wait_for_timeout(900)
    r = pg.evaluate("(() => { const n = document.querySelector('.topnav').getBoundingClientRect(); return [(n.left + n.right) / 2, innerWidth / 2]; })()")
    check('laptop: top tabs sit in the middle', abs(r[0] - r[1]) < 40)
    check('laptop: + Board button in the top bar, no bottom bar', pg.locator('#topPlus').is_visible() and not pg.locator('#bottomnav').is_visible())
    n0 = len(G(pg, "S.boards(S.team().id)")); pg.click('#topPlus'); pg.wait_for_timeout(700)
    check('laptop: + Board makes a sketch', '/board/' in pg.url and len(G(pg, "S.boards(S.team().id)")) == n0 + 1)
    ctx.close(); b.close()
print('FAILS:', FAILS)
