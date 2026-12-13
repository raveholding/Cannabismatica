/* Sistema VB ONG · Celular más simple, como el Sistema Vincular Business · 2026-12-05
   Sólo cambia cómo se ve en pantallas chicas (menos de 900 px); en la computadora todo queda igual.
   · Barra de abajo fija con 5 botones grandes: Inicio · Dispensa · Pacientes · Caja (o Donaciones) · Más.
     «Más» abre todas las pantallas ordenadas por sección (las mismas del menú, con sus permisos y avisos).
   · Las tablas pasan a tarjetas (cada dato con su título), sin deslizar de costado.
   · Indicadores de a dos por fila, textos de ayuda largos plegados («Ver más»), barra de arriba sin botones repetidos.
   No se quita ninguna función: todo sigue en el mismo lugar, sólo ordenado para el dedo. */
(function (g) {
  'use strict';
  /* rótulos por columna real; entiende encabezados de dos filas (rowspan/colspan): «Riego · PH», «R. Off · EC» */
  function rotulos(t) {
    var filas = t.querySelectorAll('thead tr'), grid = [], ocupa = [];
    Array.prototype.forEach.call(filas, function (tr, r) {
      var c = 0;
      Array.prototype.forEach.call(tr.cells, function (h) {
        while (ocupa[r] && ocupa[r][c]) c++;
        var cs = +h.getAttribute('colspan') || 1, rs = +h.getAttribute('rowspan') || 1, tx = (h.textContent || '').replace(/[↑↓↕⇅]/g, '').trim();
        for (var i = 0; i < cs; i++) { (grid[c + i] = grid[c + i] || []).push({ tx: tx, grupo: cs > 1 }); for (var j = 1; j < rs; j++) { (ocupa[r + j] = ocupa[r + j] || [])[c + i] = 1; } }
        c += cs;
      });
    });
    return grid.map(function (col) { return col.map(function (x) { return x.tx; }).filter(Boolean).join(' · '); });
  }

  var CM = g.CM, d = g.document; if (!CM) return;
  var MQ = g.matchMedia('(max-width:899px)');
  function esMovil() { return MQ.matches && !d.body.classList.contains('pub'); }
  var FIJOS = [['dispensa'], ['reprocann'], ['pacientes'], ['solicitudes'], ['inicio']];   /* 2026-12-13: Dispensa · REPROCANN · Pacientes · Historia clínica (solicitudes) · Más; Inicio sólo si falta alguno por permisos */

  /* ---------- barra de abajo ---------- */
  function linkDe(k) { return d.querySelector('#nav a[href="#/' + k + '"]'); }
  function tabHtml(a, k) {
    var badge = a.querySelector('.nav-badge');
    return '<a href="#/' + k + '" class="mv-t"' + (a.getAttribute('aria-current') ? ' aria-current="page"' : '') + '>' + (a.querySelector('svg') ? a.querySelector('svg').outerHTML : '') +
      '<span>' + CM.esc(k === 'caja' ? 'Caja' : k === 'solicitudes' ? 'Historia clínica' : k === 'reprocann' ? 'REPROCANN' : (a.textContent || '').replace(/\d+\s*pendientes?$/, '').trim().split(' (')[0]) + '</span>' + (badge ? '<b class="mv-b">' + CM.esc(badge.textContent) + '</b>' : '') + '</a>';
  }
  function barra() {
    var bar = d.getElementById('mvTab');
    if (!esMovil() || !d.querySelector('#nav a')) { if (bar) bar.remove(); d.body.classList.remove('mv-on'); return; }
    var usados = {}, html = '';
    var nFij = 0; FIJOS.forEach(function (op) { if (nFij >= 4) return; for (var i = 0; i < op.length; i++) { var a = linkDe(op[i]); if (a) { html += tabHtml(a, op[i]); usados[op[i]] = 1; nFij++; return; } } });
    var cur = d.querySelector('#nav a[aria-current="page"]'), enMas = cur && !usados[(cur.getAttribute('href') || '').slice(2)];
    var pend = Array.prototype.reduce.call(d.querySelectorAll('#nav a .nav-badge'), function (s, b) { var a = b.closest('a'); return s + (a && usados[(a.getAttribute('href') || '').slice(2)] ? 0 : (+b.textContent || 0)); }, 0);
    html += '<button type="button" class="mv-t" data-act="mv-mas" aria-haspopup="dialog"' + (enMas ? ' aria-current="page"' : '') + '>' + '<svg class="i" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg>' + '<span>Más</span>' + (pend ? '<b class="mv-b">' + pend + '</b>' : '') + '</button>';
    if (!bar) { bar = d.createElement('nav'); bar.id = 'mvTab'; bar.setAttribute('aria-label', 'Menú principal'); d.body.appendChild(bar); }
    if (bar._h !== html) { bar._h = html; bar.innerHTML = html; bar.style.setProperty('--mv-n', String(bar.children.length)); } /* sólo si cambió (evita repintar sin fin); columnas según los botones que ve ese rol */
    d.body.classList.add('mv-on');
  }
  /* «Más»: todas las pantallas por sección */
  CM.acts['mv-mas'] = function () {
    var out = '', sec = '';
    Array.prototype.forEach.call(d.querySelectorAll('#nav .nav-h, #nav .nav-gh, #nav a[href^="#/"]'), function (el) {
      if (!el.matches('a')) { sec = (el.getAttribute('data-g') || el.textContent || '').trim(); return; }
      if (sec !== null) { out += (out ? '</div>' : '') + '<h3 class="mv-sh">' + CM.esc(sec || 'Principal') + '</h3><div class="mv-g">'; sec = null; }
      var c = el.cloneNode(true); c.className = 'mv-i'; c.removeAttribute('tabindex'); out += c.outerHTML;
    });
    out += out ? '</div>' : '';
    CM.modal.open({ title: 'Todas las pantallas', body: cuenta() + '<div class="mv-mas">' + out + '</div>', footer: '<button class="btn" data-act="modal-close">Cerrar</button>' });
    var r = d.getElementById('modalRoot'); if (r) r.classList.add('mv-full');
  };
  /* «Cuenta» arriba de «Más»: persona, estado de la nube, Mi clave, Tema y Salir (en el celular no entran arriba) */
  function cuenta() {
    var u = CM.usuarioActual && CM.usuarioActual(), sc = d.getElementById('syncChip'), h = '';
    if (u) h += '<div class="mv-u"><b>' + CM.esc(u.nombre || '') + '</b><small>' + CM.esc((CM.ROLES && CM.ROLES[u.rol]) || u.rol || '') + '</small></div>';
    if (sc && !sc.hidden && sc.textContent) h += '<span class="' + CM.esc(sc.className) + '">' + CM.esc(sc.textContent) + '</span>';
    var bt = '';
    if (d.querySelector('#userChip [data-act="mi-clave"]')) bt += '<button type="button" class="btn" data-act="mi-clave">🔑 Mi clave</button>';
    if (d.getElementById('btnTema')) bt += '<button type="button" class="btn" data-act="tema-ciclo" data-mv-tema>' + CM.esc(temaTxt()) + '</button>';
    if (d.querySelector('#userChip [data-act="salir"]')) bt += '<button type="button" class="btn" data-act="salir">Salir</button>';
    if (!h && !bt) return '';
    return '<section class="mv-cta" aria-label="Mi cuenta">' + (h ? '<div class="mv-ch">' + h + '</div>' : '') + (bt ? '<div class="mv-cb">' + bt + '</div>' : '') + '</section>';
  }
  function temaTxt() { var t = d.documentElement.getAttribute('data-tema'); return t === 'claro' ? '☀️ Tema claro' : t === 'oscuro' ? '🌙 Tema oscuro' : '🌓 Tema'; }
  d.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-mv-tema]'); if (!b) return;
    setTimeout(function () { b.textContent = temaTxt(); }, 0);
  });
  /* la hoja completa es sólo para «Más»: cualquier otra ventana vuelve a su forma normal */
  ['open', 'close'].forEach(function (k) {
    var f = CM.modal && CM.modal[k]; if (!f) return;
    CM.modal[k] = function () { var r = d.getElementById('modalRoot'); if (r) r.classList.remove('mv-full'); return f.apply(this, arguments); };
  });
  d.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('.mv-mas a'); if (!a) return;
    if (CM.modal && CM.modal.isOpen()) CM.modal.close(true);
  });

  /* ---------- tablas como tarjetas ---------- */
  function tarjetas() {
    if (!esMovil()) return;
    Array.prototype.forEach.call(d.querySelectorAll('#main table, #modalRoot table'), function (t) {
      if (t.dataset.mv === '1' && !t.querySelector('tbody tr:not([data-mv])')) return;
      var th = rotulos(t);
      if (!th.length) return;
      var filas = t.querySelectorAll('tbody tr').length, campos = t.querySelectorAll('tbody select, tbody input:not([type=checkbox]):not([type=hidden])').length;
      if (filas && campos > filas * 3) { t.dataset.mv = '1'; return; } /* matrices de permisos o planillas: quedan con desplazamiento */
      t.dataset.mv = '1'; t.classList.add('mv-c');
      Array.prototype.forEach.call(t.querySelectorAll('tbody tr'), function (tr) {
        tr.setAttribute('data-mv', '1');
        Array.prototype.forEach.call(tr.children, function (td, i) { if (td.colSpan > 1) td.classList.add('mv-full'); else if (th[i] && !td.hasAttribute('data-l')) td.setAttribute('data-l', th[i]); });
      });
    });
  }
  /* ---------- textos de ayuda largos: plegados ---------- */
  function ayudas() {
    if (!esMovil()) return;
    Array.prototype.forEach.call(d.querySelectorAll('#main .page-h p, #main .hero > p, #main section.card > p.hint:first-of-type'), function (p) {
      if (p.dataset.mvp || (p.textContent || '').length < 110) return;
      p.dataset.mvp = '1'; p.classList.add('mv-clamp'); p.setAttribute('tabindex', '0'); p.setAttribute('role', 'button'); p.setAttribute('aria-expanded', 'false'); p.title = 'Tocá para ver el texto completo';
    });
  }
  d.addEventListener('click', function (e) {
    var p = e.target.closest && e.target.closest('.mv-clamp'); if (!p || e.target.closest('a,button')) return;
    var abierto = p.classList.toggle('mv-open'); p.setAttribute('aria-expanded', String(abierto));
  });
  d.addEventListener('keydown', function (e) { if ((e.key === 'Enter' || e.key === ' ') && e.target.classList && e.target.classList.contains('mv-clamp')) { e.preventDefault(); e.target.click(); } });

  function pasar() { try { barra(); tarjetas(); ayudas(); } catch (e) { /* nada */ } }
  var pend = 0;
  new MutationObserver(function () { if (pend) return; pend = g.requestAnimationFrame(function () { pend = 0; pasar(); }); }).observe(d.body, { childList: true, subtree: true });
  if (MQ.addEventListener) MQ.addEventListener('change', pasar); else if (MQ.addListener) MQ.addListener(pasar);
  g.addEventListener('hashchange', function () { setTimeout(pasar, 0); });

  var st = d.createElement('style'); st.textContent =
    '#mvTab{display:none}' +
    '@media (max-width:899px){' +
    'body.mv-on .side .nav{display:none!important}body.mv-on .side{background:transparent!important;border:0!important;box-shadow:none!important;padding:0!important;height:0!important;min-height:0!important;pointer-events:none}body.mv-on #sideCta{pointer-events:auto}' +
    'body.mv-on .content{padding-bottom:96px}body.mv-on:has(#sideCta:not([hidden])) .content{padding-bottom:160px}' +
    '#mvTab{display:grid;grid-template-columns:repeat(var(--mv-n,5),minmax(0,1fr));position:fixed;left:0;right:0;bottom:0;z-index:70;background:var(--s1);border-top:1px solid var(--bd);padding:6px 6px calc(6px + env(safe-area-inset-bottom));box-shadow:0 -6px 18px rgba(0,0,0,.12)}' +
    '#mvTab .mv-t{all:unset;box-sizing:border-box;position:relative;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;min-height:56px;border-radius:14px;color:var(--mu);font-size:11.5px;font-weight:600;cursor:pointer;text-align:center;line-height:1.1}' +
    '#mvTab .mv-t svg{width:22px;height:22px}#mvTab .mv-t[aria-current="page"]{color:var(--ac-ink);background:var(--ac)}' +
    '#mvTab .mv-t:focus-visible{outline:3px solid var(--ac);outline-offset:2px}' +
    '#mvTab .mv-b{position:absolute;top:4px;right:calc(50% - 22px);min-width:18px;height:18px;border-radius:9px;background:#d64545;color:#fff;font-size:11px;display:flex;align-items:center;justify-content:center;padding:0 4px}' +
    'body.mv-on #sideCta{bottom:calc(84px + env(safe-area-inset-bottom))!important}body.mv-on:has(.dz-mob) #sideCta{display:none!important}' +
    'body.mv-on .dz-mob{bottom:calc(68px + env(safe-area-inset-bottom))!important;border-radius:16px 16px 0 0}body.mv-on:has(.dz-mob) .content{padding-bottom:170px}' +
    'body.mv-on .toast{bottom:96px}' +
    'html:has(body.mv-on),body.mv-on{overflow-x:clip;max-width:100vw}body.mv-on .main,body.mv-on .content{min-width:0;max-width:100vw}' +
    /* barra de arriba en una sola línea: logo · buscar · huella · avisos (cuenta, tema y nube van en «Más») */
    'body.mv-on .top{flex-wrap:nowrap;gap:6px;padding:8px 10px;min-width:0}body.mv-on .top .search{flex:1 1 auto;min-width:0}body.mv-on .top .grow{display:none}' +
    'body.mv-on .top .ux-k,body.mv-on #userChip,body.mv-on #btnTema{display:none!important}' +
    'body.mv-on #syncChip.p-ok{display:none!important}body.mv-on #syncChip{flex:0 1 auto;max-width:34vw;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:11px;padding:4px 8px}' +
    'body.mv-on .top .btn{flex:0 0 auto;min-width:40px;min-height:40px;padding:0 10px}body.mv-on #btnHuella span{display:none}body.mv-on #btnHuella{font-size:18px}' +
    /* «Más»: hoja de pantalla completa, título fijo y contenido con desplazamiento */
    '#modalRoot.mv-full .ov{padding:0;align-items:stretch;overflow:hidden}' +
    '#modalRoot.mv-full .md{width:100%;max-width:none;height:100dvh;max-height:100dvh;border-radius:0;margin:0;border:0;display:flex;flex-direction:column}' +
    '#modalRoot.mv-full .md header{flex:0 0 auto;padding:12px 14px;padding-top:calc(12px + env(safe-area-inset-top))}#modalRoot.mv-full .md header .x{min-width:44px;min-height:44px;font-size:26px}' +
    '#modalRoot.mv-full .md .bd{flex:1 1 auto;overflow-y:auto;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;padding:14px;display:block}' +
    '#modalRoot.mv-full .md footer{flex:0 0 auto;padding:10px 14px calc(10px + env(safe-area-inset-bottom))}' +
    '.mv-cta{border:1px solid var(--bd);border-radius:16px;background:var(--s2);padding:12px;margin:0 0 6px}' +
    '.mv-ch{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-bottom:10px}.mv-u{display:flex;flex-direction:column;min-width:0}.mv-u small{color:var(--mu)}' +
    '.mv-cb{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);gap:8px}.mv-cb .btn{min-height:44px;justify-content:center;white-space:nowrap}' +
    '.mv-sh{margin:14px 0 8px;font-size:.8rem;text-transform:uppercase;letter-spacing:.06em;color:var(--mu)}.mv-sh:first-child{margin-top:0}' +
    '.mv-g{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}' +
    '.mv-i{position:relative;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;min-height:84px;padding:10px 6px;border:1px solid var(--bd);border-radius:14px;background:var(--s2);color:var(--tx);text-decoration:none;font-size:12.5px;font-weight:600;text-align:center;line-height:1.2}' +
    '.mv-i svg{width:24px;height:24px}.mv-i[aria-current="page"]{border-color:var(--ac);box-shadow:inset 0 0 0 1px var(--ac)}.mv-i .nav-badge{position:absolute;top:6px;right:6px}' +
    '.mv-clamp{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;cursor:pointer;position:relative}' +
    '.mv-clamp::after{content:" Ver más";color:var(--ac);font-weight:600}.mv-clamp.mv-open{display:block;-webkit-line-clamp:unset}.mv-clamp.mv-open::after{content:" Ver menos"}' +
    '}' +
    '@media (max-width:640px){' +
    '#main .grid.g4:has(> .kpi),#main .grid.g3:has(> .kpi){grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}' +
    '#main .kpi{padding:14px}#main .kpi .v{font-size:1.4rem}#main .kpi .s{font-size:12px}' +
    'table.mv-c,table.mv-c tbody{display:block;width:100%}table.mv-c thead{display:none}' +
    '.tw:has(> table.mv-c){overflow:visible;border:0;background:none}' +
    'table.mv-c tr{display:flex;flex-wrap:wrap;align-items:baseline;gap:2px 14px;border:1px solid var(--bd);border-radius:14px;padding:10px 12px;margin:0 0 8px;background:var(--s1)}' +
    'table.mv-c td{display:block;border:0;padding:1px 0;text-align:left;font-size:13px;min-height:0;max-width:100%}' +
    'table.mv-c td:first-child{flex:1 1 100%;font-size:15px}' +
    'table.mv-c td[data-l]:not(:first-child)::before{content:attr(data-l) ": ";color:var(--mu);font-weight:500}' +
    /* matriz de permisos: cada módulo es una tarjeta chica con sus 3 selectores en una fila (antes ocupaba ~7.000 px) */
    'form[data-form="perms"] table.mv-c tr{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px 8px;padding:8px 10px;margin:0 0 6px}' +
    'form[data-form="perms"] table.mv-c td{min-width:0}form[data-form="perms"] table.mv-c td:first-child{grid-column:1/-1;font-size:14px;font-weight:600}' +
    'form[data-form="perms"] table.mv-c td:has(> .pill){display:none}' +
    'form[data-form="perms"] table.mv-c td[data-l]:not(:first-child)::before{display:block;font-size:11px;margin-bottom:2px}' +
    'form[data-form="perms"] table.mv-c select{width:100%;min-width:0;min-height:40px;font-size:13px;padding:0 6px}' +
    'table.mv-c td:empty{display:none}table.mv-c td.mv-full,table.mv-c td:has(> .btn),table.mv-c td:has(> .row){flex:1 1 100%}' +
    'table.mv-c td .row{gap:6px;flex-wrap:wrap}table.mv-c td input,table.mv-c td select{max-width:100%}' +
    '#main .page-h{margin-bottom:12px}' +
    '}';
  d.head.appendChild(st);
  setTimeout(pasar, 0);
})(window);
