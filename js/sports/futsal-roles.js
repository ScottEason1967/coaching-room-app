// Futsal role cards: the England Futsal Pride DNA. Everything here comes from "England Futsal Pride DNA
// Framework: How We Play" (England Futsal), pillars on pp. 6 to 10 and the individual role attributes and key
// principles on pp. 26 to 34, kept close to its own wording. Linked from the England Futsal player resources page.
// A team can write its own wording (a `role` record); this text is never changed.
export const PRIDE_SRC = {
  name: 'England Futsal Pride DNA Framework: How We Play',
  url: 'https://www.englandfutsal.com/player-resources',
  where: 'England Futsal, player resources'
};

// The four pillars: the house has Emotional Intelligence as the roof, Game Sense and Technical Excellence as the walls
// and Athletic Dominance as the foundation. Each has a one-line descriptor and three collective focus areas.
export const PILLARS = [
  { id: 'tech', lab: 'Technical Excellence', line: 'Skilfully adaptable under pressure', focus: ['Travel with the ball effectively under pressure', 'Use disguise with and without the ball to create and exploit space', 'Have a range of skills that enables play through 360 degrees'] },
  { id: 'sense', lab: 'Game Sense', line: 'Understand space and time', focus: ['Tactical adaptability in line with the needs of the game', 'Command effective positioning in relation to weak-side and strong-side defending', 'Move efficiently to create and exploit space for self and others'] },
  { id: 'ath', lab: 'Athletic Dominance', line: 'Efficient and effective mover', focus: ['Retain possession under physical contact', 'Consistent athletic intensity throughout the game', 'Dominate and invade defensive 1v1 situations on and off the ball'] },
  { id: 'emo', lab: 'Emotional Intelligence', line: 'Performance mindset', focus: ['Retain focus on performance', 'Recognise and embrace the super strengths of others', 'Show high support and high challenge to influence self and peers'] }
];

// Role-specific attributes and key principles for the four Pride DNA roles. Universal players have no role of their own.
export const ROLES = {
  GK: { lab: 'Goalkeeper', attrs: ['Quality distribution, short and long', 'Manages the game within and beyond the D', 'Consistently stops shots from close and long range'],
    principles: ['Exceptional communication to help defend transition moments', 'Understands what the team needs from restarts', 'Can act as an extra attacker from restarts and in open play'] },
  FIX: { lab: 'Fixo', attrs: ['Controls the centre of the court and creates chances to play forward', 'Manages the tempo through communication and by influencing what team-mates do', 'Manages the opposing pivot through intelligent positioning, and commands the cover and balance of team-mates'],
    principles: ['Connects with the pivot from many positions and situations', 'Strong understanding of how to create and add depth', 'Leads the organisation of the team for defensive set pieces'] },
  ALA: { lab: 'Ala (wing)', attrs: ['1v1 excellence in attack (eliminating) and defence (denying forward play)', 'Understands weak-side and strong-side defending', 'Connects play by giving the right width and depth'],
    principles: ['Connects as a pair, horizontally and vertically', 'Adapts to defend a wide range of 2v2 situations', 'Knows when to hold position, attack vertically or show centrally as the far-side winger'] },
  PIV: { lab: 'Pivot', attrs: ['Retains possession under pressure', 'A constant threat through receiving, turning and shooting in the final third', 'Athleticism and understanding to press effectively at the first line'],
    principles: ['Movement and positioning to find passing lanes to receive', 'Defensive awareness to block, lock and engage their opponent', 'Connects with team-mates in the attacking third'] }
};
export const ROLE_ORDER = ['GK', 'FIX', 'ALA', 'PIV'];

// Practices from the existing library that fit each role, by theme (our own matching, not a claim by the source).
export const ROLE_THEMES = { GK: ['fgk'], FIX: ['fbuild', 'fspd'], ALA: ['fwidth', 'fmid'], PIV: ['fpivot', 'ffinish'] };
