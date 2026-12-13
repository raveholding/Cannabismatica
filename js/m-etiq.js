/* Impresora de etiquetas de la fundación · 2026-12-13
   Modelo de Cannabismatica: Gran28 D400 (térmica directa, monocromática, 300 dpi, hasta 110 mm de ancho, USB, sin Wi-Fi).
   Imprime por el driver de Windows desde el navegador: la etiqueta sale al tamaño exacto del rollo, sin márgenes,
   en blanco y negro puro (lo que la térmica imprime bien). Lo de siempre no cambia: si no se configura,
   la etiqueta se imprime como antes. */
(function (g) {
  'use strict';
  var CM = g.CM, d = g.document; if (!CM || !CM.VIEWS) return;
  var esc = CM.esc;
  var MEDIDAS = [[100, 150], [100, 100], [100, 70], [100, 60], [100, 50], [80, 50], [70, 50], [60, 40], [58, 40], [50, 30], [40, 30]];
  var MODELO = 'Gran28 D400';
  function cfg() {
    var c = CM.db.cfg.etq;
    if (!c || typeof c !== 'object') c = CM.db.cfg.etq = { on: false, modelo: MODELO, ancho: 100, alto: 70, banda: true, copias: 1 };
    return c;
  }
  function mm2px(mm) { return mm * 96 / 25.4; }

  /* La etiqueta de la dispensa (la misma de siempre) ajustada al rollo */
  function hoja(htmlEtiqueta) {
    var c = cfg(), W = +c.ancho || 100, H = +c.alto || 70;
    /* se mide la etiqueta fuera de pantalla para calcular el zoom que la hace entrar justo en el rollo */
    var box = d.createElement('div'); box.id = 'etqMedir'; box.style.cssText = 'position:fixed;left:-9999px;top:0;width:400px';
    box.innerHTML = htmlEtiqueta; d.body.appendChild(box);
    var lb = box.querySelector('.label'), w0 = (lb && lb.offsetWidth) || 364, h0 = (lb && lb.offsetHeight) || 300;
    d.body.removeChild(box);
    var pad = 2, z = Math.min((mm2px(W - pad * 2)) / w0, (mm2px(H - pad * 2)) / h0);
    var css = '<style id="etqPage">@page{size:' + W + 'mm ' + H + 'mm;margin:0}' +
      'body.printing>*:not(#printArea):not(#etqMedir){display:none!important}body.printing #printArea{margin:0;padding:0}' +
      '.etq-hoja{width:' + W + 'mm;height:' + H + 'mm;display:flex;align-items:center;justify-content:center;overflow:hidden;page-break-after:always;break-after:page}' +
      '.etq-hoja:last-child{page-break-after:auto;break-after:auto}' +
      '.etq-hoja .doc{zoom:' + z.toFixed(3) + '}' +
      '.etq-hoja .label{-webkit-print-color-adjust:exact;print-color-adjust:exact;color:#000!important;border-color:#000!important}' +
      '.etq-hoja .label *{color:#000!important}' +
      (c.banda ? '.etq-hoja .darkband{background:#000!important}' : '.etq-hoja .darkband{background:#fff!important;border-bottom:2px solid #000}.etq-hoja .darkband img{filter:invert(1) grayscale(1) contrast(3)}') +
      '</style>';
    var n = Math.max(1, Math.min(20, +c.copias || 1)), out = '';
    for (var i = 0; i < n; i++) out += '<div class="etq-hoja">' + htmlEtiqueta + '</div>';
    return css + out;
  }

  /* imprimir la etiqueta de una dispensa: si la impresora de etiquetas está configurada, al tamaño del rollo */
  var imp0 = CM.acts['etiqueta-print'];
  CM.acts['etiqueta-print'] = function (t) {
    if (!cfg().on || !CM.etiquetaHTML) return imp0 && imp0(t);
    var dd = CM.db.disp.filter(function (x) { return x.id === t.getAttribute('data-id'); })[0]; if (!dd) return;
    CM.imprimir(hoja(CM.etiquetaHTML(dd)));
  };

  function etiquetaPrueba() {
    var ej = { id: 'PRUEBA', nombre: 'Etiqueta de prueba', cant: 10, unidad: 'g', quim: 'THC · CBD', lote: 'LOTE-PRUEBA', fecha: CM.hoy() };
    return CM.etiquetaHTML ? CM.etiquetaHTML(ej) : '<div class="doc"><div class="label"><div class="gen">Etiqueta de prueba</div></div></div>';
  }

  function tarjeta() {
    var c = cfg(), sel = c.ancho + 'x' + c.alto, hay = MEDIDAS.some(function (m) { return m[0] + 'x' + m[1] === sel; });
    return '<section class="card etq-card" style="margin-top:14px"><div class="row sp"><div><h2 style="margin:0">🏷️ Impresora de etiquetas · ' + esc(c.modelo || MODELO) + '</h2>' +
      '<p class="hint" style="margin:4px 0 0">Térmica directa · blanco y negro · 300 dpi · hasta 110 mm de ancho · por USB (sin Wi-Fi). Imprime la etiqueta de cada dispensa al tamaño exacto del rollo.</p></div>' +
      (c.on ? '<span class="pill p-ok">Configurada</span>' : '<span class="pill">Sin configurar</span>') + '</div>' +
      '<form class="f" data-form="etq-cfg" style="margin-top:12px" autocomplete="off" novalidate><div class="f f2">' +
      '<label class="fl"><span>Tamaño de la etiqueta del rollo (ancho × alto)</span><select class="in" name="medida">' +
      MEDIDAS.map(function (m) { var k = m[0] + 'x' + m[1]; return '<option value="' + k + '"' + (k === sel ? ' selected' : '') + '>' + m[0] + ' × ' + m[1] + ' mm</option>'; }).join('') +
      '<option value="otra"' + (hay ? '' : ' selected') + '>Otra medida…</option></select></label>' +
      '<label class="fl"><span>Copias por dispensa</span><input class="in num" name="copias" inputmode="numeric" value="' + esc(String(c.copias || 1)) + '"></label></div>' +
      '<div class="f f2" data-etq-otra' + (hay ? ' style="display:none"' : '') + '><label class="fl"><span>Ancho (mm)</span><input class="in num" name="ancho" inputmode="numeric" value="' + esc(String(c.ancho)) + '"></label>' +
      '<label class="fl"><span>Alto (mm)</span><input class="in num" name="alto" inputmode="numeric" value="' + esc(String(c.alto)) + '"></label></div>' +
      '<label class="chk"><input type="checkbox" name="banda"' + (c.banda ? ' checked' : '') + '><span>Banda negra con el logo (como la etiqueta actual). Sin tildar: fondo blanco, gasta menos rollo y cabezal.</span></label>' +
      '<label class="chk"><input type="checkbox" name="on"' + (c.on ? ' checked' : '') + '><span>Usar esta impresora para las etiquetas de dispensa</span></label>' +
      '<p class="err" role="alert" data-err></p><div class="row"><button class="btn pri" type="submit">Guardar</button><button class="btn" type="button" data-act="etq-prueba">' + CM.icon('print') + 'Imprimir etiqueta de prueba</button></div></form>' +
      '<details style="margin-top:12px"><summary><b>Cómo dejarla instalada (una sola vez)</b></summary><ol style="margin:8px 0 0;padding-left:20px;line-height:1.6">' +
      '<li>Conectala por USB a la PC del dispensario e instalá el driver de Windows que viene con la impresora (CD o pendrive del fabricante).</li>' +
      '<li>En Windows: Configuración → Impresoras → ' + esc(MODELO) + ' → Preferencias de impresión: elegí el mismo tamaño de etiqueta que acá y tipo de papel «etiqueta con separación (gap)». Hacé la calibración del rollo que trae el driver.</li>' +
      '<li>Tocá «Imprimir etiqueta de prueba». En la ventana de Chrome elegí la ' + esc(MODELO) + ', Márgenes: <b>Ninguno</b>, Escala: <b>Predeterminada</b>. Chrome la recuerda para las próximas.</li>' +
      '<li>Si sale cortada o corrida, revisá que el tamaño del paso 2 sea igual al de esta pantalla.</li></ol></details></section>';
  }

  var vp = CM.VIEWS.perifericos;
  if (vp) CM.VIEWS.perifericos = function () {
    var h = vp.apply(this, arguments), k = h.indexOf('<section class="card" style="margin-top:14px"><h2>Tipos de dispositivo');
    return k > 0 ? h.slice(0, k) + tarjeta() + h.slice(k) : h + tarjeta();
  };

  d.addEventListener('change', function (ev) {
    var t = ev.target; if (!t || t.name !== 'medida' || !t.closest('[data-form="etq-cfg"]')) return;
    var o = t.form.querySelector('[data-etq-otra]'); if (o) o.style.display = t.value === 'otra' ? '' : 'none';
  });
  CM.forms['etq-cfg'] = function (f) {
    if (!CM.need('ajustes', 'admin')) return;
    var e = f.elements, c = cfg(), W, H, er = f.querySelector('[data-err]');
    if (e.medida.value === 'otra') { W = +String(e.ancho.value).replace(',', '.'); H = +String(e.alto.value).replace(',', '.'); }
    else { var p = e.medida.value.split('x'); W = +p[0]; H = +p[1]; }
    if (!(W >= 20 && W <= 110) || !(H >= 15 && H <= 300)) { if (er) er.textContent = 'La medida debe ir de 20 a 110 mm de ancho (lo máximo de la impresora) y de 15 a 300 mm de alto.'; return; }
    var n = Math.round(+e.copias.value || 1); if (n < 1 || n > 20) { if (er) er.textContent = 'Copias: de 1 a 20.'; return; }
    c.ancho = W; c.alto = H; c.copias = n; c.banda = !!e.banda.checked; c.on = !!e.on.checked; c.modelo = MODELO;
    CM.audit('Configuración', 'Impresora de etiquetas ' + MODELO + ' · ' + W + '×' + H + ' mm · ' + (c.on ? 'en uso' : 'sin usar'));
    CM.save(); CM.render(); CM.toast('Impresora de etiquetas guardada.');
  };
  CM.acts['etq-prueba'] = function () {
    var f = d.querySelector('[data-form="etq-cfg"]'), c = cfg();
    if (f) {   /* prueba con lo que está en pantalla, aunque todavía no se haya guardado */
      var e = f.elements;
      if (e.medida.value !== 'otra') { var p = e.medida.value.split('x'); c = { ancho: +p[0], alto: +p[1], banda: e.banda.checked }; }
      else c = { ancho: +e.ancho.value || 100, alto: +e.alto.value || 70, banda: e.banda.checked };
    }
    var real = CM.db.cfg.etq; CM.db.cfg.etq = { on: true, ancho: c.ancho, alto: c.alto, banda: c.banda, copias: 1, modelo: MODELO };
    try { CM.imprimir(hoja(etiquetaPrueba())); } finally { CM.db.cfg.etq = real; }
  };
  CM.etqCfg = cfg;
})(window);
