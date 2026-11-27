// Futsal practice library, sessions, match-day templates and pathway. Everything here comes from a
// published futsal source (FIFA Training Centre sessions by national-team coaches, FIFA and UEFA
// technical analysis, England Football Learning), written in our own words with a link to the original.
// Nothing is invented: where a source gives no size, time or rule, the item says so or leaves it out.
// Drill coordinates: metres, x across (0 to 20), y down (0 to 40 on the full pitch, 0 to 20 on a half).

let n = 0;
const id = () => 'fz' + (n++);
const P = (kind, x, y, label) => ({ id: id(), kind, x, y, ...(label ? { label } : {}) });
const ball = (x, y) => ({ id: id(), kind: 'ball', x, y });
const zone = (x, y, zw, zh) => ({ id: id(), kind: 'zone', x, y, zw, zh });
const hline = (y, x0 = 0, x1 = 20) => { const o = []; const k = Math.max(2, Math.round((x1 - x0) / 2.5)); for (let i = 0; i <= k; i++) o.push({ id: id(), kind: 'disc', x: +(x0 + i * (x1 - x0) / k).toFixed(1), y, color: '#FFFFFF' }); return o; };
const vline = (x, y0, y1) => { const o = []; const k = Math.max(2, Math.round((y1 - y0) / 2.5)); for (let i = 0; i <= k; i++) o.push({ id: id(), kind: 'disc', x, y: +(y0 + i * (y1 - y0) / k).toFixed(1), color: '#FFFFFF' }); return o; };
const gkTop = () => P('gk', 10, 1.3), gkBot = () => P('gk', 10, 38.7);
const A = (style, x1, y1, x2, y2) => ({ id: id(), style, x1, y1, x2, y2 });
// Other sources: FIFA's futsal coaching manual (set-play routines), the UEFA Futsal Coaching Manual, FIFA's goalkeeping manual.
const FIFA_MAN = 'https://cdn1.sportngin.com/attachments/document/000a-2348966/FIFA_futsal-coaching-manual.pdf';
const UEFA_MAN = 'https://uefa.com/MultimediaFiles/Download/uefaorg/CoachingCoachedu/02/50/17/53/2501753_DOWNLOAD.pdf';
const GK_MAN = 'https://www.fifatrainingcentre.com/media/native/community-area-document/resources/futsal/FIFA_GFD_Futsal_Goalkeeper_Manual_EN.pdf';
const fifaMan = (what) => ({ who: 'FIFA', role: 'Futsal Coaching Manual, ' + what, where: 'FIFA (hosted copy)', url: FIFA_MAN });
const uefaMan = (what) => ({ who: 'UEFA', role: 'UEFA Futsal Coaching Manual (José Venancio López, Javier Lozano, Roberto Menichelli), ' + what, where: 'UEFA (German edition)', url: UEFA_MAN });
const gkMan = (what) => ({ who: 'FIFA', role: 'Futsal Goalkeeping Coaching Manual (2024), ' + what, where: FTC, url: GK_MAN });
const HALF = 'Half a pitch, attacking the goal at the top. Player numbers are the source’s.';
const FTC = 'FIFA Training Centre';
const who = {
  braz: ['Jorge Braz', 'Portugal head coach (world champions 2021)'],
  lopez: ['José Venancio López', 'former Spain head coach, FIFA futsal technical expert'],
  pons: ['Clàudia Pons', 'Spain women’s national team coach'],
  dell: ['Graeme Dell', 'FIFA Training Centre futsal author'],
  phillips: ['Gary Phillips', 'FIFA Training Centre futsal fitness author']
};
const src = (k, url, note) => ({ who: who[k][0], role: who[k][1], where: FTC, url, ...(note ? { note } : {}) });
const NO_SIZE = 'The source doesn’t give exact sizes; the diagram is our layout on a full pitch.';

/* ---------- Themes: what a practice trains, in futsal language ---------- */
export const THEMES = {
  fbuild: { phase: 'ip', lab: 'Playing out from the keeper', words: /play(ing)? out|build|keeper|goalkeeper|beat the press|first line/i },
  fpivot: { phase: 'ip', lab: 'Playing with the pivot', words: /pivot|pivô|target|hold (it )?up|lay[- ]off|back to goal/i },
  fprogress: { phase: 'ip', lab: 'Playing forward through the thirds', words: /forward|progress|thirds|penetrat|run(ning)? with/i },
  fattack: { phase: 'ip', lab: 'Attacking an organised defence', words: /low block|organised|positional|patien|parallel|rotat|circulat|keep (the )?ball|possession/i },
  fsystems: { phase: 'ip', lab: 'Systems: 3-1, 4-0, 1-3, 2-2', words: /3-1|4-0|1-3|2-2|system|rotation/i },
  fwidth: { phase: 'ip', lab: 'Width, overlaps and 1v1s', words: /width|wide|overlap|1v1|one[- ]on[- ]one|stretch/i },
  ffinish: { phase: 'ip', lab: 'Finishing', words: /finish|shoot|shot|first time|one touch|back post|far post/i },
  fhigh: { phase: 'op', lab: 'Full-pitch press', words: /full[- ]pitch|high press|press high|press(ing)? high/i },
  fmid: { phase: 'op', lab: 'Mid-block press', words: /mid[- ]?block|half[- ]pitch|press|wide|receiver/i },
  flow: { phase: 'op', lab: 'Low block and the diamond', words: /low block|diamond|1-2-1|own half|deep|compact/i },
  fcounter: { phase: 'ta', lab: 'Counter-attacking', words: /counter|break|2v1|3v2|overload|fast|transition/i },
  fcpress: { phase: 'td', lab: 'Counter-pressing', words: /counter-?press|win it back|immediate|swarm|react/i },
  frecover: { phase: 'td', lab: 'Defending the counter outnumbered', words: /outnumbered|recover|delay|deny|dictate|retreat|get back/i },
  fpp: { phase: 'pp', lab: 'Power play (5 v 4)', words: /power play|5 ?v ?4|fly (goal)?keeper|flying keeper|house|dice/i },
  fpk: { phase: 'pk', lab: 'Against the fly keeper (4 v 5)', words: /4 ?v ?5|against (the|a) fly|diamond|box|empty goal/i },
  fspa: { phase: 'sp', lab: 'Set plays: kick-ins, corners, free kicks', words: /kick-?in|corner|free kick|set (play|piece)|routine|restart|block/i },
  fspd: { phase: 'sp', lab: 'Defending set plays', words: /defend(ing)? (the )?(kick-?ins?|corners?|free kicks?|set)|wall|zonal|marking at/i },
  fgk: { phase: 'op', lab: 'Goalkeeping', words: /goalkeep|keeper|save|1v1 with the keeper|shot-?stopping/i }
};
export const THEME_KEYS = Object.keys(THEMES);

/* ---------- Practices (FIFA Training Centre futsal library) ---------- */
export const DRILL_TEMPLATES = ([
  // ===== Set plays: FIFA's futsal coaching manual (laid-out routines) =====
  {
    id: 'fz-ki-1', name: 'Kick-in: shoot or find the far post', themes: ['fspa'], pops: ['cre', 'mob'],
    type: 'Set piece', preset: 'half', w: 20, h: 20, players: 10,
    objective: 'Finish a kick-in with a pass or a direct shot.',
    org: HALF + ' Attackers 2 to 5 against four defenders and a keeper; player 2 stays back to cover.',
    how: 'Player 4 plays short to player 3, who fakes to shoot and uses an orientated touch to move forward. Player 4 then moves in behind 3. Player 5 loses their marker at the far post. Player 3 chooses between shooting and passing to 5.',
    points: 'Players 2 and 4 give easy support.\nPlayer 3 shields the ball.\nPlayer 5 attacks the far post.\nThe taker looks up before playing.\nPlayers off the ball open passing lanes.',
    prog: 'If 3 can’t go forward, they roll the ball back to 4 and the move starts again.', reg: '',
    src: fifaMan('kick-in no. 1'),
    items: () => [P('att', 0.4, 9, '4'), P('att', 3.5, 11, '3'), P('att', 14.5, 4.5, '5'), P('att', 10, 17, '2'), P('def', 4.5, 9.6), P('def', 13.5, 3.6), P('def', 9, 7), P('def', 8, 13), P('gk', 10, 1.2), ball(0.9, 9.4)],
    arrows: () => [A('pass', 0.9, 9.2, 3.1, 10.7), A('dribble', 3.8, 10.6, 6.5, 8), A('run', 0.6, 9.6, 2.4, 12.8), A('run', 14.5, 5, 12.3, 2.6), A('pass', 6.8, 7.8, 12, 2.9)]
  },
  {
    id: 'fz-ki-2', name: 'Kick-in: finish through the pivot', themes: ['fspa', 'fpivot'], pops: ['mob', 'sup'],
    type: 'Set piece', preset: 'half', w: 20, h: 20, players: 10,
    objective: 'Finish a kick-in using the pivot.',
    org: HALF + ' Four attackers against four defenders and a keeper.',
    how: 'Player 2 takes the kick-in to player 3 and makes a diagonal run. The pivot (5) moves from the centre out to the wing. Player 3 passes to the pivot, who can set up a shot for 4 or pass to 2. Player 3 moves into the middle for balance.',
    points: 'The taker has a good look before playing.\nPlayers off the ball open passing lanes.',
    prog: 'If the pass to the pivot is closed down, 3 switches play to 4 on the other wing, who combines with 2.', reg: '',
    src: fifaMan('kick-in no. 2'),
    items: () => [P('att', 0.4, 10, '2'), P('att', 4, 13, '3'), P('att', 10, 5, '5'), P('att', 16, 10, '4'), P('def', 4.5, 11.5), P('def', 10, 3.8), P('def', 15, 9), P('def', 7, 9), P('gk', 10, 1.2), ball(0.9, 10.3)],
    arrows: () => [A('pass', 0.9, 10.4, 3.5, 12.6), A('run', 0.8, 9.6, 6, 4.5), A('run', 10, 5.6, 4, 5), A('pass', 4.2, 12.4, 4.2, 5.8), A('run', 4.5, 13, 9.5, 12)]
  },
  {
    id: 'fz-co-1', name: 'Corner: the roll-back', themes: ['fspa'], pops: ['cre', 'mob'],
    type: 'Set piece', preset: 'half', w: 20, h: 20, players: 10,
    objective: 'Finish after the ball is rolled back with the sole.',
    org: HALF + ' The corner is taken from the left; four attackers against four defenders and a keeper.',
    how: 'Player 4 moves to receive from the taker (5). Player 3 feints to receive, then moves into the penalty area to take the ball that 4 rolls back with the sole, and finishes.',
    points: 'The taker keeps a wide view to see where the defenders are.\nPlayer 4 is ideally right-footed.\nPlayer 3 sells the feint.',
    prog: '', reg: '',
    src: fifaMan('corner no. 1'),
    items: () => [P('att', 0.3, 0.3, '5'), P('att', 4, 6, '4'), P('att', 9, 9, '3'), P('att', 13, 12, '2'), P('def', 4.8, 4.8), P('def', 9.5, 7.5), P('def', 12, 5), P('def', 12, 10), P('gk', 10, 1.2), ball(0.8, 0.8)],
    arrows: () => [A('run', 4, 6.4, 3, 3.5), A('pass', 0.9, 0.9, 2.8, 3.2), A('run', 9, 8.6, 7.5, 4.5), A('pass', 3.2, 3.8, 6.9, 4.7)]
  },
  {
    id: 'fz-co-2', name: 'Corner: blocks and a volley from outside the area', themes: ['fspa'], pops: ['cre', 'mob'],
    type: 'Set piece', preset: 'half', w: 20, h: 20, players: 10,
    objective: 'Score with a volley from outside the area.',
    org: HALF + ' Four attackers against four defenders and a keeper.',
    how: 'Just before 5 takes the corner, players 3 and 4 block their defenders. Player 2 loses their marker to meet a high ball and volley it.',
    points: 'The taker looks up.\nThe blockers set their bodies ready for what comes next.\nPlayer 2 moves in a semicircle to buy time to shoot.',
    prog: 'If the defenders get round the blocks, 4 goes to the near post and 3 to the far post to receive from the taker.', reg: '',
    src: fifaMan('corner no. 2'),
    items: () => [P('att', 0.3, 0.3, '5'), P('att', 6, 7, '4'), P('att', 11, 7.5, '3'), P('att', 13, 13, '2'), P('def', 6.5, 5.7), P('def', 11.5, 6.2), P('def', 12.5, 11.5), P('def', 8, 9), P('gk', 10, 1.2), ball(0.8, 0.8)],
    arrows: () => [A('run', 13.4, 13, 10, 11), A('pass', 0.9, 0.9, 9.6, 10.6)]
  },
  {
    id: 'fz-fk-1', name: 'Free kick: score from the wing', themes: ['fspa'], pops: ['cre'],
    type: 'Set piece', preset: 'half', w: 20, h: 20, players: 10,
    objective: 'Score from a wide position at a central free kick.',
    org: HALF + ' A central free kick with a wall; four attackers against four defenders and a keeper.',
    how: 'Attacker 4 blocks the nearest defender in the wall. Player 5 moves out to the wing to receive and shoot.',
    points: 'The taker’s body must not give away the pass to the wing.\nPlayer 3 stays in their marker’s peripheral vision.\nPlayer 5 is ideally right-footed.',
    prog: 'If the side defender follows 5, then 4 receives centrally and can shoot or lay it off to 2.', reg: '',
    src: fifaMan('free kick no. 1'),
    items: () => [P('att', 10, 12, '2'), P('def', 8.8, 7), P('def', 10, 7), P('def', 11.2, 7), P('att', 12.4, 7.4, '4'), P('att', 14, 9, '5'), P('att', 6, 8, '3'), P('def', 15, 6), P('gk', 10, 1.2), ball(10, 11.4)],
    arrows: () => [A('run', 14, 9.4, 16.5, 6.5), A('pass', 10.3, 11, 16, 7)]
  },
  {
    id: 'fz-fk-2', name: 'Free kick: the double block', themes: ['fspa'], pops: ['cre', 'mob'],
    type: 'Set piece', preset: 'half', w: 20, h: 20, players: 10,
    objective: 'Score using two blocks.',
    org: HALF + ' A free kick with a wall; four attackers against four defenders and a keeper.',
    how: 'Player 2 takes the kick, ideally left-footed. Player 4 passes between the wall and the nearest side defender. Player 3 blocks the furthest defender in the wall. Player 5 comes off the post to block the nearest side defender. Player 4 curls round for an unchallenged shot.',
    points: 'Player 4 moves quickly.\nPlayer 5 sets their body to react if the defender breaks the block.',
    prog: 'If the defender breaks out of 5’s block, a pass into the area to 5 opens up.', reg: '',
    src: fifaMan('free kick no. 2'),
    items: () => [P('att', 9, 12, '2'), P('def', 8.8, 7), P('def', 10, 7), P('def', 11.2, 7), P('att', 12.4, 7.2, '3'), P('att', 7, 7.8, '4'), P('def', 5.5, 6.5), P('att', 6.5, 3, '5'), P('gk', 10, 1.2), ball(9, 11.4)],
    arrows: () => [A('run', 6.7, 7.8, 5, 9.5), A('run', 6.5, 3.6, 5.6, 5.6), A('pass', 8.6, 11.2, 6.4, 7.8)]
  },
  // ===== Set plays: the best teams (FIFA Technical Study Group) =====
  {
    id: 'fz-co-brazil', name: 'Brazil’s corners: four ways to free a shooter', themes: ['fspa'], pops: ['cre', 'mob'],
    type: 'Set piece', preset: 'half', w: 20, h: 20, players: 10,
    objective: 'Brazil won 16 corners in their opening game of the 2024 World Cup, nearly double the first-round average, and 11 led to a shot on target. Four variations from that game: each gives a shooter time or space, and the variety stops the defence reading them.',
    org: HALF + ' Four attackers against four defenders and a keeper. The diagram shows the first variation.',
    how: '1. Lofted pass to the deepest player in the set-up; a team-mate blocks the nearest defender so fewer can reach them; they settle, beat the defender coming out and shoot.\n2. If the lob isn’t on, a player runs to the taker and draws defenders into the corner; a wall pass with the taker, then a pass through them to the deep player, who is free.\n3. When a defender is watching for the deep option, a team-mate moves into the space they leave and receives from the taker.\n4. Two attackers hold a defender on the edge of the area; a lofted pass to a free team-mate for a volley.',
    points: 'Vary the routines and keep several options inside each one.\nWhen the first option isn’t there, keep the key idea and adapt.\nWinning 1v1s wins corners: Brazil’s take-ons forced Cuba deep.',
    prog: '', reg: '',
    src: { who: 'FIFA Technical Study Group (Ali Targholizadeh)', role: 'Brazil v Cuba, FIFA Futsal World Cup 2024', where: FTC, url: 'https://www.fifatrainingcentre.com/en/game/tournaments/ffwc/2024/brazil-capitalising-from-corners.php' },
    items: () => [P('att', 0.3, 0.3, '9'), P('att', 10, 14, '6'), P('att', 8.5, 11.5, '5'), P('att', 12, 6, '4'), P('def', 9, 10.5), P('def', 11, 12.5), P('def', 6, 5), P('def', 12.5, 4.8), P('gk', 10, 1.2), ball(0.8, 0.8)],
    arrows: () => [A('pass', 0.9, 0.9, 9.6, 13.4), A('dribble', 10, 13.6, 10.5, 9.5)]
  },
  // ===== Set plays: training methods (UEFA Futsal Coaching Manual) =====
  {
    id: 'fz-sp-real', name: 'Set plays in a real game', themes: ['fspa', 'fspd'], pops: ['cre'],
    type: 'Small-sided game', preset: 'half', w: 20, h: 20, players: 9,
    objective: 'Use the whole set-play repertoire in realistic play: decisions on the runs and by the taker.',
    org: 'Half a pitch. 4v4 plus a keeper.',
    how: 'Every time play stops, the team with the ball restarts with a set play. Two touches each.',
    points: 'The taker reads the defence and picks the option.\nRuns are timed to the taker’s signal.',
    prog: '', reg: '',
    src: uefaMan('set-play exercises, p. 133'),
    items: () => [P('gk', 10, 1.2), ...[[3, 8], [10, 10], [16, 8], [10, 4]].map(([x, y]) => P('att', x, y)), ...[[4.5, 6.5], [10, 8.4], [15, 6.5], [8.6, 3.4]].map(([x, y]) => P('def', x, y)), ball(0.6, 12)]
  },
  {
    id: 'fz-sp-corner', name: 'Corner in two phases (2v2, then 3v3)', themes: ['fspa', 'fspd'], pops: ['cre', 'mob'],
    type: 'Set piece', preset: 'half', w: 20, h: 20, players: 11,
    objective: 'Choose the best option from the first movements.',
    org: 'Half a pitch and a keeper. Phase 1: 2v2 plus an extra attacker and defender. Phase 2: 3v3.',
    how: 'Run the corner in the first phase; a goal from phase 1 counts for more. If it breaks down, play on as 3v3.',
    points: 'Read the first movements and take the best option early.',
    prog: '', reg: '',
    src: uefaMan('set-play exercises, pp. 134 to 135'),
    items: () => [P('gk', 10, 1.2), P('att', 0.3, 0.3), P('att', 6, 8), P('att', 12, 9), P('def', 7, 6.8), P('def', 11.5, 7.6), ball(0.8, 0.8)]
  },
  {
    id: 'fz-sp-3teams', name: 'Set plays against changing marking', themes: ['fspa', 'fspd'], pops: ['cre'],
    type: 'Set piece', preset: 'half', w: 20, h: 20, players: 13,
    objective: 'Adapt set plays to a change in the defensive system.',
    org: 'Half a pitch, a keeper, three teams of four.',
    how: 'One team runs its rehearsed set plays, five times each. The defending team switches between player-to-player, zonal and mixed marking. Rotate the teams.',
    points: 'Spot the marking before the ball is kicked and pick the option that beats it.',
    prog: '', reg: '',
    src: uefaMan('set-play exercises, p. 135'),
    items: () => [P('gk', 10, 1.2), P('att', 0.4, 10), ...[[5, 9], [10, 5], [14, 11]].map(([x, y]) => P('att', x, y)), ...[[5.8, 7.8], [10, 3.8], [13, 9.6], [8, 9]].map(([x, y]) => P('def', x, y)), ball(0.9, 10.4)]
  },
  {
    id: 'fz-sp-quick', name: 'Quick kick-ins and corners (3v3)', themes: ['fspa'], pops: ['cre', 'pen'],
    type: 'Small-sided game', preset: 'half', w: 20, h: 20, players: 11,
    objective: 'Take restarts fast and create shooting chances.',
    org: 'Half a pitch and a keeper. 3v3 with takers on each touchline.',
    how: 'Play 3v3. When the ball goes out, it is restarted at once with a quick kick-in or corner from the takers on the other side.',
    points: 'Speed of execution: restart before the defence is set.\nLook for the shot.',
    prog: '', reg: '',
    src: uefaMan('set-play exercises, p. 135'),
    items: () => [P('gk', 10, 1.2), P('neu', 0.3, 8), P('neu', 19.7, 8), P('neu', 0.3, 0.3), P('neu', 19.7, 0.3), ...[[5, 9], [10, 12], [15, 9]].map(([x, y]) => P('att', x, y)), ...[[6, 7.5], [10, 10.5], [14, 7.5]].map(([x, y]) => P('def', x, y)), ball(19.2, 8.4)]
  },
  {
    id: 'fz-sp-call', name: 'Coach calls the set play (3v3, four takers)', themes: ['fspa'], pops: ['cre', 'mob'],
    type: 'Set piece', preset: 'half', w: 20, h: 20, players: 11,
    objective: 'Organise quickly into a called routine, with fixed roles or rotation.',
    org: 'Half a pitch and a keeper. 3v3 and four takers.',
    how: 'The coach calls a set play; the teams always attack the same goal.',
    points: 'Get into position fast; everyone knows their job for each call.',
    prog: '', reg: '',
    src: uefaMan('set-play exercises, p. 136'),
    items: () => [P('gk', 10, 1.2), P('neu', 0.3, 0.3), P('neu', 19.7, 0.3), P('neu', 0.3, 10), P('neu', 19.7, 10), ...[[6, 8], [10, 11], [14, 8]].map(([x, y]) => P('att', x, y)), ...[[6.5, 6.5], [10, 9.5], [13.5, 6.5]].map(([x, y]) => P('def', x, y))]
  },
  // ===== Goalkeeping: FIFA Futsal Goalkeeping Coaching Manual (2024) =====
  {
    id: 'fz-gk-edge', name: 'Keeper: defending the edge of the area from kick-ins', themes: ['fgk', 'fspd'], pops: ['del'],
    type: 'Skill (opposed)', preset: 'custom', w: 20, h: 15, players: 9,
    objective: 'Defend 1v1s from kick-ins played to the edge of the area.',
    org: '15 x 20 m with a goal and a dotted line 9 m out. Five attackers queue 1 m behind the line; a server with balls on a touchline; three keepers.',
    how: 'The server plays a kick-in between the 9 m line and the edge of the area. The first attacker has as many touches as they like but three seconds to finish; a parry back out allows two touches. If the keeper gets it, they roll it to the front of the queue and swap with the keeper beside the goal for a 1v1.',
    points: 'Only leave the area to clear the ball or divert it with your foot.',
    prog: 'A second ball station on the other touchline and the attacker chooses the side; kick-ins from both touchlines; two balls in the middle and the attacker chooses; four balls, four seconds to choose and feint, three to finish.', reg: '',
    src: gkMan('pp. 86 to 87'),
    items: () => [{ id: id(), kind: 'fgoal', x: 10, y: 0 }, P('gk', 10, 1), P('gk', 13, 0.6), P('gk', 15, 0.6), ...hline(9), ...[[8, 10], [9.5, 10], [11, 10], [12.5, 10], [14, 10]].map(([x, y]) => P('att', x, y)), P('neu', 0.3, 7.5), ball(0.9, 7.8)],
    arrows: () => [A('pass', 0.9, 7.6, 8, 7.2)]
  },
  {
    id: 'fz-gk-block', name: 'Keeper: block and keep play going', themes: ['fgk'], pops: ['del'],
    type: 'Skill (opposed)', preset: 'full', w: 20, h: 40, players: 9,
    objective: 'Close-range 1v1s and rebounds, then restart play.',
    org: 'Full pitch, a goal at each end, a dotted line 9 m from one goal. Three keepers (one in goal, two beside it with balls), six attackers behind the 9 m line, cones 5 m in front of each post.',
    how: 'The keeper moves between a point in front of goal and the cones. A ball is rolled to the first attacker, who shoots first time or controls and drives into a 1v1 within three seconds. Rebounds allow two touches. It ends on a turnover, a goal or the ball going out; keepers rotate.',
    points: 'Read body language to decide whether to close down.\nIf the shot is coming, set and stay still rather than moving onto it.',
    prog: 'After a save, counter with a goal clearance; or throw overarm to the last attacker, who finishes within four seconds; or the keeper chooses.', reg: '',
    src: gkMan('pp. 80 to 81'),
    items: () => [gkTop(), P('gk', 13, 0.5), P('gk', 7, 0.5), ...hline(9), { id: id(), kind: 'disc', x: 8.5, y: 5 }, { id: id(), kind: 'disc', x: 11.5, y: 5 }, ...[[6, 10.5], [8, 10.5], [10, 10.5], [12, 10.5], [14, 10.5], [16, 10.5]].map(([x, y]) => P('att', x, y)), gkBot()]
  },
  {
    id: 'fz-gk-wide', name: 'Keeper: shots from out wide', themes: ['fgk'], pops: ['del'],
    type: 'Skill (opposed)', preset: 'custom', w: 20, h: 15, players: 12,
    objective: 'Defend shots from wide angles, then roll out.',
    org: '15 x 20 m with a goal, a 9 m line, two 5 m wide zones, four pairs of attackers and four keepers.',
    how: 'A ball is rolled to a central attacker for a first-time shot. If the keeper gets it, they roll it to a wide attacker, who has two touches to shoot or pass to a team-mate attacking the far post. Wide players can’t enter the middle or the area.',
    points: 'Arms out; hold the basic position as long as you can.\nCover as much of the goal as possible.\nAdjust to what the attacker means to do.',
    prog: 'Cones and attackers near the goal line on each side: the keeper has three roll-out options and the receiver chooses to finish or pass.', reg: '',
    src: gkMan('pp. 84 to 85'),
    items: () => [{ id: id(), kind: 'fgoal', x: 10, y: 0 }, P('gk', 10, 1), ...vline(5, 0, 15), ...vline(15, 0, 15), ...hline(9, 5, 15), P('att', 10, 11), P('att', 2.5, 8), P('att', 17.5, 8), P('att', 2.5, 11), P('att', 17.5, 11)]
  },
  {
    id: 'fz-gk-line', name: 'Keeper: defending from the goal line', themes: ['fgk'], pops: ['del'],
    type: 'Skill (opposed)', preset: 'custom', w: 20, h: 15, players: 12,
    objective: 'Stay between the ball and the goal line; split saves; 2v1s.',
    org: '15 x 20 m with a goal, a 9 m line, two 5 m wide zones, a pair of attackers in each wide zone, one attacker in the area, two in a central queue, four keepers.',
    how: 'A keeper plays to the attacker in the area or to a wide attacker, who drives in to shoot or pass. It ends on a turnover, a goal or the ball going out; keepers rotate. Anyone can shoot with up to two touches while the ball is live.',
    points: 'Pick the right position for each kind of attack.\nStay between the ball and the goal line.\nSlide the heel along the floor for the split save.',
    prog: 'The attacker in the area has three touches. After a save the shooter defends a 2v1 with the keeper, who rolls out to work with them.', reg: '',
    src: gkMan('pp. 88 to 89'),
    items: () => [{ id: id(), kind: 'fgoal', x: 10, y: 0 }, P('gk', 10, 1), ...vline(5, 0, 15), ...vline(15, 0, 15), P('att', 10, 5), P('att', 2.5, 6), P('att', 2.5, 9), P('att', 17.5, 6), P('att', 17.5, 9), P('att', 10, 13), P('att', 10, 14.5)]
  },
  {
    id: 'fz-gk-overload', name: 'Keeper as the extra player in build-up', themes: ['fgk', 'fbuild', 'fpp'], pops: ['sup', 'wid'],
    type: 'Small-sided game', preset: 'half', w: 20, h: 20, players: 7,
    objective: 'Use the keeper as an extra outfield player in build-up.',
    org: 'Half a pitch, a goal at each end with a keeper in each, a third keeper with balls on the touchline. 2v2 plus keepers.',
    how: 'Outfield players have two touches; keepers have no limit. Each time the ball goes out, the keeper on the touchline restarts to the keeper of the team with the ball. Most goals wins.',
    points: 'Encourage keepers to join attacks, start moves and distribute quickly.',
    prog: 'The keeper starts on a flank. Keepers limited to two touches and four seconds in a central zone, free on the flanks.', reg: '',
    src: gkMan('pp. 78 to 79'),
    items: () => [{ id: id(), kind: 'fgoal', x: 10, y: 20 }, P('gk', 10, 1), P('gk', 10, 19), P('gk', 19.7, 10), P('att', 6, 13), P('att', 14, 12), P('def', 7, 11), P('def', 13, 10), ball(10, 18.3)]
  },
  {
    id: 'fz-gk-throw', name: 'Keeper: throw-outs and 1v1s', themes: ['fgk', 'fcounter'], pops: ['pen', 'del'],
    type: 'Skill (opposed)', preset: 'full', w: 20, h: 40, players: 7,
    objective: 'Distribution and 1v1s, end to end.',
    org: 'Full pitch, an attacking zone at each end between the goal line and the 10 m line. Three keepers (one in each goal, one on halfway), a pivot in each attacking zone, two wide attackers on halfway.',
    how: 'The keeper with the ball throws to the pivot or a wide attacker, then runs to the touchline and back. The other keeper intercepts or defends the 1v1. If they claim it, they combine with the other pivot for a 1v1, throwing inside the area or using their feet outside. The halfway keeper can intercept without hands, then play to the pivot.',
    points: 'In a 1v1, stay central between the ball and the posts.',
    prog: 'The forward attacks the pass before it lands; catches followed by a low pass to the pivot; feet to keep play going; passes from within 9 m of goal; the type of pass decides throw or foot; the attacker chooses between a 1v1 and setting up a team-mate.', reg: '',
    src: gkMan('pp. 92 to 93'),
    items: () => [...hline(10), ...hline(30), gkTop(), gkBot(), P('gk', 10, 20), P('att', 10, 6, 'PIV'), P('att', 10, 34, 'PIV'), P('att', 0.5, 20), P('att', 19.5, 20), ball(10, 37.9)],
    arrows: () => [A('pass', 10, 37.5, 10, 7)]
  },
  {
    id: 'fz-gk-runners', name: 'Keeper: three runners, one shoots', themes: ['fgk'], pops: ['del'],
    type: 'Skill (opposed)', preset: 'half', w: 20, h: 20, players: 4,
    objective: 'Come out to the 1v1 without knowing who will shoot.',
    org: 'Half a pitch, a keeper and three runners.',
    how: 'Three runners attack; two stop at the area and one goes on to shoot. The keeper has to come out without knowing which.',
    points: 'Read the run and the touch; come out decisively.',
    prog: '3v2: the shooter can pass to a team-mate.', reg: '',
    src: uefaMan('goalkeeper exercises, p. 143'),
    items: () => [P('gk', 10, 1.2), P('att', 5, 14), P('att', 10, 15), P('att', 15, 14), ball(10.6, 14.4)],
    arrows: () => [A('run', 5, 13.4, 7, 7), A('dribble', 10, 14.4, 10, 7), A('run', 15, 13.4, 13, 7)]
  },

  // ===== Technique =====
  {
    id: 'fz-control', name: 'Control under pressure', themes: ['fbuild', 'fattack'], pops: ['sup', 'mob'],
    type: 'Skill (opposed)', preset: 'custom', w: 20, h: 20, players: 9,
    objective: 'Lots of touches in a game-like setting: controlling with different parts of the foot, an orientated first touch, body shape and scanning before the ball arrives.',
    org: '20 x 20 m. Two teams of four plus one neutral who plays with whoever has the ball.',
    how: 'The two teams compete to keep the ball. Everyone takes at least two touches. The neutral must make an orientated first touch every time they receive.',
    points: 'Control with the sole and the instep.\nAn orientated first touch lets you move or pass the way you choose.\nOpen your body to the pitch before you receive; scan first so you know your time and space.\nIn a tight space, a feint as you pass or receive buys you room.\nOpen passing lines so the player on the ball always has an option.',
    prog: 'Add a goalkeeper in each goal: after three passes the area opens to the whole pitch and the team can attack a goal.', reg: '',
    src: src('lopez', 'https://www.fifatrainingcentre.com/en/practice/futsal/block-1/control-under-pressure.php'),
    items: () => [...[[0.6, 0.6], [19.4, 0.6], [0.6, 19.4], [19.4, 19.4]].map(([x, y]) => ({ id: id(), kind: 'disc', x, y })), ...[[4, 5], [15, 6], [6, 15], [14, 14]].map(([x, y]) => P('att', x, y)), ...[[8, 7], [12, 9], [7, 11], [12, 13]].map(([x, y]) => P('def', x, y)), P('neu', 10, 10), ball(4.8, 5.6)]
  },
  {
    id: 'fz-keep', name: 'Passing to keep possession (5v4)', themes: ['fattack', 'fbuild'], pops: ['sup', 'mob'],
    type: 'Small-sided game', preset: 'half', w: 20, h: 20, players: 10,
    objective: 'Quick, efficient passing in the small spaces of a futsal pitch, and choosing the right pass.',
    org: 'Half a pitch. Two teams of five including goalkeepers.',
    how: 'A 5v4 keep-ball: the team with the ball has the extra player. When the ball is lost, the player who made the last pass sits out and an opponent comes in.',
    points: 'Look after the ball: no loose passes.\nForward passes first; they keep the ball circulating.\nWithout the ball, get into a position to receive and to make space.\nBe patient; don’t force passes that aren’t on.\nStanding still loses the ball: keep moving to support.\nWhen it’s on, combine quickly, for example one-touch.',
    prog: 'Keepers one touch. Then everyone one touch. Then 5v5 with no touch limit. Then the team without the ball has the 5v4.', reg: '',
    src: src('dell', 'https://www.fifatrainingcentre.com/en/practice/futsal/block-1/passing-to-keep-possession.php'),
    items: () => [P('gk', 10, 1.3), ...[[4, 6], [16, 6], [10, 11], [5, 16]].map(([x, y]) => P('att', x, y)), ...[[8, 8], [13, 9], [10, 15], [15, 15]].map(([x, y]) => P('def', x, y)), ball(4.8, 6.6)]
  },
  {
    id: 'fz-progress-pass', name: 'Passing to progress play (3v2 to the pivot)', themes: ['fprogress', 'fpivot'], pops: ['pen', 'sup'],
    type: 'Small-sided game', preset: 'half', w: 20, h: 20, players: 12,
    objective: 'Directional passing: move the ball from one end zone to the other through a middle zone where you have an extra player.',
    org: 'Half a pitch in three zones: an end zone 2 m from the goal line, an end zone 3 m from the halfway line, and a middle zone of about 18 m between them. A goalkeeper and a pivot from each team in the end zones. A 3v2 in the middle for the team with the ball; one player of the outnumbered team waits outside and comes on when their team wins it.',
    how: 'End to end and fluid. Each team tries to get the ball from one end zone to the other. The keeper starts, passing to anyone in the middle. Everyone in the team must touch the ball before it can go into the end zone. If the other team wins it, they take the extra player and play on, and one of the team that lost it leaves. No touch limit.',
    points: 'Look after the ball: losing it costs you the extra player.\nForward passes first; they get through the zones faster.\nWith the extra player it is easier to open passing lines off the ball.\nKeep moving: outnumbered defenders struggle to pick you up.',
    prog: 'A pass into the pivot keeps possession and the team tries to go to the other end zone. Then the keepers play in the middle zone to work on their passing and control.', reg: '',
    src: src('dell', 'https://www.fifatrainingcentre.com/en/practice/futsal/block-1/passing-to-progress-play.php'),
    items: () => [...hline(2), ...hline(17), P('gk', 10, 1), P('att', 10, 18.6, 'PIV'), P('def', 7, 1.5, 'PIV'), ...[[5, 7], [15, 8], [10, 12]].map(([x, y]) => P('att', x, y)), ...[[8, 9], [12, 11]].map(([x, y]) => P('def', x, y)), ball(5.7, 7.6)]
  },
  {
    id: 'fz-run', name: 'Running with the ball with awareness and speed', themes: ['fprogress', 'fwidth'], pops: ['pen', 'cre'],
    type: 'Small-sided game', preset: 'full', w: 20, h: 40, players: 10,
    objective: 'Run with the ball to take play up the pitch, and turn the extra player into a chance.',
    org: 'Full pitch in three zones; the middle zone is 10 m long, either side of halfway. 5v5 including goalkeepers: 2v1 in the first zone, 1v1 in the middle, 1v2 in the third.',
    how: 'The keeper passes to a team-mate in the first zone, who dribbles into the middle zone to make a 2v1 there. The two then try to get the ball into the final third and score. The ball can’t go back into a zone it has left.',
    points: 'Keep the ball so you keep the extra player.\nDribble at pace, with purpose, towards their goal.\nMove off the ball to open space for the key pass.\nIn the final third, make passing lines that give angles to shoot.\nFollow your pass and offer again once you reach the next zone.\nRun straight through the middle, down the wing, on a diagonal, or change direction.',
    prog: 'In the final third one extra player from each team can enter (3v2 or 3v3). Then all attackers. Then everyone.', reg: '',
    src: src('dell', 'https://www.fifatrainingcentre.com/en/practice/futsal/block-1/running-with-the-ball-with-awareness-and-speed.php'),
    items: () => [...hline(15), ...hline(25), gkTop(), gkBot(), P('att', 6, 32), P('att', 14, 31), P('def', 10, 29), P('att', 8, 20), P('def', 12, 20), P('att', 10, 9), P('def', 7, 7), P('def', 13, 7), ball(6.7, 31.4)]
  },
  {
    id: 'fz-shoot-tight', name: 'Shooting in tight spaces', themes: ['ffinish'], pops: ['pen', 'cre'],
    type: 'Small-sided game', preset: 'custom', w: 10, h: 15, players: 10,
    objective: 'Find the space for a good shot on target.',
    org: '5v5 including goalkeepers in a 15 x 10 m area inside one half, split into two equal zones with a goal at each end. Two wide channels along the sides that stop 3 m short of the touchline.',
    how: 'A 3v1 in the first zone and a 1v3 in the second. The attacking team always keeps the extra player and uses it in the first zone to make shooting chances.',
    points: 'Shots on target come first, even if you lose the ball for a moment.\nThe lone attacker stays alert for rebounds and can play as a pivot.\nKnow when you’re in a shooting position; don’t shoot from bad angles.\nYour first thought: shoot, move to make a shot, or pass to make a shot.\nKnow where the goal is and you hit the target more often.\nMove before the pass to make the passing lane clear.\nBe patient and wait for the high-percentage chance.',
    prog: 'When a pivot receives, the passer can join in the attacking half. Lengthen the area by moving the goal back to halfway. One player can enter the attacking half to make 2v3. Widen the area: attackers can use the wide channels unopposed for four seconds and shoot from there.', reg: '',
    src: src('dell', 'https://www.fifatrainingcentre.com/en/practice/futsal/block-1/shooting-in-tight-spaces.php'),
    items: () => [{ id: id(), kind: 'fgoal', x: 5, y: 0 }, { id: id(), kind: 'fgoal', x: 5, y: 15 }, ...hline(7.5, 0, 10), P('gk', 5, 0.9), P('gk', 5, 14.1), ...[[2.5, 10], [7.5, 10.5], [5, 12.5]].map(([x, y]) => P('att', x, y)), P('def', 5, 10), P('att', 5, 4), ...[[3, 3], [7, 3.5], [5, 5.5]].map(([x, y]) => P('def', x, y)), ball(3.2, 10.6)]
  },

  // ===== Offensive principles =====
  {
    id: 'fz-pob', name: 'Playing out from the back through the thirds', themes: ['fbuild', 'fprogress'], pops: ['pen', 'sup'],
    type: 'Phase of play', preset: 'full', w: 20, h: 40, players: 12,
    objective: 'Take the ball out from the keeper and through all three thirds, as fast as the defence allows.',
    org: 'Full pitch in thirds. 5v5 plus goalkeepers: 2v1 in our third, 2v2 in the middle, 1v2 in theirs.',
    how: 'The keeper starts. Both players in our third must touch the ball before it goes into the middle third, and the one who plays it forward can join the middle (3v2). When the ball reaches the attacking third, only one defender from the middle may drop in (4v3). The ball must pass through all three thirds before a goal counts.',
    points: 'Look after the ball so you can take it through the thirds.\nForward passes first, to get through them quickly.\nMake passing lanes so the ball carrier has options.\nBe patient and make space rather than forcing it.\nTalk with gestures and body shape.\nUse feints to open space to receive.\nHigh tempo, lots of movement and support; move the ball quickly to pull them out of shape.',
    prog: 'Limit how many defenders can stay in their own half (4v3 for the attack). Then let them all defend their half (4v4).', reg: '',
    src: src('dell', 'https://www.fifatrainingcentre.com/en/practice/futsal/block-2/playing-out-from-the-back-1.php'),
    items: () => [...hline(13.3), ...hline(26.7), gkTop(), gkBot(), P('att', 5, 33), P('att', 15, 33), P('def', 10, 30), P('att', 6, 20), P('att', 14, 21), P('def', 8, 18), P('def', 13, 18), P('att', 10, 7), P('def', 7, 6), P('def', 13, 6), ball(10, 37.3)]
  },
  {
    id: 'fz-out-pressure', name: 'Playing out under pressure (3-1 against a press)', themes: ['fbuild', 'fpivot'], pops: ['pen', 'mob', 'wid'],
    type: 'Phase of play', preset: 'full', w: 20, h: 40, players: 10,
    objective: 'Beat a press from your own goal clearance. Most teams press the clearance, so this is where futsal games are won and lost.',
    org: 'Full pitch. 4v4 plus goalkeepers, both teams in a 3-1 with a pivot: 3v3 in one half and 1v1 in the other.',
    how: 'The keeper must play short to a player in our half. The three in our half need three passes to beat the press before the ball can go into the pivot in their half. If we lose it, their keeper restarts.',
    points: 'The pivot reads where space will open and moves into it to give a passing lane.\nUse the full width of the pitch against the press.\nBlock opponents to free a team-mate and open a passing lane.',
    prog: '', reg: '',
    src: src('pons', 'https://www.fifatrainingcentre.com/en/practice/futsal/block-2/playing-out-from-the-back-under-pressure.php'),
    items: () => [...hline(20), gkTop(), gkBot(), P('att', 10, 31, 'FIX'), P('att', 3, 27, 'WNG'), P('att', 17, 27, 'WNG'), P('def', 10, 27), P('def', 5, 29), P('def', 15, 29), P('att', 10, 10, 'PIV'), P('def', 10, 12), ball(10, 37.3)]
  },
  {
    id: 'fz-pivot-press', name: 'Using the pivot to beat the press', themes: ['fpivot', 'fbuild'], pops: ['pen', 'sup'],
    type: 'Phase of play', preset: 'full', w: 20, h: 40, players: 10,
    objective: 'Beat the first line of their press by playing into the pivot in a 3-1.',
    org: 'Full pitch in thirds. Zone 1: 3v3 plus our keeper. Zone 2: 1v1 (our pivot and a defender). Zone 3: their keeper.',
    how: 'Our keeper can play short to one of the three in zone 1 or straight into the pivot in zone 2. The three try to get the ball into the pivot to move into zone 2. The pivot links play and must combine with team-mates in zone 2 before the ball goes into zone 3; then anyone can score. If we lose it, they attack the other goal.',
    points: 'Open your body to see as much of the pitch as you can, so you can play anywhere.\nKeep opening passing lanes into the next zone.\nFeint to pull opponents away and make space to receive.\nBall retention and the quality of the first touch.\nKeep moving with and without the ball to move defenders around.\nRead when and where to go to receive the pivot’s lay-off.\nFirm, accurate passes.\nThe pivot shields the ball and plays with their back to goal.',
    prog: '', reg: '', sizeNote: NO_SIZE,
    src: src('lopez', 'https://www.fifatrainingcentre.com/en/practice/futsal/block-2/using-the-pivot-to-overcome-the-press.php'),
    items: () => [...hline(13.3), ...hline(26.7), gkTop(), gkBot(), P('att', 10, 31), P('att', 4, 29), P('att', 16, 29), P('def', 10, 28.5), P('def', 6, 31), P('def', 14, 31), P('att', 10, 20, 'PIV'), P('def', 10, 18), ball(10, 37.3)]
  },
  {
    id: 'fz-thirds', name: 'Playing through the thirds (4v3 in the middle)', themes: ['fprogress'], pops: ['pen', 'mob'],
    type: 'Small-sided game', preset: 'full', w: 20, h: 40, players: 12,
    objective: 'From the keeper, get through the thirds as quickly as possible, always looking to play forward.',
    org: 'Full pitch in thirds. 2v2 in each end zone. 1v1 in the middle plus a neutral who plays for the team with the ball.',
    how: 'The keeper plays short to a team-mate in our third. You can get into the middle third by passing or dribbling; once there it is 4v3 for the team with the ball. A team that scores keeps the ball, restarts at that end and attacks the other way.',
    points: 'Feints to fool defenders and open passing lanes.\nKeep opening lanes so team-mates always have options.\nLook, play and move forward every time.\nKeep the ball moving: static play is easy to defend.\nForward passes first; play back only to open space further forward.\nKeep the ball to control the game.',
    prog: 'Neutral one touch. Keepers must release within four seconds. Neutral unlimited, others in the middle one touch. Middle players can swap with team-mates from other zones. Middle players unlimited touches.', reg: '', sizeNote: NO_SIZE,
    src: src('dell', 'https://www.fifatrainingcentre.com/en/practice/futsal/block-2/playing-through-the-thirds.php'),
    items: () => [...hline(13.3), ...hline(26.7), gkTop(), gkBot(), P('att', 5, 32), P('att', 15, 32), P('def', 7, 30), P('def', 13, 30), P('att', 7, 20), P('def', 12, 20), P('neu', 15, 18), P('att', 6, 8), P('att', 14, 8), P('def', 8, 6), P('def', 12, 6), ball(10, 37.3)]
  },
  {
    id: 'fz-width', name: 'Using width to create space', themes: ['fwidth'], pops: ['wid', 'mob'],
    type: 'Small-sided game', preset: 'full', w: 20, h: 40, players: 11,
    objective: 'Use the wide channels, overlaps and wingers cutting in to make space.',
    org: 'Full pitch in three lengthways channels: 5 m, 10 m and 5 m wide. In each wide channel a 1v1 in each half. In the middle a 1v1 plus a joker who plays for the attack.',
    how: 'Our keeper starts. Everyone stays in their channel.',
    points: 'Let them play freely once they understand it.\nUse the keepers as neutrals so they practise the power play and playing as a fly keeper.\nThink about how where you stand helps the attack.\nKeep the ball to move forward.\nOverlap in the wide channels; wingers cut inside.\nWithout the ball, think how your movement and body angle affect the ball carrier.\nHigh tempo and constant movement get you through the thirds.\nOnce a wide player is engaged, attack at pace.',
    prog: 'Players can swap channels with team-mates in the same half. Wide players can swap with team-mates in the other half. Defenders follow whoever swaps. A match with never more than 5v5 plus one neutral in one half.', reg: '',
    src: src('dell', 'https://www.fifatrainingcentre.com/en/practice/futsal/block-2/using-width-to-create-space-in-attack.php'),
    items: () => [...vline(5, 0, 40), ...vline(15, 0, 40), gkTop(), gkBot(), P('att', 2.5, 28), P('def', 2.5, 25), P('att', 17.5, 28), P('def', 17.5, 25), P('att', 2.5, 12), P('def', 2.5, 9), P('att', 17.5, 12), P('def', 17.5, 9), P('att', 10, 20), P('def', 10, 17), P('neu', 10, 26), ball(10, 37.3)]
  },
  {
    id: 'fz-directional', name: 'Passing and directional play (from a kick-in)', themes: ['fprogress', 'fwidth'], pops: ['wid', 'sup'],
    type: 'Small-sided game', preset: 'full', w: 20, h: 40, players: 11,
    objective: 'Move the ball with purpose through the zones, with width and depth.',
    org: 'Full pitch in three zones; the middle is 10 m long. A 2v2 plus keepers in each end zone; in the middle a 1v1 plus a neutral who joins the team with the ball.',
    how: 'Play starts and restarts with a kick-in from the touchline in the middle zone, only after the ball has gone out. Only the ball moves between zones; players stay in theirs.',
    points: 'Move away from the ball carrier so you don’t drag defenders towards them.\nGive width and depth to make space.\nLook, play and move forward whenever you can.\nKeep making lanes and runs so the ball moves with purpose.\nQuick, firm passes open gaps and pull defenders out.\nAfter each pass, offer again.\nRotate the neutral often so transitions are quicker.',
    prog: 'One extra player can join the attack in the end zones (3v2).', reg: '',
    src: src('pons', 'https://www.fifatrainingcentre.com/en/practice/futsal/block-2/passing-and-directional-play.php'),
    items: () => [...hline(15), ...hline(25), gkTop(), gkBot(), P('att', 6, 31), P('att', 14, 31), P('def', 8, 29), P('def', 12, 29), P('att', 8, 20), P('def', 11, 20), P('neu', 0.4, 20), ball(0.6, 21.2), P('att', 6, 9), P('att', 14, 9), P('def', 8, 7), P('def', 12, 7)]
  },
  {
    id: 'fz-final', name: 'Creating chances in the final third', themes: ['fattack', 'fpivot', 'ffinish'], pops: ['pen', 'mob', 'cre'],
    type: 'Phase of play', preset: 'full', w: 20, h: 40, players: 10,
    objective: 'Keep the ball in their half and make clear chances against a defence that gets more compact as you get closer.',
    org: 'Full pitch in quarters (zones 1 to 4, zone 4 nearest their goal). Zone 1 stays empty until they win the ball and attack. A 2v2 in zone 3 and a 2v2 in zone 4.',
    how: 'Our keeper plays to a team-mate in zone 3. When the ball goes into zone 4, any of our players in zone 3 can follow. If we lose it, or after a shot or save, they become the attacking team, but can’t shoot until their keeper is set and play has reached our half.',
    points: 'Move off the ball to drag defenders out of position.\nKeep making space away from the ball to open passing lanes.\nForce 1v1s that take a defender out of the game.\nUse the pivot to get into the next zone; be patient so the pivot has better options.\nAttack the far post and overlap wide, so play can switch quickly once the pivot has it.\nRisk the penetrating pass when the reward is high and the cost low.\nA fly keeper stays switched on, ready to make the overload.',
    prog: 'Fly keeper: our keeper joins the attack to make an overload.', reg: '', sizeNote: NO_SIZE,
    src: src('lopez', 'https://www.fifatrainingcentre.com/en/practice/futsal/block-2/creating-chances-in-the-final-third.php'),
    items: () => [...hline(10), ...hline(20), ...hline(30), gkTop(), gkBot(), P('att', 6, 16), P('att', 14, 16), P('def', 8, 14), P('def', 12, 14), P('att', 6, 6), P('att', 14, 7), P('def', 8, 5), P('def', 12, 5), ball(6.7, 16.6)]
  },
  {
    id: 'fz-parallel', name: 'Breaking down a low block: parallel movements', themes: ['fattack', 'fsystems'], pops: ['mob', 'pen', 'wid'],
    type: 'Phase of play', preset: 'full', w: 20, h: 40, players: 14,
    objective: 'Attack a low block, where there is least space, using parallel runs to make room and clear chances.',
    org: 'Full pitch in three zones; both end zones 10 m long. Three teams of four, one in each zone. A keeper in each goal.',
    how: 'The team in the middle starts with the ball. The end-zone teams can only defend inside their own zone. If an attack breaks down or the ball is lost, the defending team attacks the goal at the other end. A team that scores keeps the ball and attacks the other goal.',
    points: 'If the ball carrier isn’t pressed, offer longer options to stretch them and open the pitch.\nBody open, eyes on the ball.\nKeep making lanes so the ball carrier always has several options.\nKeep the ball to test the defenders’ concentration.\nMovement off the ball pulls the defence apart.\nShot or keep it? Be patient and wait for the better chance.\nFirm, quick passes open gaps in the line.\nSwitch quickly, rotate, and draw defenders out of shape.\nDon’t give the ball away cheaply: only take the risk when the chance of scoring beats the risk of conceding.',
    prog: '', reg: '',
    src: src('lopez', 'https://www.fifatrainingcentre.com/en/practice/futsal/block-2/building-an-attack.php'),
    items: () => [...hline(10), ...hline(30), gkTop(), gkBot(), ...[[5, 20], [15, 20], [10, 16], [10, 24]].map(([x, y]) => P('att', x, y)), ...[[6, 7], [14, 7], [10, 4.5], [10, 8.5]].map(([x, y]) => P('def', x, y)), ...[[6, 33], [14, 33], [10, 35.5], [10, 31.5]].map(([x, y]) => P('neu', x, y)), ball(10, 17)]
  },

  // ===== Systems of play =====
  {
    id: 'fz-31-pivot', name: '3-1: the role of the pivot', themes: ['fpivot', 'fsystems'], pops: ['sup', 'pen'],
    type: 'Phase of play', preset: 'full', w: 20, h: 40, players: 10,
    objective: 'In a 3-1 the pivot gives the attack its depth; everyone learns how to play with one.',
    org: 'Full pitch, keepers in both goals. Each half in thirds; cones mark the two thirds nearest halfway. A 3v3 in those two thirds of one half, with our pivot in the last third (4v3). Their pivot waits in the last third of the other half.',
    how: 'Their keeper throws the ball to one of our players in the two-thirds area. We try to find our pivot, who holds it up and combines or turns to shoot. If they win it, play moves to the other half and the roles swap.',
    points: 'The pivot sets their body: side-on to hold and turn to shoot, open to hold and lay off.\nOur deepest player in possession adjusts to cover the counter.\nAfter receiving, the pivot keeps the ball and slows the play.\nIf the pivot drops short, someone fills the pivot position.',
    prog: 'A defender joins the pivot in the last third (4v4 in one half). The pivot can leave the last third. After the attack ends, play on into an end-to-end game.', reg: '',
    src: src('dell', 'https://www.fifatrainingcentre.com/en/practice/futsal/block-5/3-1-system-role-of-the-pivot.php'),
    items: () => [...hline(6.7), ...hline(13.3, 0, 20), gkTop(), gkBot(), P('att', 10, 4, 'PIV'), P('att', 10, 17, 'FIX'), P('att', 3.5, 11), P('att', 16.5, 11), P('def', 10, 15), P('def', 5, 10), P('def', 15, 10), P('def', 10, 36, 'PIV'), ball(10, 17.8)]
  },
  {
    id: 'fz-40', name: '4-0: creating space in behind', themes: ['fsystems', 'fattack'], pops: ['mob', 'sup'],
    type: 'Small-sided game', preset: 'custom', w: 20, h: 28, players: 8,
    objective: 'The 4-0’s attacking movements that create and use the space behind their defence.',
    org: '28 x 20 m with a goal on the edge of the penalty area at each end, keepers in both. 3v3.',
    how: 'A keeper plays out to a team-mate on one flank, then free play. The team without the ball marks player-to-player.',
    points: 'Support players move to receive a parallel pass.\nSupport players move to receive a diagonal pass.\nSupport players form a triangle around the ball.\nDon’t run into a space a team-mate is already in.',
    prog: 'Whole pitch with an extra player on each touchline for both teams; the extra player can join, so receiving in front of halfway gives a 4v3. Then back to the small area, 4v4, and the defending team can only defend in its own half: use every movement from the first two parts.', reg: '',
    src: src('lopez', 'https://www.fifatrainingcentre.com/en/practice/futsal/block-5/4-0-system-creating-space-in-behind.php'),
    items: () => [{ id: id(), kind: 'fgoal', x: 10, y: 0 }, { id: id(), kind: 'fgoal', x: 10, y: 28 }, P('gk', 10, 0.9), P('gk', 10, 27.1), P('att', 3, 18), P('att', 10, 20), P('att', 17, 18), P('def', 4, 16), P('def', 10, 18), P('def', 16, 16), ball(3.6, 18.6)]
  },
  {
    id: 'fz-13', name: '1-3: space and verticality', themes: ['fsystems', 'fwidth'], pops: ['pen', 'wid'],
    type: 'Phase of play', preset: 'full', w: 20, h: 40, players: 8,
    objective: 'Win a 1v1 deep in your own half to create an overload in the other half.',
    org: 'Full pitch, keepers in both goals. Four attackers against two defenders. Two balls side by side in the attacking team’s own half.',
    how: 'Our player in the 1v1 picks which ball to attack with and dribbles past the defender, who is unopposed. That defender then lofts the other ball to our keeper and tracks back into their own half. Our attackers combine in the attacking half to finish; the two furthest forward have one touch.',
    points: 'Use the full width of the pitch to make defending hard.\nAttackers stay in the attacking half.',
    prog: 'Two defenders come on (4v4). The keeper starts play by passing to the 1v1 player or to a team-mate in the attacking half.', reg: '', sizeNote: 'The source shows the ball positions in a graphic; ours is an approximation.',
    src: src('braz', 'https://www.fifatrainingcentre.com/en/practice/futsal/block-5/1-3-system-space-and-verticality.php'),
    items: () => [...hline(20), gkTop(), gkBot(), P('att', 10, 30), P('def', 10, 27), ball(9, 31), ball(11, 31), P('att', 3, 12), P('att', 17, 12), P('att', 10, 7), P('def', 10, 12)]
  },
  {
    id: 'fz-22', name: '2-2: winning 1v1s', themes: ['fsystems', 'fwidth'], pops: ['cre', 'wid'],
    type: 'Phase of play', preset: 'half', w: 20, h: 20, players: 10,
    objective: 'The 2-2 gives width and depth. Not common, but useful against a tight defence.',
    org: 'Half a pitch, split in half again, with a goal and keeper at each end. 4 attackers v 4 defenders: two attackers in each half. Two defenders in the attackers’ own half; the other two wait off the pitch by their goal.',
    how: 'Our keeper plays out to a team-mate in our half. Once we get into the attacking half, one attacker and both defenders can move up into it. We can only shoot from inside the attacking half. When we lose it or shoot, roles swap: two attackers leave and two of the defending team come on as attackers (4v2).',
    points: 'Use the full width and depth of the area to get the most from the 2-2.',
    prog: 'A 4v4 with a 2v2 in the attacking half.', reg: '',
    src: src('lopez', 'https://www.fifatrainingcentre.com/en/practice/futsal/block-5/2-2-system-1v1-situations.php'),
    items: () => [{ id: id(), kind: 'fgoal', x: 10, y: 20 }, P('gk', 10, 1.3), P('gk', 10, 19.1), ...hline(10), P('att', 5, 15), P('att', 15, 15), P('def', 6, 13), P('def', 14, 13), P('att', 5, 5), P('att', 15, 5), ball(5.8, 15.6)]
  },

  // ===== Defensive principles =====
  {
    id: 'fz-mid', name: 'Defending in a mid-block (player-to-player press)', themes: ['fmid'], pops: ['del', 'cov', 'com'],
    type: 'Phase of play', preset: 'full', w: 20, h: 40, players: 10,
    objective: 'Press as a team from a mid-block, which FIFA calls the most common defensive system in futsal: the ball stays far enough from goal and there is little space behind the last line.',
    org: 'Full pitch in quarters. 5v5, attack v defence.',
    how: 'Their keeper starts with the ball. Two of their players start unopposed in the build-up zone; the other two go anywhere. We are limited to the two middle quarters and can drop back only once they get the ball into our half. They try to get through each zone; we stop them with a player-to-player press. If we win it, roles swap and play restarts at the other end.',
    points: 'Press the ball carrier in wide areas.\nRead the direction of play to take the right position.\nPress the receiver as the pass travels.',
    prog: 'When we win it, we attack their goal.', reg: '',
    src: src('lopez', 'https://www.fifatrainingcentre.com/en/practice/futsal/block-3/defending-in-a-mid-block.php'),
    items: () => [...hline(10), ...hline(20), ...hline(30), gkTop(), gkBot(), P('def', 5, 4), P('def', 15, 4), P('def', 10, 14), P('def', 4, 25), ...[[6, 13], [14, 13], [10, 18], [5, 27]].map(([x, y]) => P('att', x, y)), ball(10, 1.9)]
  },
  {
    id: 'fz-high', name: 'Full-pitch press when outnumbered', themes: ['fhigh'], pops: ['del', 'cov', 'bal'],
    type: 'Phase of play', preset: 'full', w: 20, h: 40, players: 15,
    objective: 'A full-pitch press puts them under pressure high up, but leaves gaps behind that you cover with rotations. Learn when to press to dictate play even with fewer players.',
    org: 'Full pitch. Three teams of five (four outfield and a keeper). Two teams play attack v defence; the third waits. The attacking team sets up in a 4-0. One defender must always stay in their own half.',
    how: 'Their keeper starts. They try to use the extra player to get forward and score; we try to stop the overloads. Past halfway they may dribble but not pass. Ball out: the team without the ball goes off and the third team comes on. Goal: the scoring team goes off and the third team comes on.',
    points: 'Press harder when there is a good chance to win it.\nDecide where and when to switch to player-to-player.\nWhen you engage, stay balanced and stop at the right distance.\nRaise the intensity at the key moments.\nNear your own goal, cut the risk of mistakes when you press.',
    prog: 'The central defender who starts the move must run up the pitch after their pass. The last defender starts on the edge of the centre circle in their own half and, after two passes, can press anywhere.', reg: '',
    src: src('braz', 'https://www.fifatrainingcentre.com/en/practice/futsal/block-3/press-with-a-numerical-disadvantage.php'),
    items: () => [...hline(20), gkTop(), gkBot(), ...[[3, 8], [8, 6], [12, 6], [17, 8]].map(([x, y]) => P('att', x, y)), P('def', 6, 7), P('def', 12, 8.5), P('def', 15, 11), P('def', 10, 24), ball(10, 1.9)]
  },
  {
    id: 'fz-diamond', name: 'Diamond (1-2-1) in a low block', themes: ['flow', 'fpk'], pops: ['com', 'cov', 'del'],
    type: 'Phase of play', preset: 'full', w: 20, h: 40, players: 10,
    objective: 'A low block has four defensive lines. Frustrate them into mistakes: keep the ball far from goal and stop passes through the lines.',
    org: 'Full pitch. 4v4 attack v defence in one half; the defending team in a 1-2-1 diamond. A keeper in each goal.',
    how: 'The attacker nearest their own goal starts with the ball. They try to get forward and score; we try to stop a shot. After a goal or a turnover they retreat to their half, the roles swap and play moves to the other half.',
    points: 'Force them wide and away from goal.\nPress the receiver straight away so they can’t scan.\nDon’t back off towards your goal when they dribble.\nRead their movement so you aren’t pinned and taken out of the play.',
    prog: '', reg: '',
    src: src('dell', 'https://www.fifatrainingcentre.com/en/practice/futsal/block-3/defensive-low-block.php'),
    items: () => [...hline(20), gkTop(), gkBot(), P('def', 10, 19, '1'), P('def', 5, 14, '2'), P('def', 15, 14, '2'), P('def', 10, 9, '1'), P('att', 10, 23), P('att', 3, 15), P('att', 17, 15), P('att', 10, 6), ball(10, 23.8)]
  },
  {
    id: 'fz-lowpress', name: 'Low-block press (player-to-player)', themes: ['flow', 'fmid'], pops: ['del', 'com'],
    type: 'Phase of play', preset: 'full', w: 20, h: 40, players: 10,
    objective: 'Press from a low block to win the ball back, disrupting them rather than waiting for mistakes. Player-to-player marking.',
    org: 'Full pitch. 4v4 attack v defence in one half. A keeper in each goal.',
    how: 'Our keeper plays a goal clearance to their keeper, who comes up towards halfway and plays to one of two wide players. That pass triggers our press. If we win it, we give it to their keeper and the roles swap. After a save or a goal, they retreat and we attack the other goal; no counter-attacks.',
    points: 'Press harder when they play it wide.\nLow centre of gravity when you engage.\nAgainst a wide ball carrier, get as close as you can so they can’t scan.\nIf they dribble, track them with side steps.',
    prog: '', reg: '',
    src: src('pons', 'https://www.fifatrainingcentre.com/en/practice/futsal/block-3/low-block-press.php'),
    items: () => [...hline(20), gkTop(), gkBot(), P('gk', 10, 21.5), P('att', 2.5, 14), P('att', 17.5, 14), P('att', 7, 7), P('att', 13, 7), P('def', 4, 12), P('def', 16, 12), P('def', 8, 9), P('def', 12, 9), ball(10, 22.3)]
  },

  // ===== Transitions =====
  {
    id: 'fz-waves', name: 'Progressive attacking waves (1v1 to 4v4)', themes: ['fcounter'], pops: ['pen', 'sup'],
    type: 'Small-sided game', preset: 'full', w: 20, h: 40, players: 10,
    objective: 'Attacking transitions are the most direct way to create chances in futsal, so they need a big place in training.',
    org: 'Full pitch, a keeper in each goal. Two teams of four, one behind each goal.',
    how: 'A keeper throws to an attacker, who tries to score at the other end. Whatever happens, that player stays on as a defender and two from the other team come on: 2v1 the other way. Then another joins for a 2v2 and the direction switches, then 3v2, 3v3, 3v4, and finally 4v4 end to end. Then start again.',
    points: 'Without the ball, give the ball carrier good passing lanes.\nWith it, protect it.\nOpen the pitch by playing wide.\nKnow when to speed the counter up and when to slow it down.\nSize the area to the players’ age and ability.',
    prog: '', reg: '',
    src: src('dell', 'https://www.fifatrainingcentre.com/en/practice/futsal/block-4/progressive-attacking-waves.php'),
    items: () => [gkTop(), gkBot(), P('att', 10, 26), ball(10.6, 26.6), P('att', 3, 39), P('att', 5, 39), P('att', 15, 39), P('att', 17, 39), P('def', 3, 1), P('def', 5, 1), P('def', 15, 1), P('def', 17, 1)]
  },
  {
    id: 'fz-counter-speed', name: 'Counter-attacking with speed (2v1, 3v1)', themes: ['fcounter'], pops: ['pen'],
    type: 'Small-sided game', preset: 'full', w: 20, h: 40, players: 10,
    objective: 'Speed decides counter-attacks: in what you do and in how fast you decide.',
    org: 'Three quarters of the pitch with a goal and keeper at each end. A defender in each half. A player at each end of the halfway line. Everyone else in two groups behind the goals.',
    how: 'A keeper throws to one of the halfway players, who picks a goal to attack; the player at the other end of halfway joins them (2v1). Afterwards the attackers wait behind the goal they attacked. Two new attackers come from behind that goal and, with the defender from the last attack, go the other way: 3v1. The two original defenders go to the ends of halfway and the two who came on become the defenders. The keepers take turns to start.',
    points: 'Keepers start the counter as quickly as possible.\nThe ball carrier attacks down the middle to engage the defender.\nPlay forward, and take your first touch forward every time.',
    prog: 'Start the counter with a player dribbling out from behind the goal instead of a keeper’s throw.', reg: '',
    src: src('pons', 'https://www.fifatrainingcentre.com/en/practice/futsal/block-4/counter-attacking-with-speed.php'),
    items: () => [gkTop(), gkBot(), P('def', 10, 11), P('def', 10, 29), P('att', 0.6, 20), P('att', 19.4, 20), P('att', 4, 1), P('att', 16, 1), P('att', 4, 39), P('att', 16, 39), ball(10, 37.7)]
  },
  {
    id: 'fz-overloads', name: 'Exploiting overloads on the counter', themes: ['fcounter'], pops: ['pen', 'sup', 'wid'],
    type: 'Phase of play', preset: 'full', w: 20, h: 40, players: 12,
    objective: 'On a small pitch, make the extra player quickly and use it to score.',
    org: 'Full pitch in thirds, a keeper in each goal. Two attackers in the middle third. Three defenders and one attacker in each end third.',
    how: 'The two in the middle pass diagonally between them, pick a goal, and try to link with the attacker in that end third. If they do, they can go into that zone (3v3).',
    points: 'The middle pair stand diagonal to each other so they can see team-mates moving in both end zones.\nEnd-zone attackers give depth and width so the first touch goes forward, not back towards team-mates.',
    prog: 'Once the ball goes into an end zone, the attacker from the other end zone can join (4v3). If the defenders win it, they can counter.', reg: '', sizeNote: NO_SIZE,
    src: src('dell', 'https://www.fifatrainingcentre.com/en/practice/futsal/block-4/exploiting-overloads-on-the-counter-attack.php'),
    items: () => [...hline(13.3), ...hline(26.7), gkTop(), gkBot(), P('att', 7, 18), P('att', 13, 22), P('att', 10, 7), P('def', 5, 9), P('def', 10, 10.5), P('def', 15, 9), P('att', 10, 33), P('def', 5, 31), P('def', 10, 29.5), P('def', 15, 31), ball(7.6, 18.6)]
  },
  {
    id: 'fz-ddd', name: 'Delay, dictate and deny the counter', themes: ['frecover'], pops: ['del', 'cov', 'bal'],
    type: 'Small-sided game', preset: 'full', w: 20, h: 40, players: 11,
    objective: 'Counters are a big source of goals in futsal, so learn to defend them: delay, dictate (or deflect) and deny.',
    org: 'Three quarters of the pitch with a goal on each 6 m mark and a keeper in each. Three teams of three. A 3v3 plus a defensive joker (4v3 to the defence). The third team waits on halfway: two at one end, one at the other.',
    how: 'A keeper passes to one of the players on halfway; their team-mates join them to attack the far goal. When the attack ends, the defenders go to halfway and become the next attackers, and the team that waited defends.',
    points: 'Delay their passes to slow the counter.\nPress the ball carrier all the time, with team-mates covering.\nThe joker tries to dictate which side the keeper throws to, to suit the team’s defensive shape.',
    prog: '', reg: '',
    src: src('dell', 'https://www.fifatrainingcentre.com/en/practice/futsal/block-4/delay-dictate-and-deny-the-opposition.php'),
    items: () => [{ id: id(), kind: 'fgoal', x: 10, y: 6 }, { id: id(), kind: 'fgoal', x: 10, y: 34 }, P('gk', 10, 6.8), P('gk', 10, 33.2), P('att', 0.6, 20), P('att', 0.6, 22), P('att', 19.4, 20), P('def', 8, 14), P('def', 12, 14), P('def', 10, 11), P('neu', 10, 17)]
  },
  {
    id: 'fz-outnumbered', name: 'Defending the counter outnumbered', themes: ['frecover'], pops: ['del', 'cov', 'com'],
    type: 'Small-sided game', preset: 'full', w: 20, h: 40, players: 10,
    objective: 'Defend when outnumbered. With the size of the pitch and the way the keeper plays, being outnumbered doesn’t have to mean conceding.',
    org: 'Full pitch, a keeper in each goal. Two teams, one behind each goal.',
    how: 'A keeper throws to an attacker, who tries to score at the other end. That player stays on to defend; two of the other team come on for a 2v1 the other way. Then 3v2, then 4v3, switching direction each time. After the 4v3, start again with the other keeper.',
    points: 'Defending 3 against 4, move together in a triangle.\nWhen outnumbered, defend zonally and read where the attack is going.',
    prog: '', reg: '',
    src: src('lopez', 'https://www.fifatrainingcentre.com/en/practice/futsal/block-4/defending-the-counter-outnumbered.php'),
    items: () => [gkTop(), gkBot(), P('def', 10, 14), P('def', 6, 9), P('def', 14, 9), P('att', 4, 22), P('att', 10, 20), P('att', 16, 22), P('att', 10, 26), ball(10.6, 20.6)]
  },
  {
    id: 'fz-hst', name: 'High-speed transitions (4v2 in each half)', themes: ['fcpress', 'fcounter'], pops: ['del', 'sup'],
    type: 'Small-sided game', preset: 'custom', w: 20, h: 30, players: 8,
    objective: 'Switch from attack to defence and back again, fast. Goals come in transition on a futsal pitch, so defenders need the fitness to stop the counter.',
    org: 'A 20 x 30 m area across halfway. Two teams of four (blues and oranges), one in each half. Two oranges start in the blues’ half.',
    how: 'The four blues play keep-ball against the two orange pressers; every ten passes is a point. If an orange touches the ball or a blue puts it out, the coach feeds a new ball to an orange in the oranges’ half: the two pressers go back to keep the ball there, and two blues go over to press.',
    points: 'Press together and at high intensity.\nWith the ball: two touches, make angles, move to receive, and weigh up each pass.\nRecover quickly between transitions.',
    prog: '', reg: '',
    src: src('phillips', 'https://www.fifatrainingcentre.com/en/practice/futsal/fitness/high-speed-transitions.php'),
    items: () => [...hline(15), ...[[3, 3], [17, 3], [3, 12], [17, 12]].map(([x, y]) => P('att', x, y)), P('def', 8, 7), P('def', 12, 8), P('def', 6, 22), P('def', 14, 24), ball(3.8, 3.6)]
  },
  {
    id: 'fz-4v2-6v4', name: 'Transition and pressing: 4v2 to 6v4', themes: ['fcpress'], pops: ['del', 'com', 'sup'],
    type: 'Small-sided game', preset: 'custom', w: 20, h: 30, players: 10,
    objective: 'After a transition the defending team must press as a unit.',
    org: '30 x 20 m with a 5 x 5 m square in the middle. Six oranges and four blues: a 4v2 to the blues in the square, and an orange in each corner of the area.',
    how: 'The coach plays to a blue. The blues keep it in the square; the two oranges try to win it. If they do, they pass to an orange outside the square and everyone leaves the square: 6v4, and the blues have 30 seconds to win it back. If they don’t, the coach stops play and restarts. If an orange kicks it out of the area, restart.',
    points: 'After winning it, make the first pass secure so the next attack can start.\nWith the ball, make clear passing lanes so the carrier has as many options as possible.',
    prog: 'For intensity, set ten passes as a target for each team: the blues in the square, the oranges outside it.', reg: '',
    src: src('phillips', 'https://www.fifatrainingcentre.com/en/practice/futsal/fitness/transition-and-pressing-from-4v2-to-4v6.php'),
    items: () => [zone(10, 15, 5, 5), ...[[8.5, 13.5], [11.5, 13.5], [8.5, 16.5], [11.5, 16.5]].map(([x, y]) => P('def', x, y)), P('att', 10, 14.4), P('att', 10, 15.8), ...[[1, 1], [19, 1], [1, 29], [19, 29]].map(([x, y]) => P('att', x, y)), ball(8.9, 13)]
  },

  // ===== Power play =====
  {
    id: 'fz-pp', name: 'Power play: 5 v 4 with a fly keeper', themes: ['fpp', 'fpk'], pops: ['pen', 'wid', 'sup'],
    type: 'Phase of play', preset: 'full', w: 20, h: 40, players: 10,
    objective: 'The power play makes a 5v4: use the extra player. The four defending practise against it too.',
    org: 'A little more than half the pitch, a goal at each end. 4v4 plus keepers; the attacking keeper plays as the fly keeper.',
    how: 'The fly keeper starts. The attacking team builds and tries to finish. Play only restarts when the ball goes out.',
    points: 'Look for the 2v1s.\nBe positive and make the most of the extra player.\nMake the extra player count in central areas to unsettle them.\nHead up, so you always know where their defence is and see the gaps.\nOpen the pitch so defenders can’t easily cover each other.\nMove the ball quickly so they can’t trap you against the touchline.\nIf they mark player-to-player, the keeper can carry the ball to pull a defender out before passing.\nBe patient; pick the moment to pass or shoot.\nVary the tempo: know when to speed up and when to slow down.',
    prog: 'Use an outfield player as the fifth attacker instead of the keeper.', reg: '', sizeNote: 'The source says a little more than half the pitch; the diagram shows the attacking end.',
    src: src('braz', 'https://www.fifatrainingcentre.com/en/practice/futsal/block-2/power-play.php'),
    items: () => [gkTop(), P('gk', 10, 21, 'GK'), P('att', 3.5, 15), P('att', 16.5, 15), P('att', 6, 7), P('att', 14, 7), P('def', 10, 13.5), P('def', 5.5, 10), P('def', 14.5, 10), P('def', 10, 6.5), ball(10, 21.8)]
  }
]).map(t => ({ ...t, sport: 'futsal' }));

/* ---------- Sessions: FIFA Training Centre futsal blocks, in FIFA's own order ---------- */
export const SESSION_TEMPLATES = [
  { id: 'fs-out', name: 'Playing out from the keeper against a press', themes: ['fbuild', 'fpivot'], parts: ['fz-control', 'fz-pob', 'fz-pivot-press', 'fz-out-pressure'],
    why: 'Control and first touch, then through the thirds from the keeper, then into the pivot to beat the first line, then a 3-1 against a real press.', src: 'José Venancio López (Spain); Graeme Dell; Clàudia Pons (Spain women)' },
  { id: 'fs-forward', name: 'Playing forward through the thirds', themes: ['fprogress'], parts: ['fz-progress-pass', 'fz-run', 'fz-thirds', 'fz-directional'],
    why: 'Passing forward with the extra player, running with the ball, then the whole pitch with a 4v3 in the middle and play from kick-ins.', src: 'Graeme Dell; Clàudia Pons (Spain women)' },
  { id: 'fs-pivot', name: 'Playing with the pivot', themes: ['fpivot', 'fsystems'], parts: ['fz-progress-pass', 'fz-pivot-press', 'fz-31-pivot', 'fz-final'],
    why: 'Find the pivot, use the pivot to beat the press, the pivot’s role in a 3-1, then chances in the final third.', src: 'Graeme Dell; José Venancio López (Spain)' },
  { id: 'fs-lowblock', name: 'Breaking down an organised defence', themes: ['fattack', 'ffinish'], parts: ['fz-keep', 'fz-parallel', 'fz-final', 'fz-shoot-tight'],
    why: 'Keep the ball, then parallel movements against a low block, then creating clear chances, then shooting in tight spaces.', src: 'Graeme Dell; José Venancio López (Spain)' },
  { id: 'fs-systems', name: 'Systems of play: 3-1, 4-0, 1-3, 2-2', themes: ['fsystems'], parts: ['fz-31-pivot', 'fz-40', 'fz-13', 'fz-22'],
    why: 'FIFA’s systems block: the pivot in a 3-1, space in behind in a 4-0, a 1v1 that sets up a 1-3, and 1v1s in a 2-2.', src: 'Graeme Dell; José Venancio López (Spain); Jorge Braz (Portugal)' },
  { id: 'fs-width', name: 'Width, overlaps and 1v1s', themes: ['fwidth'], parts: ['fz-run', 'fz-width', 'fz-22'],
    why: 'Run with the ball, use the wide channels and overlaps, then win the 1v1s a 2-2 creates.', src: 'Graeme Dell; José Venancio López (Spain)' },
  { id: 'fs-defend', name: 'Defending: mid-block, low block and the diamond', themes: ['fmid', 'flow'], parts: ['fz-mid', 'fz-lowpress', 'fz-diamond'],
    why: 'FIFA’s defensive block: the mid-block press, pressing from a low block, then the 1-2-1 diamond.', src: 'José Venancio López (Spain); Clàudia Pons (Spain women); Graeme Dell' },
  { id: 'fs-high', name: 'Full-pitch press', themes: ['fhigh', 'fcpress'], parts: ['fz-4v2-6v4', 'fz-hst', 'fz-high'],
    why: 'Press as a unit after a transition, press at high intensity, then a full-pitch press even when outnumbered.', src: 'Gary Phillips; Jorge Braz (Portugal)' },
  { id: 'fs-counter', name: 'Counter-attacking', themes: ['fcounter'], parts: ['fz-counter-speed', 'fz-overloads', 'fz-waves'],
    why: 'Speed of the 2v1 and 3v1, then making and using the overload, then waves that build to 4v4.', src: 'Clàudia Pons (Spain women); Graeme Dell' },
  { id: 'fs-recover', name: 'Defending the counter', themes: ['frecover', 'fcpress'], parts: ['fz-hst', 'fz-ddd', 'fz-outnumbered'],
    why: 'React to losing it, then delay, dictate and deny, then defend outnumbered.', src: 'Gary Phillips; Graeme Dell; José Venancio López (Spain)' },
  { id: 'fs-kickins', name: 'Kick-ins and corners', themes: ['fspa', 'fspd'], parts: ['fz-sp-quick', 'fz-ki-1', 'fz-ki-2', 'fz-co-1', 'fz-sp-real'],
    why: 'Quick restarts first, then two kick-in routines and a corner rehearsed against a live defence, then a game where every restart is a set play.', src: 'FIFA Futsal Coaching Manual; UEFA Futsal Coaching Manual' },
  { id: 'fs-freekicks', name: 'Free kicks and corners against changing marking', themes: ['fspa', 'fspd'], parts: ['fz-fk-1', 'fz-fk-2', 'fz-co-2', 'fz-sp-3teams', 'fz-sp-call'],
    why: 'Two free-kick routines with blocks, a corner volley, then the same plays against player-to-player, zonal and mixed marking, and finally on the coach’s call.', src: 'FIFA Futsal Coaching Manual; UEFA Futsal Coaching Manual' },
  { id: 'fs-keepers', name: 'Goalkeepers', themes: ['fgk'], parts: ['fz-gk-block', 'fz-gk-wide', 'fz-gk-edge', 'fz-gk-throw'],
    why: 'Blocking close range, shots from wide, the edge of the area from kick-ins, then distribution and 1v1s end to end.', src: 'FIFA Futsal Goalkeeping Coaching Manual (2024)' },
  { id: 'fs-pp', name: 'Power play and defending it', themes: ['fpp', 'fpk'], parts: ['fz-keep', 'fz-final', 'fz-pp', 'fz-diamond'],
    why: 'Keep the ball with an extra player, use the fly keeper in the final third, the full 5 v 4, then the four defending in a diamond.', src: 'Graeme Dell; José Venancio López (Spain); Jorge Braz (Portugal)' }
];

/* ---------- Set-piece routines: the laid-out routines above, ready to copy into a team ---------- */
// Copying one makes the team's own set-piece board (see js/setpieces.js). Jobs are the source's own
// words about what each numbered player does (the "how it works" text above, split by player); where the
// source names no job for a player there is none. roles: a number the source names as a position.
export const SET_PIECES = {
  'fz-ki-1': { short: 'FIFA Futsal Coaching Manual', kind: 'kickin', taker: '4', jobs: { 4: 'Takes the kick-in short to 3, then moves in behind 3.', 3: 'Fakes to shoot and takes an orientated touch forward, then chooses: shoot, or pass to 5.', 5: 'Loses their marker at the far post.', 2: 'Stays back to cover.' } },
  'fz-ki-2': { short: 'FIFA Futsal Coaching Manual', kind: 'kickin', taker: '2', roles: { 5: 'PIV' }, jobs: { 2: 'Takes the kick-in to 3, then makes a diagonal run.', 3: 'Passes to the pivot, then moves into the middle for balance.', 5: 'Pivot: moves from the centre out to the wing to receive, then sets up a shot for 4 or passes to 2.', 4: 'Takes the shot if the pivot sets it up.' } },
  'fz-co-1': { short: 'FIFA Futsal Coaching Manual', kind: 'corner', taker: '5', jobs: { 5: 'Takes the corner, keeping a wide view to see where the defenders are.', 4: 'Moves to receive from the taker, then rolls the ball back with the sole (ideally right-footed).', 3: 'Feints to receive, then moves into the penalty area to take 4’s roll-back and finish.' } },
  'fz-co-2': { short: 'FIFA Futsal Coaching Manual', kind: 'corner', taker: '5', jobs: { 5: 'Takes the corner as a high ball for 2.', 4: 'Blocks their defender just before the corner is taken.', 3: 'Blocks their defender just before the corner is taken.', 2: 'Loses their marker, moving in a semicircle to buy time, then volleys the high ball.' } },
  'fz-fk-1': { short: 'FIFA Futsal Coaching Manual', kind: 'freekick', taker: '', jobs: { 4: 'Blocks the nearest defender in the wall.', 5: 'Moves out to the wing to receive and shoot.', 3: 'Stays in their marker’s peripheral vision.' } },
  'fz-fk-2': { short: 'FIFA Futsal Coaching Manual', kind: 'freekick', taker: '2', jobs: { 2: 'Takes the kick, ideally left-footed.', 4: 'Plays between the wall and the nearest side defender, then curls round for an unchallenged shot.', 3: 'Blocks the furthest defender in the wall.', 5: 'Comes off the post to block the nearest side defender, ready to react if the defender breaks the block.' } },
  'fz-co-brazil': { short: 'FIFA Technical Study Group, World Cup 2024', kind: 'corner', taker: '', jobs: {} }
};
// Practices that train set pieces (the "Training them" list on the Set pieces screen).
export const SET_PIECE_TRAINING = { att: ['fz-sp-quick', 'fz-sp-corner', 'fz-sp-real', 'fz-sp-call'], def: ['fz-sp-3teams', 'fz-sp-corner', 'fz-sp-real'] };

/* ---------- Match day ---------- */
export const LAWS = 'https://the-aiff.com/media/uploads/2025/09/Futsal-Laws-of-the-Game-2025-2026_EN.pdf';   // FIFA Futsal Laws 2025-26
export const MATCH_FIELDS = {
  whatIf: { lab: 'What if…', tab: 'plan', ph: 'Score early, concede early, a player sent off, five fouls before half-time, leading or chasing with five minutes to go: what changes?' },
  units: { lab: 'Role jobs', tab: 'plan', ph: 'Goalkeeper, fix, wings, pivot: one or two jobs each against this opponent' },
  targets: { lab: 'Team targets', tab: 'day', ph: 'In possession, out of possession, and one mental or physical target. Check them at half-time.' },
  timeline: { lab: 'Match day timeline', tab: 'day', ph: 'Arrival, changing room, warm-up, final words, kick-off' },
  staffRoles: { lab: 'Staff roles', tab: 'day', ph: 'Who watches what, who counts fouls and keeps time, who runs the substitutions' },
  halftime: { lab: 'Half-time plan', tab: 'day', ph: 'Who speaks first, how many points, how long' },
  lines: { lab: 'Lines (quads)', tab: 'plan', ph: 'Which players go on together, and roughly how long each line plays. Substitutions are unlimited and rolling.' },
  powerPlay: { lab: 'Our power play', tab: 'plan', ph: 'When we use it (score, time left), who is the fifth player, which shape, and what we do the moment we lose it' },
  vFly: { lab: 'If they use a fly keeper', tab: 'plan', ph: 'Where we engage, which shape, who presses the keeper and on which side' },
  timeouts: { lab: 'Timeouts', tab: 'day', ph: 'One minute per half, asked for when we have the ball; a first-half timeout not used is lost. When we take ours, and the one point we make.' },
  fouls: { lab: 'Fouls', tab: 'day', ph: 'Who counts them. From a team’s sixth accumulated foul in a half, each one gives a free kick with no wall from the 10 m mark (or closer, if the foul was closer): how we defend near that count.' },
  setCalls: { lab: 'Set-play calls', tab: 'plan', ph: 'Kick-ins and corners: the code word for each routine, the taker, and the two or three options it gives' }
};

export const MATCH_TEMPLATES = [
  {
    id: 'fmt-lines', name: 'Playing in lines (quads)', part: 'plan',
    why: 'At the 2021 World Cup most teams played in quads: three banks of four players who go on together without mixing, some with an agreed understanding across two banks of six. Rolling, unlimited substitutions make this possible.',
    who: 'FIFA Technical Study Group, FIFA Futsal World Cup 2021', url: 'https://www.fifatrainingcentre.com/en/game/tournaments/fifa-futsal-world-cup/attacking-phase.php',
    tips: ['Name the lines and keep them together in training so their movements become automatic.', 'Plan roughly how long each line stays on; adjust on the day.'],
    fills: { lines: 'Line 1: \nLine 2: \nLine 3: \nRough minutes per spell: ' }
  },
  {
    id: 'fmt-pp', name: 'Power play plan', part: 'plan',
    why: 'FIFA’s analysis: power plays rose at the 2024 World Cup but scored less often, and teams conceded in 6.5% of them. Teams used them less when level and shot more from closer in. England Football: use it to chase a goal, to disrupt the game’s rhythm and push them back, or to keep the ball when winning; if you lose it, swarm the ball to stop a shot at the empty goal.',
    who: 'FIFA Technical Study Group (2024); England Football Learning', url: 'https://www.fifatrainingcentre.com/en/game/tournaments/ffwc/2024/understanding-fifa-futsal-world-cup-2024-in-5-key-observations.php',
    tips: ['Decide the score and time at which you go to it before the game.', 'Agree the shape (house or dice) and the fifth player (the keeper or an outfield player in the keeper’s shirt).', 'Rehearse losing it: everyone swarms the ball.'],
    fills: { powerPlay: 'We go to it when: \nFifth player: \nShape: house / dice \nIf we lose it: swarm the ball, nearest player blocks the shot at goal' }
  },
  {
    id: 'fmt-vfly', name: 'Defending against a fly keeper', part: 'them',
    why: 'England Football: teams usually drop and engage 10 to 12 metres from goal, in a diamond against the house and a box against the dice. FIFA’s study of Kazakhstan’s Higuita adds: close down the keeper’s stronger foot, press when the keeper is running with the ball, and press high on one side to make a strong side, as Argentina did.',
    who: 'England Football Learning; FIFA Training Centre', url: 'https://community.thefa.com/coaching/futsal/b/game-guide/posts/fly-goalkeeping-in-futsal',
    tips: ['Check in the opposition file who their fly keeper is and which foot they prefer.', 'Agree who goes to the keeper and who stops the one-pass switch.'],
    fills: { vFly: 'Engage at about 10 to 12 m. \nAgainst the house: diamond. Against the dice: box. \nTheir fly keeper’s stronger foot: \nStrong side we press to: ' }
  },
  {
    id: 'fmt-setplays', name: 'Set-play calls and options', part: 'plan',
    why: 'At the 2021 World Cup about 10% of goals came from kick-ins, almost all run from the tactics board: players take positions and the taker calls a code word (a number, colour or name), all inside the four seconds. FIFA recommends two or three options per routine and varying them; an FA futsal coach developer recommends three or four on-court set-play leaders, with at least one always on, who call the routine and set the defence.',
    who: 'FIFA Technical Study Group (2021); England Football Learning', url: 'https://www.fifatrainingcentre.com/en/game/tournaments/fifa-futsal-world-cup/attacking-kick-ins.php',
    tips: ['Look for the quick kick-in or corner before the opposition are set: the best teams scored that way.', 'Vary the defensive set-up during the game, as Argentina did.'],
    fills: { setCalls: 'Set-play leaders on the pitch: \nKick-in calls: \nCorner calls: \nDefending: who blocks the lanes, who tracks the runner, who goes to the edge of the area' }
  },
  {
    id: 'fmt-bench', name: 'The bench: fouls and timeouts', part: 'day',
    why: 'The Laws give each team one one-minute timeout per half, asked for when the team has the ball (an unused first-half timeout doesn’t carry over). From a team’s sixth accumulated foul in a half, each foul gives the opponents a free kick with no wall from the 10 m mark, or closer if the foul was closer. Someone on the bench owns both.',
    who: 'FIFA Futsal Laws of the Game 2025-26', url: LAWS,
    tips: ['Give one person the foul count and the clock.', 'Decide in advance what would make you call the timeout.'],
    fills: { fouls: 'Foul count kept by: \nAt four fouls: \nAt five fouls: ', timeouts: 'We take our timeout if: \nThe point we make: ', staffRoles: 'Fouls and clock: \nSubstitutions: \nNotes and video: ' }
  }
];

/* ---------- Pathway (England Football futsal route, UEFA futsal diplomas) ---------- */
export const PATHWAY = {
  sub: 'Introduction to Futsal to UEFA Futsal A',
  lead: 'The England Football futsal route, and the UEFA futsal diplomas. This page keeps the destination in view and builds the evidence as you go.',
  rungs: [
    ['Introduction to Futsal', 'Free, online, about an hour', 'England Football Learning’s entry module: the game, its laws and how to start coaching it. No prior futsal experience needed.'],
    ['National Futsal Course', 'Two practical days and two online assessments', 'Day 1: core skills, attacking and defending systems, attacking and defending core skills, counter-attacking. Day 2: core moves including two-player connections, defending them, set pieces, the flying goalkeeper. You need to be coaching a team in a season-long competition.'],
    ['UEFA Futsal B Diploma', 'At least 120 hours, 74 of them on the pitch', 'In England: eight one-day blocks from October to June. Training linked to tactics; psychological and physical preparation; the goalkeeper; systems of play; set pieces and special situations; playing with and against a fly goalkeeper; post-game analysis. Needs the National Futsal Course (or FA Level 2 futsal) and the UEFA C (or FA Level 2 football), plus in-date safeguarding and first aid, and a team that trains weekly with a regular games programme.'],
    ['UEFA Futsal A Diploma', 'Elite futsal', 'Added in the UEFA Coaching Convention 2025 for coaching elite youth and senior futsal. Check with The FA whether and when it runs in England.']
  ],
  compSub: 'Rate 1 (not started) to 4 (strong). Paraphrased from UEFA’s four pillars for the Futsal B Diploma and The FA’s Futsal B learning outcomes.',
  comp: [
    ['Coach', 'Developing players and teams to suit their age and ability'], ['Coach', 'Managing individual and team performance'], ['Coach', 'A clear method for what and how to teach, for players from different backgrounds'],
    ['Player & team', 'Understanding each player’s characteristics and position in the team'], ['Player & team', 'Letting players experiment to find their own solutions'], ['Player & team', 'Assessing playing and social behaviour in training and matches'], ['Player & team', 'The goalkeeper as a specialist role'],
    ['Training', 'Planning and delivering sessions that meet individual and team needs'], ['Training', 'Coaching skilful technical play'], ['Training', 'Integrating physical and psychological preparation'], ['Training', 'Connecting training to in-game tactics'],
    ['Match', 'Attacking and defending fundamentals and systems of play'], ['Match', 'Set pieces and special situations'], ['Match', 'Playing with and against a fly goalkeeper'], ['Match', 'Coaching during the game'], ['Match', 'Post-game analysis, feedback and reflection']
  ],
  sources: 'Sources: England Football Learning course pages and FA help articles (Introduction to Futsal, National Futsal Course, UEFA Futsal B); UEFA’s UEFA Futsal B Diploma course page; UEFA Coaching Convention 2025. Course details change, so check with The FA.',
  links: [['England Football futsal courses', 'https://learn.englandfootball.com/courses/free-courses'], ['UEFA Futsal B Diploma (UEFA)', 'https://www.uefa.com/news-media/news/0268-11f1bf301ea7-0a8c14676154-1000/']]
};
