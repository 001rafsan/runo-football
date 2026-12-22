// The football board: a pitch of 9 striped zones, two goals, five pawns a side that shift with the ball, and a die.
import { THREE, PI, V, INK, ink, lights, slab, piece, recolor, clock, hop, pulse, boardRoot, inkText, die as makeDie } from './kit3d.js';
import { ZONES } from './engine.js';

export const TEAM = ['#e5233a', '#1f78e0'];
const W = 7.2, D = 4.1, ZW = W / ZONES;
function paint(g, w, h) {
  const z = w / ZONES; for (let i = 0; i < ZONES; i++) { g.fillStyle = i % 2 ? '#3aa64c' : '#45b558'; g.fillRect(i * z, 0, z + 1, h); }
  g.strokeStyle = '#fff'; g.lineWidth = 7; g.strokeRect(14, 14, w - 28, h - 28); g.beginPath(); g.moveTo(w / 2, 14); g.lineTo(w / 2, h - 14); g.stroke();
  g.beginPath(); g.arc(w / 2, h / 2, h * .16, 0, 7); g.stroke(); g.fillStyle = '#fff'; g.beginPath(); g.arc(w / 2, h / 2, 8, 0, 7); g.fill();
  for (const s of [0, 1]) { const x = s ? w - 14 : 14, dx = s ? -1 : 1; g.strokeRect(s ? x - z * 1.3 : x, h * .22, z * 1.3, h * .56); g.strokeRect(s ? x - z * .55 : x, h * .36, z * .55, h * .28); g.beginPath(); g.arc(x + dx * z * 1.3, h / 2, h * .1, s ? PI / 2 : -PI / 2, s ? PI * 1.5 : PI / 2); g.stroke(); }
  g.save(); g.globalAlpha = .18; inkText(g, 'RUNO', w * .25, h / 2, h * .2, '#fff'); inkText(g, 'FOOTBALL', w * .75, h / 2, h * .13, '#fff'); g.restore();
  g.lineWidth = 9; g.strokeStyle = INK; g.strokeRect(4, 4, w - 8, h - 8);
}
export function createBoard({ scene, camera }) {
  lights(scene);
  const root = boardRoot(scene, .3), C = clock(); slab(root, W, D, paint, { edge: '#163a20' });
  const zx = z => (z + .5) * ZW - W / 2;
  // goals: a white frame with a net behind each end
  for (const s of [-1, 1]) {
    const g = new THREE.Group(), white = new THREE.MeshLambertMaterial({ color: '#fff' });
    for (const [x, y, z, sx, sy, sz] of [[0, .32, -.5, .06, .6, .06], [0, .32, .5, .06, .6, .06], [0, .62, 0, .06, .06, 1.06]]) { const m = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), white), o = new THREE.Mesh(m.geometry, ink); o.scale.setScalar(1.25); m.position.set(x, y, z); o.position.copy(m.position); g.add(o, m); }
    const net = new THREE.Mesh(new THREE.PlaneGeometry(1, .6, 8, 5), new THREE.MeshBasicMaterial({ color: '#ffffff', wireframe: true, transparent: true, opacity: .55 })); net.rotation.y = PI / 2; net.position.set(s * .25, .32, 0); g.add(net);
    g.position.set(s * (W / 2 + .02), .13, 0); root.add(g);
  }
  const pawns = [[], []]; for (let t = 0; t < 2; t++) for (let k = 0; k < 5; k++) { const o = piece(TEAM[t], k ? 'pawn' : 'cyl', { scale: k ? .7 : .62 }); root.add(o); pawns[t].push(o); }
  const ball = piece('#fbf8ef', 'ball', { scale: .5 }); root.add(ball);
  const dice = makeDie(root, C, { size: .34 }); dice.mesh.position.set(0, .4, D / 2 + .05);
  let state = null;
  const feet = G => { const p = spots(G.ball, G.zone, true)[3].clone(); p.x += G.ball === 0 ? .2 : -.2; return p; }; // the ball at the feet of the player on it
  // where each pawn of team t stands with the ball in zone z (team 0 attacks +x)
  function spots(t, z, has) {
    const dir = t === 0 ? 1 : -1, own = t === 0 ? 0 : ZONES - 1, lanes = [-.32, -.11, .11, .32].map(v => v * D);
    const base = has ? [z - 2 * dir, z - dir, z, z + dir] : [z - dir, z, z + dir * .5, z + 2 * dir].map(v => v - dir);
    const out = [V(zx(own) - dir * ZW * .25, .13, 0)];
    base.forEach((x, i) => { const c = Math.max(.2, Math.min(ZONES - 1.2, x)); out.push(V(zx(c) + (i % 2 ? .12 : -.12) * dir, .13, lanes[i] * (has ? 1 : .9))); });
    return out;
  }
  function arrange(G, animate) {
    const jobs = [];
    for (let t = 0; t < 2; t++) spots(t, G.zone, G.ball === t).forEach((p, k) => { const o = pawns[t][k]; if (animate) { const a = o.position.clone(); jobs.push(C.tween(.45, e => o.position.lerpVectors(a, p, e))); } else o.position.copy(p); });
    return Promise.all(jobs);
  }
  return {
    root,
    async sync(G, me, { instant = false, res, a } = {}) {
      root.rotation.y = me % 2 === 1 ? PI : 0; // your team always attacks to the right
      if (!instant && res && res.die) {
        const dir = res.team === 0 ? 1 : -1, from = ball.position.clone();
        if (res.goal) { const net = V(dir * (W / 2 + .2), .4, (Math.random() - .5) * .6); await C.tween(.6, e => { ball.position.lerpVectors(from, net, e); ball.position.y = .35 + Math.sin(PI * e) * .8; }); await C.wait(.4); }
        else if (res.saved) { const keeper = V(dir * (W / 2 - ZW * .4), .2, 0); await C.tween(.45, e => { ball.position.lerpVectors(from, keeper, e); ball.position.y = .25 + Math.sin(PI * e) * .5; }); }
        else { const to = feet(G); if (res.lost) to.copy(from).add(V(dir * ZW * .3, 0, 0)); await hop(C, ball, to, { h: res.kind === 'long' ? 1.1 : .25, dur: res.kind === 'long' ? .55 : .35 }); }
      }
      state = G; await arrange(G, !instant); ball.position.copy(feet(G));
    },
    hilite(G, me, on) { pawns.forEach((ps, t) => ps.forEach((o, k) => { o.userData.ring.visible = on && t === G.ball && k === 3; })); },
    async roll(v, ms) { await dice.roll(v, ms); },
    show(v) { dice.show(v); },
    update(dt, T) { C.update(dt); pulse(pawns.flat(), T); },
    clear() { pawns.flat().forEach(o => { o.userData.ring.visible = false; }); },
  };
}
