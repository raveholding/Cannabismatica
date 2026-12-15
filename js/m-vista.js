/* Sistema VB ONG · Lectura más clara en todo el sistema · 2026-12-15
   · Títulos de cada sección en MAYÚSCULA.
   · En las fichas (Datos y historia clínica, legajo, caja, configuración…): el nombre del dato en negrita y un poco más
     grande, y el dato en sí más grande y con fondo propio, para leerlo de un vistazo.
   · En el legajo: botón «Carpeta del legajo» junto a «Editar historia clínica» que lleva directo a la carpeta y sus
     documentos, sin tener que bajar. */
(function (g) {
  'use strict';
  var CM = g.CM, d = g.document; if (!CM) return;
  var st = d.createElement('style'); st.id = 'vb-vista';
  st.textContent =
    /* títulos de sección */
    '.card h2,.card>.row>h2,.card .row.sp>h2,.card>h3:first-child,.card .t h3,.dz-tk h2{text-transform:uppercase;letter-spacing:.05em;font-weight:700}' +
    '.card h2{font-size:1.02rem}.card .t h3,.card>h3:first-child{font-size:.95rem}' +
    'body.pub .card h2,body.pub .pub-s h2{text-transform:none;letter-spacing:normal}' +
    /* fichas: nombre del dato y dato */
    '.kv{gap:10px 14px}.kv>div{background:var(--s2);border:1px solid var(--bd);border-radius:12px;padding:8px 12px;min-width:0}' +
    '.kv>div>small{font-size:13px!important;font-weight:700;color:var(--tx)!important;opacity:.72;margin-bottom:3px;letter-spacing:.01em}' +
    '.kv>div>b{font-size:1.06rem;font-weight:600!important;color:var(--tx);line-height:1.35}' +
    'label.fl{font-weight:700;font-size:13.5px;color:var(--tx)}label.fl>span{opacity:.82}.dz-lb{font-weight:700;color:var(--tx)!important;opacity:.82}' +
    'th{font-weight:700}' +
    /* llegar a la carpeta: se resalta un momento */
    '[data-act=ir-carpeta]{white-space:normal;height:auto;min-height:44px;text-align:left;line-height:1.25}#carpetaLegajo{scroll-margin-top:84px}#carpetaLegajo.flash{box-shadow:0 0 0 3px var(--ac);transition:box-shadow .3s}' +
    '@media print{.kv>div{background:none;border:0;padding:2px 0}}' +
    /* tablas que entran en la pantalla (computadora): menos relleno, encabezados que pueden partirse */
    '@media (min-width:900px){#main .tw table{font-size:13.5px}#main .tw th,#main .tw td{padding:9px 8px}#main .tw th{white-space:normal!important;font-size:11px;letter-spacing:.3px;line-height:1.25}' +
    '#main td.vb-lg{min-width:150px}#main td.vb-md{min-width:88px}#main .tw td .btn.sm{padding:0 10px;min-height:34px}' +
    '#main .tw.apretada table{font-size:12.5px}#main .tw.apretada th,#main .tw.apretada td{padding:7px 6px}#main .tw.apretada td.vb-lg{min-width:120px}#main .tw.apretada td.vb-md{min-width:72px}#main .tw.apretada td small{font-size:11px}#main .tw.apretada td{overflow-wrap:anywhere}#main .tw.apretada td.nw:not(.n){white-space:normal}#main .tw.apretada td.vb-md{min-width:0}#main .grid.g2:has(>section.card>.tw table thead th:nth-child(6)){grid-template-columns:minmax(0,1fr)}}' +
    /* historial de dispensas: varios productos en una fila */
    '.ds-tab .ds-li{padding:3px 0}.ds-tab .ds-li+.ds-li{border-top:1px dashed var(--bd);margin-top:3px;padding-top:6px}.ds-tab .ds-li.anulada{opacity:.6;text-decoration:line-through}.ds-tab td.ds-acts .ds-li{min-height:44px;display:flex;align-items:center;justify-content:flex-end}';
  d.head.appendChild(st);

  /* si una tabla igual no entra, se aprieta un poco más (sin cortar datos: si sigue sin entrar, se desliza) */
  function apretar() {
    if (!g.matchMedia('(min-width:900px)').matches) return;
    Array.prototype.forEach.call(d.querySelectorAll('#main .tw'), function (w) { w.classList.remove('apretada'); if (w.scrollWidth > w.clientWidth + 2) w.classList.add('apretada'); });
  }
  var tA = 0; function luego() { clearTimeout(tA); tA = setTimeout(apretar, 80); }
  g.addEventListener('resize', luego); g.addEventListener('hashchange', luego);
  var mo = new MutationObserver(luego); function obs() { var m = d.getElementById('main'); if (m) mo.observe(m, { childList: true, subtree: false }); else setTimeout(obs, 300); } obs();
  /* filtro de paciente del historial: al elegir de la lista se aplica enseguida */
  d.addEventListener('input', function (e) {
    var t = e.target; if (!t || t.id !== 'dsPac') return;
    var ok = Array.prototype.some.call((d.getElementById('dsPacL') || { options: [] }).options, function (o) { return o.value === t.value; });
    if (ok || !t.value) { var v = t.value; CM.render(); var n = d.getElementById('dsPac'); if (n) { n.value = v; n.focus(); } }
  });
  CM.acts['ir-carpeta'] = function () {
    var c = d.getElementById('carpetaLegajo');
    if (!c) return CM.toast('La carpeta del legajo está más abajo en esta ficha.', true);
    c.scrollIntoView({ behavior: g.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
    c.classList.add('flash'); setTimeout(function () { c.classList.remove('flash'); }, 1600);
    try { c.focus({ preventScroll: true }); } catch (e) { c.focus(); }
  };
})(window);
