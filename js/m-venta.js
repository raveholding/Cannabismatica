/* Sistema VB ONG · Venta de otros rubros (p. ej. Parafernalia) en la Dispensa · 2026-12-19
   · Los rubros de venta y sus productos son rubros e insumos del Inventario marcados «de venta» (colecciones irubros e insumos,
     sin colecciones nuevas). Cada producto tiene precio (centavos) y, opcional, código de barras.
   · Su stock va en la colección «movs» con la clave «VTA:<id>»: así el servidor controla que no quede negativo aunque vendan
     dos equipos a la vez, igual que con los lotes. No se mezcla con la trazabilidad de los lotes.
   · Se venden en la Dispensa como cualquier producto de mostrador: NO piden paciente, descuentan stock y entran a LA MISMA caja
     abierta de la dispensa, como un ingreso (colección cmovs) con el rubro financiero del rubro de venta (p. ej. «Venta ·
     Parafernalia»). Una venta con productos de dos rubros entra como un ingreso por rubro (mismo N.º de venta).
   · Arqueo, cierre, detalle del cierre e impresión A4 muestran los totales por rubro (Dispensa · Parafernalia · …). El cierre
     sellado no cambia: los totales se calculan de sus movimientos.
   · Anular una venta (con la caja todavía abierta): devuelve el stock y registra un egreso con el mismo rubro y motivo.
   · Sin rubros de venta cargados no aparece nada nuevo en la Dispensa ni en la caja: todo funciona como antes. */
(function (g) {
  'use strict';
  var CM = g.CM, d = g.document; if (!CM || !CM.VIEWS) return;
  var esc = CM.esc, U = CM.U, fl = U.fl, opt = U.opt, fail = U.fail, VIEWS = CM.VIEWS;
  var LS = 'vbong_vt_tk';
  function money(c) { return CM.fmtMoney(c || 0); }
  function V() { return CM.VTA; }
  function render() { CM.render(); }
  function medioL(k) { return (CM.MEDIOS && CM.MEDIOS[k]) || k || '—'; }
  function enDz() { return /^#\/dispensa(\b|$)/.test(g.location.hash); }
  function autoTk() { try { return localStorage.getItem(LS) === '1'; } catch (e) { return false; } }
  function cmovs() { return CM.db.cmovs || []; }
  function cajaDe(id) { return (CM.db.cajas || []).filter(function (c) { return c.id === id; })[0] || null; }
  function unTxt(u, c) { u = u || 'u'; return /^u/i.test(u) ? (c === 1 ? 'u.' : 'u.') : u; }

  /* ---------- ventas registradas (colección «ventas», como las donaciones «aportes») ----------
     Cada venta guarda su equipo (eq) y entra sola a la caja abierta de ese equipo (o a la próxima que se abra), un ingreso
     por rubro de venta («VE-<venta>»), igual que las donaciones. Así cobra quien dispensa, sin permiso de Caja.
     N.º VT-… con el contador por equipo (alinearContadores reparte el bloque de cada equipo). */
  function ventasArr() { if (!Array.isArray(CM.db.ventas)) CM.db.ventas = []; return CM.db.ventas; }
  function eqActual() { var N = CM.nube; return N && N.activa && !N.anon && CM.db._s ? (CM.db._s.eq || null) : null; }
  function cerradosRefs() { var o = {}; (CM.db.cajas || []).forEach(function (c) { if (c.estado === 'cerrada' && c.cierre) c.cierre.movs.forEach(function (m) { if (/^VE-/.test(m.id || '') && m.ref) o[m.ref] = c.id; }); }); return o; }
  function partesVenta(v) {
    var g = {}, orden = [];
    (v.items || []).forEach(function (x) { if (!g[x.rub]) { g[x.rub] = []; orden.push(x.rub); } g[x.rub].push(x); });
    return orden.map(function (rid, i) {
      var its = g[rid], x0 = its[0], rf = x0.rf ? CM.rubro(x0.rf) : null;
      return { id: 'VE-' + v.id + (orden.length > 1 ? '-' + (i + 1) : ''), ts: v.ts, tipo: 'ingreso', cent: its.reduce(function (a, x) { return a + x.sub; }, 0), medio: v.medio, rubroId: rf ? rf.id : (x0.rf || 'R-VTA'), rubroN: rf ? rf.n : (x0.rfN || 'Venta · ' + x0.rubN),
        motivo: 'Venta ' + v.id + (orden.length > 1 ? ' (' + (i + 1) + '/' + orden.length + ')' : '') + ' · ' + its.map(function (x) { return CM.fmtNum(x.cant) + ' ' + x.n; }).join(', ') + ' · sin paciente', user: v.user, ref: v.id, derivado: true, fc: false };
    });
  }
  /* Opción A (dueño, 2026-12-20): lo que cobra un equipo sin caja abierta (ventas y donaciones) entra a la CAJA PRINCIPAL
     si está abierta; si no, a la caja abierta más antigua del local. Así todo llega a un cierre con sus totales por rubro.
     Una venta entra a la próxima caja aunque se abra otro día (sólo cuenta que no esté en un cierre). */
  var INI_HUERF = '2026-12-20';   /* las donaciones sueltas anteriores a esta regla no se mueven solas */
  function abiertaDeEq(eq) { var c = (CM.db.cajas || []).filter(function (x) { return x.estado === 'abierta' && !x.principal && (eq == null || x.nro == null || x.nro === eq); }); return c.length ? c[c.length - 1] : null; }
  function cajaHuerf() {
    var p = CM.cajaPrincipal && CM.cajaPrincipal(); if (p) return p;
    var c = (CM.db.cajas || []).filter(function (x) { return x.estado === 'abierta' && !x.principal; }).sort(function (a, b) { return String(a.apTs || a.fecha).localeCompare(String(b.apTs || b.fecha)); });
    return c[0] || null;
  }
  function destVenta(v, cer) { if (cer[v.id]) return cer[v.id]; var c = abiertaDeEq(v.eq) || cajaHuerf(); return c ? c.id : ''; }
  CM.cajaHuerfanos = cajaHuerf;
  function ventasDeCaja(cj) {
    var cer = cerradosRefs();
    return ventasArr().filter(function (v) { return v.estado !== 'anulada' && !cer[v.id] && destVenta(v, cer) === cj.id; });
  }
  /* donaciones de equipos sin caja abierta (desde INI_HUERF) → caja principal o la más antigua */
  function apCerrados() { var o = {}; (CM.db.cajas || []).forEach(function (c) { if (c.estado === 'cerrada' && c.cierre) c.cierre.movs.forEach(function (m) { if (/^AP-/.test(m.id || '') && m.ref) o[m.ref] = 1; }); }); return o; }
  function aportesHuerf(cj) {
    if (!(CM.nube && CM.nube.activa) && !CM._porEquipo) return [];   /* sin nube no hay cajas por equipo: la caja ya ve todas las donaciones */
    var h = cajaHuerf(); if (!h || h.id !== cj.id) return [];
    var cer = apCerrados(), out = [];
    (CM.db.aportes || []).filter(function (a) {
      if (a.estado !== 'registrado' || a.mig || a.eq == null || cer[a.id] || !(a.fecha >= INI_HUERF)) return false;
      var own = abiertaDeEq(a.eq); return !(own && a.fecha >= own.fecha);   /* no la toma la caja de su equipo */
    }).forEach(function (a) {
      if (!cj.principal && cj.nro === a.eq && a.fecha >= cj.fecha) return;   /* ya está por la regla común */
      var partes = CM.partesAporte(a);
      partes.forEach(function (x, i) {
        out.push({ id: 'AP-' + a.id + (partes.length > 1 ? '-' + (i + 1) : ''), ts: a.ts, tipo: 'ingreso', cent: x.a, medio: x.m, rubroId: 'R-01', rubroN: 'Donaciones voluntarias', motivo: a.concepto + (partes.length > 1 ? ' (mixta ' + (i + 1) + '/' + partes.length + ')' : '') + ' · ' + (a.dni ? 'Legajo ' + CM.legDe(a.dni) : 'donante sin identificar') + ' · equipo ' + a.eq + ' sin caja', user: a.user, ref: a.id, derivado: true, fc: !!a.comp });
      });
    });
    return out;
  }
  var movs0 = CM.cajaMovs;
  CM.cajaMovs = function (cj) {
    var ms = movs0.apply(this, arguments);
    if (cj.estado === 'cerrada' && cj.cierre) return ms;
    var extra = aportesHuerf(cj); ventasDeCaja(cj).forEach(function (v) { extra = extra.concat(partesVenta(v)); });
    return extra.length ? ms.concat(extra).sort(function (a, b) { return String(a.ts).localeCompare(String(b.ts)); }) : ms;
  };
  /* las ventas no son donaciones: no van a «con / sin Factura C» */
  var tot0 = CM.totCaja;
  CM.totCaja = function (cj, movs) {
    movs = movs || CM.cajaMovs(cj);
    var t = tot0.call(this, cj, movs), v = 0;
    movs.forEach(function (m) { if (/^VE-/.test(m.id || '') && m.tipo === 'ingreso') v += m.cent; });
    if (v) { t.sinFC -= v; t.ventas = v; }
    return t;
  };
  /* caja de una venta: la cerrada que la incluye o la abierta de su equipo */
  /* caja de una venta: la cerrada que la incluye, la abierta de su equipo o la principal / más antigua (opción A) */
  function cajaDeVenta(v, cer) { return destVenta(v, cer || cerradosRefs()); }
  CM.ventas = function (filtro) {
    var cer = cerradosRefs();
    var out = ventasArr().map(function (v) {
      return { id: v.id, ts: v.ts, fecha: v.fecha, eq: v.eq, caja: cajaDeVenta(v, cer), user: v.user, medio: v.medio, total: v.total, recibido: v.recibido || 0, cambio: v.cambio || 0, items: v.items || [], rech: v.rech || [], anulada: v.estado === 'anulada' ? (v.anul || {}) : null, rec: v };
    });
    if (filtro) out = out.filter(filtro);
    return out.sort(function (a, b) { return String(b.ts).localeCompare(String(a.ts)); });
  };
  CM.venta = function (id) { return CM.ventas(function (v) { return v.id === id; })[0] || null; };
  /* la nube rechazó la baja de stock de un producto (otro equipo vendió el último a la vez): la venta queda marcada
     («stock rechazado por el servidor») y su anulación no devuelve ese stock. El cobro queda: se recibió el dinero. */
  CM.vtaRechazo = function (mv) {
    var ins = String(mv.lote || '').replace(/^VTA:/, ''), v = ventasArr().filter(function (x) { return x.id === mv.ref; })[0];
    if (!v || !(v.items || []).some(function (x) { return x.ins === ins; })) return false;
    v.rech = (v.rech || []).filter(function (x) { return x !== ins; }).concat([ins]);
    CM.audit('Venta: stock rechazado por el servidor', v.id + ' · ' + ins + ' · ' + mv.cant + ' · no había stock suficiente en el servidor; el cobro queda en la caja'); if (CM.save) CM.save();
    return true;
  };
  /* sólo se anula desde la caja abierta de este equipo en la que entró la venta (coherente con «Caja») */
  function cajaPropia(v) { var ab = CM.cajaAbierta && CM.cajaAbierta(), p = CM.cajaPrincipal && CM.cajaPrincipal(); return !!(v && ((ab && v.caja === ab.id) || (p && v.caja === p.id))); }

  /* ---------- totales por rubro de una caja (abierta o cerrada) ---------- */
  function rfVenta() { var o = {}; (V() ? V().rubros() : []).forEach(function (r) { if (r.rf) o[r.rf] = r; }); return o; }
  CM.totPorRubro = function (movs) {
    var por = {}, orden = [], rv = rfVenta();
    function b(id, n) { if (!por[id]) { por[id] = { id: id, n: n, ing: 0, egr: 0, venta: !!rv[id] }; orden.push(id); } return por[id]; }
    (movs || []).forEach(function (m) {
      if (m.tipo === 'tr-ent' || m.tipo === 'tr-sal') return;   /* los traspasos no son ingresos ni egresos */
      var id = m.rubroId || m.rubroN, n = m.rubroN || '—';
      if (/^CB-/.test(m.id || '') || id === 'R-CB') { id = 'R-01'; n = 'Donaciones voluntarias'; }   /* el cambio de una donación descuenta de la dispensa */
      if (/^VE-/.test(m.id || '') || /^Venta VT-/.test(m.motivo || '')) b(id, n).venta = true;
      var x = b(id, n);
      if (m.tipo === 'ingreso') x.ing += m.cent; else x.egr += m.cent;
    });
    return orden.map(function (k) { var x = por[k]; x.neto = x.ing - x.egr; x.label = x.id === 'R-01' ? 'Dispensa (donaciones voluntarias)' : x.n; return x; })
      .sort(function (a, b) { return (b.id === 'R-01') - (a.id === 'R-01') || (b.venta - a.venta) || b.ing - a.ing; });
  };
  function hayVentas(movs) { return (movs || []).some(function (m) { return /^VE-/.test(m.id || '') || rfVenta()[m.rubroId]; }); }
  function mostrarRubros(movs) { return !!(V() && V().hay()) || hayVentas(movs); }
  function rubrosHtml(movs, h3) {
    var L = CM.totPorRubro(movs); if (!L.length) return '';
    var ti = 0, te = 0; L.forEach(function (x) { ti += x.ing; te += x.egr; });
    return '<' + (h3 || 'h3') + ' style="margin-top:16px" class="vt-rh">Totales por rubro</' + (h3 || 'h3') + '><div class="tw vt-rub"><table><thead><tr><th>Rubro</th><th class="n">Ingresos</th><th class="n">Egresos</th><th class="n">Neto</th></tr></thead><tbody>' +
      L.map(function (x) { return '<tr><td>' + (x.venta ? '🛍️ ' : x.id === 'R-01' ? '🌿 ' : '') + esc(x.label) + '</td><td class="n">' + esc(money(x.ing)) + '</td><td class="n">' + (x.egr ? '− ' + esc(money(x.egr)) : '—') + '</td><td class="n"><b>' + esc(money(x.neto)) + '</b></td></tr>'; }).join('') +
      '<tr><td><b>Total</b></td><td class="n"><b>' + esc(money(ti)) + '</b></td><td class="n"><b>' + (te ? '− ' + esc(money(te)) : '—') + '</b></td><td class="n"><b>' + esc(money(ti - te)) + '</b></td></tr></tbody></table></div>' +
      '<p class="hint" style="margin:6px 0 0">Todos los medios. Los traspasos entre cajas no cuentan; el cambio entregado descuenta de la dispensa.</p>';
  }
  CM.vtaRubrosHtml = rubrosHtml;

  /* ---------- ticket de la venta ---------- */
  function ancho() { return CM.tkCfg && CM.tkCfg().ancho === 58 ? 32 : 42; }
  function pad(l, r, w) { l = String(l); r = String(r); var n = w - l.length - r.length; return n > 0 ? l + new Array(n + 1).join(' ') + r : l + ' ' + r; }
  function centro(t, w) { t = String(t); if (t.length >= w) return t; return new Array(Math.floor((w - t.length) / 2) + 1).join(' ') + t; }
  function partir(t, w) { var out = [], l = ''; String(t || '').split(/\s+/).forEach(function (p) { if ((l + ' ' + p).trim().length > w) { if (l) out.push(l); l = p; } else l = (l + ' ' + p).trim(); }); if (l) out.push(l); return out; }
  function cabecera(w) {
    var o = CM.db.ong || {}, L = [], sa = CM.sucursalActual ? CM.sucursalActual() : null, dom = (sa && sa.domicilio) || o.domicilio;
    partir(String(o.nombre || 'Fundación').toUpperCase(), w).forEach(function (x) { L.push(centro(x, w)); });
    if (sa) L.push(centro('Sucursal ' + sa.nombre, w));
    if (dom) partir(dom, w).forEach(function (x) { L.push(centro(x, w)); });
    if (o.cuit) L.push(centro('CUIT ' + o.cuit, w));
    return L;
  }
  CM.ventaTicket = function (id) {
    var v = CM.venta(id); if (!v) return '';
    var w = ancho(), r = new Array(w + 1).join('-'), L = cabecera(w);
    L.push(r, centro('COMPROBANTE DE VENTA', w), pad('N.º ' + v.id, new Date(v.ts).toLocaleString('es-AR', { dateStyle: 'short', timeStyle: 'short' }), w));
    if (v.user) L.push('Atendió: ' + v.user);
    L.push(r);
    v.items.forEach(function (x) {
      partir(x.n, w).forEach(function (q) { L.push(q); });
      L.push(pad('  ' + CM.fmtNum(x.cant) + ' ' + unTxt(x.u, x.cant) + ' x ' + money(x.precio), money(x.sub), w));
    });
    L.push(r, pad('TOTAL', money(v.total), w), 'Medio: ' + medioL(v.medio));
    if (v.recibido) L.push(pad('Recibido', money(v.recibido), w));
    if (v.cambio) L.push(pad('Cambio', money(v.cambio), w));
    if (v.anulada) L.push(r, centro('*** VENTA ANULADA ***', w));
    if (v.rech.length) L.push(centro('Stock rechazado por el servidor', w));
    L.push(r, centro('No válido como factura', w), centro('¡Gracias!', w));
    return L.join('\n');
  };
  CM.acts['vta-ticket'] = function (t) {
    var id = t.getAttribute('data-id'), tx = CM.ventaTicket(id); if (!tx) return CM.toast('No se encontró la venta.', true);
    CM.audit('Ticket de venta', id); CM.save();
    return CM.ticketImprimir ? CM.ticketImprimir('Ticket de venta', tx) : CM.imprimir('<pre class="tk tkp">' + esc(tx) + '</pre>');
  };

  /* ---------- cobrar la venta (F12 en la Dispensa cuando sólo hay productos de venta) ---------- */
  function lineasV() { var ST = CM.dispensaST; return ST ? ST.lines.filter(function (r) { return r && r.ins; }) : []; }
  var SRV = { ok: null, t: 0 };
  function srvListo(cb) {   /* en la nube, la venta necesita supabase/10-venta-rubros.sql (colección «ventas») */
    var N = CM.nube; if (!N || !N.activa || N.anon || !N._rpc) return true;
    if (SRV.ok === true) return true;
    try { if (localStorage.getItem('cm.ventaSrvOk') === '1') { SRV.ok = true; return true; } } catch (e) {}   /* ya dio bien una vez: se vende también sin conexión */
    if (SRV.ok === false && Date.now() - SRV.t < 60000) { CM.toast('Falta instalar en la nube la actualización «10-venta-rubros» para cobrar ventas. Avisale a Vincular Business.', true); return false; }
    N._rpc('venta_rubros_ok', {}).then(function (r) { SRV.ok = r === true; SRV.t = Date.now(); if (SRV.ok) { try { localStorage.setItem('cm.ventaSrvOk', '1'); } catch (e) {} } if (cb) cb(); }, function () { SRV.ok = false; SRV.t = Date.now(); if (cb) cb(); });
    return false;
  }
  CM.ventaSrv = SRV;
  function puedeVender() {
    if (!CM.can('dispensaciones', 'oper')) { CM.toast('Tu rol no puede cobrar ventas: hace falta el permiso de Dispensa (el mismo que para dispensar).', true); return false; }
    return true;
  }
  var VOLVER = null;   /* el modal de la dispensación, para volver a él después de cobrar (o al cancelar) */
  function volverDisp(nota) {
    var h = VOLVER; VOLVER = null; if (!h) return false;
    CM.modal.close(true); var root = d.getElementById('modalRoot'); root.innerHTML = h;
    var b = root.querySelector('.vt-pend'); if (b && nota !== null) b.outerHTML = nota || '';
    return true;
  }
  CM.ventaPendiente = function () {
    var L = lineasV(), bd = d.querySelector('#modalRoot .md .bd'); if (!L.length) return;
    var tot = L.reduce(function (a, r) { var x = V() && V().prod(r.ins); return a + (x ? Math.round((x.precio || 0) * r.cant) : 0); }, 0);
    var html = '<div class="note warn vt-pend"><b>🛍️ Faltan cobrar ' + L.length + ' producto' + (L.length === 1 ? '' : 's') + ' de venta (' + esc(money(tot)) + ').</b> Se cobran aparte, sin paciente.<div class="row" style="margin-top:8px"><button class="btn pri" type="button" data-act="vta-cobrar-pend">Cobrar productos de venta</button></div></div>';
    if (bd) bd.insertAdjacentHTML('afterbegin', html); else CM.ventaAbrir(CM.dispensaST.medio, true);
  };
  CM.acts['vta-cobrar-pend'] = function () {
    var root = d.getElementById('modalRoot'); VOLVER = root ? root.innerHTML : null;
    CM.ventaAbrir(CM.dispensaST.medio, true);
  };
  CM.ventaAbrir = function (medio, despues) {
    var L = lineasV(); if (!L.length || !V()) { VOLVER = null; return; }
    if (!puedeVender()) { VOLVER = null; return; }
    if (!srvListo(function () { CM.ventaAbrir(medio, despues); })) { if (SRV.ok === false) VOLVER = null; return; }
    var cj = CM.cajaAbierta();
    var tot = 0, filas = L.map(function (r) {
      var x = V().prod(r.ins) || { n: r.ins, precio: 0, unidad: 'u' }, rb = V().rubro(x.rubro) || {}, sub = Math.round((x.precio || 0) * r.cant); tot += sub;
      return '<tr><td>' + esc(x.n) + '<br><small class="hint">' + esc(rb.n || '') + '</small></td><td class="n">' + esc(CM.fmtNum(r.cant)) + ' ' + esc(unTxt(x.unidad, r.cant)) + '</td><td class="n">' + esc(money(x.precio)) + '</td><td class="n"><b>' + esc(money(sub)) + '</b></td></tr>';
    }).join('');
    medio = medio && CM.MEDIOS[medio] ? medio : 'efectivo';
    CM.modal.open({
      title: 'Cobrar venta de mostrador', wide: true, onClose: function () { if (VOLVER) volverDisp(null); },
      body: '<form id="fVT" data-form="vta-ok" class="f" autocomplete="off" novalidate>' +
        (despues ? '<div class="note ok">La dispensa quedó registrada. Ahora se cobran los productos de venta (sin paciente).</div>' : '<p class="hint" style="margin:0">Venta de mostrador: <b>no pide paciente</b>. Descuenta el stock y entra ' + (cj ? 'a ' + esc(CM.cajaNombre ? CM.cajaNombre(cj) : cj.id) : 'a la caja de este equipo cuando se abra (como las donaciones)') + ' con el rubro de cada producto.</p>') +
        '<div class="tw"><table><thead><tr><th>Producto</th><th class="n">Cantidad</th><th class="n">Precio</th><th class="n">Subtotal</th></tr></thead><tbody>' + filas + '</tbody></table></div>' +
        '<div class="row sp dz-tot"><span>Total</span><b data-vt-tot="' + tot + '">' + esc(money(tot)) + '</b></div>' +
        '<div class="f f2">' + fl('Medio de pago *', '<select class="in" name="medio">' + Object.keys(CM.MEDIOS).map(function (k) { return opt(k, CM.MEDIOS[k], k === medio); }).join('') + '</select>') +
        fl('Recibido en efectivo (opcional)', '<input class="in num" name="recibido" inputmode="decimal" placeholder="' + esc(money(tot)) + '"><span class="hint" data-vt-cambio aria-live="polite"></span>') + '</div>' +
        '<label class="chk"><input type="checkbox" name="tk"' + (autoTk() ? ' checked' : '') + '><span>Imprimir el ticket al cobrar</span></label>' +
        '<p class="err" role="alert" data-err></p></form>',
      footer: '<button class="btn" type="button" data-act="modal-close">Cancelar</button><button class="btn pri" type="submit" form="fVT">Cobrar ' + esc(money(tot)) + ' (F12)</button>',
      focus: '#fVT [name=medio]'
    });
    vtCambio();
  };
  function vtCambio() {
    var f = d.getElementById('fVT'); if (!f) return;
    var e = f.elements, h = f.querySelector('[data-vt-cambio]'), tot = +f.querySelector('[data-vt-tot]').getAttribute('data-vt-tot');
    var ef = e.medio.value === 'efectivo'; e.recibido.disabled = !ef; e.recibido.closest('.fl') && (e.recibido.closest('.fl').style.opacity = ef ? '' : '.55');
    if (!ef || !e.recibido.value.trim()) { h.textContent = ef ? 'Si escribís cuánto te dieron, se calcula el vuelto.' : ''; return; }
    var r = CM.parseMonto(e.recibido.value);
    h.textContent = isNaN(r) ? 'Importe inválido.' : r < tot ? 'Falta ' + money(tot - r) + '.' : 'Vuelto: ' + money(r - tot);
  }
  d.addEventListener('input', function (ev) { if (ev.target && ev.target.form && ev.target.form.id === 'fVT') vtCambio(); });
  d.addEventListener('change', function (ev) {
    var t = ev.target; if (!t || !t.form || t.form.id !== 'fVT') return;
    if (t.name === 'tk') { try { localStorage.setItem(LS, t.checked ? '1' : '0'); } catch (e) { /* sin almacenamiento */ } }
    vtCambio();
  });
  g.addEventListener('keydown', function (e) {
    if (e.key !== 'F12' || e.ctrlKey || e.altKey || e.metaKey) return;
    var f = d.getElementById('fVT') || d.getElementById('fVA'); if (!f || !CM.modal.isOpen()) return;
    e.preventDefault(); e.stopImmediatePropagation(); if (f.requestSubmit) f.requestSubmit(); else f.dispatchEvent(new Event('submit', { cancelable: true, bubbles: true }));
  }, true);

  CM.forms['vta-ok'] = function (f) {
    if (!puedeVender()) return;
    if (!srvListo()) return;
    var e = f.elements, L = lineasV(), cj = CM.cajaAbierta(), medio = e.medio.value;
    if (!L.length) return fail(f, 'medio', 'No hay productos para cobrar.');
    if (!CM.MEDIOS[medio]) return fail(f, 'medio', 'Elegí el medio de pago.');
    var items = [], tot = 0, err = '';
    L.forEach(function (r) {
      if (err) return;
      var x = V().prod(r.ins), rb = x ? V().rubro(x.rubro) : null;
      if (!x || x.activo === false || !rb) { err = 'Uno de los productos ya no está a la venta. Quitalo de la Dispensa.'; return; }
      if (!(r.cant > 0)) { err = 'Cantidad inválida en ' + x.n + '.'; return; }
      var st = V().stock(x.id); if (r.cant > st) { err = 'No alcanza el stock de ' + x.n + ': quedan ' + CM.fmtNum(st) + '.'; return; }
      if (!(x.precio > 0)) { err = x.n + ' no tiene precio cargado.'; return; }
      var sub = Math.round(x.precio * r.cant); tot += sub;
      var rf = rb.rf ? CM.rubro(rb.rf) : null;
      items.push({ ins: x.id, n: x.n, cant: r.cant, u: x.unidad || 'u', precio: x.precio, sub: sub, rub: rb.id, rubN: rb.n, rf: rb.rf || '', rfN: rf ? rf.n : 'Venta · ' + rb.n });
    });
    if (err) return fail(f, 'medio', err);
    if (!(tot > 0)) return fail(f, 'medio', 'El total tiene que ser mayor que cero.');
    var recibido = 0, cambio = 0;
    if (medio === 'efectivo' && e.recibido.value.trim()) {
      recibido = CM.parseMonto(e.recibido.value);
      if (isNaN(recibido)) return fail(f, 'recibido', 'Importe recibido inválido.');
      if (recibido < tot) return fail(f, 'recibido', 'Lo recibido es menor que el total (falta ' + money(tot - recibido) + ').');
      cambio = recibido - tot;
    }
    var id = CM.nextId('VT'), ts = new Date().toISOString();
    items.forEach(function (x) { CM.addMov(V().key(x.ins), 'venta', -x.cant, id, 'Venta ' + x.rubN + ' · ' + x.n); });
    ventasArr().push({ id: id, ts: ts, fecha: CM.hoy(), eq: eqActual(), user: CM.db.cfg.operador, medio: medio, total: tot, recibido: recibido, cambio: cambio, items: items, estado: 'registrada' });
    CM.audit('Venta de mostrador', id + ' · ' + items.map(function (x) { return CM.fmtNum(x.cant) + ' ' + x.n + ' (' + x.rubN + ')'; }).join(', ') + ' · total ' + money(tot) + ' · ' + medioL(medio) + ' · ' + (cj ? 'caja ' + cj.id : 'entra a la caja al abrirla') + ' · sin paciente');
    CM.save();
    var ST = CM.dispensaST; ST.lines = ST.lines.filter(function (r) { return !r.ins; }); ST.sel = -1;
    var c = CM.tkCfg ? CM.tkCfg().cajon : 'no';
    if (CM.abrirCajon && c && c !== 'no' && (c === 'siempre' || medio === 'efectivo')) CM.abrirCajon('venta ' + id, true);
    var quiere = !!(e.tk && e.tk.checked);
    CM.modal.close(true); if (enDz()) render();
    if (quiere) setTimeout(function () { CM.acts['vta-ticket']({ getAttribute: function (k) { return id; } }); }, 200);
    if (volverDisp('<div class="note ok vt-ok"><b>🛍️ Venta ' + esc(id) + ' cobrada:</b> ' + esc(money(tot)) + ' · ' + esc(medioL(medio)) + (cambio ? ' · <b>vuelto ' + esc(money(cambio)) + '</b>' : '') + ' <button class="btn sm" type="button" data-act="vta-ticket" data-id="' + esc(id) + '">' + CM.icon('print') + 'Ticket de la venta</button></div>')) return;
    CM.modal.open({ title: 'Venta ' + id + ' cobrada', body: '<div class="kv"><div><small>Total</small><b>' + esc(money(tot)) + '</b></div><div><small>Medio</small><b>' + esc(medioL(medio)) + '</b></div>' + (cambio ? '<div><small>Vuelto a entregar</small><b>' + esc(money(cambio)) + '</b></div>' : '') + '<div><small>Caja</small><b>' + esc(cj ? cj.id : 'al abrirla') + '</b></div></div><p class="hint">Descontó el stock y ' + (cj ? 'entró a la caja' : 'entra a la caja de este equipo cuando se abra (o a la caja principal si está abierta)') + ' con su rubro.</p>',
      footer: '<button class="btn" type="button" data-act="vta-ticket" data-id="' + esc(id) + '">' + CM.icon('print') + 'Imprimir ticket</button><button class="btn pri" type="button" data-act="modal-close">Listo</button>', focus: '.md footer .pri' });
  };

  /* ---------- anular una venta (con su caja todavía abierta, desde ese equipo): devuelve el stock y sale de la caja ---------- */
  CM.acts['vta-anular'] = function (t) {
    if (!CM.need('caja', 'edit')) return;
    var v = CM.venta(t.getAttribute('data-id')); if (!v) return CM.toast('No se encontró la venta.', true);
    if (v.anulada) return CM.toast('Esa venta ya está anulada.', true);
    var cj = cajaDe(v.caja);
    if (cj && cj.estado === 'cerrada') return CM.modal.open({ title: 'La caja ya está cerrada', body: '<p style="margin:0">La venta ' + esc(v.id) + ' quedó en la caja ' + esc(cj.id) + ', cerrada y sellada. Para devolverla, registrá un egreso en la caja abierta con el rubro de la venta y un ingreso del producto en Inventario → Venta de otros rubros.</p>', footer: '<button class="btn pri" data-act="modal-close">Entendido</button>' });
    if (!cajaPropia(v)) return CM.toast(cj ? 'Esa venta entró a ' + (CM.cajaNombre ? CM.cajaNombre(cj) : cj.id) + ': se anula desde la caja de ese equipo.' : 'Esa venta todavía no entró a ninguna caja de este equipo: se anula desde la caja de su equipo, con la caja abierta.', true);
    CM.modal.open({ title: 'Anular la venta ' + v.id, body: '<form id="fVA" data-form="vta-anul" class="f" autocomplete="off" novalidate><input type="hidden" name="id" value="' + esc(v.id) + '">' +
      (v.rech.length ? '<div class="note bad">El servidor rechazó la baja de stock de ' + esc(v.items.filter(function (x) { return v.rech.indexOf(x.ins) >= 0; }).map(function (x) { return x.n; }).join(', ')) + ': ese stock no se devuelve.</div>' : '') +
      '<p style="margin:0">' + esc(v.items.map(function (x) { return CM.fmtNum(x.cant) + ' ' + x.n; }).join(', ')) + ' · <b>' + esc(money(v.total)) + '</b> (' + esc(medioL(v.medio)) + ')</p>' +
      '<div class="note warn">Se devuelve el stock y la venta sale de la caja ' + esc(cj.id) + ' (como una donación anulada). No se borra nada: queda en la auditoría.</div>' +
      fl('Motivo * (obligatorio)', '<input class="in" name="motivo" placeholder="Ej.: devolución, error de carga">') + '<p class="err" role="alert" data-err></p></form>',
      footer: '<button class="btn" type="button" data-act="modal-close">Volver</button><button class="btn bad" type="submit" form="fVA">Anular venta</button>' });
  };
  CM.forms['vta-anul'] = function (f) {
    if (!CM.need('caja', 'edit')) return;
    var v = CM.venta(f.elements.id.value), mo = f.elements.motivo.value.trim();
    if (!v || v.anulada) return fail(f, 'motivo', 'La venta ya no se puede anular.');
    if (!cajaPropia(v)) return fail(f, 'motivo', 'Esa venta se anula desde la caja abierta de su equipo.');
    if (mo.length < 4) return fail(f, 'motivo', 'Escribí el motivo: es obligatorio.');
    var caja = v.caja;
    v.items.forEach(function (x) { if (v.rech.indexOf(x.ins) < 0) CM.addMov(V() ? V().key(x.ins) : 'VTA:' + x.ins, 'anul-venta', x.cant, v.id, 'Anulación de la venta · ' + mo); });   /* el stock rechazado por el servidor nunca salió */
    v.rec.estado = 'anulada'; v.rec.anul = { ts: new Date().toISOString(), user: CM.db.cfg.operador, motivo: mo, caja: caja };
    CM.audit('Venta anulada', v.id + ' · caja ' + caja + ' · ' + money(v.total) + (v.rech.length ? ' · stock devuelto salvo el rechazado por el servidor' : ' · stock devuelto') + ' · motivo: ' + mo);
    CM.save(); CM.modal.close(true); render(); CM.toast('Venta ' + v.id + ' anulada: volvió el stock y salió de la caja.');
  };

  /* ---------- Inventario → «Venta de otros rubros» ---------- */
  CM.vtaInventario = function () {
    var v = V(), f = CM.inv, rs = v.rubros(), ed = CM.can('inventario', 'edit');
    if (f.vrub && !v.rubro(f.vrub)) f.vrub = '';
    var head = '<section class="card"><p class="hint" style="margin:0 0 10px">Rubros que se venden en la <b>Dispensa</b> como cualquier producto de mostrador (por ejemplo <b>Parafernalia</b>: picadores, papelillos, pipas): <b>no piden paciente</b>, descuentan stock y entran a la misma caja abierta con su rubro. En el cierre de caja quedan separados por rubro.</p>' +
      '<div class="row">' + (ed ? '<button class="btn sm pri" data-act="vta-prod-nuevo" data-rub="' + esc(f.vrub || '') + '">' + CM.icon('plus') + 'Nuevo producto</button><button class="btn sm" data-act="vta-rub-nuevo">' + CM.icon('plus') + 'Nuevo rubro de venta</button>' : '') + '<a class="btn sm" href="#/dispensa">Ir a la Dispensa</a></div></section>';
    if (!rs.length) return head + '<section class="card" style="margin-top:14px">' + U.tablaVacia('Todavía no hay rubros de venta. Creá uno (por ejemplo «Parafernalia») y cargá sus productos con precio y stock.') + '</section>';
    var todos = v.prods(), items = todos.filter(function (x) { return !f.vrub || x.rubro === f.vrub; });
    var tb = '<div class="tabs" role="group">' + [['', 'Todos <span class="pill p-mu">' + todos.length + '</span>']].concat(rs.map(function (r) { return [r.id, '<span class="dot" style="background:' + esc(r.color) + '"></span>' + esc(r.n) + ' <span class="pill p-mu">' + todos.filter(function (x) { return x.rubro === r.id; }).length + '</span>']; })).map(function (i) { return '<button type="button" data-act="vta-rub-tab" data-v="' + esc(i[0]) + '" aria-pressed="' + (i[0] === (f.vrub || '')) + '">' + i[1] + '</button>'; }).join('') + '</div>';
    var tabla = items.length ? '<div class="tw"><table><thead><tr><th>Producto</th><th>Rubro</th><th class="n">Precio</th><th class="n">Stock</th><th class="n">Mínimo</th><th>Estado</th><th>Acciones</th></tr></thead><tbody>' + items.map(function (x) {
      var s = v.stock(x.id), r = v.rubro(x.rubro) || {};
      return '<tr' + (x.activo ? '' : ' class="anulada"') + '><td><b>' + esc(x.n) + '</b>' + (x.codigo ? '<br><small class="hint">' + esc(x.codigo) + '</small>' : '') + '</td><td><span class="dot" style="background:' + esc(r.color || '#ccc') + '"></span>' + esc(r.n || '—') + '</td><td class="n">' + esc(money(x.precio)) + '</td><td class="n">' + esc(CM.fmtNum(s)) + ' ' + esc(x.unidad) + '</td><td class="n">' + esc(CM.fmtNum(x.min)) + '</td><td>' + (!x.activo ? '<span class="pill p-mu">Inactivo</span>' : s <= 0 ? '<span class="pill p-bad">Sin stock</span>' : s <= x.min ? '<span class="pill p-warn">Stock bajo</span>' : '<span class="pill p-ok">Normal</span>') + '</td>' +
        '<td class="acts">' + (CM.can('inventario', 'oper') ? '<button class="btn sm" data-act="ins-mov" data-id="' + esc(x.id) + '">Ingreso / egreso</button>' : '') + '<button class="btn sm" data-act="ins-hist" data-id="' + esc(x.id) + '">Historial</button>' + (ed ? '<button class="btn sm" data-act="ins-edit" data-id="' + esc(x.id) + '">' + CM.icon('edit') + 'Editar</button>' : '') + '</td></tr>';
    }).join('') + '</tbody></table></div>' : U.tablaVacia('No hay productos en este rubro.');
    var rubs = '<section class="card" style="margin-top:14px"><h2>Rubros de venta</h2><ul class="tl">' + rs.map(function (r) {
      var n = todos.filter(function (x) { return x.rubro === r.id; }).length, rf = r.rf ? CM.rubro(r.rf) : null;
      return '<li class="rubrow"><span><span class="dot" style="background:' + esc(r.color) + '"></span><b>' + esc(r.n) + '</b> <small class="hint">' + n + ' producto(s) · en la caja: ' + esc(rf ? rf.n : 'Venta · ' + r.n) + '</small></span>' + (ed ? '<span class="acts"><button class="btn sm" data-act="irub-edit" data-id="' + esc(r.id) + '">' + CM.icon('edit') + 'Editar</button><button class="btn sm bad" data-act="irub-del" data-id="' + esc(r.id) + '">' + CM.icon('trash') + 'Eliminar</button></span>' : '') + '</li>';
    }).join('') + '</ul></section>';
    var ab = CM.cajaAbierta && CM.cajaAbierta(), vs = CM.ventas(function (x) { return ab ? (x.caja === ab.id || (x.anulada && x.anulada.caja === ab.id)) : x.fecha === CM.hoy(); });
    var ventas = '<section class="card" style="margin-top:14px"><h2>Ventas ' + (ab ? 'de la caja abierta (' + esc(ab.id) + ')' : 'de hoy') + '</h2>' + (vs.length ? '<div class="tw"><table><thead><tr><th>N.º</th><th>Hora</th><th>Productos</th><th>Medio</th><th class="n">Total</th><th>Usuario</th><th></th></tr></thead><tbody>' + vs.map(function (x) {
      return '<tr' + (x.anulada ? ' class="anulada"' : '') + '><td><b>' + esc(x.id) + '</b>' + (x.anulada ? ' <span class="pill p-bad">Anulada</span>' : '') + (x.rech.length ? ' <span class="pill p-bad">Stock rechazado por el servidor</span>' : '') + '</td><td>' + esc(CM.fmtHora ? CM.fmtHora(x.ts) : x.ts) + '</td><td>' + esc(x.items.map(function (i) { return CM.fmtNum(i.cant) + ' ' + i.n; }).join(', ')) + '</td><td>' + esc(medioL(x.medio)) + '</td><td class="n">' + esc(money(x.total)) + '</td><td>' + esc(x.user || '') + '</td>' +
        '<td><div class="acts"><button class="btn sm" data-act="vta-ticket" data-id="' + esc(x.id) + '">' + CM.icon('print') + 'Ticket</button>' + (!x.anulada && cajaPropia(x) && CM.can('caja', 'edit') ? '<button class="btn sm bad" data-act="vta-anular" data-id="' + esc(x.id) + '">Anular</button>' : '') + '</div></td></tr>';
    }).join('') + '</tbody></table></div>' : U.tablaVacia('Todavía no hay ventas.')) + '</section>';
    return head + '<section class="card" style="margin-top:14px">' + tb + tabla + '</section>' + rubs + ventas;
  };
  CM.acts['vta-rub-tab'] = function (t) { CM.inv.vrub = t.getAttribute('data-v'); render(); };

  /* ---------- Caja: «Anular venta» en lugar de «Corregir», y totales por rubro ---------- */
  var vCaja = VIEWS.caja;
  if (vCaja) VIEWS.caja = function () {
    var h = vCaja.apply(this, arguments), ab = CM.cajaAbierta(); if (!ab) return h;
    var movs = CM.cajaMovs(ab), vistos = {};
    movs.forEach(function (m) {
      if (!/^VE-/.test(m.id || '') || vistos[m.ref]) return; vistos[m.ref] = 1;
      var v = CM.venta(m.ref); if (!v) return;
      var k = 'aria-label="Ver detalle de ' + esc(m.id) + '">Ver</button>';
      if (CM.can('caja', 'edit')) h = h.replace(k, k + '<button class="btn sm" data-act="vta-anular" data-id="' + esc(v.id) + '">Anular venta</button>');
      if (v.rech.length) h = h.replace(esc(m.motivo) + ' <span class="pill p-info">Donación</span>', esc(m.motivo) + ' <span class="pill p-bad">Stock rechazado por el servidor</span>');
    });
    movs.forEach(function (m) { if (/^VE-/.test(m.id || '')) h = h.replace(esc(m.motivo) + ' <span class="pill p-info">Donación</span>', esc(m.motivo) + ' <span class="pill p-info">Venta</span>'); });
    if (mostrarRubros(movs)) {
      var k = '<p class="hint">Sólo el efectivo entra al arqueo.';
      h = h.indexOf(k) >= 0 ? h.replace(k, rubrosHtml(movs) + k) : h;
    }
    return h;
  };
  var vCierre = VIEWS.cierre;
  if (vCierre) VIEWS.cierre = function () {
    var h = vCierre.apply(this, arguments), ab = CM.cajaAbierta(); if (!ab) return h;
    var movs = CM.cajaMovs(ab); if (!mostrarRubros(movs)) return h;
    var k = '<h3 style="margin-top:16px">Ingresos por medio</h3>';
    return h.indexOf(k) >= 0 ? h.replace(k, rubrosHtml(movs) + k) : h;
  };
  /* detalle del cierre (también el que se abre solo al cerrar) */
  function trasCierre(id) {
    var c = cajaDe(id); if (!c || !c.cierre || !mostrarRubros(c.cierre.movs)) return;
    var bd = d.querySelector('#modalRoot .md .bd'); if (!bd || bd.querySelector('.vt-rub')) return;
    var h3 = Array.prototype.filter.call(bd.querySelectorAll('h3'), function (x) { return /Ingresos por medio/.test(x.textContent); })[0];
    var w = d.createElement('div'); w.innerHTML = rubrosHtml(c.cierre.movs);
    if (h3) h3.parentNode.insertBefore(w, h3); else bd.appendChild(w);
    var ft = d.querySelector('#modalRoot .md footer');
    if (ft && !ft.querySelector('[data-act="vta-cierre-tk"]')) ft.insertAdjacentHTML('afterbegin', '<button class="btn" type="button" data-act="vta-cierre-tk" data-id="' + esc(c.id) + '">🧾 Ticket del cierre</button>');
  }
  ['cc-ver', 'cierre-ok'].forEach(function (k) {
    var a0 = CM.acts[k]; if (!a0) return;
    CM.acts[k] = function (t) {
      var id = k === 'cc-ver' ? t.getAttribute('data-id') : (CM.cajaAbierta() || {}).id, r = a0.apply(this, arguments);
      if (id) trasCierre(id);
      return r;
    };
  });
  var pr0 = CM.acts['cc-print'];
  if (pr0) CM.acts['cc-print'] = function (t) {
    var c = cajaDe(t.getAttribute('data-id'));
    if (!c || !c.cierre || !mostrarRubros(c.cierre.movs)) return pr0.apply(this, arguments);
    var im = CM.imprimir;
    CM.imprimir = function (html) { var k = '<h3 style="margin:14px 0 6px">Movimientos</h3>'; return im.call(this, html.indexOf(k) >= 0 ? html.replace(k, rubrosHtml(c.cierre.movs).replace('margin-top:16px', 'margin:14px 0 6px') + k) : html); };
    try { return pr0.apply(this, arguments); } finally { CM.imprimir = im; }
  };
  /* ticket térmico del cierre con los totales por rubro */
  CM.cierreTicket = function (id) {
    var c = cajaDe(id); if (!c || !c.cierre) return '';
    var x = c.cierre, w = ancho(), r = new Array(w + 1).join('-'), L = cabecera(w);
    L.push(r, centro('CIERRE DE CAJA', w), pad(c.id, x.z || '', w), 'Cerró: ' + x.user + ' · ' + CM.fmtFH(x.ts), r);
    L.push(pad('Fondo inicial', money(x.inicial), w), pad('Ingresos', money(x.ingresos), w), pad('Egresos', money(x.egresos), w), r, 'TOTALES POR RUBRO');
    CM.totPorRubro(x.movs).forEach(function (t) { partir(t.label, w - 2).forEach(function (q, i, a) { L.push(i === a.length - 1 ? pad('  ' + q, money(t.neto), w) : '  ' + q); }); });
    L.push(r, 'INGRESOS POR MEDIO');
    Object.keys(x.porMedio || {}).forEach(function (k) { L.push(pad('  ' + medioL(k), money(x.porMedio[k]), w)); });
    L.push(r, pad('Efectivo esperado', money(x.esperadoEf), w), pad('Efectivo declarado', money(x.declaradoEf), w), pad('Diferencia', money(x.dif), w), r, 'Sello ' + String(x.hash || '').slice(0, 16), centro('Desarrollado por VINCULAR BUSINESS', w));
    return L.join('\n');
  };
  CM.acts['vta-cierre-tk'] = function (t) {
    var id = t.getAttribute('data-id'), tx = CM.cierreTicket(id); if (!tx) return;
    CM.audit('Ticket del cierre', id); CM.save();
    return CM.ticketImprimir ? CM.ticketImprimir('Cierre ' + id, tx) : CM.imprimir('<pre class="tk tkp">' + esc(tx) + '</pre>');
  };

  /* ---------- detalle de la operación (Ver) de una venta ---------- */
  var od0 = CM.opDetalle;
  if (od0) CM.opDetalle = function (movId) {
    var r = od0.apply(this, arguments), vid = /^VE-/.test(movId || '') ? String(movId).replace(/^VE-/, '').replace(/-\d+$/, '') : '';
    var v = vid ? CM.venta(vid) : null, bd = d.querySelector('#modalRoot .md .bd');
    if (v && bd && !bd.querySelector('.vt-det')) {
      bd.insertAdjacentHTML('beforeend', '<div class="vt-det"><h3>Venta de mostrador ' + esc(v.id) + (v.anulada ? ' <span class="pill p-bad">Anulada</span>' : '') + (v.rech.length ? ' <span class="pill p-bad">Stock rechazado por el servidor</span>' : '') + '</h3><p class="hint" style="margin:0">Sin paciente · descontó stock de Inventario → Venta de otros rubros.</p>' +
        '<div class="tw"><table><thead><tr><th>Producto</th><th>Rubro</th><th class="n">Cantidad</th><th class="n">Precio</th><th class="n">Subtotal</th></tr></thead><tbody>' + v.items.map(function (x) { return '<tr><td>' + esc(x.n) + '</td><td>' + esc(x.rubN) + '</td><td class="n">' + esc(CM.fmtNum(x.cant)) + '</td><td class="n">' + esc(money(x.precio)) + '</td><td class="n">' + esc(money(x.sub)) + '</td></tr>'; }).join('') + '</tbody></table></div>' +
        '<div class="row" style="margin-top:8px"><button class="btn sm" data-act="vta-ticket" data-id="' + esc(v.id) + '">' + CM.icon('print') + 'Ticket</button></div></div>');
    }
    return r;
  };

  var st = d.createElement('style'); st.id = 'vb-venta';
  st.textContent = '.vt-rub table td:first-child{white-space:normal}.vt-rub tr:last-child td{border-top:2px solid var(--bd)}#fVT .dz-tot b{font-size:1.6rem}';
  d.head.appendChild(st);
})(window);
