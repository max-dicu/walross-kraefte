'use strict';
// MX-Engine (Maxi D Studio): gemeinsamer Unterbau der neuen 3D-Spiele (three.js r128, kein Build).
// Renderer, Licht, Eingabe (Tastatur/Maus/Touch-Joystick/Pinch-Zoom), Third-Person-Kamera, Spielfigur mit Kollision,
// Oberfläche (HUD, Toast, Banner, Fenster), Töne, Speichern, Partikel, Schadenszahlen. Original in _werkzeuge/mx-engine.js.
(function () {
  const T = THREE;
  const MX = (window.MX = {});
  MX.isTouch = matchMedia('(pointer:coarse)').matches || (navigator.maxTouchPoints > 1 && /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent)) || /[?&]touch/.test(location.search);
  MX.debug = /[?&]debug/.test(location.search);
  MX.clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  MX.lerp = (a, b, t) => a + (b - a) * t;
  MX.rand = (a, b) => a + Math.random() * (b - a);
  MX.pick = (a) => a[Math.floor(Math.random() * a.length)];
  MX.d2 = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  const SUF = ['', 'K', 'M', 'B', 'T', 'Qa', 'Qi', 'Sx', 'Sp', 'Oc', 'No', 'Dc'];
  MX.fmt = (n) => { n = Math.floor(n || 0); if (n < 1000) return String(n); let i = 0, v = n; while (v >= 1000 && i < SUF.length - 1) { v /= 1000; i++; } return (v >= 100 ? v.toFixed(0) : v >= 10 ? v.toFixed(1) : v.toFixed(2)).replace(/\.?0+$/, '') + SUF[i]; };

  // ---------- Renderer & Szene ----------
  MX.init = (o) => {
    o = o || {};
    const r = (MX.renderer = new T.WebGLRenderer({ antialias: !MX.isTouch, powerPreference: 'high-performance', preserveDrawingBuffer: MX.debug }));
    r.setPixelRatio(Math.min(devicePixelRatio || 1, MX.isTouch ? 1.5 : 2)); r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap;
    r.outputEncoding = T.sRGBEncoding; r.domElement.id = 'mxc'; document.body.prepend(r.domElement);
    const s = (MX.scene = new T.Scene()); s.background = new T.Color(o.sky || '#87b8e8'); s.fog = new T.Fog(o.fog || o.sky || '#87b8e8', o.fogNear || 60, o.fogFar || 260);
    MX.camera = new T.PerspectiveCamera(65, 1, 0.1, 1500);
    MX.hemi = new T.HemisphereLight(o.hemiTop || '#ffffff', o.hemiBot || '#556070', o.hemi || 0.75); s.add(MX.hemi);
    const sun = (MX.sun = new T.DirectionalLight(o.sunCol || '#fff2dc', o.sun || 0.9)); sun.position.set(30, 60, 20); sun.castShadow = true;
    sun.shadow.mapSize.set(MX.isTouch ? 1024 : 2048, MX.isTouch ? 1024 : 2048); const sc = sun.shadow.camera; sc.left = sc.bottom = -45; sc.right = sc.top = 45; sc.near = 1; sc.far = 160; sun.shadow.bias = -0.0008;
    s.add(sun); s.add(sun.target);
    const rs = () => { r.setSize(innerWidth, innerHeight); MX.camera.aspect = innerWidth / innerHeight; MX.camera.updateProjectionMatrix(); };
    addEventListener('resize', rs); rs();
    css(); input();
  };

  // ---------- Materialien & Formen ----------
  const MC = new Map();
  MX.mat = (c, o) => { const k = c + (o ? JSON.stringify(o) : ''); let m = MC.get(k); if (!m) { m = o && o.basic ? new T.MeshBasicMaterial({ color: c, transparent: !!o.op, opacity: o.op || 1 }) : new T.MeshLambertMaterial(Object.assign({ color: c }, o && o.em ? { emissive: o.em } : {}, o && o.op ? { transparent: true, opacity: o.op } : {})); MC.set(k, m); } return m; };
  MX.GEO = { box: new T.BoxGeometry(1, 1, 1), sph: new T.SphereGeometry(1, 16, 12), cyl: new T.CylinderGeometry(1, 1, 1, 14), cone: new T.ConeGeometry(1, 1, 14), ico: new T.IcosahedronGeometry(1, 0), tor: new T.TorusGeometry(1, 0.18, 8, 24) };
  MX.mesh = (geo, c, x, y, z, sx, sy, sz, par, o) => { const m = new T.Mesh(typeof geo === 'string' ? MX.GEO[geo] : geo, typeof c === 'string' ? MX.mat(c, o) : c); m.position.set(x || 0, y || 0, z || 0); m.scale.set(sx || 1, sy || sx || 1, sz || sx || 1); m.castShadow = true; m.receiveShadow = true; (par || MX.scene).add(m); return m; };
  // fester Kasten (sichtbar + Kollision)
  MX.solids = [];
  MX.solid = (x, z, w, d, h, y0) => { const b = { x1: x - w / 2, x2: x + w / 2, z1: z - d / 2, z2: z + d / 2, y1: y0 || 0, y2: (y0 || 0) + h, on: true }; MX.solids.push(b); return b; };
  MX.block = (x, y0, z, w, h, d, c, par) => { MX.mesh('box', c, x, y0 + h / 2, z, w, h, d, par); return MX.solid(x, z, w, d, h, y0); };
  MX.label = (text, color, size) => {
    const c = document.createElement('canvas'), g = c.getContext('2d'); const fs = 64; g.font = '800 ' + fs + 'px Arial'; const w = Math.ceil(g.measureText(text).width) + 40; c.width = w; c.height = fs + 30;
    g.font = '800 ' + fs + 'px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 10; g.strokeStyle = 'rgba(0,0,0,.75)'; g.strokeText(text, w / 2, c.height / 2); g.fillStyle = color || '#fff'; g.fillText(text, w / 2, c.height / 2);
    const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; const sp = new T.Sprite(new T.SpriteMaterial({ map: t, depthTest: true, transparent: true })); const k = (size || 1) * 0.012; sp.scale.set(w * k, c.height * k, 1); return sp;
  };

  // ---------- Spielfigur (Low-Poly-Mensch) ----------
  MX.human = (o) => {
    o = Object.assign({ skin: '#f0c8a0', top: '#3a6ac0', legs: '#2a2a3a', hair: '#3a2416', shoes: '#1a1a1a', s: 1 }, o || {});
    const root = new T.Group(), body = new T.Group(); root.add(body);
    const P = {};
    P.torso = MX.mesh('box', o.top, 0, 1.25, 0, 0.62, 0.72, 0.36, body);
    P.head = MX.mesh('box', o.skin, 0, 1.86, 0, 0.44, 0.46, 0.42, body);
    P.hair = MX.mesh('box', o.hair, 0, 2.1, -0.02, 0.47, 0.16, 0.46, body);
    for (const s of [-1, 1]) { const e = MX.mesh('box', '#151515', s * 0.1, 1.9, 0.215, 0.07, 0.08, 0.02, body); e.castShadow = false; }
    const limb = (x, y, c, w, h) => { const g = new T.Group(); g.position.set(x, y, 0); body.add(g); MX.mesh('box', c, 0, -h / 2, 0, w, h, w, g); return g; };
    P.al = limb(-0.42, 1.58, o.top, 0.2, 0.68); P.ar = limb(0.42, 1.58, o.top, 0.2, 0.68);
    MX.mesh('box', o.skin, 0, -0.72, 0, 0.18, 0.14, 0.18, P.al); MX.mesh('box', o.skin, 0, -0.72, 0, 0.18, 0.14, 0.18, P.ar);
    P.ll = limb(-0.16, 0.9, o.legs, 0.24, 0.8); P.lr = limb(0.16, 0.9, o.legs, 0.24, 0.8);
    MX.mesh('box', o.shoes, 0, -0.82, 0.05, 0.26, 0.12, 0.34, P.ll); MX.mesh('box', o.shoes, 0, -0.82, 0.05, 0.26, 0.12, 0.34, P.lr);
    root.scale.setScalar(o.s);
    let ph = 0;
    const H = { root, body, P, punch: 0,
      anim(dt, sp, air) { ph += dt * (4 + sp * 1.4); const a = Math.min(1, sp / 6) * 0.9; const sw = Math.sin(ph) * a;
        P.ll.rotation.x = air ? -0.5 : sw; P.lr.rotation.x = air ? 0.3 : -sw; P.al.rotation.x = air ? -2.6 : -sw * 0.8; P.ar.rotation.x = air ? -2.6 : sw * 0.8;
        if (H.punch > 0) { H.punch -= dt; P.ar.rotation.x = -1.6 - Math.sin((1 - H.punch / 0.25) * Math.PI) * 0.4; }
        body.position.y = sp > 0.5 && !air ? Math.abs(Math.sin(ph)) * 0.06 : 0; } };
    return H;
  };

  // ---------- Eingabe ----------
  MX.keys = {}; const pressed = new Set(); MX.hit = (c) => { if (pressed.has(c)) { pressed.delete(c); return true; } return false; };
  MX.joy = { x: 0, y: 0 }; MX.cam = { yaw: Math.PI, pitch: 0.38, dist: 10, min: 3, max: 26, target: null };
  MX.onAction = null; // Klick/Tippen ins Spielfeld
  MX.uiOpen = false;
  function input() {
    addEventListener('keydown', (e) => { if (e.target && /INPUT|TEXTAREA/.test(e.target.tagName)) return; if (!MX.keys[e.code]) pressed.add(e.code); MX.keys[e.code] = true; if (['Space', 'ArrowUp', 'ArrowDown'].includes(e.code)) e.preventDefault(); MX.audio(); });
    addEventListener('keyup', (e) => { MX.keys[e.code] = false; });
    addEventListener('blur', () => { MX.keys = {}; });
    const cv = MX.renderer.domElement;
    // Maus: ziehen = Kamera drehen, kurzer Klick = Aktion, Mausrad = Zoom
    let md = null;
    cv.addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch') return; md = { x: e.clientX, y: e.clientY, mv: 0 }; MX.audio(); });
    addEventListener('pointermove', (e) => { if (!md || e.pointerType === 'touch') return; const dx = e.clientX - md.x, dy = e.clientY - md.y; md.mv += Math.abs(dx) + Math.abs(dy); MX.cam.yaw -= dx * 0.006; MX.cam.pitch = MX.clamp(MX.cam.pitch + dy * 0.004, -0.2, 1.3); md.x = e.clientX; md.y = e.clientY; });
    addEventListener('pointerup', (e) => { if (!md || e.pointerType === 'touch') return; if (md.mv < 6 && !MX.uiOpen && MX.onAction) MX.onAction(); md = null; });
    cv.addEventListener('wheel', (e) => { MX.cam.dist = MX.clamp(MX.cam.dist + Math.sign(e.deltaY) * 1.2, MX.cam.min, MX.cam.max); }, { passive: true });
    cv.addEventListener('contextmenu', (e) => e.preventDefault());
    // Touch: links Joystick, rechts Kamera ziehen, kurz tippen = Aktion, zwei Finger = Zoom
    const TP = new Map(); let joyId = null, lookId = null, PIN = null; const jx = { x: 0, y: 0 };
    const joyEl = document.createElement('div'); joyEl.id = 'mxJoy'; joyEl.innerHTML = '<i></i>'; document.body.appendChild(joyEl);
    const setJoy = (x, y) => { MX.joy.x = x; MX.joy.y = y; joyEl.firstChild.style.transform = 'translate(' + x * 38 + 'px,' + y * 38 + 'px)'; };
    const endJoy = () => { joyId = null; setJoy(0, 0); joyEl.style.display = 'none'; };
    cv.addEventListener('touchstart', (e) => { e.preventDefault(); MX.audio(); const now = performance.now();
      for (const t of e.changedTouches) { TP.set(t.identifier, { x: t.clientX, y: t.clientY, x0: t.clientX, y0: t.clientY, t0: now });
        if (!PIN) { const all = [...TP.keys()].filter((k) => k !== t.identifier), free = all.filter((k) => k !== joyId);
          const fresh = all.length === 1 && now - TP.get(all[0]).t0 < 300 && Math.hypot(TP.get(all[0]).x - TP.get(all[0]).x0, TP.get(all[0]).y - TP.get(all[0]).y0) < 14;
          const withLook = free.length === 1 && free[0] === lookId && (t.clientX >= innerWidth * 0.42 || joyId !== null);
          if (fresh || withLook) { const a = fresh ? all[0] : lookId, A = TP.get(a), B = TP.get(t.identifier); PIN = { a, b: t.identifier, d0: Math.max(30, Math.hypot(A.x - B.x, A.y - B.y)), z0: MX.cam.dist }; if (joyId === a) endJoy(); if (lookId === a) lookId = null; continue; } }
        if (PIN) continue;
        if (t.clientX < innerWidth * 0.42 && joyId === null) { joyId = t.identifier; jx.x = t.clientX; jx.y = t.clientY; joyEl.style.display = 'block'; joyEl.style.left = t.clientX - 55 + 'px'; joyEl.style.top = t.clientY - 55 + 'px'; setJoy(0, 0); }
        else if (lookId === null) lookId = t.identifier; } }, { passive: false });
    cv.addEventListener('touchmove', (e) => { e.preventDefault();
      for (const t of e.changedTouches) { const q = TP.get(t.identifier); if (!q) continue; const dx = t.clientX - q.x, dy = t.clientY - q.y; q.x = t.clientX; q.y = t.clientY;
        if (PIN) continue;
        if (t.identifier === joyId) { let x = (t.clientX - jx.x) / 50, y = (t.clientY - jx.y) / 50; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } setJoy(x, y); }
        else if (t.identifier === lookId) { MX.cam.yaw -= dx * 0.008; MX.cam.pitch = MX.clamp(MX.cam.pitch + dy * 0.005, -0.2, 1.3); } }
      if (PIN) { const A = TP.get(PIN.a), B = TP.get(PIN.b); if (A && B) MX.cam.dist = MX.clamp(PIN.z0 + (PIN.d0 - Math.hypot(A.x - B.x, A.y - B.y)) / 18, MX.cam.min, MX.cam.max); } }, { passive: false });
    const tend = (e) => { for (const t of e.changedTouches) { const q = TP.get(t.identifier); TP.delete(t.identifier);
        if (PIN && (t.identifier === PIN.a || t.identifier === PIN.b)) { PIN = null; continue; }
        if (t.identifier === joyId) endJoy();
        if (t.identifier === lookId) { lookId = null; if (q && performance.now() - q.t0 < 260 && Math.hypot(q.x - q.x0, q.y - q.y0) < 12 && !MX.uiOpen && MX.onAction) MX.onAction(); } } };
    cv.addEventListener('touchend', tend); cv.addEventListener('touchcancel', tend);
  }
  MX.moveVec = () => { let x = MX.joy.x, y = MX.joy.y; if (MX.keys.KeyW || MX.keys.ArrowUp) y -= 1; if (MX.keys.KeyS || MX.keys.ArrowDown) y += 1; if (MX.keys.KeyA || MX.keys.ArrowLeft) x -= 1; if (MX.keys.KeyD || MX.keys.ArrowRight) x += 1; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } return { x, y, l: Math.min(1, l) }; };
  // Touch-Knöpfe (rechts unten), auf dem PC nur wenn desk:true
  MX.btn = (label, cb, o) => { o = o || {}; let box = document.getElementById('mxBtns'); if (!box) { box = document.createElement('div'); box.id = 'mxBtns'; document.body.appendChild(box); }
    const b = document.createElement('button'); b.className = 'mxb' + (o.big ? ' big' : '') + (o.desk ? ' desk' : ''); b.innerHTML = label; if (o.id) b.id = o.id;
    const go = (e) => { e.preventDefault(); e.stopPropagation(); MX.audio(); cb(true); }; b.addEventListener('touchstart', go, { passive: false }); b.addEventListener('mousedown', go);
    if (o.hold) { const up = (e) => { e.preventDefault(); cb(false); }; b.addEventListener('touchend', up); b.addEventListener('mouseup', up); b.addEventListener('mouseleave', () => cb(false)); }
    box.appendChild(b); return b; };

  // ---------- Kamera ----------
  MX.updateCam = (t, dt) => { const c = MX.cam, cam = MX.camera; const cp = Math.cos(c.pitch), h = t.y + 1.6;
    const want = new T.Vector3(t.x + Math.sin(c.yaw) * cp * c.dist, h + Math.sin(c.pitch) * c.dist, t.z + Math.cos(c.yaw) * cp * c.dist);
    if (MX.groundAt) want.y = Math.max(want.y, MX.groundAt(want.x, want.z) + 0.6);
    cam.position.lerp(want, Math.min(1, (dt || 1) * 14)); cam.lookAt(t.x, h, t.z);
    MX.sun.position.set(t.x + 30, 70, t.z + 20); MX.sun.target.position.set(t.x, 0, t.z); };

  // ---------- Spieler-Bewegung mit Kollision ----------
  MX.P = { x: 0, y: 0, z: 0, vy: 0, yaw: 0, sp: 0, ground: true, r: 0.45, speed: 9, jump: 10, grav: 28, hgt: 2 };
  MX.groundAt = null; MX.bounds = null;
  MX.floorAt = (x, z, y, r) => { let g = MX.groundAt ? MX.groundAt(x, z) : 0; for (const b of MX.solids) { if (!b.on) continue; if (x + r > b.x1 && x - r < b.x2 && z + r > b.z1 && z - r < b.z2 && b.y2 <= y + 0.45 && b.y2 > g) g = b.y2; } return g; };
  MX.movePlayer = (dt, o) => { o = o || {}; const P = MX.P, m = o.lock ? { x: 0, y: 0, l: 0 } : MX.moveVec(); const yaw = MX.cam.yaw;
    const fx = -Math.sin(yaw), fz = -Math.cos(yaw), rx = -fz, rz = fx; let vx = (fx * -m.y + rx * m.x), vz = (fz * -m.y + rz * m.x);
    const spd = P.speed * (o.mul || 1) * ((MX.keys.ShiftLeft || MX.run) ? 1.45 : 1); vx *= spd; vz *= spd; P.sp = Math.hypot(vx, vz);
    if (P.sp > 0.1) P.yaw += Math.atan2(Math.sin(Math.atan2(vx, vz) - P.yaw), Math.cos(Math.atan2(vx, vz) - P.yaw)) * Math.min(1, dt * 12);
    let nx = P.x + vx * dt, nz = P.z + vz * dt;
    for (const b of MX.solids) { if (!b.on || b.y2 <= P.y + 0.45 || b.y1 >= P.y + P.hgt) continue; if (nx + P.r > b.x1 && nx - P.r < b.x2 && nz + P.r > b.z1 && nz - P.r < b.z2) {
      const ox = Math.min(nx + P.r - b.x1, b.x2 - (nx - P.r)), oz = Math.min(nz + P.r - b.z1, b.z2 - (nz - P.r));
      if (ox < oz) nx += (nx < (b.x1 + b.x2) / 2 ? -ox : ox); else nz += (nz < (b.z1 + b.z2) / 2 ? -oz : oz); } }
    if (MX.bounds) { const B = MX.bounds, d = Math.hypot(nx - B.x, nz - B.z); if (d > B.r) { nx = B.x + (nx - B.x) / d * B.r; nz = B.z + (nz - B.z) / d * B.r; } }
    P.x = nx; P.z = nz;
    if ((MX.hit('Space') || MX.jumpReq) && P.ground && !o.lock) { P.vy = P.jump * (o.jumpMul || 1); P.ground = false; MX.beep(330, 0.08, 'sine', 0.05, 520); }
    MX.jumpReq = false;
    P.vy -= P.grav * dt; P.y += P.vy * dt; const fl = MX.floorAt(P.x, P.z, P.y, P.r * 0.8);
    if (P.y <= fl) { P.y = fl; P.vy = 0; P.ground = true; } else if (P.y > fl + 0.05) P.ground = false;
    for (const b of MX.solids) { if (!b.on || P.vy <= 0) continue; if (P.x > b.x1 && P.x < b.x2 && P.z > b.z1 && P.z < b.z2 && P.y + P.hgt > b.y1 && P.y < b.y1) { P.y = b.y1 - P.hgt; P.vy = 0; } } };

  // ---------- Oberfläche ----------
  function css() { const s = document.createElement('style'); s.textContent = `
#mxc{position:fixed;inset:0;display:block;touch-action:none}
.mxui{position:fixed;z-index:20;font-family:'Baloo 2',system-ui,Arial,sans-serif;color:#fff;text-shadow:0 2px 3px rgba(0,0,0,.6)}
#mxToast{position:fixed;left:50%;top:18%;transform:translateX(-50%);z-index:60;display:flex;flex-direction:column;gap:6px;align-items:center;pointer-events:none}
#mxToast div{background:rgba(10,12,20,.85);color:#fff;padding:8px 16px;border-radius:12px;font:700 16px system-ui,Arial;border:1px solid rgba(255,255,255,.2);animation:mxIn .25s;max-width:86vw;text-align:center}
@keyframes mxIn{from{opacity:0;transform:translateY(-8px)}}
#mxBanner{position:fixed;left:0;right:0;top:32%;z-index:61;text-align:center;pointer-events:none;opacity:0;transition:opacity .4s;font-family:'Bangers','Baloo 2',Impact,sans-serif}
#mxBanner b{display:block;font-size:clamp(30px,6vw,64px);letter-spacing:2px;color:#ffd84a;text-shadow:0 4px 0 #000,0 0 30px rgba(255,200,0,.5)}#mxBanner span{font:700 clamp(14px,2.4vw,22px) system-ui,Arial;color:#fff;text-shadow:0 2px 4px #000}
.mxModal{position:fixed;inset:0;z-index:70;background:rgba(4,6,12,.78);display:flex;align-items:center;justify-content:center;padding:10px}
.mxModal .bx{background:#141826;border:2px solid #3a4a7a;border-radius:18px;width:min(720px,100%);max-height:92vh;overflow:auto;padding:14px 16px;color:#fff;font:15px system-ui,Arial}
.mxModal h2{margin:0 0 8px;font-family:'Bangers',Impact,sans-serif;letter-spacing:1.5px;font-size:30px;color:#ffd84a}
.mxModal .g{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px;margin:8px 0}
.mxModal .it{background:#1e2438;border:2px solid #2e3a5e;border-radius:12px;padding:8px;color:#fff;text-align:left;font:inherit;cursor:pointer}
.mxModal .it.on{border-color:#ffd84a}.mxModal .it.no{opacity:.5}.mxModal .it small{display:block;color:#b8c0d8}
.mxbtn{background:linear-gradient(#ffd84a,#e8a020);color:#2a1a00;border:0;border-radius:12px;padding:10px 18px;font:800 16px system-ui,Arial;cursor:pointer;box-shadow:0 3px 0 #8a5a00}
.mxbtn.alt{background:linear-gradient(#5a6a9a,#3a4a7a);color:#fff;box-shadow:0 3px 0 #1a2a4a}.mxbtn:disabled{opacity:.45}
#mxBtns{position:fixed;right:12px;bottom:14px;z-index:25;display:grid;grid-template-columns:repeat(2,auto);gap:10px;align-items:end;justify-items:end}
.mxb{width:64px;height:64px;border-radius:50%;border:2px solid rgba(255,255,255,.55);background:rgba(20,24,40,.55);color:#fff;font:800 15px system-ui,Arial;touch-action:none;-webkit-user-select:none;user-select:none}
.mxb.big{width:84px;height:84px;font-size:18px;background:rgba(220,60,40,.6)}
body:not(.mxTouch) .mxb:not(.desk){display:none}
#mxJoy{position:fixed;width:110px;height:110px;border-radius:50%;border:2px solid rgba(255,255,255,.4);background:rgba(255,255,255,.08);display:none;z-index:24;pointer-events:none}
#mxJoy i{position:absolute;left:33px;top:33px;width:44px;height:44px;border-radius:50%;background:rgba(255,255,255,.55)}
.mxFloat{position:fixed;z-index:30;pointer-events:none;font:900 22px system-ui,Arial;color:#fff;text-shadow:0 2px 3px #000,0 0 6px rgba(0,0,0,.6);transition:transform .9s ease-out,opacity .9s;white-space:nowrap}
.mxBar{height:10px;border-radius:6px;background:rgba(0,0,0,.5);overflow:hidden;border:1px solid rgba(255,255,255,.25)}.mxBar i{display:block;height:100%;background:linear-gradient(90deg,#ff4a4a,#ffb04a);width:0}
`; document.head.appendChild(s); if (MX.isTouch) document.body.classList.add('mxTouch');
    const t = document.createElement('div'); t.id = 'mxToast'; document.body.appendChild(t); const b = document.createElement('div'); b.id = 'mxBanner'; document.body.appendChild(b); }
  MX.toast = (msg, ms) => { const box = document.getElementById('mxToast'); const d = document.createElement('div'); d.innerHTML = msg; box.appendChild(d); while (box.children.length > 3) box.firstChild.remove(); setTimeout(() => d.remove(), ms || 2600); };
  let bT = 0; MX.banner = (title, sub, ms) => { const b = document.getElementById('mxBanner'); b.innerHTML = '<b>' + title + '</b>' + (sub ? '<span>' + sub + '</span>' : ''); b.style.opacity = 1; clearTimeout(bT); bT = setTimeout(() => (b.style.opacity = 0), ms || 3200); };
  MX.modal = (html, onClose) => { MX.closeModal(); const m = document.createElement('div'); m.className = 'mxModal'; m.innerHTML = '<div class="bx">' + html + '<div style="text-align:right;margin-top:10px"><button class="mxbtn alt" data-x>Schließen</button></div></div>'; document.body.appendChild(m); MX.uiOpen = true; MX.modalEl = m; m._oc = onClose;
    m.querySelector('[data-x]').onclick = () => MX.closeModal(); m.addEventListener('click', (e) => { if (e.target === m) MX.closeModal(); }); return m.querySelector('.bx'); };
  MX.closeModal = () => { const m = MX.modalEl; if (!m) return; MX.modalEl = null; m.remove(); MX.uiOpen = false; if (m._oc) m._oc(); };
  MX.ui = (id, css2) => { let e = document.getElementById(id); if (!e) { e = document.createElement('div'); e.id = id; e.className = 'mxui'; if (css2) e.style.cssText = css2; document.body.appendChild(e); } return e; };
  MX.float = (text, x, y, z, color, big) => { const v = new T.Vector3(x, y, z).project(MX.camera); if (v.z > 1 || Math.abs(v.x) > 1.2 || Math.abs(v.y) > 1.2) return; const e = document.createElement('div'); e.className = 'mxFloat'; e.textContent = text; e.style.color = color || '#fff'; if (big) e.style.fontSize = '30px';
    e.style.left = ((v.x + 1) / 2 * innerWidth + MX.rand(-20, 20)) + 'px'; e.style.top = ((1 - v.y) / 2 * innerHeight) + 'px'; document.body.appendChild(e); setTimeout(() => { e.style.transform = 'translateY(-60px)'; e.style.opacity = 0; }, 20); setTimeout(() => e.remove(), 1000); };

  // ---------- Töne ----------
  let AC = null; MX.audio = () => { if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { AC = false; } } if (AC && AC.state === 'suspended') AC.resume(); return AC; };
  MX.vol = 1;
  MX.beep = (f, d, type, v, f2) => { const c = AC; if (!c || !MX.vol) return; const t = c.currentTime, o = c.createOscillator(), g = c.createGain(); o.type = type || 'sine'; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d); g.gain.setValueAtTime((v || 0.1) * MX.vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + d + 0.02); };
  MX.noise = (d, v, f) => { const c = AC; if (!c || !MX.vol) return; const n = c.sampleRate * d, b = c.createBuffer(1, n, c.sampleRate), a = b.getChannelData(0); for (let i = 0; i < n; i++) a[i] = (Math.random() * 2 - 1) * (1 - i / n); const s = c.createBufferSource(); s.buffer = b; const fl = c.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = f || 1200; const g = c.createGain(); g.gain.value = (v || 0.2) * MX.vol; s.connect(fl); fl.connect(g); g.connect(c.destination); s.start(); };
  MX.sfx = { coin: () => { MX.beep(880, 0.08, 'square', 0.05); setTimeout(() => MX.beep(1320, 0.1, 'square', 0.05), 70); }, hit: () => { MX.noise(0.12, 0.25, 900); MX.beep(140, 0.12, 'square', 0.08, 60); }, up: () => [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => MX.beep(f, 0.14, 'triangle', 0.08), i * 90)), bad: () => MX.beep(200, 0.3, 'sawtooth', 0.08, 90), click: () => MX.beep(600, 0.05, 'square', 0.04) };

  // ---------- Speichern ----------
  const merge = (d, s) => { if (!s || typeof s !== 'object') return d; for (const k of Object.keys(d)) if (k in s) { if (d[k] && typeof d[k] === 'object' && !Array.isArray(d[k])) d[k] = merge(d[k], s[k]); else d[k] = s[k]; } for (const k of Object.keys(s)) if (!(k in d)) d[k] = s[k]; return d; };
  MX.load = (key, def) => { const d = JSON.parse(JSON.stringify(def)); try { const s = JSON.parse(localStorage.getItem(key) || 'null'); return s ? merge(d, s) : d; } catch (e) { return d; } };
  MX.save = (key, obj) => { try { localStorage.setItem(key, JSON.stringify(obj)); return true; } catch (e) { return false; } };

  // ---------- Partikel ----------
  const parts = []; const pg = new T.BoxGeometry(0.18, 0.18, 0.18);
  MX.burst = (x, y, z, c, n, sp) => { for (let i = 0; i < (n || 12); i++) { const m = new T.Mesh(pg, MX.mat(c || '#ffd84a', { basic: true })); m.position.set(x, y, z); MX.scene.add(m); parts.push({ m, vx: MX.rand(-1, 1) * (sp || 5), vy: MX.rand(2, 7), vz: MX.rand(-1, 1) * (sp || 5), t: 0.9 }); } };
  MX.updateParts = (dt) => { for (let i = parts.length - 1; i >= 0; i--) { const p = parts[i]; p.t -= dt; p.vy -= 18 * dt; p.m.position.x += p.vx * dt; p.m.position.y += p.vy * dt; p.m.position.z += p.vz * dt; p.m.scale.setScalar(Math.max(0.01, p.t)); if (p.t <= 0) { MX.scene.remove(p.m); parts.splice(i, 1); } } };

  // ---------- Hauptschleife ----------
  let last = 0, upd = null;
  MX.step = (dt) => { if (upd) upd(dt); MX.updateParts(dt); MX.renderer.render(MX.scene, MX.camera); };
  MX.start = (fn) => { upd = fn; const loop = (t) => { const dt = Math.min(0.05, (t - (last || t)) / 1000); last = t; try { MX.step(dt); } catch (e) { console.error(e); } requestAnimationFrame(loop); }; requestAnimationFrame(loop); };
})();
