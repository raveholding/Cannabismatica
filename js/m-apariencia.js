/* Sistema VB ONG · Apariencia como el Sistema Vincular Business · 2026-12-05
   En Configuración → Apariencia: Claro / Oscuro / Sistema con interruptores y «Tamaño de letra» Pequeña / Mediana / Grande.
   El botón de tema de arriba sigue cambiando el tema con un toque, como siempre. Se guarda en este equipo (con la misma cookie de respaldo que el tema). */
(function (g) {
  'use strict';
  var CM = g.CM, d = g.document; if (!CM || !CM.temaPref) return;
  var KEY = 'cm-fz', FZ = [0.9, 1, 1.12], LBL = ['Pequeña', 'Mediana', 'Grande'], B0 = null;
  function get() { try { var v = g.cmPref ? g.cmPref.get(KEY) : g.localStorage.getItem(KEY); return v === '0' ? 0 : v === '2' ? 2 : 1; } catch (e) { return 1; } }
  function put(v) { try { if (g.cmPref) g.cmPref.set(KEY, String(v)); else g.localStorage.setItem(KEY, String(v)); } catch (e) { /* sin almacenamiento */ } }
  function aplicar() {
    var de = d.documentElement, bd = d.body; if (!bd) return;
    if (!B0) { de.style.fontSize = ''; bd.style.fontSize = ''; B0 = [parseFloat(g.getComputedStyle(de).fontSize) || 16, parseFloat(g.getComputedStyle(bd).fontSize) || 15]; }
    var k = FZ[get()]; de.style.fontSize = k === 1 ? '' : (B0[0] * k) + 'px'; bd.style.fontSize = k === 1 ? '' : (B0[1] * k) + 'px';
  }
  if (d.body) aplicar(); else d.addEventListener('DOMContentLoaded', aplicar);
  function html() {
    var p = CM.temaPref(), f = get(), T = { claro: 'Claro', oscuro: 'Oscuro', sistema: 'Sistema' };
    return '<div class="ap-row"><span class="ap-k">Tema</span><div class="ap-sw-g" role="group" aria-label="Tema">' + ['claro', 'oscuro', 'sistema'].map(function (k) {
      return '<button type="button" class="ap-sw ap-' + k + '" data-act="tema-set" data-v="' + k + '" aria-pressed="' + (p === k) + '"><i aria-hidden="true"></i><span>' + T[k] + '</span></button>';
    }).join('') + '</div></div><div class="ap-row"><label class="ap-k" for="apFz">Tamaño de letra</label><div class="ap-fz"><input type="range" id="apFz" min="0" max="2" step="1" value="' + f + '" aria-valuetext="' + LBL[f] + '"><div class="ap-fz-l">' +
      LBL.map(function (t, i) { return '<span' + (i === f ? ' aria-current="true"' : '') + '>' + t + '</span>'; }).join('') + '</div></div></div>' +
      '<p class="hint" style="margin:6px 0 0">Se guarda en <b>este equipo</b>: cada computadora o celular puede tener el suyo. «Sistema» sigue al modo claro u oscuro del equipo.</p>';
  }
  var V = CM.VIEWS, vAj = V && V.ajustes;
  if (vAj) V.ajustes = function () {
    var h = vAj.apply(this, arguments), a = h.indexOf('<section class="card" style="margin-top:14px" id="uxApar">'); if (a < 0) return h;
    var b = h.indexOf('</section>', a); if (b < 0) return h;
    var c = h.slice(a, b), t0 = c.indexOf('<div class="tabs" role="group" aria-label="Tema">'), t1 = t0 >= 0 ? c.indexOf('</div>', t0) + 6 : -1;
    if (t0 < 0) return h;
    c = c.slice(0, t0) + '<div class="ap-box">' + html().replace(/<p class="hint"[\s\S]*$/, '') + '</div>' + c.slice(t1);
    return h.slice(0, a) + c + h.slice(b);
  };
  d.addEventListener('input', function (e) {
    var t = e.target; if (!t || t.id !== 'apFz') return; e.stopPropagation(); var v = +t.value; put(v); aplicar(); t.setAttribute('aria-valuetext', LBL[v]);
    Array.prototype.forEach.call(d.querySelectorAll('.ap-fz-l span'), function (s, i) { if (i === v) s.setAttribute('aria-current', 'true'); else s.removeAttribute('aria-current'); });
  }, true);
  d.addEventListener('change', function (e) { if (e.target && e.target.id === 'apFz') e.stopPropagation(); }, true);
  var st = d.createElement('style'); st.textContent =
    '.ap-row{display:flex;align-items:center;justify-content:space-between;gap:16px;flex-wrap:wrap;padding:12px 0}.ap-row+.ap-row{border-top:1px solid var(--bd)}.ap-k{font-weight:600}' +
    '.ap-sw-g{display:flex;gap:18px;flex-wrap:wrap}.ap-sw{all:unset;cursor:pointer;display:flex;flex-direction:column;align-items:center;gap:6px;font-size:.92rem;min-width:58px}' +
    '.ap-sw i{position:relative;display:block;width:54px;height:30px;border-radius:999px;background:rgba(127,127,127,.3);transition:background .2s}' +
    '.ap-sw i::after{content:"";position:absolute;top:3px;left:3px;width:24px;height:24px;border-radius:50%;background:#fff;box-shadow:0 1px 3px rgba(0,0,0,.3);transition:transform .2s}' +
    '.ap-sw[aria-pressed="true"] i{background:var(--ac)}.ap-sw[aria-pressed="true"] i::after{transform:translateX(24px)}.ap-oscuro i{background:#2b2b2b}.ap-sw:focus-visible i{outline:3px solid var(--ac);outline-offset:2px}' +
    '.ap-fz{flex:1;min-width:210px;max-width:320px}.ap-fz input{width:100%;accent-color:var(--ac)}.ap-fz-l{display:flex;justify-content:space-between;font-size:.85rem;margin-top:4px}.ap-fz-l span[aria-current]{font-weight:700}' +
    '@media(prefers-reduced-motion:reduce){.ap-sw i,.ap-sw i::after{transition:none}}';
  d.head.appendChild(st);
})(window);
