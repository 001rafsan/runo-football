// What the menu, the rules page and the cards of RUNO Football say and look like
const BIG = { P: 'PULL', D: 'FLICK', L: 'BOUNCE', S: 'GOAL!' }, SUB = { P: 'টানো', D: 'ছোড়ো', L: 'দেয়ালে লাফ', S: 'গোল' };
export default {
  // the menu's mood (vibe.js) and the game's own place (public/home)
  vibe: { name: 'football', motif: 'confetti', start: 'কিক অফ', line: 'গুটি টানো, ছাড়ো, জালে বল জড়াও', vars: { hot: '#38e07a', ink: '#00260f', r: '6px', skew: '-6deg', track: '-.03em' }, keys: [['Enter', 'শুরু'], ['← →', 'কতজন'], ['Esc', 'মেনু']] },
  home: { bg: '#07070a', ember: '#c8ffd8', glow: [0.2, 0.9, 0.45], core: [0.9, 1, 0.9] },
  key: 'football', tag: 'FOOTBALL', top: 'FLICK MATCH', piece: 'শট',
  showcase: [['g', 'P'], ['b', 'D'], ['r', 'S'], ['y', 'L'], ['g', 'D'], ['r', 'P'], ['b', 'S'], ['y', 'P'], ['o', 'L'], ['x', 'back']],
  toss: [['g', 'P'], ['b', 'D'], ['r', 'S'], ['y', 'L'], ['o', 'P'], ['p', 'D'], ['g', 'S'], ['b', 'L']],
  face(g, c, v, K) { K.card(c, BIG[v] || v, v, SUB[v] || ''); },
  modes: { 2: 'এক বনাম এক', 4: 'দুই বনাম দুই' },
  look: {
    classic: {
      2: { title: 'DERBY', chip: 'ফ্লিক ফুটবল · ৩ গোলে জয়', light: ['#c4142f', '#1559c9'], extra: ['টানো', 'গুটি পেছনে টেনে ছাড়ো।'] },
      4: { title: 'TEAMS', chip: 'দুই বনাম দুই · ৩ গোল', light: ['#e0561a', '#1559c9'], extra: ['পালা', 'দলের দুজন পালা করে শট নেয়।'] },
    },
    quick: {
      2: { title: 'SHOOTOUT', chip: 'দ্রুত · ২ গোলে জয়', light: ['#0f86b8', '#c21f6e'], extra: ['২ গোল', 'ছোট ম্যাচ।'] },
      4: { title: 'FIVE-A-SIDE', chip: 'দ্রুত · দুই বনাম দুই', light: ['#d11f2a', '#7c3aed'], extra: ['গোলকিপার', 'গোলের সামনে একটা গুটি রাখো।'] },
    },
  },
  variants: {
    classic: { name: 'ক্লাসিক', cards: '৩ গোলে জয়, ৫০ শট।', last: ['জয়', 'আগে ৩ গোল।'], word: 'DERBY' },
    quick: { name: 'দ্রুত', cards: '২ গোলে জয়, ৩০ শট।', last: ['জয়', 'আগে ২ গোল।'], word: 'SHOOTOUT' },
  },
  rules: `<li>টেবিলের ওপর ফ্লিক ফুটবল: প্রতি দলের পাঁচটা গোল গুটি (ওপরে খেলোয়াড়ের মুখ) আর একটা বল।</li>
<li>পালায় নিজের একটা গুটি চেপে ধরো, উল্টো দিকে পেছনে টানো (তীর দেখাবে কোন দিকে আর কত জোরে), তারপর ছেড়ে দাও। যত বেশি টানবে, তত জোর।</li>
<li>গুটি বলে আর অন্য গুটিতে ধাক্কা খায়, চারপাশের দেয়ালে লাফিয়ে ফেরে। বল দুই পোস্টের মাঝ দিয়ে গোললাইন পার হলে গোল।</li>
<li>গোল হলে দুই দল আবার সাজে, যে দল গোল খেল সে শুরু করে। একটা গুটি গোলের সামনে রাখলে গোলকিপারের কাজ করে।</li>
<li class="rm">ক্লাসিক: আগে ৩ গোল, ৫০ শটের মধ্যে।</li><li class="rc">দ্রুত: আগে ২ গোল, ৩০ শটের মধ্যে।</li>
<li>শট শেষে যে এগিয়ে, সে জেতে; সমান হলে গোল্ডেন গোল। ২ জন (এক বনাম এক) বা ৪ জন (দুই বনাম দুই, পালা করে)।</li>`,
};
