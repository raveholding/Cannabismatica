/* Sistema VB ONG · Diseño profesional en todas las pantallas, como Almacén RAVE V27.57 · 2026-12-05
   Sin cambiar lo que hace cada pantalla:
   1) Textos de ayuda largos plegados en «ℹ️ Ayuda» (computadora y celular). Los cortos quedan a la vista.
   2) Notas técnicas para el instalador (SQL, Supabase, Edge Functions…) plegadas en «🛠 Notas para el instalador».
   3) Se sacan de la vista las marcas internas «[VERIFICAR …]».
   4) Tablas parejas: encabezado fijo al bajar y fila resaltada al pasar el mouse.
   5) En el celular, las pantallas largas (Periféricos, Integraciones, Usuarios, Trazabilidad, Cultivo, Fidelización, Menú
      público, Importar/Exportar) muestran cada bloque como sección plegable: se ven los títulos y se abre el que se necesita.
   Dispensa, Caja e Inicio quedan como están. */
(function (g) {
  'use strict';
  var d = g.document, CM = g.CM; if (!CM) return;
  var SALTEAR = { dispensa: 1, caja: 1, inicio: 1, m: 1, acceso: 1 };
  var LARGAS = { perifericos: 1, integraciones: 1, usuarios: 1, trazabilidad: 1, cultivo: 1, fidelizacion: 1, 'menu-publico': 1, importexport: 1, nube: 1 };
  var TECH = /\.sql\b|SQL Editor|\bSupabase\b|Edge Function|service[_ ]role|\bRPC\b|migraci[oó]n|clave publicable/i;
  var ABIERTOS = {};
  function ruta() { return ((g.location.hash || '').replace(/^#\/?/, '').split(/[/?]/)[0]) || 'inicio'; }
  function chico() { return g.matchMedia('(max-width:899px)').matches; }
  function soloTexto(e) { return !e.querySelector('input,select,textarea,button,a.btn,[data-act],table,form'); }

  /* 3) marcas internas */
  function sinVerificar(raiz) {
    var w = d.createTreeWalker(raiz, NodeFilter.SHOW_TEXT, { acceptNode: function (n) { return /\[VERIFICAR/i.test(n.nodeValue) ? 1 : 2; } }), L = [];
    while (w.nextNode()) L.push(w.currentNode);
    L.forEach(function (n) { n.nodeValue = n.nodeValue.replace(/\s*\[VERIFICAR[^\]]*\]/gi, ''); });
  }
  /* 1 y 2) plegar */
  function plegar(e, clave, titulo, cls) {
    var dt = d.createElement('details'); dt.className = 'vb-ay ' + cls; dt.setAttribute('data-k', clave);
    if (ABIERTOS[clave]) dt.open = true;
    dt.innerHTML = '<summary>' + titulo + '</summary>';
    e.parentNode.insertBefore(dt, e); dt.appendChild(e);
    dt.addEventListener('toggle', function () { ABIERTOS[clave] = dt.open; });
  }
  function textos(m, r) {
    var mv = chico();
    Array.prototype.forEach.call(m.querySelectorAll('p, .note, small.hint, div.hint'), function (e) {
      if (e.dataset.vbp || e.closest('details, table, .kpi, .ov, .dz-wrap, .mv-cta, label, .chk, .card.login') || !soloTexto(e)) return;
      if (mv && e.matches('.page-h p, .hero > p')) return; /* en el celular ya los pliega la capa del celular */
      if (e.classList.contains('err') || e.getAttribute('role') === 'alert' || e.getAttribute('aria-live')) return;
      var t = (e.textContent || '').trim(); e.dataset.vbp = '1';
      if (/\bnote\b/.test(e.className) && /\b(bad|warn)\b/.test(e.className)) return; /* los avisos importantes quedan a la vista */
      if (TECH.test(t)) return plegar(e, r + '|t|' + t.slice(0, 40), '🛠 Notas para el instalador', 'vb-tec');
      if (t.length > 180) plegar(e, r + '|a|' + t.slice(0, 40), 'ℹ️ Ayuda', '');
    });
  }
  /* 5) secciones plegables en el celular */
  function secciones(m, r) {
    if (!chico() || !LARGAS[r]) return;
    var cards = Array.prototype.filter.call(m.querySelectorAll('section.card, form.card'), function (c) { return !c.parentNode.closest('section.card, form.card') && !c.classList.contains('vb-sec'); });
    if (cards.length < 3) return;
    cards.forEach(function (c, i) {
      var h = c.querySelector(':scope > h2, :scope > h3, :scope > .row > h2, :scope > .row > h3, :scope > .row.sp > h2'); if (!h) return;
      var cab = h.parentNode === c ? h : h.parentNode, k = r + '|' + (h.textContent || '').trim().slice(0, 40);
      c.classList.add('vb-sec'); cab.classList.add('vb-sec-h'); cab.setAttribute('role', 'button'); cab.setAttribute('tabindex', '0');
      var ab = k in ABIERTOS ? ABIERTOS[k] : i === 0;
      c.classList.toggle('vb-cerr', !ab); cab.setAttribute('aria-expanded', String(ab)); cab.dataset.k = k;
    });
  }
  function alternar(cab) {
    var c = cab.closest('.vb-sec'); if (!c) return;
    var ab = c.classList.toggle('vb-cerr') === false; ABIERTOS[cab.dataset.k] = ab; cab.setAttribute('aria-expanded', String(ab));
  }
  d.addEventListener('click', function (e) {
    var cab = e.target.closest && e.target.closest('.vb-sec-h'); if (!cab || e.target.closest('button, a, input, select, label')) return;
    alternar(cab);
  });
  d.addEventListener('keydown', function (e) { if ((e.key === 'Enter' || e.key === ' ') && e.target.classList && e.target.classList.contains('vb-sec-h')) { e.preventDefault(); alternar(e.target); } });

  var pend = 0, obs;
  function pasar() {
    pend = 0;
    try {
      var r = ruta(), m = d.getElementById('main'), mr = d.getElementById('modalRoot');
      if (m) sinVerificar(m); if (mr) sinVerificar(mr);
      if (!m || SALTEAR[r] || d.body.classList.contains('pub')) return;
      textos(m, r); secciones(m, r);
    } catch (e) { /* nada */ } finally { if (obs) obs.takeRecords(); }
  }
  obs = new MutationObserver(function () { if (!pend) pend = g.requestAnimationFrame(pasar); });
  obs.observe(d.body, { childList: true, subtree: true, characterData: false });
  g.addEventListener('hashchange', function () { setTimeout(pasar, 0); });

  var st = d.createElement('style'); st.textContent =
    'details.vb-ay{margin:6px 0;border:1px solid var(--bd);border-radius:12px;background:var(--s2);padding:0 12px}' +
    'details.vb-ay>summary{cursor:pointer;list-style:none;padding:8px 0;font-size:.9rem;font-weight:600;color:var(--mu)}details.vb-ay>summary::-webkit-details-marker{display:none}' +
    'details.vb-ay>summary::after{content:" ▾";font-size:.8em}details.vb-ay[open]>summary::after{content:" ▴"}' +
    'details.vb-ay[open]{padding-bottom:10px}details.vb-ay>p,details.vb-ay>.note,details.vb-ay>.hint{margin:0}' +
    'details.vb-tec{opacity:.9}details.vb-ay:not([open]){display:inline-block;margin-right:8px}' +
    '@media (min-width:900px){#main table thead th{position:sticky;top:0;z-index:1;background:var(--s1)}#main table tbody tr:hover>td{background:var(--s2)}}' +
    '.vb-sec-h{cursor:pointer;position:relative;padding-right:28px!important;user-select:none}' +
    '.vb-sec-h::after{content:"▾";position:absolute;right:4px;top:50%;transform:translateY(-50%);color:var(--mu);font-size:14px;transition:transform .15s}' +
    '.vb-sec.vb-cerr .vb-sec-h::after{transform:translateY(-50%) rotate(-90deg)}' +
    '.vb-sec.vb-cerr>:not(.vb-sec-h){display:none!important}.vb-sec.vb-cerr{padding-top:14px;padding-bottom:14px}.vb-sec.vb-cerr .vb-sec-h{margin:0!important}';
  d.head.appendChild(st);
  setTimeout(pasar, 0);
})(window);
