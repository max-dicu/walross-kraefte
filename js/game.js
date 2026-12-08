'use strict';
// DIE KRÄFTE DES WALROSSES – Spiellogik: Maxi, Kräfte, Formen, Level, Gegner, Bosse, 8-Kapitel-Story, Dialoge, Speichern.
(function () {
  const K = window.KD, W = window.KW, P = MX.P, T = THREE;
  const KEY = 'walrosskraefte-v1';
  const DEF = { ch: 0, st: 0, prog: 0, lvl: 1, xp: 0, powers: [], forms: ['normal'], form: 'normal', pos: null, crystals: [], kills: 0, done: false, playT: 0, vol: 1, skin: 'std', skins: [] };
  const S = MX.load(KEY, DEF);
  const G = (window.KG = { S, state: 'menu', foes: [], boss: null, dlg: null, cds: {}, hp: 100, en: 100, inv: 0, deadT: 0 });
  const save = () => { S.pos = { x: P.x, z: P.z }; MX.save(KEY, S); }; G.save = save;
  const maxHp = () => 100 + (S.lvl - 1) * 25, baseDmg = () => 10 + (S.lvl - 1) * 5, F = () => K.FORMS[S.form] || K.FORMS.normal;
  const needXp = () => Math.floor(60 * Math.pow(S.lvl, 1.45));
  const step = () => { const c = K.CHAPTERS[S.ch]; return c && c.steps[S.st]; }; G.step = step;

  // ---------- Maxi ----------
  let hero = null; const cape = [];
  const BASE = { skin: '#f0c8a0', top: '#2a5ab0', legs: '#1a2a4a', hair: '#4a2a14' }; const look = () => (window.MXA ? MXA.look(BASE, S.skin) : BASE);
  function buildHero() { if (hero) MX.scene.remove(hero.root); cape.length = 0; hero = MX.human(look()); MX.scene.add(hero.root);
    const cp = MX.mesh('box', '#7a5a4a', 0, 1.2, -0.25, 0.7, 1.1, 0.06, hero.body); cape.push(cp); for (const s of [-1, 1]) MX.mesh('cone', '#fffbea', s * 0.09, 1.72, 0.23, 0.035, 0.18, 0.035, hero.body).rotation.x = Math.PI;
    const l = MX.label('Maxi', '#9ad8ff', 0.8); l.position.y = 2.7; hero.root.add(l); applyForm(); }
  function applyForm() { const f = F(); hero.root.scale.setScalar(f.size); hero.P.torso.material = MX.mat(f.tint || look().top); P.r = 0.45 * f.size; P.hgt = 2 * f.size; MX.cam.dist = Math.max(MX.cam.dist, 8 * f.size); }

  // ---------- HUD / Knöpfe ----------
  const hud = MX.ui('kHud', 'left:10px;top:8px;width:min(260px,44vw);font:700 14px system-ui,Arial;pointer-events:none');
  const quest = MX.ui('kQuest', 'right:10px;top:8px;width:min(300px,46vw);background:rgba(6,10,24,.62);padding:8px 12px;border-radius:12px;font:700 14px system-ui,Arial;pointer-events:none');
  const dlg = MX.ui('kDlg', 'left:50%;bottom:16px;transform:translateX(-50%);width:min(640px,94vw);background:rgba(8,12,28,.92);border:2px solid #9ad8ff;border-radius:16px;padding:12px 16px;font:600 17px system-ui,Arial;display:none;z-index:40;cursor:pointer');
  const PB = {};
  PB.attack = MX.btn('👊', () => G.punch(), { big: true });
  for (const id of Object.keys(K.POWERS)) PB[id] = MX.btn(K.POWERS[id].n.split(' ')[0], () => G.power(id));
  PB.form = MX.btn('🔄', () => G.cycleForm()); PB.jump = MX.btn('⬆️', () => { MX.jumpReq = true; });
  function syncBtns() { for (const id of Object.keys(K.POWERS)) PB[id].style.display = S.powers.includes(id) ? '' : 'none'; PB.form.style.display = S.forms.length > 1 ? '' : 'none'; }
  const bar = (v, max, c) => '<div class="mxBar" style="margin:2px 0 5px"><i style="width:' + Math.max(0, Math.min(100, v / max * 100)) + '%;background:' + c + '"></i></div>';
  function drawHud() {
    let h = 'Lv ' + S.lvl + ' · ' + F().n + bar(S.xp, needXp(), '#ffd84a') + '❤ ' + Math.ceil(G.hp) + '/' + maxHp() + bar(G.hp, maxHp(), '#ff5a5a') + '⚡ Energie' + bar(G.en, 100, '#40c8ff') + (window.MXNet && MXNet.near ? '<span style="color:#5aff8a">👥 Team-Bonus: +25 % XP</span>' : '');
    const pw = S.powers.map((id) => { const cd = G.cds[id] || 0; return '<span style="opacity:' + (cd > 0 ? 0.45 : 1) + '">' + K.POWERS[id].n.split(' ')[0] + (MX.isTouch ? '' : ' ' + K.POWERS[id].key) + (cd > 0 ? ' ' + cd.toFixed(0) : '') + '</span>'; }).join(' · ');
    hud.innerHTML = h + (pw ? '<div>' + pw + '</div>' : '') + (G.inv > 0 ? '<div>🛡️ Schild ' + G.inv.toFixed(1) + 's</div>' : '');
    const c = K.CHAPTERS[S.ch], s = step();
    if (!c) { quest.innerHTML = '🏆 <b>Geschichte geschafft!</b><br>Freies Spiel – sammle Level. ' + K.REGIONS[W.region(P.x, P.z)]; return; }
    let pr = ''; if (s.t === 'kill' || s.t === 'trial' || s.t === 'collect') pr = ' (' + S.prog + '/' + s.n + ')';
    const tg = target(); let dir = ''; if (tg) { const dx = tg.x - P.x, dz = tg.z - P.z, d = Math.hypot(dx, dz); const fx = -Math.sin(MX.cam.yaw), fz = -Math.cos(MX.cam.yaw); const ang = Math.atan2(dx * -fz + dz * fx, dx * fx + dz * fz); dir = '<div style="margin-top:4px"><span style="display:inline-block;transform:rotate(' + ang + 'rad)">⬆️</span> ' + Math.round(d) + ' m</div>'; }
    quest.innerHTML = '<div style="color:#ffd84a">' + c.n + '</div>' + s.txt + pr + dir + '<div style="color:#9ab;font-size:12px">' + K.REGIONS[W.region(P.x, P.z)] + '</div>';
  }
  function target() { const s = step(); if (!s) return null; if (s.t === 'talk') return K.NPC[s.npc]; if (s.t === 'reach') return s; if (s.t === 'boss') return K.BOSSES[s.b]; if (s.t === 'collect') { const c = W.crystals.find((q, i) => !S.crystals.includes(i)); return c; } if (s.t === 'kill') return { x: { krabbe: -60, wolf: -30, golem: 100 }[s.e], z: { krabbe: 110, wolf: -110, golem: 10 }[s.e] }; return null; }

  // ---------- Dialog ----------
  function say(lines, done) { G.dlg = { lines, i: 0, done }; dlg.style.display = 'block'; showDlg(); MX.sfx.click(); }
  function showDlg() { const d = G.dlg; dlg.innerHTML = d.lines[d.i] + '<div style="text-align:right;color:#9ad8ff;font-size:13px;margin-top:6px">' + (MX.isTouch ? 'Tippen' : 'E / Klick') + ' ▶</div>'; }
  function nextDlg() { const d = G.dlg; if (!d) return; d.i++; MX.sfx.click(); if (d.i >= d.lines.length) { G.dlg = null; dlg.style.display = 'none'; if (d.done) d.done(); } else showDlg(); }
  dlg.addEventListener('click', (e) => { e.stopPropagation(); nextDlg(); });
  G.nextDlg = nextDlg;

  // ---------- Story ----------
  function give(gv) { if (!gv) return; if (gv.power && !S.powers.includes(gv.power)) { S.powers.push(gv.power); MX.banner('✨ NEUE KRAFT', K.POWERS[gv.power].n + ' – ' + K.POWERS[gv.power].desc, 3500); } if (gv.form && !S.forms.includes(gv.form)) { S.forms.push(gv.form); MX.banner('✨ NEUE FORM', K.FORMS[gv.form].n + ' – ' + K.FORMS[gv.form].desc, 3500); } syncBtns(); MX.sfx.up(); }
  function advance() { const s = step(); if (!s) return; const finish = () => { give(s.give); S.st++; S.prog = 0; const c = K.CHAPTERS[S.ch]; if (S.st >= c.steps.length) { S.ch++; S.st = 0; if (K.CHAPTERS[S.ch]) setTimeout(() => MX.banner(K.CHAPTERS[S.ch].n.toUpperCase(), K.CHAPTERS[S.ch].steps[0].txt, 3800), 400); else { S.done = true; MX.banner('🏆 DIE KRÄFTE DES WALROSSES', 'Geschichte geschafft – du bist der neue Hüter!', 6000); } } save(); };
    if (s.after) say(s.after, finish); else finish(); }
  G.advance = advance;
  function onKill(kind) { S.kills++; const s = step(); if (!s) return; if ((s.t === 'kill' && s.e === kind) || s.t === 'trial') { S.prog++; if (S.prog >= s.n) advance(); } }
  function questTick() { const s = step(); if (!s) return;
    for (const [id, n] of Object.entries(W.npcs)) n.q.visible = s.t === 'talk' && s.npc === id;
    W.crystals.forEach((c, i) => { c.m.visible = s.t === 'collect' && !S.crystals.includes(i); c.m.rotation.y += 0.03; if (c.m.visible && Math.hypot(P.x - c.x, P.z - c.z) < 2.6) { S.crystals.push(i); S.prog = S.crystals.length; MX.sfx.coin(); MX.burst(c.x, c.m.position.y, c.z, '#40e0ff', 20); MX.toast('💎 Walross-Kristall ' + S.prog + '/3'); if (S.prog >= s.n) advance(); else save(); } });
    if (s.t === 'collect') S.prog = S.crystals.length;
    if (s.t === 'reach' && Math.hypot(P.x - s.x, P.z - s.z) < s.r) advance();
    if (s.t === 'boss' && !G.boss && Math.hypot(P.x - K.BOSSES[s.b].x, P.z - K.BOSSES[s.b].z) < 26) startBoss(s.b);
    const tg = target(); W.beam.visible = !!tg; if (tg) W.beam.position.set(tg.x, W.ground(tg.x, tg.z) + 30, tg.z); }
  function talkNearest() { const s = step(); for (const [id, n] of Object.entries(W.npcs)) { if (Math.hypot(P.x - n.x, P.z - n.z) > 4.5) continue; if (s && s.t === 'talk' && s.npc === id) { say(s.say, () => advance()); return true; } say([K.NPC[id].n + ': ' + MX.pick(['Viel Glück, Maxi!', 'Die Insel zählt auf dich.', 'Pass auf den Schatten auf!', 'Du wirst jeden Tag stärker.'])]); return true; } return false; }

  // ---------- Kampf ----------
  function hitFoe(f, dmg, kb, freeze) {
    if (f.dead) return; dmg = Math.round(dmg); f.hp -= dmg; MX.float('-' + dmg, f.x, f.y + 2.5 * (f.s || 1), f.z, freeze ? '#9ad8ff' : '#ffd84a'); if (freeze) f.frozen = Math.max(f.frozen || 0, freeze);
    if (kb) { const dx = f.x - P.x, dz = f.z - P.z, d = Math.hypot(dx, dz) || 1; f.kx = dx / d * kb; f.kz = dz / d * kb; }
    if (f.hp <= 0) { f.dead = true; f.deadT = 0.6; MX.burst(f.x, f.y + 1, f.z, f.boss ? '#ffd84a' : '#ff8a5a', f.boss ? 50 : 14); if (f.boss) bossDown(f); else { gainXp(K.ENEMIES[f.kind].xp); onKill(f.kind); } } }
  function gainXp(n) { n = Math.round(n * (window.MXNet ? MXNet.bonus() : 1)); S.xp += n; while (S.xp >= needXp()) { S.xp -= needXp(); S.lvl++; G.hp = maxHp(); MX.banner('⬆️ LEVEL ' + S.lvl, '+25 Leben · +5 Schaden', 2200); MX.sfx.up(); } }
  const inFront = (f, range, cosMin) => { const dx = f.x - P.x, dz = f.z - P.z, d = Math.hypot(dx, dz); if (d > range + (f.s || 1) * 0.8) return false; if (d < 1) return true; const fx = Math.sin(P.yaw), fz = Math.cos(P.yaw); return (dx * fx + dz * fz) / d > cosMin; };
  const all = () => (G.boss ? [...G.foes, G.boss] : G.foes);
  G.punch = () => { if (G.state !== 'play' || MX.uiOpen) return; if (G.dlg) { nextDlg(); return; } if (G.atkT > 0) return; G.atkT = 0.32; hero.punch = 0.25; MX.beep(220, 0.06, 'square', 0.04, 140);
    if (talkNearest()) return; let any = false; for (const f of all()) if (!f.dead && inFront(f, 2.6 * F().size, 0.3)) { hitFoe(f, baseDmg() * F().dmg, 4); any = true; } if (any) MX.sfx.hit(); };
  G.power = (id) => { if (G.state !== 'play' || G.dlg || MX.uiOpen || !S.powers.includes(id)) return; const p = K.POWERS[id]; if ((G.cds[id] || 0) > 0) return; if (G.en < p.cost) { MX.toast('⚡ Zu wenig Energie', 900); return; } G.en -= p.cost; G.cds[id] = p.cd; const dm = baseDmg() * F().dmg;
    if (id === 'stoss') { G.dash = 0.3; G.dashHit = new Set(); MX.noise(0.3, 0.25, 600); }
    else if (id === 'atem') { const mul = S.form === 'eis' ? 2 : 1; for (const f of all()) if (!f.dead && inFront(f, 8 * F().size, 0.6)) hitFoe(f, dm * 1.6 * mul, 2, 2.2); for (let i = 0; i < 18; i++) { const a = P.yaw + MX.rand(-0.5, 0.5), r = MX.rand(1, 7); MX.burst(P.x + Math.sin(a) * r, P.y + 1.4, P.z + Math.cos(a) * r, '#cfeaff', 1, 1.5); } MX.noise(0.6, 0.2, 2500); }
    else if (id === 'welle') { for (const f of all()) if (!f.dead && Math.hypot(f.x - P.x, f.z - P.z) < 9 * F().size) hitFoe(f, dm * 3, 9); for (let i = 0; i < 36; i++) { const a = i / 36 * 6.283; MX.burst(P.x + Math.sin(a) * 4, P.y + 0.4, P.z + Math.cos(a) * 4, '#4ab0ff', 1, 6); } MX.noise(0.5, 0.35, 400); MX.beep(90, 0.5, 'sine', 0.15, 40); }
    else if (id === 'schild') { G.inv = 3; MX.sfx.up(); } };
  G.cycleForm = () => { if (S.forms.length < 2 || G.state !== 'play') return; const i = S.forms.indexOf(S.form); S.form = S.forms[(i + 1) % S.forms.length]; applyForm(); MX.toast(F().n); MX.burst(P.x, P.y + 1, P.z, F().tint || '#ffffff', 20); save(); };
  G.setForm = (id) => { if (!S.forms.includes(id)) return; S.form = id; applyForm(); };
  function hurt(d) { if (G.inv > 0 || G.state !== 'play') return; G.hp -= d; MX.beep(150, 0.15, 'sawtooth', 0.06, 80); MX.float('-' + d + ' ❤', P.x, P.y + 2.6, P.z, '#ff4040'); if (G.hp <= 0) die(); }
  function die() { G.state = 'dead'; G.deadT = 2.4; MX.banner('💫 K.O.!', 'Du wachst am Schrein wieder auf.', 2400); if (G.boss) endBoss(); }

  // ---------- Gegner ----------
  const ZONES = [{ kind: 'krabbe', x: -60, z: 110, r: 30, n: 6 }, { kind: 'krabbe', x: -20, z: 70, r: 20, n: 3 }, { kind: 'wolf', x: -30, z: -110, r: 34, n: 6 }, { kind: 'wolf', x: 30, z: -90, r: 22, n: 3 }, { kind: 'golem', x: 100, z: 10, r: 30, n: 5 }, { kind: 'golem', x: 140, z: -60, r: 20, n: 3 }];
  function spawnFoe(z) { const a = Math.random() * 6.283, r = Math.random() * z.r, x = z.x + Math.sin(a) * r, zz = z.z + Math.cos(a) * r; const E = K.ENEMIES[z.kind]; const sc = 1 + Math.min(1.5, (S.lvl - 1) * 0.02);
    const f = { kind: z.kind, zone: z, x, z: zz, y: W.ground(x, zz), hp: E.hp * sc, hp0: E.hp * sc, atk: 0, yaw: 0, m: W.enemyModel(z.kind), dead: false, wander: null }; G.foes.push(f); return f; }
  function updFoes(dt) {
    for (const z of ZONES) { const near = Math.hypot(P.x - z.x, P.z - z.z) < z.r + 70; const cnt = G.foes.filter((f) => f.zone === z && !f.dead).length; if (near && cnt < z.n && Math.random() < dt * 0.8) spawnFoe(z); }
    for (let i = G.foes.length - 1; i >= 0; i--) { const f = G.foes[i];
      if (f.dead) { f.deadT -= dt; f.m.scale.setScalar(Math.max(0.01, f.deadT / 0.6)); if (f.deadT <= 0) { MX.scene.remove(f.m); G.foes.splice(i, 1); } continue; }
      if (Math.hypot(P.x - f.x, P.z - f.z) > 140) { MX.scene.remove(f.m); G.foes.splice(i, 1); continue; }
      foeAI(f, dt, K.ENEMIES[f.kind]); } }
  function foeAI(f, dt, E) {
    const dx = P.x - f.x, dz = P.z - f.z, d = Math.hypot(dx, dz); f.atk -= dt;
    if (f.kx) { f.x += f.kx * dt * 3; f.z += f.kz * dt * 3; f.kx *= 0.85; f.kz *= 0.85; if (Math.abs(f.kx) < 0.05) f.kx = 0; }
    if (f.frozen > 0) { f.frozen -= dt; f.m.traverse((o) => { if (o.isMesh) o.material.emissive && 0; }); }
    else if (d < (f.boss ? 60 : 17) && G.state === 'play') { f.yaw = Math.atan2(dx, dz); const reach = 1.8 * (f.s || 1) + P.r; if (d > reach) { f.x += dx / d * E.spd * dt; f.z += dz / d * E.spd * dt; } else if (f.atk <= 0) { f.atk = f.boss ? 1.4 : 1.2; hurt(E.dmg); f.lunge = 0.2; } }
    else { if (!f.wander || Math.hypot(f.wander.x - f.x, f.wander.z - f.z) < 1) { const a = Math.random() * 6.283, r = Math.random() * f.zone.r; f.wander = { x: f.zone.x + Math.sin(a) * r, z: f.zone.z + Math.cos(a) * r }; } const wx = f.wander.x - f.x, wz = f.wander.z - f.z, wd = Math.hypot(wx, wz) || 1; f.x += wx / wd * E.spd * 0.4 * dt; f.z += wz / wd * E.spd * 0.4 * dt; f.yaw = Math.atan2(wx, wz); }
    f.y = W.ground(f.x, f.z); if (f.lunge > 0) f.lunge -= dt; f.m.position.set(f.x + Math.sin(f.yaw) * (f.lunge > 0 ? 0.4 : 0), f.y + (f.frozen > 0 ? 0 : Math.abs(Math.sin(performance.now() / 150)) * 0.08), f.z); f.m.rotation.y = f.yaw; if (f.anim) f.anim(dt, d > 2 ? 4 : 0, false);
  }
  // ---------- Bosse ----------
  function startBoss(id) { const B = K.BOSSES[id]; const md = W.bossModel(id); const f = { boss: id, B, kind: id, x: B.x, z: B.z, y: W.ground(B.x, B.z), hp: B.hp, hp0: B.hp, atk: 2, yaw: 0, s: B.s, m: md.root, anim: md.anim ? (dt, sp) => md.anim(dt, sp, false) : null, dead: false, waveT: 4, zone: { x: B.x, z: B.z, r: 20 } };
    G.boss = f; MX.banner('⚔️ ' + B.n.toUpperCase(), 'Bleib in Bewegung – rote Ringe bedeuten Gefahr!', 3000); MX.sfx.bad(); bossBar.style.display = 'block'; }
  const bossBar = MX.ui('kBoss', 'left:50%;top:10px;transform:translateX(-50%);width:min(420px,60vw);text-align:center;font:800 15px system-ui,Arial;display:none');
  function updBoss(dt) { const f = G.boss; if (!f) return; if (f.dead) { f.goneT -= dt; f.m.scale.multiplyScalar(0.94); if (f.goneT <= 0) endBoss(); return; } if (!f.dead) { foeAI(f, dt, { spd: 3.4, dmg: f.B.dmg }); f.waveT -= dt;
      if (f.waveT <= 0 && !f.ring) { f.ring = MX.mesh(new T.RingGeometry(0.3, 6, 32), MX.mat('#ff2a2a', { basic: true, op: 0.5 }), P.x, W.ground(P.x, P.z) + 0.15, P.z); f.ring.rotation.x = -Math.PI / 2; f.ring.castShadow = false; f.ringT = 1.2; }
      if (f.ring) { f.ringT -= dt; f.ring.material.opacity = 0.3 + Math.sin(f.ringT * 30) * 0.2; if (f.ringT <= 0) { if (Math.hypot(P.x - f.ring.position.x, P.z - f.ring.position.z) < 6) hurt(Math.round(f.B.dmg * 1.5)); MX.burst(f.ring.position.x, f.ring.position.y, f.ring.position.z, '#ff5a2a', 20); MX.noise(0.3, 0.3, 300); MX.scene.remove(f.ring); f.ring = null; f.waveT = f.B.final ? MX.rand(2, 3.2) : MX.rand(3, 4.5); if (f.B.final && Math.random() < 0.5) for (let i = 0; i < 2; i++) spawnFoe({ kind: MX.pick(['krabbe', 'wolf', 'golem']), x: f.x, z: f.z, r: 8, n: 0 }); } } }
    bossBar.innerHTML = '⚔️ ' + f.B.n + '<div class="mxBar"><i style="width:' + Math.max(0, f.hp / f.hp0 * 100) + '%"></i></div>'; if (Math.hypot(P.x - f.x, P.z - f.z) > 70 && !f.dead) endBoss(); }
  function bossDown(f) { const s = step(); gainXp(f.B.final ? 600 : 150); f.goneT = 0.7; if (s && s.t === 'boss' && s.b === f.boss) advance(); }
  function endBoss() { const f = G.boss; if (!f) return; if (f.ring) MX.scene.remove(f.ring); MX.scene.remove(f.m); G.boss = null; bossBar.style.display = 'none'; }
  G.startBoss = startBoss; G.hitFoe = hitFoe; G.spawnFoe = spawnFoe;

  // ---------- Start / Schleife ----------
  MX.onAction = () => G.punch();
  G.start = () => { document.getElementById('menu').style.display = 'none'; G.state = 'play'; MX.vol = S.vol; MX.audio(); buildHero();
    const p = S.pos || { x: -80, z: 116 }; P.x = p.x; P.z = p.z; P.y = W.ground(p.x, p.z) + 1; MX.cam.yaw = Math.PI * 0.75; G.hp = maxHp(); syncBtns(); if (window.MXNet) MXNet.show(true);
    if (!S.playT) say(['Ein Sturm zieht über die Walross-Insel. Am Strand findest du einen leuchtenden Stoßzahn…', 'Als du ihn berührst, schießt blaues Licht durch deine Arme. Irgendetwas hat sich verändert.', 'Ziel: Sprich mit Nina am Hafen (folge dem gelben Lichtstrahl). ' + (MX.isTouch ? 'Links ziehen = laufen, rechts ziehen = Kamera, 👊 = angreifen/reden.' : 'WASD = laufen, Maus ziehen = Kamera, Klick/E = angreifen/reden.')]);
    else MX.banner(K.CHAPTERS[S.ch] ? K.CHAPTERS[S.ch].n.toUpperCase() : 'FREIES SPIEL', step() ? step().txt : '', 3000); };
  G.update = (dt) => {
    W.sea.position.y = -0.6 + Math.sin(performance.now() / 1200) * 0.08; if (W.tusk) W.tusk.rotation.y += dt; if (window.MXNet) MXNet.update(dt, G.state !== 'menu');
    if (G.state === 'menu') { MX.cam.yaw += dt * 0.05; MX.updateCam({ x: 0, y: 4, z: 0 }, dt); return; }
    if (G.state === 'dead') { G.deadT -= dt; if (G.deadT <= 0) { G.state = 'play'; G.hp = maxHp(); P.x = 0; P.z = 22; P.y = W.ground(0, 22) + 1; } MX.updateCam(P, dt); return; }
    S.playT += dt; G.atkT = (G.atkT || 0) - dt; G.inv = Math.max(0, G.inv - dt); G.en = Math.min(100, G.en + dt * 9); for (const k in G.cds) G.cds[k] = Math.max(0, G.cds[k] - dt);
    if (MX.hit('KeyE')) { if (G.dlg) nextDlg(); else G.punch(); } for (const id of Object.keys(K.POWERS)) if (MX.hit('Key' + K.POWERS[id].key)) G.power(id);
    if (MX.hit('Digit1')) G.setForm('normal'); if (MX.hit('Digit2')) G.setForm('eis'); if (MX.hit('Digit3')) G.setForm('titan'); if (MX.hit('KeyF')) G.cycleForm();
    if (G.dash > 0) { G.dash -= dt; const sp = 30 * dt; P.x += Math.sin(P.yaw) * sp; P.z += Math.cos(P.yaw) * sp; for (const f of all()) if (!f.dead && !G.dashHit.has(f) && Math.hypot(f.x - P.x, f.z - P.z) < 2.2 * F().size + (f.s || 1)) { G.dashHit.add(f); hitFoe(f, baseDmg() * F().dmg * 2.5, S.form === 'titan' ? 14 : 8); } }
    MX.movePlayer(dt, { lock: !!G.dlg || MX.uiOpen || G.dash > 0, mul: F().spd });
    hero.root.position.set(P.x, P.y, P.z); hero.root.rotation.y = P.yaw; hero.anim(dt, P.sp, !P.ground); cape[0].rotation.x = 0.1 + Math.min(0.8, P.sp * 0.06);
    hero.body.children.forEach(() => {}); if (G.inv > 0) hero.root.visible = Math.floor(performance.now() / 80) % 2 === 0; else hero.root.visible = true;
    updFoes(dt); updBoss(dt); questTick(); drawHud(); MX.updateCam({ x: P.x, y: P.y + (F().size - 1) * 1.5, z: P.z }, dt);
    G.saveT = (G.saveT || 0) + dt; if (G.saveT > 10) { G.saveT = 0; save(); } };
  // ---------- Online + Adventskalender ----------
  if (window.MXNet) MXNet.setup({ game: 'wkraft', bonusText: 'wer zusammen kämpft, bekommt +25 % XP',
    self: () => (G.state !== 'menu' && hero ? { x: P.x, y: P.y, z: P.z, yaw: P.yaw, sp: P.sp, air: !P.ground, pv: hero.punch, scale: F().size } : null),
    look, zone: () => 'insel', info: () => 'Lv ' + S.lvl + (S.done ? ' 🏆' : ' · Kap. ' + Math.min(8, S.ch + 1)) });
  if (window.MXA) { const A = MXA.setup({ key: 'walrosskraefte', title: 'WALROSS-ADVENT', S, save: () => MX.save(KEY, S), coinName: 'XP', coinIcon: '⭐', coins: (d) => 40 + d * 15 + (d === 6 ? 200 : d === 20 ? 400 : 0), getCoins: () => Math.floor(S.xp), addCoins: (n) => { S.xp += n; while (S.xp >= needXp()) { S.xp -= needXp(); S.lvl++; G.hp = maxHp(); } }, onSkin: () => { if (hero) { buildHero(); } }, col: ['#0a2a40', '#9ad8ff', '#ff6a3a'], deco: ['🎄', '🦭', '❄️'] });
    if (A) { const b = A.button('🎄 Adventskalender'); b.style.cssText = 'background:linear-gradient(135deg,#1a8a4a,#d8202a);color:#fff;position:relative'; const row = document.querySelector('#menu .row'); if (row) row.appendChild(b); if (window.MXNet) MXNet.addEl(A.button('🎄')); } }
  addEventListener('beforeunload', () => { if (G.state !== 'menu') save(); }); document.addEventListener('visibilitychange', () => { if (document.hidden && G.state !== 'menu') save(); });
  G.reset = () => { localStorage.removeItem(KEY); location.reload(); };
})();
