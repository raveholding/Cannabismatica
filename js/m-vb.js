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
  /* los mismos íconos de la demo de ONG de Vincular Business */
  var EMO = { inicio: '📊', dispensa: '🌿', pacientes: '👥', reprocann: '🛡️', dispensaciones: '🧾', solicitudes: '📥', aportes: '💚', caja: '💵', 'cajas-tr': '🔁', 'cajas-suc': '🏬', cierre: '🔒', 'cajas-cerradas': '🗄️', cultivo: '🌱', trazabilidad: '📦', inventario: '🗃️',
    personal: '👔', tareas: '🗂️', fidelizacion: '⭐', 'menu-publico': '🌐', dashboard: '📈', auditoria: '🕵️', ajustes: '⚙️', usuarios: '🔐', nube: '☁️', perifericos: '🖨️', integraciones: '🔗', importexport: '🔄', modulos: '🧩' };
  CM.VB_EMO = EMO;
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
    var apD = function (f) { return (db.aportes || []).filter(function (a) { return a.fecha === f && a.estado !== 'anulado' && a.estado !== 'quitada' && !a.anulado; }).reduce(function (s, a) { return s + (a.cent || 0); }, 0); };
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
  var AV_KEY = 'cm.vb.avisos.vistos', primera = true, sesAv = null;
  /* en el celular (app instalada) Chrome no deja usar «new Notification»: hay que mostrarla con el service worker */
  function notificar(t, s, tag) {
    if (typeof Notification === 'undefined' || Notification.permission !== 'granted') return;
    var o = { body: s, tag: tag, icon: 'assets/icon-192.png', badge: 'assets/icon-192.png', renotify: true, vibrate: [200, 80, 200], data: { h: '#/solicitudes' } };
    function comun() { try { var n = new Notification(t, o); n.onclick = function () { try { g.focus(); location.hash = '#/solicitudes'; n.close(); } catch (e) { /* nada */ } }; } catch (e) { /* nada */ } }
    try { if (!navigator.serviceWorker) return comun(); navigator.serviceWorker.getRegistration().then(function (r) { if (r && r.active && r.showNotification) return r.showNotification(t, o); comun(); }).catch(comun); } catch (e) { comun(); }
  }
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
    var el = d.createElement('div'); el.className = 'vb-nt';
    el.innerHTML = '<span class="vb-nt-i" aria-hidden="true">📥</span><div><b>' + esc(x.t) + '</b><small>' + esc(x.s) + '</small></div><a class="btn sm pri" href="#/solicitudes">Ver</a><button type="button" class="vb-nt-x" aria-label="Cerrar aviso">×</button>';
    el.querySelector('.vb-nt-x').onclick = function () { el.remove(); };
    el.querySelector('a').onclick = function () { el.remove(); };
    w.appendChild(el); setTimeout(function () { if (el.parentNode) el.remove(); }, 60000);
  }
  function avisar(x) {
    var c = cfgAv();
    banner(x);
    if (c.sonido) sonar();
    if (c.voz) hablar(x.voz);
    if (c.noti) notificar('📥 ' + x.t, x.s + ' · ' + ((CM.db.ong && CM.db.ong.nombre) || 'Sistema VB'), 'cm-' + x.id);
    try { CM.audit('Aviso de solicitud', x.t + ' · ' + x.s); } catch (e) { /* nada */ }
  }
  function revisarAvisos() {
    if (!CM.db || !CM.db.menu || !d.querySelector('#nav a[href="#/solicitudes"]')) return;
    var vs = vistos(), p = pendientes(), nuevos = p.filter(function (x) { return vs.indexOf(x.id) < 0; });
    var nn = N(); if (nn.ses !== sesAv) { sesAv = nn.ses; primera = true; }
    if (primera) {   /* al entrar: un solo aviso con lo que llegó mientras el sistema estaba cerrado */
      if (nn.activa && nn.ses && nn.ses.at && (nn.enCurso || !nn.ultSync)) return;
      primera = false; if (!nuevos.length) return;
      guardarVistos(vs.concat(nuevos.map(function (x) { return x.id; })));
      if (nuevos.length > 1) banner({ t: nuevos.length + ' solicitudes para atender', s: 'Llegaron mientras no estabas' }); else banner(nuevos[0]);
      if (cfgAv().sonido) sonar(); return;
    }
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
    if (Date.now() - (n.ultSync || 0) > 40000) return cicloYa();   /* minimizado: también trae lo que cargaron otros equipos */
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



  /* ---------- Módulos (como en Vincular Business): prender y apagar cada módulo ---------- */
  var MOD_D = { dispensaciones: 'Dispensa con teclas F, historial y etiquetas', pacientes: 'Legajos, solicitudes del menú y Drive', aportes: 'Donaciones voluntarias y comprobantes', reprocann: 'Vencimientos de la ONG y de cada paciente',
    trazabilidad: 'Stock por lote y movimientos', dashboard: 'Indicadores y gráficos', caja: 'Cajas, traspasos, arqueo y cierres', inventario: 'Insumos, envases y materiales', fidelizacion: 'Club, sellos, cupones y membresías', personal: 'Legajos, fichaje, horas y vacaciones',
    tareas: 'Tareas del equipo y organigrama', menu: 'Menú público con formulario y turnero', nube: 'Respaldo y sincronización', perifericos: 'Impresora, lector de huellas y ticket', importexport: 'Importar y exportar datos', integraciones: 'Conexiones con otros servicios', cultivo: 'Ciclos, genéticas y planilla de seguimiento' };
  if (CM.NAV && !CM.NAV.some(function (n) { return n[0] === 'modulos'; })) {
    var ia = -1; CM.NAV.forEach(function (n, i) { if (n[0] === 'ajustes') ia = i; });
    CM.NAV.splice(ia >= 0 ? ia + 1 : CM.NAV.length, 0, ['modulos', 'Módulos', 'gear', 'ajustes']);
  }
  if (CM.TITULOS) CM.TITULOS.modulos = 'Módulos';
  CM.VIEWS.modulos = function () {
    var vistos = {}, mods = [], PROT = ['inicio', 'ajustes', 'usuarios', 'auditoria'];
    (CM.NAV || []).forEach(function (n) {
      if (n[0] === '-' || PROT.indexOf(n[3]) >= 0) return;
      if (vistos[n[3]]) { vistos[n[3]].n += ' · ' + n[1]; return; }
      vistos[n[3]] = { k: n[3], r: n[0], n: n[1] }; mods.push(vistos[n[3]]);
    });
    var edita = CM.can && CM.can('ajustes', 'admin');
    return '<div class="page-h"><div><h1>Módulos</h1><p>Prendé o apagá cada módulo según cómo trabaja la fundación. Lo apagado desaparece del menú y no se borra ningún dato.</p></div></div>' +
      '<section class="card"><div class="row" style="gap:10px"><span style="font-size:24px">🧩</span><div><h2 style="margin:0">Modelo de negocio</h2><p style="margin:4px 0 0"><b>ONG de cannabis medicinal</b> <span class="pill">Sistema VB a medida</span></p><p class="hint" style="margin:4px 0 0">Rubro: ' + esc((CM.db.cfg && CM.db.cfg.rubroOng) || '') + '</p></div></div></section>' +
      '<form class="card f" data-form="cfg-mods" style="margin-top:14px"><h2>Módulos del sistema</h2><div class="vb-mods">' + mods.map(function (m) {
        var on = !(CM.modApagado && CM.modApagado(m.k));
        return '<label class="vb-mod"><span class="vb-mi" aria-hidden="true">' + (EMO[m.r] || '🧩') + '</span><span class="vb-mt"><b>' + esc(m.n) + '</b><small>' + esc(MOD_D[m.k] || '') + '</small></span><span class="vb-sw"><input type="checkbox" name="' + esc(m.k) + '"' + (on ? ' checked' : '') + (edita ? '' : ' disabled') + '><i></i></span></label>';
      }).join('') + '</div><div class="row" style="margin-top:12px"><button class="btn pri" type="submit"' + (edita ? '' : ' disabled') + '>Guardar módulos</button>' + (edita ? '' : '<span class="hint">Sólo la administración cambia los módulos.</span>') + '</div></form>';
  };

  /* ---------- barra lateral y barra de arriba como Vincular Business ---------- */
  function iniciales(n) { return String(n || '?').replace(/\(.*?\)/g, '').trim().split(/\s+/).slice(0, 2).map(function (x) { return x.charAt(0).toUpperCase(); }).join(''); }
  function usuario() {
    var me = CM.nube && CM.nube.ses && CM.nube.ses.me, u = CM.usuarioActual ? CM.usuarioActual() : null;
    var nombre = (me && me.nombre) || (u && u.nombre) || (CM.db && CM.db.cfg && CM.db.cfg.operador) || '', rol = (me && me.rol) || (u && u.rol) || (CM.db && CM.db.cfg && CM.db.cfg.rol) || '';
    return { nombre: String(nombre).replace(/\s*\((ficticio|ficticia|ejemplo)\)/i, ''), rol: (CM.ROLES && CM.ROLES[rol]) || rol };
  }
  function lateral() {
    var side = d.querySelector('aside.side'); if (!side || d.body.classList.contains('pub')) return;
    var u = usuario(), box = d.getElementById('vbUser');
    if (!u.nombre) { if (box) box.hidden = true; return; }
    /* pie del menú como Vincular Business (AlmacenRAVE): siempre visible abajo */
    var wa = 'https://wa.me/' + ((CM.DEV && CM.DEV.wa) || '5493874484132') + '?text=' + encodeURIComponent('Hola Vincular Business, consulto por el sistema de la fundación.');
    var html = '<div class="bp-user"><span class="bp-av" aria-hidden="true">' + esc(String(u.nombre).trim().charAt(0).toUpperCase()) + '</span><span class="bp-nm"><b>' + esc(u.nombre) + '</b><span>' + esc(u.rol) + '</span></span><button type="button" class="bp-out" data-act="vb-salir" aria-label="Cerrar sesión" title="Cerrar sesión">🚪</button></div>' +
      '<div class="bp-dev"><span>Desarrollado por <b>Vincular Business</b></span><span class="bp-ls"><a class="wa" href="' + wa + '" target="_blank" rel="noopener noreferrer" aria-label="Escribir por WhatsApp" title="WhatsApp"><svg viewBox="0 0 32 32" width="16" height="16" fill="currentColor" aria-hidden="true"><path d="M16 3C8.8 3 3 8.7 3 15.8c0 2.3.6 4.5 1.8 6.4L3 29l7-1.8c1.8 1 3.9 1.5 6 1.5 7.2 0 13-5.7 13-12.8S23.2 3 16 3zm0 23.4c-1.9 0-3.8-.5-5.4-1.5l-.4-.2-4.1 1.1 1.1-4-.3-.4c-1.1-1.7-1.6-3.6-1.6-5.6C5.3 10 10.1 5.3 16 5.3S26.7 10 26.7 15.8 21.9 26.4 16 26.4zm5.9-7.9c-.3-.2-1.9-.9-2.2-1s-.5-.2-.7.2-.8 1-1 1.2-.4.2-.7.1a8.7 8.7 0 0 1-4.3-3.7c-.3-.6.3-.5.9-1.7.1-.2 0-.4 0-.6l-1-2.4c-.3-.6-.5-.5-.7-.5h-.6c-.2 0-.6.1-.9.4s-1.2 1.1-1.2 2.7 1.2 3.2 1.4 3.4 2.4 3.6 5.8 5c2.1.9 3 1 4 .8.6-.1 1.9-.8 2.2-1.5s.3-1.4.2-1.5-.3-.2-.5-.3z"/></svg></a><a href="https://raveholding.github.io/PortalSVB/" target="_blank" rel="noopener noreferrer">Mi portal</a></span></div>';
    if (!box) { box = d.createElement('div'); box.id = 'vbUser'; box.className = 'bp-foot'; side.appendChild(box); }
    box.hidden = false; if (box._h !== html) { box._h = html; box.innerHTML = html; }
    var top = d.querySelector('header.top');
    if (top && !d.getElementById('vbTop')) { var t = d.createElement('div'); t.id = 'vbTop'; var lg = top.querySelector('.logo-m'); top.insertBefore(t, lg ? lg.nextSibling : top.firstChild); }
    var vt = d.getElementById('vbTop'), ong = (CM.db && CM.db.ong && CM.db.ong.nombre) || 'Fundación';
    var th = '<b>' + esc(String(ong).replace(/^Fundación\s+/i, '').replace(/\s+Investigación y Desarrollo$/i, ' I+D')) + '</b><span class="vb-badge">Sistema VB</span>';
    if (vt && vt._h !== th) { vt._h = th; vt.innerHTML = th; }
    var uc = d.getElementById('userChip');
    if (top && uc && !d.getElementById('vbPub')) {
      var m = d.createElement('a'); m.id = 'vbPub'; m.className = 'vb-tb'; m.href = '#/m'; m.target = '_blank'; m.rel = 'noopener'; m.title = 'Ver el menú público'; m.setAttribute('aria-label', 'Ver el menú público'); m.textContent = '↗'; top.insertBefore(m, uc);
    }
    if (top && !d.getElementById('vbMenu')) { var mb = d.createElement('button'); mb.type = 'button'; mb.id = 'vbMenu'; mb.className = 'vb-tb'; mb.setAttribute('data-act', 'mv-mas'); mb.setAttribute('aria-label', 'Menú'); mb.textContent = '☰'; top.insertBefore(mb, top.firstChild); }
    /* barra de arriba en el orden de la demo de ONG: buscar · nube · huella · avisos · menú público · tema */
    if (top && !top._vbOrd && d.getElementById('btnTema')) { top._vbOrd = 1; ['.ux-k', '#syncChip', '#btnHuella', '#uxBell', '#uxAvisos', '#vbPub', '#btnTema'].forEach(function (q) { var e = top.querySelector(q); if (e) top.appendChild(e); }); }
  }
  CM.acts['vb-salir'] = function () {
    if (CM.acts.salir) return CM.acts.salir();
    if (CM.logout) { CM.logout(); location.hash = '#/'; CM.render(); }
  };

  /* ---------- Fichaje del equipo con huella (confirmado por la fundación el 2026-12-13) ---------- */
  var CONS_EMP = 'Autorizo a la fundación a registrar mi huella digital sólo para marcar mi entrada y salida. Se guarda cifrada con una llave que sólo tienen los lectores de la fundación, para que me reconozcan en cualquiera de sus computadoras (nunca la imagen) y puedo pedir que se borre cuando quiera.';
  var DEDOS = ['Índice derecho', 'Índice izquierdo', 'Pulgar derecho', 'Pulgar izquierdo', 'Mayor derecho', 'Mayor izquierdo'];
  function HU() { return CM.huella || null; }
  function huOn() { var h = HU(); return !!(h && h.activa && h.activa()); }
  function huListo() { var h = HU(); return !!(h && h.listo && h.listo()); }
  function refEmp(e) { return 'EMP-' + String(e.id).replace(/[^A-Za-z0-9_-]/g, '').slice(0, 30); }
  function empDe(id) { return (CM.db.staff || []).filter(function (e) { return e.id === id; })[0] || null; }
  function empPorRef(ref) { return (CM.db.staff || []).filter(function (e) { return e.huella && e.huella.ref === ref && e.activo !== false; })[0] || null; }
  function nomE(e) { return e ? String(e.nombre || '').replace(/\s*\((ficticio|ficticia)\)/i, '') : '—'; }
  function lectura(titulo, txt) { CM.modal.open({ title: titulo, body: '<div style="text-align:center;padding:10px"><div style="font-size:54px" aria-hidden="true">☝</div><p data-vbhu aria-live="polite" style="font-size:18px;font-weight:700">' + esc(txt) + '</p><p class="hint" data-vbhp></p></div>', footer: '<button class="btn" type="button" data-act="hu-cancelar">Cancelar</button>' }); }
  function prog(j) { var m = d.querySelector('[data-vbhu]'), p = d.querySelector('[data-vbhp]'); if (m) m.textContent = j.mensaje || ''; if (p) p.textContent = j.pasos > 1 ? 'Lectura ' + j.paso + ' de ' + j.pasos : ''; }
  CM.acts['vb-fichar-huella'] = function () {
    var h = HU(); if (!huListo()) return CM.toast('El lector de huellas no está listo en esta PC. Revisalo en Periféricos → Lector de huellas.', true);
    lectura('Fichar con huella', 'Apoyá el dedo en el lector');
    h.pedir('/identificar', {}).then(function (j) { return h.esperar(j.trabajo, prog); }).then(function (r) {
      CM.modal.close(true);
      var e = r && r.ok ? empPorRef(r.ref) : null;
      if (!e) { CM.audit('Fichada con huella rechazada', 'Huella sin empleado registrado · equipo ' + ((r && r.equipo) || '')); return CM.toast(r && r.ok ? 'Esa huella no es de un empleado del equipo.' : 'No se reconoció la huella. Probá de nuevo o fichá con tarjeta, QR o DNI.', true); }
      var x = CM.fichar(e.dni || (CM.tokenEmp ? CM.tokenEmp(e) : ''), 'Huella');
      if (x.err) return CM.toast(x.err, true);
      CM.audit('Fichada', nomE(e) + ' · ' + x.ok.tipo + ' · Huella'); CM.save(); CM.render();
      CM.toast((x.ok.tipo === 'entrada' ? '✅ Entrada' : '👋 Salida') + ' de ' + nomE(e) + ' · ' + CM.fmtHora(x.ok.ts) + ' h');
    }, function (er) { CM.modal.close(true); if (er && er.message !== 'Cancelado.') CM.toast(er.message || 'No se pudo leer la huella.', true); });
  };
  CM.acts['vb-emp-huella'] = function (t) {
    if (!CM.need('personal', 'oper')) return;
    var e = empDe(t.getAttribute('data-id')); if (!e) return;
    if (!huListo()) return CM.toast('El lector de huellas no está listo en esta PC. Revisalo en Periféricos → Lector de huellas.', true);
    CM.modal.open({ title: 'Registrar huella · ' + nomE(e), body: '<form id="fVBH" data-form="vb-emp-enrolar" class="f" autocomplete="off" novalidate><input type="hidden" name="id" value="' + esc(e.id) + '">' +
      '<div class="card flat"><b>Consentimiento del empleado</b><p style="margin:6px 0 0">' + esc(CONS_EMP) + '</p></div><label class="chk"><input type="checkbox" name="acepta"><span>' + esc(nomE(e)) + ' leyó y aceptó el consentimiento</span></label>' +
      '<label class="fl"><span>Dedo</span><select class="in" name="dedo">' + DEDOS.map(function (x) { return '<option>' + esc(x) + '</option>'; }).join('') + '</select></label><p class="hint">Se lee 3 veces el mismo dedo.</p><p class="err" role="alert" data-err></p></form>',
      footer: '<button class="btn" type="button" data-act="modal-close">Cancelar</button><button class="btn pri" type="submit" form="fVBH">Empezar la lectura</button>' });
  };
  CM.forms['vb-emp-enrolar'] = function (f) {
    var e = empDe(f.elements.id.value), h = HU(); if (!e || !h) return;
    if (!f.elements.acepta.checked) { var er = f.querySelector('[data-err]'); if (er) er.textContent = 'Sin el consentimiento no se registra la huella.'; return; }
    var ref = refEmp(e), dedo = f.elements.dedo.value;
    lectura('Registrar huella', 'Apoyá el dedo en el lector (1 de 3)');
    h.pedir('/enrolar', { ref: ref, dedo: dedo }).then(function (j) { return h.esperar(j.trabajo, prog); }).then(function (r) {
      if (r.ref !== ref) throw new Error('El lector devolvió un resultado inesperado.');
      e.huella = { ref: ref, hash: r.hash || '', dedo: dedo, ts: r.ts || new Date().toISOString(), user: CM.db.cfg.operador, equipo: r.equipo || '', consent: { ts: new Date().toISOString(), texto: 'v2' } }; if (r.sobre && r.llave) { e.huella.sobre = r.sobre; e.huella.llave = r.llave; }
      CM.audit('Huella del empleado registrada', nomE(e) + ' · ' + dedo + ' · equipo ' + (r.equipo || '')); CM.save(); CM.modal.close(true); CM.render(); CM.toast('Huella registrada. Ya puede fichar con el dedo.');
    }, function (er) {
      CM.modal.close(true);
      var otro = er.res && er.res.codigo === 'huella_de_otro';
      CM.toast(otro ? 'Esa huella ya está registrada para otra persona. No se registró.' : (er.message || 'No se pudo registrar.'), true);
    });
  };
  CM.acts['vb-emp-quitar'] = function (t) {
    if (!CM.need('personal', 'oper')) return;
    var e = empDe(t.getAttribute('data-id')), h = HU(); if (!e || !e.huella) return;
    var fin = function () { var ref = e.huella.ref; delete e.huella; CM.audit('Huella del empleado quitada', nomE(e) + ' · ' + ref); CM.save(); CM.render(); CM.toast('Huella quitada.'); };
    if (h && huListo()) h.pedir('/borrar', { ref: e.huella.ref }).then(fin, fin); else fin();
  };
  function tarjetaHuellaEquipo() {
    var on = huOn(), listo = huListo(), st = (CM.db.staff || []).filter(function (e) { return e.activo !== false; });
    if (!on) return '<section class="card vb-hu-eq"><div class="row sp"><div><h2 style="margin:0">☝ Fichaje con huella</h2><p class="hint" style="margin:4px 0 0">Para que el equipo fiche con el dedo, activá el lector en Periféricos → Lector de huellas (una sola vez por PC).</p></div><a class="btn" href="#/perifericos">Ir a Periféricos</a></div></section>';
    return '<section class="card vb-hu-eq"><div class="row sp"><div><h2 style="margin:0">☝ Fichaje con huella</h2><p class="hint" style="margin:4px 0 0">El empleado apoya el dedo y el sistema sabe solo si entra o sale. ' + (listo ? '<span class="pill p-ok">Lector listo</span>' : '<span class="pill p-warn">Falta el agente o el lector en esta PC</span>') + '</p></div>' +
      '<button class="btn pri vb-big" data-act="vb-fichar-huella"' + (listo ? '' : ' disabled') + '>☝ Fichar con huella</button></div>' +
      '<div class="tw" style="margin-top:12px"><table><thead><tr><th>Empleado</th><th>Huella</th><th></th></tr></thead><tbody>' + st.map(function (e) {
        return '<tr><td><b>' + esc(nomE(e)) + '</b><br><small class="hint">' + esc(e.cargo || '') + '</small></td><td>' + (e.huella ? '<span class="pill p-ok">Registrada · ' + esc(e.huella.dedo || '') + '</span>' : '<span class="pill">Sin huella</span>') + '</td><td class="acts">' +
          (e.huella ? '<button class="btn sm" data-act="vb-emp-huella" data-id="' + esc(e.id) + '">Volver a registrar</button><button class="btn sm bad" data-act="vb-emp-quitar" data-id="' + esc(e.id) + '">Quitar</button>' : '<button class="btn sm pri" data-act="vb-emp-huella" data-id="' + esc(e.id) + '">Registrar huella</button>') + '</td></tr>';
      }).join('') + '</tbody></table></div></section>';
  }



  /* ---------- códigos de barras de los lotes (como Vincular Business AlmacenRAVE): EAN-13 interno, escaneo en la Dispensa y etiqueta ---------- */
  function eanDv(b12) { var t = 0; for (var i = 0; i < 12; i++) t += (+b12[i]) * (i % 2 ? 3 : 1); return String((10 - t % 10) % 10); }
  function eanNuevo() { var usados = {}; (CM.db.lotes || []).forEach(function (l) { if (l.codigo) usados[l.codigo] = 1; }); for (var k = 0; k < 50; k++) { var b = '20' + String(Date.now() + k).slice(-6) + String(Math.floor(Math.random() * 1e4)).padStart(4, '0'); var c = b + eanDv(b); if (!usados[c]) return c; } return ''; }
  CM.acts['lote-cod-gen'] = function (t) { var i = t.closest('form') && t.closest('form').elements.codigo; if (i) { i.value = eanNuevo(); i.focus(); } };
  var EL = ['0001101', '0011001', '0010011', '0111101', '0100011', '0110001', '0101111', '0111011', '0110111', '0001011'], PAR = ['LLLLLL', 'LLGLGG', 'LLGGLG', 'LLGGGL', 'LGLLGG', 'LGGLLG', 'LGGGLL', 'LGLGLG', 'LGLGGL', 'LGGLGL'];
  function inv(x) { return x.replace(/./g, function (c) { return c === '0' ? '1' : '0'; }); }
  function eanBits(c) { if (!/^\d{13}$/.test(c) || eanDv(c.slice(0, 12)) !== c[12]) return null; var p = PAR[+c[0]], b = '101'; for (var i = 1; i < 7; i++) { var L = EL[+c[i]]; b += p[i - 1] === 'L' ? L : inv(L).split('').reverse().join(''); } b += '01010'; for (var j = 7; j < 13; j++) b += inv(EL[+c[j]]); return b + '101'; }
  function eanSvg(c) { var b = eanBits(c); if (!b) return '<b>' + esc(c) + '</b>'; var x = 0, r = ''; for (var i = 0; i < b.length; i++) { if (b[i] === '1') r += '<rect x="' + (i + 9) + '" y="0" width="1" height="50"/>'; } return '<svg viewBox="0 0 113 62" width="100%" height="auto" xmlns="http://www.w3.org/2000/svg" fill="#000" role="img" aria-label="Código ' + esc(c) + '">' + r + '<text x="56.5" y="60" font-size="9" text-anchor="middle" font-family="monospace">' + esc(c) + '</text></svg>'; }
  CM.eanSvg = eanSvg;
  CM.acts['lote-cod-print'] = function (t) {
    var l = CM.lote(t.getAttribute('data-id')); if (!l) return; if (!l.codigo) { l.codigo = eanNuevo(); CM.audit('Lote: código de barras', l.id + ' · ' + l.codigo); CM.save(); }
    var n = Math.max(1, Math.min(50, +((d.getElementById('vbCodN') || {}).value) || 1)), et = '<div style="width:50mm;padding:2mm;text-align:center;font:9px Arial,sans-serif;page-break-inside:avoid;display:inline-block"><b>' + esc(l.nombre) + '</b><br>' + esc(l.id) + eanSvg(l.codigo) + '</div>';
    CM.imprimir(new Array(n + 1).join(et)); CM.render();
  };
  function tarjetaCodigos() {
    var ls = (CM.db.lotes || []).filter(function (l) { return !l.archivado && !l.baja; });
    if (!ls.length) return '';
    return '<section class="card" id="vbCod" style="margin-top:14px"><h2>Códigos de barras</h2><p class="hint" style="margin:4px 0 10px">Cada lote puede tener su código: se escanea en la Dispensa para agregarlo al instante. Los lotes nuevos lo cargan al crearlos (escaneado o «Generar»).</p>' +
      '<div class="tw"><table><thead><tr><th>Lote</th><th>Preparado</th><th>Código</th><th></th></tr></thead><tbody>' + ls.map(function (l) {
        return '<tr><td class="nw">' + esc(l.id) + '</td><td>' + esc(l.nombre) + '</td><td class="nw">' + (l.codigo ? esc(l.codigo) : '<span class="hint">Sin código</span>') + '</td><td class="nw"><button class="btn sm" data-act="lote-cod-print" data-id="' + esc(l.id) + '">🏷️ ' + (l.codigo ? 'Imprimir etiqueta' : 'Generar e imprimir') + '</button></td></tr>';
      }).join('') + '</tbody></table></div><label class="dz-lb" for="vbCodN" style="margin-top:10px">Cantidad de etiquetas por lote</label><input id="vbCodN" class="in num" inputmode="numeric" value="1" style="max-width:120px"></section>';
  }
  (function () { var V = CM.VIEWS; if (!V.trazabilidad || V.trazabilidad._cod) return; var o = V.trazabilidad; V.trazabilidad = function () { var h = o.apply(this, arguments); try { return h + tarjetaCodigos(); } catch (e) { return h; } }; V.trazabilidad._cod = true; })();

  /* ---------- tablas que entran bien (como Vincular Business AlmacenRAVE): códigos, fechas, montos y cantidades en una línea,
     acciones de cada fila juntas en una sola línea, encabezado fijo al bajar y fila resaltada al pasar el mouse ---------- */
  var NW = /^(?:[A-Z]{1,5}-[\w-]{2,}|[\d.,:/ ]{1,14}(?:h|hs|g|kg|ml|%| frascos?| unidad(?:es)?| u\.)?|\$ ?[\d.,]+|[\d.,]+ (?:frascos?|g|unidad(?:es)?|u\.)|\d{1,2}\/\d{1,2}\/\d{2,4}(?:,? \d{1,2}:\d{2}(?: ?[ap]\. ?m\.)?)?)$/;
  function tablas() {
    Array.prototype.forEach.call(d.querySelectorAll('#main .tw table'), function (tb) {
      if (tb.dataset.vbt === String(tb.rows.length)) return; tb.dataset.vbt = String(tb.rows.length);
      Array.prototype.forEach.call(tb.querySelectorAll('tbody td'), function (td) {
        if (td.dataset.vbc) return; td.dataset.vbc = '1';
        var kids = Array.prototype.slice.call(td.children);
        if (kids.length === 1 && /^(DIV|SPAN)$/.test(kids[0].tagName) && kids[0].children.length > 1 && Array.prototype.every.call(kids[0].children, function (k) { return k.matches('.btn,button,a.btn'); })) { kids[0].classList.add('vb-actw'); kids = Array.prototype.slice.call(kids[0].children); td.classList.add('vb-acts'); kids.forEach(function (k) { var tx = (k.textContent || '').trim(); if (k.querySelector('svg') && tx) { if (!k.getAttribute('aria-label')) k.setAttribute('aria-label', tx); if (!k.title) k.title = tx; k.classList.add('vb-ico'); } }); return; }
        if (kids.length >= 1 && kids.every(function (k) { return k.matches('.btn,button,a.btn'); })) { td.classList.add('vb-acts'); kids.forEach(function (k) { var tx = (k.textContent || '').trim(); if (k.querySelector('svg') && tx && kids.length > 1) { if (!k.getAttribute('aria-label')) k.setAttribute('aria-label', tx); if (!k.title) k.title = tx; k.classList.add('vb-ico'); } }); if (kids.length > 1) { var w = d.createElement('span'); w.className = 'vb-actw'; kids.forEach(function (k) { w.appendChild(k); }); td.appendChild(w); } return; }
        var t = (td.textContent || '').trim();
        if (t && t.length <= 26 && NW.test(t)) td.classList.add('nw');
        else if (t.length > 40) td.classList.add('vb-lg'); else if (t.length > 12) td.classList.add('vb-md');
      });
    });
  }
  /* ---------- ticket opcional después de dispensar (térmica si está conectada; si no, impresión del navegador) ---------- */
  CM.acts['disp-ticket'] = function (t) {
    var ids = String(t.getAttribute('data-ids') || '').split(',').filter(Boolean);
    var ds = ids.map(function (id) { return (CM.db.disp || []).filter(function (x) { return x.id === id; })[0]; }).filter(Boolean); if (!ds.length) return;
    var w = CM.tkCfg && CM.tkCfg().ancho === 58 ? 32 : 42, r = new Array(w + 1).join('-'), x = ds[0];
    var a = x.aporte ? (CM.db.aportes || []).filter(function (y) { return y.id === x.aporte; })[0] : null;
    var pad = function (l, rr) { l = String(l); rr = String(rr); var n = w - l.length - rr.length; return n > 0 ? l + new Array(n + 1).join(' ') + rr : l + ' ' + rr; };
    var ong = (CM.db.ong && CM.db.ong.nombre) || 'Fundación';
    var lin = [ong.toUpperCase(), (CM.db.ong && CM.db.ong.cuit ? 'CUIT ' + CM.db.ong.cuit : ''), r, 'DISPENSA ' + ids.join(' · '), new Date().toLocaleString('es-AR', { dateStyle: 'short', timeStyle: 'short' }), 'Legajo ' + (CM.legDe ? CM.legDe(x.dni) : ''), r];
    ds.forEach(function (y) { lin.push(y.nombre); lin.push(pad('  ' + CM.fmtNum(y.cant) + ' ' + (y.unidad === 'g' ? 'g' : y.unidad === 'frasco' ? 'frasco(s)' : 'u.'), 'Lote ' + (y.lote || ''))); });
    if (x.indic) { lin.push(r); lin.push('Indicación: ' + x.indic); }
    lin.push(r); lin.push(a ? pad('Donación voluntaria', CM.fmtMoney(a.cent)) : 'Sin donación');
    if (a && CM.medioTxt) lin.push('Medio: ' + CM.medioTxt(a));
    lin.push(r); lin.push('Uso medicinal · Ley 27.350'); lin.push('Gracias');
    CM.audit('Ticket de dispensa', ids.join(', ')); CM.save();
    return CM.ticketImprimir ? CM.ticketImprimir('Ticket de dispensa', lin.filter(function (q) { return q !== ''; }).join('\n')) : CM.imprimir('<pre>' + esc(lin.join('\n')) + '</pre>');
  };
  /* ---------- el equipo son los usuarios: cada usuario creado (con su correo) es un empleado con su legajo ---------- */
  CM.usuariosAEmpleados = function () {
    var us = (CM.db.users || []).filter(function (u) { return u && u.activo !== false && (u.nombre || u.correo); });
    if (!us.length || !(CM.can && CM.can('personal', 'oper'))) return 0;
    CM.db.staff = CM.db.staff || []; var n = 0;
    us.forEach(function (u) {
      var co = String(u.correo || '').toLowerCase().trim();
      var e = CM.db.staff.filter(function (x) { return (x.usuario && x.usuario === u.id) || (co && String(x.correo || '').toLowerCase().trim() === co) || (!co && CM.norm(x.nombre || '') === CM.norm(u.nombre || '')); })[0];
      if (e) { if (!e.usuario && u.id) { e.usuario = u.id; n++; } if (co && !e.correo) { e.correo = u.correo; n++; } return; }
      CM.db.staff.push({ id: CM.idRand('E'), nombre: u.nombre || co, correo: u.correo || '', usuario: u.id || '', cargo: (CM.ROLES && CM.ROLES[u.rol]) || '', area: '', dni: '', tel: '', activo: true, alta: CM.hoy(), datosPendientes: true });
      CM.audit('Personal: alta desde usuarios', (u.nombre || co) + (co ? ' · ' + co : '')); n++;
    });
    if (n) CM.save();
    return n;
  };
  function avisoEquipo() {
    var pend = (CM.db.staff || []).filter(function (e) { return e.activo !== false && e.datosPendientes && !e.dni; }).length;
    return '<div class="note info vb-eq" style="margin-bottom:14px">👥 <b>El equipo son los usuarios del sistema.</b> Cada usuario creado en «Usuarios y permisos» ya tiene su legajo acá' + (pend ? ': <b>' + pend + '</b> con datos por completar (DNI, teléfono, cargo y horario). Cada persona puede completarlos desde «Mi portal».' : '.') + '</div>';
  }
  function engancharPersonal() {
    var V = CM.VIEWS; if (!V.personal || V.personal._vb) return;
    var o = V.personal; V.personal = function () { try { CM.usuariosAEmpleados(); var N = CM.nube; if (N && N._i && N._i.rpc && N.ses && !CM.vbUsT && CM.can('personal', 'oper')) { CM.vbUsT = Date.now(); N._i.rpc('usuarios_listar', {}).then(function (l) { if (!l || !l.length) return; CM.db.users = l.map(function (u) { return { id: u.id, nombre: u.nombre, correo: u.correo, rol: u.rol, activo: u.activo, cambiar: u.cambiar }; }); if (CM.usuariosAEmpleados()) CM.render(); }, function () { /* sin permiso: queda como está */ }); } } catch (e0) { /* nada */ } var h = o.apply(this, arguments); try { var ia = h.indexOf('<div class="tabs'); if (ia > 0 && h.indexOf('vb-eq') < 0) h = h.slice(0, ia) + avisoEquipo() + h.slice(ia); var k = h.indexOf('<div class="grid g2"><section class="card"><h2>Fichar entrada o salida'); return k < 0 ? h : h.slice(0, k) + tarjetaHuellaEquipo() + h.slice(k); } catch (e) { return h; } }; V.personal._vb = true;
  }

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
    '.vb-nt{display:flex;align-items:center;gap:12px;padding:14px;border-radius:16px;background:var(--s1,#fff);color:var(--tx,#111);border:2px solid var(--ac,#1F8A70);box-shadow:0 14px 40px rgba(0,0,0,.25);animation:vbav .3s ease-out}' +
    '.vb-nt>div{flex:1}.vb-nt b{display:block}.vb-nt small{color:var(--mu)}.vb-nt-i{font-size:26px}.vb-nt-x{all:unset;cursor:pointer;font-size:22px;padding:0 6px;color:var(--mu)}' +
    '@keyframes vbav{from{transform:translateY(-12px);opacity:0}to{transform:none;opacity:1}}@media(prefers-reduced-motion:reduce){.vb-nt{animation:none}}' +
    '.vb-mods{display:grid;gap:0}.vb-mod{display:flex;align-items:center;gap:14px;padding:14px 4px;border-top:1px solid var(--bd);cursor:pointer}.vb-mod:first-child{border-top:0}.vb-mi{font-size:22px;width:30px;text-align:center}.vb-mt{flex:1;display:flex;flex-direction:column}.vb-mt small{color:var(--mu)}' +
    '.vb-sw{position:relative;width:46px;height:26px;flex:none}.vb-sw input{position:absolute;opacity:0;inset:0;margin:0;cursor:pointer}.vb-sw i{position:absolute;inset:0;border-radius:99px;background:#c9cec4;transition:.2s}.vb-sw i::after{content:"";position:absolute;top:3px;left:3px;width:20px;height:20px;border-radius:50%;background:#fff;transition:.2s;box-shadow:0 1px 3px rgba(0,0,0,.2)}.vb-sw input:checked+i{background:var(--ac)}.vb-sw input:checked+i::after{transform:translateX(20px)}.vb-sw input:focus-visible+i{outline:3px solid var(--ac);outline-offset:2px}' +
    'body:not(.pub) .side .foot{display:none}#nav .dev-firma{display:none}#vbUser{margin-top:auto;display:grid;gap:10px;padding-top:12px}.vb-uc{display:flex;align-items:center;gap:10px;padding:10px;border:1px solid var(--bd);border-radius:14px}.vb-av{width:38px;height:38px;border-radius:50%;display:grid;place-items:center;font-weight:800;background:var(--ac);color:var(--ac-ink,#0B0E09);flex:none}' +
    'html[data-tema="claro"] .vb-av{color:#fff}.vb-un{flex:1;display:flex;flex-direction:column;min-width:0}.vb-un b{font-size:14px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.vb-un small{color:var(--mu);font-size:12px}.vb-ub{all:unset;cursor:pointer;font-size:18px;padding:6px;border-radius:8px;color:var(--mu)}.vb-ub:hover{background:var(--s2)}' +
    '.vb-dev{display:flex;align-items:center;justify-content:space-between;font-size:11.5px;color:var(--mu);padding:0 4px}.vb-dev b{color:var(--tx)}.vb-dev a{text-decoration:none;font-size:18px}' +
    '#vbTop{display:flex;align-items:center;gap:10px;margin-right:12px;white-space:nowrap}#vbTop b{font-size:16px}.vb-badge{font-size:11px;font-weight:800;padding:3px 9px;border-radius:99px;background:rgba(31,138,112,.12);color:var(--ac)}html[data-tema="oscuro"] .vb-badge{background:rgba(168,230,0,.14)}@media(max-width:899px){#vbTop{display:none}}' +
    '@media(min-width:900px){body:not(.pub) .app{grid-template-columns:260px 1fr}.top .search{min-width:260px;flex:1;max-width:520px}}body:not(.pub) .nav a{min-height:44px;font-size:15px}.vb-tb{position:relative;display:grid;place-items:center;width:40px;height:40px;border-radius:12px;border:1px solid var(--bd);text-decoration:none;font-size:18px;color:var(--tx);flex:none}.vb-tb:hover{background:var(--s2)}.vb-tb i{position:absolute;top:-5px;right:-5px;min-width:18px;height:18px;padding:0 4px;border-radius:99px;background:#d93636;color:#fff;font:800 11px/18px Manrope,sans-serif;font-style:normal;text-align:center}' +
    '@media(max-width:899px){#vbUser{display:none!important}#vbPub{display:none}}' +
    '.vb-avcfg{margin-bottom:14px}.vb-hu-eq{margin-bottom:14px}.vb-big{min-height:54px;font-size:17px;padding:0 22px}' +
    '.vb-hoy{margin:0 0 16px}.vb-hg{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:12px}.vb-k{display:flex;flex-direction:column;gap:2px;padding:16px;border-radius:18px;border:1px solid var(--bd);background:var(--s1);color:var(--tx);text-decoration:none}' +
    '.vb-k small{color:var(--mu);font-weight:600}.vb-k b{font-size:1.7rem;letter-spacing:-.02em;color:var(--ac)}.vb-k span{font-size:12.5px;color:var(--mu)}a.vb-k:hover{border-color:var(--ac)}';
  d.head.appendChild(css);


  /* ---------- diseño de la demo de ONG de Vincular Business: barra de arriba, barra de abajo y pie del menú (2026-12-13) ---------- */
  (function () {
    if (d.getElementById('vb-ong')) return;
    var st = d.createElement('style'); st.id = 'vb-ong'; st.textContent =
    /* pie del menú como AlmacenRAVE: siempre visible abajo */
    '.side .foot{display:none!important}.side #nav{flex:1 1 auto;min-height:0;overflow-y:auto}' +
    '.bp-foot{position:sticky;bottom:0;margin-top:auto;padding:12px 0 2px;background:inherit;border-top:1px solid var(--bd);display:flex;flex-direction:column;gap:9px;z-index:2}' +
    '.bp-user{display:flex;align-items:center;gap:9px;padding:7px;border-radius:12px;background:var(--s2)}' +
    '.bp-av{width:34px;height:34px;border-radius:50%;background:var(--ac);color:var(--ac-ink);font-weight:800;display:flex;align-items:center;justify-content:center;flex:none}html[data-tema="claro"] .bp-av{color:#fff}' +
    '.bp-nm{flex:1;min-width:0;line-height:1.25}.bp-nm b{display:block;font-weight:700;font-size:14px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.bp-nm span{font-size:12px;color:var(--mu);display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}' +
    '.bp-out{all:unset;box-sizing:border-box;width:34px;height:34px;border-radius:10px;border:1px solid var(--bd);cursor:pointer;font-size:14px;display:flex;align-items:center;justify-content:center;flex:none}.bp-out:hover{background:var(--s1)}' +
    '.bp-dev{display:flex;align-items:center;justify-content:space-between;gap:6px;font-size:11px;color:var(--mu);padding:0 2px}.bp-dev>span:first-child{flex:1;min-width:0;line-height:1.3}.bp-dev b{color:var(--tx);font-weight:700}' +
    '.bp-ls{display:flex;gap:5px}.side .bp-dev a{height:28px;border:1px solid var(--bd);border-radius:8px;display:inline-flex;align-items:center;justify-content:center;padding:0 9px;color:var(--tx)!important;font-weight:650;font-size:11.5px;text-decoration:none;white-space:nowrap;opacity:1}.side .bp-dev a.wa{color:#1faa55!important;width:28px;padding:0}html[data-tema="oscuro"] .side .bp-dev a.wa{color:#4cd48a!important}' +
    /* barra de arriba con fichas como la demo: buscar · avisos · menú público · tema */
    'header.top .search{display:none!important}#syncChip[hidden],#userChip[hidden]{display:none!important}header.top .logo-m{display:none!important}' +
    'header.top .ux-k,header.top .ux-bell,header.top .ux-tema,header.top #btnHuella,.vb-tb{height:36px;min-height:36px;border-radius:999px;border:1px solid var(--bd);background:var(--s1);color:var(--tx);font-size:13px;font-weight:700;display:inline-flex;align-items:center;justify-content:center;gap:6px;padding:0 12px;text-decoration:none;box-shadow:none}' +
    'header.top .ux-bell,header.top .ux-tema,.vb-tb{width:40px;padding:0}header.top .ux-k kbd{font-size:11px}' +
    '#vbMenu{display:none;font-size:17px;cursor:pointer}@media (min-width:900px){header.top .ux-k span,header.top .ux-k kbd{display:inline!important}}' +
    '@media (max-width:640px){.vb-hoy .vb-hg{grid-template-columns:repeat(2,minmax(0,1fr))!important;gap:10px}.vb-hoy .vb-k{padding:12px}.vb-hoy .vb-k b{font-size:1.35rem}}' +
    '@media (max-width:899px){#vbMenu{display:inline-flex}#vbTop{display:flex!important;flex:1;min-width:0;margin:0}#vbTop b{font-size:15px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#vbTop .vb-badge{display:none}' +
    'body.mv-on header.top .ux-k{display:inline-flex!important;width:40px;padding:0}body.mv-on header.top .ux-k span,body.mv-on header.top .ux-k kbd{display:none}body.mv-on header.top #btnTema{display:inline-flex!important}#vbPub{display:none!important}body.mv-on header.top .grow{display:none}}' +
    /* barra de abajo flotante y oscura como la demo */
    'body.mv-on #mvTab{left:10px;right:10px;bottom:calc(10px + env(safe-area-inset-bottom));border-radius:20px;background:#141317;border:0;padding:6px;box-shadow:0 10px 30px rgba(0,0,0,.25)}' +
    'body.mv-on #mvTab .mv-t{color:#c9c6d3;font-size:11px;font-weight:700;min-height:50px;gap:2px}body.mv-on #mvTab .mv-em{font-size:19px;line-height:1.1}' +
    'body.mv-on #mvTab .mv-t[aria-current="page"]{color:#fff;background:rgba(255,255,255,.1)}body.mv-on #mvTab .mv-t[href="#/dispensa"]{color:var(--ac-ink);background:var(--ac)}html[data-tema="claro"] body.mv-on #mvTab .mv-t[href="#/dispensa"]{color:#fff}' +
    'body.mv-on #sideCta{bottom:calc(86px + env(safe-area-inset-bottom))!important}body.mv-on .content{padding-bottom:100px}' +
    /* «Más» con los mismos íconos */
    /* sitio público: todo el ancho como la web de VB y botón de WhatsApp como el de VB */
    '.pubpage{max-width:1560px!important;padding-left:clamp(16px,4vw,56px)!important;padding-right:clamp(16px,4vw,56px)!important}' +
    '.pub-wa.wa-boton{position:fixed;right:20px;bottom:calc(20px + env(safe-area-inset-bottom));z-index:70;display:inline-flex;align-items:center;gap:10px;width:auto;height:58px;padding:0 22px 0 18px;border-radius:999px;background:#25D366;color:#fff;font-weight:800;font-size:15.5px;text-decoration:none;box-shadow:0 10px 28px rgba(0,0,0,.28);transition:transform .2s}' +
    '.pub-wa.wa-boton:hover{transform:translateY(-2px)}.pub-wa.wa-boton svg{width:28px;height:28px}@media(max-width:640px){.pub-wa.wa-boton{width:58px;padding:0;justify-content:center}.pub-wa.wa-boton span{display:none}}' +
    '.vb-devl{text-align:center;letter-spacing:.2px}.vb-devl a{color:inherit;text-decoration:none}.vb-or{color:#ff7a00}' +
    /* tablas */
    '@media (min-width:900px){#main td.nw,#main th{white-space:nowrap}#main td.vb-lg{min-width:180px}#main td.vb-md{min-width:108px}#main .vb-acts .btn.vb-ico{font-size:0;gap:0;padding:0;width:38px;min-width:38px;justify-content:center}#main .vb-acts .btn.vb-ico svg{width:17px;height:17px;margin:0}#main td.vb-acts{white-space:nowrap;text-align:right}#main .vb-actw{display:inline-flex;align-items:center;gap:6px;flex-wrap:nowrap}' +
    '#main .tw table tbody tr{transition:background .1s}#main .tw table tbody tr:hover{background:color-mix(in srgb,var(--ac) 6%,transparent)}' +
    '#main .tw{max-height:none}#main .tw thead th{position:sticky;top:0;z-index:1}#main .tw table{font-size:13.5px}#main .tw th{font-size:11px;letter-spacing:.3px;padding:9px 10px}#main .tw td{padding:9px 10px}#main td .btn.sm{min-height:36px}}' +
    '.mv-i[data-vb-em] svg{display:none}.mv-i[data-vb-em]::before{content:attr(data-vb-em);font-size:24px;line-height:1}';
    d.head.appendChild(st);
  })();
  /* ---------- enganche ---------- */
  engancharInicio(); engancharSol(); engancharPersonal();
  CM.afterRender = (function (prev) { return function (r) { if (prev) prev(r); try { engancharInicio(); engancharSol(); engancharPersonal(); iconos(); lateral(); tablas(); } catch (e) { /* nada */ } }; })(CM.afterRender);
  var raf = 0; new MutationObserver(function () { if (raf) return; raf = requestAnimationFrame(function () { raf = 0; try { iconos(); lateral(); tablas(); } catch (e) { /* nada */ } }); }).observe(d.body, { childList: true, subtree: true });
})(window);
