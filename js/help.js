// In-app help: one guide per screen, shown in a bottom sheet from the ? button in the top bar.
// A step with `show` gets a "Show me" button: it closes the sheet, scrolls to the control, opens any
// fold-out it is inside, flashes it and (for inputs) focuses it.
//   show: a data-f path ('theme'), '#id', a selector in square brackets or starting with a dot
//         ('[data-act="addFrame"]'), or a hash route ('#/training/programme').
//   tab:  match screen only. The tab the control lives on; Show me switches to it first.
// Guides are text written here. Nothing from Joe's own data is put into them unescaped.
import * as S from './store.js';
import * as cloud from './cloud.js';
import { esc, sheet, closeSheet, toast, today } from './util.js';
import { focusField } from './challenges.js';
import { pathSport } from './views/more.js';
// Futsal wording where the football text would be wrong.
const FZ = () => (S.team() || {}).sport === 'futsal';

const LOOP = 'Model → Programme → Session → Match → Analysis → Model';
const st = (text, show, tab) => { const o = { text }; if (show) o.show = show; if (tab) o.tab = tab; return o; };
const when = (cond, sel) => cond ? sel : undefined;
const T = () => (S.team() || {}).id;
const phone = () => matchMedia('(max-width:899px)').matches;
const isFut = () => (S.team() || {}).sport === 'futsal';

// The Coach's challenge, explained once and reused on every screen that has one.
const chalStep = name => st(`**${name}** is the Coach’s challenge for this screen. ${phone() ? 'It is the yellow bar above the bottom menu: tap it to open it. ' : 'It is the yellow panel on the right. '}Questions with a red **!** are must-dos. They block nothing, but they are what the licence looks for. Questions with a **?** are things to think about: tap **Not this time** to set one aside (**Show … set aside** brings it back). Tap a question to jump to the box it is about.`, phone() ? '#dockBar' : '#chal');

// The review gate, explained the same way wherever it comes up.
const GATE = 'Once a session or match date has passed, you cannot plan a new session or match until its review is finished or you mark it **Didn’t happen**. The reason: your next session is built from what you write in the review. Without it, the loop does not close.';

const fmtGuide = g => ({ loop: LOOP + '.', ...g });

/* ------------------------------------------------------------------ Home */
const home = () => {
  const due = T() ? S.reviewsDue(T()).length : 0;
  return {
    title: 'Home',
    purpose: 'Home puts your boards first: the last one you worked on, four ways to start a new one, and what is next this week.',
    loop: `Home is not a step in the loop. **This week** shows the next match and session: ${LOOP}.`,
    steps: [
      st('If an **Analysis due** panel is at the top, a session or match has been played and its analysis is not finished. Tap **Start** (or **Finish**) first. ' + GATE, when(due, '[aria-label="Analysis due"]')),
      st('The big picture is the last board you edited. Tap it or **Open** to carry on, or **+ New sketch** for a fresh one with your team in its usual shape.', '#hero'),
      st('**Start a sketch from** gives four starting points: a blank pitch, your shape, a set piece, and ' + (isFut() ? 'a power play.' : 'a board against their shape.'), '#st-blank'),
      st('**Recent boards** are the next three you edited. Tap one to open it.', when(S.boards(T()).length > 1, '#recentBoards')),
      st('**This week**: **Next match** and **Next session** take you straight to the next thing in the diary. With nothing planned, they say so and take you to where you add one.', '#nextMatch'),
      st('**Start here guide** (top right) is the set-up list for your first week. Your profile picture opens your **Pathway**, **Logbook**, settings and cloud sync.', phone() ? '#meBtn' : '#guideBtn'),
      st('The bar ' + (phone() ? 'along the bottom' : 'under the top bar on other screens') + ' takes you between **Home**, **Team**, **Training**, **Match** and **Analysis** from anywhere. ' + (phone() ? 'The round **+ Board** button in the middle starts a new sketch.' : '**+ Board** in the top bar starts a new sketch.'), phone() ? '#bottomnav' : undefined)
    ]
  };
};

const teamhome = () => ({
  title: 'Team',
  purpose: 'Everything about this team rather than one week: how you play, who you have, and a board to think on.',
  loop: `The game model is where the loop starts: ${LOOP}.`,
  steps: [
    st('**Game model**: your identity and principles for each phase. Sessions, match plans and analysis are all tested against it.', '#tModel'),
    st('**Squad**: your players, their positions, development goals and private player pages.', '#tSquad'),
    st('**Sketch**: a blank board with your team on it, for ideas and team talks. Your saved shapes, phases and set pieces are listed there too.', '#tSketch'),
    st('**Staff**: who coaches the team with you, and invites for the manager, assistant or anyone else.', '#tStaff')
  ]
});

const sketch = () => ({
  title: 'Sketch',
  purpose: 'A blank board to think on, kept apart from your saved work until it is worth keeping.',
  loop: `Sketching sits outside the loop. **Save to** puts a sketch where it belongs: a set piece, a principle, a match plan, a drill or a session: ${LOOP}.`,
  steps: [
    st('**Tactics** opens a full pitch with your team in its usual shape. Move players, draw runs and passes, add frames to play a move through.', '#newSketch'),
    st('**Drill** opens an area with the kit: cones, poles, mini goals, players. Change the area size from the drill’s Area box, up to a full pitch.', '#newDrillSketch'),
    st('Inside a sketch, **Save to…** files it: a tactics sketch as a set piece, a shape or phase, a principle’s picture, a board on a match day plan, or a new drill; a drill sketch into your drills or straight into a session.'),
    st('**Recent sketches** stay until you save or delete them. **Clear all** deletes the lot; anything you saved somewhere stays.', when(T() && (S.boards(T()).some(b => b.type === 'sketch') || S.drillSketches().length), '#sketches')),
    st('**Saved boards** are the shapes, phases of play and set pieces your game model and match plans use. Tap one to open it.', when(T() && S.boards(T()).some(b => b.type !== 'sketch'), '#savedBoards'))
  ]
});

/* ----------------------------------------------------------------- Model */
const model = () => ({
  title: 'Game model',
  purpose: 'Your game model is how the team plays, written down: an identity, then principles for each phase of the game. Sessions, matches and reviews are all tested against it.',
  loop: `Model is where the loop starts: ${LOOP}. Reviews send you back here to change it.`,
  steps: [
    st('Write the **Identity** first: one paragraph on how the team plays, what it always does and what it never does. Every principle should follow from it.', 'identity'),
    st('The tabs are the phases: **In possession**, **Out of possession**, **When we win it**, **When we lose it** and **Set pieces**. The number is how many principles each has. Tap one to see its principles. Players carry three or four per phase, so keep each list short.', '[aria-label="Phases"]'),
    st('Each principle is a card. Tap it to open it. The pill on the right says **Draft** or **Agreed**. Under the title you see its “why”, its sub-principles, when it applies, and how many drills and sessions back it up.', '[href^="#/principle/"]'),
    st('Tap **Add a principle** at the bottom to write a new one in the phase you are looking at.', '[data-act="add"]'),
    st('**Draft or agreed.** The starter principles are drafts. Rewrite each in your own words, then open it and tap **Agreed**. Agreeing saves version 1. Players only see agreed principles on their pages.'),
    st('**Shape & roles** is the last tab. It holds your base formation, how you build, where you defend from, rest defence, and what you expect of each position. The match plan uses these to test your plan against how each opponent presses.', '[data-act="phase"][data-arg="shape"]'),
    chalStep('Model check'),
    st('**Version … · history** (top right of the heading) lists every saved version of every principle, newest first. It is your record of how the model has changed and why.', '[data-act="history"]')
  ]
});

/* ------------------------------------------------------------- Principle */
const principle = () => ({
  title: 'A principle',
  purpose: 'One principle of your game model. Write it so a player could say it back to you.',
  loop: `Principles are the Model step: ${LOOP}. Blocks, sessions, drills and reviews all point back at them.`,
  steps: [
    st('**Status.** It starts as **Draft**. When you are happy with it in your own words, tap **Agreed**. That needs a title, and it saves version 1.', '[data-act="status"][data-arg="agreed"]'),
    st('**Principle**: the title. Short enough that a player can remember it.', 'title'),
    st('**Why**: what it means and why you do it.', 'why'),
    st(`**When**: the trigger or cue that tells players it is on. For example, ${FZ() ? '“our keeper has it and their pivot presses our fix”' : '“keeper has it in their hands and their front two are split”'}.`, 'trigger'),
    st('**If it’s not on**: what you do instead. A principle with no answer to “and if not?” is a hope.', 'ifNot'),
    st('**Principles of play** are the course words (penetration, support, width, delay, cover and so on). Tap the ones this principle expresses. Drills and sessions are then read in the same language.', '[data-act="pop"]'),
    st('**Picture**: pick a board that shows it, then tap **Open the board**. A principle with no picture gets a question in the Model check.', 'boardId'),
    st('**Sub-principles**: what the principle looks like for each unit or moment. Tap **Add**, type it, and put finer detail underneath, one per line. The arrow moves it up; the cross removes it.', '[data-act="addSub"]'),
    st('**Versions**: tap **Save a version** after you change the wording and say what changed and why (“After the review v Chester-le-Street”). Old versions stay in the list.', '[data-act="version"]'),
    st('**Evidence** (on a laptop it is on the right, on a phone it is at the bottom): the drills that train this principle, how many sessions used it, which blocks it is in, and how each review scored it. Green is seen, amber partly, red not seen.'),
    st('**Move up** and **Move down** change its order in the phase. **Delete** removes it, and the links from drills and sessions go with it.', '[data-act="move"]')
  ]
});

/* ------------------------------------------------------------ Board list */
const board = params => ({
  title: 'A board',
  purpose: 'Draw a shape or a move and play it through frame by frame. Each frame is one moment; the next frame is what happens next.',
  loop: `Boards support the whole loop: ${LOOP}. Attach them to a match plan or a principle so the picture travels with it.`,
  steps: [
    st('**Open a board** from the list, or make a new one. The pitch shows frame 1. The numbers above the pitch are the frames, in order: tap one to go to it. **Undo**, **Redo** and **Play** are along the top.', '#fchips'),
    st('The **toolbar** along the bottom has **Move**, **Pass**, **Run**, **Dribble**, **Press**, **Shoot** and **Add**. **Move** is on when you open a board: drag a player to where you want them.', '[data-tool="select"]'),
    st('**Pass**, **Run**, **Dribble**, **Press** and **Shoot** each draw an arrow: pick the tool, then drag on the pitch from the start to the end. **Shoot** is red, solid and thick. The tool stays on, so tap **Move** again when you have finished drawing.', '[data-tool="arrow:shot"]'),
    st('**Tap anything** and a bar takes the place of the tools at the bottom, so nothing on the pitch is covered. On a player it has **who they are** (tap to swap for another squad player; it changes every frame), **Details**, a **lock** (stops them being dragged until you unlock) and **Delete**. On an arrow it has the types (Pass, Run, Dribble, Shoot, Press), a **lock** and **Delete**. On the ball or kit it has **Delete**. Every bar has **×** to close it and bring the tools back. Tapping empty pitch or anywhere outside the bar does the same.', '#toolbar'),
    st('To keep an arrow in the same place on the frames after this one, tap it and tap its **lock**. It is copied onto the later frames and onto any frame you add, and stays on screen when you play the board through. **Frame** > **Keep all this frame’s arrows on the next frames** locks them all at once.'),
    st('**Add** opens a sheet: **Opponent**, **Ball**, **Keeper**, **Cone**, **Mannequin**, **Label**, and any squad player who is not on the pitch. Pick one, then tap the pitch where it goes. Opponent, Ball, Keeper, Label and players switch back to Move by themselves; for cones tap **Move** when you are done.', '#addB'),
    st('Tap a player and choose **Give ball** to set up a pass. Choose a move, then tap its start and end or drag. **Play** previews a move on a single frame. **Next frame** applies the arrows straight away. With no arrows it keeps the positions so you can drag players into place.', '#advance'),
    st('The chevron beside **Next frame** opens **Opposition reacts** and **Blank copy**. On a keyboard use N to add a frame, left and right to step through, and Escape to cancel a move or stop playback.', '#nextB'),
    st('**Opposition reacts** moves their players one step, as a team playing the way you pick under **They play** would, given where your players and the ball are now. **It is an estimate**, worked out with the same rules as Test it: it needs their team on the board first, nobody moves further than a sharp side could in one frame, and it knows nothing about your opponent beyond the style you pick. Drag anyone to fix it.', '#nextB'),
    st('**Faint rings** on a frame show where players and the ball were on the frame before. They only show for things that have moved, and they are not in the image, the print or the link.', '#pitch'),
    st('Each frame has a **Name**, a **Phase** and **Coaching notes for this moment** under the pitch. Write the notes for players: what they should see and do here.', '#fT'),
    st('**Test it** runs the play against a defending side and shows where it breaks: passes they get to, free players nobody uses, where you are outnumbered, who is behind the ball if you lose it. Pick the opponent (your next match’s opposition file, or a style) and how sharp they are. Draw your passes with the **Pass** arrow so the test can check each one. The whole pitch stays on screen; on a phone the findings are in a sheet you swipe or tap up.', '#testB'),
    st('**Play** runs the frames through one after another so you can see the move. You need at least two frames. On a phone the page moves so the whole pitch is in view while it plays.', '[data-act="play"]'),
    st('**Frame** opens a menu: duplicate this frame, move it earlier or later, clear its arrows, or delete it.', '[data-act="frameMenu"]'),
    st('**Zoom** magnifies the pitch (arrow buttons appear so you can move around it). The button that says **Upright** or **Sideways** turns the pitch the other way. **Undo** and **Redo** step back and forward through everything you changed, including swaps, shapes and new frames.', '[data-act="zoom"]'),
    st(`**Opposition** (the dropdown under the pitch): pick a shape and all ${FZ() ? 'five' : 'eleven'} opponents go on every frame, with their positions on them. Pick **None** to take them off every frame. If you have moved any of them, it asks first, so you don’t lose that by accident.`, '#oppSel'),
    st(`**Shapes**: one tap puts all ${FZ() ? 'five opponents on every frame in a shape (diamond, box, 3-1, 4-0, presses and the fly keeper)' : 'eleven opponents on every frame in a shape (4-4-2, 4-3-3, 5-3-2 and others)'}, with their positions shown on them if you want. **Take the opponents off** clears them from every frame. Underneath, one tap puts our team into a formation on this frame, keeping the same players on where it can. Arrows and the ball stay where they are.`, '[data-act="shape"]'),
    st('The **inspector** under the pitch (beside it on a laptop) shows the same things as the bar, with more room: **Swap for** another player from the squad (it changes every frame of the board), **Take off the pitch**, and a text box for an opponent’s number or a label’s words. **Details** in the bar opens it too.', '#insp'),
    st('The **bench chips** in the inspector (“Not on the pitch · tap to bring on”) and under **Add** are squad players who are not in this frame. From the inspector, tap one to put them on at once; from Add, pick one and tap where they go.', '#insp'),
    st('**Image** saves the pitch as a picture, **Print** prints every frame, and **Link** makes a private staff link (it needs cloud sync).', '[data-act="png"]'),
    ...((b => b && b.type === 'setpiece' ? [
      st('**Routine** (set-piece boards): the number, name, type, side, the **call** you shout, and the **taker**. These are what the Set pieces list and the bench sheet show. The taker is a squad player, or “Player N” if you have not picked one.', '#routine'),
      st(`**Everyone’s job** is one line per player on frame 1: what they do on this routine. A player with a link sees their own line on their page. Untick **Add to bench sheet** to leave the routine off the bench sheet.`, '#rJobs'),
      ...(FZ() ? [st('**For position** (Board settings) ties a board to one position, so only players in that position see it on their page.', '#bPos')] : [])
    ] : [])(params && S.get(params[0]))),
    st('**Show on player pages** is in **Board settings** at the bottom. When it is ticked, players with a link can see this board on their page (the “Boards marked show on player pages” tick in Squad must be on too). It sends every frame’s coaching notes and names every player on the board, so write the notes for the players, not about them. Tap **Update player pages** (on a match plan) or **Update all** (in Squad) to send changes.', '#bSP')
  ]
});

/* ----------------------------------------------------------------- Training, Match, Analysis */
const TRAIN_TABS = ['programme', 'sessions', 'drills'];
const trainTab = params => TRAIN_TABS.includes((params || [])[0]) ? params[0] : (S.meta().trainTab || 'sessions');

const training = params => {
  const tab = trainTab(params);
  const strip = st('Training has three levels, one inside the other: the **Programme** holds blocks of sessions, and each **Session** is made of **Drills**. The tabs switch between them.', '#trainTabs');
  if (tab === 'sessions') return {
    title: 'Training: Sessions',
    purpose: 'Every training session you have planned or done, grouped by the block it falls in.',
    loop: `Sessions are the middle of the loop: ${LOOP}. Each is built from the block and from your last analysis.`,
    steps: [
      strip,
      st('**Create your own** starts a blank session. The app picks your usual training night and fills in the block’s principles. ' + GATE, '#newSession'),
      st('**Pick a template** shows whole sessions from top coaches. Choose one and **Plan a session from this**: its drills go into your drills and into the new session, ready to edit.', '#pickSession'),
      st('**My sessions** are grouped under the block each falls in by its date. Sessions dated outside every block are under **No block**. The pill on the right shows its analysis: **Needs analysis**, **Analysis unfinished**, **Analysis done** or **Didn’t happen**.', when(T() && S.sessions(T()).length, '[href^="#/session/"]'))
    ]
  };
  if (tab === 'drills') return {
    title: 'Training: Drills',
    purpose: 'Your drills. They come with you to every team; each links to principles separately for each team.',
    loop: `Drills are what you build a session from: ${LOOP}.`,
    steps: [
      strip,
      st('**Create your own**: draw the area, cones and players, write how it works and how you will coach it. It is saved as yours.', '#newDrill'),
      st('**Pick from the library**: 36 practices from top coaches, sorted by what they train. **Edit and save as my own** opens a copy for you to change; it joins your drills when you tap **Save as my drill**. The library version never changes.', '#pickDrill'),
      st('**My drills** shows the diagram, type, minutes and linked principles. The pill says **Ready** or how many must-dos are left. Tap one to open it.', when(T() && S.drills().length, '[href^="#/drill/"]'))
    ]
  };
  return {
    title: 'Training: Programme',
    purpose: 'Your training blocks. A block is four to six weeks on one or two principles, with something new each week. Sessions dated inside a block belong to it.',
    loop: `Programme sits between the model and the session: ${LOOP}.`,
    steps: [
      strip,
      st('**Create your own** starts a blank block. It starts when your last block ends, or today. You then give it a title, choose the principles and write what each week adds.', '#newBlock'),
      st('**Pick a template** shows four-week blocks, one per theme, built from sessions by top coaches. Each week moves from the picture (numbers up) to the game under match pressure. **Plan this block** makes the block and its four sessions, drills included, ready to edit.', '#pickBlock'),
      st('Blocks are listed as **Running now**, **Coming up** and **Finished**. Tap one to open it.', when(T() && S.blocks(T()).length, '[href^="#/block/"]'))
    ]
  };
};

const matches = () => ({
  title: 'Match',
  purpose: 'Every match, coming up and played. Each has two parts: the opposition analysis and your match day plan.',
  loop: `Matches come after training: ${LOOP}. The analysis you write afterwards feeds the opponent file.`,
  steps: [
    st('Tap **New match** to add the fixture. If an analysis is outstanding the app asks for it first. ' + GATE, '#newMatch'),
    st('**Pick a template** shows ways The FA and top coaches plan a match: an opposition pack, a game plan, match day timelines, half-time processes and team targets. **Start a match with this** makes a new match with the template filled in.', '#pickMatchTpl'),
    st('Tap a match to open it. The row shows the opponent, the date and, once played, the score. The pill says whether it is waiting for its analysis.', when(T() && S.matches(T()).length, '[href^="#/match/"]')),
    st('Inside a match there are two parts. **Opposition analysis** is what you know about them. **Match day plan** is yours: how you will play, team selection, boards and set pieces, and the day itself. Share it with staff from the plan.')
  ]
});

const analysis = () => ({
  title: 'Analysis',
  purpose: 'Your analysis of every session and match: what worked, what didn’t, and the one thing to change.',
  loop: `Analysis closes the loop: ${LOOP}. The one thing to change is what your next session is built from.`,
  steps: [
    st('**To write up** lists sessions and matches that have been played without an analysis. Tap **Start**. ' + GATE, when(T() && S.reviewsDue(T()).length, '#anDue')),
    st('**Done** lists every analysis: the session or opponent, the date and the one thing you decided to change. **Unfinished** ones still count as outstanding. Tap one to open it.', when(T() && S.reviews(T()).length, '#anList')),
    st('You can also start an analysis from the session or match itself, or from the **Analysis due** panel on Home. There is no New button here on purpose: every analysis belongs to something you did.')
  ]
});

/* ----------------------------------------------------------------- Block */
const block = params => {
  const b = S.get((params || [])[0]) || {};
  const live = b.start && b.start <= today();
  return {
    title: 'A training block',
    purpose: 'A block puts four to six weeks behind one or two principles, with something new each week. One-off sessions do not add up; blocks do.',
    loop: `Block is the Programme step: ${LOOP}. It is built from what the reviews and fixtures say, and it fills in the principles on each new session.`,
    steps: [
      st('**Block title**: what the team will be able to do by the end.', 'title'),
      st('**Starts** and **Weeks**. Sessions dated inside these weeks belong to the block. Changing either redraws the week-by-week list.', 'start'),
      st('Choose the **Principles this block is about**. One or two. Tap a chip to add or remove it. New sessions in the block start with these ticked.', '[data-act="pr"]'),
      st('**Why now**: what the reviews or the fixtures say. This is your evidence for choosing it.', 'aim'),
      st('**Week by week**: write what each week adds, simple to complex or part to whole. Sessions and matches in each week are listed under it, each session with its drills. A session on other principles is marked.', 'weeksPlan.0'),
      st('Fill each week from here: **Create a session** adds one on your usual training night that week, on the block’s principles. **Pick a template** picks a whole session from top coaches and drops it into that week, drills included. **Move one here** brings in a session planned elsewhere.', '[data-act="newS"]'),
      st('**Drill** on a session adds a practice to it: one of yours, one from the library, or a new one.', when(S.sessions(b.team || '').some(x => x.date >= (b.start || '') && b.start && x.date < S.blockEnd(b)), '[data-act="addDrill"]')),
      st('**End of block** appears once the block is running or finished. Did the team get there? What is the evidence, and what is next? Write it before you plan the next block.', when(live, 'outcome')),
      st('**Evidence in this block** (right on a laptop, bottom on a phone) counts sessions, matches and reviews, and how each principle scored.'),
      st('**Delete block** keeps the sessions; they just stop belonging to a block.', '[data-act="del"]')
    ]
  };
};

/* --------------------------------------------------------------- Session */
const session = params => {
  const s = S.get((params || [])[0]) || {}; const t = s.team || T();
  const lc = t ? S.lastChange(t) : null; const nm = t ? S.nextMatch(t) : null;
  const happened = s.date && s.date <= today() && !s.cancelled;
  return {
    title: 'A session plan',
    purpose: 'Plan one training session: what the team will get better at, which practices, and what you will look for. Build it from the block and from your last review.',
    loop: `Session is the middle of the loop: ${LOOP}. You plan it from the block, coach it, then review it.`,
    steps: [
      st('The coloured band shows the **Theme** and, under it, the date, time and venue. Tap that line (or **Theme, date and venue**) to change them. The theme is one sentence on what the team will be better at by the end.', 'theme'),
      st('Set the **Date**, **Time**, **Venue** and **Length**. The date decides which training block the session belongs to.', 'date'),
      st('The **Block** line shows the training block this date falls in, the week, and what that week adds. If there is none, tap **Plan one** to make a block so sessions add up.', blockSel(t, s)),
      st('Open **Principles** and tap the ones this session is about. If the session is in a block, the block’s principles are already ticked.', '#sessionPrinciples'),
      st('**Carried forward**: the one thing you decided to change in your last review. Tick **This session acts on it**, then say **How**: which practice, which players, what will look different. The next review asks whether you did it.', when(lc, 'addresses')),
      st('**What I’m looking for tonight**: two or three things you could see or count. The review asks whether you saw them.', 'lookFor'),
      st('**Focus players** (tap the row to open it): pick one or two and the goal you are working on with them (it shows in brackets). Then write what you will watch for and what you will say to them.', '#focusChips'),
      st('**Running order**: each practice is a row with its minutes. Tap a row to open it: the picture opens the drill (Back brings you here), the arrow moves it up and the cross removes it. **Add a practice** (or **Create your own** on an empty session) chooses from your drills or designs a new one.', '[data-act="add"]'),
      st('**Pick a template** (or **Pick from templates**) opens the library for this session: drop in a whole session from top coaches, or single practices.', '#sessTpl'),
      st('Each practice has **Minutes** and **Talk**. Talk is the time you expect to spend explaining, stopping and setting up. Ball rolling is minutes minus talk, as a percentage. The England DNA aim is 70% or more. The figure above the list adds it up, and the strip shows how the time splits.', '#rollPill'),
      st('**Warm-up and kit**: tick **Warm-up includes injury-prevention work** if it does. If not, plan it in.', 'injuryPrev'),
      st('The kit to bring, in the same row, is worked out from the drill diagrams once you have added practices. **Staff and notes** is the last row.'),
      st('**This session prepares for them** appears when a match is coming up. Tick it if the session is aimed at that opponent.', when(nm && nm.date && (!s.date || nm.date >= s.date), 'matchPrep')),
      chalStep('Session check'),
      st('**Share with staff** makes a private link and PIN so staff can see the plan on their phones. It needs cloud sync. Staff can comment, and their comments show in the same panel.', '[data-act="share"]'),
      st('**Print** makes a clean one-page plan with the diagrams. On an iPhone, printing from the home-screen app may not work; use Safari.', '[data-act="print"]'),
      st('When the session day arrives, a bar at the top offers **Review now**. Do it the same night, while you remember. **Open review** and **Finish review** appear later.', when(happened, '#reviewBar')),
      st('**Didn’t happen** is for a session that was called off (weather, no pitch). It clears the review you would otherwise owe. ' + GATE, when(!s.cancelled, '[data-act="cancel"]'))
    ]
  };
};
// A block link when the date is in a block; otherwise the link to plan one.
const blockSel = (t, s) => t && S.blockFor(t, s.date) ? '[href^="#/block/"]' : '[href="#/training/programme"]';

/* ----------------------------------------------------------------- Drill */
const drill = () => ({
  title: 'A drill',
  purpose: 'Design one practice: the diagram, what it is for and how you will coach it. The same drill can be used in many sessions.',
  loop: `Drills are what a session is built from: ${LOOP}. A drill should serve a principle, or it does not belong.`,
  steps: [
    st('**Name**, **Practice type**, **Area**, **Players** and **Minutes**. Area sets the real size of the pitch drawing; choose **Custom** for your own width and length.', 'name'),
    st(`**Practice type** matters: Skill (opposed), Small-sided game, Phase of play, Functional and ${FZ() ? 'Game (5v5)' : 'Game (11v11)'} count as opposed, and the last four count as game-like. The Drill check asks different questions depending on the type.`, 'type'),
    st('**Area**: pick a standard area or Custom. The check works out the space per player from it.', '#area'),
    st(`The **kit palette** is the strip of buttons above the diagram: **Move**, then the kit (${FZ() ? '**Disc**, **Cone**, **Mannequin**, **Pole**, **Mini goal**, **Goal (3 m)**, **Ball**, **Attacker**, **Defender**, **Neutral**, **Keeper**, **Coach**, **Zone**, **Label**' : '**Disc**, **Cone**, **Mannequin**, **Pole**, **Hurdle**, **Ladder**, **Mini goal**, **Goal**, **Ball**, **Attacker**, **Defender**, **Neutral**, **Keeper**, **Coach**, **Zone**, **Label**'}) and the arrows **Pass**, **Run**, **Dribble**, **Press**. Pick an item, then tap the area to place it. Pick **Move** to drag things around.`, '[aria-label="Kit"]'),
    st('The **Colour** circles set the colour of the next disc or cone you place. Tap one while a disc or cone is selected to recolour it.', '[data-col]'),
    st('The **diagram**: tap an item to select it and change its text, turn it, copy it or remove it (the box under the buttons). Pick an arrow tool and drag to draw. **Undo**, **Clear arrows**, **Zoom**, **Image** and **Print** are under the diagram.', '#dc'),
    st('**Objective**: what the players will be better at by the end. Write it as that, not as what they will do.', 'objective'),
    st('**Principles it serves** for this team: tap the ones it trains. The links are per team, so the same drill can serve different principles at another club.', '#drillPrinciples'),
    st('**Organisation**: area, numbers, rotation.', 'org'),
    st('**How it works**: the rules and the sequence.', 'how'),
    st('**Coaching points**: what you will look for, and what you will say when it goes wrong.', 'points'),
    st('**Success looks like**: something you can see or count, so you know when to progress it.', 'success'),
    st('**Progress** (harder) and **Regress** (easier): the change you will make if it is too easy or falling apart. Think space, task, equipment, players.', 'prog'),
    st('**Realism**: the **Direction** of play (is there a way to score?) and **Transition** (what happens the moment the ball is won or lost).', 'direction'),
    st('**Planned questions**: two or three, one per line, that open the decision up. Questions made up on the spot tend to be “what should you have done?”', 'questions'),
    st('**I step in when…**: the picture that makes you stop the practice, so you do not stop it for everything.', 'stepIn'),
    st('**Four corners**: only fill in the corners you are developing on purpose (technical / tactical, physical, psychological, social) and say how.', 'corners.tech'),
    st('**How you plan to intervene**: tap at least one style, from Command to Trial and error. Mixing styles reaches more players.', '#interventions'),
    chalStep('Drill check'),
    st('**Save as a new drill** makes a separate copy, so you can try a variation without changing this one. **Delete drill** removes it, and sessions that used it show it as missing.', when(true, '[data-act="dup"]'))
  ]
});

/* ----------------------------------------------------------------- Match */
const match = params => {
  const m = S.get((params || [])[0]) || {}; const t = m.team || T();
  const played = m.date && m.date <= today();
  const prev = t && m.id ? S.previousMeetings(t, m).length : 0;
  const trained = t && m.id ? S.trainedBefore(t, m).length : 0;
  const hasSquad = (m.squadIds || []).length > 0;
  return {
    title: 'A match plan',
    purpose: 'Test your game model against one opponent: how they play, what wins you the game, your plan B, who is in the squad and what each player has to do.',
    loop: `Match comes after the sessions: ${LOOP}. The review you write afterwards feeds the opponent file and the model.`,
    steps: [
      st('The band shows the score bar and, under it, the date, kick-off and venue. Tap that line (or **Opponent, date and venue**) to change them. Type the opponent’s name and the app offers names you have played before. Playing the same team again shows their opponent file on the Opposition analysis.', 'opponent'),
      st('A match has two parts: **Opposition** (your analysis of them) and **Match day plan**. The match day plan opens on your keys to winning, a yellow row for anything you must still do (such as **Add a Plan B**), then four rows: **How we play**, **Team selection**, **Boards and set pieces** and **On the day**. Your changes are saved as you type.', '#matchPart'),
      st('**Opponent file** (Opposition analysis) appears when you have played this team before. It shows last time’s keys, what they did that you did not expect, and what did not work. If this plan is empty, **Start from last time’s analysis** copies it for you to update.', when(prev, '#oppFile'), 'them'),
      st('**How they play**: the tags (shape, how they build, how they press, their transitions, in the air, set-piece threat). They drive the questions in the challenge and the suggested principles under test. Pick **Not known** if you do not know.', 'tags.press', 'them'),
      st('**Where this comes from**: Hudl, watched live, league table. It tells you how far to trust the report.', 'src', 'them'),
      st('**In possession**, **Out of possession**, **When they win it**, **When they lose it**, **Set pieces** and **Key individuals**: write what you saw.', 'opp.ip', 'them'),
      st('**What wins us the game?** At least two things, one per line. The review scores each one afterwards.', 'plan.keys', 'plan'),
      st('**Their biggest threat, and our answer.**', 'plan.threat', 'plan'),
      st('**The first ten minutes**: what you expect from them and what you want from your team.', 'plan.first', 'plan'),
      st('**Plan B**: the trigger that tells you it is not working, and what you change. A plan with no plan B is a hope.', 'plan.planB', 'plan'),
      st('**Substitutions**: who comes on for what, and who moves where. Decide it now, not in the 70th minute.', 'plan.subs', 'plan'),
      st('**Our plan in possession / out of possession**, **Our set pieces** and **Their set pieces**.', 'plan.ip', 'plan'),
      st('**Trained this week** lists the sessions in the seven days before the match. If what you trained is not in the keys or the principles under test, either put it in or ask why you trained it.', when(trained, '#trained'), 'plan'),
      st('**Principles under test**: pick the two or three principles this opponent threatens most. A “?” on a chip is the app’s suggestion from the tags. Each one you pick gets a box: keep it, tweak it for this game, or accept the risk. The review scores these first.', '#focusPrinciples', 'plan'),
      st('**Squad**: tap the players in the squad (**All** and **None** help). Add selection notes, such as the starting XI.', '#squadChips', 'squad'),
      st('**Individual instructions**: one box per squad player. Each player sees only their own, on their player page. Write their job against this opponent.', when(hasSquad, '#instructions'), 'squad'),
      st('**Boards**: **Attach a board** adds a shape or set piece you have drawn, or **New board for this match** makes one. Attached boards print with the plan and, if marked for players, appear on their pages.', '#boards', 'boards'),
      st('**Pick a template** (on the Match day plan, the Opposition and On the day) fills the parts of the plan that are still empty from a way The FA or a top coach does it. Anything you have written is kept.', '#matchTpl', 'over'),
      st('**On the day** also holds **Team targets**, the **Match day timeline**, **Staff roles** and the **Half-time plan**. Templates fill these for you to edit.', 'plan.timeline', 'day'),
      st('**Team talk** (On the day): three things, in their language.', 'plan.talk', 'day'),
      st('**Print match plan** and **Print player cards** (one instruction card per player) give you paper for the day. **Share with staff** makes a private link and PIN.', '[data-act="print"]', 'day'),
      st('**Update player pages** sends the latest to every player who has a link: their own instruction, the keys, and boards marked for players. It needs cloud sync, and links are made in Squad.', '[data-act="players"]', 'day'),
      st('**Result** (On the day) appears once the match date has come. Put the score in so the opponent file keeps it.', when(played, 'result.us'), 'day'),
      chalStep('What wins this game?'),
      st('Once the date arrives a bar at the top offers **Review**. Do it on Monday at the latest. ' + GATE, when(played && !m.cancelled, '#reviewBar')),
      st('**Didn’t happen** is for a postponed or cancelled match. It clears the review you would otherwise owe.', when(!m.cancelled && m.date, '[data-act="cancel"]'))
    ]
  };
};

/* ---------------------------------------------------------------- Review */
const review = params => {
  const r = S.get((params || [])[0]) || {}; const isMatch = r.type === 'match';
  const steps = [
    st('**The plan** is a fold-out at the top. It shows what you planned, so you review against that and not against what you remember.', '.card.inset'),
    st('**Last time you decided** shows the one thing you chose to change after the previous review. Answer **Did you do it?** with Yes, Partly or No, then say what happened, or what got in the way.', when(r.carried, '#carried'))
  ];
  if (isMatch) steps.push(
    st('Put the score in at the top (**Us** and **Them**). It goes on the match plan and the opponent file.', '#rsUs'),
    st('**Did the keys to winning happen?** Score each key you wrote on the match plan: Yes, Partly or No.', when((r.keys || []).length, '#keys')),
    st('**Goals, both ends**: how each one happened. Say the phase, which principle held or failed and who was where. It is the most honest data you have.', 'goalsHow'),
    st('**What you changed during the game**, when, and whether it worked. If you changed nothing, was that a decision or a lapse?', 'decisions'),
    st('**The two or three moments that decided it.**', 'moments'),
    st('**Did it show in the game?** asks whether what you trained in the week showed up on the pitch.', when((r.trained || []).length, '#trainedShowed')),
    st('**What they did that you didn’t expect** goes into the opponent file for next time you play them. **Clips to cut** is for Hudl timestamps.', 'them')
  );
  else steps.push(
    st('**What actually happened** starts with “Did you see it?” for the thing you said you were looking for. Answer Yes, Partly or No.', when(r.lookFor, '#lookForSeen')),
    st('**Ball rolling, actual %** and **Times you stopped it**. Rough is fine. The point is to notice how it compares with the plan.', 'rollingActual')
  );
  steps.push(
    st(`**${isMatch ? 'Principles under test: did they hold?' : 'Principles: did you see them?'}** Score each principle **Not seen**, **Partly** or **Seen**. Not seen twice running is a flag in the Model check. Other principles are in a fold-out if you want to score them too.`, '#scores'),
    st('**What worked?** and **What didn’t?** Both halves. A review with only good news teaches nothing.', 'worked'),
    st('**Why?** Tick all that apply: the plan, my delivery, the players, the opposition, numbers or conditions. Be honest about your own delivery.', '#why'),
    st('**One thing to change next time** is the most important box. It appears on Home and in your next session plan until you act on it.', 'change'),
    st('**Does the game model need to change?** Leave it blank if not. If yes, say which principle and how, then tap the principle’s name to edit it.', 'modelChange'),
    st('**Me as a coach**: what you learned about yourself. These lines build the strengths-and-development profile on the Pathway screen.', 'self'),
    st('**Player observations**: one line per player on what you saw, what you said and what next. Focus players come first. They show under Observations on that player’s screen in Squad.', '#playerObs'),
    chalStep('Review check'),
    st('**Why the review is compulsory.** ' + GATE)
  );
  return {
    title: isMatch ? 'Match review' : 'Session review',
    purpose: 'Write down what happened while you remember. The review decides what your next session works on and feeds the model, the opponent file and your own profile.',
    loop: `Review closes the loop: ${LOOP}. What you write here appears on Home and in the next session plan.`,
    steps
  };
};

/* ----------------------------------------------------------------- Squad */
const squad = () => ({
  title: 'Squad',
  purpose: 'Your players for this team. Each has a number, a position, development goals and, if you want, a private page of their own.',
  loop: `Squad feeds the Session step (focus players and their goals) and the Match step (the squad and each instruction): ${LOOP}.`,
  steps: [
    st('**Paste a list** sets up the whole squad at once: number then name, for example `7 Jane Smith`. Each player keeps their squad number. Check the line under the box says how many players it found. Leave **Replace the whole squad** ticked to clear out anyone not on the list.', '[data-act="import"]'),
    st('**Position** is the dropdown on each row. Every position comes from the same list, so the board can put the right player in the right slot.', '#squadList select[data-pos]'),
    st('**C** and **VC** on each row make that player captain or vice-captain. There is one of each, so giving the armband to one player takes it from the other. Tap again to take it off. In a pasted list, put (c) or (vc) after the name.', '[data-capt]'),
    st('**Add player** adds one: number, name and position.', '[data-act="add"]'),
    st('Tap a player to open their page: goals, notes and their link. The green **Link** tag means they have a player page.', '[href^="#/player/"]'),
    st('**Player pages** (the box on the right, below the list on a phone): tick what goes on every page: agreed principles, the keys to winning for the next match, and boards marked “show on player pages”. Their number, goals and their own match instruction are always on. Your private notes never are.', '[data-o="principles"]'),
    st('**Update all … player pages** sends the latest to every player who has a link. You need to be signed in (your profile picture > Cloud sync).', '[data-act="pushAll"]'),
    st('If any players are under 18, check your club’s safeguarding policy before sending links. For example, send them through a parent.')
  ]
});

const player = () => ({
  title: 'A player',
  purpose: 'One player’s page: their details, the goals you have agreed with them, what you have seen in reviews and their private link.',
  loop: `Goals set here show up when you pick focus players in a session, and the notes you write in reviews come back here: ${LOOP}.`,
  steps: [
    st('**Photo**: players add their own from their player page, if they want to. It is their choice: you cannot add one for them. If they add one it shows here and in the squad list, and **Remove** takes it off if you need to. If any of your players are under 18, check the club’s rules on photos before you send links.', '#photoNote'),
    st('**Number**, **Name**, **Position**, **Also plays**, **Foot** and **Name on the board**. The last one is the short name (up to 12 letters) that shows under them on tactics boards.', 'short'),
    st('**Development goals**: tap **Add**, then write what they are working on and how you will work on it together. Agree it with them. Mark it **Working on it**, **Achieved** or **Parked**. They see these on their page, except parked ones. Goals that are Working on it show next to their name when you pick focus players.', '[data-act="goal"]'),
    st('**Observations from reviews** collects the one-liners you write about them in session and match reviews. You do not type here.'),
    st('**Private notes** are for staff only and never go on their page. Do not record medical or health details here.', 'notes'),
    st('**Create their link** makes a private link and a 4-digit PIN for their page. It needs cloud sync. After that the button says **Link and PIN**: send the link, give the PIN separately, update, change the PIN, turn it off or delete it. Five wrong PINs locks it for 15 minutes.', '[data-act="link"]'),
    st('**Remove from squad** takes them off boards and match squads and deletes their link.', '[data-act="del"]')
  ]
});

/* -------------------------------------------------------- Pathway and more */
const pathway = () => ({
  title: 'Pathway',
  purpose: pathSport() === 'futsal' ? 'Where you are on the futsal route, from Introduction to Futsal to the UEFA Futsal diplomas, and the evidence you are building from the work you already do in the app.' : 'Where you are on the road from UEFA C to Pro, and the evidence you are building from the work you already do in the app.',
  loop: `Pathway sits outside the loop and collects from it: ${LOOP}. Your review lines and plans become your evidence.`,
  steps: [
    st('**Me as a coach**: write your strengths with evidence, your areas for development, and what you are working on now and how you will know. Rewrite it every few weeks; do not let it become a diary.', 'strengths'),
    st('The “me as a coach” lines you write in reviews collect under **Your last … reflections**. Use them to update the boxes above.', 'develop'),
    st('**What I’m working on now** is one line you can count, such as a maximum of three stoppages per practice.', 'workingOn'),
    st(`**${pathSport() === 'futsal' ? 'Evidence so far' : 'UEFA C evidence so far'}** is counted for you from your plans and reviews across all teams: goals set, opposition analyses, blocks, planned questions, ball-rolling and more. You do not fill it in.`, '.grid3'),
    st(`**${pathSport() === 'futsal' ? 'Futsal coaching competences' : 'Pro competences'}**: rate yourself from 1 (not started) to 4 (strong) on each line. Re-rate every few months; the **Rating history** shows your progress for course applications. **Which pathway** switches between football and futsal.`, '[data-act="rate"]')
  ]
});

const logbook = () => ({
  title: 'Logbook',
  purpose: 'A record of your coaching hours and CPD (courses, workshops, observations, mentor chats, reading). Coaching hours are counted from your delivered sessions.',
  loop: `The logbook records the work around the loop: ${LOOP}.`,
  steps: [
    st('The three numbers at the top are your **CPD hours** (from the entries below), **Hours coaching** (counted from sessions you have delivered, across all your teams) and **Matches** played.', '.grid3'),
    st('Tap **Add to logbook** for a course, workshop, observation or chat. Give the date, hours, type, what it was, and what you learned and how you will use it.', '[data-act="add"]'),
    st('Tap an entry to change it or delete it. Entries are listed newest first.', when(S.cpd().length, '[data-act="edit"]'))
  ]
});

const teams = () => ({
  title: 'Teams',
  purpose: 'Every team you coach. Each has its own squad, game model, boards, sessions, matches and reviews. Your drill library, logbook and pathway stay with you.',
  loop: `Each team has its own loop: ${LOOP}.`,
  steps: [
    st('Tap a team to open its details. You can also switch team from the team button at the top left of Home, Model, Board, Plans and Squad (on a laptop, at the top of the side menu).', '[href^="#/team/"]'),
    st('**Add a team** starts a new one. You can start its game model from a copy of another team’s principles (they come in as drafts).', '[href="#/team/new"]'),
    st('Under each name you see the season, the number of players and whether it is archived or the team you are using now. Switching team changes the squad, model, boards, sessions, matches and reviews you see everywhere.')
  ]
});

const team = params => (params || [])[0] === 'new' ? {
  title: 'New team',
  purpose: 'Add a team you coach. You can fill in the rest later.',
  loop: `A new team starts a new loop: ${LOOP}.`,
  steps: [
    st('**Team name** is the only thing you must fill in.', '#tN'),
    st('**Base formation** is the shape used for new boards and the Shape & roles tab.', '#tF'),
    st('**Start the game model from** copies another team’s principles in as drafts, or begins blank. A new group may need very different principles.', when(S.teams().length, '#tP')),
    st('**Create team** saves it and takes you to Squad to add the players.', '#tGo')
  ]
} : {
  title: 'A team',
  purpose: 'The details of one team.',
  loop: `Each team has its own loop: ${LOOP}.`,
  steps: [
    st('**Add the club badge** puts it on the team switcher, printouts and the player and staff pages. A PNG with a see-through background looks best.', '#teamLogo'),
    st('**Team name**, **Short name**, **Club** and **Season**. The short name is used where space is tight.', 'name'),
    st('**Base formation** is the shape used for new boards and the Shape & roles tab.', 'formation'),
    st('**Archived** is for a team you no longer coach. It is kept for your records.', 'archived'),
    st('**Delete team** deletes its squad, game model, boards, sessions, matches and reviews on every device. Archiving keeps them.', '[data-act="del"]')
  ]
};

const cloudGuide = () => {
  const on = cloud.configured(), signed = on && cloud.signedIn();
  return {
    title: 'Cloud sync and backup',
    purpose: 'Cloud sync keeps the same data on your phone, iPad and laptop, and switches on player and staff links. Until it is set up, everything is saved on this device only.',
    loop: `Sync does not change the loop, it protects it: ${LOOP}.`,
    steps: [
      st(on ? (signed ? 'You are signed in. This card shows your email, the sync state and how many changes are waiting to upload. **Sign out** takes you back to the sign-in screen and hides everything until you sign in again.' : 'This device has a saved sign-in but could not check it, usually because there is no signal. Your changes are saved here and go up once it reconnects. **Sign in** again if it does not.') : 'This screen says **This device only** until the one-off Supabase set-up is done. The README walks through it (about 15 minutes). Until then use Backup below to move data between devices.', when(on && !signed, '#cE')),
      st('The dot at the top right shows sync at a glance: green is synced, yellow is syncing or not signed in, red is a problem, grey is offline or this device only. Tap it to come to this screen.', '[aria-label^="Sync:"]'),
      st('**Sync now** sends your changes and fetches anyone else’s. It happens by itself too. If you are offline, changes are saved and go up when you are back online.', when(signed, '#cSync')),
      st('**Download backup** saves everything as one file. Keep a copy somewhere safe. **Restore from file** (next to it) puts a backup back in; newer copies already here are kept.', '#bEx'),
      st('**Edits replaced by another device** appears if the same item was changed on two devices before they synced. Sync keeps the last edit, but the one that lost is kept here. Open the item, copy back what you want, then tap **Dismiss**.'),
      st('**Check this device’s clock** appears if the device clock looks wrong. Sync decides “last edit” by the clock, so fix the time in the device settings.')
    ]
  };
};

const more = () => ({
  title: 'Profile and settings',
  purpose: 'Your own details, your links, and the screens that are not in the main menu.',
  loop: `${LOOP}. More holds the pathway, logbook, teams and cloud sync around it.`,
  steps: [
    st('**Add photo** puts your picture in the circle at the top right of every screen. Without one, your initials show there.', '#mePhoto'),
    st('**Your name** and **Initials**.', 'name'),
    st('**My links** are your own quick links, shown in the menu under your initials (top right) and on your Pathway. England Football Learning is there to start with. To go straight to your course, sign in there, open the course, copy the address from the browser and paste it into a new link. Only you see your links.', '#myLinks'),
    st(pathSport() === 'futsal' ? '**Pathway** is your futsal coaching route and the evidence you are building.' : '**Pathway** is your road from UEFA C to Pro and the evidence you are building.', '.list [href="#/pathway"]'),
    st('**Coaching logbook** records CPD and coaching hours.', '.list [href="#/logbook"]'),
    st('**Teams** lists every team you coach.', '.list [href="#/teams"]'),
    st('**Cloud sync and backup** shows whether you are synced and is where you download a backup.', '.list [href="#/cloud"]'),
    st('**Start here** opens the set-up list again. It is also the **Start here guide** button on Home.', '[data-act="startHere"]')
  ]
});

const ideas = params => ({
  title: 'Practice ideas',
  purpose: 'Whole sessions and single practices from top-level coaches, sorted by what they train. Each one is written up in plain words with a diagram, coaching points, questions and progressions, and a link to the coach’s original.',
  steps: [
    st('**Train one of your principles**: tap a principle and the list shows ideas that train it. Principles whose wording doesn’t say what they train are listed separately underneath: tap one and choose from a short list, once.', '#ideaFilter'),
    st('**Or pick what to work on**: the same list of themes under each moment of the game. Tap as many as you like: the list shows practices for any of them, each labelled with its theme. Tap one again to take it off, or **Clear the filter**.'),
    st('**Whole sessions** are three or four practices in order, from a warm-up through to a game. Open one and **Plan a session from this** creates the session with every practice in it.', params[0] === 's' ? '' : '#ideaSessions'),
    st('**Practices**: open one to see the full write-up. **Edit and save as my own** gives you a copy to change, linked to your principles with the same theme. The library version never changes.', '#ideaDrills'),
    st(params[0] === 's' ? 'You came here from a session, so anything you pick goes straight into that session.' : 'Coming from a session’s **Add a practice** brings you here with the session’s principles already picked.'),
    st('Numbers and sizes are the coach’s, or our suggestion where they didn’t give one. Change them to suit your squad.')
  ]
});
const idea = params => ({
  title: 'A practice idea',
  purpose: 'The full write-up of one practice or session idea, and where it comes from.',
  steps: [
    st('Read the **Set-up**, **How it works** and **Coaching points**. The questions, “I step in when” and “success looks like” are ready for your session plan.'),
    st('**Edit and save as my own** opens a copy with the diagram, linked to your principles that share its theme. Change what you like, then tap **Save as my drill**. Do it again and you get a second, separate copy. The library version never changes.', '#addD'),
    st('**Where it comes from** names the coach and links to their original session. The diagram is our layout.', '#ideaSrc')
  ]
});

/* ----------------------------------------------------------------- Match day templates */
const mtemplates = params => ({
  title: 'Match day templates',
  purpose: 'Ways The FA and top coaches plan a match, the day and half-time, in our own words with a link to each original.',
  loop: `Templates feed the match plan: ${LOOP}. The review afterwards tells you which parts helped.`,
  steps: [
    st('They are grouped by part: **The opposition**, **The plan**, and **The day and half-time**. Each says where it comes from; **See the original** opens the source.'),
    st('**What it adds to the plan** shows exactly what goes into which part of the match plan, and a few things worth knowing.', 'details'),
    st((params || [])[0] ? '**Use on this match** fills only the parts that are still empty, so nothing you have written is lost. You can use more than one.' : '**Start a match with this** makes a new match with the template filled in. Inside a match, the button is **Use on this match**.', '[data-act="use"]')
  ]
});

/* ----------------------------------------------------------------- Staff */
const test = () => ({
  title: 'Test it',
  purpose: 'Your play against a defending side that moves frame by frame. It finds where the play breaks, measures why, and asks what you would change. It is a rules engine, not a guess: every finding is a distance, a time or a count on the pitch.',
  loop: `Use it while you plan, before the session: ${LOOP}. What it finds is something to coach, and your answers stay with the board.`,
  steps: [
    st('**The whole pitch stays on screen.** On a phone the findings sit in a sheet at the bottom: **swipe up** or tap its handle to read them, swipe down to put it away. **Show me** puts it away for you so you can see the moment.', '#tHandle'),
    st('**The frames** run along the top. A red dot means a serious problem in that frame, a grey dot something worth a look. Tap a frame to see the opponent move into it. **Play** runs them all.', '#tFrames'),
    FZ()
      ? st('**Their players** are the red squares: four outfield and a keeper. With a full-pitch press their nearest player presses the ball from the side that cuts the pass back to the keeper, and a second screens the nearest short pass. In a mid-block or low block they hold their shape and shift across to the ball. Player-to-player has each of them follow one of yours. The flying keeper style plays their keeper out as a fifth outfield player, so their goal is empty. If you put opponents on the board yourself, those are where they start.', '#tPitchWrap')
      : st('**Their players** are the red squares. With a high press their nearest player presses the ball from the side that cuts the pass back to the keeper, and a second screens the nearest short pass. In a mid or low block they hold their lines and shift across to the ball. Man-marking puts their 10 on your 6 wherever they go. If you put opponents on the board yourself, those are where they start.', '#tPitchWrap'),
    ...(FZ() ? [st('**These are estimates.** Futsal has no published figures for how fast a defender closes or how far apart a defence stands, so the distances here (how close they press, how far they follow, how near counts as tight) are our own estimates, scaled to the 20 by 40 court and checked against the plays in this app. The times and distances shown for each finding are worked out from them, so treat a finding as a question to ask, not a fact about your opponent. If your keeper has moved up the court on the board (a power play), the rest-defence check counts your goal as empty.', '.tband')] : []),
    st('**On the pitch**: a red line and cross is a pass they get to first, a green ring is a free player nobody plays, an orange ring is someone receiving with an opponent on them, and shading is where you are outnumbered or exposed behind the ball.', '.tlegend'),
    st('**The numbers** at the top: serious problems, ones worth a look, frames with no serious problem, and how many of your drawn passes are on.', '.tband'),
    st('**Findings**, most dangerous first. Each one gives the measurement behind it, for example how far their player is from the line of the pass and how long they need to get there against how long the ball takes. **Show me** plays that moment with only that problem marked.', '#tFindings'),
    st('**Answer the question** under a finding to write what you would change. It is saved with the board, for you and the other coaches.', '#tFindings'),
    st('**Change opponent** or **Test again** to try another style or sharpness. **Steady** gives them more time to react, **Ruthless** less. **Edit the play** goes back to the board to fix it, then test it again.', '#tChange'),
    st('What it does not judge: first touch, body shape, whether a player can make that pass under pressure. Use it to challenge a plan, not to replace watching your team.')
  ]
});
const staff = () => ({
  title: 'Staff',
  purpose: 'Who coaches this team with you. Everyone here works on the same game model, squad, sessions, match plans and analysis, and sees each other’s changes within a second or two.',
  loop: `Shared staff share the loop: ${LOOP}. Any coach on the team can write the analysis that closes it.`,
  steps: [
    st('**Coaching staff** lists everyone on the team and their role. **Owner** set the team up. **Admin** can change everything and invite people. **Coach** can change everything. **Viewer** can look but not change anything. The owner or an admin can change a role or remove someone.', '#members'),
    st('**Invite someone**: their name, the email they will sign in with, and a role. **Make the invite link** gives you a link to send yourself by WhatsApp, text or email. It works once, for that email, within 14 days.', '#invF'),
    st('If you run more than one team, tick **Which teams they can see**. They only see those teams; one link covers them all. To add someone already here to another team, invite them again with that team ticked. The staff list says who is also on your other teams.', '#invF'),
    st('**Waiting to join** lists invites not used yet. **Send** shows the link again; **Cancel** stops it working.', '#pending'),
    st('When two of you change the same thing, the newer change to each part is kept, so you rarely overwrite each other. If you both change the very same box, the later one wins and the other version is saved under your profile picture > Cloud sync.'),
    st('A circle with someone’s initial at the top of a screen means they have it open too. “Last change by…” on a session or match plan says who changed it last.'),
    st('Your profile, pathway and logbook are never shared. Your drills are yours, but the coaches on your teams can see and use them.')
  ]
});
const join = () => ({
  title: 'Join a team',
  purpose: 'Someone has invited you to coach a team with them.',
  loop: `Once you join, you work on the same loop: ${LOOP}.`,
  steps: [st('Check the team and the role, then tap **Join**. If the invite is for another email address, sign out and open the link again.')]
});


/* ------------------------------------------------------------ Set pieces */
// The four-second rules are quoted from the FIFA Futsal Laws of the Game 2025-26 (Laws 13, 15, 16 and 17).
const setpieces = () => ({
  title: 'Set pieces',
  purpose: 'Your restarts as routines: each has a number, a call, a taker and a job for every player, drawn on the board and shown to the players it concerns.',
  loop: `Set pieces are part of the game model and the match plan: ${LOOP}.`,
  steps: [
    st('**Attacking** and **Defending** switch the list. The chips under them narrow it to one kind of restart: ' + (FZ() ? 'kick-ins, corners, free kicks, 10 m and penalties, kick-offs' : 'corners, free kicks, throw-ins, penalties') + '.', '#spSide'),
    st('**Our routines** are numbered. Each row shows the type, the call and the taker. Tap one to open it in the board editor.', when(T() && S.boards(T()).some(b => b.type === 'setpiece'), '#spList')),
    st('**New routine** asks for a name, the type and which side it is for, then opens the board with your team on it. Frame 1 is the set-up, frame 2 the move, frame 3 the finish.', '#spNew'),
    st('**Bench sheet** is one page of routines to print or hold up on the bench: a page for attacking, one for defending.', '#spBench'),
    FZ() ? st('**From the library**: seven routines laid out in the FIFA Futsal Coaching Manual and the FIFA Technical Study Group report on the 2024 World Cup. **Copy** makes your own routine, numbered next, with the source’s diagram as frame 1, each player’s job where the source names one, and the source shown. The library version never changes.', '#spLib')
      : st('**From the library** is empty for football for now. We only add a routine when a published coaching source lays out who does what, and the football sources checked so far describe routines in words without positions. Draw your own.', '#spNoLib'),
    FZ() ? st('**Training them** links to the UEFA Futsal Coaching Manual set-play practices, for rehearsing the routines against changing marking.', '#spTrain') : undefined,
    FZ() ? st('**The four-second rule** (FIFA Futsal Laws of the Game 2025-26). A kick-in (Law 15), a corner (Law 17) and a goal clearance (Law 16): “The ball must be put into play within four seconds of the team being ready to put the ball into play or the referee signalling that the team is ready to put it into play.” Too slow and a kick-in is “awarded to the opposing team”; a slow corner gives “a goal clearance … to the opposing team”; a slow goal clearance gives “an indirect free kick … to the opposing team”.') : undefined,
    FZ() ? st('**Free kicks** (Law 13): “All free kicks must be taken within four seconds.” If not, “an indirect free kick is awarded to the opposing team from the place where the kick was to be taken”. Routines work inside that count, so the call comes before the taker is ready.') : undefined
  ].filter(Boolean)
});
const roles = params => {
  const uni = (params || [])[0] === 'UNI';
  return FZ() ? {
    title: 'Role cards',
    purpose: 'One card for each futsal position (goalkeeper, fix, wing, pivot), based on the England Football Pride DNA player resources: the attributes, the principles each position works on, and the practices that train it.',
    loop: `Role cards feed the player pages and the set pieces: ${LOOP}.`,
    steps: [
      st('**The chips** along the top switch position. **Universal** is a player who has no role of their own and is held to the four pillars.', '#roleChips'),
      st('**The Pride DNA** pillars sit at the top of every card. They are the England Football wording, marked as such.', '#pillars'),
      st('**In our set pieces** lists the jobs your routines give that position, each linking to its board. **Practices** links to library practices that match the position’s themes. That match is our own editorial choice, so check it against what your players need.', uni ? undefined : '#rolePrac'),
      uni ? undefined : st('**Edit for our team** writes the card in your own words. Your edits are saved as yours, and the original wording can be put back at any time.', '#roleEdit'),
      uni ? undefined : st('**Show on player pages** puts this card on the page of every player in the position who has a link (the Squad option “Role card for their position” must be on too).', '#roleShare'),
      st('**Source** names where the wording comes from, with a link to the page.', '#roleSrc')
    ].filter(Boolean)
  } : {
    title: 'Role cards',
    purpose: 'Role cards are written for futsal teams only, from the England Football futsal Pride DNA resources.',
    loop: `Role cards sit beside the game model: ${LOOP}.`,
    steps: [st('Your team plays football, so there is nothing to show here. Role cards appear for a futsal team under **Shape & roles**.')]
  };
};
const bench = () => ({
  title: 'Bench sheet',
  purpose: 'The routines on your bench, one card each: number, type, the first frame of the diagram, the call and the taker.',
  loop: `Used on match day, from the Match step: ${LOOP}.`,
  steps: [
    st('**Attacking** and **Defending** each print on their own page. The number in brackets is how many routines are on that page.', '#bnSide'),
    st('A routine is on the sheet when **Add to bench sheet** is ticked in its Routine box. Untick it to leave it off.', when(T() && S.boards(T()).some(b => b.type === 'setpiece'), '#benchCards')),
    st('**Print** opens the print window (it also saves as a PDF): one A4 page for attacking and one for defending. **Share** sends the list as text, with the calls, to WhatsApp or a message.', '#bnPrint')
  ]
});

const GUIDES = { setpieces, bench, roles, test, staff, join, mtemplates, ideas, idea, home, teamhome, sketch, training, matches, analysis, model, principle, board, block, drill, session, match, review, squad, player, pathway, logbook, teams, team, cloud: cloudGuide, more };

export function helpFor(routeName, params) {
  const g = GUIDES[routeName]; if (!g) return null;
  try { return fmtGuide(g(params || [])); } catch (e) { console.error('help guide', routeName, e); return null; }
}

// What Show me will land on. Mirrors focusField so the tests can check a selector resolves.
export function findShown(show, root) {
  root = root || document;
  if (!show || show.startsWith('#/')) return null;
  try { return (show.startsWith('#') || show.startsWith('[') || show.startsWith('.')) ? root.querySelector(show) : root.querySelector(`[data-f="${show}"]`); }
  catch (e) { return null; }
}

const rich = t => esc(t).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/`(.+?)`/g, '<code>$1</code>');

function showMe(step, opts) {
  closeSheet();
  const sel = step.show;
  setTimeout(() => {
    if (sel.startsWith('#/')) { focusField(sel); return; }
    document.body.classList.add('helpflash'); setTimeout(() => document.body.classList.remove('helpflash'), 1700);
    if (focusField(sel, document)) return;
    if (step.tab && opts.goTab) { opts.goTab(step.tab, sel); return; }
    document.body.classList.remove('helpflash');
    toast('That is not on this screen right now. It may be on another tab, or appear once there is something to show.', 4000);
  }, 0);
}

// opts.goTab(tab, show): switch tab on the match screen, then show the control (see match.js, chal).
export function openHelp(routeName, params, opts = {}) {
  const g = helpFor(routeName, params); if (!g) return false;
  const el = sheet(`<div class="stack" id="helpSheet"><div class="h2">${esc(g.title)}</div>
    <p class="small" style="margin:0">${rich(g.purpose)}</p>
    <p class="small muted" style="margin:0">${esc(g.loop)}</p>
    <ol class="helpsteps" style="list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:0">${g.steps.map((s, i) => `<li style="display:flex;gap:10px;align-items:flex-start;padding:10px 0;border-top:1px solid var(--line)"><span class="badge-num" style="flex:none;width:26px;height:26px;font-size:13px;background:var(--accent-soft);color:var(--accent)">${i + 1}</span><div class="grow small" style="min-width:0;line-height:1.5">${rich(s.text)}${s.show ? `<div style="margin-top:6px"><button class="btn sm" data-show="${i}" aria-label="Show me, step ${i + 1}">Show me</button></div>` : ''}</div></li>`).join('')}</ol>
    <button class="btn block" id="helpX">Close</button></div>`);
  el.querySelectorAll('[data-show]').forEach(b => b.onclick = () => showMe(g.steps[+b.dataset.show], opts));
  el.querySelector('#helpX').onclick = closeSheet;
  return true;
}
