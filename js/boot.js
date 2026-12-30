/* Arranque: se ejecuta cuando todos los módulos ya se registraron */
(function (g) {
  'use strict';
  g.CM.boot(); g.document.documentElement.className += ' rdy';
  /* service worker (sw.js): sólo en el sitio publicado (https, no en pruebas locales) */
  try {
    if ('serviceWorker' in g.navigator && g.location.protocol === 'https:' && !/^(localhost|127\.)/.test(g.location.hostname))
      g.addEventListener('load', function () { g.navigator.serviceWorker.register('sw.js', { scope: './', updateViaCache: 'none' }).catch(function () { /* sin caché local: anda igual */ }); });
  } catch (e) { /* nada */ }
})(window);

/* Versión nueva (2026-12-30): la app instalada puede quedar abierta días con la versión vieja. Cada 5 min y al volver a la app se mira
   si hay otra publicada. Sin sesión se actualiza sola; con alguien trabajando sólo avisa, para no cortar una dispensa. */
(function (g) {
  'use strict';
  var CM = g.CM, d = document, tag = d.querySelector('script[src*="app.min.js?v="]'); if (!tag) return;
  var RE = /app\.min\.js\?v=([a-f0-9]+)/, mia = (RE.exec(tag.getAttribute('src')) || [])[1], ult = 0, hay = false; if (!mia) return;
  function escribiendo() { return CM.modal.isOpen() || [].some.call(d.querySelectorAll('main input, main textarea'), function (x) { return !/^(checkbox|radio|hidden|search)$/.test(x.type) && x.value && x.value !== x.defaultValue; }); }
  function aplicar() { if (!(CM.nube && CM.nube.ses) && !escribiendo()) { var k = 'cm.act.' + hay; try { if (sessionStorage.getItem(k)) return; sessionStorage.setItem(k, '1'); } catch (e) { return cartel(); } g.location.reload(); } else if (CM.nube && CM.nube.ses) cartel(); }
  function cartel() {
    if (d.getElementById('vbAct')) return; var b = d.createElement('div'); b.id = 'vbAct'; b.className = 'vb-nt'; b.setAttribute('role', 'status');
    b.style.cssText = 'position:fixed;left:12px;right:12px;bottom:84px;max-width:440px;margin:auto;z-index:9000';
    b.innerHTML = '<span class="vb-nt-i" aria-hidden="true">🔄</span><div><b>Hay una versión nueva del sistema</b><small>Terminá lo que estás haciendo y tocá Actualizar. Vas a tener que ingresar de nuevo.</small></div><button type="button" class="btn sm pri">Actualizar</button><button type="button" class="vb-nt-x" aria-label="Cerrar aviso">×</button>';
    b.querySelector('.pri').onclick = function () { var n = CM.nube; (n && n.ses && n.sincronizar ? Promise.resolve(n.sincronizar()) : Promise.resolve()).catch(function () { /* nada */ }).then(function () { g.location.reload(); }); };
    b.querySelector('.vb-nt-x').onclick = function () { b.remove(); };
    d.body.appendChild(b);
  }
  function mirar() {
    if (hay) return aplicar(); if (Date.now() - ult < 60000 || !navigator.onLine) return; ult = Date.now();
    fetch('index.html?t=' + ult, { cache: 'no-store' }).then(function (r) { return r.ok ? r.text() : ''; }).then(function (t) { var m = RE.exec(t); if (m && m[1] !== mia) { hay = m[1]; aplicar(); } }).catch(function () { /* sin red: después */ });
  }
  CM.mirarVersion = function () { ult = 0; mirar(); };
  if (g.navigator.serviceWorker) g.navigator.serviceWorker.addEventListener('message', function (e) { if (e.data && /^#\/[\w\/-]+$/.test(e.data.ir || '')) g.location.hash = e.data.ir; });
  g.setInterval(mirar, 300000); d.addEventListener('visibilitychange', function () { if (!d.hidden) mirar(); });
})(window);
