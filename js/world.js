'use strict';
// DIE KRÄFTE DES WALROSSES – Insel: Gelände mit Hügeln, Regionen (Hafen, Eiswald, Glutberg, Schrein), Meer, Deko, NPCs, Kristalle.
(function () {
  const T = THREE, K = window.KD;
  const W = (window.KW = { npcs: {}, crystals: [], beam: null });
  const V = { x: 125, z: -20 }, ISL = 172;
  W.region = (x, z) => (z < -55 && x < 70 ? 'eis' : x > 60 ? 'vulkan' : Math.hypot(x, z) < 38 ? 'mitte' : 'hafen');
  W.ground = (x, z) => {
    const d = Math.hypot(x, z); let h = 1.2 * Math.sin(x * 0.035) * Math.cos(z * 0.03) + 0.8 * Math.sin((x + z) * 0.05) + 1;
    const dv = Math.hypot(x - V.x, z - V.z); if (dv < 50) h += dv > 13 ? (50 - dv) * 0.42 : (50 - 13) * 0.42 - (13 - dv) * 0.35;
    h += Math.max(0, 3 - d * 0.1);
    if (d > ISL) h -= (d - ISL) * 0.35; return h; };
  const add = (o) => (MX.scene.add(o), o);
  W.build = () => {
    MX.groundAt = W.ground; MX.bounds = { x: 0, z: 0, r: ISL + 6 };
    // Gelände
    const N = MX.isTouch ? 120 : 170, g = new T.PlaneGeometry(420, 420, N, N); g.rotateX(-Math.PI / 2);
    const pos = g.attributes.position, col = new Float32Array(pos.count * 3), c = new T.Color();
    for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), z = pos.getZ(i), y = W.ground(x, z); pos.setY(i, y); const r = W.region(x, z), d = Math.hypot(x, z), dv = Math.hypot(x - V.x, z - V.z);
      if (d > ISL - 6) c.set('#e8d8a0'); else if (r === 'eis') c.set(Math.random() < 0.5 ? '#eef4fa' : '#e0eaf4'); else if (r === 'vulkan') c.set(dv < 14 ? '#ff6a1a' : dv < 30 ? '#3a2420' : '#5a3a2a'); else if (r === 'mitte') c.set('#7aaa5a'); else c.set(Math.random() < 0.5 ? '#5aa04a' : '#64aa52');
      col.set([c.r, c.g, c.b], i * 3); }
    g.setAttribute('color', new T.BufferAttribute(col, 3)); g.computeVertexNormals();
    const gm = add(new T.Mesh(g, new T.MeshLambertMaterial({ vertexColors: true }))); gm.receiveShadow = true;
    const sea = add(new T.Mesh(new T.PlaneGeometry(1600, 1600), new T.MeshLambertMaterial({ color: '#2a7ab0', transparent: true, opacity: 0.85 }))); sea.rotation.x = -Math.PI / 2; sea.position.y = -0.6; W.sea = sea;
    const lava = MX.mesh('cyl', MX.mat('#ff6a1a', { basic: true }), V.x, W.ground(V.x, V.z) + 0.15, V.z, 6, 0.2, 6); lava.castShadow = false;
    const P = (x, z) => W.ground(x, z);
    // Hafen: Häuser, Steg, Boote, Leuchtturm
    for (let i = 0; i < 7; i++) { const x = -55 - (i % 4) * 13, z = 78 + Math.floor(i / 4) * 18 + (i % 2) * 4, y = P(x, z); MX.block(x, y - 0.5, z, 7, 4.5, 6, MX.pick(['#e8d8c0', '#d8b8a0', '#c8d8e8'])); MX.mesh('cone', MX.pick(['#a03a2a', '#3a5a8a']), x, y + 5.3, z, 5.6, 2.2, 5.6).rotation.y = Math.PI / 4; }
    for (let k = 0; k < 9; k++) MX.mesh('box', '#8a6a4a', -112 - k * 3, 0.2, 132, 3, 0.3, 4); MX.solid(-124, 132, 27, 4, 0.35);
    MX.mesh('cyl', '#f2f2f2', -140, 6, 95, 2, 12, 2); MX.mesh('cyl', '#c03030', -140, 13, 95, 2.2, 2, 2.2); MX.mesh('sph', MX.mat('#ffe080', { basic: true }), -140, 15, 95, 1.2); MX.solid(-140, 95, 4, 4, 14, P(-140, 95) - 1);
    for (const [x, z] of [[-128, 140], [-120, 118]]) { MX.mesh('box', '#6a4a2a', x, 0, z, 3, 1.2, 7); MX.mesh('box', '#f2f2f2', x, 2.6, z, 0.2, 3.6, 3); }
    // Bäume (Hafen/Mitte rund, Eis Tannen, Vulkan tot)
    for (let i = 0; i < 230; i++) { const a = Math.random() * 6.283, d = 20 + Math.sqrt(Math.random()) * (ISL - 30), x = Math.sin(a) * d, z = Math.cos(a) * d, r = W.region(x, z), y = P(x, z);
      if (Math.hypot(x + 75, z - 100) < 30 || Math.hypot(x, z) < 22 || Math.hypot(x - V.x, z - V.z) < 30 || Math.hypot(x + 20, z + 140) < 20) continue; if (K.CRYSTALS.some(([cx, cz]) => Math.hypot(x - cx, z - cz) < 6)) continue;
      if (r === 'eis') { MX.mesh('cyl', '#5a3a22', x, y + 1, z, 0.3, 2, 0.3); for (let k = 0; k < 3; k++) MX.mesh('cone', k === 2 ? '#f4f8ff' : '#2a5a3a', x, y + 2.4 + k * 1.3, z, 2 - k * 0.5, 2, 2 - k * 0.5); }
      else if (r === 'vulkan') { MX.mesh('cyl', '#2a1a14', x, y + 1.5, z, 0.25, 3, 0.25); MX.mesh('box', '#2a1a14', x + 0.5, y + 2.6, z, 1.2, 0.15, 0.15).rotation.z = 0.6; }
      else { MX.mesh('cyl', '#6a4a2a', x, y + 1.2, z, 0.35, 2.4, 0.35); MX.mesh('sph', MX.pick(['#3a8a3a', '#4a9a3a', '#2e7a34']), x, y + 3.4, z, 1.8, 1.6, 1.8); }
      MX.solid(x, z, 0.8, 0.8, 4, y - 1); }
    // Eissee
    const lake = MX.mesh('cyl', MX.mat('#a8d8f0', { op: 0.9 }), -20, P(-20, -140) + 0.12, -140, 22, 0.1, 22); lake.castShadow = false;
    // Schrein der Gezeiten
    const sy = P(0, 0); MX.mesh('cyl', '#9a9a92', 0, sy + 0.2, 0, 14, 0.4, 14).castShadow = false;
    for (const s of [-1, 1]) { MX.mesh('cyl', '#c0302a', s * 4, sy + 3, 14, 0.4, 6, 0.4); MX.solid(s * 4, 14, 0.9, 0.9, 6, sy); } MX.mesh('box', '#c0302a', 0, sy + 6.2, 14, 10.5, 0.6, 0.8); MX.mesh('box', '#1a1a1a', 0, sy + 6.7, 14, 11.5, 0.4, 1);
    const tusk = MX.mesh('cone', MX.mat('#e8f8ff', { em: '#4ab0ff' }), 0, sy + 3, -4, 0.8, 5, 0.8); W.tusk = tusk; MX.solid(0, -4, 2, 2, 5, sy);
    const lb = MX.label('⛩️ Schrein der Gezeiten', '#ffffff', 1.4); lb.position.set(0, sy + 9, 14); add(lb);
    // NPCs
    for (const [id, n] of Object.entries(K.NPC)) { let m; if (n.dog) { m = dog(); m.scale.setScalar(2.4); } else { const h = MX.human({ top: n.top, hair: n.hair }); m = h.root; add(m); } m.position.set(n.x, P(n.x, n.z), n.z); const l = MX.label(n.n, '#ffd84a', 1); l.position.y = n.dog ? 1.9 : 2.9; m.add(l); const q = MX.label('❗', '#ffd84a', 1.6); q.position.y = n.dog ? 2.6 : 3.7; q.visible = false; m.add(q); W.npcs[id] = { m, q, x: n.x, z: n.z }; }
    // Kristalle
    for (const [x, z] of K.CRYSTALS) { const m = MX.mesh('ico', MX.mat('#40e0ff', { em: '#1080c0' }), x, P(x, z) + 1.5, z, 0.8, 1.2, 0.8); m.visible = false; W.crystals.push({ m, x, z }); }
    // Ziel-Strahl
    W.beam = MX.mesh('cyl', MX.mat('#ffd84a', { basic: true, op: 0.28 }), 0, 30, 0, 1.2, 60, 1.2); W.beam.castShadow = false;
  };
  function dog() { const g = new T.Group(); const c = '#c89a5a'; const m = (geo, cc, a, b, d, sx, sy, sz) => MX.mesh(geo, cc, a, b, d, sx, sy, sz, g); m('sph', c, 0, 0.7, 0, 0.6, 0.55, 0.9); m('sph', c, 0, 1.15, 0.8, 0.42, 0.4, 0.45); for (const s of [-1, 1]) { m('box', '#a87a4a', s * 0.32, 1.35, 0.75, 0.14, 0.4, 0.25); for (const f of [-1, 1]) m('cyl', c, s * 0.3, 0.3, f * 0.5, 0.12, 0.6, 0.12); } m('sph', '#1a1a1a', 0, 1.1, 1.22, 0.09, 0.08, 0.08); MX.scene.add(g); return g; }
  W.dog = dog;
  // Gegner-Modelle
  W.enemyModel = (kind, s) => {
    const E = K.ENEMIES[kind] || {}, g = new T.Group(); const c = E.col || '#888'; const m = (geo, cc, a, b, d, sx, sy, sz) => MX.mesh(geo, cc, a, b, d, sx, sy, sz, g);
    if (kind === 'krabbe') { m('sph', c, 0, 0.45, 0, 0.7, 0.35, 0.55); for (const sd of [-1, 1]) { m('sph', c, sd * 0.85, 0.6, 0.45, 0.28, 0.2, 0.22); for (let k = 0; k < 3; k++) m('box', c, sd * 0.6, 0.2, -0.3 + k * 0.3, 0.6, 0.08, 0.08); m('sph', '#111', sd * 0.2, 0.85, 0.4, 0.08, 0.08, 0.08); } }
    else if (kind === 'wolf') { m('box', c, 0, 0.9, 0, 0.6, 0.6, 1.4); m('box', c, 0, 1.25, 0.85, 0.45, 0.45, 0.55); m('box', '#a0b0c0', 0, 1.1, 1.2, 0.25, 0.2, 0.3); for (const sd of [-1, 1]) { m('cone', c, sd * 0.15, 1.6, 0.8, 0.1, 0.25, 0.1); for (const f of [-1, 1]) m('box', c, sd * 0.2, 0.3, f * 0.5, 0.16, 0.6, 0.16); m('sph', '#40c0ff', sd * 0.12, 1.32, 1.12, 0.06, 0.06, 0.06); } }
    else if (kind === 'golem') { m('box', c, 0, 1.4, 0, 1.4, 1.5, 1); m('box', c, 0, 2.5, 0.1, 0.8, 0.7, 0.7); for (const sd of [-1, 1]) { m('box', c, sd * 0.95, 1.3, 0, 0.45, 1.4, 0.45); m('box', c, sd * 0.35, 0.35, 0, 0.5, 0.7, 0.5); m('sph', MX.mat('#ff8a1a', { basic: true }), sd * 0.18, 2.6, 0.46, 0.08, 0.08, 0.08); } m('box', MX.mat('#ff6a1a', { basic: true }), 0, 1.5, 0.51, 0.6, 0.15, 0.02); }
    g.scale.setScalar(s || 1); MX.scene.add(g); return g;
  };
  W.bossModel = (id) => {
    const B = K.BOSSES[id];
    if (id === 'grimmel') { const g = W.enemyModel('krabbe', B.s); g.traverse((o) => { if (o.isMesh && o.material.color && o.material.color.getHexString() === 'd0502a') o.material = MX.mat(B.col); }); return { root: g }; }
    if (id === 'schatten') { const g = new T.Group(); const m = (geo, cc, a, b, d, sx, sy, sz) => MX.mesh(geo, cc, a, b, d, sx, sy, sz, g); const dk = MX.mat('#1a1428', { em: '#2a0a3a' }); m('sph', dk, 0, 1.3, 0, 1.4, 1.1, 1.8); m('sph', dk, 0, 2.2, 1.2, 0.95, 0.85, 0.85); for (const s of [-1, 1]) { m('cone', '#e8e0ff', s * 0.35, 1.4, 1.9, 0.12, 1.1, 0.12).rotation.x = Math.PI; m('sph', MX.mat('#ff2a6a', { basic: true }), s * 0.38, 2.6, 1.85, 0.13, 0.13, 0.13); } g.scale.setScalar(B.s / 2.2); MX.scene.add(g); return { root: g }; }
    const pal = id === 'bernhard' ? { skin: '#c8e0f0', top: '#4a6a9a', legs: '#2a3a5a', hair: '#e8f4ff' } : { skin: '#c86a3a', top: '#5a1a0a', legs: '#2a0a04', hair: '#ff6a1a' };
    const h = MX.human(Object.assign({ s: B.s }, pal)); MX.scene.add(h.root); return h;
  };
})();
