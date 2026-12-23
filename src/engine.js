// RUNO Football: table football with flicked player discs, one shot per turn. Pure rules and physics: no screen, no network.
// The pitch is 1.6 long and 1 wide; team 0 defends the goal at x = 0, team 1 the goal at x = 1.6. On your turn flick one
// of your five discs (pull back, aim, power); discs knock the ball and each other, everything bounces off the boards.
// The ball over the goal line between the posts is a goal; then both teams line up again and the team that conceded kicks
// off. 2 players, or 4 in two teams (0 and 2 against 1 and 3) taking turns. First to the target wins; at the shot limit the
// team ahead wins, a draw goes to golden goal.
export const LEN = 1.6, WID = 1, DR = .052, BR = .03, MOUTH = [.4, .6], DEPTH = .07;
const DT = 1 / 300, EVERY = 6, MAXV = 2.7, DM = 1, BM = .45;
export function seeded(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const r3 = v => Math.round(v * 1000) / 1000;
export const LINEUP = [[.08, .5], [.3, .27], [.3, .73], [.56, .4], [.56, .6]];
export const teamOf = p => p % 2;
// one shot: disc `who` gets a push; returns every body's track and whether (and where) a goal went in
export function simulate(bodies, who, angle, power, keep = true) {
  const B = bodies.map(b => ({ ...b, vx: 0, vy: 0 })), s = B[who], v0 = .25 + Math.max(0, Math.min(1, power)) * (MAXV - .25);
  s.vx = Math.cos(angle) * v0; s.vy = Math.sin(angle) * v0;
  const frames = [], snap = () => keep && frames.push(B.flatMap(b => [r3(b.x), r3(b.y)])); snap();
  let goal = -1, touched = false, step = 0;
  const ball = B[B.length - 1];
  while (step++ < 300 * 10) {
    let moving = false;
    for (const b of B) { const sp = Math.hypot(b.vx, b.vy); if (!sp) continue; const ns = Math.max(0, sp - (b.ball ? .7 + .45 * sp : .9 + .55 * sp) * DT); b.vx *= ns / sp; b.vy *= ns / sp; if (ns < .004) { b.vx = b.vy = 0; continue; } moving = true; b.x += b.vx * DT; b.y += b.vy * DT; }
    for (let i = 0; i < B.length; i++) { const a = B[i]; for (let j = i + 1; j < B.length; j++) { const c = B[j];
      const dx = c.x - a.x, dy = c.y - a.y, d2 = dx * dx + dy * dy, rr = a.r + c.r; if (d2 >= rr * rr || !d2) continue;
      const d = Math.sqrt(d2), nx = dx / d, ny = dy / d, rel = (a.vx - c.vx) * nx + (a.vy - c.vy) * ny, push = (rr - d) / 2; a.x -= nx * push; a.y -= ny * push; c.x += nx * push; c.y += ny * push;
      if (rel <= 0) continue; const J = (1 + .85) * rel / (1 / a.m + 1 / c.m); a.vx -= J / a.m * nx; a.vy -= J / a.m * ny; c.vx += J / c.m * nx; c.vy += J / c.m * ny; moving = true; if (a.ball || c.ball) touched = true; } }
    for (const b of B) { // the boards, with the two goal mouths open (and a net behind each)
      const inMouth = b.y > MOUTH[0] + b.r * .3 && b.y < MOUTH[1] - b.r * .3;
      if (b.y < b.r && b.vy < 0) { b.y = b.r; b.vy = -b.vy * .8; } if (b.y > WID - b.r && b.vy > 0) { b.y = WID - b.r; b.vy = -b.vy * .8; }
      if (!inMouth || !b.ball) { if (b.x < b.r && b.vx < 0) { b.x = b.r; b.vx = -b.vx * .8; } if (b.x > LEN - b.r && b.vx > 0) { b.x = LEN - b.r; b.vx = -b.vx * .8; } }
      else { if (b.x < -DEPTH + b.r) { b.x = -DEPTH + b.r; b.vx = Math.abs(b.vx) * .2; } if (b.x > LEN + DEPTH - b.r) { b.x = LEN + DEPTH - b.r; b.vx = -Math.abs(b.vx) * .2; } }
    }
    if (goal < 0 && ball.x < -ball.r) goal = 1; if (goal < 0 && ball.x > LEN + ball.r) goal = 0; // team that scored
    if (step % EVERY === 0) snap(); if (!moving) break;
  }
  snap();
  return { frames, goal, touched, rest: B.map(b => ({ x: r3(b.x), y: r3(b.y) })) };
}
export class Game {
  constructor({ n = 2, rnd = Math.random, rules = 'classic' } = {}) {
    n = n === 4 ? 4 : 2; const quick = rules === 'quick';
    Object.assign(this, { n, rnd, rules, target: quick ? 2 : 3, limit: quick ? 30 : 50, shots: 0, round: 1, over: false, winner: -1, winners: [], gained: 0, prize: 0, phase: 'aim', goals: [0, 0], golden: false, last: null, scorers: [] });
    this.lineup(); this.turn = Math.floor(rnd() * n); this.kick = this.turn;
  }
  lineup() { this.pos = []; for (const t of [0, 1]) for (const [x, y] of LINEUP) this.pos.push(t ? [r3(LEN - x), r3(WID - y)] : [x, y]); this.ball = [LEN / 2, WID / 2]; }
  bodies() { return [...this.pos.map(([x, y], i) => ({ x, y, r: DR, m: DM, team: i < 5 ? 0 : 1 })), { x: this.ball[0], y: this.ball[1], r: BR, m: BM, ball: true }]; }
  mine(p) { const t = teamOf(p); return [0, 1, 2, 3, 4].map(k => t * 5 + k); }
  flick(p, i, a, power) {
    if (this.over || p !== this.turn || ![i, a, power].every(Number.isFinite)) return false; i |= 0; if (i < 0 || i > 4) return false;
    const who = teamOf(p) * 5 + i, sim = simulate(this.bodies(), who, a, power), res = { i, who, a, p: power, frames: sim.frames, goal: sim.goal, touched: sim.touched };
    this.shots++;
    if (sim.goal >= 0) { this.goals[sim.goal]++; this.scorers.push(sim.goal); res.score = this.goals.slice(); this.lineup(); res.reset = true;
      const won = this.goals[sim.goal] >= this.target || this.golden; if (won) { this.finish(sim.goal); res.end = true; this.last = { p, ...res, frames: undefined }; return res; }
      const conceded = 1 - sim.goal; this.turn = [...Array(this.n).keys()].find(q => teamOf(q) === conceded && q !== this.kick) ?? conceded; this.kick = this.turn; }
    else { this.pos = sim.rest.slice(0, 10).map(r => [r.x, r.y]); this.ball = [sim.rest[10].x, sim.rest[10].y]; this.turn = (p + 1) % this.n; }
    if (this.turn === 0) this.round++;
    if (!this.over && this.shots >= this.limit && !this.golden) { if (this.goals[0] !== this.goals[1]) { this.finish(this.goals[0] > this.goals[1] ? 0 : 1); res.end = true; } else { this.golden = true; res.golden = true; } }
    if (!this.over && this.shots >= this.limit + 40) { this.finish(this.goals[0] >= this.goals[1] ? 0 : 1); res.end = true; }
    this.last = { p, ...res, frames: undefined }; return res;
  }
  finish(t) { this.phase = 'over'; this.over = true; this.winners = [...Array(this.n).keys()].filter(q => teamOf(q) === t); this.winner = this.winners[0]; this.turn = this.winner; this.gained = 30 + 15 * this.goals[t]; this.prize = this.gained; }
  snapshot() { const { rnd, ...s } = this; return JSON.parse(JSON.stringify(s)); }
  static fromSnapshot(s, rnd = Math.random) { const g = Object.create(Game.prototype); Object.assign(g, JSON.parse(JSON.stringify(s)), { rnd }); return g; }
}
export const viewFor = g => g.snapshot();
export const adopt = s => Game.fromSnapshot(s);
// a sample of legal shots (any angle and power is legal; this list is for tests and helpers)
export function legal(g, p) { if (g.over || p !== g.turn) return []; const out = []; for (let i = 0; i < 5; i++) for (let k = 0; k < 4; k++) out.push({ t: 'flick', i, a: k * Math.PI / 2 + .3, p: .6 }); return out; }
// the bot: tries shots at the ball from each disc and keeps the one whose result looks best for its team
export function think(g, rnd = Math.random) {
  if (g.over) return null; const p = g.turn, t = teamOf(p), goalX = t ? 0 : LEN, B = g.bodies(), [bx, by] = g.ball; let best = null, score = -Infinity;
  for (let i = 0; i < 5; i++) { const d = B[t * 5 + i], aimY = WID / 2 + (rnd() - .5) * .16, gx = goalX - bx, gy = aimY - by, gl = Math.hypot(gx, gy), tx = bx - gx / gl * (BR + DR) * .95, ty = by - gy / gl * (BR + DR) * .95, base = Math.atan2(ty - d.y, tx - d.x), far = Math.hypot(tx - d.x, ty - d.y);
    if (t === 0 ? d.x > bx + .05 : d.x < bx - .05) continue; // only discs behind the ball
    for (const da of [-.05, 0, .05]) for (const pw of [Math.min(1, .35 + far * .9), Math.min(1, .55 + far), 1]) { const sim = simulate(B, t * 5 + i, base + da, pw, false), ball = sim.rest[10];
      let v = sim.goal === t ? 1000 : sim.goal === 1 - t ? -1000 : 0; v += (t ? LEN - ball.x : ball.x) * 120 - Math.abs(ball.y - .5) * 20 + (sim.touched ? 30 : -40) + rnd() * 8;
      const ownGoalX = t ? LEN : 0; if (Math.abs(ball.x - ownGoalX) < .3 && ball.y > .3 && ball.y < .7) v -= 120;
      if (v > score) { score = v; best = { t: "flick", i, a: r3(base + da + (rnd() - .5) * .07), p: r3(pw) }; } } }
  if (!best) { const i = 0, d = B[t * 5 + i]; best = { t: 'flick', i, a: r3(Math.atan2(by - d.y, bx - d.x)), p: .6 }; }
  return best;
}
export function applyMove(g, p, a) { if (!a || a.t !== 'flick') return false; return g.flick(p, +a.i, +a.a, +a.p); }
export function sanitize(m) { if (m?.t !== 'flick') return null; const i = m.i | 0, a = +m.a, p = +m.p; if (!Number.isFinite(a) || !Number.isFinite(p) || i < 0 || i > 4) return null; return { t: 'flick', i, a: Math.max(-7, Math.min(7, a)), p: Math.max(0, Math.min(1, p)) }; }
export function waitFor(g, a, res) { if (a.t === 'deal') return 1500; return 600 + (res?.frames?.length || 0) * 20 + (res?.goal >= 0 ? 1800 : 0); }
export const GAME = { id: 'football', min: 2, max: 4, modes: [2, 4], mode: 2 };
export const VARIANTS = ['classic', 'quick'];
export const create = ({ n, rnd, rules }) => new Game({ n, rnd, rules });
