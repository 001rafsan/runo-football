// RUNO Football: a dice football match on a board of 9 zones between two goals. Pure rules: no screen, no network.
// The team with the ball picks a move (pass, dribble, long ball, shot), one die decides it. 2 players, or 4 in two teams
// (0 and 2 against 1 and 3; team-mates take turns on the ball). Team 0 attacks toward zone 8, team 1 toward zone 0.
export const ZONES = 9;
export const MOVES = { pass: { gain: 1, need: 2, name: 'পাস' }, dribble: { gain: 2, need: 4, name: 'ড্রিবল' }, long: { gain: 3, need: 5, name: 'লং বল' }, shoot: { gain: 0, need: 0, name: 'শট' } };
export const shotNeed = prog => Math.max(4, Math.min(6, 12 - prog)); // die needed to score from this far up the pitch
export function seeded(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

export class Game {
  constructor({ n = 2, rnd = Math.random, rules = 'classic' } = {}) {
    n = n === 4 ? 4 : 2; const quick = rules === 'quick';
    Object.assign(this, { n, rnd, rules, moves: quick ? 20 : 32, played: 0, round: 1, over: false, winner: -1, winners: [], gained: 0, prize: 0, phase: 'play',
      goals: [0, 0], zone: 4, ball: Math.floor(rnd() * 2), die: 0, last: null, next: [0, 0], scorers: [] });
    this.kick0 = this.ball; this.turn = this.carrier();
  }
  members(t) { return [...Array(this.n).keys()].filter(p => p % 2 === t); }
  carrier() { const m = this.members(this.ball); return m[this.next[this.ball] % m.length]; }
  prog(t = this.ball) { return t === 0 ? this.zone : ZONES - 1 - this.zone; } // how far up the pitch the team with the ball is
  canShoot() { return this.prog() >= 5; }
  minute() { return Math.round(this.played / this.moves * 90); }
  act(p, kind) {
    if (this.over || p !== this.turn || !MOVES[kind]) return false;
    if (kind === 'shoot' && !this.canShoot()) return false;
    const t = this.ball, d = 1 + Math.floor(this.rnd() * 6), from = this.zone; this.die = d; this.played++;
    const res = { die: d, kind, team: t, from, need: kind === 'shoot' ? shotNeed(this.prog()) : MOVES[kind].need };
    res.ok = d >= res.need;
    this.next[t]++;
    if (kind === 'shoot') {
      if (res.ok) { this.goals[t]++; res.goal = true; this.scorers.push({ p, t, min: this.minute() }); this.zone = 4; this.ball = 1 - t; }
      else { res.saved = true; this.zone = t === 0 ? ZONES - 2 : 1; this.ball = 1 - t; } // the keeper has it
    } else if (res.ok) {
      const dir = t === 0 ? 1 : -1; this.zone = Math.max(0, Math.min(ZONES - 1, this.zone + dir * MOVES[kind].gain));
      if (d === 6 && kind !== 'long') { this.zone = Math.max(0, Math.min(ZONES - 1, this.zone + dir)); res.skill = true; } // a six: one zone more
    } else { this.ball = 1 - t; res.lost = true; } // the other team wins it where it is
    res.to = this.zone;
    this.last = { p, ...res };
    if (this.played >= this.moves) { this.finish(); res.end = true; return res; }
    if (this.played === this.moves / 2) { res.half = true; this.zone = 4; this.ball = 1 - this.kick0; }
    this.turn = this.carrier(); this.round = 1 + Math.floor(this.played / this.n);
    return res;
  }
  finish() {
    const [a, b] = this.goals; this.phase = 'over'; this.over = true;
    this.winners = a === b ? [...Array(this.n).keys()] : this.members(a > b ? 0 : 1); this.winner = this.winners[0]; this.turn = this.winner;
    this.gained = Math.max(a, b) * 20 + 10; this.prize = Math.max(20, this.gained);
  }
  snapshot() { const { rnd, ...s } = this; return JSON.parse(JSON.stringify(s)); }
  static fromSnapshot(s, rnd = Math.random) { const g = Object.create(Game.prototype); Object.assign(g, JSON.parse(JSON.stringify(s)), { rnd }); return g; }
}
export const viewFor = g => g.snapshot();
export const adopt = s => Game.fromSnapshot(s);
export function legal(g, p) { if (g.over || p !== g.turn) return []; return Object.keys(MOVES).filter(k => k !== 'shoot' || g.canShoot()).map(k => ({ t: k })); }
// bots: the move with the best value; shots when the odds are fair, risk when time is short and behind
export function think(g, rnd = Math.random) {
  if (g.over) return null; const t = g.ball, pr = g.prog(), behind = g.goals[1 - t] - g.goals[t], late = g.moves - g.played < 6;
  const p = k => (7 - MOVES[k].need) / 6;
  const val = { pass: p('pass') * 1, dribble: p('dribble') * 2.1, long: p('long') * 3.2 };
  if (pr <= 2) val.pass += .4; // keep it safe at the back
  if (late && behind > 0) { val.long += 1; val.dribble += .5; }
  if (g.canShoot()) val.shoot = (7 - shotNeed(pr)) / 6 * 5.5 + (late && behind >= 0 ? 1.5 : 0);
  let best = 'pass', s = -1; for (const [k, v] of Object.entries(val)) { const x = v + rnd() * .5; if (x > s) { s = x; best = k; } }
  return { t: best };
}
export function applyMove(g, p, a) { if (!a || typeof a.t !== 'string' || !MOVES[a.t]) return false; return g.act(p, a.t); }
export function sanitize(m) { const t = String(m?.t || ''); return MOVES[t] ? { t } : null; }
export function waitFor(g, a, res) { if (a.t === 'deal') return 1500; return 1500 + (res?.goal ? 1600 : 0) + (res?.half ? 1500 : 0); }
export const GAME = { id: 'football', min: 2, max: 4, modes: [2, 4], mode: 2 };
export const VARIANTS = ['classic', 'quick'];
export const create = ({ n, rnd, rules }) => new Game({ n, rnd, rules });
