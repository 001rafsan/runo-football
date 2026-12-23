// The football pitch on the table: striped grass, white lines, a goal with a net at each end, five discs a side with the
// players' faces on top, and the ball. Your goal is always nearest you. On your turn press on one of your discs, pull
// back like a slingshot (the arrow shows where and how hard) and let go.
import { THREE, PI, V, INK, ink, lights, slab, clock, boardRoot, ground } from './kit3d.js';
import { LEN, WID, DR, BR, MOUTH, DEPTH, teamOf } from './engine.js';
import { CAST, faceUrl } from './characters.js';
import { L } from './scene.js';

export const TEAM = ['#e5233a', '#1f78e0'];
const S = 3.3, PULL = .3;
const W = (x, y, h = 0) => V((y - .5) * S, .14 + h, (LEN / 2 - x) * S);
function paint(g, w, h) {
  const k = w / (WID * S + .9), ox = .45 * k, oz = (h - LEN * S * k) / 2, P = (x, y) => [ox + y * S * k, oz + (LEN - x) * S * k];
  g.fillStyle = '#2f7d3c'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 10; i++) { g.fillStyle = i % 2 ? '#3f9a4a' : '#47a852'; const [x0, y0] = P(LEN - i * LEN / 10, 0), [, y1] = P(LEN - (i + 1) * LEN / 10, 0); g.fillRect(x0, y0, WID * S * k, y1 - y0); }
  g.strokeStyle = '#ffffff'; g.lineWidth = 6; const [ax, ay] = P(LEN, 0), [bx, by] = P(0, WID); g.strokeRect(ax, ay, bx - ax, by - ay);
  g.beginPath(); g.moveTo(...P(LEN / 2, 0)); g.lineTo(...P(LEN / 2, WID)); g.stroke(); g.beginPath(); g.arc(...P(LEN / 2, .5), .14 * S * k, 0, 7); g.stroke();
  for (const end of [0, LEN]) { const s = end ? -1 : 1; for (const [d, half] of [[.22, .3], [.08, .14]]) { const [x0, y0] = P(end, .5 - half), [x1, y1] = P(end + s * d, .5 + half); g.strokeRect(Math.min(x0, x1), Math.min(y0, y1), Math.abs(x1 - x0), Math.abs(y1 - y0)); } }
  g.fillStyle = '#fff'; g.beginPath(); g.arc(...P(LEN / 2, .5), 8, 0, 7); g.fill();
  g.save(); g.globalAlpha = .18; g.font = `${Math.round(.16 * S * k)}px "Lilita One",Impact,sans-serif`; g.textAlign = 'center'; g.fillText('RUNO', ...P(LEN * .25, .5)); g.fillText('RUNO', ...P(LEN * .75, .5)); g.restore();
  g.lineWidth = 10; g.strokeStyle = INK; g.strokeRect(5, 5, w - 10, h - 10);
}
// a disc face: the character's head cut from its picture onto a coloured disc
function faceTex(char, color) {
  const k = document.createElement('canvas'); k.width = k.height = 256; const g = k.getContext('2d'); const T = new THREE.CanvasTexture(k); T.colorSpace = THREE.SRGBColorSpace;
  const base = () => { g.fillStyle = color; g.beginPath(); g.arc(128, 128, 126, 0, 7); g.fill(); g.fillStyle = '#ffffff'; g.beginPath(); g.arc(128, 128, 104, 0, 7); g.fill(); };
  base(); T.needsUpdate = true;
  const c = CAST[char]; if (c) { const img = new Image(); img.onload = () => { base(); g.save(); g.beginPath(); g.arc(128, 128, 100, 0, 7); g.clip(); const [hx, hy, hr] = c.head, s = 200 / (hr * 1.05); g.drawImage(img, 128 - hx * s, 128 - hy * s, img.width * s * (c.size[0] / img.width), img.height * s * (c.size[1] / img.height)); g.restore(); g.lineWidth = 8; g.strokeStyle = INK; g.beginPath(); g.arc(128, 128, 102, 0, 7); g.stroke(); T.needsUpdate = true; }; img.src = faceUrl(char); }
  return T;
}
export function createBoard({ scene, camera }) {
  lights(scene);
  const root = boardRoot(scene, .3), C = clock(); slab(root, WID * S + .9, LEN * S + 1.1, paint, { px: 1400, edge: '#1f4a26', rim: .26 });
  // goals: posts, bar and a net box behind the line
  const postM = new THREE.MeshLambertMaterial({ color: '#ffffff' }), netM = new THREE.MeshBasicMaterial({ color: '#ffffff', wireframe: true, transparent: true, opacity: .5 });
  for (const end of [0, LEN]) { const s = end ? 1 : -1, g = new THREE.Group(), gw = (MOUTH[1] - MOUTH[0]) * S, gd = DEPTH * S + .05;
    for (const y of MOUTH) { const p = new THREE.Mesh(new THREE.CylinderGeometry(.03, .03, .32, 8), postM); p.position.copy(W(end, y, .16)); g.add(p); }
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(.03, .03, gw, 8).rotateZ(PI / 2), postM); bar.position.copy(W(end, .5, .32)); g.add(bar);
    const net = new THREE.Mesh(new THREE.BoxGeometry(gw, .32, gd, 6, 3, 2), netM); net.position.copy(W(end + s * gd / S / 2, .5, .16)); g.add(net); root.add(g); }
  // discs and ball
  const discGeo = new THREE.CylinderGeometry(DR * S, DR * S, .09, 32), sideM = TEAM.map(c => new THREE.MeshLambertMaterial({ color: c }));
  let chars = ['shark', 'monster', 'gecko', 'cat'];
  const discs = [...Array(10)].map((_, k) => { const t = k < 5 ? 0 : 1, top = new THREE.MeshBasicMaterial({ map: faceTex(chars[t], TEAM[t]) }), m = new THREE.Mesh(discGeo, [sideM[t], top, sideM[t]]); const o = new THREE.Mesh(discGeo, ink); o.scale.set(1.08, 1.25, 1.08); m.add(o);
    const ring = new THREE.Mesh(new THREE.RingGeometry(DR * S * 1.15, DR * S * 1.4, 32).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ color: '#fff36a', transparent: true, opacity: .9, depthWrite: false })); ring.position.y = -.04; ring.visible = false; m.add(ring); m.userData.ring = ring; m.castShadow = true; root.add(m); return m; });
  const ballTex = (() => { const k = document.createElement('canvas'); k.width = 128; k.height = 64; const g = k.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 128, 64); g.fillStyle = INK; for (let i = 0; i < 8; i++) { g.beginPath(); g.arc(8 + i * 16, i % 2 ? 18 : 46, 7, 0, 7); g.fill(); } return new THREE.CanvasTexture(k); })();
  const ball = new THREE.Mesh(new THREE.SphereGeometry(BR * S * 1.15, 20, 14), new THREE.MeshLambertMaterial({ map: ballTex })); { const o = new THREE.Mesh(ball.geometry, ink); o.scale.setScalar(1.12); ball.add(o); } ball.castShadow = true; root.add(ball);
  // the aim arrow and dotted guide
  const arrowM = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .95, depthWrite: false });
  const arrow = new THREE.Group(); { const shaft = new THREE.Mesh(new THREE.PlaneGeometry(1, .07).rotateX(-PI / 2).translate(.5, 0, 0), arrowM), head = new THREE.Mesh(new THREE.CircleGeometry(.12, 3).rotateX(-PI / 2), arrowM); arrow.add(shaft, head); arrow.userData = { shaft, head }; } arrow.visible = false; root.add(arrow);
  const pullLine = new THREE.Mesh(new THREE.PlaneGeometry(1, .025).rotateX(-PI / 2).translate(.5, 0, 0), new THREE.MeshBasicMaterial({ color: '#ffd84a', transparent: true, opacity: .8, depthWrite: false })); pullLine.visible = false; root.add(pullLine);
  let state = null, me = 0, on = false, busy = false, drag = null;
  const put = (m, x, y, h = .045) => m.position.copy(W(x, y, h));
  function placeAll(G) { G.pos.forEach(([x, y], k) => put(discs[k], x, y)); put(ball, G.ball[0], G.ball[1], BR * S * 1.15 - .14 + .14); glow(); }
  function glow() { const G = state; discs.forEach(d => { d.userData.ring.visible = false; }); if (!G || G.over || !on || busy) return; for (const k of G.mine(me)) discs[k].userData.ring.visible = true; }
  function setAim(k, a, p) { const d = discs[k].position, len = (.15 + p * .55) * S * .55; arrow.visible = true; arrow.position.set(d.x, .2, d.z); const wa = Math.atan2(-Math.sin(a) * 0 + 0, 0); void wa;
    // field angle -> world: field x runs to -z, field y runs to +x
    const dx = Math.sin(a), dz = -Math.cos(a), ang = Math.atan2(-dz, dx); arrow.rotation.y = ang; arrow.userData.shaft.scale.x = len; arrow.userData.head.position.set(len, 0, 0); arrow.userData.head.rotation.y = 0;
    arrowM.color.setHSL((1 - p) * .33, 1, .55); }
  async function play(res) {
    busy = true; arrow.visible = pullLine.visible = false; glow(); const F = res.frames, n = F.length, objs = [...discs, ball];
    await C.tween(n / 50, e => { const f = e * (n - 1), k = Math.floor(f), t = f - k, A = F[k], B = F[Math.min(n - 1, k + 1)];
      objs.forEach((o, j) => { const x = A[j * 2] + (B[j * 2] - A[j * 2]) * t, y = A[j * 2 + 1] + (B[j * 2 + 1] - A[j * 2 + 1]) * t; put(o, x, y, o === ball ? BR * S * 1.15 : .045); if (o === ball) { ball.rotation.x += .2; ball.rotation.z += .13; } }); });
    await C.wait(res.goal >= 0 ? .9 : .25); busy = false;
  }
  return {
    root,
    seats(list) { chars = list; discs.forEach((d, k) => { const t = k < 5 ? 0 : 1, who = list[t] || 'shark'; d.material[1].map?.dispose(); d.material[1].map = faceTex(who, TEAM[t]); d.material[1].needsUpdate = true; }); },
    async sync(G, viewer, { instant = false, res, a } = {}) {
      me = viewer; root.rotation.y = teamOf(me) ? PI : 0;
      if (!instant && res?.frames && a?.t === 'flick') await play(res);
      state = G; placeAll(G);
    },
    hilite(G, viewer, v) { me = viewer; state = G; on = v; glow(); },
    pointer(type, { x, y, G, can, choose }) {
      if (type === 'up') { if (!drag) return false; const d = drag; drag = null; arrow.visible = pullLine.visible = false; if (d.p > .06 && can && on && !busy) choose({ t: 'flick', i: d.k - teamOf(me) * 5, a: d.a, p: Math.round(d.p * 1000) / 1000 }); return true; }
      if (!can || !on || busy || !G || G.over) return type === 'move' ? '' : false;
      const pt = ground(camera, root, x, y, .18); if (!pt) return type === 'move' ? '' : false;
      const fy = pt.x / S + .5, fx = LEN / 2 - pt.z / S;
      if (type === 'down') { let best = -1, bd = DR * 2.2; for (const k of G.mine(me)) { const [px, py] = G.pos[k], d = Math.hypot(px - fx, py - fy); if (d < bd) { bd = d; best = k; } } if (best < 0) return false; drag = { k: best, a: 0, p: 0 }; return true; }
      if (drag) { const [px, py] = G.pos[drag.k], ux = fx - px, uy = fy - py, len = Math.hypot(ux, uy); drag.p = Math.min(1, Math.max(0, (len - DR * .5) / PULL)); drag.a = Math.atan2(-uy, -ux); if (drag.p > .02) setAim(drag.k, drag.a, drag.p); else arrow.visible = false;
        const from = discs[drag.k].position, to = W(fx, fy, .06); pullLine.visible = drag.p > .02; pullLine.position.set(from.x, .19, from.z); pullLine.scale.x = from.distanceTo(new THREE.Vector3(to.x, from.y, to.z)); pullLine.rotation.y = Math.atan2(-(to.z - from.z), to.x - from.x); return 'grabbing'; }
      for (const k of G.mine(me)) { const [px, py] = G.pos[k]; if (Math.hypot(px - fx, py - fy) < DR * 2.2) return 'grab'; } return '';
    },
    drag: () => !!drag || on,
    screen(k) { const w = discs[k].getWorldPosition(V(0, 0, 0)).project(camera); return [(w.x + 1) / 2 * innerWidth, (1 - w.y) / 2 * innerHeight]; },
    update(dt, T) { root.scale.setScalar(L.tall ? 1.3 : 1); root.position.z = L.tall ? -.05 : .25; C.update(dt); const s = 1 + Math.sin(T * 6) * .08; discs.forEach(d => { if (d.userData.ring.visible) d.userData.ring.scale.set(s, 1, s); }); },
    clear() { on = false; drag = null; arrow.visible = pullLine.visible = false; glow(); },
  };
}
