// Futsal: the pitch from the FIFA Futsal Laws of the Game 2025-26 (Law 1), drawn 20 m wide and 40 m
// long (inside the Law's range of 16-25 m by 25-42 m), our goal at the bottom as on the football board.
// Positions, systems and areas here are the foundation; the set-piece designer, role cards, content
// and Test it for futsal come in later phases (see coaching-room-notes/FUTSAL-BUILD-BRIEF.md).
// Indoor court: light timber floor with red lines (Scott's choice). Football keeps its grass.
const COURT_A = '#D2A56E', COURT_B = '#D9AF7A', LC = '#B3261E';

const W = 20, L = 40, CX = W / 2;
const LINE = `stroke="${LC}" stroke-width="0.15" fill="none" opacity=".95"`;

// One end's markings. t = 0: their end (top), t = 1: ours (bottom).
function end(t) {
  const y0 = t ? L : 0, d = t ? -1 : 1;          // d points into the pitch
  const pL = CX - 1.5, pR = CX + 1.5;            // outside of each post (goal 3 m wide)
  let s = '';
  // Penalty area: 6 m from the outside of each post, quarter circles of 6 m radius towards the
  // touchlines, joined by a straight line between them (Law 1).
  s += `<path d="M ${pL - 6} ${y0} A 6 6 0 0 ${t ? 1 : 0} ${pL} ${y0 + d * 6} L ${pR} ${y0 + d * 6} A 6 6 0 0 ${t ? 1 : 0} ${pR + 6} ${y0}" ${LINE}/>`;
  // Penalty mark (6 m), the 10 m mark and the two marks 5 m either side of it.
  s += `<circle cx="${CX}" cy="${y0 + d * 6}" r=".09" fill="${LC}"/><circle cx="${CX}" cy="${y0 + d * 10}" r=".09" fill="${LC}"/>`;
  s += `<circle cx="${CX - 5}" cy="${y0 + d * 10}" r=".07" fill="${LC}"/><circle cx="${CX + 5}" cy="${y0 + d * 10}" r=".07" fill="${LC}"/>`;
  // The 5 m line in the penalty area (the keeper's distance for the 10 m kick): 40 cm long.
  s += `<line x1="${CX - .2}" y1="${y0 + d * 5}" x2="${CX + .2}" y2="${y0 + d * 5}" ${LINE}/>`;
  // Goal: 3 m wide, drawn 1 m deep behind the line.
  s += `<rect x="${pL}" y="${t ? L : -1}" width="3" height="1" fill="rgba(179,38,30,.25)" stroke="${LC}" stroke-width=".1"/>`;
  // Corner arcs (25 cm) and the marks 5 m from them outside the pitch (defenders' distance at a corner).
  [0, W].forEach(x => {
    const sx = x ? -1 : 1;
    s += `<path d="M ${x + sx * .25} ${y0} A .25 .25 0 0 ${(x ? 1 : 0) ^ t} ${x} ${y0 + d * .25}" ${LINE}/>`;
    s += `<line x1="${x + sx * 5.25}" y1="${y0 - d * .05}" x2="${x + sx * 5.25}" y2="${y0 - d * .45}" ${LINE}/>`;
  });
  return s;
}

function pitchFull() {
  let s = '';
  for (let i = 0; i < 16; i++) s += `<rect x="0" y="${i * 2.5}" width="${W}" height="2.5" fill="${i % 2 ? COURT_A : COURT_B}"/>`;
  s += `<rect x="0" y="0" width="${W}" height="${L}" ${LINE}/><line x1="0" y1="${L / 2}" x2="${W}" y2="${L / 2}" ${LINE}/>`;
  s += `<circle cx="${CX}" cy="${L / 2}" r="3" ${LINE}/><circle cx="${CX}" cy="${L / 2}" r=".09" fill="${LC}"/>`;
  s += end(0) + end(1);
  // Substitution zones on the bench-side touchline: 5 m long, starting 5 m from the halfway line, one in
  // each half. Ends marked by 80 cm lines (40 cm on the pitch, 40 cm off).
  [L / 2 - 10, L / 2 - 5, L / 2 + 5, L / 2 + 10].forEach(y => { s += `<line x1="${W - .4}" y1="${y}" x2="${W + .4}" y2="${y}" ${LINE}/>`; });
  return s;
}
function halfPitch() {
  let s = `<rect x="0" y="0" width="${W}" height="${L / 2}" ${LINE}/>` + end(0);
  s += `<path d="M ${CX - 3} ${L / 2} A 3 3 0 0 1 ${CX + 3} ${L / 2}" ${LINE}/>`;
  return s;
}

// Systems in board coordinates [role, x, y], our goal at the bottom. Starter shapes: move them.
const SYSTEMS = {
  '3-1': [['GK', 10, 38.4], ['FIX', 10, 31], ['WNG', 16.5, 25.5], ['WNG', 3.5, 25.5], ['PIV', 10, 15]],
  '4-0': [['GK', 10, 38.4], ['UNI', 2.8, 25], ['UNI', 7.6, 28.5], ['UNI', 12.4, 28.5], ['UNI', 17.2, 25]],
  '2-2': [['GK', 10, 38.4], ['FIX', 6, 30], ['FIX', 14, 30], ['WNG', 6, 19], ['PIV', 14, 19]],
  '1-2-1': [['GK', 10, 38.4], ['FIX', 10, 31], ['WNG', 15.5, 25], ['WNG', 4.5, 25], ['PIV', 10, 18]],
  // Power play: the keeper plays out as a fifth outfield player and our goal is empty. Starter shapes, move anyone.
  '5 v 4 (power play)': [['GK', 10, 23.5], ['FIX', 10, 16.5], ['WNG', 3.5, 14.5], ['WNG', 16.5, 14.5], ['PIV', 10, 6.5]],
  '4 v 5 (defend)': [['GK', 10, 38.4], ['FIX', 10, 33], ['WNG', 5.5, 28.5], ['WNG', 14.5, 28.5], ['PIV', 10, 25]]
};
const BASE_SYSTEMS = ['3-1', '4-0', '2-2', '1-2-1'];
const OPP_SHAPES = {
  'Diamond (1-2-1)': [['GK', 10, 38.4], ['FIX', 10, 30], ['WNG', 15.5, 25], ['WNG', 4.5, 25], ['PIV', 10, 19]],
  'Box (2-2)': [['GK', 10, 38.4], ['FIX', 6.5, 29], ['FIX', 13.5, 29], ['WNG', 6.5, 21], ['PIV', 13.5, 21]],
  '3-1': SYSTEMS['3-1'],
  '4-0': SYSTEMS['4-0'],
  // Their shapes are drawn from their own goal (bottom), as ours are, and turned round on the board.
  // Press shapes put them up the pitch, in our half. Starter shapes: move anyone.
  'Full-pitch press': [['GK', 10, 36.5], ['FIX', 10, 17], ['WNG', 4.5, 11.5], ['WNG', 15.5, 11.5], ['PIV', 10, 6.5]],
  'Half-pitch press': [['GK', 10, 38.4], ['FIX', 10, 26], ['WNG', 4.5, 21], ['WNG', 15.5, 21], ['PIV', 10, 17]],
  'Low block (4-0)': [['GK', 10, 38.4], ['UNI', 3, 31], ['UNI', 7.7, 32.5], ['UNI', 12.3, 32.5], ['UNI', 17, 31]],
  'Flying keeper (4 v 5)': [['GK', 10, 21.5], ['FIX', 5, 16], ['WNG', 15, 16], ['WNG', 3, 9], ['PIV', 12.5, 7]]
};

const AREAS = {
  box5: ['5 x 5 m', 5, 5], box10: ['10 x 10 m', 10, 10], ssg20: ['20 x 15 m', 20, 15],
  half: ['Half pitch', 20, 20], full: ['Full pitch', 20, 40], custom: ['Custom', 10, 10]
};

const POSITIONS = ['GK', 'FIX', 'WNG', 'PIV', 'UNI'];
const POS_LABEL = { GK: 'Goalkeeper', FIX: 'Fix', WNG: 'Wing', PIV: 'Pivot', UNI: 'Universal' };
const POS_MAP = { KEEPER: 'GK', GOALKEEPER: 'GK', FIXO: 'FIX', FIX: 'FIX', ALA: 'WNG', ALAS: 'WNG', 'ALA (WING)': 'WNG', WINGS: 'WNG', DEF: 'FIX', DEFENDER: 'FIX', WING: 'WNG', WINGER: 'WNG', PIVOT: 'PIV', PIVO: 'PIV', PIVÔ: 'PIV', UNIVERSAL: 'UNI' };
const UNIT = { GK: 'gk', FIX: 'fix', WNG: 'wng', PIV: 'piv', UNI: 'uni' };
const UNITS = [['gk', 'GK'], ['fix', 'Fix'], ['wng', 'Wing'], ['piv', 'Pivot'], ['uni', 'Universal']];
const SIMILAR = { GK: ['GK'], FIX: ['FIX', 'UNI'], WNG: ['WNG', 'UNI'], PIV: ['PIV', 'UNI'], UNI: ['UNI', 'WNG', 'FIX', 'PIV'] };

// Starter principles for a new futsal game model: drafts for the coach to rewrite, each from a published source.
const SRC = {
  uefa: { name: 'UEFA Futsal Coaching Manual (López, Lozano, Menichelli)', url: 'https://uefa.com/MultimediaFiles/Download/uefaorg/CoachingCoachedu/02/50/17/53/2501753_DOWNLOAD.pdf' },
  gkman: { name: 'FIFA Futsal Goalkeeping Coaching Manual (2024)', url: 'https://www.fifatrainingcentre.com/media/native/community-area-document/resources/futsal/FIFA_GFD_Futsal_Goalkeeper_Manual_EN.pdf' },
  prin: { name: 'England Football Learning: What are the principles of futsal?', url: 'https://community.thefa.com/coaching/futsal/b/game-guide/posts/what-are-the-principles-of-futsal' },
  counter: { name: 'England Football Learning: Counter-attacking in futsal', url: 'https://community.thefa.com/coaching/futsal/b/game-guide/posts/counter-attacking-in-futsal' },
  sp: { name: 'England Football Learning: Set pieces in futsal', url: 'https://community.thefa.com/coaching/futsal/b/game-guide/posts/set-pieces-in-futsal' },
  fly: { name: 'England Football Learning: Fly goalkeeping in futsal', url: 'https://community.thefa.com/coaching/futsal/b/game-guide/posts/fly-goalkeeping-in-futsal' },
  mid: { name: 'FIFA Training Centre: Defending in a mid-block (José Venancio López)', url: 'https://fifatrainingcentre.com/en/practice/futsal/block-3/defending-in-a-mid-block.php' },
  pp: { name: 'FIFA Training Centre: Power play (Jorge Braz)', url: 'https://fifatrainingcentre.com/en/practice/futsal/block-2/power-play.php' },
  tsg21: { name: 'FIFA Technical Study Group: attacking phase, FIFA Futsal World Cup 2021', url: 'https://www.fifatrainingcentre.com/en/game/tournaments/fifa-futsal-world-cup/attacking-phase.php' },
  euro26: { name: 'UEFA: The Technician, March 2026 (Futsal EURO 2026)', url: 'https://editorial.uefa.com/resources/02a4-204ab0f96567-7ac0a406fd94-1000/uefa_the-technician_march-2026.pdf' },
  first: { name: 'FIFA Training Centre: Transition and pressing from 4v2 to 4v6 (Gary Phillips)', url: 'https://www.fifatrainingcentre.com/en/practice/futsal/fitness/transition-and-pressing-from-4v2-to-4v6.php' },
  higuita: { name: 'FIFA Training Centre: Higuita, the fly goalkeeper', url: 'https://www.fifatrainingcentre.com/en/game/individual-qualities/futsal-stars/higuita-the-fly-goalkeeper.php' }
};
const STARTERS = [
  { phase: 'ip', title: 'Forward when it’s on, keep it when it isn’t', why: 'Look to move the ball forward with a pass or a run. If there is no forward option, keep the ball until one opens.', pops: ['pen'], src: SRC.prin },
  { phase: 'ip', title: 'Stretch them', why: 'Use the width, length and depth of the pitch so their defence has more to cover and gaps open.', pops: ['wid'], src: SRC.prin },
  { phase: 'ip', title: 'Move to be found', why: 'Lose your marker, leave or fill a space, and stand between opponents so the player on the ball always has an option.', pops: ['mob', 'sup'], src: SRC.prin },
  { phase: 'ip', title: 'Play to the pivot', why: 'FIFA’s study of the 2021 World Cup: for the pivot to be fully effective, the whole team needs a play-to-pivot strategy, not just a good pivot.', pops: ['pen', 'sup'], src: SRC.tsg21 },
  { phase: 'ip', title: 'Finish first time', why: 'Of the goals at Futsal EURO 2026, leaving out penalties, direct free kicks and own goals, 100 were scored with one touch and 21 with two. UEFA’s observer called one-touch finishing a necessity.', pops: ['pen', 'cre'], src: SRC.euro26 },
  { phase: 'op', title: 'Delay, then press', why: 'First stop them playing forward and slow the attack down, then put pressure on the player on the ball.', pops: ['del'], src: SRC.prin },
  { phase: 'op', title: 'Cover the presser, stay compact', why: 'The next player backs up the presser in case they are beaten. Everyone else stays close together and closes the gaps.', pops: ['cov', 'com'], src: SRC.prin },
  { phase: 'op', title: 'Press when it goes wide', why: 'In a mid-block (FIFA calls it the most common defensive system in futsal), press the ball carrier in wide areas, read where the play is going, and press the receiver as the pass is played.', trigger: 'The ball is played into a wide area', pops: ['del'], src: SRC.mid },
  { phase: 'op', title: 'Player-to-player, with cover', why: 'UEFA’s observer called intense player-to-player marking the defining feature of Futsal EURO 2026. When an attack threatens, the nearest team-mate covers, the far-side winger moves inside, and the team rebalances quickly.', pops: ['del', 'cov', 'bal'], src: SRC.euro26 },
  { phase: 'ta', title: 'Make the first pass safe', why: 'After winning the ball, make the first pass secure so the attack can start, and open passing lanes so the player on the ball has options.', pops: ['sup'], src: SRC.first },
  { phase: 'ta', title: 'Counter fast: 2v1 and 3v2', why: 'Most futsal counter-attacks are 2v1 or 3v2 before their recovery runners get back. Attack the overload quickly; the back post is often where the goal comes.', pops: ['pen'], src: SRC.counter },
  { phase: 'td', title: 'Keeper out, mark the rest', why: 'When we lose it and they break, the keeper is ready to come to the edge of the area to block, and the others pick up the remaining attackers.', pops: ['del', 'cov'], src: SRC.counter },
  { phase: 'sp', title: 'Get set, then give the taker options', why: 'The four-second count only starts when the taker is ready (the keeper holding the ball, or an outfield player with it on the line), so use the stoppage to get into position. A routine gives the taker about three options to choose from, plus a fallback if the shot is blocked.', pops: ['cre', 'mob'], src: SRC.sp },
  { phase: 'sp', title: 'Defend restarts zonally', why: 'Block the passing lanes into the danger area, hold position until the ball is kicked, track runners who could get a shot, and block shots with big body shapes.', pops: ['com', 'con'], src: SRC.sp },
  { phase: 'sp', title: 'Kick-ins: the aim depends on the third', why: 'Close to their goal, go for a shot: a flat or high pass into the area, a lob only outside it. In the middle third, keep the ball and keep play flowing. In our own third, 25 to 30 metres out, use it to bypass their press or create a chance.', pops: ['cre', 'pen'], src: SRC.uefa },
  { phase: 'sp', title: 'Wall and keeper work together', why: 'The keeper organises the wall: the wall covers one part of the goal and the keeper the other. About three players in the wall for a central free kick near goal, two from a wide angle, one for a long-range or indirect kick, five metres from the ball.', pops: ['com', 'con'], src: SRC.gkman },
  { phase: 'pp', title: 'Make the extra player count', why: 'Use the 5 v 4 to make 2v1s and overloads in central areas. Move the ball quickly so they cannot trap us against the touchline, be patient, change the tempo, and pick the moment to shoot.', pops: ['pen', 'wid', 'sup'], src: SRC.pp },
  { phase: 'pp', title: 'House or dice', why: 'Two shapes for the power play, and teams switch between them.', subs: [{ text: 'House: three players stay back, no keeper in goal', detail: 'More security and easier to keep the ball\nGoals often come from long range or at the back post after a diagonal or a switch' }, { text: 'Dice: one player in the middle makes 3v2s', detail: 'Draws defenders in and opens the wide space\nGoals from long range, the back post and cut-backs to the middle player' }], pops: ['wid', 'mob'], src: SRC.fly },
  { phase: 'pp', title: 'Lose it: swarm', why: 'If we lose the ball with our goal empty, swarm the opposition so they cannot get a shot at it.', pops: ['del'], src: SRC.fly },
  { phase: 'pk', title: 'Drop and engage 10 to 12 metres out', why: 'Against a fly keeper, drop back and engage about 10 to 12 metres from our goal, so they have little space and all four of us are in front of goal.', pops: ['com'], src: SRC.fly },
  { phase: 'pk', title: 'Squeeze the fly keeper', why: 'Close down the fly keeper’s stronger foot, press them when they are running with the ball (they scan less and make more mistakes), and press high on one side to make a strong side, as Argentina did against Kazakhstan.', pops: ['del', 'com'], src: SRC.higuita },
  { phase: 'pk', title: 'Close the middle, then counter calmly', why: 'Defend zonally, shift together and shut the central lanes. Watch the stronger foot of their back players and press in their half when the chance comes. When we win it, don’t rush the shot at the empty goal.', pops: ['com', 'bal'], src: SRC.uefa },
  { phase: 'pk', title: 'Diamond against the house, box against the dice', why: 'Pick the shape to match theirs.', subs: [{ text: 'Diamond against the house', detail: 'Compact so the ball cannot go through us, with pressure on the ball\nWhen the ball goes wide it shifts towards a square so we can rotate\nThe top player stops a switch from one side to the other in one pass' }, { text: 'Box against the dice', detail: 'Stops the ball reaching their middle player' }], pops: ['com', 'bal'], src: SRC.fly }
];
const STYLE = {
  build: [['play out from back', 'play out short from the keeper'], ['mixed', 'mixed'], ['direct', 'direct to the pivot']],
  press: [['high press', 'full-pitch press'], ['mid block', 'mid-block'], ['low block', 'low block (our own half)'], ['depends on opponent', 'depends on opponent']],
  restdef: 'e.g. the fix stays behind the ball'
};
const EXAMPLES = { title: 'e.g. Play out short from the keeper', trigger: 'e.g. Our keeper has it and their pivot presses our fix', ifNot: 'e.g. Keeper finds the pivot and we push up behind', sub: 'e.g. Wings stay wide to stretch their press' };

export default {
  id: 'futsal', name: 'Futsal', players: 5, keeper: 'GK',
  surface: { W, L, sc: 1.1, draw: pitchFull, half: { draw: halfPitch, W, L: L / 2 }, ball: [10, 36.6], bench: [10, 24] },
  positions: POSITIONS, posLabel: POS_LABEL, posMap: POS_MAP, unit: UNIT, units: UNITS, similar: SIMILAR,
  systems: SYSTEMS, baseSystems: BASE_SYSTEMS, defaultSystem: '3-1', oppShapes: OPP_SHAPES, oppName: f => f,
  areas: AREAS,
  // Kit for the drill designer: no football goal, hurdles or ladders; a 3 m goal instead.
  kit: ['disc', 'cone', 'mannequin', 'pole', 'minigoal', 'fgoal', 'ball', 'att', 'def', 'neu', 'gk', 'coach', 'zone', 'text'],
  // Colours that read on a light timber floor (white arrows and yellow runs vanish on it).
  phases: ['ip', 'op', 'ta', 'td', 'sp', 'pp', 'pk'], starterPrinciples: STARTERS, style: STYLE, examples: EXAMPLES, roleNames: true,
  theme: { bg: '#C99B63', line: LC, courtA: COURT_A, courtB: COURT_B, opp: '#2B2F38', arrows: { pass: '#1B1F27', run: '#0B3FB5', dribble: '#7A3FD1', press: '#B0178F' } },
  // Set-piece types for the Set pieces screen (id, chip label, singular).
  setPieceTypes: [['kickin', 'Kick-ins', 'Kick-in'], ['corner', 'Corners', 'Corner'], ['freekick', 'Free kicks', 'Free kick'], ['tenm', '10 m and penalties', '10 m or penalty'], ['kickoff', 'Kick-offs', 'Kick-off']],
  testIt: true,
  // Test it for futsal. Every number here is an ESTIMATE, scaled from football's by pitch size (20 x 40 against
  // 68 x 105) or by the size of a player, then checked against known plays. Nothing is a published measurement.
  // Styles are the defences in the England Football and FIFA material used elsewhere in this app: a full-pitch
  // press, a mid-block, a low block, player-to-player marking and the flying keeper. D and F are how far from
  // their own goal their deepest and highest players stand (metres); leash is how far one follows a player.
  tester: {
    fly: true,
    dupRole: true,
    styles: {
      high: { lab: 'Full-pitch press', says: 'Press the keeper and the fix high, the others jump on the first pass', shape: 'Full-pitch press', D: 14, F: 31, tight: .8, leash: 7, press: () => true, second: true },
      mid: { lab: 'Mid-block', says: 'Wait around halfway, press when the ball comes forward or goes wide', shape: 'Half-pitch press', D: 7, F: 21, tight: .55, leash: 5, press: b => b.y < 24 || b.x < 4.5 || b.x > 15.5 },
      low: { lab: 'Low block', says: 'Four behind the ball, protect the area', shape: 'Low block (4-0)', D: 4, F: 14, tight: .45, leash: 4, press: b => b.y < 14 },
      man: { lab: 'Player-to-player', says: 'Each player follows an opponent all over the court', shape: 'Box (2-2)', D: 9, F: 28, tight: .9, leash: 14, press: b => b.y < 28 },
      fly: { lab: 'Flying keeper (4 v 5)', says: 'Their keeper plays out as a fifth outfield player, so their goal is empty', shape: 'Flying keeper (4 v 5)', D: 12, F: 30, tight: .6, leash: 8, press: b => b.y < 30 }
    },
    edge: .8,                    // nobody stands closer than this to a line
    pressGap: 1.5,               // how close a presser gets to the ball
    keeperY: 1.5,                // their keeper, from their goal line
    midY: 23,                    // the block drifts a little with the ball either side of this line
    ballY: 4,                    // where the ball is taken to be when none is drawn
    drawnMin: 4,                 // opponents drawn on the board before the board's shape is used
    isGk: (lab, y, n) => (lab === 'GK' && y < 8) || (n >= 4 && y < 2.5),   // a GK label out on the court is a flying keeper
    ourKeeperZone: 10,           // our keeper is only a keeper in our goal area; further out they are playing
    outR: 6,                     // "around the ball" radius for outnumbered
    rest: { from: 30, back: 1, fwd: 1.5, spotDy: 3, spotEnd: 3 },
    free: { near: 3.5, dmin: 3.5, dmax: 18, fwd: 2, pressed: 2.5, behind: 5 },
    tight: 1.6,                  // receiving with an opponent this close
    slack: 0,                    // they must arrive no later than the ball, so the two times shown never disagree
    tdp: 2,                      // passes are short, so times are shown to 0.01 s
    gap: false                   // the football line-gap rule does not apply to four outfield players
  }
};
