// What RUNO Football shows: the score, shots left, golden goal, and a hint to pull back a disc and let go
import { teamOf } from './engine.js';
import { TEAM } from './board.js';
const bn = n => String(n).replace(/\d/g, d => '০১২৩৪৫৬৭৮৯'[d]), TN = ['লাল', 'নীল'];
export default {
  tapRolls: false,
  badge: (G, p) => bn(G.goals[teamOf(p)]),
  made: (G, p) => G.goals[teamOf(p)] > G.goals[1 - teamOf(p)],
  color: (G, p) => TEAM[teamOf(p)],
  status(G, p, me, on) { if (on && !G.over) return 'শট নিচ্ছে'; return `${TN[teamOf(p)]} দল · ${bn(G.goals[teamOf(p)])} গোল`; },
  score(G, name, me) {
    const t = teamOf(me); let h = `<b>${TN[0]} ${bn(G.goals[0])} - ${bn(G.goals[1])} ${TN[1]}</b> · তুমি ${TN[t]} দল · ${bn(G.target)} গোলে জয়`;
    h += G.golden ? '<br><b>গোল্ডেন গোল!</b> যে আগে গোল দেবে, সে জিতবে' : `<br>শট বাকি ${bn(Math.max(0, G.limit - G.shots))}`;
    if (!G.over && G.turn === me) h += '<br>তোমার একটা গুটি চেপে ধরে পেছনে টানো, তারপর ছেড়ে দাও';
    return h;
  },
  buttons: () => [],
  botWait: () => 700,
  why: () => 'এখন তোমার পালা নয়',
  async show(ctx, p, a, res) {
    const { sfx } = ctx; if (!res?.frames) return;
    sfx.tick();
    if (res.goal >= 0) { sfx.special(); ctx.burst('গোল!', TEAM[res.goal]); if (teamOf(p) === res.goal) { ctx.say(p, 'গোওওল!', 'joy'); ctx.act(p, 'joy', 1.2); } else ctx.say(p, 'আত্মঘাতী গোল!', 'cry'); }
    else if (!res.touched) ctx.say(p, 'বলে লাগল না', 'cry');
    if (res.golden) ctx.toast('সমান! এখন গোল্ডেন গোল');
    await ctx.sleep(150);
  },
  end(G) { const rows = [...Array(G.n).keys()].sort((a, b) => (G.winners.includes(b) ? 1 : 0) - (G.winners.includes(a) ? 1 : 0)).map(p => [p, G.winners.includes(p) ? 'জয়ী' : 'হার', `${TN[teamOf(p)]} দল · ${bn(G.goals[teamOf(p)])} গোল`]); return { rows, goal: `${bn(G.target)} গোল আগে দাও` }; },
};
