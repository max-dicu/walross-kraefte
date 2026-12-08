'use strict';
// MXA (Maxi D Studio): Outfits + Adventskalender für die MX-Spiele (nutzt advent-core.js wie die anderen Spiele).
// 24 Türchen: Spielwährung + 5 exklusive Outfits (Lebkuchen, Rentier, Schneemann, Wichtel, Gold). Original in _werkzeuge/mx-advent.js.
(function () {
  const A = (window.MXA = {});
  A.SKINS = {
    std: { n: 'Normales Outfit', icon: '👕', l: {} },
    lebkuchen: { n: 'Lebkuchen-Outfit', icon: '🍪', d: 'Braun, knusprig und mit Zuckerguss-Haaren.', l: { skin: '#b8742a', top: '#9a5a20', legs: '#7a4416', hair: '#ffffff', shoes: '#5a3010' } },
    rentier: { n: 'Rentier-Outfit', icon: '🦌', d: 'Brauner Pelz – fast so schnell wie der Schlitten.', l: { top: '#8a5a30', legs: '#5a3a1a', hair: '#5a3a1a', shoes: '#2a1a0a' } },
    schnee: { n: 'Schneemann-Outfit', icon: '⛄', d: 'Ganz in Weiß mit schwarzem Hut.', l: { skin: '#f4f8ff', top: '#ffffff', legs: '#dfe8f4', hair: '#1a1a1a', shoes: '#1a1a1a' } },
    santa: { n: 'Wichtel-Outfit', icon: '🎅', d: 'Rot-weiß mit Bommelmütze.', l: { top: '#c81e1e', legs: '#c81e1e', hair: '#f4f4f4', shoes: '#1a1a1a' } },
    gold: { n: 'Goldenes Outfit', icon: '✨', d: 'Das Hauptgeschenk: du glänzt von Kopf bis Fuß.', l: { top: '#ffd84a', legs: '#c8a020', hair: '#ffe880', shoes: '#a07a10' } }
  };
  A.look = (base, id) => Object.assign({}, base, (A.SKINS[id] || A.SKINS.std).l);
  const DAYS = { 3: 'lebkuchen', 8: 'rentier', 11: 'schnee', 15: 'santa', 24: 'gold' };
  // o: { key, title, S, save, coins(day)->n, coinName, coinIcon, getCoins, addCoins, onSkin, col:[hintergrund, akzent, akzent2], deco }
  A.setup = (o) => {
    const S = o.S; if (!Array.isArray(S.skins)) S.skins = []; if (!S.skin || !A.SKINS[S.skin]) S.skin = 'std';
    if (!window.Advent) return null;
    const ex = (id, kind) => ({ t: 'skin', kind: kind || 'exklusiv', id, icon: A.SKINS[id].icon, name: A.SKINS[id].n, desc: A.SKINS[id].d });
    const R = []; for (let d = 1; d <= 24; d++) R.push(DAYS[d] ? ex(DAYS[d]) : Object.assign({ t: 'coins', n: o.coins(d) }, d === 6 || d === 20 ? { icon: '💰' } : {}));
    const c = o.col;
    const adv = Advent.create({
      key: o.key, title: o.title, coinName: o.coinName, coinIcon: o.coinIcon,
      theme: { style: 'toy', particles: 'snow', music: 'happy', bg: 'linear-gradient(180deg,' + c[0] + ',#14182c 70%)', bgSolid: c[0], text: '#fff6e4', acc: c[1], acc2: c[2], door: c[2], door2: '#2a8a5a', inside: 'radial-gradient(circle,#fff6e4,' + c[1] + ' 70%,#6a4a10)', num: '#ffffff', font: 'system-ui,Arial,sans-serif', tfont: 'system-ui,Arial,sans-serif', nfont: 'system-ui,Arial,sans-serif', rad: '14px', card: 'linear-gradient(170deg,#262c48,#141828)', ray: 'rgba(255,216,74,.35)', deco: o.deco || ['🎄', '⭐', '🎁'], burst: [c[1], c[2], '#ffffff', '#5aff8a'], amount: 110 },
      rewards: R,
      getCoins: o.getCoins, addCoins: (n) => { o.addCoins(n); o.save(); },
      grant: (id) => { if (!S.skins.includes(id)) S.skins.push(id); o.save(); },
      equip: (id) => { if (id !== 'std' && !S.skins.includes(id)) return; S.skin = id; o.save(); if (o.onSkin) o.onSkin(); },
      equipped: () => S.skin, owns: (id) => id === 'std' || S.skins.includes(id),
      ownedList: () => (S.skins.length ? ['std'].concat(S.skins) : []).filter((id) => A.SKINS[id]).map((id) => ({ id, icon: A.SKINS[id].icon, name: A.SKINS[id].n })),
      invTitle: '🎄 Deine Outfits', equipText: ' ist jetzt angezogen!', invNote: 'Antippen zum Anziehen.', invEmpty: 'Noch keine Outfits – öffne Türchen!', equipBtn: '👕 Jetzt anziehen',
      onToggle: (on) => { MX.uiOpen = !!on; MX.keys = {}; }
    });
    return adv;
  };
})();
