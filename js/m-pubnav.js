/* Sistema VB ONG · Encabezado del menú público sin textos cortados · 2026-12-05
   Si las secciones no entran en el ancho de la pantalla, las que sobran pasan a un botón «Más ▾» (en inglés «More ▾»).
   Nada se quita: cada sección sigue llevando al mismo lugar. En el celular el encabezado queda como estaba. */
(function (g) {
  'use strict';
  var d = g.document;
  function cerrar(w) { (w ? [w] : d.querySelectorAll('.pub-mas')).forEach(function (x) { x.classList.remove('open'); var b = x.querySelector('.pub-mas-b'); if (b) b.setAttribute('aria-expanded', 'false'); }); }
  var obs;
  function acomodar() { try { acomodar0(); } finally { if (obs) obs.takeRecords(); } }
  function acomodar0() {
    var h = d.querySelector('.pub-h'), nav = h && h.querySelector('.pub-nav'); if (!nav) return;
    var w = h.querySelector('.pub-mas'), lista = w && w.querySelector('.pub-mas-l');
    if (lista) while (lista.firstChild) nav.appendChild(lista.firstChild); /* vuelve todo al menú */
    if (w) w.hidden = true;
    if (getComputedStyle(nav).display === 'none' || nav.scrollWidth <= nav.clientWidth + 1) return;
    if (!w) {
      var en = (h.closest('[lang]') || d.documentElement).getAttribute('lang') === 'en';
      w = d.createElement('div'); w.className = 'pub-mas';
      w.innerHTML = '<button type="button" class="pub-mas-b" aria-haspopup="true" aria-expanded="false">' + (en ? 'More' : 'Más') + ' <span aria-hidden="true">▾</span></button><div class="pub-mas-l" role="menu"></div>';
      nav.parentNode.insertBefore(w, nav.nextSibling); lista = w.querySelector('.pub-mas-l');
    }
    w.hidden = false;
    var n = 0;
    while (nav.scrollWidth > nav.clientWidth + 1 && nav.children.length > 1 && n++ < 20) lista.insertBefore(nav.lastElementChild, lista.firstChild);
  }
  d.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('.pub-mas-b'), w = b && b.parentNode;
    if (b) { var ab = !w.classList.contains('open'); cerrar(); if (ab) { w.classList.add('open'); b.setAttribute('aria-expanded', 'true'); } return; }
    if (!(e.target.closest && e.target.closest('.pub-mas'))) cerrar();
    else if (e.target.closest('.pub-mas-l button,.pub-mas-l a')) setTimeout(function () { cerrar(); }, 0);
  });
  d.addEventListener('keydown', function (e) { if (e.key === 'Escape') cerrar(); });
  var t = 0;
  function luego() { if (t) return; t = g.requestAnimationFrame(function () { t = 0; acomodar(); }); }
  obs = new MutationObserver(function (m) {
    for (var i = 0; i < m.length; i++) { var x = m[i].target; if (!(x.closest && x.closest('.pub-mas'))) return luego(); }
  }).observe(d.body, { childList: true, subtree: true });
  g.addEventListener('resize', luego);
  if (d.fonts && d.fonts.ready) d.fonts.ready.then(luego);
  var st = d.createElement('style'); st.textContent =
    '.pub-nav{min-width:0}' +
    '.pub-mas{position:relative;flex:none}.pub-mas[hidden]{display:none}' +
    '.pub-mas-b{min-height:44px;padding:0 14px;border:0;background:none;color:var(--mu);cursor:pointer;font:inherit;font-weight:500;white-space:nowrap;border-radius:99px}' +
    '.pub-mas-b:hover,.pub-mas.open .pub-mas-b{color:var(--ac)}' +
    '.pub-mas-l{display:none;position:absolute;right:0;top:calc(100% + 6px);min-width:220px;padding:6px;border:1px solid var(--bd2);border-radius:14px;background:var(--s1);box-shadow:var(--sh);z-index:60}' +
    '.pub-mas.open .pub-mas-l{display:grid;gap:2px}' +
    '.pub-mas-l button{all:unset;box-sizing:border-box;display:block;width:100%;padding:11px 14px;border-radius:10px;cursor:pointer;color:var(--tx);white-space:nowrap}' +
    '.pub-mas-l button:hover,.pub-mas-l button:focus-visible{background:var(--s2);color:var(--ac)}' +
    '@media (max-width:640px){.pub-mas{display:none!important}}';
  d.head.appendChild(st);
})(window);
