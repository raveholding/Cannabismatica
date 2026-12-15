/* Sistema VB ONG · Cajas y sucursales (adaptado de Almacén RAVE V26 4.14) · 2026-12-15
   Perfil de caja de la organización (cfg.cajaPerfil):
   · simple   (por defecto, igual que siempre): cada equipo tiene su caja. No cambia nada.
   · multi    Varias cajas con nombre (recepción, dispensario, eventos…): al abrir, se elige cuál.
   · main     Varias cajas + caja principal (tesorería) que recibe el efectivo por traspasos.
   · branches Multisucursal: la ONG agrega sucursales; cada caja es de una sucursal, cada sucursal tiene su caja principal
              y el consolidado se ve por sucursal y total. Los tickets llevan el domicilio de la sucursal.
   Una sola fuente de verdad: las mismas sesiones de caja de siempre, que ahora además guardan la caja elegida y su
   sucursal (def, defN, suc, sucN). No hay un segundo libro de caja. Cambiar el perfil no borra ni mueve nada, ni toca
   cierres sellados. Las sucursales y cajas no se borran: se desactivan (quedan en el historial).
   Cada computadora puede quedar asignada a una sucursal y a una caja por defecto (se guarda en esa computadora). */
(function (g) {
  'use strict';
  var CM = g.CM, d = g.document; if (!CM || !CM.VIEWS || !CM.acts['caja-abrir']) return;
  var esc = CM.esc, U = CM.U, fl = U.fl, opt = U.opt, money = CM.fmtMoney;
  var PERFIL = { simple: 'Simple · una caja por equipo', multi: 'Varias cajas', main: 'Varias cajas + caja principal', branches: 'Multisucursal (cajas + principal por sucursal)' };
  var DESC = {
    simple: 'Como siempre: cada equipo (computadora) tiene su caja. No se agrega nada.',
    multi: 'Definís cajas con nombre (por ejemplo «Recepción», «Dispensario», «Eventos»). Al abrir la caja se elige cuál, y hay un consolidado de lectura.',
    main: 'Además de las cajas de atención, una caja principal (tesorería) recibe el efectivo por traspasos registrados. Los traspasos nunca se suman dos veces.',
    branches: 'La fundación agrega sus sucursales: cada caja pertenece a una sucursal, cada sucursal tiene su caja principal, el consolidado se ve por sucursal y total, y los tickets llevan el domicilio de la sucursal. Todo el equipo ve todas las sucursales.'
  };
  var LS = 'vbong_caja_pc';
  function cfg() { return CM.db.cfg; }
  function perfil() { return PERFIL[cfg().cajaPerfil] ? cfg().cajaPerfil : 'simple'; }
  function cajasOn() { return perfil() !== 'simple'; }
  function sucOn() { return perfil() === 'branches'; }
  function sucs() { return Array.isArray(cfg().sucursales) ? cfg().sucursales : (cfg().sucursales = []); }
  function defs() { return Array.isArray(cfg().cajasDef) ? cfg().cajasDef : (cfg().cajasDef = []); }
  function suc(id) { return sucs().filter(function (s) { return s.id === id; })[0] || null; }
  function def(id) { return defs().filter(function (c) { return c.id === id; })[0] || null; }
  function pc() { try { var o = JSON.parse(localStorage.getItem(LS) || '{}'); return o && typeof o === 'object' ? o : {}; } catch (e) { return {}; } }
  function pcSet(o) { try { localStorage.setItem(LS, JSON.stringify(o)); } catch (e) { /* sin almacenamiento */ } }
  function admin() { return CM.can('caja', 'admin') || CM.can('ajustes', 'admin'); }
  function nuevoId(pref, lista) { var n = lista.length + 1, id; do { id = pref + '-' + String(n++).padStart(3, '0'); } while (lista.some(function (x) { return x.id === id; })); return id; }
  function abiertaDe(defId) { return CM.db.cajas.filter(function (c) { return c.estado === 'abierta' && c.def === defId; })[0] || null; }
  function fail(f, n, t) { var e = f.querySelector('[data-err]'); if (e) e.textContent = t; var i = n && f.elements[n]; if (i && i.focus) i.focus(); }

  CM.cajaPerfil = perfil;
  /* sucursal de lo que se está atendiendo: la de la caja abierta de este equipo, o la asignada a esta computadora */
  CM.sucursalActual = function () {
    if (!sucOn()) return null;
    var c = CM.cajaAbierta && CM.cajaAbierta();
    return suc((c && c.suc) || pc().suc) || null;
  };

  /* ---------- nombre de cada caja ---------- */
  var nom0 = CM.cajaNombre;
  CM.cajaNombre = function (c) {
    if (typeof c === 'string') c = CM.db.cajas.filter(function (x) { return x.id === c; })[0] || { id: c };
    if (c && c.defN) return 'Caja ' + c.defN + (c.sucN ? ' · ' + c.sucN : '') + ' (' + c.id + ')';
    if (c && c.principal && c.sucN) return 'Caja principal · ' + c.sucN + ' (' + c.id + ')';
    return nom0(c);
  };
  /* caja principal: con sucursales, la de la sucursal de esta computadora */
  var cp0 = CM.cajaPrincipal;
  CM.cajaPrincipal = function () {
    if (!sucOn()) return cp0();
    var s = pc().suc, L = CM.db.cajas.filter(function (x) { return x.estado === 'abierta' && x.principal && (!s || x.suc === s || !x.suc); });
    return L.length ? L[L.length - 1] : null;
  };

  /* ---------- abrir caja: elegir cuál (y su sucursal) ---------- */
  function opcionesCaja() {
    var p = pc(), L = defs().filter(function (c) { return c.activa !== false && (!sucOn() || !p.suc || c.suc === p.suc); });
    return L.map(function (c) {
      var ab = abiertaDe(c.id), s = suc(c.suc);
      return '<option value="' + esc(c.id) + '"' + (p.caja === c.id ? ' selected' : '') + (ab ? ' disabled' : '') + '>' + esc(c.nombre) + (sucOn() && s ? ' · ' + esc(s.nombre) : '') + (ab ? ' · ya abierta' : '') + '</option>';
    }).join('');
  }
  var abrir0 = CM.acts['caja-abrir'];
  CM.acts['caja-abrir'] = function () {
    var r = abrir0.apply(this, arguments);
    if (!cajasOn()) return r;
    var f = d.getElementById('fCA'); if (!f || f.elements.cdef) return r;
    var ops = opcionesCaja(), p = f.querySelector('p');
    var h = ops ? fl('Caja a abrir *', '<select class="in" name="cdef"><option value="">Elegí la caja…</option>' + ops + '</select>') :
      '<div class="note warn" style="margin:0">No hay cajas definidas' + (sucOn() && pc().suc ? ' para la sucursal de esta computadora' : '') + '. ' + (admin() ? 'Creala en <a href="#/cajas-suc">Cajas y sucursales</a>.' : 'Pedile a la administración que la cree.') + '</div><input type="hidden" name="cdef" value="">';
    if (p) p.insertAdjacentHTML('afterend', h);
    return r;
  };
  var fab0 = CM.forms['caja-abrir'];
  CM.forms['caja-abrir'] = function (f) {
    if (!cajasOn() || !f.elements.cdef) return fab0.apply(this, arguments);
    var id = f.elements.cdef.value, c = def(id);
    if (!c || c.activa === false) return fail(f, 'cdef', 'Elegí la caja que vas a abrir.');
    if (abiertaDe(id)) return fail(f, 'cdef', 'Esa caja ya está abierta en otra computadora.');
    var n0 = CM.db.cajas.length, r = fab0.apply(this, arguments);
    if (CM.db.cajas.length > n0) {
      var cj = CM.db.cajas[CM.db.cajas.length - 1], s = suc(c.suc);
      cj.def = c.id; cj.defN = c.nombre; if (s) { cj.suc = s.id; cj.sucN = s.nombre; }
      var p = pc(); p.caja = c.id; if (s) p.suc = s.id; pcSet(p);
      CM.audit('Caja asignada', cj.id + ' · ' + c.nombre + (s ? ' · sucursal ' + s.nombre : '')); CM.save(); CM.render();
    }
    return r;
  };
  /* caja principal por sucursal */
  var cpa0 = CM.acts['cp-abrir'];
  if (cpa0) CM.acts['cp-abrir'] = function () {
    var r = cpa0.apply(this, arguments);
    if (!sucOn()) return r;
    var f = d.getElementById('fCP'); if (!f || f.elements.suc) return r;
    var p = pc(), L = sucs().filter(function (s) { return s.activa !== false; });
    var pp = f.querySelector('p'); if (pp) pp.insertAdjacentHTML('afterend', fl('Sucursal *', '<select class="in" name="suc"><option value="">Elegí la sucursal…</option>' + L.map(function (s) { return opt(s.id, s.nombre, s.id === p.suc); }).join('') + '</select>'));
    return r;
  };
  var cpf0 = CM.forms['cp-abrir'];
  if (cpf0) CM.forms['cp-abrir'] = function (f) {
    if (!sucOn() || !f.elements.suc) return cpf0.apply(this, arguments);
    var s = suc(f.elements.suc.value); if (!s) return fail(f, 'suc', 'Elegí la sucursal.');
    if (CM.db.cajas.some(function (x) { return x.estado === 'abierta' && x.principal && x.suc === s.id; })) return fail(f, 'suc', 'La caja principal de esa sucursal ya está abierta.');
    var p = pc(), prev = p.suc; p.suc = s.id; pcSet(p);   /* para que la validación «ya está abierta» mire esta sucursal */
    var n0 = CM.db.cajas.length, r = cpf0.apply(this, arguments);
    if (CM.db.cajas.length > n0) { var cj = CM.db.cajas[CM.db.cajas.length - 1]; cj.suc = s.id; cj.sucN = s.nombre; CM.audit('Caja principal de sucursal', cj.id + ' · ' + s.nombre); CM.save(); CM.render(); }
    else { p.suc = prev; pcSet(p); }
    return r;
  };

  /* ---------- pantalla: Cajas y sucursales ---------- */
  CM.TITULOS && (CM.TITULOS['cajas-suc'] = 'Cajas y sucursales');
  function pageH(t, p, extra) { return '<div class="page-h"><div><h1>' + esc(t) + '</h1>' + (p ? '<p>' + p + '</p>' : '') + '</div>' + (extra || '') + '</div>'; }
  function totDe(L) { var t = { n: 0, esp: 0, ing: 0, egr: 0 }; L.forEach(function (c) { var x = CM.totCaja(c); t.n++; t.esp += x.esperadoEf || 0; t.ing += x.ingresos || 0; t.egr += x.egresos || 0; }); return t; }
  CM.VIEWS['cajas-suc'] = function () {
    var pr = perfil(), p = pc(), ad = admin(), S = sucs(), D = defs();
    var perfilH = '<section class="card"><div class="row sp"><h2>Perfil de caja</h2><span class="pill p-info">' + esc(PERFIL[pr]) + '</span></div>' +
      '<p class="hint" style="margin:6px 0 10px">El modo simple es el de siempre. Cambiar el perfil no borra ni mueve datos anteriores ni toca cierres sellados.</p>' +
      (ad ? '<div class="f f2">' + fl('Perfil', '<select class="in" id="csPerfil">' + Object.keys(PERFIL).map(function (k) { return opt(k, PERFIL[k], k === pr); }).join('') + '</select>') + '<div></div></div><p class="hint" id="csDesc">' + esc(DESC[pr]) + '</p><button class="btn pri" data-act="cs-perfil">Aplicar perfil</button>' : '<p class="hint">' + esc(DESC[pr]) + '</p>') + '</section>';
    var sucH = '<section class="card" style="margin-top:14px"><div class="row sp"><h2>Sucursales</h2>' + (ad ? '<button class="btn pri" data-act="cs-suc">' + CM.icon('plus') + 'Agregar sucursal</button>' : '') + '</div>' +
      (S.length ? '<div class="tw"><table><thead><tr><th>Sucursal</th><th>Domicilio</th><th>Teléfono</th><th class="n">Cajas</th><th>Estado</th><th></th></tr></thead><tbody>' + S.map(function (s) {
        return '<tr><td><b>' + esc(s.nombre) + '</b><br><small class="hint">' + esc(s.id) + '</small></td><td>' + esc(s.domicilio || '—') + '</td><td>' + esc(s.tel || '—') + '</td><td class="n">' + D.filter(function (c) { return c.suc === s.id && c.activa !== false; }).length + '</td><td>' + (s.activa === false ? '<span class="pill p-mu">Inactiva</span>' : '<span class="pill p-ok">Activa</span>') + '</td><td>' + (ad ? '<button class="btn sm" data-act="cs-suc" data-id="' + esc(s.id) + '">Editar</button>' : '') + '</td></tr>';
      }).join('') + '</tbody></table></div>' : U.tablaVacia('Todavía no hay sucursales. La sede actual cuenta como la principal: agregala si vas a sumar otra.')) +
      (sucOn() ? '' : '<p class="hint" style="margin:8px 0 0">Las sucursales se usan con el perfil «Multisucursal».</p>') + '</section>';
    var cajasH = '<section class="card" style="margin-top:14px"><div class="row sp"><h2>Cajas</h2>' + (ad ? '<button class="btn pri" data-act="cs-caja">' + CM.icon('plus') + 'Agregar caja</button>' : '') + '</div>' +
      (D.length ? '<div class="tw"><table><thead><tr><th>Caja</th>' + (sucOn() ? '<th>Sucursal</th>' : '') + '<th>Ahora</th><th>Estado</th><th></th></tr></thead><tbody>' + D.map(function (c) {
        var ab = abiertaDe(c.id), s = suc(c.suc);
        return '<tr><td><b>' + esc(c.nombre) + '</b><br><small class="hint">' + esc(c.id) + '</small></td>' + (sucOn() ? '<td>' + esc(s ? s.nombre : '—') + '</td>' : '') + '<td>' + (ab ? '<span class="pill p-ok">Abierta · ' + esc(ab.apUser || '') + '</span><br><small class="hint">esperado ' + esc(money(CM.totCaja(ab).esperadoEf)) + '</small>' : '<span class="pill p-mu">Cerrada</span>') + '</td><td>' + (c.activa === false ? '<span class="pill p-mu">Inactiva</span>' : 'Activa') + '</td><td>' + (ad ? '<button class="btn sm" data-act="cs-caja" data-id="' + esc(c.id) + '">Editar</button>' : '') + '</td></tr>';
      }).join('') + '</tbody></table></div>' : U.tablaVacia('Todavía no hay cajas con nombre.')) +
      (cajasOn() ? '' : '<p class="hint" style="margin:8px 0 0">Las cajas con nombre se usan con los perfiles «Varias cajas», «Varias cajas + caja principal» y «Multisucursal».</p>') + '</section>';
    var pcH = '<section class="card" style="margin-top:14px"><h2>Esta computadora</h2><p class="hint" style="margin:6px 0 10px">Se guarda sólo en esta computadora: al abrir la caja se propone la suya.</p>' +
      '<form class="f" data-form="cs-pc" novalidate><div class="f f2">' +
      (sucOn() ? fl('Sucursal', '<select class="in" name="suc"><option value="">Sin asignar</option>' + S.filter(function (s) { return s.activa !== false; }).map(function (s) { return opt(s.id, s.nombre, s.id === p.suc); }).join('') + '</select>') : '') +
      fl('Caja por defecto', '<select class="in" name="caja"><option value="">Sin asignar</option>' + D.filter(function (c) { return c.activa !== false; }).map(function (c) { var s = suc(c.suc); return opt(c.id, c.nombre + (sucOn() && s ? ' · ' + s.nombre : ''), c.id === p.caja); }).join('') + '</select>') +
      '</div><button class="btn" type="submit">Guardar en esta computadora</button></form></section>';
    var conH = '';
    if (sucOn() && S.length) {
      var ab = CM.cajasAbiertas(), hoy = CM.hoy();
      var filas = S.concat([{ id: '', nombre: 'Sin sucursal' }]).map(function (s) {
        var L = ab.filter(function (c) { return (c.suc || '') === s.id; }); if (!s.id && !L.length) return '';
        var t = totDe(L), cer = CM.db.cajas.filter(function (c) { return c.estado !== 'abierta' && (c.suc || '') === s.id && c.cierre && String(c.cierre.fecha || c.fecha).slice(0, 10) === hoy; }).length;
        return '<tr><td><b>' + esc(s.nombre) + '</b></td><td class="n">' + t.n + '</td><td class="n">' + esc(money(t.ing)) + '</td><td class="n">' + esc(money(t.egr)) + '</td><td class="n"><b>' + esc(money(t.esp)) + '</b></td><td class="n">' + cer + '</td></tr>';
      }).join(''), T = totDe(ab);
      conH = '<section class="card" style="margin-top:14px"><h2>Consolidado por sucursal</h2><div class="tw"><table><thead><tr><th>Sucursal</th><th class="n">Cajas abiertas</th><th class="n">Ingresos</th><th class="n">Egresos</th><th class="n">Efectivo esperado</th><th class="n">Cerradas hoy</th></tr></thead><tbody>' + filas +
        '<tr class="tot"><td><b>Total</b></td><td class="n">' + T.n + '</td><td class="n">' + esc(money(T.ing)) + '</td><td class="n">' + esc(money(T.egr)) + '</td><td class="n"><b>' + esc(money(T.esp)) + '</b></td><td class="n">—</td></tr></tbody></table></div><p class="hint">Es de lectura: no mueve dinero. Los traspasos no suman como ingresos ni egresos.</p></section>';
    }
    return (CM.tabsCaja ? CM.tabsCaja('cajas-suc') : '') + pageH('Cajas y sucursales', 'Cómo trabaja la caja de la fundación: una por equipo, varias con nombre, con caja principal o con sucursales.', '<div class="row"><a class="btn" href="#/caja">Caja de este equipo</a><a class="btn" href="#/cajas-tr">Cajas y traspasos</a></div>') + perfilH + sucH + cajasH + pcH + conH;
  };
  d.addEventListener('change', function (e) { if (e.target && e.target.id === 'csPerfil') { var x = d.getElementById('csDesc'); if (x) x.textContent = DESC[e.target.value] || ''; } });
  CM.acts['cs-perfil'] = function () {
    if (!admin()) return CM.toast('Sólo la administración cambia el perfil.', true);
    var nv = (d.getElementById('csPerfil') || {}).value, ov = perfil(); if (!PERFIL[nv]) return;
    if (nv === ov) return CM.toast('Ya está en ese perfil.');
    CM.modal.open({ title: 'Cambiar perfil de caja', body: '<p style="margin:0">De <b>' + esc(PERFIL[ov]) + '</b> a <b>' + esc(PERFIL[nv]) + '</b>.</p><p class="hint">No se borra ni se mueve nada: las cajas y cierres anteriores quedan como estaban' + (nv === 'simple' ? '; las cajas y sucursales que definiste se conservan, pero dejan de usarse' : '') + '.</p>' + (CM.cajasAbiertas().length ? '<div class="note warn">Hay cajas abiertas: siguen abiertas con su configuración actual.</div>' : ''),
      footer: '<button class="btn" type="button" data-act="modal-close">Cancelar</button><button class="btn pri" type="button" data-act="cs-perfil-ok" data-v="' + esc(nv) + '">Cambiar perfil</button>' });
  };
  CM.acts['cs-perfil-ok'] = function (t) {
    if (!admin()) return; var nv = t.getAttribute('data-v'), ov = perfil(); if (!PERFIL[nv]) return;
    cfg().cajaPerfil = nv; CM.audit('Perfil de caja', PERFIL[ov] + ' → ' + PERFIL[nv]); CM.save(); CM.modal.close(true); CM.render(); CM.toast('Perfil aplicado: ' + PERFIL[nv] + '.');
  };
  CM.acts['cs-suc'] = function (t) {
    if (!admin()) return CM.toast('Sólo la administración edita las sucursales.', true);
    var id = t && t.getAttribute && t.getAttribute('data-id'), s = id ? suc(id) : null;
    CM.modal.open({ title: s ? 'Editar sucursal' : 'Agregar sucursal', body: '<form id="fCS" data-form="cs-suc" class="f" autocomplete="off" novalidate><input type="hidden" name="id" value="' + esc(s ? s.id : '') + '">' +
      fl('Nombre *', '<input class="in" name="nombre" maxlength="60" value="' + esc(s ? s.nombre : '') + '" placeholder="Ej.: Sede Centro">') +
      fl('Domicilio (sale en los tickets de esa sucursal)', '<input class="in" name="domicilio" maxlength="120" value="' + esc(s ? s.domicilio || '' : '') + '">') +
      fl('Teléfono', '<input class="in" name="tel" maxlength="40" inputmode="tel" value="' + esc(s ? s.tel || '' : '') + '">') +
      (s ? '<label class="chk"><input type="checkbox" name="activa"' + (s.activa === false ? '' : ' checked') + '><span>Activa</span></label>' : '') + '<p class="err" role="alert" data-err></p></form>',
      footer: '<button class="btn" type="button" data-act="modal-close">Cancelar</button><button class="btn pri" type="submit" form="fCS">Guardar</button>' });
  };
  CM.forms['cs-suc'] = function (f) {
    if (!admin()) return; var e = f.elements, nm = e.nombre.value.trim(); if (nm.length < 2) return fail(f, 'nombre', 'Escribí el nombre de la sucursal.');
    if (sucs().some(function (s) { return s.id !== e.id.value && CM.norm(s.nombre) === CM.norm(nm); })) return fail(f, 'nombre', 'Ya hay una sucursal con ese nombre.');
    var s = e.id.value ? suc(e.id.value) : null, nuevo = !s;
    if (!s) { s = { id: nuevoId('SU', sucs()), alta: new Date().toISOString(), user: cfg().operador }; sucs().push(s); }
    if (e.activa && !e.activa.checked && CM.db.cajas.some(function (c) { return c.estado === 'abierta' && c.suc === s.id; })) return fail(f, '', 'Esa sucursal tiene cajas abiertas: cerralas antes de desactivarla.');
    s.nombre = nm; s.domicilio = e.domicilio.value.trim(); s.tel = e.tel.value.trim(); s.activa = e.activa ? e.activa.checked : true;
    CM.audit(nuevo ? 'Sucursal agregada' : 'Sucursal editada', s.id + ' · ' + s.nombre + (s.activa ? '' : ' · inactiva')); CM.save(); CM.modal.close(true); CM.render(); CM.toast('Sucursal guardada.');
  };
  CM.acts['cs-caja'] = function (t) {
    if (!admin()) return CM.toast('Sólo la administración edita las cajas.', true);
    var id = t && t.getAttribute && t.getAttribute('data-id'), c = id ? def(id) : null, S = sucs().filter(function (s) { return s.activa !== false || (c && c.suc === s.id); });
    CM.modal.open({ title: c ? 'Editar caja' : 'Agregar caja', body: '<form id="fCC" data-form="cs-caja" class="f" autocomplete="off" novalidate><input type="hidden" name="id" value="' + esc(c ? c.id : '') + '">' +
      fl('Nombre de la caja *', '<input class="in" name="nombre" maxlength="50" value="' + esc(c ? c.nombre : '') + '" placeholder="Ej.: Dispensario, Recepción, Eventos">') +
      (S.length ? fl('Sucursal' + (sucOn() ? ' *' : ''), '<select class="in" name="suc"><option value="">' + (sucOn() ? 'Elegí la sucursal…' : 'Sin sucursal') + '</option>' + S.map(function (s) { return opt(s.id, s.nombre, c && c.suc === s.id); }).join('') + '</select>') : '<input type="hidden" name="suc" value="">') +
      (c ? '<label class="chk"><input type="checkbox" name="activa"' + (c.activa === false ? '' : ' checked') + '><span>Activa</span></label>' : '') + '<p class="err" role="alert" data-err></p></form>',
      footer: '<button class="btn" type="button" data-act="modal-close">Cancelar</button><button class="btn pri" type="submit" form="fCC">Guardar</button>' });
  };
  CM.forms['cs-caja'] = function (f) {
    if (!admin()) return; var e = f.elements, nm = e.nombre.value.trim(); if (nm.length < 2) return fail(f, 'nombre', 'Escribí el nombre de la caja.');
    var sid = e.suc ? e.suc.value : ''; if (sucOn() && !sid) return fail(f, 'suc', 'Elegí la sucursal de la caja.');
    if (defs().some(function (c) { return c.id !== e.id.value && (c.suc || '') === sid && CM.norm(c.nombre) === CM.norm(nm); })) return fail(f, 'nombre', 'Ya hay una caja con ese nombre' + (sid ? ' en esa sucursal' : '') + '.');
    var c = e.id.value ? def(e.id.value) : null, nuevo = !c;
    if (c && abiertaDe(c.id) && ((e.activa && !e.activa.checked) || (c.suc || '') !== sid)) return fail(f, '', 'Esa caja está abierta: cerrala antes de desactivarla o cambiarla de sucursal.');
    if (!c) { c = { id: nuevoId('CD', defs()), alta: new Date().toISOString(), user: cfg().operador }; defs().push(c); }
    c.nombre = nm; c.suc = sid; c.activa = e.activa ? e.activa.checked : true;
    CM.audit(nuevo ? 'Caja agregada' : 'Caja editada', c.id + ' · ' + c.nombre + (sid ? ' · ' + ((suc(sid) || {}).nombre || sid) : '') + (c.activa ? '' : ' · inactiva')); CM.save(); CM.modal.close(true); CM.render(); CM.toast('Caja guardada.');
  };
  CM.forms['cs-pc'] = function (f) {
    var e = f.elements, p = pc(); if (e.suc) p.suc = e.suc.value; p.caja = e.caja.value; pcSet(p);
    CM.audit('Caja de esta computadora', (p.suc ? 'sucursal ' + ((suc(p.suc) || {}).nombre || p.suc) + ' · ' : '') + (p.caja ? 'caja ' + ((def(p.caja) || {}).nombre || p.caja) : 'sin caja por defecto')); CM.save(); CM.render(); CM.toast('Guardado en esta computadora.');
  };

  /* ---------- Cajas y traspasos: nombre de cada caja y acceso ---------- */
  var tr0 = CM.VIEWS['cajas-tr'];
  if (tr0) CM.VIEWS['cajas-tr'] = function () {
    var h = tr0.apply(this, arguments);
    h = h.replace(/<small class="hint">(CJ-[^<]+)<\/small>/g, function (m, id) { var c = CM.db.cajas.filter(function (x) { return x.id === id; })[0]; return c && (c.defN || c.sucN) ? '<small class="hint">' + esc((c.defN ? c.defN : 'Principal') + (c.sucN ? ' · ' + c.sucN : '') + ' · ' + id) + '</small>' : m; });
    return h.replace('<a class="btn" href="#/caja">Caja de este equipo</a>', '<a class="btn" href="#/caja">Caja de este equipo</a><a class="btn" href="#/cajas-suc">Cajas y sucursales</a>');
  };
  /* en la Caja: qué caja y sucursal está abierta */
  var cv0 = CM.VIEWS.caja;
  if (cv0) CM.VIEWS.caja = function () {
    var h = cv0.apply(this, arguments), c = CM.cajaAbierta();
    if (!c || !(c.defN || c.sucN)) return h;
    var i = h.indexOf('</h1>'); return i < 0 ? h : h.slice(0, i) + ' · ' + esc(c.defN || '') + (c.sucN ? ' <small class="hint">(' + esc(c.sucN) + ')</small>' : '') + h.slice(i);
  };
})(window);
