/* Sistema VB ONG · La huella en todos los trámites · 2026-12-05
   Con el lector activo (Configuración → lector de huellas):
   · Barra de arriba: «☝ Huella» identifica al paciente y abre su legajo (desde ahí: dispensar, donación, REPROCANN, documentos…).
     Atajo: Alt + H.
   · Inicio: botón «Identificar con huella» junto al buscador de pacientes.
   · Todo campo «Paciente» de una ventana o formulario (donaciones, sellos, cupones, membresías, turnos…) suma «☝» para completarlo
     con la huella. La dispensa ya lo tenía (y la pantalla Dispensa también).
   Si la huella no está en un legajo, siempre se puede buscar por nombre, legajo o documento. Cada identificación queda en la auditoría
   (la registra m-huella.js). */
(function (g) {
  'use strict';
  var CM = g.CM, d = g.document; if (!CM || !CM.huella || !CM.huellaIdentificar) return;
  var H = CM.huella;
  function on() { return !!(H.activa && H.activa()) && !d.body.classList.contains('pub') && (!CM.sesionOk || CM.sesionOk()) && CM.can && CM.can('pacientes', 'ver'); }
  function nombre(p) { return (CM.U && CM.U.nombreCorto) ? CM.U.nombreCorto(p.nombre) : p.nombre; }
  function aviso(p, e) {
    CM.toast(e ? e.message : p && p.sinLegajo ? 'La huella no está asociada a un legajo activo. Buscalo por nombre, legajo o documento.' : 'No se encontró esa huella. Buscalo por nombre, legajo o documento.', true);
  }
  /* identificar y abrir el legajo */
  CM.acts['hu-abrir'] = function (t) {
    if (t && t.dataset && t.dataset.busy) return; if (t && t.dataset) t.dataset.busy = '1';
    CM.huellaIdentificar().then(function (p) {
      if (t && t.dataset) delete t.dataset.busy;
      if (p && !p.sinLegajo) { CM.toast('Paciente identificado: ' + nombre(p) + '.'); g.location.hash = '#/paciente/' + p.dni; }
      else aviso(p);
    }, function (e) { if (t && t.dataset) delete t.dataset.busy; aviso(null, e); });
  };
  /* completar un campo «Paciente» */
  CM.acts['hu-campo'] = function (t) {
    var inp = d.getElementById(t.getAttribute('data-for')); if (!inp || t.dataset.busy) return;
    var caja = t.parentNode.querySelector('[data-hu-msg]'); t.dataset.busy = '1'; t.disabled = true;
    CM.huellaIdentificar({ caja: caja }).then(function (p) { fin(p); }, function (e) { fin(null, e); });
    function fin(p, e) {
      delete t.dataset.busy; t.disabled = false;
      if (p && !p.sinLegajo) {
        inp.value = inp.id === 'dzPac' ? p.nombre : (p.leg || p.dni);
        ['input', 'change'].forEach(function (ev) { inp.dispatchEvent(new Event(ev, { bubbles: true })); });
        if (inp.id === 'dzPac' && CM.dispensaST) { CM.dispensaST.dni = p.dni; inp.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); }
        CM.toast('Paciente identificado por huella: ' + nombre(p) + '.');
      } else aviso(p, e);
    }
  };
  var n = 0;
  function campos(raiz) {
    if (!on()) return;
    var sel = 'input[name=dni]:not([type=hidden]), #apDni, #hq';
    Array.prototype.forEach.call((raiz || d).querySelectorAll(sel), function (inp) {
      if (inp.id === 'dsDni' || inp.dataset.hu || inp.closest('.pubpage')) return; /* la dispensa ya trae su botón */
      if (!inp.id) inp.id = 'huF' + (++n);
      inp.dataset.hu = '1';
      var html = inp.id === 'hq'
        ? '<div class="row" style="margin-top:8px"><button type="button" class="btn" data-act="hu-abrir">☝ Identificar con huella y abrir el legajo</button></div>'
        : '<div class="row hu-campo" style="margin:4px 0 6px;gap:8px"><button type="button" class="btn sm" data-act="hu-campo" data-for="' + inp.id + '">☝ Identificar con huella</button><span class="hint" data-hu-msg aria-live="polite"></span></div>';
      var box = inp.id === 'hq' ? inp.closest('form') : (inp.closest('.fl') || inp.parentNode);
      if (box) box.insertAdjacentHTML('afterend', html);
    });
  }
  function barra() {
    var b = d.getElementById('btnHuella'), top = d.querySelector('header.top'), ref = d.getElementById('btnTema');
    if (!on()) { if (b) b.remove(); return; }
    if (b || !top) return;
    b = d.createElement('button'); b.type = 'button'; b.id = 'btnHuella'; b.className = 'btn sm'; b.setAttribute('data-act', 'hu-abrir');
    b.setAttribute('aria-label', 'Identificar paciente con huella y abrir su legajo (Alt + H)'); b.setAttribute('aria-keyshortcuts', 'Alt+H'); b.innerHTML = '☝ <span>Huella</span>';
    if (ref && ref.parentNode) ref.parentNode.insertBefore(b, ref); else top.appendChild(b);
  }
  function pasar() { try { barra(); campos(); } catch (e) { /* nada */ } }
  new MutationObserver(function () { pasar(); }).observe(d.body, { childList: true, subtree: true });
  g.addEventListener('hashchange', function () { setTimeout(pasar, 0); });
  d.addEventListener('keydown', function (e) {
    if (!e.altKey || e.ctrlKey || e.metaKey || (e.key !== 'h' && e.key !== 'H')) return;
    if (!on() || (CM.modal && CM.modal.isOpen())) return; e.preventDefault(); CM.acts['hu-abrir']();
  });
  setTimeout(pasar, 0);
})(window);
