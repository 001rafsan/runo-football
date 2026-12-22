// What RUNO Football shows: the score and the clock, whose ball, and the move buttons with their odds
import { MOVES, shotNeed, ZONES } from './engine.js';
import { TEAM } from './board.js';
const bn = n => String(n).replace(/\d/g, d => '০১২৩৪৫৬৭৮৯'[d]), TN = ['লাল দল', 'নীল দল'];
const odds = need => `${bn(7 - need)}/৬`;
export default {
  tapRolls: false,
  badge: (G, p) => bn(G.goals[p % 2]),
  made: (G, p) => G.ball === p % 2,
  color: (G, p) => TEAM[p % 2],
  status(G, p, me, on) { if (G.over) return TN[p % 2]; return on ? 'বল পায়ে' : G.ball === p % 2 ? 'আক্রমণে' : 'রক্ষণে'; },
  score(G, name, me) {
    const pr = G.prog(), where = pr >= 7 ? 'বক্সের কাছে' : pr >= 5 ? 'প্রতিপক্ষের অর্ধে' : pr >= 3 ? 'মাঝমাঠে' : 'নিজের অর্ধে';
    return `<b>${TN[0]} ${bn(G.goals[0])} - ${bn(G.goals[1])} ${TN[1]}</b><br>সময় ${bn(G.minute())}' · বল ${TN[G.ball]}-এর, ${where}<br>তুমি: ${TN[me % 2]}`;
  },
  buttons(G, me, mine) {
    if (G.over || G.turn !== me) return [];
    const b = [['pass', ''], ['dribble', 'blue'], ['long', 'alt']].map(([k, cls]) => ({ html: `${MOVES[k].name}<small>${bn(MOVES[k].gain)} ঘর · সফল ${odds(MOVES[k].need)}</small>`, a: { t: k }, cls }));
    if (G.canShoot()) b.unshift({ html: `শট!<small>গোলের সম্ভাবনা ${odds(shotNeed(G.prog()))}</small>`, a: { t: 'shoot' }, cls: 'red' });
    return b;
  },
  botWait: () => 800,
  async show(ctx, p, a, res) {
    const { sfx } = ctx; if (!res) return;
    const nm = MOVES[res.kind].name;
    if (res.goal) { sfx.win(); ctx.burst('গোওওল!', '#ffe14a'); ctx.act(p, 'joy', 2); ctx.say(p, 'গোল!', 'joy'); }
    else if (res.saved) { sfx.hit(2); ctx.burst('সেভ!', '#7fe0ff'); ctx.say(p, 'কিপার আটকে দিল', 'cry'); }
    else if (res.lost) { sfx.no(); ctx.say(p, `${nm} হলো না, বল হাতছাড়া`, 'cry'); }
    else { sfx.play(); ctx.say(p, res.skill ? `দারুণ ${nm}! এক ঘর বেশি` : `${nm} সফল`, res.skill ? 'joy' : ''); }
    if (res.half) { await ctx.sleep(700); ctx.burst('বিরতি', '#fff'); }
    await ctx.sleep(250);
  },
  end(G, me, name) {
    const tie = G.goals[0] === G.goals[1], rows = [...Array(G.n).keys()].sort((a, b) => G.goals[b % 2] - G.goals[a % 2]).map(p => [p, `${bn(G.goals[p % 2])} গোল`, `${TN[p % 2]} · ${bn(G.scorers.filter(s => s.p === p).length)}টা নিজে`]);
    return { title: tie ? 'ড্র!' : null, rows, goal: `ফল: ${TN[0]} ${bn(G.goals[0])} - ${bn(G.goals[1])} ${TN[1]}` };
  },
};
