/* Cannabismatica I+D · Sistema ONG (demo v2) · pantallas y acciones */
(function (g) {
  'use strict';
  var CM = g.CM, esc = CM.esc;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  var NAV = CM.NAV = [
    ['inicio', 'Inicio', 'home', 'inicio'], ['dispensa', 'Dispensa', 'flask', 'dispensaciones'], ['pacientes', 'Pacientes', 'users', 'pacientes'], ['dispensaciones', 'Historial de dispensas', 'archive', 'dispensaciones'],
    ['aportes', 'Donaciones', 'heart', 'aportes'], ['reprocann', 'REPROCANN', 'shield', 'reprocann'], ['trazabilidad', 'Trazabilidad / Stock', 'chart', 'trazabilidad'],
    ['-', 'Gestión'],
    ['dashboard', 'Dashboard', 'chart', 'dashboard'], ['caja', 'Caja', 'cash', 'caja'], ['cajas-tr', 'Cajas y traspasos', 'swap', 'caja'], ['cajas-suc', 'Cajas y sucursales', 'swap', 'caja'], ['cierre', 'Arqueo y cierre', 'lock', 'cierre'], ['cajas-cerradas', 'Cajas cerradas', 'archive', 'cerradas'],
    ['inventario', 'Inventario', 'box', 'inventario'], ['fidelizacion', 'Fidelización', 'star', 'fidelizacion'], ['personal', 'Personal y fichaje', 'clock', 'personal'], ['tareas', 'Tareas y organigrama', 'tasks', 'tareas'],
    ['-', 'Comunidad'],
    ['solicitudes', 'Solicitudes del menú', 'chat', 'pacientes'],
    ['menu-publico', 'Menú público', 'globe', 'menu'],
    ['-', 'Sistema'],
    ['nube', 'Nube', 'cloud', 'nube'], ['perifericos', 'Periféricos y ticket', 'plug', 'perifericos'], ['importexport', 'Importar / Exportar', 'swap', 'importexport'], ['integraciones', 'Integraciones', 'link', 'integraciones'],
    ['usuarios', 'Usuarios y permisos', 'key', 'usuarios'], ['auditoria', 'Auditoría', 'doc', 'auditoria'], ['ajustes', 'Configuración', 'gear', 'ajustes']
  ];
  var TITULOS = CM.TITULOS = { inicio: 'Inicio', 'cajas-tr': 'Cajas y traspasos', 'cajas-suc': 'Cajas y sucursales', solicitudes: 'Solicitudes del menú', pacientes: 'Pacientes', paciente: 'Ficha del paciente', dispensaciones: 'Dispensaciones', aportes: 'Donaciones voluntarias y Factura C', reprocann: 'REPROCANN', trazabilidad: 'Trazabilidad / Stock', ajustes: 'Configuración' };

  /* ---------- helpers de vista ---------- */
  function uTxt(u, n) {
    if (u === 'g') return 'g';
    if (u === 'frasco') return n === 1 ? 'frasco' : 'frascos';
    return n === 1 ? 'unidad' : 'unidades';
  }
  function cantTxt(c, u) { return CM.fmtNum(c) + ' ' + uTxt(u, c); }
  function opt(v, l, sel, dis) { return '<option value="' + esc(v) + '"' + (sel ? ' selected' : '') + (dis ? ' disabled' : '') + '>' + esc(l) + '</option>'; }
  function repPill(est) {
    var t = CM.REP_LABEL[est.k];
    if (est.k === 'valido' && est.prox) t += ' · vence en ' + est.dias + ' d';
    var av = est.k === 'valido' && (est.faltaFecha || est.aVerif);
    if (est.k === 'valido' && est.faltaFecha) t += ' · falta fecha'; else if (av) t += ' · a verificar';
    return '<span class="pill ' + ((est.prox || av) && est.k === 'valido' ? 'p-warn' : CM.REP_CLASS[est.k]) + '">' + esc(t) + '</span>';
  }
  function repDetalle(est) {
    if (est.k === 'sin') return 'Sin datos de REPROCANN.';
    if (est.k === 'tramite') return 'En trámite' + (est.vence ? ' · fecha estimada ' + CM.fmtFecha(est.vence) : '') + '.';
    if (!est.vence) return CM.REP_LABEL[est.k] + ' (sin fecha de vencimiento cargada).';
    if (est.dias < 0) return 'Venció el ' + CM.fmtFecha(est.vence) + ' (hace ' + Math.abs(est.dias) + ' días).';
    return 'Vence el ' + CM.fmtFecha(est.vence) + ' (en ' + est.dias + ' días).';
  }
  function iniciales(n) { return String(n || '?').replace(/\(.*?\)/g, '').trim().split(/\s+/).slice(0, 2).map(function (x) { return x.charAt(0).toUpperCase(); }).join(''); }
  function nombreCorto(n) { return String(n || '').replace(/\s*\((ficticio|ficticia)\)\s*/i, '').trim(); }
  function telWa(t) { var d = CM.soloDigitos(t).replace(/^0+/, '').replace(/^549?/, ''); return '549' + d; }
  function nombreDe(dni) { var p = CM.paciente(dni); return p ? p.nombre : (dni ? 'Paciente ' + dni : 'Sin identificar'); }
  /* quién figura en una donación o comprobante: paciente, donante cargado a mano o consumidor final */
  function quienDe(x) { var p = x.dni ? CM.paciente(x.dni) : null; if (p) return { nom: p.nombre, doc: CM.docCorto(p), pac: p }; var r = x.rec || {}; return { nom: r.nombre || 'Consumidor final', doc: r.doc ? CM.fmtDoc(r.doc) : 'Sin documento', pac: null }; }
  CM.quienDe = quienDe;
  function tablaVacia(msg) { return '<div class="empty">' + esc(msg) + '</div>'; }
  function lastDisp(dni) {
    var l = CM.dispDe(dni).filter(function (d) { return !d.anulada; }).map(function (d) { return d.fecha; }).sort().pop();
    return l || '';
  }
  function yymm() { var h = CM.hoy(); return h.slice(2, 4) + h.slice(5, 7); }

  /* ---------- navegación y ruteo ---------- */
  var MOD_DE_VISTA = { dispensa: 'dispensaciones', paciente: 'pacientes', 'cajas-cerradas': 'cerradas', 'cajas-tr': 'caja', 'cajas-suc': 'caja', kiosco: 'personal', 'menu-publico': 'menu', solicitudes: 'pacientes', modulos: 'ajustes', informes: 'dashboard' };
  function modDe(v) { return MOD_DE_VISTA[v] || v; }
  /* ¿la organización apagó este módulo? Hasta el 2026-12-05 el formulario de módulos guardaba sin querer «apagados»
     Dispensaciones y Pacientes (tenían dos casilleros con el mismo nombre): esos dos valores viejos no se toman en cuenta
     hasta que la administración vuelva a guardar los módulos con el formulario corregido (modsV = 2). */
  CM.modApagado = function (m) {
    var c = CM.db && CM.db.cfg, ms = c && c.mods; if (!ms || ms[m] !== false) return false;
    if (c.modsV !== 2 && (m === 'dispensaciones' || m === 'pacientes')) return false;
    return true;
  };
  CM.visible = function (n) {
    if (n[3] === 'inicio') return true;
    if (CM.modApagado(n[3]) && ['usuarios', 'ajustes', 'auditoria'].indexOf(n[3]) < 0) return false;
    return !CM.can || CM.can(n[3], 'ver');
  };
  function renderNav(v) {
    var cur = v === 'paciente' ? 'pacientes' : v, out = '', pend = '';
    NAV.forEach(function (n) {
      if (n[0] === '-') { pend = '<div class="nav-h" aria-hidden="true">' + esc(n[1]) + '</div>'; return; }
      if (!CM.visible(n)) return;
      out += pend; pend = '';
      var badge = n[0] === 'solicitudes' && CM.solicitudesPendientes ? CM.solicitudesPendientes() : 0;
      out += '<a href="#/' + n[0] + '"' + (n[0] === cur ? ' aria-current="page"' : '') + '>' + CM.icon(n[2]) + '<span>' + esc(n[1]) + '</span>' + (badge ? '<span class="nav-badge" aria-label="' + badge + ' pendientes">' + badge + '</span>' : '') + '</a>';
    });
    if (/href="#\/ajustes"/.test(out) && CM.devFirma) out += CM.devFirma();
    $('#nav').innerHTML = out;
    var cu = $('#nav a[aria-current="page"]'); if (cu && cu.scrollIntoView) { try { cu.scrollIntoView({ block: 'nearest', inline: 'center' }); } catch (e) { /* nada */ } }
  }
  function ruta() {
    var p = (g.location.hash || '#/inicio').replace(/^#\/?/, '').split('/');
    return { v: p[0] || 'inicio', a: decodeURIComponent(p[1] || '') };
  }
  var VIEWS = CM.VIEWS = {};
  function render() {
    var r = ruta();
    if (!VIEWS[r.v]) r = { v: 'inicio', a: '' };
    var pub = r.v === 'm' || r.v === 'acceso' || r.v === 'mitarjeta' || r.v === 'tarjeta';
    if (!pub && CM.sesionOk && !CM.sesionOk()) { g.location.hash = '#/m'; return; }
    document.body.classList.toggle('pub', pub);
    if (CM.rolSel) CM.rolSel();
    renderNav(r.v);
    var pe = $('#pillEj'); if (pe) pe.hidden = !CM.db.cfg.ejemplo;
    var denegado = !pub && r.v !== 'inicio' && r.v !== 'acceso' && CM.can && !CM.can(modDe(r.v), 'ver');
    $('#main').innerHTML = denegado ? '<div class="card"><h1>Sin permiso</h1><p style="color:var(--mu)">El rol actual (' + esc(CM.ROLES[CM.db.cfg.rol] || '') + ') no tiene acceso a esta sección. Cambiá el rol en <a href="#/usuarios">Usuarios y permisos</a> o en el selector de la barra superior.</p></div>' : VIEWS[r.v](r);
    document.title = (TITULOS[r.v] || '') + ' · Cannabismatica I+D · Sistema VB ONG';
    hideSugg();
    if (CM.afterRender) CM.afterRender(r);
  }
  CM.render = render;
  g.addEventListener('hashchange', function () { render(); g.scrollTo(0, 0); $('#main').focus({ preventScroll: true }); });

  /* ---------- buscador por DNI (clave primaria) ---------- */
  function hideSugg() { var s = $('#sugg'); s.hidden = true; s.innerHTML = ''; $('#q').setAttribute('aria-expanded', 'false'); }
  function buscar(q) {
    q = String(q || '').trim();
    var d = CM.soloDigitos(q), res = CM.buscarPacs(q), onlyNum = /^[\d.\-\s]+$/.test(q);
    return { res: res.slice(0, 6), todos: res.length, dni: onlyNum ? d : '', exacto: CM.resolverPac(q) };
  }
  function irBuscar(q) {
    var b = buscar(q);
    if (b.exacto) { g.location.hash = '#/paciente/' + b.exacto.dni; return; }
    if (b.res.length === 1) { g.location.hash = '#/paciente/' + b.res[0].dni; return; }
    if (b.dni && b.dni.length >= 6 && b.dni.length <= 11 && !b.res.length) { modalNuevoPaciente(b.dni); return; }
    if (b.res.length > 1) { g.location.hash = '#/pacientes'; CM.toast('Hay varios resultados: elegí uno de la lista.'); return; }
    CM.toast('No encontré pacientes. Probá con el nombre, el legajo, el DNI, CUIT o CUIL.', true);
  }
  document.addEventListener('input', function (ev) {
    var t = ev.target;
    if (t.id === 'q') {
      var v = t.value.trim(), box = $('#sugg');
      if (v.length < 2) { hideSugg(); return; }
      var b = buscar(v), h = '';
      b.res.forEach(function (p) {
        h += '<button type="button" data-act="goto" data-dni="' + esc(p.dni) + '"><span><b>' + esc(nombreCorto(p.nombre)) + '</b><br><small>' + esc(CM.idTxt(p)) + '</small></span>' + repPill(CM.estadoRep(p.reprocann)) + '</button>';
      });
      if (b.dni && !b.exacto && !b.res.length && b.dni.length >= 6 && b.dni.length <= 11) {
        h += '<button type="button" data-act="alta-dni" data-dni="' + esc(b.dni) + '"><span><b>Paciente nuevo con documento ' + esc(b.dni) + '</b><br><small>Abrir ingreso breve</small></span>' + CM.icon('plus') + '</button>';
      }
      if (!h) h = '<div class="empty">Sin resultados</div>';
      box.innerHTML = h; box.hidden = false; t.setAttribute('aria-expanded', 'true');
    } else if (t.id === 'fpq' || t.id === 'fpe') {
      var tb = $('#tbPac'); if (tb) tb.innerHTML = filasPacientes($('#fpq').value, $('#fpe').value);
    } else if (t.id === 'dsDni' || t.id === 'apDni') {
      resolverDni(t);
    } else if (t.hasAttribute && t.hasAttribute('data-ds-lote')) {
      actualizarLote();
    }
  });
  document.addEventListener('change', function (ev) {
    var t = ev.target;
    if (t.hasAttribute && t.hasAttribute('data-ds-lote')) actualizarLote();
    if (t.id === 'trPer' || t.id === 'trProd' || t.id === 'trDesde' || t.id === 'trHasta') { var m = $('#trBody'); if (m) m.innerHTML = trazabilidadCuerpo(); }
    if (t.id === 'dsFlt' || t.id === 'apFlt' || t.id === 'apMes' || t.id === 'dsMes' || t.id === 'dsUsr' || t.id === 'dsPac') { render(); }
  });
  document.addEventListener('keydown', function (ev) {
    var t = ev.target;
    if (t.id === 'q') {
      if (ev.key === 'Enter') { ev.preventDefault(); irBuscar(t.value); }
      if (ev.key === 'Escape') hideSugg();
    }
  });
  document.addEventListener('click', function (ev) {
    if (!ev.target.closest('.search')) hideSugg();
  });
  CM.forms.buscar = function (f) { irBuscar(f.elements.q.value); };
  CM.acts.goto = function (t) { $('#q').value = ''; g.location.hash = '#/paciente/' + t.getAttribute('data-dni'); };
  CM.acts['alta-dni'] = function (t) { hideSugg(); modalNuevoPaciente(t.getAttribute('data-dni')); };

  /* ===================================================================
     PANTALLAS
     =================================================================== */
  VIEWS.inicio = function () {
    var db = CM.db, mes = CM.mesActual(), h = CM.hoy();
    var pacs = Object.keys(db.pacientes).map(function (k) { return db.pacientes[k]; });
    var dm = db.disp.filter(function (d) { return !d.anulada && d.fecha.slice(0, 7) === mes; });
    var tot = {};
    dm.forEach(function (d) { tot[d.unidad] = (tot[d.unidad] || 0) + d.cant; });
    var totTxt = Object.keys(tot).map(function (u) { return cantTxt(Math.round(tot[u] * 100) / 100, u); }).join(' · ') || 'Sin dispensaciones';
    var apMesL = db.aportes.filter(function (a) { return a.estado === 'registrado' && a.fecha.slice(0, 7) === mes; });
    var apMes = apMesL.reduce(function (s, a) { return s + a.cent; }, 0);
    var apMig = apMesL.filter(function (a) { return a.mig; }), apMigT = apMig.reduce(function (s, a) { return s + a.cent; }, 0);
    var ong = CM.estadoRep(db.ong.reprocann);

    var al = [];
    if (ong.k !== 'valido' || ong.prox) al.push({ t: ong.k === 'vencido' || ong.k === 'sin' ? 'bad' : 'warn', h: '<a href="#/reprocann">Permiso REPROCANN de la ONG</a>: ' + esc(repDetalle(ong)) });
    var nh = (db.menu && db.menu.hcs || []).filter(function (x) { return x.estado === 'pendiente'; }).length, nt = (db.menu && db.menu.turnos || []).filter(function (x) { return x.estado === 'solicitado'; }).length;
    if (nh) al.push({ t: 'warn', h: '<a href="#/solicitudes">' + nh + ' solicitud(es) de historia clínica del menú público sin verificar</a>' });
    if (nt) al.push({ t: 'info', h: '<a href="#/solicitudes">' + nt + ' pedido(s) de turno sin responder</a>' });
    pacs.forEach(function (p) {
      var e = CM.estadoRep(p.reprocann);
      if (e.k === 'vencido') al.push({ t: 'bad', h: '<a href="#/paciente/' + esc(p.dni) + '">' + esc(nombreCorto(p.nombre)) + '</a>: REPROCANN vencido. ' + esc(repDetalle(e)) });
      else if (e.k === 'valido' && e.prox) al.push({ t: 'warn', h: '<a href="#/paciente/' + esc(p.dni) + '">' + esc(nombreCorto(p.nombre)) + '</a>: REPROCANN vence en ' + e.dias + ' días.' });
      if (!p.historiaCompleta) al.push({ t: 'warn', h: '<a href="#/paciente/' + esc(p.dni) + '">' + esc(nombreCorto(p.nombre)) + '</a>: historia clínica pendiente de completar.' });
      if (CM.seguimientoPendiente(p)) al.push({ t: 'info', h: '<a href="#/paciente/' + esc(p.dni) + '">' + esc(nombreCorto(p.nombre)) + '</a>: seguimiento médico mensual pendiente.' });
    });
    if (!CM.can || CM.can('trazabilidad', 'ver')) CM.lotesVivos().forEach(function (l) {
      var s = CM.stockLote(l.id);
      if (s <= l.min) al.push({ t: s <= 0 ? 'bad' : 'warn', h: '<a href="#/trazabilidad">Stock bajo</a>: ' + esc(l.nombre) + ' (' + esc(l.id) + ') · quedan ' + esc(cantTxt(s, l.unidad)) + '.' });
    });

    // últimos 14 días
    var dias = [], max = 1;
    for (var i = 13; i >= 0; i--) {
      var f = CM.addDays(h, -i), n = db.disp.filter(function (d) { return !d.anulada && d.fecha === f; }).length;
      dias.push({ f: f, n: n }); if (n > max) max = n;
    }
    var bars = dias.map(function (d) { return '<div class="b" style="height:' + Math.max(3, Math.round(d.n / max * 100)) + '%" title="' + CM.fmtFecha(d.f) + ': ' + d.n + ' dispensación(es)"><span>' + (d.n || '') + '</span></div>'; }).join('');
    var axis = dias.map(function (d) { return '<span>' + d.f.slice(8) + '</span>'; }).join('');

    var ult = db.disp.slice().sort(function (a, b) { return b.ts.localeCompare(a.ts); }).slice(0, 6);
    var ultH = ult.length ? '<div class="tw"><table><thead><tr><th>Fecha</th><th>Paciente</th><th>Preparado</th><th class="n">Cantidad</th></tr></thead><tbody>' + ult.map(function (d) {
      return '<tr class="click' + (d.anulada ? ' anulada' : '') + '" data-act="goto" data-dni="' + esc(d.dni) + '"><td>' + CM.fmtFecha(d.fecha) + '</td><td>' + esc(nombreCorto(nombreDe(d.dni))) + '</td><td>' + esc(d.nombre) + '</td><td class="n">' + esc(cantTxt(d.cant, d.unidad)) + '</td></tr>';
    }).join('') + '</tbody></table></div>' : tablaVacia('Todavía no hay dispensaciones.');

    var verRes = !CM.can || CM.can('dashboard', 'ver'), verDon = !CM.can || CM.can('aportes', 'ver'); /* el resumen del Inicio respeta los permisos de Dashboard y Donaciones */
    return '<section class="card hero"><h1>Buscar paciente</h1><p style="margin:0;color:var(--mu)">Cada paciente tiene un <b>legajo único</b> que une la ficha, los Drive, el REPROCANN y la trazabilidad. Buscá por nombre, legajo, DNI, CUIT o CUIL.</p>' +
      '<form data-form="buscar" autocomplete="off"><label class="sr" for="hq">Nombre, legajo, DNI, CUIT o CUIL del paciente</label><input id="hq" name="q" class="in" placeholder="Nombre, legajo o documento" aria-describedby="hqh"><button class="btn pri" type="submit">' + CM.icon('search') + 'Buscar</button><button class="btn" type="button" data-act="nuevo-paciente">' + CM.icon('plus') + 'Nuevo paciente</button></form>' +
      '<p id="hqh" class="hint" style="margin:10px 0 0">' + (db.cfg.ejemplo && fcSim() ? 'Datos de ejemplo: probá con 99000001, 99000002 o 99000004, o escribí un nombre. ' : 'Escribí el nombre, el legajo o el documento. ') + 'El documento es opcional: un paciente puede no tenerlo.</p></section>' +
      (verRes ? '<div class="grid g4" style="margin-top:14px">' +
      '<div class="card kpi"><div class="l">Pacientes en el sistema</div><div class="v">' + pacs.length + '</div><div class="s">' + pacs.filter(function (p) { return p.historiaCompleta; }).length + ' con historia clínica completa</div></div>' +
      '<div class="card kpi"><div class="l">Dispensaciones del mes</div><div class="v">' + dm.length + '</div><div class="s">' + esc(totTxt) + '</div></div>' +
      (verDon ? '<div class="card kpi"><div class="l">Donaciones voluntarias del mes</div><div class="v">' + esc(CM.fmtMoney(apMes)) + '</div><div class="s">' + (apMig.length ? esc(CM.fmtMoney(apMes - apMigT)) + ' cargadas en este sistema · ' + esc(CM.fmtMoney(apMigT)) + ' importadas del sistema anterior (' + apMig.length + ')' : 'Registradas, sin anulaciones') + '</div></div>' : '') +
      '<div class="card kpi"><div class="l">REPROCANN de la ONG</div><div class="v" style="font-size:1.2rem;padding:6px 0">' + repPill(ong) + '</div><div class="s">' + esc(repDetalle(ong)) + '</div></div></div>' : '') +
      '<div class="' + (verRes ? 'grid g2' : '') + '" style="margin-top:14px"><section class="card"><div class="row sp"><h2>Alertas</h2><span class="pill p-mu">' + al.length + '</span></div>' +
      (al.length ? '<ul class="tl">' + al.slice(0, 10).map(function (a) { return '<li><span class="pill p-' + (a.t === 'bad' ? 'bad' : a.t === 'warn' ? 'warn' : 'info') + '">' + (a.t === 'bad' ? 'Urgente' : a.t === 'warn' ? 'Atención' : 'Aviso') + '</span> ' + a.h + '</li>'; }).join('') + '</ul>' : '<div class="note ok">Sin alertas pendientes.</div>') + '</section>' +
      (verRes ? '<section class="card"><h2>Dispensaciones por día (últimos 14)</h2><div class="bars" role="img" aria-label="Dispensaciones por día durante los últimos 14 días; máximo ' + max + ' en un día">' + bars + '</div><div class="axis" aria-hidden="true">' + axis + '</div><h3 style="margin-top:18px">Últimas dispensaciones</h3>' + ultH + '</section>' : '') + '</div>';
  };

  /* ---------- pacientes ---------- */
  function filasPacientes(q, est) {
    q = CM.norm(q); var d = CM.soloDigitos(q);
    var arr = Object.keys(CM.db.pacientes).map(function (k) { return CM.db.pacientes[k]; }).filter(function (p) {
      var dc = CM.docPac(p), okq = !q || CM.norm(p.nombre).indexOf(q) > -1 || (p.leg && p.leg.toLowerCase().indexOf(q) > -1) || (d && (p.dni.indexOf(d) > -1 || (dc && dc.num.indexOf(d) > -1)));
      var e = CM.estadoRep(p.reprocann);
      var oke = !est || e.k === est || (est === 'prox' && e.prox) || (est === 'hist' && !p.historiaCompleta) || (est === 'form' && CM.legajoForms && (CM.legajoForms(p).ing.k !== 'ok' || CM.legajoForms(p).hc.k === 'pend')) || (est === 'carp' && CM.legajoPend && !p.driveId && !p.drive1);
      return okq && oke;
    }).sort(function (a, b) { return a.nombre.localeCompare(b.nombre); });
    if (!arr.length) return '<tr><td colspan="6">' + tablaVacia('Sin pacientes con ese filtro.') + '</td></tr>';
    return arr.map(function (p) {
      var e = CM.estadoRep(p.reprocann), u = lastDisp(p.dni);
      return '<tr class="click" data-act="goto" data-dni="' + esc(p.dni) + '"><td><b>' + esc(CM.docCorto(p)) + '</b>' + (p.leg ? '<br><small class="hint">' + esc(p.leg) + '</small>' : '') + '</td><td>' + esc(nombreCorto(p.nombre)) + (p.revisar ? ' <span class="pill p-warn">Solicitud web</span>' : '') + '</td><td>' + esc(p.tel) + '</td><td>' + repPill(e) + '</td><td>' +
        (p.historiaCompleta ? '<span class="pill p-ok">Completa</span>' : '<span class="pill p-warn">Pendiente</span>') + '</td><td>' + (u ? CM.fmtFecha(u) : '—') + '</td></tr>';
    }).join('');
  }
  VIEWS.pacientes = function () {
    return '<div class="page-h"><div><h1>Pacientes</h1><p>Identificados por DNI. Tocá una fila para abrir la ficha.</p></div><button class="btn pri" data-act="nuevo-paciente">' + CM.icon('plus') + 'Nuevo paciente (ingreso breve)</button></div>' +
      (CM.legajoBanner ? CM.legajoBanner() : '') + '<div class="card"><div class="row" style="margin-bottom:12px"><label class="sr" for="fpq">Filtrar por DNI o nombre</label><input id="fpq" class="in" style="max-width:340px" placeholder="Filtrar por DNI o nombre" autocomplete="off">' +
      '<label class="sr" for="fpe">Filtrar por estado</label><select id="fpe" class="in" style="max-width:260px"><option value="">Todos los estados</option><option value="valido">REPROCANN válido</option><option value="prox">Vence en 60 días o menos</option><option value="vencido">REPROCANN vencido</option><option value="tramite">En trámite</option><option value="sin">Sin REPROCANN</option><option value="hist">Historia clínica pendiente</option><option value="form">Formularios sin completar</option><option value="carp">Sin carpeta en Drive</option></select></div>' +
      '<div class="tw"><table><thead><tr><th>Documento / legajo</th><th>Paciente</th><th>Teléfono</th><th>REPROCANN</th><th>Historia clínica</th><th>Última dispensación</th></tr></thead><tbody id="tbPac">' + filasPacientes('', '') + '</tbody></table></div></div>' + (CM.legajoBannerFinal ? CM.legajoBannerFinal() : '');
  };

  /* ---------- ficha del paciente ---------- */
  /* Una sola carpeta por legajo (documentos, imágenes, notas, recetas). Los enlaces cargados antes en «Drive 1» se conservan;
     un «Drive 2» viejo, si existe, se muestra como carpeta anterior de historial clínico. */
  CM.nombreCarpetaLegajo = function (p) { return (p.leg || 'SIN-LEGAJO') + '_' + (CM.soloDigitos(p.dni).length >= 7 && CM.soloDigitos(p.dni).length <= 11 ? CM.soloDigitos(p.dni) : 'SD'); };
  function enlaceFila(u, w, p, rotulo) {
    return '<div style="margin-top:8px">' + (rotulo ? '<small class="hint">' + esc(rotulo) + '</small><br>' : '') +
      '<a class="btn pri" href="' + esc(u) + '" target="_blank" rel="noopener noreferrer">' + CM.icon('link') + 'Abrir carpeta en Google Drive</a>' +
      '<div class="row" style="margin-top:6px"><button class="btn sm" data-act="copiar" data-v="' + esc(u) + '">' + CM.icon('copy') + 'Copiar enlace</button><button class="btn sm" data-act="drive-edit" data-dni="' + esc(p.dni) + '" data-w="' + w + '">Cambiar enlace</button></div></div>';
  }
  function carpetaLegajo(p) {
    if (CM.carpetaLegajoHtml) return CM.carpetaLegajoHtml(p); // m-docs.js: una carpeta + documentos y escaneos
    var u1 = p.drive1, u2 = p.drive2, conf = !!(CM.db.ong && CM.db.ong.driveClientId), oper = CM.can('pacientes', 'oper');
    var h = '<section class="card drive" id="carpetaLegajo" tabindex="-1" style="margin-top:14px"><div class="t">' + CM.icon('drive') + '<div><h3 style="margin:0">Carpeta del legajo · ' + esc(p.leg || '—') + '</h3><span class="hint">Documentos, imágenes, notas, recetas y estudios de este paciente. Una sola carpeta por legajo.</span></div></div>';
    if (u1 || u2) {
      if (u1) h += enlaceFila(u1, 1, p, '');
      if (u2) h += enlaceFila(u2, 2, p, 'Carpeta de historial clínico (vinculada antes)');
      if (u1 === 'https://drive.google.com/drive/my-drive') h += '<p class="hint">Enlace de ejemplo: en el sistema real cada paciente tiene su propia carpeta.</p>';
    } else {
      h += '<div class="note warn">Este paciente todavía no tiene carpeta. Nombre que se le asigna: <b>' + esc(CM.nombreCarpetaLegajo(p)) + '</b> (lleva el legajo, así nunca choca con otra) dentro de la carpeta «Legajos» de la ONG.</div>' +
        (oper ? '<div class="row"><button class="btn pri" data-act="drive-crear" data-dni="' + esc(p.dni) + '">' + CM.icon('plus') + 'Crear carpeta del legajo en Drive</button><button class="btn" data-act="drive-edit" data-dni="' + esc(p.dni) + '" data-w="1">Vincular una carpeta existente</button></div>' +
          (conf ? '' : '<p class="hint">Pendiente de configuración: un administrador tiene que conectar el Drive de la ONG (Trazabilidad → Planilla de cultivo → Client ID de Google). Mientras tanto se puede vincular una carpeta a mano.</p>') : '');
    }
    return h + '</section>';
  }
  CM.acts['drive-crear'] = function (t) {
    var p = CM.paciente(t.getAttribute('data-dni')); if (!p || !CM.need('pacientes', 'oper')) return;
    if (!(CM.db.ong && CM.db.ong.driveClientId)) { CM.toast('Pendiente de configuración: falta conectar el Drive de la ONG (Client ID de Google).', true); return; }
    if (p.drive1 && p.drive1 !== 'https://drive.google.com/drive/my-drive') { CM.toast('Este paciente ya tiene carpeta.', true); return; }
    CM.toast('Creando la carpeta del legajo en Drive…');
    (CM.legajoProvisionar ? CM.legajoProvisionar(p) : CM.driveCarpetaPaciente(p).then(function (cf) { p.drive1 = 'https://drive.google.com/drive/folders/' + cf.id; CM.save(); })).then(function () {
      CM.audit('Drive: carpeta de legajo creada', 'Legajo ' + CM.legDe(p.dni)); CM.save(); render(); CM.toast('Carpeta creada y vinculada al legajo.');
    }).catch(function (e) { CM.toast((e && e.message) || 'No se pudo crear la carpeta en Drive.', true); });
  };
  VIEWS.paciente = function (r) {
    var dni = CM.soloDigitos(r.a), p = CM.paciente(dni);
    if (!p) {
      return '<div class="card"><h1>No encontramos esa ficha</h1><p>No hay un paciente cargado con la clave ' + esc(dni) + '. Buscalo por nombre, legajo o documento.</p><div class="row"><button class="btn pri" data-act="alta-dni" data-dni="' + esc(dni) + '">' + CM.icon('plus') + 'Crear con ingreso breve</button><a class="btn" href="#/pacientes">Ver todos los pacientes</a></div></div>';
    }
    var e = CM.estadoRep(p.reprocann), edad = CM.edad(p.nac), mes = CM.mesActual();
    var disp = CM.dispDe(dni).sort(function (a, b) { return b.ts.localeCompare(a.ts); });
    var aps = CM.aportesDe(dni).sort(function (a, b) { return b.ts.localeCompare(a.ts); });
    var segs = CM.segDe(dni).sort(function (a, b) { return b.fecha.localeCompare(a.fecha); });
    var gMes = CM.gramosMes(dni, mes);
    var pend = CM.seguimientoPendiente(p);

    var head = '<section class="card"><div class="ph"><div class="avatar" aria-hidden="true">' + esc(iniciales(p.nombre)) + '</div><div style="flex:1;min-width:220px"><h1>' + esc(p.nombre) + '</h1>' +
      '<div class="row" style="margin-top:6px"><span class="pill p-info">' + esc(CM.docCorto(p)) + '</span><span class="pill p-mu">Legajo ' + esc(p.leg || '—') + '</span>' + (p.revisar ? '<span class="pill p-warn">Solicitud web: verificar datos</span>' : '') + (p.posibleDup ? '<span class="pill p-bad">Posible duplicado: revisar</span>' : '') + repPill(e) +
      (p.historiaCompleta ? '<span class="pill p-ok">Historia completa</span>' : '<span class="pill p-warn">Historia pendiente</span>') +
      (pend ? '<span class="pill p-info">Seguimiento pendiente</span>' : '') + '</div></div></div>' +
      '<div class="row" style="margin-top:16px"><button class="btn pri" data-act="ux-f1" data-dni="' + esc(dni) + '">🌿 Dispensar (F1)</button>' +
      '<button class="btn" data-act="aporte" data-dni="' + esc(dni) + '">' + CM.icon('heart') + 'Registrar donación voluntaria</button>' +
      '<button class="btn" data-act="seguimiento" data-dni="' + esc(dni) + '">' + CM.icon('clip') + 'Seguimiento médico</button>' +
      '<button class="btn" data-act="historia" data-dni="' + esc(dni) + '">' + CM.icon('doc') + (p.historiaCompleta ? 'Editar historia clínica' : 'Completar historia clínica') + '</button><button class="btn" data-act="ir-carpeta">' + CM.icon('drive') + 'Carpeta del legajo <span class="hint" style="font-weight:600">(Carpeta / Documentos)</span></button></div></section>';

    var drives = carpetaLegajo(p) + (CM.legajoFormsHtml ? CM.legajoFormsHtml(p) : '');

    var datos = '<section class="card" style="margin-top:14px"><div class="row sp"><h2>Datos y historia clínica</h2><a class="btn sm" href="' + esc(CM.db.ong.urlHistoria) + '" target="_blank" rel="noopener noreferrer">Abrir formulario de Historia (Google Forms)</a></div><div class="kv">' +
      kv('Nombre y apellido', p.nombre) + kv('Fecha de nacimiento', p.nac ? CM.fmtFecha(p.nac) + (edad != null ? ' · ' + edad + ' años' : '') : '') + kv('Teléfono', p.tel ? p.tel : '') +
      kv('Correo electrónico', p.email) + kv('Dirección', p.dir) + kv('Código postal', p.cp) + kv('Obra social / N°', p.obraSocial) + kv('Labor / ocupación', p.ocupacion) +
      kv('Motivo de consulta', p.motivo) + kv('Código de seguimiento REPROCANN', p.codSeg) + kv('Dudas, consultas o comentarios', p.dudas) + kv('Consentimiento informado', p.consentimiento ? 'Registrado el ' + CM.fmtFecha(p.consentimiento) : '') +
      '</div>' + (p.tel ? '<p style="margin:12px 0 0"><a class="btn sm" href="https://wa.me/' + esc(telWa(p.tel)) + '" target="_blank" rel="noopener noreferrer">WhatsApp al paciente</a> <span class="hint">Sólo para comunicaciones del tratamiento.</span></p>' : '') + '</section>';

    var rep = '<section class="card" style="margin-top:14px"><div class="row sp"><h2>REPROCANN del paciente</h2><button class="btn sm" data-act="rep-edit" data-dni="' + esc(dni) + '">Actualizar estado y cultivo</button></div>' +
      '<div class="row">' + repPill(e) + '<span>' + esc(repDetalle(e)) + '</span></div><div class="kv" style="margin-top:12px">' + kv('Carnet', p.reprocann && p.reprocann.carnet ? 'Entregado' : 'No entregado') + kv('Código de vinculación / seguimiento', p.codSeg) + kv('Gramos de flores dispensados este mes', CM.fmtNum(gMes) + ' g') + '</div><p style="margin:10px 0 0"><b>Domicilio de cultivo:</b> ' + cultivoPacTxt(p) + '</p></section>';

    var dh = disp.length ? '<div class="tw"><table><thead><tr><th>N.º</th><th>Fecha</th><th>Preparado</th><th class="n">Cantidad</th><th>Lote</th><th>Entregó</th><th></th></tr></thead><tbody>' + disp.map(function (d) {
      return '<tr' + (d.anulada ? ' class="anulada"' : '') + '><td>' + esc(d.id) + '</td><td>' + CM.fmtFecha(d.fecha) + '</td><td>' + esc(d.nombre) + '<br><small class="hint">' + esc(CM.PRODUCTOS[d.prod].n) + '</small></td><td class="n">' + esc(cantTxt(d.cant, d.unidad)) + '</td><td>' + esc(d.lote) + '</td><td>' + esc(d.user) + '</td><td>' +
        (d.anulada ? '<span class="pill p-bad">Anulada</span>' : '<button class="btn sm" data-act="etiqueta" data-id="' + esc(d.id) + '">' + CM.icon('qr') + 'Etiqueta</button>') + '</td></tr>';
    }).join('') + '</tbody></table></div>' : tablaVacia('Todavía no tiene dispensaciones.');
    var dsec = '<section class="card" style="margin-top:14px"><h2>Dispensaciones</h2>' + dh + '</section>';

    var ah = aps.length ? '<div class="tw"><table><thead><tr><th>N.º</th><th>Fecha</th><th>Concepto</th><th>Medio</th><th class="n">Importe</th><th>Comprobante</th></tr></thead><tbody>' + aps.map(function (a) { return filaDonacion(a, true); }).join('') + '</tbody></table></div>' : tablaVacia('Sin donaciones voluntarias registrados.');
    var asec = '<section class="card" style="margin-top:14px"><h2>Donaciones voluntarias y Factura C</h2>' + ah + '</section>';

    var sh = segs.length ? '<ul class="tl">' + segs.map(function (s) {
      return '<li><b>' + CM.fmtFecha(s.fecha) + '</b> · Objetivo: ' + esc((s.objetivos || []).join(', ') || '—') + '<br><small class="hint">Mejoras: ' + esc((s.mejoras || []).join(', ') || '—') + ' · Efectos no deseados: ' + esc((s.efectos || []).join(', ') || '—') + (s.genetica ? ' · Genética: ' + esc(s.genetica) : '') + '</small>' + (s.comentario ? '<br>“' + esc(s.comentario) + '”' : '') + '</li>';
    }).join('') + '</ul>' : tablaVacia('Todavía no hay seguimientos. Se completan una vez por mes cuando el paciente ya tiene carnet y fue dispensado.');
    var ssec = '<section class="card" style="margin-top:14px"><div class="row sp"><h2>Seguimiento médico</h2><a class="btn sm" href="' + esc(CM.db.ong.urlSeguimiento) + '" target="_blank" rel="noopener noreferrer">Abrir formulario de Seguimiento (Google Forms)</a></div>' + sh + '</section>';
    /* la carpeta del legajo y sus documentos van al final de la ficha (pedido de la fundación: «a mano, por las dudas») */
    return head + datos + rep + dsec + asec + ssec + '<div id="pacDocs" tabindex="-1">' + drives + '</div>';
  };
  function kv(l, v) { return '<div><small>' + esc(l) + '</small><b>' + (v ? esc(v) : '<span style="color:var(--mu)">—</span>') + '</b></div>'; }

  /* ---------- aportes ---------- */
  /* ¿la donación ya quedó dentro de un cierre de caja sellado? (entonces no se edita: el cierre no cambia) */
  CM.aporteEnCierre = function (id) {
    return CM.db.cajas.some(function (c) { return c.estado === 'cerrada' && c.cierre && c.cierre.movs.some(function (m) { return m.ref === id; }); });
  };
  function apAdmin() { return CM.can('aportes', 'admin'); }
  function filaDonacion(a, sinPac) {
    var c = a.comp ? CM.comp(a.comp) : null;
    var cell;
    if (a.estado === 'anulado') cell = '<span class="pill p-bad">Anulado</span>';
    else if (a.estado === 'quitada') cell = '<span class="pill p-mu" title="' + esc((a.quitada && a.quitada.motivo) || '') + '">Quitada</span>';
    else if (c && c.anulado) cell = '<span class="pill p-bad">Factura C anulada</span>';
    else if (c) cell = '<button class="btn sm" data-act="ver-comp" data-id="' + esc(c.id) + '">' + CM.icon('doc') + 'Factura C ' + esc(c.pv + '-' + c.nro) + '</button>';
    else if (fcSim()) cell = '<button class="btn sm pri" data-act="emitir-fc" data-id="' + esc(a.id) + '">Emitir Factura C (simulada)</button>';
    else cell = a.mig ? '<span class="pill p-mu">Sistema anterior</span>' : '<span class="hint">—</span>';
    var acc = '';
    if (apAdmin()) {
      if (a.estado === 'registrado' && !a.comp && !CM.aporteEnCierre(a.id)) acc = '<button class="btn sm" data-act="ap-editar" data-id="' + esc(a.id) + '">Editar</button><button class="btn sm bad" data-act="ap-quitar" data-id="' + esc(a.id) + '">Quitar</button>';
      else if (a.estado === 'quitada') acc = '<button class="btn sm" data-act="ap-restaurar" data-id="' + esc(a.id) + '">Restaurar</button>';
    }
    return '<tr' + (a.estado === 'anulado' || a.estado === 'quitada' ? ' class="anulada"' : '') + '><td>' + esc(a.id) + '</td><td>' + CM.fmtFecha(a.fecha) + '</td>' + (sinPac ? '' : '<td>' + (quienDe(a).pac ? '<a href="#/paciente/' + esc(a.dni) + '">' + esc(nombreCorto(quienDe(a).nom)) + '</a>' : esc(quienDe(a).nom)) + '<br><small class="hint">' + esc(quienDe(a).doc) + '</small></td>') +
      '<td>' + esc(a.concepto) + '</td><td>' + esc(CM.medioTxt(a)) + '</td><td class="n">' + esc(CM.fmtMoney(a.cent)) + '</td><td><div class="row">' + cell + acc + '</div></td></tr>';
  }
  function apPorId(id) { return CM.db.aportes.filter(function (x) { return x.id === id; })[0]; }
  CM.acts['ap-editar'] = function (t) {
    var a = apPorId(t.getAttribute('data-id')); if (!a || !apAdmin()) return;
    if (a.estado !== 'registrado' || a.comp || CM.aporteEnCierre(a.id)) return CM.toast('Esta donación ya está en una caja cerrada o tiene comprobante: no se edita.', true);
    CM.modal.open({ title: 'Editar donación ' + a.id, body: '<form id="fAPE" data-form="ap-editar" class="f" autocomplete="off" novalidate><input type="hidden" name="id" value="' + esc(a.id) + '"><p class="hint" style="margin:0">' + CM.fmtFecha(a.fecha) + ' · ' + esc(quienDe(a).nom) + '</p>' +
      '<div class="f f2">' + fl('Concepto', '<select class="in" name="concepto">' + CM.CONCEPTOS.map(function (c) { return opt(c, c, c === a.concepto); }).join('') + '</select>') + fl('Medio', medioSelect(a.pays && a.pays.length > 1 ? 'mixto' : a.medio)) + '</div>' +
      fl('Importe (en pesos) *', '<input class="in num" name="importe" inputmode="decimal" value="' + esc(String(a.cent / 100).replace('.', ',')) + '">') + mixtoHtml(a.pays) +
      fl('Observación', '<input class="in" name="obs" value="' + esc(a.obs || '') + '">') + fl('Motivo del cambio *', '<input class="in" name="motivo" placeholder="Ej.: era transferencia, no efectivo">') + '<p class="err" role="alert" data-err></p></form>',
      footer: '<button class="btn" type="button" data-act="modal-close">Cancelar</button><button class="btn pri" type="submit" form="fAPE">Guardar cambios</button>' });
  };
  CM.forms['ap-editar'] = function (f) {
    var e = f.elements, a = apPorId(e.id.value); if (!a || !apAdmin()) return;
    if (a.estado !== 'registrado' || a.comp || CM.aporteEnCierre(a.id)) return fail(f, 'motivo', 'Esta donación ya no se puede editar.');
    var cent = CM.parseMonto(e.importe.value);
    if (isNaN(cent) || cent <= 0) return fail(f, 'importe', 'Escribí un importe mayor que cero.');
    var mixA = null;
    if (e.medio.value === 'mixto') { mixA = CM.leerMixto(f, cent); if (mixA.err) return fail(f, mixA.campo, mixA.err); }
    var mot = e.motivo.value.trim(); if (mot.length < 3) return fail(f, 'motivo', 'Escribí el motivo del cambio.');
    var antes = CM.medioTxt(a) + ' · ' + CM.fmtMoney(a.cent) + ' · ' + a.concepto;
    a.hist = (a.hist || []).concat([{ ts: new Date().toISOString(), user: CM.db.cfg.operador, antes: { medio: a.medio, pays: a.pays || null, cent: a.cent, concepto: a.concepto, obs: a.obs || '' }, motivo: mot }]);
    a.medio = e.medio.value; a.cent = cent; a.concepto = e.concepto.value; a.obs = e.obs.value.trim();
    if (mixA) a.pays = mixA.pays; else delete a.pays;
    CM.audit('Donación editada', a.id + ' · antes: ' + antes + ' · ahora: ' + CM.medioTxt(a) + ' · ' + CM.fmtMoney(a.cent) + ' · ' + a.concepto + ' · motivo: ' + mot);
    CM.save(); CM.modal.close(true); render(); CM.toast('Donación actualizada.');
  };
  CM.acts['ap-quitar'] = function (t) {
    var a = apPorId(t.getAttribute('data-id')); if (!a || !apAdmin()) return;
    CM.modal.open({ title: 'Quitar donación ' + a.id, body: '<form id="fAPQ" data-form="ap-quitar" class="f" novalidate><input type="hidden" name="id" value="' + esc(a.id) + '"><p style="margin:0">' + CM.fmtFecha(a.fecha) + ' · ' + esc(quienDe(a).nom) + ' · <b>' + esc(CM.fmtMoney(a.cent)) + '</b></p><div class="note info">No se borra: queda guardada como «quitada», fuera de los totales y de la caja, y se puede restaurar.</div>' + fl('Motivo *', '<input class="in" name="motivo" placeholder="Ej.: se vuelve a cargar con el medio correcto">') + '<p class="err" role="alert" data-err></p></form>',
      footer: '<button class="btn" type="button" data-act="modal-close">Cancelar</button><button class="btn bad" type="submit" form="fAPQ">Quitar donación</button>' });
  };
  CM.forms['ap-quitar'] = function (f) {
    var e = f.elements, a = apPorId(e.id.value); if (!a || !apAdmin()) return;
    if (a.estado !== 'registrado' || a.comp || CM.aporteEnCierre(a.id)) return fail(f, 'motivo', 'Esta donación ya está en una caja cerrada o tiene comprobante: no se quita.');
    var mot = e.motivo.value.trim(); if (mot.length < 3) return fail(f, 'motivo', 'Escribí el motivo.');
    a.estado = 'quitada'; a.quitada = { ts: new Date().toISOString(), user: CM.db.cfg.operador, motivo: mot };
    CM.audit('Donación quitada', a.id + ' · ' + CM.fmtMoney(a.cent) + ' · ' + mot); CM.save(); CM.modal.close(true); render(); CM.toast('Donación quitada (se puede restaurar).');
  };
  CM.acts['ap-restaurar'] = function (t) {
    var a = apPorId(t.getAttribute('data-id')); if (!a || !apAdmin() || a.estado !== 'quitada') return;
    a.estado = 'registrado'; a.restaurada = { ts: new Date().toISOString(), user: CM.db.cfg.operador };
    CM.audit('Donación restaurada', a.id + ' · ' + CM.fmtMoney(a.cent)); CM.save(); render(); CM.toast('Donación restaurada.');
  };
  VIEWS.aportes = function () {
    var db = CM.db, mes = ($('#apMes') && $('#apMes').value) || CM.mesActual();
    var meses = {}; meses[CM.mesActual()] = 1; db.aportes.forEach(function (a) { meses[a.fecha.slice(0, 7)] = 1; });
    var ml = Object.keys(meses).sort().reverse();
    var flt = ($('#apFlt') && $('#apFlt').value) || '';
    var nQuit = db.aportes.filter(function (a) { return a.estado === 'quitada' && (mes === 'todos' || a.fecha.slice(0, 7) === mes); }).length;
    var arr = db.aportes.filter(function (a) { return (mes === 'todos' || a.fecha.slice(0, 7) === mes) && (flt ? (flt === 'sinfc' ? (!a.comp && !a.mig && a.estado === 'registrado') : a.estado === flt) : a.estado !== 'quitada'); }).sort(function (a, b) { return b.ts.localeCompare(a.ts); });
    var tot = arr.filter(function (a) { return a.estado === 'registrado'; }).reduce(function (s, a) { return s + a.cent; }, 0);
    var sinFc = db.aportes.filter(function (a) { return !a.comp && !a.mig && a.estado === 'registrado'; }).length;   // las históricas de AppSheet no piden Factura C
    var comps = db.comps.slice().sort(function (a, b) { return b.id.localeCompare(a.id); });
    return '<div class="page-h"><div><h1>Donaciones voluntarias' + (fcSim() ? ' y Factura C' : '') + '</h1>' + (fcSim() ? '<p>Registro de contribuciones de los pacientes. El módulo de Factura C ante ARCA es una <b>simulación</b>: no se envía nada a ARCA ni se obtiene CAE real.</p>' : '<p>Registro de las donaciones voluntarias. ' + (apAdmin() ? 'La administración puede <b>editar</b> el medio o <b>quitar</b> una donación (queda guardada y se puede restaurar).' : '') + '</p>') + '</div><button class="btn pri" data-act="aporte" data-dni="">' + CM.icon('plus') + 'Registrar donación</button></div>' +
      (fcSim() ? '<div class="note info" style="margin-bottom:14px">Para emitir con CAE real hace falta el certificado digital de la ONG y la conexión con los servicios de ARCA (WSAA/WSFE) <b>[VERIFICAR con el contador y en arca.gob.ar]</b>. Esa etapa no está incluida en esta versión.</div>' : '') +
      '<div class="grid g3"><div class="card kpi"><div class="l">Donaciones del período</div><div class="v">' + esc(CM.fmtMoney(tot)) + '</div><div class="s">' + arr.length + ' registro(s) mostrados</div></div>' + (fcSim() ? '<div class="card kpi"><div class="l">Sin Factura C emitida</div><div class="v">' + sinFc + '</div><div class="s">Donaciones registrados pendientes de comprobante</div></div><div class="card kpi"><div class="l">Comprobantes simulados</div><div class="v">' + comps.length + '</div><div class="s">Facturas C y notas de crédito C</div></div>' : '<div class="card kpi"><div class="l">Medios</div><div class="v" style="font-size:1rem;padding-top:8px">' + esc(medioResumen(arr)) + '</div><div class="s">Del período mostrado</div></div><div class="card kpi"><div class="l">Quitadas</div><div class="v">' + nQuit + '</div><div class="s">Fuera de totales y de la caja</div></div>') + '</div>' +
      '<section class="card" style="margin-top:14px"><div class="row" style="margin-bottom:12px"><label class="sr" for="apMes">Mes</label><select id="apMes" class="in" style="max-width:200px">' + opt('todos', 'Todos los meses', mes === 'todos') + ml.map(function (m) { return opt(m, m.slice(5) + '/' + m.slice(0, 4), m === mes); }).join('') + '</select>' +
      '<label class="sr" for="apFlt">Estado</label><select id="apFlt" class="in" style="max-width:260px">' + opt('', 'Todos', !flt) + opt('registrado', 'Registrados', flt === 'registrado') + opt('sinfc', 'Sin Factura C', flt === 'sinfc') + opt('anulado', 'Anulados', flt === 'anulado') + opt('quitada', 'Quitadas (' + nQuit + ')', flt === 'quitada') + '</select></div>' +
      (arr.length ? '<div class="tw"><table><thead><tr><th>N.º</th><th>Fecha</th><th>Paciente</th><th>Concepto</th><th>Medio</th><th class="n">Importe</th><th>' + (fcSim() ? 'Comprobante' : 'Estado') + '</th></tr></thead><tbody>' + arr.map(function (a) { return filaDonacion(a, false); }).join('') + '</tbody></table></div>' : tablaVacia('No hay donaciones en este período.')) + '</section>' +
      (fcSim() || comps.length ? '<section class="card" style="margin-top:14px"><h2>Comprobantes emitidos (simulados)</h2>' + (comps.length ? '<div class="tw"><table><thead><tr><th>Tipo</th><th>Número</th><th>Fecha</th><th>Paciente</th><th class="n">Importe</th><th>Estado</th><th></th></tr></thead><tbody>' + comps.map(function (c) {
        return '<tr><td>' + (c.tipo === 'FC' ? 'Factura C' : 'Nota de crédito C') + '</td><td>' + esc(c.pv + '-' + c.nro) + '</td><td>' + CM.fmtFecha(c.fecha) + '</td><td>' + esc(nombreCorto(quienDe(c).nom)) + '</td><td class="n">' + esc(CM.fmtMoney(c.cent)) + '</td><td>' + (c.anulado ? '<span class="pill p-bad">Anulada</span>' : '<span class="pill p-info">Simulada</span>') + '</td><td><button class="btn sm" data-act="ver-comp" data-id="' + esc(c.id) + '">Ver / imprimir</button></td></tr>';
      }).join('') + '</tbody></table></div>' : tablaVacia('Todavía no se emitieron comprobantes.')) + '</section>' : '');
  };
  function medioResumen(arr) {
    var m = {}; arr.forEach(function (a) { if (a.estado !== 'registrado') return; CM.partesAporte(a).forEach(function (x) { m[x.m] = (m[x.m] || 0) + x.a; }); });
    var k = Object.keys(m); return k.length ? k.map(function (x) { return (CM.MEDIOS[x] || x) + ' ' + CM.fmtMoney(m[x]); }).join(' · ') : 'Sin datos';
  }

  /* ---------- dispensaciones ---------- */
  /* una dispensa con varios productos son varios registros (uno por lote) con el mismo aporte: se muestran en una sola fila */
  CM.dispGrupos = function (lista) {
    var G = [], idx = {}, apDe = {};
    (CM.db.aportes || []).forEach(function (a) { (a.disps || []).forEach(function (id) { apDe[id] = a.id; }); if (a.disp) apDe[a.disp] = a.id; });
    lista.forEach(function (d) {
      var ap = d.aporte || apDe[d.id] || (d.grupo && apDe[d.grupo]);
      var k = ap ? 'A|' + ap : d.grupo ? 'G|' + d.grupo : 'T|' + d.dni + '|' + String(d.ts || '').slice(0, 16) + '|' + (d.user || '');
      if (idx[k] == null) { idx[k] = G.length; G.push([]); }
      G[idx[k]].push(d);
    });
    G.forEach(function (g) { g.sort(function (a, b) { return String(a.id).localeCompare(String(b.id)); }); });
    return G;
  };
  VIEWS.dispensaciones = function () {
    var db = CM.db, mes = ($('#dsMes') && $('#dsMes').value) || CM.mesActual();
    var meses = {}; meses[CM.mesActual()] = 1; db.disp.forEach(function (d) { meses[d.fecha.slice(0, 7)] = 1; });
    var ml = Object.keys(meses).sort().reverse();
    var flt = ($('#dsFlt') && $('#dsFlt').value) || '', usr = ($('#dsUsr') && $('#dsUsr').value) || '', usrs = {}; db.disp.forEach(function (d) { if (d.user) usrs[d.user] = 1; });
    var pq = ($('#dsPac') && $('#dsPac').value.trim()) || '', pw = CM.norm(pq).split(/\s+/).filter(Boolean), pd = CM.soloDigitos(pq);
    var pacOk = function (dni) {
      if (!pq) return true; var p = db.pacientes[dni]; if (!p) return false;
      if (/^[\d.\-\s]+$/.test(pq)) return pd.length >= 2 && String(p.dni).indexOf(pd) >= 0;
      var t = CM.norm([p.nombre, p.leg || ''].join(' ')); return pw.every(function (w) { return t.indexOf(w) >= 0; });
    };
    var arr = db.disp.filter(function (d) { return (mes === 'todos' || d.fecha.slice(0, 7) === mes) && (!flt || d.prod === flt) && (!usr || d.user === usr) && pacOk(d.dni); }).sort(function (a, b) { return b.ts.localeCompare(a.ts); });
    var grupos = CM.dispGrupos(arr), pacsDl = {};
    Object.keys(db.pacientes).forEach(function (k) { var p = db.pacientes[k]; if (p && !p.baja) pacsDl[p.nombre] = 1; });
    return '<div class="page-h"><div><h1>Dispensaciones</h1><p>Entrega de preparados a pacientes. Cada entrega descuenta el lote y queda en la trazabilidad. Una dispensa con varios productos se ve en una sola fila.</p></div><button class="btn pri" data-act="ux-f1" data-dni="">🌿 Dispensa (F1)</button></div>' +
      '<section class="card"><div class="row" style="margin-bottom:12px"><label class="sr" for="dsMes">Mes</label><select id="dsMes" class="in" style="max-width:200px">' + opt('todos', 'Todos los meses', mes === 'todos') + ml.map(function (m) { return opt(m, m.slice(5) + '/' + m.slice(0, 4), m === mes); }).join('') + '</select>' +
      '<label class="sr" for="dsPac">Paciente</label><input id="dsPac" class="in" type="search" list="dsPacL" style="max-width:280px" placeholder="Paciente: nombre, legajo o DNI" value="' + esc(pq) + '" autocomplete="off"><datalist id="dsPacL">' + Object.keys(pacsDl).sort().map(function (n) { return '<option value="' + esc(n) + '">'; }).join('') + '</datalist>' +
      '<label class="sr" for="dsFlt">Tipo de preparado</label><select id="dsFlt" class="in" style="max-width:240px">' + opt('', 'Todos los preparados', !flt) + Object.keys(CM.PRODUCTOS).map(function (k) { return opt(k, CM.PRODUCTOS[k].n, flt === k); }).join('') + '</select>' +
      '<label class="sr" for="dsUsr">Usuario</label><select id="dsUsr" class="in" style="max-width:220px">' + opt('', 'Todos los usuarios', !usr) + Object.keys(usrs).sort().map(function (k) { return opt(k, k, usr === k); }).join('') + '</select></div>' +
      (pq ? '<p class="hint" style="margin:-4px 0 10px">' + grupos.length + ' dispensa(s) de pacientes que coinciden con «' + esc(pq) + '». <button class="btn sm" data-act="ds-pac-x">Quitar filtro</button></p>' : '') +
      (grupos.length ? '<div class="tw"><table class="ds-tab"><thead><tr><th>N.º</th><th>Fecha</th><th>Paciente</th><th>Productos entregados</th><th class="n">Donación</th><th>Dispensó</th><th></th></tr></thead><tbody>' + grupos.map(function (g) {
        var d = g[0], dx = CM.dispExtra ? CM.dispExtra(d) : { ap: '', ident: '' }, todas = g.every(function (x) { return x.anulada; });
        var prods = g.map(function (x) {
          return '<div class="ds-li' + (x.anulada ? ' anulada' : '') + '"><b>' + esc(x.nombre) + '</b> · ' + esc(cantTxt(x.cant, x.unidad)) + '<br><small class="hint">Lote ' + esc(x.lote) + (x.cu ? ' · Ciclo ' + esc(x.cu) : '') + (g.length > 1 ? ' · ' + esc(x.id) : '') + '</small>' + (x.anulada ? ' <span class="pill p-bad" title="' + esc(x.anulada.motivo) + '">Anulada</span>' : '') + '</div>';
        }).join('');
        var acts = g.map(function (x) {
          return '<div class="ds-li">' + (x.anulada ? '<span class="hint">—</span>' : '<div class="row" style="flex-wrap:nowrap;gap:6px"><button class="btn sm" data-act="etiqueta" data-id="' + esc(x.id) + '" title="Etiqueta de ' + esc(x.nombre) + '" aria-label="Etiqueta de ' + esc(x.nombre) + '">' + CM.icon('qr') + '</button><button class="btn sm bad" data-act="anular-disp" data-id="' + esc(x.id) + '" title="Anular ' + esc(x.nombre) + '">Anular</button></div>') + '</div>';
        }).join('');
        return '<tr' + (todas ? ' class="anulada"' : '') + '><td><button type="button" class="btn sm" data-act="disp-det" data-id="' + esc(d.id) + '" title="Ver todos los datos de la dispensa">' + esc(d.id) + '</button>' + (g.length > 1 ? '<br><small class="hint">' + g.length + ' productos</small>' : '') + '</td>' +
          '<td>' + CM.fmtFecha(d.fecha) + '<br><small class="hint">' + esc(CM.fmtHora(d.ts)) + ' h</small></td><td><a href="#/paciente/' + esc(d.dni) + '">' + esc(nombreCorto(nombreDe(d.dni))) + '</a><br><small class="hint">' + esc(CM.legDe ? CM.legDe(d.dni) : 'DNI ' + d.dni) + '</small></td>' +
          '<td>' + prods + '</td><td class="n">' + dx.ap + '</td><td>' + esc(d.user) + (dx.ident ? '<br>' + dx.ident : '') + '</td><td class="ds-acts">' + acts + '</td></tr>';
      }).join('') + '</tbody></table></div>' : tablaVacia(pq ? 'No hay dispensaciones de ese paciente en este período.' : 'No hay dispensaciones en este período.')) + '</section>';
  };
  CM.acts['ds-pac-x'] = function () { var i = $('#dsPac'); if (i) i.value = ''; render(); };

  /* ---------- REPROCANN ---------- */
  var repFiltro = '';
  VIEWS.reprocann = function () {
    var ong = CM.db.ong, e = CM.estadoRep(ong.reprocann);
    var pacs = Object.keys(CM.db.pacientes).map(function (k) { return CM.db.pacientes[k]; }).map(function (p) { return { p: p, e: CM.estadoRep(p.reprocann) }; })
      .filter(function (x) { return !repFiltro || x.e.k === repFiltro || (repFiltro === 'prox' && x.e.prox); })
      .sort(function (a, b) { return (a.e.vence || '9999').localeCompare(b.e.vence || '9999'); });
    var cnt = { valido: 0, vencido: 0, tramite: 0, sin: 0 };
    Object.keys(CM.db.pacientes).forEach(function (k) { cnt[CM.estadoRep(CM.db.pacientes[k].reprocann).k]++; });
    return '<div class="page-h"><div><h1>REPROCANN</h1><p>Estado del permiso de la ONG y de cada paciente (Ley N.º 27.350). La carga y la consulta oficial se hacen en el sitio del Ministerio de Salud.</p></div><a class="btn" href="https://reprocann.msal.gob.ar/" target="_blank" rel="noopener noreferrer">' + CM.icon('link') + 'Sitio oficial REPROCANN</a></div>' +
      '<section class="card hero"><div class="row sp"><div><h2>' + esc(ong.nombre) + '</h2><p style="margin:4px 0 0;color:var(--mu)">Persona jurídica · ' + esc(ong.domicilio) + '</p></div><button class="btn" data-act="rep-ong">Actualizar estado y vencimiento</button></div>' +
      '<div class="grid g3" style="margin-top:14px"><div class="card flat kpi"><div class="l">Estado del permiso</div><div class="v" style="font-size:1.3rem;padding:6px 0">' + repPill(e) + '</div></div>' +
      '<div class="card flat kpi"><div class="l">Fecha de vencimiento</div><div class="v">' + (e.vence ? CM.fmtFecha(e.vence) : '—') + '</div><div class="s">' + esc(repDetalle(e)) + '</div></div>' +
      '<div class="card flat kpi"><div class="l">N.º de inscripción</div><div class="v" style="font-size:1.3rem;padding:6px 0">' + (ong.reprocann.nroInscripcion ? esc(ong.reprocann.nroInscripcion) : '<span style="color:var(--mu)">A completar</span>') + '</div></div></div>' +
      (e.k !== 'valido' || e.prox ? '<div class="note ' + (e.k === 'valido' ? 'warn' : 'bad') + '" style="margin-top:12px">' + (CM.db.cfg.bloquearVencido && (e.k === 'vencido' || e.k === 'sin') ? 'Con el permiso vencido o sin cargar, el sistema <b>bloquea</b> las nuevas dispensaciones (se puede cambiar en Ajustes).' : 'Revisá la vigencia del permiso con anticipación.') + '</div>' : '') + '</section>' +
      '<section class="card" style="margin-top:14px"><h2>Pacientes y vigencia</h2><div class="tabs" role="group" aria-label="Filtrar por estado">' +
      [['', 'Todos (' + Object.keys(CM.db.pacientes).length + ')'], ['valido', 'Válidos (' + cnt.valido + ')'], ['prox', 'Vencen en 60 días'], ['vencido', 'Vencidos (' + cnt.vencido + ')'], ['tramite', 'En trámite (' + cnt.tramite + ')'], ['sin', 'Sin REPROCANN (' + cnt.sin + ')']].map(function (f) {
        return '<button type="button" data-act="rep-flt" data-v="' + f[0] + '" aria-pressed="' + (repFiltro === f[0]) + '">' + esc(f[1]) + '</button>';
      }).join('') + '</div>' +
      (pacs.length ? '<div class="tw"><table><thead><tr><th>Documento</th><th>Paciente</th><th>Estado</th><th>Vencimiento</th><th>Carnet</th><th>Domicilio de cultivo</th><th></th></tr></thead><tbody>' + pacs.map(function (x) {
        return '<tr><td><b>' + esc(CM.docCorto(x.p)) + '</b></td><td><a href="#/paciente/' + esc(x.p.dni) + '">' + esc(nombreCorto(x.p.nombre)) + '</a></td><td>' + repPill(x.e) + '</td><td>' + (x.e.vence ? CM.fmtFecha(x.e.vence) : '—') + '</td><td>' + (x.p.reprocann && x.p.reprocann.carnet ? 'Sí' : 'No') + '</td><td>' + cultivoPacTxt(x.p) + '</td><td><button class="btn sm" data-act="rep-edit" data-dni="' + esc(x.p.dni) + '">Actualizar</button></td></tr>';
      }).join('') + '</tbody></table></div>' : tablaVacia('Sin pacientes con ese estado.')) + '</section>';
  };
  CM.acts['rep-flt'] = function (t) { repFiltro = t.getAttribute('data-v'); render(); };

  /* ---------- trazabilidad ---------- */
  function rangoTr() {
    var h = CM.hoy();
    var desde = ($('#trDesde') && $('#trDesde').value) || h.slice(0, 8) + '01';
    var hasta = ($('#trHasta') && $('#trHasta').value) || h;
    var prod = ($('#trProd') && $('#trProd').value) || '';
    return { desde: desde, hasta: hasta, prod: prod };
  }
  function dispFiltradas() {
    var r = rangoTr();
    return CM.db.disp.filter(function (d) { return d.fecha >= r.desde && d.fecha <= r.hasta && (!r.prod || d.prod === r.prod); }).sort(function (a, b) { return b.ts.localeCompare(a.ts); });
  }
  function trazabilidadCuerpo() {
    var arr = dispFiltradas(), ok = arr.filter(function (d) { return !d.anulada; });
    var porProd = {}, porGen = {};
    ok.forEach(function (d) {
      var k = d.prod + '|' + d.unidad; porProd[k] = (porProd[k] || 0) + d.cant;
      var kg = d.nombre + '|' + d.unidad; porGen[kg] = (porGen[kg] || 0) + d.cant;
    });
    var gMax = 1; Object.keys(porGen).forEach(function (k) { if (porGen[k] > gMax) gMax = porGen[k]; });
    var resumen = Object.keys(porProd).length ? '<div class="grid g4">' + Object.keys(porProd).map(function (k) {
      var pr = k.split('|'); return '<div class="card flat kpi"><div class="l">' + esc(CM.PRODUCTOS[pr[0]].n) + '</div><div class="v">' + esc(cantTxt(Math.round(porProd[k] * 100) / 100, pr[1])) + '</div></div>';
    }).join('') + '</div>' : tablaVacia('Sin dispensaciones en el período.');
    var gen = Object.keys(porGen).sort(function (a, b) { return porGen[b] - porGen[a]; }).map(function (k) {
      var pr = k.split('|'); return '<div class="hb"><span>' + esc(pr[0]) + '</span><span><i style="width:' + Math.max(2, Math.round(porGen[k] / gMax * 100)) + '%"></i></span><em>' + esc(CM.fmtNum(porGen[k])) + ' ' + esc(uTxt(pr[1], porGen[k]) === 'g' ? 'g' : pr[1] === 'frasco' ? 'fr.' : 'u.') + '</em></div>';
    }).join('');
    var tabla = arr.length ? '<div class="tw"><table><thead><tr><th>Fecha</th><th>N.º</th><th>Documento</th><th>Preparado / lote</th><th class="n">Cantidad</th><th>Entregó</th><th>Estado</th></tr></thead><tbody>' + arr.map(function (d) {
      return '<tr' + (d.anulada ? ' class="anulada"' : '') + '><td>' + CM.fmtFecha(d.fecha) + '</td><td>' + esc(d.id) + '</td><td>' + esc(CM.docCorto(CM.paciente(d.dni)) || '') + '</td><td>' + esc(d.nombre) + '<br><small class="hint">' + esc(d.lote) + '</small></td><td class="n">' + esc(cantTxt(d.cant, d.unidad)) + '</td><td>' + esc(d.user) + '</td><td>' + (d.anulada ? 'Anulada: ' + esc(d.anulada.motivo) : 'Entregada') + '</td></tr>';
    }).join('') + '</tbody></table></div>' : '';
    return '<h2>Resumen del período</h2>' + resumen + (gen ? '<h3 style="margin-top:18px">Por genética / preparado</h3>' + gen : '') + '<h3 style="margin-top:18px">Detalle de dispensaciones (' + arr.length + ')</h3>' + tabla;
  }
  VIEWS.trazabilidad = function () {
    var db = CM.db, h = CM.hoy();
    var stock = '<div class="tw"><table><thead><tr><th>Lote</th><th>Preparado</th><th>Tipo</th><th>Quimiotipo</th><th>Ciclo de origen</th><th class="n">Aporte sugerido</th><th class="n">Ingresó</th><th class="n">Disponible</th><th>Estado</th>' + (CM.can('trazabilidad', 'edit') ? '<th></th>' : '') + '</tr></thead><tbody>' + CM.lotesVivos().map(function (l) {
      var s = CM.stockLote(l.id), ing = db.movs.filter(function (m) { return m.lote === l.id && m.tipo === 'ingreso'; }).reduce(function (a, m) { return a + m.cant; }, 0);
      return '<tr><td>' + esc(l.id) + '</td><td>' + esc(l.nombre) + '</td><td>' + esc(CM.PRODUCTOS[l.prod].n) + '</td><td>' + esc(l.quim) + '</td><td>' + (l.cu ? esc(cicloTxt(l.cu)) + (l.genVar ? '<br><small class="hint">Genética: ' + esc(l.genVar) + '</small>' : '') : '<span class="hint">Sin ciclo</span>') + '</td><td class="n">' + (CM.sugLote(l) ? '<button class="btn sm" data-act="lote-sug" data-id="' + esc(l.id) + '" aria-label="Cambiar aporte sugerido de ' + esc(l.id) + '">' + esc(CM.fmtMoney(CM.sugLote(l))) + '</button>' : '<button class="btn sm" data-act="lote-sug" data-id="' + esc(l.id) + '">Cargar</button>') + '</td><td class="n">' + esc(cantTxt(ing, l.unidad)) + '</td><td class="n"><b>' + esc(cantTxt(s, l.unidad)) + '</b></td><td>' + (s <= 0 ? '<span class="pill p-bad">Agotado</span>' : s <= l.min ? '<span class="pill p-warn">Stock bajo</span>' : '<span class="pill p-ok">Normal</span>') + '</td>' + (CM.can('trazabilidad', 'edit') ? '<td><div class="row" style="flex-wrap:nowrap"><button class="btn sm" data-act="lote-editar" data-id="' + esc(l.id) + '" aria-label="Editar el lote ' + esc(l.id) + '">' + CM.icon('edit') + 'Editar</button><button class="btn sm bad" data-act="lote-borrar" data-id="' + esc(l.id) + '" aria-label="Borrar el lote ' + esc(l.id) + '">' + CM.icon('trash') + '</button></div></td>' : '') + '</tr>';
    }).join('') + '</tbody></table></div>' + (CM.lotesBajasHtml ? CM.lotesBajasHtml() : '');
    var movs = db.movs.filter(function (m) { return !/^VTA:/.test(m.lote || ''); }).sort(function (a, b) { return b.ts.localeCompare(a.ts) || b.id.localeCompare(a.id); }).slice(0, 25);   /* el stock de los productos de venta (VTA:) no es trazabilidad de lotes */
    var mt = '<div class="tw"><table><thead><tr><th>Fecha</th><th>Lote</th><th>Movimiento</th><th class="n">Cantidad</th><th>Referencia / motivo</th><th>Usuario</th></tr></thead><tbody>' + movs.map(function (m) {
      var l = CM.lote(m.lote);
      return '<tr><td>' + CM.fmtFecha(m.fecha) + '</td><td>' + esc(m.lote) + '</td><td>' + esc({ ingreso: 'Ingreso', dispensacion: 'Dispensación', ajuste: 'Ajuste', anulacion: 'Anulación de dispensación' }[m.tipo] || m.tipo) + '</td><td class="n">' + (m.cant > 0 ? '+' : '') + esc(CM.fmtNum(m.cant)) + ' ' + esc(l ? l.unidad === 'g' ? 'g' : 'u.' : '') + '</td><td>' + esc((m.ref ? m.ref + ' ' : '') + (m.motivo || '')) + '</td><td>' + esc(m.user) + '</td></tr>';
    }).join('') + '</tbody></table></div>';
    return '<div class="page-h"><div><h1>Trazabilidad / Stock</h1><p>Control del stock de cada lote y de las cantidades dispensadas para la auditoría interna. El stock se calcula sumando movimientos: nada se edita ni se borra, se corrige con un movimiento nuevo.</p></div>' +
      '<div class="row">' + (CM.puedeLotes() ? '<button class="btn" data-act="lote-nuevo">' + CM.icon('plus') + 'Nuevo lote</button><button class="btn" data-act="stock-ajuste">Ajustar stock</button>' : '') + (CM.can('trazabilidad', 'edit') ? '<button class="btn" data-act="lote-ciclo">Ciclo de un lote</button><button class="btn" data-act="lote-gen">Genética de un lote</button><button class="btn" data-act="lote-sug">Aporte sugerido</button>' : '') + '</div></div>' +
      '<section class="card"><h2>Stock disponible por lote</h2>' + stock + '</section>' +
      '<section class="card" style="margin-top:14px"><div class="row sp"><h2>Dispensaciones por período</h2><div class="row"><button class="btn sm" data-act="csv-disp">' + CM.icon('dl') + 'Exportar CSV</button><button class="btn sm" data-act="print-tr">' + CM.icon('print') + 'Imprimir informe</button></div></div>' +
      '<div class="row" style="margin:10px 0 14px"><label class="fl" style="max-width:190px"><span>Desde</span><input id="trDesde" type="date" class="in" value="' + h.slice(0, 8) + '01"></label><label class="fl" style="max-width:190px"><span>Hasta</span><input id="trHasta" type="date" class="in" value="' + h + '"></label>' +
      '<label class="fl" style="max-width:260px"><span>Preparado</span><select id="trProd" class="in">' + opt('', 'Todos', true) + Object.keys(CM.PRODUCTOS).map(function (k) { return opt(k, CM.PRODUCTOS[k].n); }).join('') + '</select></label></div><div id="trBody">' + trazabilidadCuerpo() + '</div></section>' +
      '<section class="card" style="margin-top:14px"><div class="row sp"><h2>Últimos movimientos de stock</h2><button class="btn sm" data-act="csv-movs">' + CM.icon('dl') + 'Exportar CSV</button></div>' + mt + '</section>';
  };
  CM.acts['csv-disp'] = function () {
    var arr = dispFiltradas();
    CM.descargar('dispensaciones_' + CM.hoy() + '.csv', CM.csv(['N', 'Fecha', 'DNI', 'Lote', 'Preparado', 'Tipo', 'Cantidad', 'Unidad', 'Entrego', 'Estado', 'Motivo anulacion'], arr.map(function (d) {
      return [d.id, d.fecha, d.dni, d.lote, d.nombre, CM.PRODUCTOS[d.prod].n, d.cant, d.unidad, d.user, d.anulada ? 'Anulada' : 'Entregada', d.anulada ? d.anulada.motivo : ''];
    })));
    CM.audit('Exportación', 'CSV de dispensaciones (' + arr.length + ' filas)'); CM.save();
  };
  CM.acts['csv-movs'] = function () {
    CM.descargar('movimientos_stock_' + CM.hoy() + '.csv', CM.csv(['N', 'Fecha', 'Lote', 'Tipo', 'Cantidad', 'Referencia', 'Motivo', 'Usuario'], CM.db.movs.filter(function (m) { return !/^VTA:/.test(m.lote || ''); }).map(function (m) { return [m.id, m.fecha, m.lote, m.tipo, m.cant, m.ref, m.motivo, m.user]; })));
    CM.audit('Exportación', 'CSV de movimientos de stock'); CM.save();
  };
  CM.acts['print-tr'] = function () {
    var r = rangoTr();
    CM.imprimir('<div class="doc"><div class="darkband"><img src="assets/logo.png" alt="Cannabismatica"></div><h1 style="margin-top:12px">Informe de trazabilidad</h1><p>Período: ' + CM.fmtFecha(r.desde) + ' a ' + CM.fmtFecha(r.hasta) + ' · Emitido el ' + CM.fmtFecha(CM.hoy()) + ' por ' + esc(CM.db.cfg.operador) + '</p>' + $('#trBody').innerHTML + '</div>');
  };

  /* ---------- ajustes ---------- */
  VIEWS.ajustes = function () {
    var o = CM.db.ong, c = CM.db.cfg;
    var aud = CM.db.audit.slice(0, 40);
    return '<div class="page-h"><div><h1>Configuración</h1><p>Datos de la ONG, reglas del sistema y módulos activos. La bitácora está en <a href="#/auditoria">Auditoría</a>.</p></div></div>' +
      '<form class="card f" data-form="ajustes" autocomplete="off"><h2>Datos de la ONG</h2><div class="f f2">' +
      fl('Nombre de la ONG', '<input class="in" name="nombre" value="' + esc(o.nombre) + '" required>') + fl('Domicilio', '<input class="in" name="domicilio" value="' + esc(o.domicilio) + '">') +
      fl('Correo', '<input class="in" name="email" type="email" value="' + esc(o.email) + '">') + fl('Instagram', '<input class="in" name="instagram" value="' + esc(o.instagram) + '">') +
      fl('CUIT de la ONG (para la Factura C)', '<input class="in num" name="cuit" inputmode="numeric" placeholder="11 dígitos" value="' + esc(o.cuit) + '">') + fl('Punto de emisión de Factura C (4 dígitos)', '<input class="in num" name="pv" inputmode="numeric" placeholder="4 dígitos" value="' + esc(o.puntoVenta) + '">') +
      fl('Condición frente al IVA', '<input class="in" name="iva" value="' + esc(o.condicionIva) + '">') + fl('Operador actual (queda en la auditoría)', '<input class="in" name="operador" value="' + esc(c.operador) + '" required>') +
      '</div><h2 style="margin-top:6px">Formularios de Google</h2><div class="f f2">' + fl('Formulario de Historia clínica / Solicitud REPROCANN', '<input class="in" name="uh" value="' + esc(o.urlHistoria) + '">') + fl('Formulario de Seguimiento médico (va en el QR de la etiqueta)', '<input class="in" name="us" value="' + esc(o.urlSeguimiento) + '">') + '</div>' +
      '<h2 style="margin-top:6px">Reglas de la dispensación</h2><label class="chk"><input type="checkbox" name="bloq"' + (c.bloquearVencido ? ' checked' : '') + '><span>Bloquear dispensaciones si el REPROCANN de la ONG o del paciente está vencido</span></label>' +
      fl('Tope mensual de flores por paciente, en gramos (opcional; el valor lo define el equipo médico)', '<input class="in num" name="tope" inputmode="decimal" placeholder="Sin tope" value="' + esc(c.topeMensualG) + '" style="max-width:260px">') +
      '<h2 style="margin-top:6px">Factura C y documento del receptor</h2><p class="hint" style="margin:0">El documento del receptor (DNI, CUIT o CUIL) es <b>opcional</b>: sin documento se emite a consumidor final. Si ARCA exige identificar al receptor desde cierto importe, cargalo acá y el sistema lo pedirá sólo a partir de ese monto.</p>' +
      fl('Importe desde el cual se pide documento del receptor, en pesos (opcional; vacío = nunca) [VERIFICAR monto vigente en arca.gob.ar]', '<input class="in num" name="umbral" inputmode="decimal" placeholder="Sin tope" value="' + esc(o.umbralDoc ? (o.umbralDoc / 100).toString().replace('.', ',') : '') + '" style="max-width:260px">') +
      '<p class="err" role="alert" data-err></p><div class="row"><button class="btn pri" type="submit">Guardar ajustes</button></div></form>' +
      (CM.cfgExtra ? CM.cfgExtra() : '') +
      '<section class="card" style="margin-top:14px"><h2>Sobre esta versión de prueba</h2><ul style="margin:0;padding-left:20px;color:var(--mu)"><li>Todos los pacientes y movimientos son <b>ficticios</b> y se guardan sólo en este navegador (no viajan a ningún servidor).</li><li>La Factura C es una <b>simulación</b> sin validez fiscal: no se conecta con ARCA.</li><li>Los enlaces a Drive de los datos de ejemplo apuntan a Google Drive en general; en el sistema real cada paciente tiene sus dos carpetas.</li><li>Normativa (Ley 27.350, vigencias del REPROCANN, exención de la ONG) <b>[VERIFICAR con asesor legal y fuentes oficiales]</b>.</li></ul>' +
      '<div class="row" style="margin-top:14px"><button class="btn bad" data-act="reset-demo">' + CM.icon('undo') + 'Restablecer datos de ejemplo</button><button class="btn bad" data-act="vaciar">' + CM.icon('trash') + 'Empezar de cero</button></div></section>';
  };
  function fl(l, inner) { return '<label class="fl"><span>' + esc(l) + '</span>' + inner + '</label>'; }
  function flr(lHtml, inner) { return '<label class="fl"><span>' + lHtml + '</span>' + inner + '</label>'; }
  CM.acts['csv-aud'] = function () {
    CM.descargar('auditoria_' + CM.hoy() + '.csv', CM.csv(['Fecha', 'Usuario', 'Accion', 'Detalle'], CM.db.audit.map(function (a) { return [a.ts, a.user, a.accion, a.detalle]; })));
  };
  CM.acts['reset-demo'] = function () {
    CM.modal.open({ title: 'Restablecer datos de ejemplo', body: '<p>Se borran todos los cambios y se vuelven a cargar los datos de ejemplo.</p>', footer: '<button class="btn" data-act="modal-close">Cancelar</button><button class="btn bad" data-act="reset-ok">Sí, restablecer</button>' });
  };
  CM.acts['reset-ok'] = function () { CM.reset(); CM.modal.close(); g.location.hash = '#/inicio'; render(); CM.toast('Datos de ejemplo restablecidos.'); };
  function fail(f, name, msg) {
    var e = $('[data-err]', f); if (e) e.textContent = msg;
    $$('[aria-invalid]', f).forEach(function (x) { x.removeAttribute('aria-invalid'); });
    var el = name && f.elements[name]; if (el) { el.setAttribute('aria-invalid', 'true'); el.focus(); }
    return false;
  }
  CM.forms.ajustes = function (f) {
    var e = f.elements, cuit = CM.soloDigitos(e.cuit.value), pv = CM.soloDigitos(e.pv.value);
    if (e.cuit.value.trim() && cuit.length !== 11) return fail(f, 'cuit', 'El CUIT debe tener 11 dígitos.');
    if (!pv || pv.length > 5) return fail(f, 'pv', 'El punto de emisión debe tener hasta 5 dígitos.');
    var tope = e.tope.value.trim() ? CM.parseCant(e.tope.value) : '';
    if (tope !== '' && (isNaN(tope) || tope <= 0)) return fail(f, 'tope', 'El tope tiene que ser un número mayor que cero (o dejalo vacío).');
    var um = e.umbral.value.trim() ? CM.parseMonto(e.umbral.value) : 0;
    if (e.umbral.value.trim() && (isNaN(um) || um <= 0)) return fail(f, 'umbral', 'El importe tiene que ser mayor que cero (o dejalo vacío).');
    var uh = e.uh.value.trim(), us = e.us.value.trim();
    if ((uh && CM.urlDrive(uh) === null) || (us && CM.urlDrive(us) === null)) return fail(f, 'uh', 'Los enlaces de formularios deben ser https de Google.');
    var o = CM.db.ong; o.nombre = e.nombre.value.trim(); o.domicilio = e.domicilio.value.trim(); o.email = e.email.value.trim(); o.instagram = e.instagram.value.trim();
    o.umbralDoc = um || 0; o.cuit = cuit; o.puntoVenta = pv.padStart(4, '0'); o.condicionIva = e.iva.value.trim(); o.urlHistoria = uh || o.urlHistoria; o.urlSeguimiento = us || o.urlSeguimiento;
    CM.db.cfg.operador = e.operador.value.trim() || 'Operador demo'; CM.db.cfg.bloquearVencido = e.bloq.checked; CM.db.cfg.topeMensualG = tope;
    CM.audit('Ajustes', 'Datos de la ONG y reglas actualizados'); CM.save(); CM.toast('Ajustes guardados.'); render();
  };

  /* ===================================================================
     MODALES Y FORMULARIOS
     =================================================================== */
  CM.acts['nuevo-paciente'] = function () { modalNuevoPaciente(''); };
  function modalNuevoPaciente(dni) {
    CM.modal.open({
      title: 'Nuevo paciente · ingreso breve',
      body: '<form id="fNP" data-form="alta" class="f" autocomplete="off" novalidate><p style="margin:0;color:var(--mu)">Con el nombre y un teléfono el paciente ya queda registrado con un <b>legajo único</b>. El documento (DNI, CUIT o CUIL) es opcional. Después se completa la historia clínica.</p>' +
        fl('Nombre y apellido *', '<input class="in" name="nombre" autocomplete="off" placeholder="Como figura en el documento">') +
        CM.docCampos(dni ? { tipo: dni.length === 11 ? 'CUIT' : 'DNI', num: dni } : null) +
        fl('Teléfono * (sin espacios)', '<input class="in" name="tel" inputmode="tel" placeholder="Ej.: 3875000000"><span class="hint">Si es de otra provincia, con característica.</span>') +
        '<p class="err" role="alert" data-err></p></form>',
      footer: '<button class="btn" type="button" data-act="modal-close">Cancelar</button><button class="btn pri" type="submit" form="fNP">Guardar y abrir ficha</button>',
      focus: dni ? 'input[name=nombre]' : 'input[name=nombre]'
    });
  }
  CM.forms.alta = function (f) {
    if (f.dataset.busy) return;
    var e = f.elements, nombre = e.nombre.value.trim().replace(/\s+/g, ' '), tel = CM.soloDigitos(e.tel.value);
    if (nombre.length < 3) return fail(f, 'nombre', 'Escribí nombre y apellido.');
    var vd = CM.validarDoc(e.tdoc.value, e.ndoc.value);
    if (!vd.ok) return fail(f, 'ndoc', vd.err);
    if (tel.length < 8 || tel.length > 13) return fail(f, 'tel', 'Revisá el teléfono (entre 8 y 13 números).');
    var ex = vd.doc ? CM.resolverPac(vd.doc.num) : null;
    if (ex && CM.docPac(ex) && CM.docPac(ex).num === vd.doc.num && !f.dataset.confirmado) {
      f.dataset.confirmado = '1';
      return fail(f, 'ndoc', 'Ya hay un paciente con ese documento (' + nombreCorto(ex.nombre) + '). Si es otra persona, volvé a tocar «Guardar»: se crea un legajo nuevo y queda marcado para revisar. Si es la misma, cerrá y buscala.');
    }
    f.dataset.busy = '1';
    var p = CM.nuevoPaciente({ nombre: nombre, tel: tel, doc: vd.doc, origen: 'ingreso breve' });
    CM.audit('Alta de paciente', 'Legajo ' + p.leg + ' · ingreso breve' + (p.posibleDup ? ' · posible duplicado de otro legajo' : '')); CM.save();
    CM.modal.close(true); g.location.hash = '#/paciente/' + p.dni; render(); CM.toast('Paciente creado con el legajo ' + p.leg + '. Falta completar la historia clínica.');
  };

  CM.acts.historia = function (t) { modalHistoria(t.getAttribute('data-dni')); };
  function modalHistoria(dni) {
    var p = CM.paciente(dni); if (!p) return;
    var h = CM.hoy();
    CM.modal.open({
      title: 'Historia clínica · Solicitud REPROCANN', wide: true,
      body: '<form id="fHC" data-form="historia" class="f" autocomplete="off" novalidate><input type="hidden" name="dni" value="' + esc(dni) + '">' +
        '<div class="note info">Mismos datos que el formulario de Google “Historia Clínica / Solicitud Reprocann”. Los datos se usan resguardando la identidad del paciente.</div>' +
        fl('Motivo de consulta / por qué motivo utiliza cannabis *', '<textarea class="in" name="motivo">' + esc(p.motivo) + '</textarea>') +
        '<div class="f f2">' + fl('Nombre y apellido *', '<input class="in" name="nombre" value="' + esc(p.nombre) + '">') + fl('Fecha de nacimiento *', '<input class="in" type="date" name="nac" min="1900-01-01" max="' + h + '" value="' + esc(p.nac) + '">') + '</div>' + CM.docCampos(CM.docPac(p)) + '<div class="f f2">' +
        fl('Legajo', '<input class="in" value="' + esc(p.leg || '') + '" readonly>') + fl('Teléfono * (sin espacios)', '<input class="in" name="tel" inputmode="tel" value="' + esc(p.tel) + '">') +
        fl('Correo electrónico *', '<input class="in" name="email" type="email" value="' + esc(p.email) + '">') + fl('Código postal *', '<input class="in" name="cp" value="' + esc(p.cp) + '" maxlength="8">') + '</div>' +
        fl('Dirección * (provincia, localidad, barrio, calle, N.º)', '<textarea class="in" name="dir" style="min-height:64px">' + esc(p.dir) + '</textarea>') +
        '<div class="f f2">' + fl('Obra social / N.º', '<input class="in" name="obra" value="' + esc(p.obraSocial) + '">') + fl('Código de seguimiento · paciente REPROCANN', '<input class="in" name="codSeg" value="' + esc(p.codSeg) + '">') +
        fl('Labor · ocupación · trabajo *', '<input class="in" name="ocupacion" value="' + esc(p.ocupacion) + '">') + fl('Dudas, consultas o comentarios', '<input class="in" name="dudas" value="' + esc(p.dudas) + '">') + '</div>' +
        '<div id="tutorBox" hidden>' + fl('Madre, padre o representante legal (obligatorio si es menor de 18 años)', '<input class="in" name="tutor" value="' + esc(p.tutor || '') + '">') + '</div>' +
        '<label class="chk"><input type="checkbox" name="consent"' + (p.consentimiento ? ' checked' : '') + '><span>El paciente otorga su consentimiento para recibir asesoría, sugerencias y acompañamiento del equipo profesional, y para el tratamiento de sus datos personales <b>[texto legal a validar con asesor]</b>.</span></label>' +
        '<p class="err" role="alert" data-err></p></form>',
      footer: '<button class="btn" type="button" data-act="modal-close">Cancelar</button><button class="btn pri" type="submit" form="fHC">Guardar historia clínica</button>'
    });
  }
  CM.forms.historia = function (f) {
    var e = f.elements, dni = e.dni.value, p = CM.paciente(dni); if (!p) return;
    var nombre = e.nombre.value.trim().replace(/\s+/g, ' '), nac = e.nac.value, tel = CM.soloDigitos(e.tel.value), email = e.email.value.trim();
    if (!e.motivo.value.trim()) return fail(f, 'motivo', 'Contanos el motivo de consulta.');
    if (nombre.length < 3) return fail(f, 'nombre', 'Escribí nombre y apellido.');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(nac) || nac > CM.hoy() || nac < '1900-01-01') return fail(f, 'nac', 'Cargá una fecha de nacimiento válida (año de 4 cifras).');
    if (tel.length < 8 || tel.length > 13) return fail(f, 'tel', 'Revisá el teléfono.');
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return fail(f, 'email', 'Escribí un correo válido.');
    if (!e.cp.value.trim()) return fail(f, 'cp', 'Falta el código postal.');
    if (!e.dir.value.trim()) return fail(f, 'dir', 'Falta la dirección.');
    if (!e.ocupacion.value.trim()) return fail(f, 'ocupacion', 'Falta la labor u ocupación.');
    var vd = CM.validarDoc(e.tdoc.value, e.ndoc.value); if (!vd.ok) return fail(f, 'ndoc', vd.err);
    var ed = CM.edad(nac);
    if (ed < 18 && !e.tutor.value.trim()) { $('#tutorBox').hidden = false; return fail(f, 'tutor', 'El paciente es menor de 18 años: se necesita el representante legal.'); }
    if (!e.consent.checked) return fail(f, 'consent', 'Hace falta el consentimiento informado.');
    p.nombre = nombre; p.nac = nac; p.tel = tel; p.email = email; p.cp = e.cp.value.trim(); p.dir = e.dir.value.trim(); p.motivo = e.motivo.value.trim();
    p.obraSocial = e.obra.value.trim(); p.codSeg = e.codSeg.value.trim(); p.ocupacion = e.ocupacion.value.trim(); p.dudas = e.dudas.value.trim(); p.tutor = e.tutor.value.trim();
    p.doc = vd.doc; if (!p.consentimiento) p.consentimiento = CM.hoy();
    var primera = !p.historiaCompleta; p.historiaCompleta = true;
    CM.audit(primera ? 'Historia clínica completada' : 'Historia clínica editada', 'Legajo ' + CM.legDe(dni)); CM.save();
    CM.modal.close(true); render(); CM.toast('Historia clínica guardada.');
  };
  document.addEventListener('change', function (ev) {
    var t = ev.target;
    if (t.name === 'nac' && t.form && t.form.id === 'fHC') {
      var ed = CM.edad(t.value), b = $('#tutorBox'); if (b) b.hidden = !(ed != null && ed < 18);
    }
  });

  /* Drive */
  CM.acts['drive-edit'] = function (t) {
    var dni = t.getAttribute('data-dni'), w = t.getAttribute('data-w'), p = CM.paciente(dni);
    CM.modal.open({
      title: 'Vincular ' + (w === '1' ? 'Drive 1 · Ficha y documentación' : 'Drive 2 · Historial clínico'),
      body: '<form id="fDR" data-form="drive" class="f" novalidate><input type="hidden" name="dni" value="' + esc(dni) + '"><input type="hidden" name="w" value="' + esc(w) + '">' +
        fl('Enlace de la carpeta o archivo (https://drive.google.com/…)', '<input class="in" name="url" inputmode="url" placeholder="https://drive.google.com/drive/folders/…" value="' + esc(p['drive' + w]) + '">') +
        '<p class="hint" style="margin:0">Sólo se aceptan enlaces https de Google. Dejalo vacío para desvincular.</p><p class="err" role="alert" data-err></p></form>',
      footer: '<button class="btn" type="button" data-act="modal-close">Cancelar</button><button class="btn pri" type="submit" form="fDR">Guardar enlace</button>'
    });
  };
  CM.forms.drive = function (f) {
    var e = f.elements, p = CM.paciente(e.dni.value); if (!p) return;
    var u = CM.urlDrive(e.url.value);
    if (u === null) return fail(f, 'url', 'El enlace tiene que empezar con https:// y ser de Google Drive o Google Docs.');
    p['drive' + e.w.value] = u;
    CM.audit('Enlace de Drive ' + e.w.value, 'Legajo ' + CM.legDe(p.dni) + (u ? ' vinculado' : ' desvinculado')); CM.save(); CM.modal.close(true); render(); CM.toast('Enlace guardado.');
  };
  CM.acts.copiar = function (t) {
    var v = t.getAttribute('data-v');
    var ok = function () { CM.toast('Enlace copiado.'); };
    try { navigator.clipboard.writeText(v).then(ok, function () { CM.toast('No se pudo copiar: seleccionalo manualmente.', true); }); } catch (e) { CM.toast('No se pudo copiar: seleccionalo manualmente.', true); }
  };

  /* Domicilio de cultivo del paciente (pedido de la ONG, 2026-11-08): Autocultivo, ONG o «a completar». */
  CM.CULT_TIPOS = { autocultivo: 'Autocultivo', ong: 'Cultiva la ONG', '': 'A completar' };
  function cultivoPacTxt(p) {
    var c = p && p.cultivo || {}, t = c.tipo || '';
    if (!t) return '<span class="pill p-warn">A completar</span>';
    return '<span class="pill ' + (t === 'ong' ? 'p-info' : 'p-ok') + '">' + esc(CM.CULT_TIPOS[t] || t) + '</span>' + (c.dir ? '<br><small class="hint">' + esc(c.dir) + '</small>' : '');
  }
  CM.cultivoPacTxt = cultivoPacTxt;
  function cultivoCampos(c) {
    c = c || {};
    return '<fieldset><legend>Domicilio de cultivo</legend><div class="f f2">' + fl('¿Quién cultiva?', '<select class="in" name="cult">' + opt('', 'A completar', !c.tipo) + opt('autocultivo', 'Autocultivo (el paciente)', c.tipo === 'autocultivo') + opt('ong', 'Cultiva la ONG', c.tipo === 'ong') + '</select>') +
      fl('Domicilio del cultivo', '<input class="in" name="cultDir" maxlength="160" value="' + esc(c.dir || '') + '" placeholder="Calle, número, localidad">') + '</div>' +
      '<p class="hint" style="margin:0">Para autocultivo, cargá el domicilio declarado en el REPROCANN. Si cultiva la ONG, puede quedar vacío (se usa el de la ONG).</p></fieldset>';
  }
  /* REPROCANN (paciente y ONG) */
  function repForm(titulo, dni, r, ong) {
    CM.modal.open({
      title: titulo,
      body: '<form id="fRP" data-form="rep" class="f" novalidate><input type="hidden" name="dni" value="' + esc(dni) + '">' +
        fl('Estado', '<select class="in" name="estado">' + opt('valido', 'Válido', r.estado === 'valido') + opt('tramite', 'En trámite', r.estado === 'tramite') + opt('vencido', 'Vencido', r.estado === 'vencido') + (ong ? '' : opt('sin', 'Sin REPROCANN', r.estado === 'sin' || !r.estado)) + '</select>') +
        fl('Fecha de vencimiento', '<input class="in" type="date" name="vence" value="' + esc(r.vence || '') + '">') +
        (ong ? fl('N.º de inscripción de la ONG', '<input class="in" name="nro" value="' + esc(r.nroInscripcion || '') + '">') : '<label class="chk"><input type="checkbox" name="carnet"' + (r.carnet ? ' checked' : '') + '><span>Carnet entregado al paciente</span></label>' + cultivoCampos((CM.paciente(dni) || {}).cultivo)) +
        '<p class="hint" style="margin:0">Cargá lo que figura en el sitio oficial del REPROCANN <b>[VERIFICAR vigencias en reprocann.msal.gob.ar]</b>.</p><p class="err" role="alert" data-err></p></form>',
      footer: '<button class="btn" type="button" data-act="modal-close">Cancelar</button><button class="btn pri" type="submit" form="fRP">Guardar</button>'
    });
  }
  CM.acts['rep-edit'] = function (t) { var dni = t.getAttribute('data-dni'), p = CM.paciente(dni); repForm('REPROCANN del paciente', dni, p.reprocann || {}, false); };
  CM.acts['rep-ong'] = function () { repForm('REPROCANN de la ONG (persona jurídica)', '', CM.db.ong.reprocann, true); };
  CM.forms.rep = function (f) {
    var e = f.elements, dni = e.dni.value, est = e.estado.value, vence = e.vence.value;
    if (vence && !/^\d{4}-\d{2}-\d{2}$/.test(vence)) return fail(f, 'vence', 'Fecha inválida.');
    if (est === 'valido' && !vence) return fail(f, 'vence', 'Un permiso válido necesita fecha de vencimiento.');
    if (dni) {
      var p = CM.paciente(dni), ct = e.cult ? e.cult.value : '', cd = e.cultDir ? e.cultDir.value.trim().replace(/\s+/g, ' ').slice(0, 160) : '';
      if (ct === 'autocultivo' && cd.length < 5) return fail(f, 'cultDir', 'Para autocultivo, cargá el domicilio del cultivo.');
      p.reprocann = { estado: est, vence: vence || null, carnet: e.carnet ? e.carnet.checked : false };
      var cAnt = JSON.stringify(p.cultivo || {}); p.cultivo = { tipo: ct, dir: cd };
      CM.audit('REPROCANN del paciente', 'Legajo ' + CM.legDe(dni) + ' → ' + CM.REP_LABEL[est] + (vence ? ' hasta ' + CM.fmtFecha(vence) : '') + (cAnt !== JSON.stringify(p.cultivo) ? ' · domicilio de cultivo: ' + (CM.CULT_TIPOS[ct] || ct) : ''));
    } else {
      CM.db.ong.reprocann = { estado: est, vence: vence || null, nroInscripcion: e.nro.value.trim() };
      CM.audit('REPROCANN de la ONG', CM.REP_LABEL[est] + (vence ? ' hasta ' + CM.fmtFecha(vence) : ''));
    }
    CM.save(); CM.modal.close(true); render(); CM.toast('Estado REPROCANN actualizado.');
  };

  /* ---------- buscar paciente dentro de un modal ---------- */
  function resolverDni(inp) {
    var q = inp.value.trim(), ds = inp.id === 'dsDni', p = CM.resolverPac(q), box = $(ds ? '#dsPac' : '#apPac');
    if (!box) return;
    if (!q) { box.innerHTML = ''; if (!ds) donanteVisible(true); return; }
    if (!p) {
      var m = CM.buscarPacs(q);
      if (m.length > 1) box.innerHTML = '<span class="hint">Hay ' + m.length + ' coincidencias: tocá el paciente.</span><div class="pick-pac">' + m.slice(0, 8).map(function (x) {
          return '<button type="button" class="btn sm" data-act="pick-pac" data-for="' + esc(inp.id) + '" data-v="' + esc(x.leg || x.dni) + '"><b>' + esc(nombreCorto(x.nombre)) + '</b>&nbsp;· ' + esc(CM.idTxt(x)) + '</button>'; }).join('') + (m.length > 8 ? '<span class="hint">… y ' + (m.length - 8) + ' más: escribí más letras.</span>' : '') + '</div>';
      else box.innerHTML = '<span class="hint">' + (ds ? 'No hay un paciente con ese dato. Registralo primero (alcanza con nombre y teléfono; el documento es opcional).' : 'Sin paciente identificado: se registra como donante / consumidor final.') + '</span>';
      if (ds) { $('#dsAvisos').innerHTML = ''; var bb = $('button[form=fDS]'); if (bb) bb.disabled = false; } else donanteVisible(true);
      return;
    }
    box.innerHTML = '<span class="pac-ok">' + CM.icon('check') + '<b>' + esc(p.nombre) + '</b> · ' + esc(CM.idTxt(p)) + ' ' + repPill(CM.estadoRep(p.reprocann)) + '</span>';
    if (ds) mostrarAvisos(p); else donanteVisible(false);
  }
  CM.acts['pick-pac'] = function (t) {
    var inp = $('#' + t.getAttribute('data-for')); if (!inp) return;
    inp.value = t.getAttribute('data-v'); resolverDni(inp);
    var sig = $(inp.id === 'dsDni' ? '#dsLote' : '#fAP [name=monto]') || null; if (sig) sig.focus();
  };
  function donanteVisible(v) { var b = $('#apDonante'); if (b) b.hidden = !v; }
  function mostrarAvisos(p) {
    var r = CM.reglasDispensar(p);
    $('#dsAvisos').innerHTML = r.msgs.map(function (m) { return '<div class="note ' + m.t + '">' + esc(m.m) + '</div>'; }).join('');
    var b = $('#fDS button[type=submit]') || $('button[form=fDS]');
    if (b) b.disabled = r.bloquea;
    if ($('#dsObsReq')) $('#dsObsReq').textContent = r.pideObs ? ' *' : '';
  }

  /* ---------- medio de la donación: uno solo o «mixto» (varios medios que suman el total) ---------- */
  function fcSim() { return !(CM.nube && CM.nube.activa); }   /* la Factura C simulada sólo existe en la demo sin nube */
  CM.fcSim = fcSim;
  function medioSelect(sel) {
    return '<select class="in" name="medio" data-medio>' + Object.keys(CM.MEDIOS).map(function (k) { return opt(k, CM.MEDIOS[k], k === sel); }).join('') + opt('mixto', 'Mixto (varios medios)', sel === 'mixto') + '</select>';
  }
  function mixtoHtml(pays) {
    var val = {}; (pays || []).forEach(function (x) { val[x.m] = String(x.a / 100).replace('.', ','); });
    return '<div class="card flat" data-mixto' + (pays && pays.length > 1 ? '' : ' hidden') + '><b>Pago mixto</b><p class="hint" style="margin:4px 0 8px">Cargá cuánto entró por cada medio. La suma tiene que dar exactamente el importe de la donación.</p><div class="f f2">' +
      Object.keys(CM.MEDIOS).map(function (k) { return fl(CM.MEDIOS[k], '<input class="in num" name="mx_' + k + '" inputmode="decimal" placeholder="0"' + (val[k] ? ' value="' + esc(val[k]) + '"' : '') + '>'); }).join('') + '</div><p class="hint" data-mxsum aria-live="polite"></p></div>';
  }
  CM.leerMixto = function (f, total) {
    var pays = [], suma = 0, bad = '';
    Object.keys(CM.MEDIOS).forEach(function (k) {
      var inp = f.elements['mx_' + k]; if (!inp || !inp.value.trim()) return;
      var v = CM.parseMonto(inp.value); if (isNaN(v) || v < 0) { bad = 'mx_' + k; return; }
      if (v > 0) { pays.push({ m: k, a: v }); suma += v; }
    });
    if (bad) return { err: 'Revisá los importes del pago mixto.', campo: bad };
    if (pays.length < 2) return { err: 'Un pago mixto necesita al menos dos medios con importe.', campo: 'mx_efectivo' };
    if (suma !== total) return { err: 'La suma de los medios (' + CM.fmtMoney(suma) + ') no da el importe de la donación (' + CM.fmtMoney(total) + '): ' + (suma < total ? 'faltan ' + CM.fmtMoney(total - suma) : 'sobran ' + CM.fmtMoney(suma - total)) + '.', campo: 'mx_efectivo' };
    return { pays: pays };
  };
  function mixtoSuma(f) {
    var box = f.querySelector('[data-mxsum]'); if (!box) return;
    var tot = CM.parseMonto((f.elements.aporte || f.elements.importe || {}).value || ''), s = 0;
    Object.keys(CM.MEDIOS).forEach(function (k) { var i = f.elements['mx_' + k]; if (i && i.value.trim()) { var v = CM.parseMonto(i.value); if (!isNaN(v)) s += v; } });
    box.textContent = 'Suma: ' + CM.fmtMoney(s) + (isNaN(tot) || !tot ? '' : (s === tot ? ' · cierra con el importe.' : s < tot ? ' · faltan ' + CM.fmtMoney(tot - s) + '.' : ' · sobran ' + CM.fmtMoney(s - tot) + '.'));
  }
  document.addEventListener('change', function (ev) {
    var t = ev.target; if (!t || !t.hasAttribute || !t.hasAttribute('data-medio') || !t.form) return;
    var b = t.form.querySelector('[data-mixto]'); if (b) { b.hidden = t.value !== 'mixto'; mixtoSuma(t.form); }
  });
  document.addEventListener('input', function (ev) {
    var t = ev.target; if (!t || !t.form || !t.form.querySelector('[data-mixto]')) return;
    if (/^mx_/.test(t.name) || t.name === 'aporte' || t.name === 'importe') mixtoSuma(t.form);
  });

  /* ---------- dispensar ---------- */
  CM.acts.dispensar = function (t) { modalDispensar(t.getAttribute('data-dni') || ''); };
  /* Origen de cultivo (4.28.1): sale solo del lote elegido (el lote guarda su ciclo). No se elige a mano en la dispensación. */
  function cicloTxt(cu) { var c = CM.cultivo ? CM.cultivo(cu) : null; return c ? c.nombre + ' · ' + c.id : cu; }
  CM.cicloTxt = cicloTxt;
  function gruposLotes() {
    var lotes = CM.lotesVivos(), grupos = '';
    Object.keys(CM.PRODUCTOS).forEach(function (k) {
      var ls = lotes.filter(function (l) { return l.prod === k; });
      if (!ls.length) return;
      grupos += '<optgroup label="' + esc(CM.PRODUCTOS[k].n) + '">' + ls.map(function (l) { var s = CM.stockLote(l.id); return opt(l.id, l.nombre + ' · ' + l.id + ' · quedan ' + cantTxt(s, l.unidad), false, s <= 0); }).join('') + '</optgroup>';
    });
    return grupos;
  }
  /* un renglón por producto: k = '' (el primero, mantiene los nombres de siempre) o '_2', '_3'… */
  function filaDs(k, n) {
    var p1 = !k;
    return '<div class="ds-row" data-dsr="' + k + '" role="group" aria-label="Producto ' + n + '">' +
      '<div class="row sp ds-row-h"><b>Producto ' + n + '</b>' + (p1 ? '' : '<button type="button" class="btn sm" data-act="ds-quitar" data-k="' + k + '" aria-label="Quitar el producto ' + n + '">Quitar</button>') + '</div>' +
      fl('Preparado y lote *', '<select class="in" ' + (p1 ? 'id="dsLote" ' : '') + 'name="lote' + k + '" data-ds-lote><option value="">Elegí un preparado…</option>' + gruposLotes() + '</select>') +
      '<p ' + (p1 ? 'id="dsCu" ' : '') + 'data-ds-cu class="hint" aria-live="polite" style="margin:-4px 0 0"></p>' +
      '<div class="f f2">' + flr('Cantidad entregada * <span ' + (p1 ? 'id="dsUni" ' : '') + 'data-ds-uni style="color:var(--ac)"></span>', '<input class="in num" name="cant' + k + '" inputmode="decimal" placeholder="0"><span ' + (p1 ? 'id="dsDisp" ' : '') + 'data-ds-disp class="hint"></span>') + '<div></div></div>' +
      CM.aporteFilaHtml(k) + '</div>';
  }
  CM.acts['ds-agregar'] = function () {
    var f = document.getElementById('fDS'); if (!f) return;
    var ks = CM.dsFilas(f), n = 2; while (ks.indexOf('_' + n) >= 0) n++;
    if (ks.length >= 8) return CM.toast('Hasta 8 productos por dispensación.', true);
    var box = f.querySelector('#dsFilas'); box.insertAdjacentHTML('beforeend', filaDs('_' + n, ks.length + 1));
    renumerar(f); CM.apcRecalc(f); var s = f.elements['lote_' + n]; if (s) s.focus();
  };
  CM.acts['ds-quitar'] = function (t) {
    var f = document.getElementById('fDS'), r = f && f.querySelector('[data-dsr="' + t.getAttribute('data-k') + '"]'); if (!r) return;
    var k = t.getAttribute('data-k'); if (f._apc) delete f._apc.descMan[k];
    r.remove(); renumerar(f); CM.apcRecalc(f);
  };
  function renumerar(f) { Array.prototype.forEach.call(f.querySelectorAll('[data-dsr]'), function (r, i) { var b = r.querySelector('.ds-row-h b'); if (b) b.textContent = 'Producto ' + (i + 1); r.setAttribute('aria-label', 'Producto ' + (i + 1)); }); f.classList.toggle('ds-varios', f.querySelectorAll('[data-dsr]').length > 1); }
  function modalDispensar(dni) {
    var p = dni ? CM.paciente(dni) : null;
    CM.modal.open({
      title: 'Confirmar dispensa', wide: true,
      body: '<form id="fDS" data-form="dispensar" class="f" autocomplete="off" novalidate>' +
        (p ? '<input type="hidden" name="dni" value="' + esc(dni) + '"><div class="card flat"><b>' + esc(p.nombre) + '</b> · ' + esc(CM.idTxt(p)) + ' ' + repPill(CM.estadoRep(p.reprocann)) + '</div>' :
          fl('Paciente * (nombre, legajo, DNI, CUIT o CUIL)', '<input class="in" id="dsDni" name="dni" autocomplete="off" placeholder="Escribí nombre, legajo o documento"><span id="dsPac" class="hint" aria-live="polite"></span>')) +
        '<div id="dsAvisos" aria-live="polite"></div>' +
        '<div id="dsFilas">' + filaDs('', 1) + '</div>' +
        '<div class="row" style="margin:-4px 0 4px"><button type="button" class="btn" data-act="ds-agregar">' + CM.icon('plus') + 'Agregar otro producto</button><span class="hint">Una misma dispensa puede llevar varios preparados o lotes.</span></div>' +
        fl('Indicación / posología', '<input class="in" name="indic" placeholder="Según indicación médica">') +
        flr('Observación<span id="dsObsReq"></span>', '<textarea class="in" name="obs" style="min-height:64px" placeholder="Obligatoria si el REPROCANN está en trámite, sin cargar o se supera el tope"></textarea>') +
        '<fieldset><legend>Donación voluntaria (opcional)</legend>' + CM.aporteCalcHtml() + '<div class="f f2">' +
        fl('Medio', medioSelect()) + '</div>' + mixtoHtml() + CM.cambioHtml() +
        (fcSim() ? '<label class="chk" style="margin-top:10px"><input type="checkbox" name="fc" checked><span>Emitir Factura C simulada si hay donación</span></label>' : '') + '</fieldset>' +
        '<p class="err" role="alert" data-err></p></form>',
      footer: '<button class="btn" type="button" data-act="modal-close">Cancelar</button><button class="btn pri" type="submit" form="fDS">Confirmar dispensación</button>'
    });
    if (p) mostrarAvisos(p);
    var fds = document.getElementById('fDS'); if (fds) CM.apcRecalc(fds);
  }
  function actualizarLote() {
    Array.prototype.forEach.call(document.querySelectorAll('#fDS [data-dsr]'), function (row) {
      var sel = row.querySelector('[data-ds-lote]'); if (!sel) return;
      var l = CM.lote(sel.value), u = row.querySelector('[data-ds-uni]'), d = row.querySelector('[data-ds-disp]'), oc = row.querySelector('[data-ds-cu]');
      if (oc) oc.innerHTML = !l ? '' : l.cu ? 'Origen de cultivo: <b>' + esc(cicloTxt(l.cu)) + '</b>' + (l.genVar ? ' · genética <b>' + esc(l.genVar) + '</b>' : '') + ' (sale del lote).' : 'Este lote no tiene ciclo de cultivo asignado: la dispensación queda sin origen. Se asigna en Trazabilidad / Stock → «Ciclo de un lote».';
      if (!l) { u.textContent = ''; d.textContent = ''; return; }
      u.textContent = '(' + (l.unidad === 'g' ? 'gramos' : l.unidad === 'frasco' ? 'frascos' : 'unidades') + ')';
      d.textContent = 'Disponible: ' + cantTxt(CM.stockLote(l.id), l.unidad);
    });
  }
  CM.forms.dispensar = function (f) {
    if (f.dataset.busy) return;
    var e = f.elements, p = CM.resolverPac(e.dni.value), dni = p ? p.dni : '';
    if (!p) return fail(f, 'dni', 'Elegí un paciente: escribí su nombre, legajo, DNI, CUIT o CUIL. Si todavía no está registrado, creá su ficha (alcanza con nombre y teléfono).');
    var items = [], vistos = {}, ks = CM.dsFilas(f), varios = ks.length > 1;
    for (var ii = 0; ii < ks.length; ii++) {
      var k = ks[ii], pre = varios ? 'Producto ' + (ii + 1) + ': ' : '', l = CM.lote(e['lote' + k].value);
      if (!l) return fail(f, 'lote' + k, pre + 'Elegí el preparado y el lote.');
      if (vistos[l.id]) return fail(f, 'lote' + k, pre + 'ese lote ya está en otro renglón: sumá la cantidad en uno solo.');
      vistos[l.id] = 1;
      var cant = CM.parseCant(e['cant' + k].value);
      if (isNaN(cant) || cant <= 0) return fail(f, 'cant' + k, pre + 'Escribí una cantidad mayor que cero (hasta 2 decimales).');
      if (l.unidad !== 'g' && Math.round(cant) !== cant) return fail(f, 'cant' + k, pre + 'Los frascos y las unidades se entregan enteros.');
      var stock = CM.stockLote(l.id);
      if (cant > stock) return fail(f, 'cant' + k, pre + 'No alcanza el stock del lote: quedan ' + cantTxt(stock, l.unidad) + '.');
      var sugD = e['sug' + k] && e['sug' + k].value.trim() ? CM.parseMonto(e['sug' + k].value) : 0;
      if (isNaN(sugD) || sugD < 0) return fail(f, 'sug' + k, pre + 'El aporte sugerido no es un importe válido.');
      var descD = e['desc' + k] && e['desc' + k].value.trim() ? CM.parseMonto(e['desc' + k].value) : 0;
      if (isNaN(descD) || descD < 0) return fail(f, 'desc' + k, pre + 'El descuento no es un importe válido.');
      var psel = e['promo' + k] ? e['promo' + k].value : '', pc = CM.calcAporte(sugD, cant, l, psel);
      items.push({ l: l, cant: cant, sug: sugD, desc: descD, promo: descD > 0 ? (pc.promo && pc.desc === descD ? pc.promo : { id: pc.promo ? pc.promo.id : '', nombre: (pc.promo ? pc.promo.nombre + ' (ajustado a mano)' : 'Descuento manual') }) : null });
    }
    var reglas = CM.reglasDispensar(p);
    if (reglas.bloquea) return fail(f, '', 'No se puede dispensar: ' + reglas.msgs.filter(function (m) { return m.t === 'bad'; }).map(function (m) { return m.m; }).join(' '));
    var obs = e.obs.value.trim(), pideObs = reglas.pideObs, tope = CM.db.cfg.topeMensualG;
    var gramos = items.reduce(function (a, it) { return a + (it.l.unidad === 'g' ? it.cant : 0); }, 0);
    if (gramos && tope && CM.gramosMes(dni, CM.mesActual()) + gramos > tope) {
      pideObs = true;
      if (!obs) return fail(f, 'obs', 'Se supera el tope mensual de ' + tope + ' g del paciente: explicá el motivo en la observación.');
    }
    if (pideObs && !obs) return fail(f, 'obs', 'Falta la observación (obligatoria por el estado del REPROCANN).');
    var aporte = 0;
    if (e.aporte.value.trim()) { aporte = CM.parseMonto(e.aporte.value); if (isNaN(aporte) || aporte < 0) return fail(f, 'aporte', 'La donación no es un importe válido (ej.: 15.000 o 15000,50).'); }
    var mix = null;
    if (aporte > 0 && e.medio.value === 'mixto') { mix = CM.leerMixto(f, aporte); if (mix.err) return fail(f, mix.campo, mix.err); }
    var cb = { recibido: 0, cambio: 0, cmMedio: '' };
    if (aporte > 0) { cb = CM.leerCambio(f, aporte, e.medio.value, mix && mix.pays); if (cb.err) return fail(f, cb.campo, cb.err); }
    f.dataset.busy = '1';
    var h = CM.hoy(), ids = [], ts = new Date().toISOString();
    items.forEach(function (it) {
      var id = CM.nextId('D'), l = it.l; ids.push(id);
      CM.db.disp.push({ id: id, fecha: h, ts: ts, dni: dni, lote: l.id, prod: l.prod, nombre: l.nombre, quim: l.quim, unidad: l.unidad, cant: it.cant, indic: e.indic.value.trim(), obs: obs, user: CM.db.cfg.operador, aporte: '', anulada: null, cu: l.cu || '', gen: l.gen || '', genVar: l.genVar || '', tipoSeg: 'dispensación' });
      CM.addMov(l.id, 'dispensacion', -it.cant, id, '');
    });
    var nuevos = CM.db.disp.slice(-ids.length);
    if (varios) nuevos.forEach(function (d) { d.grupo = ids[0]; });
    var ap = null, comp = null;
    if (aporte > 0) {
      ap = { id: CM.nextId('A'), fecha: h, ts: new Date().toISOString(), dni: dni, disp: ids[0], cent: aporte, medio: e.medio.value, concepto: 'Donación voluntaria', obs: '', user: CM.db.cfg.operador, estado: 'registrado', comp: '' };
      if (varios) ap.disps = ids.slice();
      if (mix) ap.pays = mix.pays;
      var conSug = items.filter(function (it) { return it.sug > 0; });
      if (!varios && conSug.length) { var cc = CM.calcAporte(items[0].sug, items[0].cant, items[0].l, '-'); ap.calc = { sug: items[0].sug, cant: items[0].cant, sub: cc.sub, libres: items[0].promo && CM.calcAporte(items[0].sug, items[0].cant, items[0].l, items[0].promo.id).desc === items[0].desc ? CM.calcAporte(items[0].sug, items[0].cant, items[0].l, items[0].promo.id).libres : 0, desc: items[0].desc, promo: items[0].promo }; }
      if (varios && conSug.length) ap.calcs = conSug.map(function (it) { var c2 = CM.calcAporte(it.sug, it.cant, it.l, '-'), c3 = it.promo ? CM.calcAporte(it.sug, it.cant, it.l, it.promo.id) : null; return { lote: it.l.id, nombre: it.l.nombre, sug: it.sug, cant: it.cant, sub: c2.sub, libres: c3 && c3.desc === it.desc ? c3.libres : 0, desc: it.desc, promo: it.promo }; });
      if (cb.cambio > 0) { ap.recibido = cb.recibido; ap.cambio = cb.cambio; ap.cmMedio = cb.cmMedio; }
      CM.db.aportes.push(ap); nuevos.forEach(function (d) { d.aporte = ap.id; });
      CM.audit('Donación voluntaria', ap.id + ' · Legajo ' + CM.legDe(dni) + ' · ' + CM.fmtMoney(aporte) + ' · ' + CM.medioTxt(ap) + (varios ? ' · ' + ids.length + ' productos' : '') + (ap.calc || ap.calcs || ap.cambio ? ' · ' + CM.aporteDetalle(ap) : ''));
      if (e.fc && e.fc.checked) { comp = CM.emitirFacturaC(ap); CM.audit('Factura C simulada', comp.pv + '-' + comp.nro + ' · ' + ap.id); }
    }
    nuevos.forEach(function (d) { CM.audit('Dispensación', d.id + ' · Legajo ' + CM.legDe(dni) + (d.cu ? ' · ciclo ' + d.cu : '') + ' · ' + d.nombre + ' · ' + cantTxt(d.cant, d.unidad) + (varios ? ' · dispensa ' + ids[0] + ' (' + ids.length + ' productos)' : '') + (obs ? ' · obs: ' + obs : '')); });
    CM.save(); CM.modal.close(true); render();
    if (ap && CM.cajonTrasDonacion) CM.cajonTrasDonacion(ap);
    exitoDispensacion(ids, comp);
  };
  function exitoDispensacion(ids, comp) {
    ids = [].concat(ids);
    var ds = ids.map(function (id) { return CM.db.disp.filter(function (x) { return x.id === id; })[0]; }).filter(Boolean), d = ds[0];
    var a = d.aporte ? CM.db.aportes.filter(function (x) { return x.id === d.aporte; })[0] : null;
    CM.modal.open({
      title: ds.length > 1 ? 'Dispensación registrada (' + ds.length + ' productos)' : 'Dispensación registrada',
      body: '<div class="note ok">' + (ds.length > 1 ? esc(nombreCorto(nombreDe(d.dni))) + ':<ul style="margin:6px 0 0;padding-left:18px">' + ds.map(function (x) { return '<li><b>' + esc(x.id) + '</b> · ' + esc(x.nombre) + ' · ' + esc(cantTxt(x.cant, x.unidad)) + '</li>'; }).join('') + '</ul>El stock de cada lote ya se descontó.' :
        '<b>' + esc(d.id) + '</b> · ' + esc(nombreCorto(nombreDe(d.dni))) + ' · ' + esc(d.nombre) + ' · ' + esc(cantTxt(d.cant, d.unidad)) + '. El stock del lote ya se descontó.') + '</div>' +
        (a ? '<div class="note info">Donación ' + esc(a.id) + ': <b>' + esc(CM.fmtMoney(a.cent)) + '</b> · ' + esc(CM.medioTxt(a)) + (CM.aporteDetalle(a) ? '<br><small>' + esc(CM.aporteDetalle(a)) + '</small>' : '') + '</div>' + (a.cambio > 0 ? '<div class="note warn cambio-ok" role="status"><b>Entregá ' + esc(CM.fmtMoney(a.cambio)) + ' de cambio en efectivo.</b> Queda registrado en la caja como «Cambio entregado».</div>' : '') : '') +
        (comp ? '<div class="note info">Se emitió la Factura C simulada ' + esc(comp.pv + '-' + comp.nro) + '.</div>' : '') +
        '<div class="row">' + ds.map(function (x) { return '<button class="btn' + (x === d ? ' pri' : '') + '" data-act="etiqueta" data-id="' + esc(x.id) + '">' + CM.icon('qr') + (ds.length > 1 ? 'Etiqueta ' + esc(x.nombre) : 'Imprimir etiqueta con QR') + '</button>'; }).join('') + '<button class="btn" data-act="disp-ticket" data-ids="' + esc(ids.join(',')) + '">🧾 Imprimir ticket (opcional)</button>' + (comp ? '<button class="btn" data-act="ver-comp" data-id="' + esc(comp.id) + '">' + CM.icon('doc') + 'Ver Factura C</button>' : '') + '<a class="btn" href="#/paciente/' + esc(d.dni) + '" data-act="modal-close">Ir a la ficha</a></div>',
      footer: '<button class="btn" data-act="modal-close">Cerrar</button>'
    });
  }
  CM.acts['anular-disp'] = function (t) {
    var id = t.getAttribute('data-id');
    CM.modal.open({
      title: 'Anular dispensación ' + id,
      body: '<form id="fAN" data-form="anular" class="f" novalidate><input type="hidden" name="id" value="' + esc(id) + '"><p style="margin:0">La dispensación no se borra: queda marcada como anulada y el lote recupera la cantidad con un movimiento de anulación.</p>' + fl('Motivo de la anulación *', '<textarea class="in" name="motivo"></textarea>') + '<p class="err" role="alert" data-err></p></form>',
      footer: '<button class="btn" type="button" data-act="modal-close">Volver</button><button class="btn bad" type="submit" form="fAN">Anular dispensación</button>'
    });
  };
  CM.forms.anular = function (f) {
    var id = f.elements.id.value, motivo = f.elements.motivo.value.trim();
    var d = CM.db.disp.filter(function (x) { return x.id === id; })[0];
    if (!d || d.anulada) return;
    if (motivo.length < 5) return fail(f, 'motivo', 'Escribí el motivo (mínimo 5 letras).');
    d.anulada = { ts: new Date().toISOString(), motivo: motivo, user: CM.db.cfg.operador };
    if (!d.mig) CM.addMov(d.lote, 'anulacion', d.cant, id, motivo);   // las migradas de AppSheet no descontaron stock
    CM.audit('Anulación de dispensación', id + ' · ' + motivo);
    CM.save(); CM.modal.close(true); render(); CM.toast(d.mig ? 'Dispensación anulada (era del historial de AppSheet: no mueve stock).' : 'Dispensación anulada. El lote recuperó la cantidad.');
  };

  /* ---------- etiqueta con QR al formulario de seguimiento ---------- */
  CM.acts.etiqueta = function (t) {
    var id = t.getAttribute('data-id'), d = CM.db.disp.filter(function (x) { return x.id === id; })[0]; if (!d) return;
    var html = etiquetaHTML(d);
    CM.modal.open({
      title: 'Etiqueta de dispensación ' + id,
      body: html + '<p class="hint" style="margin:0">El QR abre el formulario de Seguimiento médico. La etiqueta no lleva el nombre del paciente: sólo el N.º de dispensación para la trazabilidad.</p>',
      footer: '<button class="btn" data-act="modal-close">Cerrar</button><button class="btn pri" data-act="etiqueta-print" data-id="' + esc(id) + '">' + CM.icon('print') + 'Imprimir</button>'
    });
  };
  CM.acts['etiqueta-print'] = function (t) {
    var d = CM.db.disp.filter(function (x) { return x.id === t.getAttribute('data-id'); })[0]; if (d) CM.imprimir(etiquetaHTML(d));
  };
  CM.etiquetaHTML = function (d) { return etiquetaHTML(d); };
  function etiquetaHTML(d) {
    var peso = d.unidad === 'g' ? 'Peso neto: ' + CM.fmtNum(d.cant) + ' g' : 'Cantidad: ' + cantTxt(d.cant, d.unidad);
    return '<div class="doc" style="padding:0;max-width:362px;background:none"><div class="label" style="background:#fff;color:#111"><div class="darkband"><img src="assets/logo.png" alt="Cannabismatica Investigación y Desarrollo"></div>' +
      '<div class="gen">' + esc(d.nombre) + '</div><div class="row2"><span>' + esc(peso) + '</span><span>' + esc(d.quim) + '</span></div>' +
      '<div class="row2" style="font-size:12px;color:#444"><span>Lote ' + esc(d.lote) + '</span><span>N.º ' + esc(d.id) + ' · ' + CM.fmtFecha(d.fecha) + '</span></div>' +
      '<div class="qr">' + CM.qrSvg(CM.db.ong.urlSeguimiento) + '<p><b>Formulario Seguimiento Médico</b><br>Cannabismatica I+D<br><br>Ley 27.350<br>Reprocann</p></div></div></div>';
  }

  /* ---------- aportes y Factura C ---------- */
  CM.acts.aporte = function (t) { modalDonacion(t.getAttribute('data-dni') || ''); };
  function modalDonacion(dni) {
    var p = dni ? CM.paciente(dni) : null;
    CM.modal.open({
      title: 'Registrar donación voluntaria',
      body: '<form id="fAP" data-form="aporte" class="f" autocomplete="off" novalidate>' +
        (p ? '<input type="hidden" name="dni" value="' + esc(dni) + '"><div class="card flat"><b>' + esc(p.nombre) + '</b> · ' + esc(CM.idTxt(p)) + '</div>' : fl('Paciente (opcional: nombre, legajo, DNI, CUIT o CUIL)', '<input class="in" id="apDni" name="dni" autocomplete="off" placeholder="Dejalo vacío si no está identificado"><span id="apPac" class="hint" aria-live="polite"></span>') +
          '<div id="apDonante" class="card flat"><b>Donante (opcional)</b><p class="hint" style="margin:4px 0 8px">Si no cargás nada, se registra como consumidor final. El documento no es obligatorio.</p>' + fl('Nombre del donante', '<input class="in" name="dnom" autocomplete="off">') + CM.docCampos(null) + '</div>') +
        '<div class="f f2">' + fl('Concepto', '<select class="in" name="concepto">' + CM.CONCEPTOS.map(function (c) { return opt(c, c); }).join('') + '</select>') +
        fl('Medio', medioSelect()) + '</div>' +
        fl('Importe de la donación (en pesos) *', '<input class="in num" name="importe" inputmode="decimal" placeholder="0" style="font-size:20px">') + mixtoHtml() + CM.cambioHtml() +
        fl('Observación', '<input class="in" name="obs" placeholder="Opcional">') +
        (fcSim() ? '<label class="chk"><input type="checkbox" name="fc" checked><span>Emitir Factura C simulada ahora</span></label>' : '') + '<p class="err" role="alert" data-err></p></form>',
      footer: '<button class="btn" type="button" data-act="modal-close">Cancelar</button><button class="btn pri" type="submit" form="fAP">Registrar donación</button>'
    });
  }
  CM.forms.aporte = function (f) {
    if (f.dataset.busy) return;
    var e = f.elements, q = e.dni.value.trim(), p = q ? CM.resolverPac(q) : null;
    if (q && !p) {
      var m = CM.buscarPacs(q);
      if (m.length > 1) return fail(f, 'dni', 'Hay varios pacientes con ese dato: escribí el legajo o el documento completo.');
      /* texto sin coincidencia: si no hay paciente se toma como donante sin identificar (no se bloquea) */
    }
    var cent = CM.parseMonto(e.importe.value);
    if (isNaN(cent) || cent <= 0) return fail(f, 'importe', 'Escribí un importe mayor que cero (ej.: 15.000 o 15000,50).');
    var rec = null;
    if (!p) {
      var vd = CM.validarDoc(e.tdoc ? e.tdoc.value : '', e.ndoc ? e.ndoc.value : '');
      if (!vd.ok) return fail(f, 'ndoc', vd.err);
      rec = { nombre: e.dnom ? e.dnom.value.trim().replace(/\s+/g, ' ') : '', doc: vd.doc };
      var um = CM.umbralDoc();
      if (e.fc && e.fc.checked && um && cent >= um && !rec.doc) return fail(f, 'ndoc', 'Para este importe se pide identificar al receptor de la Factura C (documento, CUIT o CUIL). El tope lo define la ONG en Ajustes [VERIFICAR en arca.gob.ar]. También podés registrar la donación sin Factura C.');
    }
    var mixA = null;
    if (e.medio.value === 'mixto') { mixA = CM.leerMixto(f, cent); if (mixA.err) return fail(f, mixA.campo, mixA.err); }
    var cbA = CM.leerCambio(f, cent, e.medio.value, mixA && mixA.pays); if (cbA.err) return fail(f, cbA.campo, cbA.err);
    f.dataset.busy = '1';
    var dni = p ? p.dni : '';
    var a = { id: CM.nextId('A'), fecha: CM.hoy(), ts: new Date().toISOString(), dni: dni, rec: rec, disp: '', cent: cent, medio: e.medio.value, concepto: e.concepto.value, obs: e.obs.value.trim(), user: CM.db.cfg.operador, estado: 'registrado', comp: '' };
    if (mixA) a.pays = mixA.pays;
    if (cbA.cambio > 0) { a.recibido = cbA.recibido; a.cambio = cbA.cambio; a.cmMedio = cbA.cmMedio; }
    CM.db.aportes.push(a); CM.audit('Donación voluntaria', a.id + ' · ' + (p ? 'Legajo ' + CM.legDe(dni) : 'donante ' + (rec.doc ? CM.fmtDoc(rec.doc) : 'sin documento')) + ' · ' + CM.fmtMoney(cent) + ' · ' + a.concepto + ' · ' + CM.medioTxt(a));
    var c = null;
    if (e.fc && e.fc.checked) { c = CM.emitirFacturaC(a); CM.audit('Factura C simulada', c.pv + '-' + c.nro + ' · ' + a.id); }
    CM.save(); CM.modal.close(true); render();
    if (c) verComprobante(c.id); else CM.toast('Donación registrada.');
    if (CM.cajonTrasDonacion) CM.cajonTrasDonacion(a);
    if (a.cambio > 0) CM.toast('Entregá ' + CM.fmtMoney(a.cambio) + ' de cambio en efectivo (queda registrado en la caja).');
  };
  /* Monto (en centavos) desde el cual la ONG exige identificar al receptor; vacío = nunca se exige. */
  CM.umbralDoc = function () { var v = CM.db.ong && CM.db.ong.umbralDoc; return v > 0 ? v : 0; };
  CM.acts['emitir-fc'] = function (t) {
    var a = CM.db.aportes.filter(function (x) { return x.id === t.getAttribute('data-id'); })[0];
    if (!a || a.comp || a.estado !== 'registrado') return;
    var c = CM.emitirFacturaC(a); CM.audit('Factura C simulada', c.pv + '-' + c.nro + ' · ' + a.id); CM.save(); render(); verComprobante(c.id);
  };
  CM.acts['ver-comp'] = function (t) { verComprobante(t.getAttribute('data-id')); };
  function docComp(c) {
    var o = CM.db.ong, q = quienDe(c), nc = c.tipo === 'NCC', dc = c.rec && c.rec.doc ? c.rec.doc : (q.pac ? CM.docPac(q.pac) : null);
    return '<div class="doc"><div class="demo">COMPROBANTE SIMULADO · SIN VALIDEZ FISCAL · NO ENVIADO A ARCA</div>' +
      '<div class="hd"><div><h1 style="font-size:17px">' + esc(o.nombre) + '</h1><div>' + esc(o.domicilio) + '</div><div>Condición frente al IVA: ' + esc(o.condicionIva) + '</div></div>' +
      '<div class="letra">C<small>COD. ' + (nc ? '013' : '011') + '</small></div>' +
      '<div><h1>' + (nc ? 'NOTA DE CRÉDITO' : 'FACTURA') + '</h1><div>Punto de emisión: <b>' + esc(c.pv) + '</b> · N.º: <b>' + esc(c.nro) + '</b></div><div>Fecha de emisión: <b>' + CM.fmtFecha(c.fecha) + '</b></div><div>CUIT: ' + (o.cuit ? esc(o.cuit) : '<i>[a completar en Ajustes]</i>') + '</div></div></div>' +
      '<div style="border:1px solid #111;border-top:0;padding:10px 12px"><b>Receptor:</b> ' + esc(nombreCorto(q.nom)) + ' · ' + (dc ? esc(CM.fmtDoc(dc)) : 'Sin documento') + ' · Condición frente al IVA: ' + (dc && dc.tipo === 'CUIT' ? 'a confirmar con el receptor [VERIFICAR]' : 'Consumidor final') + '</div>' +
      '<table style="margin-top:12px"><thead><tr><th>Concepto</th><th style="width:130px;text-align:right">Importe</th></tr></thead><tbody><tr><td>' + esc(c.concepto) + '</td><td style="text-align:right">' + esc(CM.fmtMoney(c.cent)) + '</td></tr></tbody></table>' +
      '<div class="tot">Importe total: ' + esc(CM.fmtMoney(c.cent)) + '</div>' +
      '<div class="ft">CAE simulado N.º ' + esc(c.cae) + ' · Vto.: ' + CM.fmtFecha(c.caeVto) + '<br>Comprobante generado por el Sistema VB ONG (facturación electrónica real pendiente de configuración). Para emitir con CAE real se requiere el certificado digital de la ONG y la conexión con los servicios de ARCA [VERIFICAR].<br>Donación voluntaria registrado por ' + esc(CM.db.cfg.operador) + '.</div></div>';
  }
  function verComprobante(id) {
    var c = CM.comp(id); if (!c) return;
    CM.modal.open({
      title: (c.tipo === 'FC' ? 'Factura C ' : 'Nota de crédito C ') + c.pv + '-' + c.nro, wide: true,
      body: '<div style="background:#fff;border-radius:12px;overflow:auto">' + docComp(c) + '</div>' + (c.anulado ? '<div class="note bad">Esta Factura C fue anulada con una nota de crédito C.</div>' : ''),
      footer: '<button class="btn" data-act="modal-close">Cerrar</button>' + (c.tipo === 'FC' && !c.anulado ? '<button class="btn bad" data-act="nc" data-id="' + esc(c.id) + '">Anular con nota de crédito C</button>' : '') + '<button class="btn pri" data-act="print-comp" data-id="' + esc(c.id) + '">' + CM.icon('print') + 'Imprimir / guardar PDF</button>'
    });
  }
  CM.acts['print-comp'] = function (t) { var c = CM.comp(t.getAttribute('data-id')); if (c) CM.imprimir(docComp(c)); };
  CM.acts.nc = function (t) {
    var id = t.getAttribute('data-id');
    CM.modal.open({
      title: 'Anular Factura C con nota de crédito C',
      body: '<form id="fNC" data-form="nc" class="f" novalidate><input type="hidden" name="id" value="' + esc(id) + '"><p style="margin:0">Un comprobante emitido no se edita: se anula con una nota de crédito (simulada) por el mismo importe.</p>' + fl('Motivo *', '<input class="in" name="motivo">') + '<p class="err" role="alert" data-err></p></form>',
      footer: '<button class="btn" type="button" data-act="modal-close">Volver</button><button class="btn bad" type="submit" form="fNC">Emitir nota de crédito C</button>'
    });
  };
  CM.forms.nc = function (f) {
    var c = CM.comp(f.elements.id.value), motivo = f.elements.motivo.value.trim();
    if (!c || c.anulado) return;
    if (motivo.length < 4) return fail(f, 'motivo', 'Escribí el motivo.');
    var n = CM.emitirNotaCreditoC(c, motivo);
    CM.audit('Nota de crédito C simulada', n.pv + '-' + n.nro + ' anula ' + c.pv + '-' + c.nro + ' · ' + motivo);
    CM.save(); CM.modal.close(true); render(); verComprobante(n.id);
  };

  /* ---------- seguimiento médico (formulario de Google) ---------- */
  var SEG = {
    objetivos: ['Uso Adulto y Responsable', 'Disminución de Riesgos y Daños asociado al consumo de Cannabis', 'Disminución de Riesgos y Daños asociado al consumo de Otras Sustancias (Tabaco, Alcohol, Estupefacientes, Drogas Peligrosas)', 'Ansiedad', 'Alzheimer', 'Anorexia - Caquexia', 'Artritis', 'Artrosis', 'Atralgia', 'Asma', 'Asperger', 'Ataxia', 'Condicion Espectro Autista', 'Convulsiones', 'Cuidados paliativos / Fin de la vida', 'Depresion', 'Dermatitis atopica / eccema atopico', 'Dolor Cronico', 'Dolor Articular', 'Enfermedad de Crohn', 'Epilepsia', 'Esclerosis Multiple', 'Esclerosis Tuberosa', 'Estres', 'Estres Post Traumatico', 'Esquizofrenia', 'Fibromialgia', 'Hernia Lumar', 'Inflamacion', 'Insomnio', 'Lupus', 'Migraña', 'Mialgia', 'Neuralgia', 'Neuralgia del Trigemino', 'Neurofibromatosis tipo 1', 'Neuropatia Diabetica', 'Paralisis Cerebral', 'Parkinson', 'Psoriasis', 'Quemaduras', 'Quimioterapia', 'Retraso Madurativo', 'Sd Tourette', 'Temblor Escencial', 'Tercera Edad', 'Trastorno del Sueño', 'Vitiligo'],
    vias: ['Inhalatoria Combustion', 'Inhalatoria Vaporizacion', 'Oral - Comida', 'Sublingual', 'Tópica (piel)', 'Otras vias (especificar)'],
    productos: ['Flores Secas', 'Aceite Sublingual', 'Comestible Oral', 'Crema Topica'],
    genetica: ['Aromito Q3 CBD', 'Tropicana Cookies (fenotipo cookies) Q1', 'Tropicana Old Cookies (fenotipo cookies, cosecha tardía alta en CBN) Q1+CBN', 'ZaZa Q1', '(BSOD74) Petroleum Q1', 'Fancy Q1', 'ChemoVar Q2'],
    quim: ['Quimitipo 1 (THC)', 'Quimitipo 2 (TCH = CBD)', 'Quimitipo 3 (CBD)', 'CBN (Cannabinol)', 'CBG'],
    mejoras: ['Disminución de Ansiedad', 'Disminucion Dolor', 'Disminución de Inflamacion', 'Mejora del Sueño', 'Mejora del Estado del Animo', 'Mejora de la Calidad de vida', 'Mejora en el Apetito - Digestion', 'Mejora de Movilidad y Actividades'],
    efectos: ['No siento efectos adversos', 'Ansiedad', 'Disminución de la voluntad y energia', 'Depresion', 'Palpitaciones', 'Dolor de Pecho - Torax', 'Mareos', 'Nauseas y Vomitos', 'Sequedad Bucal', 'Somnolencia - Sueño Diurno', 'Vertigo', 'Paranoia'],
    habitos: ['Si, Dieta / Nutrición', 'Si, Actividad Fisica', 'Si, Recreación', 'Si, Estudio / Trabajo / Deberes / Obligaciones', 'No tengo necesidad de realizar - mejorar algunas de las actividades anteriores.']
  };
  function chks(name, arr) {
    return '<div class="chks">' + arr.map(function (v) { return '<label class="chk"><input type="checkbox" name="' + name + '" value="' + esc(v) + '"><span>' + esc(v) + '</span></label>'; }).join('') + '</div>';
  }
  function yn(name) { return '<select class="in" name="' + name + '" style="max-width:200px">' + opt('', 'Sin responder') + opt('Si', 'Sí') + opt('No', 'No') + '</select>'; }
  CM.acts.seguimiento = function (t) {
    var dni = t.getAttribute('data-dni'), p = CM.paciente(dni); if (!p) return;
    CM.modal.open({
      title: 'Seguimiento médico continuo', wide: true,
      body: '<form id="fSG" data-form="seg" class="f" autocomplete="off" novalidate><input type="hidden" name="dni" value="' + esc(dni) + '">' +
        '<div class="note info">Formulario de seguimiento terapéutico mensual. Los datos se emplean únicamente con fines médico-científicos, resguardando la identidad del paciente. Paciente: <b>' + esc(nombreCorto(p.nombre)) + '</b> · DNI ' + esc(dni) + '.</div>' +
        '<fieldset><legend>Síntoma o patología a mejorar · objetivo terapéutico</legend>' + chks('objetivos', SEG.objetivos) + fl('Otro (aclarar sintomatología)', '<input class="in" name="otro">') + '</fieldset>' +
        '<fieldset><legend>Vías de administración</legend>' + chks('vias', SEG.vias) + '</fieldset>' +
        '<fieldset><legend>Productos indicados</legend>' + chks('productos', SEG.productos) + '</fieldset>' +
        fl('Flor seca terapéutica: genética que mejor lo acompañó durante el mes', '<select class="in" name="genetica">' + opt('', 'Sin responder') + SEG.genetica.map(function (v) { return opt(v, v); }).join('') + '</select>') +
        '<fieldset><legend>¿Sabe qué quimiotipo está consumiendo?</legend>' + chks('quim', SEG.quim) + '</fieldset>' +
        '<fieldset><legend>¿Siente alguna de las siguientes mejoras?</legend>' + chks('mejoras', SEG.mejoras) + '</fieldset>' +
        '<fieldset><legend>¿Siente alguno de estos efectos no deseados?</legend>' + chks('efectos', SEG.efectos) + '</fieldset>' +
        '<div class="f f2">' + fl('¿Dejó de realizar alguna actividad desde el consumo?', yn('dejo')) + fl('¿Mejoró o comenzó una actividad nueva?', yn('nueva')) + '</div>' +
        fl('¿Qué tipo de actividad comenzó o mejoró?', '<input class="in" name="tipoAct">') +
        '<fieldset><legend>¿Reconoce la necesidad de mejorar hábitos y estilos de vida saludables?</legend>' + chks('habitos', SEG.habitos) + '</fieldset>' +
        fl('Algún comentario que quieras compartir', '<textarea class="in" name="comentario"></textarea>') + '<p class="err" role="alert" data-err></p></form>',
      footer: '<button class="btn" type="button" data-act="modal-close">Cancelar</button><button class="btn pri" type="submit" form="fSG">Guardar seguimiento</button>'
    });
  };
  CM.forms.seg = function (f) {
    var e = f.elements, dni = e.dni.value;
    function vals(n) { return $$('input[name=' + n + ']:checked', f).map(function (x) { return x.value; }); }
    var o = { id: CM.nextId('S'), dni: dni, fecha: CM.hoy(), objetivos: vals('objetivos'), otro: e.otro.value.trim(), vias: vals('vias'), productos: vals('productos'), genetica: e.genetica.value, quim: vals('quim'), mejoras: vals('mejoras'), efectos: vals('efectos'), dejo: e.dejo.value, nueva: e.nueva.value, tipoAct: e.tipoAct.value.trim(), habitos: vals('habitos'), comentario: e.comentario.value.trim() };
    if (!o.objetivos.length && !o.otro) return fail(f, '', 'Elegí al menos un síntoma u objetivo terapéutico (o completá “Otro”).');
    if (o.otro) o.objetivos.push('Otro: ' + o.otro);
    CM.db.seg.push(o); CM.audit('Seguimiento médico', 'Legajo ' + CM.legDe(dni)); CM.save(); CM.modal.close(true); render(); CM.toast('Seguimiento guardado.');
  };

  /* ---------- lotes y stock ---------- */
  CM.acts['lote-nuevo'] = function () {
    if (!CM.needLotes()) return;
    CM.modal.open({
      title: 'Nuevo lote de preparado',
      body: '<form id="fLN" data-form="lote" class="f" autocomplete="off" novalidate>' +
        fl('Tipo de preparado *', '<select class="in" name="prod">' + Object.keys(CM.PRODUCTOS).map(function (k) { return opt(k, CM.PRODUCTOS[k].n + ' (' + CM.PRODUCTOS[k].un + ')'); }).join('') + '</select>') +
        fl('Nombre / genética *', '<input class="in" name="nombre" placeholder="Ej.: Fancy Q1">') +
        '<div class="f f2">' + fl('Quimiotipo', '<input class="in" name="quim" placeholder="Q1, Q2, Q3…">') + fl('Cantidad que ingresa *', '<input class="in num" name="cant" inputmode="decimal" placeholder="0">') + '</div>' +
        '<div class="f f2">' + fl('Aviso de stock bajo desde', '<input class="in num" name="min" inputmode="decimal" placeholder="' + CM.db.cfg.stockBajoDefault + '">') +
        fl('Aporte sugerido por unidad (opcional)', '<input class="in num" name="sug" inputmode="decimal" placeholder="Si se deja vacío, toma el de la misma genética">') + '</div>' + cicloSelect('') +
        fl('Código de barras (opcional)', '<div class="row" style="flex-wrap:nowrap;gap:8px"><input class="in" name="codigo" inputmode="numeric" placeholder="Escaneá el código del envase o generá uno" autocomplete="off" style="flex:1"><button type="button" class="btn" data-act="lote-cod-gen">Generar</button></div>') + '<p class="err" role="alert" data-err></p></form>',
      footer: '<button class="btn" type="button" data-act="modal-close">Cancelar</button><button class="btn pri" type="submit" form="fLN">Crear lote</button>'
    });
  };
  function cicloSelect(v) {
    var cs = (CM.ciclosVivos ? CM.ciclosVivos() : CM.db.cultivos || []).slice().sort(function (a, b) { return (a.estado !== 'activo') - (b.estado !== 'activo') || String(b.inicio).localeCompare(String(a.inicio)); });
    if (!cs.length) return '<p class="hint">Todavía no hay ciclos de cultivo: el lote queda sin origen. Se puede asignar después.</p>';
    return fl('Ciclo de cultivo de origen', '<select class="in" name="cu"><option value="">Sin ciclo (se asigna después)</option>' + cs.map(function (c) { return opt(c.id, c.nombre + ' · ' + c.id + (c.estado !== 'activo' ? ' (cerrado)' : ''), c.id === v); }).join('') + '</select>') +
      '<p class="hint" style="margin:-4px 0 0">Las dispensaciones de este lote toman este origen solas.</p>';
  }
  CM.acts['lote-ciclo'] = function () {
    if (!CM.need('trazabilidad', 'edit')) return;
    CM.modal.open({
      title: 'Ciclo de cultivo de un lote',
      body: '<form id="fLC" data-form="lote-ciclo" class="f" autocomplete="off" novalidate>' +
        fl('Lote *', '<select class="in" name="lote"><option value="">Elegí un lote…</option>' + CM.lotesVivos().map(function (l) { return opt(l.id, l.nombre + ' · ' + l.id + (l.cu ? ' · ' + cicloTxt(l.cu) : ' · sin ciclo')); }).join('') + '</select>') +
        cicloSelect('') + fl('Motivo (obligatorio si el lote ya tenía ciclo)', '<input class="in" name="motivo" maxlength="120">') +
        '<p class="hint" style="margin:0">Cambia el origen de las <b>próximas</b> dispensaciones del lote. Las ya registradas conservan el origen con el que se hicieron.</p><p class="err" role="alert" data-err></p></form>',
      footer: '<button class="btn" type="button" data-act="modal-close">Cancelar</button><button class="btn pri" type="submit" form="fLC">Guardar</button>'
    });
  };
  CM.forms['lote-ciclo'] = function (f) {
    if (!CM.need('trazabilidad', 'edit')) return;
    var e = f.elements, l = CM.lote(e.lote.value); if (!l) return fail(f, 'lote', 'Elegí un lote.');
    var cu = e.cu ? e.cu.value : '';
    if (cu && !(CM.cultivo && CM.cultivo(cu))) return fail(f, 'cu', 'Elegí un ciclo válido.');
    if ((l.cu || '') === cu) return fail(f, 'cu', 'El lote ya tiene ese ciclo.');
    var mot = e.motivo.value.trim(); if (l.cu && mot.length < 4) return fail(f, 'motivo', 'Escribí el motivo del cambio.');
    (l.cuHist = l.cuHist || []).push({ ts: new Date().toISOString(), user: CM.db.cfg.operador, antes: l.cu || '', despues: cu, motivo: mot || 'Asignación inicial' });
    var antes = l.cu || ''; l.cu = cu;
    CM.audit('Lote: ciclo de cultivo', l.id + ' · ' + (antes ? cicloTxt(antes) : 'sin ciclo') + ' → ' + (cu ? cicloTxt(cu) : 'sin ciclo') + (mot ? ' · ' + mot : ''));
    CM.save(); CM.modal.close(true); render(); CM.toast('Ciclo del lote actualizado.');
  };
  CM.forms.lote = function (f) {
    if (!CM.needLotes()) return;
    var e = f.elements, nombre = e.nombre.value.trim(), cant = CM.parseCant(e.cant.value);
    if (nombre.length < 2) return fail(f, 'nombre', 'Escribí el nombre o genética.');
    if (isNaN(cant) || cant <= 0) return fail(f, 'cant', 'Cantidad inválida.');
    var min = e.min.value.trim() ? CM.parseCant(e.min.value) : CM.db.cfg.stockBajoDefault;
    if (isNaN(min)) return fail(f, 'min', 'Valor inválido.');
    var prod = e.prod.value, un = CM.PRODUCTOS[prod].unidad;
    if (un !== 'g' && Math.round(cant) !== cant) return fail(f, 'cant', 'Los frascos y las unidades son enteros.');
    var ab = CM.norm(nombre).replace(/[^a-z0-9]/g, '').slice(0, 3).toUpperCase() || 'LOT', id = 'L-' + yymm() + '-' + ab, n = 1;
    while (CM.lote(id)) { n++; id = 'L-' + yymm() + '-' + ab + n; }
    var cuL = e.cu ? e.cu.value : ''; if (cuL && !(CM.cultivo && CM.cultivo(cuL))) cuL = '';
    var sugL = e.sug && e.sug.value.trim() ? CM.parseMonto(e.sug.value) : CM.sugPorNombre(nombre);
    if (isNaN(sugL) || sugL < 0) return fail(f, 'sug', 'El aporte sugerido no es un importe válido.');
    var cod = e.codigo ? e.codigo.value.replace(/\s+/g, '') : '';
    if (cod && CM.db.lotes.some(function (x) { return x.codigo === cod; })) return fail(f, 'codigo', 'Ese código de barras ya es de otro lote.');
    CM.db.lotes.push({ id: id, prod: prod, nombre: nombre, quim: e.quim.value.trim() || '—', unidad: un, min: min, ingreso: CM.hoy(), cu: cuL, sug: sugL || 0, codigo: cod || undefined });
    CM.addMov(id, 'ingreso', cant, '', 'Ingreso inicial del lote');
    CM.audit('Nuevo lote', id + ' · ' + nombre + ' · ' + cantTxt(cant, un)); CM.save(); CM.modal.close(true); render(); CM.toast('Lote ' + id + ' creado.');
  };
  CM.acts['stock-ajuste'] = function () {
    if (!CM.needLotes()) return;
    CM.modal.open({
      title: 'Ajustar stock de un lote',
      body: '<form id="fSA" data-form="ajuste" class="f" autocomplete="off" novalidate><p style="margin:0">Los ajustes no editan el stock: suman o restan un movimiento auditado.</p>' +
        fl('Lote *', '<select class="in" name="lote"><option value="">Elegí un lote…</option>' + CM.lotesVivos().map(function (l) { return opt(l.id, l.nombre + ' · ' + l.id + ' · ' + cantTxt(CM.stockLote(l.id), l.unidad)); }).join('') + '</select>') +
        '<div class="f f2">' + fl('Tipo de ajuste', '<select class="in" name="tipo">' + opt('mas', 'Ingreso (suma)') + opt('menos', 'Egreso por pérdida, merma o corrección (resta)') + '</select>') + fl('Cantidad *', '<input class="in num" name="cant" inputmode="decimal" placeholder="0">') + '</div>' +
        fl('Motivo *', '<input class="in" name="motivo">') + '<p class="err" role="alert" data-err></p></form>',
      footer: '<button class="btn" type="button" data-act="modal-close">Cancelar</button><button class="btn pri" type="submit" form="fSA">Registrar ajuste</button>'
    });
  };
  CM.forms.ajuste = function (f) {
    if (!CM.needLotes()) return;
    var e = f.elements, l = CM.lote(e.lote.value), cant = CM.parseCant(e.cant.value), motivo = e.motivo.value.trim();
    if (!l) return fail(f, 'lote', 'Elegí un lote.');
    if (isNaN(cant) || cant <= 0) return fail(f, 'cant', 'Cantidad inválida.');
    if (motivo.length < 4) return fail(f, 'motivo', 'Escribí el motivo.');
    var signo = e.tipo.value === 'mas' ? 1 : -1;
    if (signo < 0 && cant > CM.stockLote(l.id)) return fail(f, 'cant', 'No puede quedar stock negativo: hay ' + cantTxt(CM.stockLote(l.id), l.unidad) + '.');
    CM.addMov(l.id, signo > 0 ? 'ingreso' : 'ajuste', signo * cant, '', motivo);
    CM.audit('Ajuste de stock', l.id + ' · ' + (signo > 0 ? '+' : '-') + cant + ' · ' + motivo); CM.save(); CM.modal.close(true); render(); CM.toast('Ajuste registrado.');
  };

  /* ---------- utilidades para los módulos de gestión ---------- */
  CM.U = { $: $, $$: $$, fl: fl, flr: flr, opt: opt, fail: fail, tablaVacia: tablaVacia, repPill: repPill, repDetalle: repDetalle, nombreCorto: nombreCorto, nombreDe: nombreDe, cantTxt: cantTxt, uTxt: uTxt, iniciales: iniciales, telWa: telWa, hideSugg: hideSugg };

  /* ---------- arranque (lo dispara js/boot.js cuando cargaron todos los módulos) ---------- */
  CM.boot = function () {
    CM.init();
    if (!g.location.hash || g.location.hash === '#/inicio' && !(CM.sesionOk && CM.sesionOk())) g.location.hash = (CM.sesionOk && CM.sesionOk()) ? '#/inicio' : '#/m';
    render();
  };
})(window);
