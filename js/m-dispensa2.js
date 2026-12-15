/* Sistema VB ONG · Confirmar dispensa más compacta + ticket de la ONG · 2026-12-15
   · Con 2 o más productos, cada producto queda en una sola fila (como el detalle de una tabla): preparado y lote,
     cantidad, aporte sugerido, descuento, subtotal y promoción. La primera fila hace de encabezado.
   · Abajo, en «Donación voluntaria»: «🧾 Imprimir detalle» (antes de confirmar) y «Imprimir el ticket al confirmar»
     (se recuerda en esta computadora).
   · Ticket de la ONG completo: datos de la fundación, número, fecha, quién atendió, paciente y legajo, cada producto con
     cantidad × aporte sugerido = subtotal, promociones, donación total, medio, recibido y cambio, indicación. */
(function (g) {
  'use strict';
  var CM = g.CM, d = g.document, esc = CM.esc; if (!CM || !CM.acts || !CM.acts.dispensar) return;
  var LS = 'vbong_tk_auto';
  function auto() { try { return localStorage.getItem(LS) === '1'; } catch (e) { return false; } }
  function money(c) { return CM.fmtMoney(c || 0); }
  function un(u, c) { return u === 'g' ? 'g' : u === 'frasco' ? (c === 1 ? 'frasco' : 'frascos') : (c === 1 ? 'u.' : 'u.'); }
  function ancho() { return CM.tkCfg && CM.tkCfg().ancho === 58 ? 32 : 42; }
  function pad(l, r, w) { l = String(l); r = String(r); var n = w - l.length - r.length; return n > 0 ? l + new Array(n + 1).join(' ') + r : l + ' ' + r; }
  function centro(t, w) { t = String(t); if (t.length >= w) return t; var n = Math.floor((w - t.length) / 2); return new Array(n + 1).join(' ') + t; }
  function partir(t, w) { var out = [], l = ''; String(t || '').split(/\s+/).forEach(function (p) { if ((l + ' ' + p).trim().length > w) { if (l) out.push(l); l = p; } else l = (l + ' ' + p).trim(); }); if (l) out.push(l); return out; }
  function cabecera(w) {
    var o = CM.db.ong || {}, L = [], sa = CM.sucursalActual ? CM.sucursalActual() : null, dom = (sa && sa.domicilio) || o.domicilio;
    partir(String(o.nombre || 'Fundación').toUpperCase(), w).forEach(function (x) { L.push(centro(x, w)); });
    if (sa) L.push(centro('Sucursal ' + sa.nombre, w));
    if (dom) partir(dom, w).forEach(function (x) { L.push(centro(x, w)); });
    if (sa && sa.tel) L.push(centro('Tel. ' + sa.tel, w));
    if (o.cuit) L.push(centro('CUIT ' + o.cuit, w));
    if (o.condicionIva && !/a confirmar/i.test(o.condicionIva)) L.push(centro(o.condicionIva, w));
    if (o.instagram) L.push(centro(o.instagram, w));
    return L;
  }
  function pie(w, r) { return [r, centro('Uso medicinal · Ley 27.350', w), centro('No válido como factura', w), centro('¡Gracias!', w)]; }

  /* ---------- ticket de la ONG (después de dispensar) ---------- */
  CM.ticketDispensa = function (ids) {
    var ds = ids.map(function (id) { return (CM.db.disp || []).filter(function (x) { return x.id === id; })[0]; }).filter(Boolean); if (!ds.length) return '';
    var w = ancho(), r = new Array(w + 1).join('-'), x = ds[0], p = CM.paciente(x.dni);
    var a = x.aporte ? (CM.db.aportes || []).filter(function (y) { return y.id === x.aporte; })[0] : null;
    var calcs = a ? (a.calcs || (a.calc ? [Object.assign({ lote: x.lote }, a.calc)] : [])) : [];
    var L = cabecera(w);
    L.push(r, centro('COMPROBANTE DE DISPENSA', w), pad('N.º ' + ids[0] + (ids.length > 1 ? ' (+' + (ids.length - 1) + ')' : ''), new Date(x.ts || Date.now()).toLocaleString('es-AR', { dateStyle: 'short', timeStyle: 'short' }), w));
    if (x.user) L.push('Atendió: ' + x.user);
    L.push(r);
    if (p) { L.push('Paciente: ' + (CM.U && CM.U.nombreCorto ? CM.U.nombreCorto(p.nombre) : p.nombre)); L.push('Legajo: ' + (p.leg || '—')); }
    L.push(r);
    ds.forEach(function (y) {
      partir(y.nombre, w).forEach(function (q) { L.push(q); });
      var c = calcs.filter(function (k) { return k.lote === y.lote; })[0];
      if (c && c.sug) L.push(pad('  ' + CM.fmtNum(y.cant) + ' ' + un(y.unidad, y.cant) + ' x ' + money(c.sug), money(c.sub), w));
      else L.push(pad('  ' + CM.fmtNum(y.cant) + ' ' + un(y.unidad, y.cant), '', w));
      L.push('  Lote ' + (y.lote || '—'));
      if (c && c.desc > 0) L.push(pad('  ' + (c.promo && c.promo.nombre ? c.promo.nombre : 'Promoción'), '-' + money(c.desc), w));
    });
    L.push(r);
    if (a) {
      L.push(pad('DONACIÓN VOLUNTARIA', money(a.cent), w));
      if (CM.medioTxt) L.push('Medio: ' + CM.medioTxt(a));
      if (a.recibido) L.push(pad('Recibido', money(a.recibido), w));
      if (a.cambio) L.push(pad('Cambio', money(a.cambio), w));
    } else L.push('Sin donación');
    if (x.indic) { L.push(r); partir('Indicación: ' + x.indic, w).forEach(function (q) { L.push(q); }); }
    return L.concat(pie(w, r)).join('\n');
  };
  CM.acts['disp-ticket'] = function (t) {
    var ids = String(t.getAttribute('data-ids') || '').split(',').filter(Boolean), tx = CM.ticketDispensa(ids); if (!tx) return;
    CM.audit('Ticket de dispensa', ids.join(', ')); CM.save();
    return CM.ticketImprimir ? CM.ticketImprimir('Ticket de dispensa', tx) : CM.imprimir('<pre class="tk tkp">' + esc(tx) + '</pre>');
  };

  /* ---------- detalle antes de confirmar ---------- */
  function txtSel(s) { return s && s.selectedIndex >= 0 ? s.options[s.selectedIndex].text.split(' · ')[0] : ''; }
  CM.acts['ds-detalle'] = function () {
    var f = d.getElementById('fDS'); if (!f) return;
    var e = f.elements, w = ancho(), r = new Array(w + 1).join('-'), p = CM.resolverPac(e.dni ? e.dni.value : '') || null, L = cabecera(w), hay = 0;
    L.push(r, centro('DETALLE DE DISPENSA', w), centro('(no es comprobante)', w), new Date().toLocaleString('es-AR', { dateStyle: 'short', timeStyle: 'short' }));
    if (p) L.push('Paciente: ' + (CM.U && CM.U.nombreCorto ? CM.U.nombreCorto(p.nombre) : p.nombre) + ' · ' + (p.leg || ''));
    L.push(r);
    CM.dsFilas(f).forEach(function (k) {
      var l = CM.lote(e['lote' + k] && e['lote' + k].value); if (!l) return; hay++;
      var cant = CM.parseCant ? CM.parseCant(e['cant' + k].value) : parseFloat(e['cant' + k].value), sug = e['sug' + k] && e['sug' + k].value.trim() ? CM.parseMonto(e['sug' + k].value) : 0;
      var desc = e['desc' + k] && e['desc' + k].value.trim() ? CM.parseMonto(e['desc' + k].value) : 0, row = f.querySelector('[data-dsr="' + k + '"]'), sub = row && row.querySelector('[data-apc-sub]');
      partir(l.nombre, w).forEach(function (q) { L.push(q); });
      L.push(pad('  ' + (isNaN(cant) ? '?' : CM.fmtNum(cant)) + ' ' + un(l.unidad, cant) + (sug ? ' x ' + money(sug) : ''), sub ? sub.textContent.trim() : '', w));
      L.push('  Lote ' + l.id); if (desc > 0) L.push(pad('  Promoción', '-' + money(desc), w));
    });
    if (!hay) return CM.toast('Elegí al menos un preparado.', true);
    var tot = e.aporte && e.aporte.value.trim() ? CM.parseMonto(e.aporte.value) : 0;
    L.push(r, pad('DONACIÓN SUGERIDA', money(isNaN(tot) ? 0 : tot), w));
    if (e.indic && e.indic.value.trim()) { L.push(r); partir('Indicación: ' + e.indic.value.trim(), w).forEach(function (q) { L.push(q); }); }
    var tx = L.concat(pie(w, r)).join('\n');
    return CM.ticketImprimir ? CM.ticketImprimir('Detalle de dispensa', tx) : CM.imprimir('<pre class="tk tkp">' + esc(tx) + '</pre>');
  };
  d.addEventListener('change', function (ev) { var t = ev.target; if (t && t.name === 'tkauto' && t.form && t.form.id === 'fDS') { try { localStorage.setItem(LS, t.checked ? '1' : '0'); } catch (e) { /* sin almacenamiento */ } } });

  /* botones al pie de «Donación voluntaria» */
  var abrir0 = CM.acts.dispensar;
  CM.acts.dispensar = function () {
    var r = abrir0.apply(this, arguments), f = d.getElementById('fDS');
    var fs = f && f.querySelector('fieldset'); if (fs && !f.querySelector('[data-act="ds-detalle"]'))
      fs.insertAdjacentHTML('beforeend', '<div class="row ds-tk"><button type="button" class="btn" data-act="ds-detalle">🧾 Imprimir detalle</button>' +
        '<label class="chk" style="min-height:44px;flex:1 1 260px"><input type="checkbox" name="tkauto"' + (auto() ? ' checked' : '') + '><span>Imprimir el ticket de la ONG al confirmar</span></label></div>');
    return r;
  };
  var fds0 = CM.forms.dispensar;
  CM.forms.dispensar = function (f) {
    var quiere = !!(f.elements.tkauto && f.elements.tkauto.checked), n0 = (CM.db.disp || []).length;
    var r = fds0.apply(this, arguments), nuevos = (CM.db.disp || []).slice(n0);
    if (quiere && nuevos.length) setTimeout(function () { CM.acts['disp-ticket']({ getAttribute: function () { return nuevos.map(function (x) { return x.id; }).join(','); } }); }, 250);
    return r;
  };

  /* ---------- 2 o más productos: una fila por producto ---------- */
  var st = d.createElement('style'); st.id = 'vb-ds2';
  st.textContent =
    '.md.wide:has(#fDS.ds-varios){max-width:1180px}' +
    '#fDS.ds-varios #dsFilas{border:1px solid var(--bd);border-radius:12px;overflow:hidden}' +
    '#fDS.ds-varios .ds-row{display:grid;grid-template-columns:30px minmax(190px,2.4fr) 96px 104px 96px 108px minmax(150px,1.4fr) 76px;gap:4px 8px;align-items:center;padding:6px 10px;border:0;border-bottom:1px solid var(--bd);margin:0;border-radius:0;background:none}' +
    '#fDS.ds-varios .ds-row:nth-child(odd){background:var(--s2)}#fDS.ds-varios .ds-row:last-child{border-bottom:0}' +
    '#fDS.ds-varios .ds-row>.ds-row-h,#fDS.ds-varios .ds-row>.f,#fDS.ds-varios .ds-row .apc-fila{display:contents}' +
    '#fDS.ds-varios .ds-row-h b{grid-column:1;grid-row:1/3;font-size:0;align-self:center}#fDS.ds-varios .ds-row-h b::after{content:attr(data-n);font-size:.95rem}' +
    '#fDS.ds-varios .ds-row-h .btn{grid-column:8;grid-row:2;min-height:36px;padding:0 8px}' +
    '#fDS.ds-varios .ds-row>.fl:has([data-ds-lote]){grid-column:2}#fDS.ds-varios .fl:has([name^=cant]){grid-column:3}#fDS.ds-varios .fl:has([name^=sug]){grid-column:4}' +
    '#fDS.ds-varios .fl:has([name^=desc]){grid-column:5}#fDS.ds-varios .fl:has([data-apc-sub]){grid-column:6}#fDS.ds-varios .ds-row>.fl:has([data-apc-promo]){grid-column:7}' +
    '#fDS.ds-varios .ds-row .fl{grid-row:1/3;gap:2px;font-size:11px}#fDS.ds-varios .ds-row .in{min-height:38px;padding:6px 8px;font-size:14px;border-radius:9px}' +
    '#fDS.ds-varios .ds-row .f>div:empty,#fDS.ds-varios [data-ds-cu]{display:none}#fDS.ds-varios [data-ds-disp]{font-size:11px}' +
    '#fDS.ds-varios [data-apc-rmsg]{grid-column:2/-1;grid-row:3;margin:0!important}#fDS.ds-varios [data-apc-rmsg]:empty{display:none}' +
    '#fDS.ds-varios .ds-row+.ds-row .fl>span:first-child{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}' +
    '.ds-tk{margin-top:10px;align-items:center}' +
    '@media(max-width:1000px){#fDS.ds-varios .ds-row{grid-template-columns:30px 1fr 1fr 1fr;grid-auto-rows:auto}#fDS.ds-varios .ds-row>*{grid-column:auto!important;grid-row:auto!important}#fDS.ds-varios .ds-row>.fl:has([data-ds-lote]){grid-column:2/-1!important}#fDS.ds-varios .ds-row+.ds-row .fl>span:first-child{position:static;width:auto;height:auto;clip:auto}}';
  d.head.appendChild(st);
  /* el número de la fila para la columna angosta */
  new MutationObserver(function () {
    Array.prototype.forEach.call(d.querySelectorAll('#fDS .ds-row-h b'), function (b) { var n = (b.textContent.match(/\d+/) || [''])[0]; if (b.getAttribute('data-n') !== n) b.setAttribute('data-n', n); });
  }).observe(d.getElementById('modalRoot') || d.body, { childList: true, subtree: true, characterData: true });
})(window);
