'use strict';
// MXNet (Maxi D Studio): Online-Mehrspieler für die MX-Spiele über MQTT (öffentlicher Broker, wie in den anderen Spielen).
// Öffentliche Welt oder privater Raum per Code · andere Spieler als Figuren mit Namen · Chat · Winken · Partner-Bonus.
// Fortschritt bleibt im eigenen Browser; Gegner/Bosse laufen bei jedem selbst. Original in _werkzeuge/mx-net.js.
(function () {
  const N = (window.MXNet = { on: false, room: '', peers: new Map(), near: 0 });
  const ID = Math.random().toString(36).slice(2, 10);
  const BROKER = 'wss://broker.emqx.io:8084/mqtt', MAXP = 24;
  let punchFlag = false, lastPv = 0, playing = false;
  let cfg = null, mq = null, TOP = '', chatT = 0, bar = null, list = null, netBtns = [], lastLook = '';
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const clean = (s, n) => String(s == null ? '' : s).replace(/[\u0000-\u001f\u007f]/g, '').trim().slice(0, n);
  const num = (v) => (typeof v === 'number' && isFinite(v) ? v : 0);
  const COL = /^#[0-9a-fA-F]{3,6}$/;
  const lsg = (k) => { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } };
  const lss = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* egal */ } };
  N.name = () => clean(lsg('mxnet-name'), 16) || 'Spieler' + ID.slice(0, 3).toUpperCase();
  N.bonus = () => (N.near > 0 ? 1.25 : 1);

  N.setup = (c) => {
    cfg = c;
    const st = document.createElement('style'); st.textContent = `
#mxNetBar{position:fixed;left:10px;bottom:10px;z-index:22;display:none;flex-direction:column;align-items:flex-start;gap:6px;max-width:46vw}
#mxNetBar .r{display:flex;gap:6px;flex-wrap:wrap}
#mxNetBar button{background:rgba(14,18,34,.78);color:#fff;border:2px solid rgba(255,255,255,.35);border-radius:12px;padding:6px 10px;font:800 14px system-ui,Arial;cursor:pointer;position:relative}
#mxNetBar button.on{border-color:#5aff8a}
#mxNetList{pointer-events:none;background:rgba(6,8,20,.6);border-radius:10px;padding:5px 9px;font:700 13px system-ui,Arial;color:#fff;line-height:1.4;display:none;text-shadow:0 1px 2px #000}
#mxNetList i{font-style:normal;color:#5aff8a}
.mxNetIn{width:100%;box-sizing:border-box;padding:9px 10px;border-radius:10px;border:2px solid #3a4a7a;background:#0c1020;color:#fff;font:700 16px system-ui,Arial}
.adv-launch .adv-dot{position:absolute;right:-6px;top:-6px;background:#e02020;color:#fff;border-radius:10px;font:800 11px Arial;padding:1px 5px}
body.mxTouch #mxNetBar{bottom:auto;top:calc(50% - 20px)}`;
    document.head.appendChild(st);
    bar = document.createElement('div'); bar.id = 'mxNetBar'; bar.innerHTML = '<div id="mxNetList"></div><div class="r"></div>'; document.body.appendChild(bar);
    list = bar.firstChild;
    N.addBtn('👥 Online', () => N.lobby(), 'mxNetMain');
    netBtns.push(N.addBtn('💬', () => N.chatBox())); netBtns.push(N.addBtn('👋', () => N.emote('👋')));
    netBtns.forEach((b) => (b.style.display = 'none'));
    addEventListener('beforeunload', () => N.leave(true));
    setInterval(() => { if (N.on) sendPose(false); }, 110); // eigener Takt: auch wenn der Tab im Hintergrund ist
  };
  N.addBtn = (label, fn, id) => { const b = document.createElement('button'); b.innerHTML = label; if (id) b.id = id; b.onclick = (e) => { e.preventDefault(); e.stopPropagation(); MX.audio(); if (MX.sfx) MX.sfx.click(); fn(); }; bar.lastChild.appendChild(b); return b; };
  N.addEl = (el) => { bar.lastChild.appendChild(el); return el; };
  N.show = (v) => { if (bar) bar.style.display = v ? 'flex' : 'none'; };

  // ---------- Lobby ----------
  N.lobby = () => {
    const pl = [...N.peers.values()];
    const h = '<h2>👥 ONLINE SPIELEN</h2>' +
      '<p style="margin:0 0 8px">Spiel zusammen mit Freunden oder mit allen, die gerade online sind. Ihr seht euch gegenseitig, könnt chatten und winken' + (cfg.bonusText ? ' – ' + esc(cfg.bonusText) : '') + '. Dein Fortschritt bleibt in deinem Browser.</p>' +
      '<label>Dein Name<br><input class="mxNetIn" id="mxnName" maxlength="16" value="' + esc(N.name()) + '"></label>' +
      (N.on ? '<p style="font-size:17px">✅ Verbunden mit Raum <b style="font-size:22px;letter-spacing:3px;color:#ffd84a">' + esc(N.room) + '</b>' + (N.room === 'WELT' ? ' (öffentlich)' : ' – schick den Code an Freunde!') + '<br>Spieler im Raum: <b>' + (1 + pl.length) + '</b>' + (pl.length ? ' · ' + pl.map((p) => esc(p.n)).join(', ') : '') + '</p><div style="display:flex;gap:8px;flex-wrap:wrap"><button class="mxbtn alt" id="mxnLeave">🚪 Raum verlassen</button></div>'
        : '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px"><button class="mxbtn" id="mxnPub">🌍 Öffentliche Welt</button><button class="mxbtn alt" id="mxnNew">➕ Privater Raum</button></div>' +
          '<div style="display:flex;gap:8px;margin-top:10px"><input class="mxNetIn" id="mxnCode" maxlength="6" placeholder="Raum-Code" style="text-transform:uppercase"><button class="mxbtn alt" id="mxnJoin">Beitreten</button></div>') +
      '<p style="color:#8a94b8;font-size:13px;margin:10px 0 0">Läuft über einen öffentlichen Internet-Server (ohne Konto). Gegner und Bosse sind bei jedem eigene. Schreib im Chat keine persönlichen Daten.</p>';
    const b = MX.modal(h);
    const nm = b.querySelector('#mxnName'); nm.onchange = nm.onblur = () => { const v = clean(nm.value, 16); if (v) lss('mxnet-name', v); };
    const go = (code) => { const v = clean(nm.value, 16); if (v) lss('mxnet-name', v); N.join(code); MX.closeModal(); };
    if (N.on) b.querySelector('#mxnLeave').onclick = () => { N.leave(); MX.closeModal(); };
    else {
      b.querySelector('#mxnPub').onclick = () => go('WELT');
      b.querySelector('#mxnNew').onclick = () => { const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; let c = ''; for (let i = 0; i < 4; i++) c += A[Math.floor(Math.random() * A.length)]; go(c); };
      const ci = b.querySelector('#mxnCode'); const j = () => { const c = clean(ci.value, 6).toUpperCase().replace(/[^A-Z0-9]/g, ''); if (c.length < 3) { MX.toast('Code eingeben (mind. 3 Zeichen)'); return; } go(c); };
      b.querySelector('#mxnJoin').onclick = j; ci.onkeydown = (e) => { if (e.key === 'Enter') j(); };
    }
  };

  // ---------- Verbindung ----------
  N.join = (code) => {
    if (N.on) N.leave(true);
    if (!window.mqtt) { MX.toast('⚠️ Online-Spielen braucht Internet.', 3500); return; }
    N.room = code; TOP = 'mxd-' + cfg.game + '-v1/' + code;
    try { mq = window.mqtt.connect(BROKER, { clientId: 'mxd_' + ID + '_' + Math.random().toString(36).slice(2, 5), keepalive: 30, reconnectPeriod: 4000, connectTimeout: 10000, clean: true }); }
    catch (e) { MX.toast('⚠️ Verbindung fehlgeschlagen.'); mq = null; return; }
    MX.toast('🔌 Verbinde mit Raum ' + esc(code) + ' …');
    const my = mq;
    mq.on('connect', () => { if (mq !== my) return; mq.subscribe(TOP); const first = !N.on; N.on = true; updBar(); if (first) MX.toast('✅ Online im Raum <b>' + esc(code) + '</b>' + (code === 'WELT' ? ' (öffentlich)' : ' – Code an Freunde schicken!'), 4000); sendPose(true); });
    mq.on('message', (t, msg) => { if (mq !== my) return; let m; try { m = JSON.parse(msg.toString()); } catch (e) { return; } if (!m || typeof m !== 'object' || m.i === ID || typeof m.i !== 'string') return; onMsg(m); });
    mq.on('offline', () => { if (mq === my && N.on) MX.toast('📡 Verbindung weg – versuche erneut …'); });
    mq.on('error', () => { /* reconnect läuft automatisch */ });
  };
  N.leave = (quiet) => {
    if (mq) { const c = mq; try { c.removeAllListeners('message'); if (N.on) { c.publish(TOP, JSON.stringify({ t: 'b', i: ID })); setTimeout(() => { try { c.end(false); } catch (e) { /* egal */ } }, 400); } else c.end(true); } catch (e) { try { c.end(true); } catch (e2) { /* egal */ } } }
    mq = null; N.on = false; N.room = ''; for (const p of N.peers.values()) removePeer(p); N.peers.clear(); N.near = 0; updBar();
    if (!quiet) MX.toast('🚪 Offline – du spielst jetzt alleine.');
  };
  function send(o) { if (!mq || !N.on) return; o.i = ID; try { mq.publish(TOP, JSON.stringify(o)); } catch (e) { /* egal */ } }
  N.send = (type, data) => send(Object.assign({ t: 'x', k: String(type) }, { d: data }));
  function sendPose(force) {
    const s = cfg.self(); if (!s) return; const look = cfg.look ? cfg.look() : {}; const lk = JSON.stringify(look);
    const o = { t: 'p', n: N.name(), x: +s.x.toFixed(2), y: +s.y.toFixed(2), z: +s.z.toFixed(2), r: +s.yaw.toFixed(2), s: +s.sp.toFixed(1), a: s.air ? 1 : 0, zo: String(cfg.zone ? cfg.zone() : ''), f: clean(cfg.info ? cfg.info() : '', 40), sc: +(s.scale || 1).toFixed(2) };
    if (force || lk !== lastLook || Math.random() < 0.05) { o.l = look; lastLook = lk; }
    if (punchFlag) { o.k = 1; punchFlag = false; }
    send(o); void force;
  }

  // ---------- Andere Spieler ----------
  function mkLook(l) { const o = {}; if (l && typeof l === 'object') for (const k of ['skin', 'top', 'legs', 'hair', 'shoes']) if (typeof l[k] === 'string' && COL.test(l[k])) o[k] = l[k]; return o; }
  function buildModel(p) {
    if (p.h) MX.scene.remove(p.h.root);
    p.h = MX.human(p.look); const lb = MX.label(p.n, '#ffffff', 0.75); lb.position.y = 2.75; p.h.root.add(lb); p.lb = lb;
    p.h.root.position.set(p.x, p.y, p.z); MX.scene.add(p.h.root);
  }
  function removePeer(p) { if (p.h) MX.scene.remove(p.h.root); if (p.bub) MX.scene.remove(p.bub); }
  N._in = (m) => onMsg(m); // für Tests
  function onMsg(m) {
    if (!m || typeof m !== 'object' || typeof m.i !== 'string' || m.i === ID || m.i.length > 40) return;
    if (m.t === 'b') { const p = N.peers.get(m.i); if (p) { removePeer(p); N.peers.delete(m.i); MX.toast('👋 ' + esc(p.n) + ' ist gegangen.'); updBar(); } return; }
    let p = N.peers.get(m.i);
    if (m.t === 'p') {
      if (!p) { if (N.peers.size >= MAXP) return; p = { i: m.i, n: clean(m.n, 16) || 'Spieler', x: num(m.x), y: num(m.y), z: num(m.z), r: num(m.r), look: mkLook(m.l), seen: 0, sp: 0, a: 0, zo: '', f: '' }; N.peers.set(m.i, p); buildModel(p); MX.toast('👋 <b>' + esc(p.n) + '</b> ist online!'); updBar(); }
      const nn = clean(m.n, 16) || p.n; if (nn !== p.n) { p.n = nn; buildModel(p); }
      if (m.l) { const lk = mkLook(m.l); if (JSON.stringify(lk) !== JSON.stringify(p.look)) { p.look = lk; buildModel(p); } }
      p.tx = num(m.x); p.ty = num(m.y); p.tz = num(m.z); p.tr = num(m.r); p.sp = num(m.s); p.a = m.a ? 1 : 0; p.zo = String(m.zo || '').slice(0, 20); p.f = clean(m.f, 40); p.sc = MX.clamp(num(m.sc) || 1, 0.5, 4); p.seen = performance.now();
      if (m.k && p.h) p.h.punch = 0.25;
      return;
    }
    if (!p) return;
    p.seen = performance.now();
    if (m.t === 'c') { const txt = clean(m.m, 80); if (!txt) return; MX.toast('💬 <b>' + esc(p.n) + ':</b> ' + esc(txt), 5000); bubble(p, txt); return; }
    if (m.t === 'e') { const e = ['👋', '💪', '❤️', '😂', '🔥'].includes(m.e) ? m.e : '👋'; if (p.h && p.h.root.visible) MX.float(e, p.x, p.y + 3.2, p.z, '#fff', true); return; }
    if (m.t === 'x' && cfg.onEvent && p.h) { try { cfg.onEvent(String(m.k), m.d, p); } catch (e) { /* egal */ } }
  }
  function bubble(p, txt) { if (!p.h) return; if (p.bub) p.h.root.remove(p.bub); const s = MX.label(txt.length > 28 ? txt.slice(0, 27) + '…' : txt, '#ffd84a', 0.6); s.position.y = 3.35; p.h.root.add(s); p.bub = s; const me = s; setTimeout(() => { if (p.bub === me) { p.h && p.h.root.remove(me); p.bub = null; } }, 5000); }

  N.chatBox = () => { if (!N.on) { N.lobby(); return; }
    const b = MX.modal('<h2>💬 CHAT</h2><div style="display:flex;gap:8px"><input class="mxNetIn" id="mxnMsg" maxlength="80" placeholder="Nachricht …"><button class="mxbtn" id="mxnSend">Senden</button></div><div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px">' + ['👋', '💪', '❤️', '😂', '🔥'].map((e) => '<button class="mxbtn alt" data-e="' + e + '">' + e + '</button>').join('') + '</div>');
    const i = b.querySelector('#mxnMsg'); setTimeout(() => i.focus(), 50);
    const go = () => { const v = clean(i.value, 80); if (!v) return; if (performance.now() - chatT < 1200) { MX.toast('Nicht so schnell 🙂'); return; } chatT = performance.now(); send({ t: 'c', m: v }); MX.toast('💬 <b>Du:</b> ' + esc(v), 3000); MX.closeModal(); };
    b.querySelector('#mxnSend').onclick = go; i.onkeydown = (e) => { if (e.key === 'Enter') go(); };
    b.querySelectorAll('[data-e]').forEach((el) => (el.onclick = () => { N.emote(el.dataset.e); MX.closeModal(); }));
  };
  N.emote = (e) => { if (!N.on) { N.lobby(); return; } if (performance.now() - chatT < 600) return; chatT = performance.now(); send({ t: 'e', e }); const s = cfg.self(); if (s) MX.float(e, s.x, s.y + 3.2, s.z, '#fff', true); };

  function updBar() {
    const m = document.getElementById('mxNetMain'); if (m) { m.innerHTML = N.on ? '👥 ' + esc(N.room) : '👥 Online'; m.className = N.on ? 'on' : ''; }
    netBtns.forEach((b) => (b.style.display = N.on ? '' : 'none'));
  }
  let listT = 0;
  N.update = (dt, play) => {
    if (!cfg) return; playing = !!play;
    const now = performance.now(); const zone = String(cfg.zone ? cfg.zone() : ''); const s = cfg.self(); let near = 0;
    if (s && typeof s.pv === 'number') { if (s.pv > lastPv + 0.05) punchFlag = true; lastPv = s.pv; }
    for (const p of [...N.peers.values()]) {
      if (now - p.seen > 9000) { removePeer(p); N.peers.delete(p.i); updBar(); continue; }
      if (p.tx === undefined || !p.h) continue;
      const k = Math.min(1, dt * 10); if (Math.hypot(p.tx - p.x, p.tz - p.z) > 25) { p.x = p.tx; p.y = p.ty; p.z = p.tz; } else { p.x += (p.tx - p.x) * k; p.y += (p.ty - p.y) * k; p.z += (p.tz - p.z) * k; }
      p.r += Math.atan2(Math.sin(p.tr - p.r), Math.cos(p.tr - p.r)) * k;
      const vis = playing && p.zo === zone; p.h.root.visible = vis;
      if (vis) { p.h.root.position.set(p.x, p.y, p.z); p.h.root.rotation.y = p.r; p.h.root.scale.setScalar(p.sc || 1); p.h.anim(dt, p.sp, !!p.a); if (s && Math.hypot(p.x - s.x, p.z - s.z) < 14) near++; }
    }
    N.near = near;
    listT -= dt; if (listT <= 0) { listT = 0.5;
      if (N.on && playing) { const pl = [...N.peers.values()].sort((a, b) => (a.zo === zone ? 0 : 1) - (b.zo === zone ? 0 : 1)).slice(0, 6);
        list.style.display = 'block';
        list.innerHTML = '👥 Raum <b>' + esc(N.room) + '</b> · ' + (1 + N.peers.size) + ' Spieler' + (near && cfg.bonusText ? '<br><i>✨ Partner-Bonus aktiv!</i>' : '') + pl.map((p) => '<br>' + (p.zo === zone ? '🟢 ' : '⚪ ') + esc(p.n) + (p.f ? ' · ' + esc(p.f) : '')).join('') + (N.peers.size > 6 ? '<br>… +' + (N.peers.size - 6) : '');
      } else list.style.display = 'none'; }
  };
})();
