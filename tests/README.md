# Tests

Automated checks used while building the app. Run from this folder with the app served locally.

Needs: Python 3, `pip install playwright` then `playwright install chromium`. The database tests need PostgreSQL 16.

    cd ..                      # the app folder
    python3 -m http.server 8765 &
    cd tests
    python3 screens.py phone   # every screen at phone size; also ipad, laptop. Screenshots go to tests/shots/
    python3 touch.py           # touch drags, arrows, frames, swaps, drill kit, print
    python3 loop.py            # session -> review gate -> review -> carried forward; squad import; match cards
    python3 sync_and_links.py  # two devices syncing via a stand-in server; player/staff links; PIN lockout
    python3 offline.py         # service worker: loads and works with no network
    python3 my_sync.py         # review (Nov 2026): sign-in-then-edit pushes; empty review does not clear the gate;
                               #   wrong device clock is flagged; an edit lost to last-write-wins is kept on the Cloud screen
    python3 my_flush.py        # review (Nov 2026): text typed just before the app is backgrounded is marked for sync
    python3 gate.py            # sign-in screen (Nov 2026): nothing shows signed out, sign in/out, reset link, a second
                               #   account on the same device never receives or pushes the first account's data
    python3 pictures.py        # profile photo, club badge, player photos set by the player from her page (Nov 2026)
    psql -h /tmp -p 5499 -U postgres -f pg_photos.sql              # player photo rules: her PIN only, JPEG only, size cap
    python3 help.py            # help layer (Nov 2026): every screen's ? guide opens at 390px, every Show me lands on a
                               #   control, the sheet fits the width, the top bar's three buttons fit

None of these scripts assert; they print. Read the output. "player page shows name: False" used to be printed by a
case-sensitive check against an uppercase heading, not by a bug (fixed in the script).

Database rules (needs postgres on a spare port):

    initdb -D /tmp/pgd -A trust && pg_ctl -D /tmp/pgd -o '-p 5499 -k /tmp' start
    psql -h /tmp -p 5499 -U postgres -v ON_ERROR_STOP=1 -f pg_stub.sql       # stand-ins for Supabase roles and auth.uid()
    psql -h /tmp -p 5499 -U postgres -v ON_ERROR_STOP=1 -f ../supabase/schema.sql
    psql -h /tmp -p 5499 -U postgres -f pg_rules.sql                           # RLS, LWW, PIN hashing, lockout

`mocksb.js` and `mockserver.py` stand in for supabase-js and the Supabase API. They mirror the rules in schema.sql but they are not Supabase: a test against a live project is still needed.

- `ideas.py`: practice ideas library. Checks every theme has practices, every diagram sits inside its area, principle theme tags link to ideas, and "Add to my drills" and "Plan a session from this" work.
- `squad_import.py`: pasting a real squad over the example players (no made-up positions, captain mark stripped, leftover examples removed).
- `fixtures.js`: puts back the old example drill (dr-rondo) and match (mt-cls) for tests written against them. The app no longer seeds them.
- `block_build.py`: building a block from the top: sessions per week (new, template, moved in) and drills per session from the block page.
- `sketch.py`: tactics and drill sketches, Save to (set piece, principle, match plan, drill, my drills, a session), Clear all.
- `board_phone.py`: on a phone the frames sit above the pitch and the page scrolls from beside it.
- `templates_everywhere.py`: a template route on every planning screen (Programme, block weeks, Sessions, empty and filled sessions, Drills); block templates make four sessions that get more game-like each week.
- `match_templates.py`: match day templates from Match, the plan overview, Opposition and On the day; using one fills only empty parts and never overwrites; print shows the new parts.
- `pg_team.sql` (with `pg_team_before.sql`): coaching staff rules in a real Postgres. Load pg_stub.sql, the old schema (schema.sql up to section 3), pg_team_before.sql, then schema.sql twice, then run pg_team.sql: upgrade of existing data, invites, roles, merging edits field by field, viewers, privacy. (`pg_rules.sql` is for the rules before section 3.)
- `staff.py`: Joe invites the manager and a viewer from the Staff screen; they join from the link; both edit one match plan; same-box edits; the analysis gate; roles changed and removed. Live updates and who's here need the real Supabase.
- `captain.py`: captain and vice-captain from the squad list (C / VC), the player page and a pasted list; one of each per team.
- `board_nav_filter.py`: locked arrows carry to the next frames and stay on screen when playing; on a laptop the main menu sits in the top bar and stays when scrolling; the practice library filter takes several themes, each card labelled.
- `links.py`: My links: England Football Learning by default, your own course link, shown in the profile menu and on the Pathway.
- `dup_sync.py`: the red dot "ON CONFLICT DO UPDATE command cannot affect row a second time". Plants a profile copy under its cloud name and a record stored under the wrong id, then checks sync recovers, the newer profile reaches the cloud, and the Staff screen loads. The stand-in server now refuses a doubled id in one upload, as Supabase does.
- `test_it.py`: Test it. A four-frame play-out tested against every style and sharpness: the press reaches the ball, nobody moves faster than allowed, every "they get to the pass" finding has them arriving first by its own numbers, a low block flags nothing serious in our half, the man-marker stays on the 6, a problem over several frames is listed once. Then the screens: button, sheet with the next match first, header, Show me, answers kept, change opponent, help.
- `header.py`: one header on every screen. On a laptop the tabs sit in the same place on every page (Home included); on both sizes the badge and title do too; every header is the navy band; no back link that only repeats a tab; deeper screens keep theirs.
- `sport_foundation.py`: sports, phase 1. Football boards, formations and opposition exactly as before; Add a team asks for the sport; a futsal team gets futsal systems, positions (squad paste maps Pivot, Fixo, Ala, Universal), a 20 x 40 m pitch, five a side, futsal drill areas, no Test it yet; team header colour (readable at 4.5:1) without moving the tabs; Newcastle Futsal badge built in. Cloud: a brand-new account starts on Set up your team with nothing of Thornaby uploaded; a fresh device never overwrites the profile already in the account. Runs with real scrollbars.
- `futsal_board.py`: sports, phase 2. Futsal board on a 390 px phone: tools in a column beside the court (each 44 px or more, nothing scrolls sideways), court wider than the old 209 px; Full screen (court 360 px or more, frame buttons, tools, page behind locked, Done); sideways puts the tools back above; light timber court with red lines, dark arrows, charcoal opposition (football keeps grass, white and yellow arrows, red opposition); shapes sheet with pictures (six ours, Theirs tab with the presses and flying keeper); full-pitch press puts them in our half; 5 v 4 sends our keeper up the pitch and he stays green; base system list excludes the power play; futsal drill kit has a 3 m goal and no football goal; print and share pictures use the timber court.
- `signup_gate.py`: create an account from the sign-in screen after signing out of another account; nothing carries over, new futsal team, admin invite works; the header starts below the iOS fade in the home-screen app.
- `futsal_model.py`: futsal game model: power play and fly-keeper moments, futsal wording on Shape and in the editor, sourced draft principles; football unchanged.
- `futsal_content.py`: a futsal team sees only futsal ideas, sessions, blocks, match-day templates and fields, opponent tags, match-plan prompts and the futsal pathway, every idea sourced; a football team is unchanged.
- `futsal_setplays.py`: futsal kick-in, corner and free-kick routines (FIFA futsal manual) show numbered players and arrows and keep them when saved; UEFA set-play games, FIFA goalkeeping practices and the set-play and goalkeeper sessions are in the futsal library; set-play and 4 v 5 drafts stay at five or fewer; the football library is untouched.
- `board_play_sync.py`: on an iPhone-sized screen, frames added while an upload is still on its way raise no false "newer change" clash and all reach the server; Play leaves the whole pitch on screen below the header; full screen's Done sits below the status bar and exits.
- `set_pieces.py`: next stage A. Set pieces screen for futsal and football (types, library copy for futsal, empty football library with a note), routine fields on a board, Everyone's job, the bench sheet, older set-piece boards still opening, and the match plan list.
- `role_cards.py`: next stage B. Futsal role cards from the Pride DNA (goalkeeper, fixo, ala, pivot, universal), edit and reset keep the original, source link, share switch; football gets a notice only.
- `player_role_page.py`: next stage C. A futsal player's link and PIN page shows their role card, the boards tied to their position and their own jobs in the set pieces; the Squad option turns the role card off.
- `futsal_test_it.py`: next stage D. Test it for futsal: five styles, a play-out tested against each, the press reaches the ball, nobody moves faster than allowed, arrival times never contradict themselves, no repeated findings, labels do not overlap, our keeper out leaves our goal empty, the flying keeper leaves theirs empty, the help says the distances are estimates.
- `help_futsal.py`: next stage E. A futsal team's guides use no football wording, the new screens (set pieces, bench sheet, role cards, set-piece board, Test it) have a guide whose Show me targets all resolve, the board guide explains the routine card.
- `arrow_select.py`: on a phone, tapping an arrow's line selects the arrow even with players at or near it (the nearest thing to the finger wins); the selection bar's Delete (beside the arrow, no floating button any more) removes it; tapping a player still selects the player (football and futsal). Next frame moves players and the ball along the previous frame's arrows (run, pass, dribble), leaving locked arrows alone.
- `editor.py`: the rebuilt board editor (27 Nov 2026), football and futsal, phone 390 x 844 and laptop 1280 x 800. The selection bar docks in the toolbar's place (toolbar hidden, nothing on the pitch covered that the toolbar would not cover), Close, a tap on empty pitch, Next frame (sheet opens on the same tap), a frame change and Undo all clear it, Details keeps the selection, a drag hides it and it returns; every control is 44 px or more; Delete in the bar, Undo and Redo; the bottom toolbar (Move, Pass, Run, Dribble, Press, Shoot, Add) and the Add sheet (adds an opponent); Shoot draws a solid, thick, red `shot` arrow; the Next frame sheet (follow the arrows on by default, Opposition reacts off by default): run, pass, dribble and shot move the right things, their players move only when asked and ours never move twice, Blank copy moves nobody, faint rings, a locked arrow is kept; `reactFrame` on its own (does not touch the frame, repeatable, style and ball change the answer, nobody exceeds the sharpness limit); Test it keeps the whole pitch inside the window with the findings in a bottom sheet you swipe or tap up on a phone, beside the pitch on a laptop.
- home_board.py: Home, board first (hero = last edited board, + New sketch and + Board make a sketch, four start tiles per sport, three recent boards, This week tiles, empty state, viewer, laptop tabs).
- wing_migration.py: England Futsal names (Wing / WNG, Fix). A futsal team holding ALA data (player, board token and job, role card) shows as Wing/WNG after load, a second load writes nothing, and pasted squads with Fixo, Ala, Alas, Winger, ALA (WING) still import.
