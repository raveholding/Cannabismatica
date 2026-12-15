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
    '#carpetaLegajo{scroll-margin-top:84px}#carpetaLegajo.flash{box-shadow:0 0 0 3px var(--ac);transition:box-shadow .3s}' +
    '@media print{.kv>div{background:none;border:0;padding:2px 0}}';
  d.head.appendChild(st);

  CM.acts['ir-carpeta'] = function () {
    var c = d.getElementById('carpetaLegajo');
    if (!c) return CM.toast('La carpeta del legajo está más abajo en esta ficha.', true);
    c.scrollIntoView({ behavior: g.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
    c.classList.add('flash'); setTimeout(function () { c.classList.remove('flash'); }, 1600);
    try { c.focus({ preventScroll: true }); } catch (e) { c.focus(); }
  };
})(window);
