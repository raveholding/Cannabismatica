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

  /* ---------- ventas registradas (se arman desde los ingresos de caja) ---------- */
  CM.ventas = function (filtro) {
    var por = {}, anul = {};
    cmovs().forEach(function (m) { if (m.vtaAnul) anul[m.vtaAnul] = m; });
    cmovs().forEach(function (m) {
      if (!m.vta || !m.vta.id) return;
      var v = por[m.vta.id];
      if (!v) v = por[m.vta.id] = { id: m.vta.id, ts: m.ts, caja: m.caja, user: m.user, medio: m.medio, total: 0, recibido: m.vta.recibido || 0, cambio: m.vta.cambio || 0, items: [], partes: [], anulada: anul[m.vta.id] || null };
      v.total += m.cent; v.partes.push(m);
      (m.vta.items || []).forEach(function (x) { v.items.push(x); });
    });
    var out = Object.keys(por).map(function (k) { return por[k]; });
    if (filtro) out = out.filter(filtro);
    return out.sort(function (a, b) { return String(b.ts).localeCompare(String(a.ts)); });
  };
  CM.venta = function (id) { return CM.ventas(function (v) { return v.id === id; })[0] || null; };

  /* ---------- totales por rubro de una caja (abierta o cerrada) ---------- */
  function rfVenta() { var o = {}; (V() ? V().rubros() : []).forEach(function (r) { if (r.rf) o[r.rf] = r; }); return o; }
  CM.totPorRubro = function (movs) {
    var por = {}, orden = [], rv = rfVenta();
    function b(id, n) { if (!por[id]) { por[id] = { id: id, n: n, ing: 0, egr: 0, venta: !!rv[id] }; orden.push(id); } return por[id]; }
    (movs || []).forEach(function (m) {
      if (m.tipo === 'tr-ent' || m.tipo === 'tr-sal') return;   /* los traspasos no son ingresos ni egresos */
      var id = m.rubroId || m.rubroN, n = m.rubroN || '—';
      if (/^CB-/.test(m.id || '') || id === 'R-CB') { id = 'R-01'; n = 'Donaciones voluntarias'; }   /* el cambio de una donación descuenta de la dispensa */
      if (/^Venta VT-/.test(m.motivo || '') || /^Anulación de la venta VT-/.test(m.motivo || '')) b(id, n).venta = true;
      var x = b(id, n);
      if (m.tipo === 'ingreso') x.ing += m.cent; else x.egr += m.cent;
    });
    return orden.map(function (k) { var x = por[k]; x.neto = x.ing - x.egr; x.label = x.id === 'R-01' ? 'Dispensa (donaciones voluntarias)' : x.n; return x; })
      .sort(function (a, b) { return (b.id === 'R-01') - (a.id === 'R-01') || (b.venta - a.venta) || b.ing - a.ing; });
  };
  function hayVentas(movs) { return (movs || []).some(function (m) { return /^Venta VT-/.test(m.motivo || '') || rfVenta()[m.rubroId]; }); }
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
  function puedeVender() {
    if (!CM.can('dispensaciones', 'oper') || !CM.can('caja', 'oper')) { CM.toast('Tu rol no puede cobrar ventas: hace falta permiso de Dispensa y de Caja.', true); return false; }
    return true;
  }
  CM.ventaAbrir = function (medio, despues) {
    var L = lineasV(); if (!L.length || !V()) return;
    if (!puedeVender()) return;
    var cj = CM.cajaAbierta();
    if (!cj) {
      CM.modal.open({ title: 'Abrí la caja para cobrar', body: '<p style="margin:0">La venta de productos (' + L.length + ' renglón' + (L.length === 1 ? '' : 'es') + ') entra a la caja abierta de este equipo, como la dispensa. Todavía no hay una caja abierta.</p>' + (despues ? '<p class="hint">La dispensa ya quedó registrada. Los productos de venta siguen en la Dispensa para cobrarlos.</p>' : ''),
        footer: '<button class="btn" type="button" data-act="modal-close">Volver</button>' + (CM.can('caja', 'oper') && CM.acts['caja-abrir'] ? '<button class="btn pri" type="button" data-act="caja-abrir">Abrir caja</button>' : '') });
      return;
    }
    var tot = 0, filas = L.map(function (r) {
      var x = V().prod(r.ins) || { n: r.ins, precio: 0, unidad: 'u' }, rb = V().rubro(x.rubro) || {}, sub = Math.round((x.precio || 0) * r.cant); tot += sub;
      return '<tr><td>' + esc(x.n) + '<br><small class="hint">' + esc(rb.n || '') + '</small></td><td class="n">' + esc(CM.fmtNum(r.cant)) + ' ' + esc(unTxt(x.unidad, r.cant)) + '</td><td class="n">' + esc(money(x.precio)) + '</td><td class="n"><b>' + esc(money(sub)) + '</b></td></tr>';
    }).join('');
    medio = medio && CM.MEDIOS[medio] ? medio : 'efectivo';
    CM.modal.open({
      title: 'Cobrar venta de mostrador', wide: true,
      body: '<form id="fVT" data-form="vta-ok" class="f" autocomplete="off" novalidate>' +
        (despues ? '<div class="note ok">La dispensa quedó registrada. Ahora se cobran los productos de venta (sin paciente).</div>' : '<p class="hint" style="margin:0">Venta de mostrador: <b>no pide paciente</b>. Descuenta el stock y entra a ' + esc(CM.cajaNombre ? CM.cajaNombre(cj) : cj.id) + ' con el rubro de cada producto.</p>') +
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
    var e = f.elements, L = lineasV(), cj = CM.cajaAbierta(), medio = e.medio.value;
    if (!cj) return fail(f, 'medio', 'No hay una caja abierta en este equipo. Abrila primero.');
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
      items.push({ ins: x.id, n: x.n, cant: r.cant, u: x.unidad || 'u', precio: x.precio, sub: sub, rub: rb.id, rubN: rb.n, rf: rb.rf || '' });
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
    var id = CM.nextId('VT'), ts = new Date().toISOString(), grupos = {}, orden = [];
    items.forEach(function (x) { if (!grupos[x.rub]) { grupos[x.rub] = []; orden.push(x.rub); } grupos[x.rub].push(x); });
    items.forEach(function (x) { CM.addMov(V().key(x.ins), 'venta', -x.cant, id, 'Venta ' + x.rubN + ' · ' + x.n); });
    orden.forEach(function (rid, i) {
      var its = grupos[rid], rb = V().rubro(rid), rf = rb.rf ? CM.rubro(rb.rf) : null, sub = its.reduce(function (a, x) { return a + x.sub; }, 0);
      CM.db.cmovs.push({ id: CM.nextId('CM'), caja: cj.id, ts: ts, tipo: 'ingreso', cent: sub, medio: medio, rubroId: rf ? rf.id : (rb.rf || 'R-VTA'), rubroN: rf ? rf.n : 'Venta · ' + rb.n,
        motivo: 'Venta ' + id + (orden.length > 1 ? ' (' + (i + 1) + '/' + orden.length + ')' : '') + ' · ' + its.map(function (x) { return CM.fmtNum(x.cant) + ' ' + x.n; }).join(', '), user: CM.db.cfg.operador, ref: '',
        vta: { id: id, rub: rid, rubN: rb.n, items: its, total: tot, recibido: recibido, cambio: cambio } });
    });
    CM.audit('Venta de mostrador', id + ' · ' + items.map(function (x) { return CM.fmtNum(x.cant) + ' ' + x.n + ' (' + x.rubN + ')'; }).join(', ') + ' · total ' + money(tot) + ' · ' + medioL(medio) + ' · caja ' + cj.id + ' · sin paciente');
    CM.save();
    var ST = CM.dispensaST; ST.lines = ST.lines.filter(function (r) { return !r.ins; }); ST.sel = -1;
    var c = CM.tkCfg ? CM.tkCfg().cajon : 'no';
    if (CM.abrirCajon && c && c !== 'no' && (c === 'siempre' || medio === 'efectivo')) CM.abrirCajon('venta ' + id, true);
    var quiere = !!(e.tk && e.tk.checked);
    CM.modal.close(true); if (enDz()) render();
    if (quiere) setTimeout(function () { CM.acts['vta-ticket']({ getAttribute: function () { return id; } }); }, 200);
    CM.modal.open({ title: 'Venta ' + id + ' cobrada', body: '<div class="kv"><div><small>Total</small><b>' + esc(money(tot)) + '</b></div><div><small>Medio</small><b>' + esc(medioL(medio)) + '</b></div>' + (cambio ? '<div><small>Vuelto a entregar</small><b>' + esc(money(cambio)) + '</b></div>' : '') + '<div><small>Caja</small><b>' + esc(cj.id) + '</b></div></div><p class="hint">Descontó el stock y entró a la caja con su rubro.</p>',
      footer: '<button class="btn" type="button" data-act="vta-ticket" data-id="' + esc(id) + '">' + CM.icon('print') + 'Imprimir ticket</button><button class="btn pri" type="button" data-act="modal-close">Listo</button>', focus: '.md footer .pri' });
  };

  /* ---------- anular una venta (con la caja abierta): devuelve el stock y registra el egreso ---------- */
  CM.acts['vta-anular'] = function (t) {
    if (!CM.need('caja', 'edit')) return;
    var v = CM.venta(t.getAttribute('data-id')); if (!v) return CM.toast('No se encontró la venta.', true);
    if (v.anulada) return CM.toast('Esa venta ya está anulada.', true);
    var cj = cajaDe(v.caja);
    if (!cj || cj.estado !== 'abierta') return CM.modal.open({ title: 'La caja ya está cerrada', body: '<p style="margin:0">La venta ' + esc(v.id) + ' quedó en una caja cerrada y sellada. Para devolverla, registrá un egreso en la caja abierta con el rubro «' + esc(v.partes[0].rubroN) + '» y un ingreso del producto en Inventario → Venta de otros rubros.</p>', footer: '<button class="btn pri" data-act="modal-close">Entendido</button>' });
    CM.modal.open({ title: 'Anular la venta ' + v.id, body: '<form id="fVA" data-form="vta-anul" class="f" autocomplete="off" novalidate><input type="hidden" name="id" value="' + esc(v.id) + '">' +
      '<p style="margin:0">' + esc(v.items.map(function (x) { return CM.fmtNum(x.cant) + ' ' + x.n; }).join(', ')) + ' · <b>' + esc(money(v.total)) + '</b> (' + esc(medioL(v.medio)) + ')</p>' +
      '<div class="note warn">Se devuelve el stock y sale de la caja ' + esc(cj.id) + ' un egreso por ' + esc(money(v.total)) + ' con el mismo rubro. No se borra nada: queda en la auditoría.</div>' +
      fl('Motivo * (obligatorio)', '<input class="in" name="motivo" placeholder="Ej.: devolución, error de carga">') + '<p class="err" role="alert" data-err></p></form>',
      footer: '<button class="btn" type="button" data-act="modal-close">Volver</button><button class="btn bad" type="submit" form="fVA">Anular venta</button>' });
  };
  CM.forms['vta-anul'] = function (f) {
    if (!CM.need('caja', 'edit')) return;
    var v = CM.venta(f.elements.id.value), mo = f.elements.motivo.value.trim();
    if (!v || v.anulada) return fail(f, 'motivo', 'La venta ya no se puede anular.');
    var cj = cajaDe(v.caja); if (!cj || cj.estado !== 'abierta') return fail(f, 'motivo', 'La caja de esa venta ya está cerrada.');
    if (mo.length < 4) return fail(f, 'motivo', 'Escribí el motivo: es obligatorio.');
    var ts = new Date().toISOString();
    v.items.forEach(function (x) { CM.addMov(V() ? V().key(x.ins) : 'VTA:' + x.ins, 'anul-venta', x.cant, v.id, 'Anulación de la venta · ' + mo); });
    v.partes.forEach(function (m) {
      CM.db.cmovs.push({ id: CM.nextId('CM'), caja: m.caja, ts: ts, tipo: 'egreso', cent: m.cent, medio: m.medio, rubroId: m.rubroId, rubroN: m.rubroN, motivo: 'Anulación de la venta ' + v.id + ' · ' + mo, user: CM.db.cfg.operador, ref: m.id, vtaAnul: v.id });
    });
    CM.audit('Venta anulada', v.id + ' · ' + money(v.total) + ' · stock devuelto · motivo: ' + mo);
    CM.save(); CM.modal.close(true); render(); CM.toast('Venta ' + v.id + ' anulada: volvió el stock y salió el egreso de la caja.');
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
    var ab = CM.cajaAbierta && CM.cajaAbierta(), vs = CM.ventas(function (x) { return ab ? x.caja === ab.id : x.ts.slice(0, 10) === CM.hoy(); });
    var ventas = '<section class="card" style="margin-top:14px"><h2>Ventas ' + (ab ? 'de la caja abierta (' + esc(ab.id) + ')' : 'de hoy') + '</h2>' + (vs.length ? '<div class="tw"><table><thead><tr><th>N.º</th><th>Hora</th><th>Productos</th><th>Medio</th><th class="n">Total</th><th>Usuario</th><th></th></tr></thead><tbody>' + vs.map(function (x) {
      return '<tr' + (x.anulada ? ' class="anulada"' : '') + '><td><b>' + esc(x.id) + '</b>' + (x.anulada ? ' <span class="pill p-bad">Anulada</span>' : '') + '</td><td>' + esc(CM.fmtHora ? CM.fmtHora(x.ts) : x.ts) + '</td><td>' + esc(x.items.map(function (i) { return CM.fmtNum(i.cant) + ' ' + i.n; }).join(', ')) + '</td><td>' + esc(medioL(x.medio)) + '</td><td class="n">' + esc(money(x.total)) + '</td><td>' + esc(x.user || '') + '</td>' +
        '<td><div class="acts"><button class="btn sm" data-act="vta-ticket" data-id="' + esc(x.id) + '">' + CM.icon('print') + 'Ticket</button>' + (!x.anulada && CM.can('caja', 'edit') ? '<button class="btn sm bad" data-act="vta-anular" data-id="' + esc(x.id) + '">Anular</button>' : '') + '</div></td></tr>';
    }).join('') + '</tbody></table></div>' : U.tablaVacia('Todavía no hay ventas.')) + '</section>';
    return head + '<section class="card" style="margin-top:14px">' + tb + tabla + '</section>' + rubs + ventas;
  };
  CM.acts['vta-rub-tab'] = function (t) { CM.inv.vrub = t.getAttribute('data-v'); render(); };

  /* ---------- Caja: «Anular venta» en lugar de «Corregir», y totales por rubro ---------- */
  var vCaja = VIEWS.caja;
  if (vCaja) VIEWS.caja = function () {
    var h = vCaja.apply(this, arguments), ab = CM.cajaAbierta(); if (!ab) return h;
    cmovs().forEach(function (m) {
      if (m.caja !== ab.id || !(m.vta || m.vtaAnul)) return;
      var b = '<button class="btn sm" data-act="caja-corregir" data-id="' + esc(m.id) + '" aria-label="Corregir con contraasiento">Corregir</button>';
      var anulada = m.vta && cmovs().some(function (x) { return x.vtaAnul === m.vta.id; });
      h = h.replace(b, m.vta && !anulada && CM.can('caja', 'edit') ? '<button class="btn sm" data-act="vta-anular" data-id="' + esc(m.vta.id) + '">Anular venta</button>' : '');
    });
    var movs = CM.cajaMovs(ab);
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
    var r = od0.apply(this, arguments), m = cmovs().filter(function (x) { return x.id === movId; })[0];
    var vid = m && (m.vta ? m.vta.id : m.vtaAnul), v = vid ? CM.venta(vid) : null, bd = d.querySelector('#modalRoot .md .bd');
    if (v && bd && !bd.querySelector('.vt-det')) {
      bd.insertAdjacentHTML('beforeend', '<div class="vt-det"><h3>Venta de mostrador ' + esc(v.id) + (v.anulada ? ' <span class="pill p-bad">Anulada</span>' : '') + '</h3><p class="hint" style="margin:0">Sin paciente · descontó stock de Inventario → Venta de otros rubros.</p>' +
        '<div class="tw"><table><thead><tr><th>Producto</th><th>Rubro</th><th class="n">Cantidad</th><th class="n">Precio</th><th class="n">Subtotal</th></tr></thead><tbody>' + v.items.map(function (x) { return '<tr><td>' + esc(x.n) + '</td><td>' + esc(x.rubN) + '</td><td class="n">' + esc(CM.fmtNum(x.cant)) + '</td><td class="n">' + esc(money(x.precio)) + '</td><td class="n">' + esc(money(x.sub)) + '</td></tr>'; }).join('') + '</tbody></table></div>' +
        '<div class="row" style="margin-top:8px"><button class="btn sm" data-act="vta-ticket" data-id="' + esc(v.id) + '">' + CM.icon('print') + 'Ticket</button></div></div>');
    }
    return r;
  };

  var st = d.createElement('style'); st.id = 'vb-venta';
  st.textContent = '.vt-rub table td:first-child{white-space:normal}.vt-rub tr:last-child td{border-top:2px solid var(--bd)}#fVT .dz-tot b{font-size:1.6rem}';
  d.head.appendChild(st);
})(window);
