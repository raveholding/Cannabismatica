/* Sistema VB ONG · Dispensa con el facturador del Sistema VB (como Almacén RAVE) · 2026-12-02
   Pantalla «Dispensa»: barra F1–F12, buscador, «⚡ Más dispensados», tarjetas por lote (genética, stock, aporte sugerido),
   ticket con cantidad, promoción y donación sugerida por renglón, combos de un toque (10 + 1, 20 + 2 o los que cargue la
   administración en «Promociones», F6) y barra inferior en el celular.
   F12 abre la confirmación de siempre ya completa: valida paciente, REPROCANN, tope mensual, stock y donación,
   y registra todo igual que antes (trazabilidad del lote, donación voluntaria, Factura C simulada, etiqueta con QR).
   2026-12-19 · Venta de otros rubros (p. ej. Parafernalia): sus productos se agregan igual que un lote (renglón con «ins»).
   Si la operación tiene SÓLO productos de venta no se pide paciente y F12 cobra la venta (js/m-venta.js); si también tiene
   lotes, primero se dispensa como siempre (con paciente) y después se cobra la venta. Sin rubros de venta, todo queda igual. */
(function (g) {
  'use strict';
  var CM = g.CM, d = g.document; if (!CM || !CM.VIEWS) return;
  var esc = CM.esc;
  var ST = { dni: '', pq: '', lines: [], medio: 'efectivo', q: '', prod: '', sel: -1 };
  CM.dispensaST = ST;
  var FK = [{ n: 1, l: 'Efectivo', a: 'medio', m: 'efectivo' }, { n: 2, l: 'Transfer.', a: 'medio', m: 'transferencia' }, { n: 3, l: 'Mercado Pago', a: 'medio', m: 'mercadopago' }, { n: 4, l: 'Débito', a: 'medio', m: 'debito' },
    { n: 5, l: 'Crédito', a: 'medio', m: 'credito' }, { n: 6, l: 'Promociones', a: 'promos' }, { n: 7, l: 'Borrar op.', a: 'vaciar' }, { n: 8, l: 'Paciente ☝', a: 'pac' },
    { n: 9, l: 'Cantidad', a: 'cant' }, { n: 10, l: 'Quitar renglón', a: 'del' }, { n: 11, l: 'Buscar', a: 'buscar' }, { n: 12, l: 'Dispensar', a: 'ok', gold: 1 }];
  var ICO = { flores: '🌿', aceite: '💧', comestible: '🍪', crema: '🧴' };
  var COL = ['#efe9ff', '#e8f6ef', '#fff2dc', '#e6f0fb', '#fbe7ef', '#e0f4f4', '#f3ece2', '#eef0f4'];
  function col(s) { var h = 0; for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return COL[h % COL.length]; }
  function un(l) { return l.unidad === 'g' ? 'g' : l.unidad === 'frasco' ? 'frasco' : 'u.'; }
  function cantTxt(c, l) { return CM.fmtNum(c) + ' ' + (l.unidad === 'g' ? 'g' : l.unidad === 'frasco' ? (c === 1 ? 'frasco' : 'frascos') : (c === 1 ? 'unidad' : 'unidades')); }
  function money(c) { return CM.fmtMoney(c); }
  var V = function () { return CM.VTA && CM.VTA.hay() ? CM.VTA : null; };
  function prodsOk() { var v = V(); return v ? v.prods().filter(function (x) { return x.activo !== false && v.stock(x.id) > 0; }) : []; }
  function esV(r) { return !!(r && r.ins); }
  function soloVenta() { return ST.lines.length > 0 && ST.lines.every(esV); }
  function hayLotes() { return ST.lines.some(function (r) { return !esV(r); }); }
  function lotesOk() { return (CM.db.lotes || []).filter(function (l) { return !l.archivado && !l.baja && CM.stockLote(l.id) > 0; }); }
  function top() {
    var c = {}; (CM.db.disp || []).forEach(function (x) { if (!x.anulada) c[x.lote] = (c[x.lote] || 0) + 1; });
    return Object.keys(c).sort(function (a, b) { return c[b] - c[a]; }).map(CM.lote).filter(function (l) { return l && CM.stockLote(l.id) > 0; }).slice(0, 6);
  }
  function lista() {
    var q = CM.norm(ST.q || '');
    return lotesOk().filter(function (l) { return (!ST.prod || l.prod === ST.prod) && (!q || CM.norm([l.nombre, l.genVar, l.quim, l.id, (CM.PRODUCTOS[l.prod] || {}).n].join(' ')).indexOf(q) >= 0); });
  }
  function tile(l, sm) {
    var s = CM.sugLote(l), st = CM.stockLote(l.id);
    return '<button type="button" class="dz-t' + (sm ? ' sm' : '') + '" data-act="dz-add" data-id="' + esc(l.id) + '" aria-label="' + esc(l.nombre + ', stock ' + cantTxt(st, l)) + '">' +
      '<span class="dz-ic" style="background:' + col(l.nombre) + '" aria-hidden="true">' + (ICO[l.prod] || '📦') + '</span><span class="dz-n">' + esc(l.nombre) + '</span>' +
      '<small class="mu">' + esc((CM.PRODUCTOS[l.prod] || {}).n || '') + '</small>' + (s ? '<b class="dz-p">' + money(s) + ' <small>/ ' + un(l) + '</small></b>' : '') +
      '<small class="mu">Stock ' + esc(cantTxt(st, l)) + '</small></button>';
  }
  function listaV() {
    var q = CM.norm(ST.q || ''), rid = /^vr:/.test(ST.prod) ? ST.prod.slice(3) : '';
    if (ST.prod && !rid) return [];
    return prodsOk().filter(function (x) { return (!rid || x.rubro === rid) && (!q || CM.norm([x.n, x.id, x.codigo || '', (CM.VTA.rubro(x.rubro) || {}).n].join(' ')).indexOf(q) >= 0); });
  }
  function tileV(x) {
    var r = CM.VTA.rubro(x.rubro) || {}, st = CM.VTA.stock(x.id);
    return '<button type="button" class="dz-t dz-tv" data-act="dz-add-v" data-id="' + esc(x.id) + '" aria-label="' + esc(x.n + ', ' + (r.n || '') + ', stock ' + CM.fmtNum(st)) + '">' +
      '<span class="dz-ic" style="background:' + col(x.n) + '" aria-hidden="true">🛍️</span><span class="dz-n">' + esc(x.n) + '</span>' +
      '<small class="mu">' + esc(r.n || '') + ' · sin paciente</small><b class="dz-p">' + money(x.precio || 0) + ' <small>/ ' + esc(x.unidad || 'u') + '</small></b>' +
      '<small class="mu">Stock ' + esc(CM.fmtNum(st)) + ' ' + esc(x.unidad || 'u') + '</small></button>';
  }
  function grilla() {
    var l = /^vr:/.test(ST.prod) ? [] : lista(), v = listaV(), h = '';
    if (l.length) h += '<div class="dz-g">' + l.map(function (x) { return tile(x); }).join('') + '</div>';
    if (v.length) {
      var por = {}; v.forEach(function (x) { (por[x.rubro] = por[x.rubro] || []).push(x); });
      Object.keys(por).forEach(function (rid) { h += '<h3 class="dz-h">🛍️ ' + esc((CM.VTA.rubro(rid) || {}).n || 'Venta') + ' <small class="mu" style="font-weight:400">· venta de mostrador, sin paciente</small></h3><div class="dz-g">' + por[rid].map(tileV).join('') + '</div>'; });
    }
    return h || '<p class="mu">No hay ' + (V() ? 'lotes ni productos' : 'lotes') + ' con ese nombre o código.</p>';
  }
  function combos(l, cant) {
    return CM.promosLista ? CM.promosLista().filter(function (p) { return p.tipo === 'nm' && p.base > 0 && !CM.promoNoAplica(p, l, p.base + (p.extra || 0)); }) : [];
  }
  function calc(r) {
    if (esV(r)) { var x = CM.VTA && CM.VTA.prod(r.ins), sub = x ? Math.round((x.precio || 0) * r.cant) : 0; return { sub: sub, total: sub, desc: 0 }; }
    var l = CM.lote(r.lote); return CM.calcAporte(CM.sugLote(l), r.cant, l, '');
  }
  function total() { return ST.lines.reduce(function (a, r) { return a + calc(r).total; }, 0); }
  function huOn() { return !!(CM.huella && CM.huella.activa && CM.huella.activa() && CM.huellaIdentificar); }
  function pacHtml() {
    var p = ST.dni ? CM.paciente(ST.dni) : null, e = p ? CM.estadoRep(p.reprocann) : null;
    var est = e ? { valido: 'REPROCANN vigente', vencido: 'REPROCANN vencido', tramite: 'REPROCANN en trámite', sin: 'Sin REPROCANN' }[e.k] || e.k : '';
    var hu = huOn() ? '<div class="dz-hurow"><button type="button" class="btn pri dz-hu" data-act="dz-huella">☝ Identificar con huella <small>F8</small></button><span class="hint" data-dz-hu aria-live="polite">' + (CM.huella.listo && CM.huella.listo() ? 'o apoyá el dedo en el lector' : 'El lector no está listo en esta PC: buscalo por nombre') + '</span></div>' : '';
    return '<label class="dz-lb" for="dzPac">Paciente' + (hu ? '' : ' (F8)') + '</label>' + hu +
      '<div class="dz-pw"><input class="in" id="dzPac" placeholder="' + (hu ? 'o escribí nombre, legajo o documento' : 'Nombre, legajo, DNI, CUIT o CUIL') + '" value="' + esc(p ? p.nombre : ST.pq) + '" autocomplete="off" role="combobox" aria-autocomplete="list" aria-controls="dzPacL" aria-expanded="false">' +
      '<div id="dzPacL" class="dz-pl" role="listbox" aria-label="Pacientes que coinciden" hidden></div></div>' +
      (soloVenta() && !p ? '<p class="hint dz-sv">🛍️ Sólo productos de venta: <b>no hace falta paciente</b>. F12 cobra la venta.</p>' : '') +
      '<p class="hint" id="dzPacH" aria-live="polite">' + (p ? '<b>' + esc(CM.idTxt ? CM.idTxt(p) : 'DNI ' + p.dni) + '</b> · <span class="pill ' + (e.k === 'valido' ? 'p-ok' : e.k === 'vencido' || e.k === 'sin' ? 'p-bad' : 'p-warn') + '">' + esc(est) + '</span>' : 'Escribí y elegí al paciente de la lista.') + '</p>';
  }
  /* búsqueda en vivo: cada palabra puede estar en cualquier parte del nombre, el legajo o el documento */
  function pacsQue(q) {
    q = String(q || '').trim(); if (!q) return [];
    var w = CM.norm(q).split(/\s+/).filter(Boolean), dq = CM.soloDigitos(q), soloNum = /^[\d.\-\s]+$/.test(q), db = CM.db.pacientes || {};
    return Object.keys(db).map(function (k) { return db[k]; }).filter(function (p) {
      if (!p || p.baja) return false;
      if (soloNum) { var dc = CM.docPac ? CM.docPac(p) : null; return dq.length >= 2 && (String(p.dni).indexOf(dq) === 0 || !!(dc && dc.num.indexOf(dq) === 0)); }
      var t = CM.norm([p.nombre, p.leg || ''].join(' '));
      return w.every(function (x) { return t.indexOf(x) >= 0; });
    }).sort(function (a, b) { var na = CM.norm(a.nombre), nb = CM.norm(b.nombre), w0 = w[0] || ''; return (nb.indexOf(w0) === 0) - (na.indexOf(w0) === 0) || na.localeCompare(nb, 'es'); }).slice(0, 8);
  }
  var PL = { L: [], i: -1 };
  function pacLista(inp) {
    var box = d.getElementById('dzPacL'); if (!box) return;
    PL.L = pacsQue(inp.value); PL.i = PL.L.length ? 0 : -1;
    if (!inp.value.trim()) { box.hidden = true; box.innerHTML = ''; inp.setAttribute('aria-expanded', 'false'); return; }
    box.innerHTML = PL.L.length ? PL.L.map(function (p, i) {
      var e = CM.estadoRep(p.reprocann);
      return '<button type="button" role="option" id="dzPo' + i + '" class="dz-po' + (i === PL.i ? ' on' : '') + '" aria-selected="' + (i === PL.i) + '" data-act="dz-pac-sel" data-dni="' + esc(p.dni) + '"><b>' + esc(p.nombre) + '</b><small>' + esc(CM.idTxt ? CM.idTxt(p) : 'DNI ' + p.dni) + (p.leg ? ' · ' + esc(p.leg) : '') + '</small><span class="pill ' + (e.k === 'valido' ? 'p-ok' : e.k === 'tramite' ? 'p-warn' : 'p-bad') + '">' + esc({ valido: 'Vigente', vencido: 'Vencido', tramite: 'En trámite', sin: 'Sin REPROCANN' }[e.k] || e.k) + '</span></button>';
    }).join('') : '<p class="hint" style="margin:8px 10px">No hay pacientes con ese dato. Si es nuevo, crealo en Pacientes.</p>';
    box.hidden = false; inp.setAttribute('aria-expanded', 'true'); if (PL.i >= 0) inp.setAttribute('aria-activedescendant', 'dzPo' + PL.i);
  }
  function pacMarca(inp) {
    Array.prototype.forEach.call(d.querySelectorAll('#dzPacL .dz-po'), function (b, i) { b.classList.toggle('on', i === PL.i); b.setAttribute('aria-selected', String(i === PL.i)); if (i === PL.i && b.scrollIntoView) b.scrollIntoView({ block: 'nearest' }); });
    if (PL.i >= 0) inp.setAttribute('aria-activedescendant', 'dzPo' + PL.i);
  }
  function elegirPac(dni) {
    var p = CM.paciente(dni); if (!p) return;
    ST.dni = p.dni; ST.pq = ''; PL.L = []; refrescar();
    var q = d.getElementById('dzQ'); if (q && g.matchMedia('(min-width:900px)').matches) q.focus();
  }
  CM.acts['dz-pac-sel'] = function (t) { elegirPac(t.getAttribute('data-dni')); };
  d.addEventListener('click', function (e) { var b = d.getElementById('dzPacL'); if (b && !b.hidden && !e.target.closest('.dz-pw')) { b.hidden = true; var i = d.getElementById('dzPac'); if (i) i.setAttribute('aria-expanded', 'false'); } });
  function ticket() {
    var L = ST.lines; if (ST.sel >= L.length) ST.sel = L.length - 1;
    return '<section class="card dz-tk"><div class="row sp"><h2 style="margin:0;font-size:1.1rem">Dispensa</h2><span class="hint">' + L.length + ' producto' + (L.length === 1 ? '' : 's') + '</span></div>' + pacHtml() +
      (L.length ? '<div class="dz-ls">' + L.map(function (r, i) {
        if (esV(r)) return lineaV(r, i);
        var l = CM.lote(r.lote), c = calc(r), cb = combos(l);
        return '<div class="dz-l' + (i === ST.sel ? ' sel' : '') + '" data-act="dz-sel" data-i="' + i + '"><div class="row" style="flex-wrap:nowrap;gap:8px"><span class="dz-ic sm" style="background:' + col(l.nombre) + '" aria-hidden="true">' + (ICO[l.prod] || '📦') + '</span><b style="flex:1">' + esc(l.nombre) + '</b><button type="button" class="btn sm" data-act="dz-del" data-i="' + i + '" aria-label="Quitar ' + esc(l.nombre) + '">✕</button></div>' +
          '<div class="dz-q"><label>Cantidad (' + un(l) + ')<input class="in num" id="dzc' + i + '" inputmode="decimal" value="' + esc(String(r.cant).replace('.', ',')) + '" data-dzc="' + i + '"></label><label>Sugerido<input class="in num" value="' + esc(money(c.sub)) + '" readonly tabindex="-1"></label><label>Donación sug.<input class="in num" value="' + esc(money(c.total)) + '" readonly tabindex="-1"></label></div>' +
          (cb.length ? '<div class="dz-cb" role="group" aria-label="Combos">' + cb.map(function (p) { var q = p.base + (p.extra || 0); return '<button type="button" class="btn sm' + (r.cant === q ? ' on' : '') + '" data-act="dz-combo" data-i="' + i + '" data-q="' + q + '">' + esc(p.nombre) + ' <small>(' + CM.fmtNum(q) + ' ' + un(l) + ')</small></button>'; }).join('') + '</div>' : '') +
          (c.promo && c.desc > 0 ? '<p class="hint dz-pr">🎁 ' + esc(c.promo.nombre) + ': ' + (c.libres ? CM.fmtNum(c.libres) + ' ' + un(l) + ' sin aporte' : '') + ' (−' + money(c.desc) + ')</p>' : '') + '</div>';
      }).join('') + '</div>' : '<p class="hint" style="margin:10px 0">Tocá un lote o escribí su nombre para agregarlo.</p>') +
      '<div class="dz-ind"><label class="dz-lb" for="dzInd">Indicación / posología</label><input class="in" id="dzInd" data-dzx="indic" value="' + esc(ST.indic || '') + '" placeholder="Según indicación médica" autocomplete="off">' +
      '<label class="dz-lb" for="dzObs">Observación</label><textarea class="in" id="dzObs" data-dzx="obs" style="min-height:56px" placeholder="Obligatoria si el REPROCANN está en trámite, sin cargar o se supera el tope">' + esc(ST.obs || '') + '</textarea></div>' +
      totHtml() +
      '<button type="button" class="btn pri dz-go" data-act="dz-ok"' + (L.length ? '' : ' disabled') + '>' + (soloVenta() ? 'Cobrar venta (F12)' : 'Dispensar (F12)') + '</button>' +
      '<div class="row" style="margin-top:8px"><button type="button" class="btn" data-act="dz-vaciar"' + (L.length ? '' : ' disabled') + '>Borrar operación (F7)</button><button type="button" class="btn" data-act="promos">Promociones (F6)</button></div>' +
      '<div class="dz-ex" role="group" aria-label="Pausa, caja y calculadora"><button type="button" class="btn sm" data-act="dz-pausa" title="Alt + E"' + (L.length ? '' : ' disabled') + '>⏸ Pausar <kbd>Alt+E</kbd></button>' +
      '<button type="button" class="btn sm' + (pausas().length ? ' on' : '') + '" data-act="dz-pausas" title="Alt + R"' + (pausas().length ? '' : ' disabled') + '>▶ En pausa (' + pausas().length + ') <kbd>Alt+R</kbd></button>' +
      '<button type="button" class="btn sm" data-act="caja-mov" data-tipo="ingreso">＋ Ingreso</button><button type="button" class="btn sm" data-act="caja-mov" data-tipo="egreso">− Egreso</button>' +
      (CM.calcBtn ? CM.calcBtn() : '') + '</div></section>';
  }
  function lineaV(r, i) {
    var x = CM.VTA.prod(r.ins) || { n: r.ins, unidad: 'u', precio: 0 }, c = calc(r), rb = CM.VTA.rubro(x.rubro) || {};
    return '<div class="dz-l dz-lv' + (i === ST.sel ? ' sel' : '') + '" data-act="dz-sel" data-i="' + i + '"><div class="row" style="flex-wrap:nowrap;gap:8px"><span class="dz-ic sm" style="background:' + col(x.n) + '" aria-hidden="true">🛍️</span><b style="flex:1">' + esc(x.n) + ' <small class="mu" style="font-weight:400">· ' + esc(rb.n || 'Venta') + '</small></b><button type="button" class="btn sm" data-act="dz-del" data-i="' + i + '" aria-label="Quitar ' + esc(x.n) + '">✕</button></div>' +
      '<div class="dz-q"><label>Cantidad (' + esc(x.unidad || 'u') + ')<input class="in num" id="dzc' + i + '" inputmode="decimal" value="' + esc(String(r.cant).replace('.', ',')) + '" data-dzc="' + i + '"></label><label>Precio<input class="in num" value="' + esc(money(x.precio || 0)) + '" readonly tabindex="-1"></label><label>Subtotal<input class="in num" value="' + esc(money(c.sub)) + '" readonly tabindex="-1"></label></div></div>';
  }
  function totHtml() {
    var tv = ST.lines.filter(esV).reduce(function (a, r) { return a + calc(r).total; }, 0), td = total() - tv;
    if (!tv) return '<div class="row sp dz-tot"><span>Donación sugerida</span><b>' + money(total()) + '</b></div><p class="hint" style="margin:0 0 8px">Medio: <b>' + esc(CM.MEDIOS[ST.medio] || ST.medio) + '</b> · la donación es voluntaria y se puede cambiar al confirmar.</p>';
    if (!hayLotes()) return '<div class="row sp dz-tot"><span>Total de la venta</span><b>' + money(tv) + '</b></div><p class="hint" style="margin:0 0 8px">Medio: <b>' + esc(CM.MEDIOS[ST.medio] || ST.medio) + '</b> · entra a la caja abierta con su rubro.</p>';
    return '<div class="row sp" style="margin-top:12px"><span>Donación sugerida (dispensa)</span><b>' + money(td) + '</b></div><div class="row sp"><span>Venta de mostrador</span><b>' + money(tv) + '</b></div>' +
      '<div class="row sp dz-tot"><span>Total</span><b>' + money(total()) + '</b></div><p class="hint" style="margin:0 0 8px">Medio: <b>' + esc(CM.MEDIOS[ST.medio] || ST.medio) + '</b> · F12 dispensa primero (con paciente) y después cobra la venta.</p>';
  }
  function bar() {
    return '<div class="dz-bar" role="toolbar" aria-label="Atajos de teclado F1 a F12">' + FK.map(function (k) {
      return '<button type="button" class="fk' + (k.gold ? ' gold' : '') + (k.m && ST.medio === k.m ? ' on' : '') + '" data-act="dz-fk" data-n="' + k.n + '" aria-label="' + esc(k.l) + ' (F' + k.n + ')"><b>' + esc(k.l) + '</b><small>F' + k.n + '</small></button>';
    }).join('') + '</div>';
  }
  function mob() { return '<div class="dz-mob" aria-label="Total y dispensa"><div><small class="hint">' + ST.lines.length + ' producto' + (ST.lines.length === 1 ? '' : 's') + '</small><b>' + money(total()) + '</b></div><button type="button" class="btn pri" data-act="dz-ok"' + (ST.lines.length ? '' : ' disabled') + '>' + (soloVenta() ? 'Cobrar' : 'Dispensar') + '</button></div>'; }
  CM.VIEWS.dispensa = function () {
    var t = top(), prods = Object.keys(CM.PRODUCTOS).filter(function (k) { return lotesOk().some(function (l) { return l.prod === k; }); });
    var vrs = V() ? V().rubros().filter(function (r) { return prodsOk().some(function (x) { return x.rubro === r.id; }); }) : [];
    return '<div class="page-h"><div><h1>Dispensa</h1><p>Mostrador de dispensa: elegí los lotes, el paciente y dispensá con F12. Se registra con trazabilidad del lote y la donación voluntaria.</p></div></div>' + bar() +
      '<div class="dz"><div class="dz-a"><section class="card"><input class="in" type="search" id="dzQ" placeholder="🔎 Buscar genética, lote o preparado (F11) · Enter agrega" value="' + esc(ST.q) + '" autocomplete="off" aria-label="Buscar lote">' +
      (prods.length + vrs.length > 1 ? '<div class="dz-ch" role="group" aria-label="Preparados y rubros de venta"><button type="button" class="chip' + (ST.prod ? '' : ' on') + '" data-act="dz-prod" data-p="">Todos</button>' + prods.map(function (k) { return '<button type="button" class="chip' + (ST.prod === k ? ' on' : '') + '" data-act="dz-prod" data-p="' + k + '">' + (ICO[k] || '') + ' ' + esc(CM.PRODUCTOS[k].n) + '</button>'; }).join('') +
        vrs.map(function (r) { return '<button type="button" class="chip' + (ST.prod === 'vr:' + r.id ? ' on' : '') + '" data-act="dz-prod" data-p="vr:' + esc(r.id) + '">🛍️ ' + esc(r.n) + '</button>'; }).join('') + '</div>' : '') +
      (t.length && !ST.q && !ST.prod ? '<h3 class="dz-h">⚡ Más dispensados</h3><div class="dz-g dz-top">' + t.map(function (l) { return tile(l, 1); }).join('') + '</div><h3 class="dz-h">Todos los lotes</h3>' : '') +
      '<div id="dzList">' + grilla() + '</div></section></div><div class="dz-b" id="dzTk">' + ticket() + '</div></div>';
  };
  function enDz() { return /^#\/dispensa(\b|$)/.test(g.location.hash); }
  function refrescar() {
    var t = d.getElementById('dzTk'); if (t) t.innerHTML = ticket();
    var b = d.querySelector('.dz-bar'); if (b) b.outerHTML = bar();
    var m = d.querySelector('.dz-mob'); if (m) m.outerHTML = mob();
  }
  function montar() {
    var m = d.querySelector('.dz-mob'); if (m) m.remove();
    if (enDz() && d.getElementById('dzTk')) { d.body.insertAdjacentHTML('beforeend', mob()); var q = d.getElementById('dzQ'); if (q && g.matchMedia('(min-width:900px)').matches) q.focus(); }
  }
  new MutationObserver(function () { if (!!d.getElementById('dzTk') !== !!d.querySelector('.dz-mob') || (!enDz() && d.querySelector('.dz-mob'))) montar(); }).observe(d.getElementById('main') || d.body, { childList: true });
  /* Regla de Vincular Business (2026-12-24): al marcar un artículo (tocarlo, buscarlo o escanearlo) se pasa SIEMPRE a su cantidad.
     Se escribe y con Enter vuelve al buscador. Si llega un código del lector sobre la cantidad, la línea no cambia y se agrega ese código. */
  function aCantidad() {
    setTimeout(function () {
      if (!enDz() || (CM.modal && CM.modal.isOpen())) return;
      var i = d.getElementById('dzc' + ST.sel); if (!i) return;
      i.setAttribute('data-orig', i.value); try { i.focus(); i.select(); } catch (e) { /* nada */ }
      if (!g.matchMedia('(min-width:900px)').matches && i.scrollIntoView) i.scrollIntoView({ block: 'center' });
    }, 40);
  }
  d.addEventListener('keydown', function (e) {
    var t = e.target; if (e.key !== 'Enter' || !t || !t.hasAttribute || !t.hasAttribute('data-dzc')) return;
    e.preventDefault(); e.stopPropagation();
    var v = t.value.replace(/\s+/g, ''), q = d.getElementById('dzQ');
    if (/^\d{6,}$/.test(v)) { t.value = t.getAttribute('data-orig') || t.defaultValue; if (q) { q.value = v; ST.q = v; q.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true })); q = d.getElementById('dzQ'); if (q && q.value === v) { q.value = ''; ST.q = ''; } } return; }
    t.blur();   /* si cambió, el navegador avisa el cambio una sola vez */
    q = d.getElementById('dzQ'); if (g.matchMedia('(min-width:900px)').matches) { if (q) q.focus(); } else if (d.activeElement && d.activeElement.blur) d.activeElement.blur();
  }, true);
  function agregar(id, q) {
    var l = CM.lote(id); if (!l) return;
    var i = ST.lines.findIndex(function (r) { return r.lote === id; }), st = CM.stockLote(id);
    var paso = q || (l.unidad === 'g' ? 1 : 1);
    var nueva = (i >= 0 ? ST.lines[i].cant : 0) + paso;
    if (nueva > st) return CM.toast('No alcanza el stock de ' + l.nombre + ': quedan ' + cantTxt(st, l) + '.', true);
    if (i >= 0) { ST.lines[i].cant = nueva; ST.sel = i; } else { ST.lines.push({ lote: id, cant: paso }); ST.sel = ST.lines.length - 1; }
    refrescar(); aCantidad();
  }
  CM.acts['dz-add'] = function (t) { agregar(t.getAttribute('data-id')); };
  function agregarV(id, q) {
    var x = CM.VTA && CM.VTA.prod(id); if (!x) return;
    var i = ST.lines.findIndex(function (r) { return r.ins === id; }), st = CM.VTA.stock(id), paso = q || 1;
    var nueva = (i >= 0 ? ST.lines[i].cant : 0) + paso;
    if (nueva > st) return CM.toast('No alcanza el stock de ' + x.n + ': quedan ' + CM.fmtNum(st) + ' ' + (x.unidad || 'u') + '.', true);
    if (i >= 0) { ST.lines[i].cant = nueva; ST.sel = i; } else { ST.lines.push({ ins: id, cant: paso }); ST.sel = ST.lines.length - 1; }
    refrescar(); aCantidad();
  }
  CM.dzAgregarVenta = agregarV;
  CM.acts['dz-add-v'] = function (t) { agregarV(t.getAttribute('data-id')); };
  /* ---------- dispensa en pausa (como «Ticket en espera» de Almacén RAVE): no toca stock ni caja hasta dispensar ---------- */
  var PK = 'vbong_dz_pausa';
  function pausas() { try { var a = JSON.parse(localStorage.getItem(PK) || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; } }
  function guardarP(a) { try { localStorage.setItem(PK, JSON.stringify(a.slice(-30))); } catch (e) { /* sin almacenamiento */ } }
  function limpiar() { ST.lines = []; ST.dni = ''; ST.pq = ''; ST.indic = ''; ST.obs = ''; ST.sel = -1; }
  CM.dzPausas = pausas;
  CM.dzPausar = function (nota) {
    if (!ST.lines.length) return { err: 'No hay nada para poner en pausa.' };
    var a = pausas(), n = 1; try { n = (+localStorage.getItem(PK + '_n') || 0) + 1; localStorage.setItem(PK + '_n', String(n)); } catch (e) { n = a.length + 1; }
    var p = ST.dni ? CM.paciente(ST.dni) : null;
    var h = { id: 'P' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), n: 'P-' + n, ts: new Date().toISOString(), dni: ST.dni || '', nom: p ? p.nombre : (ST.pq || ''), leg: p ? (p.leg || '') : '',
      lines: ST.lines.map(function (r) { return esV(r) ? { ins: r.ins, cant: r.cant } : { lote: r.lote, cant: r.cant }; }), medio: ST.medio, indic: ST.indic || '', obs: ST.obs || '', user: CM.db.cfg.operador || '', nota: nota || '', total: total() };
    a.push(h); guardarP(a);
    CM.audit('Dispensa en pausa', h.n + ' · ' + (h.leg ? 'legajo ' + h.leg : 'sin paciente') + ' · ' + h.lines.length + ' producto(s)' + (nota === 'huella' ? ' · al identificar otro paciente con huella' : ''));
    limpiar(); if (enDz()) refrescar();
    CM.toast('Dispensa ' + h.n + ' en pausa. Retomala con Alt + R.');
    return { h: h };
  };
  function retomar(id) {
    var h = pausas().filter(function (x) { return x.id === id; })[0]; if (!h) return CM.toast('Esa dispensa ya no está en pausa.', true);
    if (ST.lines.length) { var r = CM.dzPausar('cambio'); if (r.err) return; }
    guardarP(pausas().filter(function (x) { return x.id !== id; }));
    var falt = [];
    ST.lines = h.lines.filter(function (r) {
      if (esV(r)) {
        var x = CM.VTA && CM.VTA.prod(r.ins), sv = x ? CM.VTA.stock(r.ins) : 0;
        if (!x || sv <= 0) { falt.push((x ? x.n : r.ins) + ' sin stock'); return false; }
        if (r.cant > sv) { r.cant = sv; falt.push(x.n + ' ajustado a ' + CM.fmtNum(sv)); }
        return true;
      }
      var l = CM.lote(r.lote), st = l ? CM.stockLote(r.lote) : 0;
      if (!l || st <= 0) { falt.push((l ? l.nombre : r.lote) + ' sin stock'); return false; }
      if (r.cant > st) { r.cant = st; falt.push(l.nombre + ' ajustado a ' + cantTxt(st, l)); }
      return true;
    });
    ST.dni = h.dni && CM.paciente(h.dni) ? h.dni : ''; ST.pq = ST.dni ? '' : (h.nom || ''); ST.medio = h.medio || 'efectivo'; ST.indic = h.indic || ''; ST.obs = h.obs || ''; ST.sel = -1;
    CM.audit('Dispensa retomada', h.n + (h.leg ? ' · legajo ' + h.leg : ''));
    if (CM.modal.isOpen()) CM.modal.close(true);
    if (enDz()) refrescar(); else g.location.hash = '#/dispensa';
    CM.toast('Dispensa ' + h.n + ' retomada' + (falt.length ? '. Atención: ' + falt.join(', ') : '') + '.', !!falt.length);
  }
  CM.acts['dz-pausa'] = function () { var r = CM.dzPausar(''); if (r.err) CM.toast(r.err, true); };
  CM.acts['dz-retomar'] = function (t) { retomar(t.getAttribute('data-id')); };
  CM.acts['dz-descartar'] = function (t) {
    var id = t.getAttribute('data-id'), h = pausas().filter(function (x) { return x.id === id; })[0]; if (!h) return;
    guardarP(pausas().filter(function (x) { return x.id !== id; }));
    CM.audit('Dispensa en pausa descartada', h.n + (h.leg ? ' · legajo ' + h.leg : '') + ' · nunca se dispensó: no hay stock ni dinero que devolver');
    CM.toast('Dispensa ' + h.n + ' descartada.'); if (pausas().length) CM.acts['dz-pausas'](); else { CM.modal.close(true); if (enDz()) refrescar(); }
  };
  CM.acts['dz-pausas'] = function () {
    var L = pausas().slice().reverse();
    if (!L.length) return CM.toast('No hay dispensas en pausa.', true);
    CM.modal.open({ title: 'Dispensas en pausa', wide: true, body: '<p class="hint" style="margin:0">Quedan en esta computadora. No descuentan stock ni entran a la caja hasta que se dispensan.</p>' +
      '<div class="tw"><table><thead><tr><th>N.º</th><th>Hora</th><th>Paciente</th><th class="n">Productos</th><th class="n">Donación sug.</th><th>Usuario</th><th></th></tr></thead><tbody>' + L.map(function (h) {
        return '<tr><td><b>' + esc(h.n) + '</b></td><td>' + esc(CM.fmtFH ? CM.fmtFH(h.ts) : h.ts) + '</td><td>' + esc(h.nom || '—') + '</td><td class="n">' + h.lines.length + '</td><td class="n">' + esc(money(h.total || 0)) + '</td><td>' + esc(h.user || '') + '</td>' +
          '<td><div class="acts"><button class="btn sm pri" data-act="dz-retomar" data-id="' + esc(h.id) + '">Retomar</button><button class="btn sm" data-act="dz-descartar" data-id="' + esc(h.id) + '">Descartar</button></div></td></tr>';
      }).join('') + '</tbody></table></div>', footer: '<button class="btn" type="button" data-act="modal-close">Cerrar</button>' });
  };
  d.addEventListener('keydown', function (e) {
    if (!e.altKey || e.ctrlKey || e.metaKey || !enDz() || (CM.modal && CM.modal.isOpen())) return;
    var k = (e.key || '').toLowerCase();
    if (k === 'e' || e.code === 'KeyE') { e.preventDefault(); CM.acts['dz-pausa'](); }
    else if (k === 'r' || e.code === 'KeyR') { e.preventDefault(); CM.acts['dz-pausas'](); }
  });
  CM.acts['dz-del'] = function (t) { ST.lines.splice(+t.getAttribute('data-i'), 1); refrescar(); };
  CM.acts['dz-sel'] = function (t) { ST.sel = +t.getAttribute('data-i'); Array.prototype.forEach.call(d.querySelectorAll('.dz-l'), function (x, i) { x.classList.toggle('sel', i === ST.sel); }); };
  CM.acts['dz-combo'] = function (t) {
    var i = +t.getAttribute('data-i'), q = +t.getAttribute('data-q'), r = ST.lines[i]; if (!r) return;
    var st = CM.stockLote(r.lote); if (q > st) return CM.toast('No alcanza el stock: quedan ' + cantTxt(st, CM.lote(r.lote)) + '.', true);
    r.cant = q; ST.sel = i; refrescar();
  };
  CM.acts['dz-prod'] = function (t) { ST.prod = t.getAttribute('data-p'); CM.render(); };
  CM.acts['dz-vaciar'] = function () { ST.lines = []; ST.dni = ''; ST.pq = ''; ST.indic = ''; ST.obs = ''; refrescar(); };
  d.addEventListener('input', function (e) { var k = e.target && e.target.getAttribute && e.target.getAttribute('data-dzx'); if (k) ST[k] = e.target.value; });
  /* después de dispensar, la Dispensa queda limpia para el próximo paciente */
  var fds0 = CM.forms.dispensar;
  if (fds0) CM.forms.dispensar = function (f) {
    var n0 = (CM.db.disp || []).length, r = fds0.apply(this, arguments);
    if ((CM.db.disp || []).length > n0) {
      var vs = ST.lines.filter(esV);
      ST.lines = vs; ST.dni = ''; ST.pq = ''; ST.indic = ''; ST.obs = ''; ST.sel = -1; if (enDz()) refrescar();
      if (vs.length && CM.ventaPendiente) CM.ventaPendiente();   /* la venta va después: botón «Cobrar productos de venta» dentro del modal de la dispensación, sin reemplazarlo */
    }
    return r;
  };
  CM.acts['dz-fk'] = function (t) { tecla(+t.getAttribute('data-n')); };
  d.addEventListener('input', function (e) {
    var t = e.target; if (!t) return;
    if (t.id === 'dzQ') { ST.q = t.value; var g2 = d.getElementById('dzList'); if (g2) g2.innerHTML = grilla(); }
    if (t.id === 'dzPac') { ST.pq = t.value; ST.dni = ''; var h = d.getElementById('dzPacH'); if (h) h.textContent = 'Escribí y elegí al paciente de la lista.'; pacLista(t); }
  });
  d.addEventListener('change', function (e) {
    var t = e.target; if (!t || !t.hasAttribute('data-dzc')) return;
    var i = +t.getAttribute('data-dzc'), r = ST.lines[i]; if (!r) return;
    if (esV(r)) {
      var x = CM.VTA.prod(r.ins), cv = CM.parseCant(t.value), sv = CM.VTA.stock(r.ins);
      if (isNaN(cv) || cv <= 0) CM.toast('Escribí una cantidad mayor que cero.', true);
      else if (/^u/i.test((x && x.unidad) || 'u') && Math.round(cv) !== cv) CM.toast('Las unidades se venden enteras.', true);
      else if (cv > sv) CM.toast('No alcanza el stock: quedan ' + CM.fmtNum(sv) + '.', true);
      else r.cant = cv;
      return refrescar();
    }
    var l = CM.lote(r.lote), c = CM.parseCant(t.value), st = CM.stockLote(r.lote);
    if (isNaN(c) || c <= 0) CM.toast('Escribí una cantidad mayor que cero.', true);
    else if (l.unidad !== 'g' && Math.round(c) !== c) CM.toast('Los frascos y las unidades se entregan enteros.', true);
    else if (c > st) CM.toast('No alcanza el stock: quedan ' + cantTxt(st, l) + '.', true);
    else r.cant = c;
    refrescar();
  });
  function buscarPac() {
    var i = d.getElementById('dzPac'); if (!i || !i.value.trim()) return false;
    var p = CM.resolverPac(i.value) || (pacsQue(i.value).length === 1 ? pacsQue(i.value)[0] : null); if (p) { ST.dni = p.dni; ST.pq = ''; refrescar(); return true; }
    if (pacsQue(i.value).length > 1) { CM.toast('Hay varios pacientes con ese dato: elegí el correcto de la lista.', true); pacLista(i); return false; }
    CM.toast('No se encontró el paciente «' + i.value + '». Si todavía no está registrado, creá su ficha en Pacientes.', true); return false;
  }
  d.addEventListener('keydown', function (e) {
    if (e.target && e.target.id === 'dzPac' && PL.L.length && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) { e.preventDefault(); PL.i = (PL.i + (e.key === 'ArrowDown' ? 1 : -1) + PL.L.length) % PL.L.length; pacMarca(e.target); return; }
    if (e.target && e.target.id === 'dzPac' && e.key === 'Escape') { var bx = d.getElementById('dzPacL'); if (bx && !bx.hidden) { e.preventDefault(); e.stopPropagation(); bx.hidden = true; e.target.setAttribute('aria-expanded', 'false'); } return; }
    if (e.key !== 'Enter' || !e.target) return;
    if (e.target.id === 'dzPac') { e.preventDefault(); if (PL.L.length && PL.i >= 0) elegirPac(PL.L[PL.i].dni); else buscarPac(); return; }
    if (e.target.id !== 'dzQ') return; e.preventDefault();
    var q = e.target.value.trim(); if (!q) return;
    var ex = lotesOk().filter(function (l) { return l.id.toLowerCase() === q.toLowerCase() || (l.codigo && l.codigo === q.replace(/\s+/g, '')); })[0], l = /^vr:/.test(ST.prod) ? [] : lista();
    var exV = prodsOk().filter(function (x) { return x.id.toLowerCase() === q.toLowerCase() || (x.codigo && x.codigo === q.replace(/\s+/g, '')); })[0], lv = listaV();
    var r = ex || (!exV && l.length === 1 && !lv.length ? l[0] : null), rv = !r ? (exV || (!l.length && lv.length === 1 ? lv[0] : null)) : null;
    if (r || rv) { ST.q = ''; if (r) agregar(r.id); else agregarV(rv.id); var g2 = d.getElementById('dzList'); if (g2) g2.innerHTML = grilla(); e.target.value = ''; }
    else CM.toast(l.length + lv.length ? 'Hay varios resultados: tocá el que corresponde.' : 'No se encontró «' + q + '».', true);
  });
  /* F12: abre la confirmación de siempre, ya completa con el paciente, los lotes, las cantidades y el medio */
  function confirmar() {
    if (!ST.lines.length) return CM.toast('Agregá al menos un lote.', true);
    if (soloVenta()) return CM.ventaAbrir ? CM.ventaAbrir(ST.medio) : CM.toast('La venta de otros rubros no está disponible.', true);
    if (!ST.dni) { var ip = d.getElementById('dzPac'); if (ip && ip.value.trim() && !buscarPac()) return; }
    if (!ST.dni) { CM.toast('Elegí el paciente (F8).', true); var pc = d.getElementById('dzPac'); if (pc) pc.focus(); return; }
    CM.acts.dispensar({ getAttribute: function () { return ST.dni; } });
    var f = d.getElementById('fDS'); if (!f) return;
    var LL = ST.lines.filter(function (r) { return !esV(r); });
    LL.forEach(function (r, i) { if (i > 0) CM.acts['ds-agregar'](); });
    var ks = CM.dsFilas(f);
    LL.forEach(function (r, i) {
      var k = ks[i], e = f.elements, s = e['lote' + k], c = e['cant' + k]; if (!s || !c) return;
      s.value = r.lote; s.dispatchEvent(new Event('change', { bubbles: true }));
      c.value = String(r.cant).replace('.', ','); c.dispatchEvent(new Event('input', { bubbles: true })); c.dispatchEvent(new Event('change', { bubbles: true }));
    });
    var m = f.elements.medio; if (m) { m.value = ST.medio; m.dispatchEvent(new Event('change', { bubbles: true })); }
    ['indic', 'obs'].forEach(function (k) { var x = f.elements[k]; if (x && ST[k]) { x.value = ST[k]; x.dispatchEvent(new Event('input', { bubbles: true })); } });
    if (CM.apcRecalc) CM.apcRecalc(f);
    var ob = f.elements.medio; if (ob) ob.focus();
  }
  CM.acts['dz-ok'] = confirmar;
  CM.acts['dz-huella'] = function (t) {
    if (t.dataset.busy) return; t.dataset.busy = '1'; t.disabled = true;
    CM.huellaIdentificar({ caja: d.querySelector('[data-dz-hu]') }).then(function (p) {
      delete t.dataset.busy; t.disabled = false;
      if (p && p.dni && !p.sinLegajo) { if (ST.lines.length && ST.dni && ST.dni !== p.dni && CM.dzPausar) CM.dzPausar('huella'); ST.dni = p.dni; ST.pq = ''; refrescar(); CM.toast('☝ Paciente identificado: ' + p.nombre + '.'); }
      else { CM.toast(p && p.sinLegajo ? 'La huella no está en un legajo activo. Buscalo por nombre o documento.' : 'No se encontró esa huella. Buscalo por nombre, legajo o documento.', true); var i = d.getElementById('dzPac'); if (i) i.focus(); }
    }, function (e) { delete t.dataset.busy; t.disabled = false; if (e && e.message && e.message !== 'Cancelado.') CM.toast(e.message, true); var i = d.getElementById('dzPac'); if (i) i.focus(); });
  };
  var DO = {
    medio: function (k) { ST.medio = k.m; refrescar(); if (ST.lines.length && (ST.dni || soloVenta())) confirmar(); else CM.toast('Medio elegido: ' + CM.MEDIOS[k.m] + '.'); },
    promos: function () { if (CM.acts.promos) CM.acts.promos(); }, vaciar: function () { CM.acts['dz-vaciar'](); },
    pac: function () { if (huOn() && CM.huella.listo && CM.huella.listo()) { var b = d.querySelector('[data-act="dz-huella"]'); if (b) return CM.acts['dz-huella'](b); } var i = d.getElementById('dzPac'); if (i) { i.focus(); i.select(); } },
    cant: function () { var n = ST.lines.length; if (!n) return CM.toast('Agregá un lote primero.', true); var i = d.getElementById('dzc' + (ST.sel >= 0 ? ST.sel : n - 1)); if (i) { i.focus(); i.select(); } },
    del: function () { var n = ST.lines.length; if (!n) return; ST.lines.splice(ST.sel >= 0 && ST.sel < n ? ST.sel : n - 1, 1); ST.sel = -1; refrescar(); },
    buscar: function () { var i = d.getElementById('dzQ'); if (i) { i.focus(); i.select(); } }, ok: confirmar
  };
  function tecla(n) { var k = FK[n - 1]; if (k && DO[k.a]) DO[k.a](k); }
  g.addEventListener('keydown', function (e) {
    var m = /^F(\d{1,2})$/.exec(e.key); if (!m || e.ctrlKey || e.altKey || e.metaKey) return;
    var n = +m[1]; if (n < 1 || n > 12) return;
    if (CM.modal && CM.modal.isOpen()) {
      if (n === 12) { var f = d.getElementById('fDS'); if (f) { e.preventDefault(); e.stopImmediatePropagation(); if (f.requestSubmit) f.requestSubmit(); else f.dispatchEvent(new Event('submit', { cancelable: true, bubbles: true })); } }
      return;
    }
    if (!enDz()) return;
    e.preventDefault(); e.stopImmediatePropagation(); tecla(n);
  }, true);
  /* F1 abre la Dispensa (es la única forma de dispensar); dentro de la Dispensa, F1 es Efectivo */
  var st = d.createElement('style'); st.textContent =
    '.dz-bar{display:grid;grid-template-columns:repeat(12,minmax(0,1fr));gap:6px;margin:0 0 12px;position:sticky;top:0;z-index:5;background:var(--bg);padding:6px 0}' +
    '.dz-bar .fk{border:1px solid var(--bd);background:var(--s1);border-radius:12px;padding:6px 4px;min-height:52px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;cursor:pointer;color:var(--tx);font:inherit;line-height:1.1}' +
    '.dz-bar .fk b{font-size:.8rem;font-weight:600;text-align:center}.dz-bar .fk small{font-size:.72rem;color:var(--mu)}.dz-bar .fk.on{border-color:var(--ac);box-shadow:inset 0 0 0 1px var(--ac)}' +
    '.dz-bar .fk.gold{background:var(--ac);border-color:var(--ac);color:var(--ac-ink)}.dz-bar .fk.gold small{color:var(--ac-ink)}.dz-bar .fk:focus-visible,.dz-t:focus-visible{outline:3px solid var(--ac);outline-offset:2px}' +
    '.dz{display:grid;grid-template-columns:minmax(0,1.5fr) minmax(340px,1fr);gap:14px;align-items:start}.dz-b{position:sticky;top:72px}' +
    '.dz-ch{display:flex;flex-wrap:wrap;gap:6px;margin:10px 0 2px}.dz-ch .chip{border:1px solid var(--bd);background:var(--s2);color:var(--tx);border-radius:999px;padding:6px 12px;min-height:44px;font:inherit;font-size:.9rem;cursor:pointer}.dz-ch .chip.on{background:var(--ac);color:var(--ac-ink);border-color:var(--ac)}' +
    '.dz-h{margin:16px 0 8px;font-size:1rem}.dz-g{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px;margin-top:10px}.dz-g.dz-top{grid-template-columns:repeat(auto-fill,minmax(130px,1fr))}' +
    '.dz-t{border:1px solid var(--bd);background:var(--s2);border-radius:14px;padding:10px;display:flex;flex-direction:column;align-items:flex-start;gap:3px;text-align:left;cursor:pointer;font:inherit;color:var(--tx);min-height:150px}.dz-t:hover{border-color:var(--ac)}.dz-t.sm{min-height:120px}' +
    '.dz-ic{width:100%;aspect-ratio:16/9;border-radius:10px;display:flex;align-items:center;justify-content:center;font-size:1.8rem}.dz-ic.sm{width:40px;height:40px;aspect-ratio:auto;font-size:1.2rem;flex:none}.dz-n{font-weight:600;line-height:1.25}.dz-p{font-size:1.05rem;margin-top:auto}.dz-p small{font-weight:400;color:var(--mu)}' +
    '.dz-lb{display:block;font-size:.85rem;color:var(--mu);margin:10px 0 4px}.dz-ls{display:flex;flex-direction:column;gap:8px;margin-top:8px;max-height:48vh;overflow:auto}' +
    '.dz-l{border:1px solid var(--bd);border-radius:12px;padding:8px;cursor:pointer}.dz-l.sel{border-color:var(--ac);box-shadow:inset 3px 0 0 var(--ac)}' +
    '.dz-q{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;margin-top:6px}.dz-q label{font-size:.75rem;color:var(--mu);display:flex;flex-direction:column;gap:2px}.dz-q input{text-align:right;font-size:.95rem;padding-left:6px;padding-right:6px;min-width:0}.dz-q input[readonly]{opacity:.85}' +
    '.dz-cb{display:flex;flex-wrap:wrap;gap:6px;margin-top:6px}.dz-cb .btn.on{border-color:var(--ac);box-shadow:inset 0 0 0 1px var(--ac)}.dz-pr{margin:6px 0 0}' +
    '.dz-lv{border-style:dashed}.dz-sv{margin:4px 0 0;padding:6px 10px;border-radius:10px;background:var(--s2)}' +
    '.dz-tot{margin-top:12px;font-size:1.1rem}.dz-tot b{font-size:1.8rem}.dz-go{width:100%;min-height:56px;font-size:1.1rem;justify-content:center}.dz-mob{display:none}' +
    '.dz-hurow{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin:0 0 8px}.dz-hu{min-height:52px;font-size:1rem}.dz-hu small{opacity:.75;font-weight:600}' +
    '.dz-pw{position:relative}.dz-pl{position:absolute;left:0;right:0;top:calc(100% + 4px);z-index:20;background:var(--s1);border:1px solid var(--bd2);border-radius:12px;box-shadow:var(--sh);max-height:340px;overflow:auto}' +
    '.dz-po{display:grid;grid-template-columns:1fr auto;gap:0 8px;width:100%;text-align:left;border:0;border-bottom:1px solid var(--bd);background:none;padding:9px 12px;cursor:pointer;color:var(--tx);font:inherit}.dz-po:last-child{border-bottom:0}' +
    '.dz-po b{grid-column:1}.dz-po small{grid-column:1;color:var(--mu)}.dz-po .pill{grid-column:2;grid-row:1/3;align-self:center}.dz-po.on,.dz-po:hover{background:var(--s3)}' +
    '.dz-ex{display:flex;flex-wrap:wrap;gap:6px;margin-top:10px;padding-top:10px;border-top:1px dashed var(--bd)}.dz-ex .btn.on{border-color:var(--ac);color:var(--ac)}.dz-ex kbd{font:600 .68rem/1 ui-monospace,Menlo,Consolas,monospace;padding:.15rem .35rem;border-radius:6px;border:1px solid var(--bd2);color:var(--mu)}.dz-ex .vbk-btn{margin-left:0;min-height:40px}' +
    '@media(max-width:1100px){.dz-bar{grid-template-columns:repeat(6,minmax(0,1fr))}.dz{grid-template-columns:1fr}.dz-b{position:static}}' +
    '@media(max-width:900px){.dz-bar{position:static}.dz-mob{display:flex;position:fixed;left:0;right:0;bottom:0;z-index:60;background:var(--s1);border-top:1px solid var(--bd);padding:10px 14px calc(10px + env(safe-area-inset-bottom));align-items:center;justify-content:space-between;gap:12px}' +
    '.dz-mob b{display:block;font-size:1.4rem}.dz-mob .btn{min-width:140px;min-height:48px;justify-content:center}body:has(.dz-mob) #main{padding-bottom:90px}}' +
    '@media(max-width:560px){.dz-bar{display:flex;overflow-x:auto;padding-bottom:6px}.dz-bar .fk{flex:0 0 84px}.dz-g,.dz-g.dz-top{grid-template-columns:repeat(2,minmax(0,1fr))}}';
  d.head.appendChild(st);
})(window);
