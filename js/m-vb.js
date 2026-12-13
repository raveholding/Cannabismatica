/* Sistema VB ONG · Esencia de Vincular Business · 2026-12-13
   Lo que se confirmó en la demo de ONG de Vincular Business, sin tocar datos ni quitar funciones:
   · Menú con los íconos de VB y barra lateral clara en el tema claro (la paleta de la marca se respeta: verde y lima).
   · Resumen: fila «¿Qué querés hacer?» arriba de todo (lo de siempre sigue debajo).
   · Historial de dispensas como una auditoría: hora, legajo, donación, quién dispensó, cómo se identificó al paciente
     y el detalle completo de cada dispensa (trazabilidad del lote y su auditoría).
   · Solicitudes del menú público AL INSTANTE: el sistema revisa la nube aunque esté minimizado o en otra pestaña,
     y apenas vuelve a la pestaña; cuando llega una solicitud avisa como el aviso de transferencias de VB:
     en pantalla, en voz alta y con una notificación del navegador. */
(function (g) {
  'use strict';
  var CM = g.CM, d = g.document; if (!CM || !CM.VIEWS) return;
  var esc = CM.esc;

  /* ---------- íconos de VB en el menú ---------- */
  var EMO = { inicio: '📊', dispensa: '🌿', pacientes: '👥', reprocann: '🛡️', dispensaciones: '🧾', solicitudes: '📥', aportes: '💚', caja: '💵', cultivo: '🌱', trazabilidad: '🔎', inventario: '📦',
    personal: '👔', tareas: '🗂️', fidelizacion: '⭐', 'menu-publico': '🌐', dashboard: '📈', auditoria: '🕵️', ajustes: '⚙️', usuarios: '🔐', nube: '☁️', perifericos: '🖨️', integraciones: '🧩', importexport: '🔄' };
  function iconos() {
    d.querySelectorAll('#nav a[href^="#/"]').forEach(function (a) {
      var k = a.getAttribute('href').slice(2), e = EMO[k];
      if (!e || a.classList.contains('vb-e')) return;
      a.setAttribute('data-vb-em', e); a.classList.add('vb-e');
    });
  }

  /* ---------- Resumen: «¿Qué querés hacer?» ---------- */
  function puede(k) { return !!d.querySelector('#nav a[href="#/' + k + '"]'); }
  function tiles() {
    var abierta = (CM.db.cajas || []).some(function (c) { return c.estado === 'abierta'; });
    var pend = ((CM.db.menu && CM.db.menu.hcs) || []).filter(function (x) { return x.estado === 'pendiente'; }).length;
    var T = [
      ['dispensa', '🌿', 'Dispensar', 'Identificá con huella y entregá · F1', 1],
      ['pacientes', '👥', 'Pacientes', 'Legajo, REPROCANN e historia'],
      ['solicitudes', '📥', 'Solicitudes', pend ? pend + ' para verificar' : 'Formularios y turnos del menú'],
      ['reprocann', '🛡️', 'REPROCANN', 'Vencimientos y trámites'],
      ['caja', '💵', abierta ? 'Caja abierta' : 'Abrir caja', abierta ? 'Donaciones, ingresos y egresos' : 'Empezá el día con el efectivo'],
      ['personal', '👔', 'Fichar', 'Entrada y salida del equipo'],
      ['cultivo', '🌱', 'Cultivo', 'Ciclos, genéticas y planilla']
    ].filter(function (t) { return puede(t[0]); });
    if (!T.length) return '';
    return '<section class="vb-qq" aria-label="¿Qué querés hacer?"><h2>¿Qué querés hacer?</h2><div class="vb-qg">' + T.map(function (t) {
      return '<a class="vb-q' + (t[4] ? ' pri' : '') + '" href="#/' + t[0] + '"><span class="vb-qe" aria-hidden="true">' + t[1] + '</span><span><b>' + esc(t[2]) + '</b><small>' + esc(t[3]) + '</small></span></a>';
    }).join('') + '</div></section>';
  }
  function hoyRow() {
    var db = CM.db, h = CM.hoy(), ay = CM.addDays ? CM.addDays(h, -1) : '';
    var dh = (db.disp || []).filter(function (x) { return x.fecha === h && !x.anulada; });
    var apD = function (f) { return (db.aportes || []).filter(function (a) { return a.fecha === f && a.estado !== 'anulado' && !a.anulado; }).reduce(function (s, a) { return s + (a.cent || 0); }, 0); };
    var aH = apD(h), aA = ay ? apD(ay) : 0, vr = aA ? Math.round((aH - aA) / aA * 100) : null;
    var gr = dh.filter(function (x) { return x.unidad === 'g'; }).reduce(function (s, x) { return s + (+x.cant || 0); }, 0), un = dh.filter(function (x) { return x.unidad !== 'g'; }).reduce(function (s, x) { return s + (+x.cant || 0); }, 0);
    var ult = {}; (db.fichas || []).filter(function (f) { return f.fecha === h; }).sort(function (a, b) { return String(a.ts).localeCompare(String(b.ts)); }).forEach(function (f) { ult[f.emp] = f.tipo; });
    var pres = Object.keys(ult).filter(function (k) { return ult[k] === 'entrada'; }).length, staff = (db.staff || []).filter(function (e) { return e.activo !== false; }).length;
    var sol = ((db.menu && db.menu.hcs) || []).filter(function (x) { return x.estado === 'pendiente'; }).length + ((db.menu && db.menu.turnos) || []).filter(function (x) { return x.estado === 'solicitado'; }).length;
    var K = [];
    if (puede('aportes') || puede('caja')) K.push(['Donaciones de hoy', CM.fmtMoney(aH), vr === null ? 'Sin donaciones ayer para comparar' : (vr >= 0 ? '▲ ' : '▼ ') + Math.abs(vr) + ' % frente a ayer']);
    if (puede('dispensa')) K.push(['Dispensado hoy', (CM.fmtNum ? CM.fmtNum(gr) : gr) + ' g' + (un ? ' + ' + un + ' u' : ''), dh.length + ' entrega(s)']);
    if (puede('personal')) K.push(['Equipo presente', pres + ' de ' + staff, 'fichó entrada hoy']);
    if (puede('solicitudes')) K.push(['Solicitudes para atender', String(sol), sol ? 'del menú público, para verificar' : 'Todo al día', sol ? '#/solicitudes' : '']);
    if (!K.length) return '';
    return '<section class="vb-hoy" aria-label="Hoy"><div class="vb-hg">' + K.map(function (k) { var tag = k[3] ? 'a' : 'div'; return '<' + tag + ' class="vb-k"' + (k[3] ? ' href="' + k[3] + '"' : '') + '><small>' + esc(k[0]) + '</small><b>' + esc(k[1]) + '</b><span>' + esc(k[2]) + '</span></' + tag + '>'; }).join('') + '</div></section>';
  }
  function engancharInicio() {
    var V = CM.VIEWS; if (!V.inicio || V.inicio._vb) return;
    var o = V.inicio; V.inicio = function () { var h = o.apply(this, arguments); try { return tiles() + hoyRow() + h; } catch (e) { return h; } }; V.inicio._vb = true;
  }

  /* ---------- Historial de dispensas: datos de auditoría ---------- */
  function aporteDe(dd) {
    var A = CM.db.aportes || [];
    return A.filter(function (a) { return a.id === dd.aporte || a.disp === dd.id || (a.disps && a.disps.indexOf(dd.id) >= 0) || (dd.grupo && a.disp === dd.grupo); })[0] || null;
  }
  function identDe(dd) {
    var leg = CM.legDe ? CM.legDe(dd.dni) : '', t = Date.parse(dd.ts) || 0;
    var hit = (CM.db.audit || []).filter(function (x) {
      if (x.accion !== 'Huella: paciente identificado' || x.user !== dd.user) return false;
      var tx = Date.parse(x.ts) || 0; return tx <= t + 60000 && t - tx < 45 * 60000 && (!leg || String(x.detalle || '').indexOf(leg) >= 0);
    })[0];
    return hit;
  }
  CM.dispExtra = function (dd) {
    var a = aporteDe(dd), h = identDe(dd);
    return {
      ap: a ? esc(CM.fmtMoney(a.cent)) + '<br><small class="hint">' + esc(CM.medioTxt ? CM.medioTxt(a) : a.medio) + '</small>' : '<small class="hint">Sin donación</small>',
      ident: h ? '<span class="pill p-ok">☝️ Huella</span>' : '<span class="pill">Búsqueda</span>'
    };
  };
  CM.acts['disp-det'] = function (t) {
    var id = t.getAttribute('data-id'), dd = (CM.db.disp || []).filter(function (x) { return x.id === id; })[0]; if (!dd) return;
    var p = CM.paciente ? CM.paciente(dd.dni) : null, a = aporteDe(dd), h = identDe(dd);
    var lote = (CM.db.lotes || []).filter(function (l) { return l.id === dd.lote; })[0] || {};
    var grupo = dd.grupo ? (CM.db.disp || []).filter(function (x) { return x.grupo === dd.grupo; }) : [dd];
    var au = (CM.db.audit || []).filter(function (x) { var s = String(x.detalle || ''); return s.indexOf(dd.id) >= 0 || (a && s.indexOf(a.id) >= 0); }).slice(0, 12);
    if (h) au.unshift(h);
    var fila = function (k, v) { return '<div><small>' + esc(k) + '</small><b>' + v + '</b></div>'; };
    var body = (dd.anulada ? '<div class="note bad" role="status"><b>Anulada</b> · ' + esc(dd.anulada.motivo || '') + (dd.anulada.user ? ' · ' + esc(dd.anulada.user) : '') + '</div>' : '') +
      '<div class="kv vb-kv">' +
      fila('Paciente', p ? '<a href="#/paciente/' + esc(dd.dni) + '">' + esc(p.nombre) + '</a>' : esc(dd.dni)) +
      fila('Legajo · DNI', esc((CM.legDe ? CM.legDe(dd.dni) : '') + ' · ' + dd.dni)) +
      fila('Fecha y hora', esc(CM.fmtFecha(dd.fecha) + ' · ' + CM.fmtHora(dd.ts) + ' h')) +
      fila('Dispensó (usuario)', esc(dd.user || '—')) +
      fila('Identificación del paciente', h ? 'Huella en el lector · ' + esc(CM.fmtHora(h.ts)) + ' h' : 'Búsqueda por nombre, legajo o documento') +
      fila('Donación', a ? esc(CM.fmtMoney(a.cent) + ' · ' + (CM.medioTxt ? CM.medioTxt(a) : a.medio)) + (a.comp ? ' · comprobante ' + esc(a.comp) : '') : 'Sin donación') +
      (dd.indic ? fila('Indicación', esc(dd.indic)) : '') + (dd.obs ? fila('Observaciones', esc(dd.obs)) : '') +
      '</div><h3 style="margin:16px 0 8px">Productos y trazabilidad</h3><div class="tw"><table><thead><tr><th>N.º</th><th>Preparado</th><th>Lote</th><th>Ciclo · genética</th><th class="n">Cantidad</th></tr></thead><tbody>' +
      grupo.map(function (x) { return '<tr><td>' + esc(x.id) + '</td><td>' + esc(x.nombre) + '</td><td>' + esc(x.lote) + '</td><td>' + esc([x.cu, x.genVar || x.gen].filter(Boolean).join(' · ') || (lote.cu || '—')) + '</td><td class="n">' + esc(CM.fmtNum ? CM.fmtNum(x.cant) + ' ' + x.unidad : x.cant + ' ' + x.unidad) + '</td></tr>'; }).join('') +
      '</tbody></table></div><h3 style="margin:16px 0 8px">Auditoría de la operación</h3>' +
      (au.length ? '<div class="tw"><table><thead><tr><th>Hora</th><th>Usuario</th><th>Acción</th><th>Detalle</th></tr></thead><tbody>' + au.map(function (x) { return '<tr><td>' + esc(CM.fmtFecha(String(x.ts).slice(0, 10)) + ' ' + CM.fmtHora(x.ts)) + '</td><td>' + esc(x.user || '') + '</td><td>' + esc(x.accion) + '</td><td>' + esc(x.detalle || '') + '</td></tr>'; }).join('') + '</tbody></table></div>' : '<p class="hint">Sin registros de auditoría para esta dispensa.</p>');
    CM.modal.open({ title: 'Dispensa ' + dd.id, wide: true, body: body, footer: '<button class="btn" data-act="modal-close">Cerrar</button>' });
  };

  /* ---------- Solicitudes del menú público: al instante y con aviso ---------- */
  var AV_KEY = 'cm.vb.avisos.vistos', primera = true;
  function vistos() { try { return JSON.parse(localStorage.getItem(AV_KEY) || '[]'); } catch (e) { return []; } }
  function guardarVistos(a) { try { localStorage.setItem(AV_KEY, JSON.stringify(a.slice(-500))); } catch (e) { /* nada */ } }
  function pendientes() {
    var m = (CM.db && CM.db.menu) || {}, out = [];
    (m.hcs || []).forEach(function (x) { if (x.estado === 'pendiente') out.push({ id: 'hc:' + x.id, t: 'Nueva solicitud de historia clínica de ' + (x.nombre || 'un paciente'), s: 'Legajo ' + (x.leg || '—'), voz: 'Nueva solicitud de historia clínica de ' + (x.nombre || 'un paciente') }); });
    (m.turnos || []).forEach(function (x) { if (x.estado === 'solicitado') out.push({ id: 'tu:' + x.id, t: 'Pedido de turno de ' + (x.ident || 'un paciente'), s: (x.motivo || '') + (x.fecha ? ' · ' + CM.fmtFecha(x.fecha) : ''), voz: 'Pedido de turno de ' + (x.ident || 'un paciente') }); });
    (m.altas || []).forEach(function (x) { if (x.estado === 'pendiente') out.push({ id: 'cl:' + x.id, t: 'Nueva alta al Club de ' + [x.nom, x.ape].join(' '), s: 'Desde el menú público', voz: 'Nueva alta al club de ' + [x.nom, x.ape].join(' ') }); });
    return out;
  }
  function cfgAv() { var c = CM.db && CM.db.cfg; if (!c) return { voz: true, noti: true, sonido: true }; return c.avisoSol || (c.avisoSol = { voz: true, noti: true, sonido: true }); }
  function hablar(t) { try { if (!g.speechSynthesis) return; var u = new SpeechSynthesisUtterance(t); u.lang = 'es-AR'; var vs = speechSynthesis.getVoices ? speechSynthesis.getVoices() : []; var v = vs.filter(function (x) { return /^es[-_]AR/i.test(x.lang); })[0] || vs.filter(function (x) { return /^es/i.test(x.lang); })[0]; if (v) u.voice = v; speechSynthesis.speak(u); } catch (e) { /* nada */ } }
  function sonar() { try { var C = g.AudioContext || g.webkitAudioContext; if (!C) return; var ac = new C(), o = ac.createOscillator(), gg = ac.createGain(); o.type = 'sine'; o.frequency.value = 880; gg.gain.setValueAtTime(0.0001, ac.currentTime); gg.gain.exponentialRampToValueAtTime(0.25, ac.currentTime + 0.02); gg.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + 0.5); o.connect(gg); gg.connect(ac.destination); o.start(); o.stop(ac.currentTime + 0.55); o.onended = function () { try { ac.close(); } catch (e) { /* nada */ } }; } catch (e) { /* nada */ } }
  function banner(x) {
    var w = d.getElementById('vbAvisos'); if (!w) { w = d.createElement('div'); w.id = 'vbAvisos'; w.setAttribute('role', 'status'); w.setAttribute('aria-live', 'polite'); d.body.appendChild(w); }
    var el = d.createElement('div'); el.className = 'vb-av';
    el.innerHTML = '<span class="vb-av-i" aria-hidden="true">📥</span><div><b>' + esc(x.t) + '</b><small>' + esc(x.s) + '</small></div><a class="btn sm pri" href="#/solicitudes">Ver</a><button type="button" class="vb-av-x" aria-label="Cerrar aviso">×</button>';
    el.querySelector('.vb-av-x').onclick = function () { el.remove(); };
    el.querySelector('a').onclick = function () { el.remove(); };
    w.appendChild(el); setTimeout(function () { if (el.parentNode) el.remove(); }, 60000);
  }
  function avisar(x) {
    var c = cfgAv();
    banner(x);
    if (c.sonido) sonar();
    if (c.voz) hablar(x.voz);
    if (c.noti && typeof Notification !== 'undefined' && Notification.permission === 'granted') { try { var n = new Notification('📥 ' + x.t, { body: x.s + ' · ' + ((CM.db.ong && CM.db.ong.nombre) || 'Sistema VB'), tag: 'cm-' + x.id }); n.onclick = function () { try { g.focus(); location.hash = '#/solicitudes'; n.close(); } catch (e) { /* nada */ } }; } catch (e) { /* nada */ } }
    try { CM.audit('Aviso de solicitud', x.t + ' · ' + x.s); } catch (e) { /* nada */ }
  }
  function revisarAvisos() {
    if (!CM.db || !CM.db.menu || !d.querySelector('#nav a[href="#/solicitudes"]')) return;
    var vs = vistos(), p = pendientes(), nuevos = p.filter(function (x) { return vs.indexOf(x.id) < 0; });
    if (primera) { primera = false; if (nuevos.length) guardarVistos(vs.concat(nuevos.map(function (x) { return x.id; }))); return; }   /* al abrir el sistema no repite los que ya estaban */
    if (!nuevos.length) return;
    guardarVistos(vs.concat(nuevos.map(function (x) { return x.id; })));
    nuevos.slice(0, 3).forEach(avisar);
    if (nuevos.length > 3) banner({ t: 'Y ' + (nuevos.length - 3) + ' solicitudes más', s: 'Abrí Solicitudes para verlas' });
  }
  /* revisar la nube aunque la pestaña esté minimizada, y al volver a la pestaña */
  function N() { return CM.nube || {}; }
  function sesionOk() { var n = N(); return n.activa && !n.anon && n.ses && n._i; }
  function cicloYa() { var n = N(); if (!sesionOk() || n.enCurso) return; try { n._i.ciclo(); } catch (e) { /* nada */ } }
  function vistazo() {
    var n = N(); if (!sesionOk() || n.enCurso || !d.hidden) return;   /* visible: ya revisa cada 15 s */
    if (!(CM.can && (CM.can('menu', 'oper') || CM.can('pacientes', 'oper')))) return;
    try { n._i.rpc('solicitudes_listar', {}).then(function (l) { if (l && l.length) cicloYa(); }, function () { /* próximo intento */ }); } catch (e) { /* nada */ }
  }
  setInterval(vistazo, 20000);
  setInterval(revisarAvisos, 2000);
  d.addEventListener('visibilitychange', function () { if (!d.hidden) cicloYa(); });
  g.addEventListener('focus', cicloYa);
  /* permiso de notificaciones: se pide una sola vez, con el primer toque dentro del panel */
  d.addEventListener('click', function () {
    try { if (typeof Notification === 'undefined' || Notification.permission !== 'default' || !d.querySelector('#nav a[href="#/solicitudes"]') || localStorage.getItem('cm.vb.notiPedido')) return; localStorage.setItem('cm.vb.notiPedido', '1'); Notification.requestPermission(); } catch (e) { /* nada */ }
  }, true);
  /* Solicitudes: estado de los avisos y prueba */
  function engancharSol() {
    var V = CM.VIEWS; if (!V.solicitudes || V.solicitudes._vb) return;
    var o = V.solicitudes; V.solicitudes = function () {
      var h = o.apply(this, arguments), c = cfgAv(), np = typeof Notification === 'undefined' ? 'no' : Notification.permission;
      return '<section class="card vb-avcfg"><div class="row sp"><div><h2>Avisos de solicitudes</h2><p class="hint" style="margin:4px 0 0">Cuando alguien completa el formulario del menú público, aparece acá en segundos y el sistema avisa en pantalla' + (c.voz ? ', en voz alta' : '') + (c.noti && np === 'granted' ? ' y con una notificación' : '') + '. Funciona con el sistema abierto, aunque esté minimizado.</p></div><div class="row">' +
        '<label class="row" style="gap:6px"><input type="checkbox" data-vbav="voz"' + (c.voz ? ' checked' : '') + '> Voz</label><label class="row" style="gap:6px"><input type="checkbox" data-vbav="sonido"' + (c.sonido ? ' checked' : '') + '> Sonido</label><label class="row" style="gap:6px"><input type="checkbox" data-vbav="noti"' + (c.noti ? ' checked' : '') + '> Notificación</label>' +
        (np === 'default' ? '<button class="btn sm pri" data-act="vb-noti">Activar notificaciones</button>' : np === 'denied' ? '<span class="pill p-warn">El navegador bloqueó las notificaciones</span>' : '') +
        '<button class="btn sm" data-act="vb-prueba">Probar aviso</button></div></div></section>' + h;
    }; V.solicitudes._vb = true;
  }
  CM.acts['vb-noti'] = function () { try { Notification.requestPermission().then(function () { CM.render(); }); } catch (e) { /* nada */ } };
  CM.acts['vb-prueba'] = function () { avisar({ id: 'prueba', t: 'Así llega una solicitud nueva', s: 'Aviso de prueba', voz: 'Así suena el aviso de una solicitud nueva' }); };
  d.addEventListener('change', function (e) { var t = e.target; if (!t.getAttribute || !t.getAttribute('data-vbav')) return; cfgAv()[t.getAttribute('data-vbav')] = t.checked; try { CM.save(); } catch (x) { /* nada */ } });

  /* ---------- estilos ---------- */
  var css = d.createElement('style'); css.id = 'vb-esencia';
  css.textContent =
    '#nav a.vb-e>svg{display:none}#nav a.vb-e::before{content:attr(data-vb-em);width:22px;text-align:center;font-size:17px;line-height:1;flex:none}' +
    'html[data-tema="claro"] body:not(.pub) .side{--tx:#111214;--mu:#5f6a5a;--ac:#1F8A70;--bd:#e6eae1;--bd2:#d3dacd;--s2:#eef1ea;background:#fff;color:#111214;border-right:1px solid #e6eae1}' +
    'html[data-tema="claro"] body:not(.pub) .side .nav a{color:#262b23;opacity:1}html[data-tema="claro"] body:not(.pub) .side .nav a:hover{background:#eef1ea;color:#111214}' +
    'html[data-tema="claro"] body:not(.pub) .side .nav a[aria-current="page"]{background:rgba(31,138,112,.12);color:#176f5a;border-color:rgba(31,138,112,.3);font-weight:700}' +
    'html[data-tema="claro"] body:not(.pub) .side .nav-h,html[data-tema="claro"] body:not(.pub) .side .foot{color:#5f6a5a}' +
    'html[data-tema="claro"] body:not(.pub) .side .brand img,html[data-tema="claro"] body:not(.pub) .side img.logo{filter:brightness(.55) saturate(1.4)}' +
    '.vb-qq{margin:0 0 16px}.vb-qq h2{font-size:1.05rem;margin:0 0 10px}.vb-qg{display:grid;grid-template-columns:repeat(7,minmax(150px,1fr));gap:12px;overflow-x:auto;padding-bottom:4px}' +
    '.vb-q{display:flex;align-items:center;gap:12px;min-height:88px;padding:14px;border-radius:18px;border:1px solid var(--bd);background:var(--s1);color:var(--tx);text-decoration:none}' +
    '.vb-q:hover{border-color:var(--ac)}.vb-q b{display:block;font-size:15px;color:var(--tx)}.vb-q.pri b{color:inherit}html[data-tema="claro"] .vb-q.pri{color:#fff}.vb-q small{display:block;color:var(--mu);font-size:12.5px;line-height:1.3}.vb-qe{font-size:26px;line-height:1}' +
    '.vb-q.pri{background:var(--ac);border-color:var(--ac);color:var(--ac-ink,#0B0E09)}.vb-q.pri small{color:inherit;opacity:.85}' +
    '@media(max-width:899px){.vb-qg{grid-template-columns:repeat(7,170px)}}' +
    '.vb-kv{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px 18px}.vb-kv>div{display:flex;flex-direction:column;border-bottom:1px solid var(--bd);padding:6px 0}.vb-kv small{color:var(--mu)}@media(max-width:640px){.vb-kv{grid-template-columns:1fr}}' +
    '#vbAvisos{position:fixed;top:14px;right:14px;z-index:9999;display:flex;flex-direction:column;gap:10px;width:min(400px,calc(100vw - 28px))}' +
    '.vb-av{display:flex;align-items:center;gap:12px;padding:14px;border-radius:16px;background:var(--s1,#fff);color:var(--tx,#111);border:2px solid var(--ac,#1F8A70);box-shadow:0 14px 40px rgba(0,0,0,.25);animation:vbav .3s ease-out}' +
    '.vb-av>div{flex:1}.vb-av b{display:block}.vb-av small{color:var(--mu)}.vb-av-i{font-size:26px}.vb-av-x{all:unset;cursor:pointer;font-size:22px;padding:0 6px;color:var(--mu)}' +
    '@keyframes vbav{from{transform:translateY(-12px);opacity:0}to{transform:none;opacity:1}}@media(prefers-reduced-motion:reduce){.vb-av{animation:none}}' +
    '.vb-avcfg{margin-bottom:14px}' +
    '.vb-hoy{margin:0 0 16px}.vb-hg{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:12px}.vb-k{display:flex;flex-direction:column;gap:2px;padding:16px;border-radius:18px;border:1px solid var(--bd);background:var(--s1);color:var(--tx);text-decoration:none}' +
    '.vb-k small{color:var(--mu);font-weight:600}.vb-k b{font-size:1.7rem;letter-spacing:-.02em;color:var(--ac)}.vb-k span{font-size:12.5px;color:var(--mu)}a.vb-k:hover{border-color:var(--ac)}';
  d.head.appendChild(css);

  /* ---------- enganche ---------- */
  engancharInicio(); engancharSol();
  CM.afterRender = (function (prev) { return function (r) { if (prev) prev(r); try { engancharInicio(); engancharSol(); iconos(); } catch (e) { /* nada */ } }; })(CM.afterRender);
  var raf = 0; new MutationObserver(function () { if (raf) return; raf = requestAnimationFrame(function () { raf = 0; try { iconos(); } catch (e) { /* nada */ } }); }).observe(d.body, { childList: true, subtree: true });
})(window);
