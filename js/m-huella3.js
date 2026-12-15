/* Sistema VB ONG · Huellas en todas las computadoras + huella automática en todo el sistema + F8 · 2026-12-15
   · LLAVE DE HUELLAS DE LA ONG: se crea una vez en un lector (código «HV-…») y se escribe en cada PC con lector. La llave
     nunca va a la nube: queda en cada PC cifrada por Windows. En la configuración sólo se guarda un control (12 letras)
     para saber si una PC tiene la llave correcta.
   · Cada huella viaja en un SOBRE cifrado (AES-256-GCM con esa llave) guardado en el legajo / ficha del empleado: se
     sincroniza como cualquier dato, pero la nube no puede abrirlo. Cada PC con la llave carga en su lector las huellas
     que le faltan y borra las que se quitaron.
   · Huellas registradas antes (consentimiento que decía «sólo en la PC del lector»): no se comparten hasta que la persona
     renueva el consentimiento (botón en su legajo) o se vuelve a registrar.
   · Huella automática: con el lector listo, en cualquier pantalla basta apoyar el dedo. Si es un paciente, abre la Dispensa
     con el paciente cargado (si había otra dispensa a medias, queda en pausa). F8 en cualquier pantalla: huella primero.
   · Sin lector o sin agente, todo sigue funcionando por nombre, legajo o documento. */
(function (g) {
  'use strict';
  var CM = g.CM, d = g.document; if (!CM || !CM.huella || !CM.huellaIdentificar) return;
  var H = CM.huella, esc = CM.esc;
  function cfg() { var c = CM.db.cfg.huella; return c && typeof c === 'object' ? c : {}; }
  function on() { return !!(H.activa && H.activa()); }
  function sesion() { return !d.body.classList.contains('pub') && (!CM.sesionOk || CM.sesionOk()) && !!CM.db.cfg.operador; }
  function admin() { return CM.can('perifericos', 'admin') || CM.can('ajustes', 'admin'); }
  function llaveOrg() { return cfg().llave || ''; }
  function llavePc() { return (H.st && H.st.llave) || ''; }
  function agenteNuevo() { return !!(H.st && H.st.compartir); }
  function compartible() { return H.listo() && agenteNuevo() && !!llaveOrg() && llavePc() === llaveOrg(); }
  function nom(x) { return CM.U && CM.U.nombreCorto ? CM.U.nombreCorto(x.nombre || '') : (x.nombre || ''); }

  /* ---------- quiénes tienen huella: pacientes y equipo ---------- */
  function titulares() {
    var L = [];
    Object.keys(CM.db.pacientes || {}).forEach(function (k) { var p = CM.db.pacientes[k]; if (p) L.push({ t: 'pac', x: p, vivo: !p.baja }); });
    (CM.db.staff || []).forEach(function (e) { if (e) L.push({ t: 'emp', x: e, vivo: e.activo !== false }); });
    return L;
  }
  function consOk(o) {
    var h = o.x.huella; if (!h) return false;
    if (h.consent2) return true;
    return o.t === 'pac' ? !!(h.consent && /^H[2-9]/.test(h.consent.version || '')) : !!(h.consent && /^v[2-9]/.test(h.consent.texto || ''));
  }
  CM.huellaCompartida = function (x) { return !!(x && x.huella && x.huella.sobre && x.huella.llave && x.huella.llave === llaveOrg()); };

  /* ---------- sincronización con el lector de ESTA PC ---------- */
  var S = { corre: false, ts: 0, res: null };
  function trozos(a, n) { var r = []; for (var i = 0; i < a.length; i += n) r.push(a.slice(i, i + n)); return r; }
  function cadena(lista, f) { return lista.reduce(function (pr, x) { return pr.then(function () { return f(x); }); }, Promise.resolve()); }
  H.sincronizar = function (forzar) {
    if (S.corre || !on() || !sesion() || !compartible()) return Promise.resolve(null);
    if (!forzar && Date.now() - S.ts < 60000) return Promise.resolve(null);
    S.corre = true; S.ts = Date.now();
    var res = { subidas: 0, cargadas: 0, borradas: 0, errores: 0 }, cambio = false;
    return H.pedir('/registradas', {}).then(function (j) {
      var enPc = (j && j.refs) || {}, T = titulares();
      var porRef = {}; T.forEach(function (o) { if (o.x.huella && o.vivo) porRef[o.x.huella.ref] = o; });
      /* 1) huellas registradas en ESTA PC que todavía no tienen sobre: se suben cifradas */
      var subir = T.filter(function (o) { var h = o.x.huella; return h && o.vivo && !CM.huellaCompartida(o.x) && enPc[h.ref] === h.hash && consOk(o); });
      /* 2) huellas compartidas que faltan (o cambiaron) en esta PC: se cargan */
      var bajar = T.filter(function (o) { var h = o.x.huella; return h && o.vivo && CM.huellaCompartida(o.x) && enPc[h.ref] !== h.hash; });
      /* 3) huellas que se quitaron del legajo (o la persona está de baja): se borran de esta PC */
      var borrar = Object.keys(enPc).filter(function (ref) {
        if (porRef[ref]) return false;
        return T.some(function (o) {
          var hist = o.x.huellaHist || [], ult = hist[hist.length - 1];
          var era = (ult && ult.hash === enPc[ref]) || (o.x.huella && o.x.huella.ref === ref);
          return era && (!o.vivo || (!o.x.huella && ult && ult.accion === 'quitada'));
        });
      });
      return cadena(trozos(subir, 20), function (grupo) {
        return H.pedir('/exportar', { refs: grupo.map(function (o) { return o.x.huella.ref; }) }).then(function (r) {
          if (!r || r.llave !== llaveOrg()) return;
          grupo.forEach(function (o) { var s = r.sobres && r.sobres[o.x.huella.ref]; if (s && s.hash === o.x.huella.hash) { o.x.huella.sobre = s.sobre; o.x.huella.llave = r.llave; res.subidas++; cambio = true; } });
        });
      }).then(function () {
        return cadena(trozos(bajar, 8), function (grupo) {
          return H.pedir('/importar', { items: grupo.map(function (o) { var h = o.x.huella; return { ref: h.ref, hash: h.hash, dedo: h.dedo || '', ts: h.ts || '', sobre: h.sobre }; }) }).then(function (r) {
            Object.keys((r && r.resultado) || {}).forEach(function (k) { var v = r.resultado[k]; if (v === 'cargada') res.cargadas++; else if (/^error/.test(v)) res.errores++; });
          });
        });
      }).then(function () {
        return cadena(borrar, function (ref) { return H.pedir('/borrar', { ref: ref }).then(function () { res.borradas++; }, function () { res.errores++; }); });
      });
    }).then(function () {
      S.corre = false; S.res = res;
      if (cambio) { CM.audit('Huellas compartidas', res.subidas + ' huella(s) subidas cifradas desde el equipo ' + ((H.st && H.st.equipo) || '')); CM.save(); }
      if (res.cargadas || res.borradas) CM.audit('Huellas de otras computadoras', res.cargadas + ' cargada(s) y ' + res.borradas + ' borrada(s) en el equipo ' + ((H.st && H.st.equipo) || ''));
      if ((cambio || res.cargadas || res.borradas) && location.hash.indexOf('#/perifericos') === 0 && !CM.modal.isOpen()) CM.render();
      return res;
    }, function (e) { S.corre = false; throw e; });
  };
  setInterval(function () { if (on() && d.visibilityState === 'visible') H.sincronizar().then(null, function () {}); }, 20000);

  /* ---------- llave de huellas de la ONG ---------- */
  function b32(s) {
    var A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567', bits = 0, val = 0, out = [];
    for (var i = 0; i < s.length; i++) { var v = A.indexOf(s[i]); if (v < 0) return null; val = (val << 5) | v; bits += 5; if (bits >= 8) { out.push((val >>> (bits - 8)) & 255); bits -= 8; } }
    return new Uint8Array(out);
  }
  function sha(bytes) { return g.crypto.subtle.digest('SHA-256', bytes).then(function (b) { return new Uint8Array(b); }); }
  function junta(a, b) { var r = new Uint8Array(a.length + b.length); r.set(a); r.set(b, a.length); return r; }
  /* control de la llave a partir del código (igual que el agente), sin mandar nada a ningún lado */
  function controlDe(cod) {
    var c = String(cod || '').toUpperCase().trim(); if (c.indexOf('HV') === 0) c = c.slice(2);
    c = c.replace(/[-\s]/g, '').replace(/0/g, 'O').replace(/1/g, 'I').replace(/8/g, 'B');
    var raw = b32(c); if (!raw || raw.length !== 16) return Promise.resolve('');
    var te = new TextEncoder();
    return sha(junta(te.encode('vbong-huellas-llave-ong|'), raw)).then(function (k) { return sha(junta(te.encode('control|'), k)); })
      .then(function (h) { return Array.prototype.map.call(h.slice(0, 6), function (x) { return ('0' + x.toString(16)).slice(-2); }).join(''); });
  }
  function verCodigo(cod, nueva) {
    CM.modal.open({ title: nueva ? 'Llave de huellas de la ONG creada' : 'Código de la llave de huellas',
      body: '<p style="margin:0">Escribí este código una vez en <b>cada computadora con lector</b> (Periféricos → Huellas en todas las computadoras). Guardalo en un lugar seguro: no se guarda en la nube y sin él no se pueden sumar computadoras nuevas.</p>' +
        '<p style="font:700 1.5rem/1.3 ui-monospace,Menlo,Consolas,monospace;letter-spacing:.04em;text-align:center;margin:16px 0;padding:12px;border:1px dashed var(--bd);border-radius:12px;user-select:all">' + esc(cod) + '</p>' +
        '<p class="hint" style="margin:0">No lo mandes por WhatsApp ni por correo: dictalo o anotalo en papel.</p>',
      footer: '<button class="btn pri" type="button" data-act="modal-close">Listo, lo anoté</button>' });
  }
  CM.acts['hu3-crear'] = function () {
    if (!admin()) return CM.toast('Sólo la administración crea la llave.', true);
    if (!H.listo() || !agenteNuevo()) return CM.toast('Hace falta el lector listo con el agente ' + '1.2.0 o más nuevo en esta PC.', true);
    if (llaveOrg() && llavePc() !== llaveOrg()) return CM.toast('La ONG ya tiene llave: escribí su código en esta PC.', true);
    H.pedir('/llave/crear', {}).then(function (j) {
      var c = cfg(); c.llave = j.llave; CM.db.cfg.huella = c;
      CM.audit('Llave de huellas de la ONG', (llaveOrg() ? 'Confirmada' : 'Creada') + ' en el equipo ' + ((H.st && H.st.equipo) || '') + ' · control ' + j.llave);
      CM.save(); if (H.st) H.st.llave = j.llave; verCodigo(j.codigo, true); H.sincronizar(true).then(null, function () {});
    }, function (e) { CM.toast(e.message, true); });
  };
  CM.acts['hu3-ver'] = function () {
    if (!admin()) return CM.toast('Sólo la administración ve el código.', true);
    if (!compartible()) return CM.toast('Esta PC no tiene la llave de la ONG.', true);
    H.pedir('/llave/crear', {}).then(function (j) { CM.audit('Llave de huellas: se mostró el código', 'Equipo ' + ((H.st && H.st.equipo) || '')); verCodigo(j.codigo, false); }, function (e) { CM.toast(e.message, true); });
  };
  CM.forms['hu3-poner'] = function (f) {
    if (!CM.need('perifericos', 'oper')) return;
    var cod = f.elements.codigo.value, er = f.querySelector('[data-err]');
    function mal(t) { if (er) er.textContent = t; }
    controlDe(cod).then(function (ctl) {
      if (!ctl) return mal('El código no es válido: revisalo (empieza con HV-).');
      if (llaveOrg() && ctl !== llaveOrg()) return mal('Ese código no es el de la llave de esta ONG.');
      return H.pedir('/llave/poner', { codigo: cod }).then(function (j) {
        if (!llaveOrg()) { var c = cfg(); c.llave = j.llave; CM.db.cfg.huella = c; }
        if (H.st) H.st.llave = j.llave;
        CM.audit('Llave de huellas guardada en una PC', 'Equipo ' + ((H.st && H.st.equipo) || '') + ' · control ' + j.llave);
        CM.save(); CM.render(); CM.toast('Llave guardada en esta PC. Cargando las huellas de las otras computadoras…');
        return H.sincronizar(true).then(function (r) { if (r) CM.toast('Listo: ' + r.cargadas + ' huella(s) cargadas en esta PC.'); });
      });
    }).then(null, function (e) { mal(e.message); });
  };
  CM.acts['hu3-sinc'] = function (t) {
    if (t) t.disabled = true;
    H.sincronizar(true).then(function (r) {
      if (t) t.disabled = false;
      CM.toast(r ? 'Sincronizado: ' + r.subidas + ' subida(s), ' + r.cargadas + ' cargada(s), ' + r.borradas + ' borrada(s)' + (r.errores ? ', ' + r.errores + ' con error' : '') + '.' : 'No se pudo sincronizar: revisá el lector y la llave.', !r || !!r.errores);
    }, function (e) { if (t) t.disabled = false; CM.toast(e.message, true); });
  };
  CM.acts['hu3-auto'] = function () {
    if (!admin()) return; var c = cfg(); c.auto = c.auto === false; CM.db.cfg.huella = c;
    CM.audit('Huella automática', c.auto ? 'Activada' : 'Desactivada'); CM.save(); CM.render();
  };
  function tarjeta() {
    if (!on()) return '';
    var T = titulares().filter(function (o) { return o.x.huella && o.vivo; });
    var comp = T.filter(function (o) { return CM.huellaCompartida(o.x); }).length, viejas = T.filter(function (o) { return !CM.huellaCompartida(o.x) && !consOk(o); }).length;
    var est, acc = '';
    if (!H.listo()) est = '<span class="pill p-mu">Conectá y emparejá el lector en esta PC para configurarlo</span>';
    else if (!agenteNuevo()) { est = '<span class="pill p-warn">Actualizá el agente del lector a la versión 1.2.0</span>'; acc = '<p style="margin:0">Descargá el agente nuevo (<a href="descargas/vbong-huellas.exe?v=120" download>Windows 64 bits</a> · <a href="descargas/vbong-huellas-32bits.exe?v=120" download>32 bits</a>) y el <a href="descargas/Instalar%20agente%20de%20huellas.cmd" download>instalador</a> en la misma carpeta, y ejecutá «Instalar agente de huellas.cmd»: reemplaza el anterior y conserva las huellas guardadas en esta PC.</p>'; }
    else if (!llaveOrg() && !llavePc()) { est = '<span class="pill p-warn">La ONG todavía no tiene llave de huellas</span>'; if (admin()) acc = '<button class="btn pri" data-act="hu3-crear">Crear la llave de huellas de la ONG</button>'; }
    else if (!llaveOrg() && llavePc()) { est = '<span class="pill p-warn">Esta PC tiene una llave que la ONG todavía no adoptó</span>'; if (admin()) acc = '<button class="btn pri" data-act="hu3-crear">Usar la llave de esta PC para toda la ONG</button>'; }
    else if (llavePc() !== llaveOrg()) {
      est = '<span class="pill p-warn">' + (llavePc() ? 'Esta PC tiene otra llave' : 'Falta la llave en esta PC') + '</span>';
      acc = '<form class="f" data-form="hu3-poner" autocomplete="off" novalidate style="margin-top:8px;max-width:520px"><label class="fl"><span>Código de la llave de huellas de la ONG</span><input class="in" name="codigo" placeholder="HV-XXXXX-XXXXX-XXXXX-XXXXX-XXXXX-X" autocomplete="off" spellcheck="false" style="font-family:ui-monospace,Menlo,Consolas,monospace;text-transform:uppercase"></label><p class="err" role="alert" data-err></p><button class="btn pri" type="submit">Guardar la llave en esta PC</button></form>';
    } else {
      est = '<span class="pill p-ok">Esta PC comparte las huellas de la ONG</span>';
      acc = '<button class="btn" data-act="hu3-sinc">Sincronizar ahora</button>' + (admin() ? '<button class="btn" data-act="hu3-ver">Ver el código de la llave</button>' : '');
    }
    var r = S.res;
    return '<section class="card" style="margin-top:14px"><div class="row sp"><h2 style="margin:0">Huellas en todas las computadoras</h2>' + est + '</div>' +
      '<p class="hint" style="margin:8px 0">Una huella registrada en una computadora sirve en todas las de la ONG. Viaja cifrada con la llave de huellas de la ONG: la nube la guarda pero no puede leerla. La llave se escribe una vez en cada PC con lector y nunca sale de ellas.</p>' +
      '<div class="kv"><div><small>Con huella</small><b>' + T.length + '</b></div><div><small>Compartidas</small><b>' + comp + '</b></div><div><small>Falta renovar consentimiento</small><b>' + viejas + '</b></div>' +
      '<div><small>Control de la llave</small><b>' + esc(llaveOrg() || '—') + '</b></div>' + (r ? '<div><small>Última sincronización</small><b>' + r.subidas + ' subidas · ' + r.cargadas + ' cargadas · ' + r.borradas + ' borradas</b></div>' : '') + '</div>' +
      (viejas ? '<p class="hint" style="margin:8px 0 0">Las ' + viejas + ' huella(s) registradas antes se usan sólo en la PC donde se cargaron hasta que la persona renueve el consentimiento (botón «Renovar consentimiento» en su legajo o ficha) o se vuelvan a registrar.</p>' : '') +
      '<div class="row" style="margin-top:10px">' + acc + (admin() ? '<button class="btn" data-act="hu3-auto">' + (cfg().auto === false ? 'Activar' : 'Desactivar') + ' la huella automática</button>' : '') + '</div>' +
      '<p class="hint" style="margin:6px 0 0">Huella automática: ' + (cfg().auto === false ? 'apagada' : 'encendida') + '. Con el lector listo, en cualquier pantalla basta apoyar el dedo: se abre la Dispensa con el paciente. También con <kbd>F8</kbd>.</p></section>';
  }
  var vPer = CM.VIEWS.perifericos;
  if (vPer) CM.VIEWS.perifericos = function () { var h = vPer.apply(this, arguments); setTimeout(function () { H.sincronizar().then(null, function () {}); }, 300); return h + tarjeta(); };

  /* ---------- renovar el consentimiento (huellas registradas antes) ---------- */
  CM.acts['hu3-renovar'] = function (t) {
    var tipo = t.getAttribute('data-tipo'), id = t.getAttribute('data-id');
    var x = tipo === 'emp' ? (CM.db.staff || []).filter(function (e) { return e.id === id; })[0] : CM.paciente(id);
    if (!x || !x.huella) return;
    if (!CM.need(tipo === 'emp' ? 'personal' : 'pacientes', 'oper')) return;
    CM.modal.open({ title: 'Renovar consentimiento · ' + nom(x), body: '<form id="fHR" data-form="hu3-renovar" class="f" novalidate><input type="hidden" name="tipo" value="' + esc(tipo) + '"><input type="hidden" name="id" value="' + esc(id) + '">' +
      '<div class="card flat"><b>Consentimiento</b><p style="margin:6px 0 0">' + esc(H.CONSENT) + '</p><p class="hint" style="margin:6px 0 0">Versión ' + esc(H.VERSION_CONS) + '. Leéselo a la persona; si no está de acuerdo, su huella sigue sólo en la PC donde se registró.</p></div>' +
      '<label class="chk"><input type="checkbox" name="acepta"><span>Leyó y aceptó el consentimiento</span></label><p class="err" role="alert" data-err></p></form>',
      footer: '<button class="btn" type="button" data-act="modal-close">Cancelar</button><button class="btn pri" type="submit" form="fHR">Renovar</button>' });
  };
  CM.forms['hu3-renovar'] = function (f) {
    var tipo = f.elements.tipo.value, id = f.elements.id.value;
    var x = tipo === 'emp' ? (CM.db.staff || []).filter(function (e) { return e.id === id; })[0] : CM.paciente(id);
    if (!x || !x.huella) return;
    if (!f.elements.acepta.checked) { var er = f.querySelector('[data-err]'); if (er) er.textContent = 'Sin el consentimiento la huella no se comparte.'; return; }
    x.huella.consent2 = { ts: new Date().toISOString(), user: CM.db.cfg.operador, version: H.VERSION_CONS };
    CM.audit('Huella: consentimiento renovado', (tipo === 'emp' ? 'Empleado ' + nom(x) : 'Legajo ' + (x.leg || '—')) + ' · ' + H.VERSION_CONS);
    CM.save(); CM.modal.close(true); CM.render(); CM.toast('Consentimiento renovado. La huella se comparte la próxima vez que se sincronice la PC donde se registró.');
    H.sincronizar(true).then(null, function () {});
  };
  /* en el legajo: si la huella está compartida o falta renovar */
  var vPac = CM.VIEWS.paciente;
  if (vPac) CM.VIEWS.paciente = function (r) {
    var h = vPac.apply(this, arguments); if (!on()) return h;
    var p = CM.paciente(CM.soloDigitos(r.a)); if (!p || !p.huella) return h;
    var i = h.indexOf('<h2 style="margin:0">Huella digital</h2>'); if (i < 0) return h;
    var j = h.indexOf('</section>', i); if (j < 0) return h;
    var o = { t: 'pac', x: p }, extra = CM.huellaCompartida(p) ? '<p class="hint" style="margin:8px 0 0">✓ Compartida: sirve en todas las computadoras de la ONG.</p>' :
      !consOk(o) ? '<div class="row" style="margin-top:8px"><span class="hint">Sólo funciona en la PC donde se registró (' + esc(p.huella.equipo || '—') + ').</span>' + (CM.can('pacientes', 'oper') ? '<button class="btn sm" data-act="hu3-renovar" data-tipo="pac" data-id="' + esc(p.dni) + '">Renovar consentimiento</button>' : '') + '</div>' :
      '<p class="hint" style="margin:8px 0 0">Se comparte la próxima vez que se sincronice la PC donde se registró (' + esc(p.huella.equipo || '—') + ').</p>';
    return h.slice(0, j) + extra + h.slice(j);
  };

  /* ---------- huella automática: apoyar el dedo en cualquier pantalla ---------- */
  var E = { activo: false, parar: false, pausa: 0 };
  H.escucha = E;
  function puede() {
    return on() && cfg().auto !== false && sesion() && H.listo() && d.visibilityState === 'visible' && !CM.modal.isOpen() && !H._ocupado && Date.now() > E.pausa && CM.can('pacientes', 'ver');
  }
  function esperar(id) {
    return new Promise(function (ok, mal) {
      (function vuelta() {
        if (E.parar || !puede()) { E.parar = false; H.pedir('/cancelar', {}).then(function () {}, function () {}); return ok(null); }
        H.pedir('/trabajo', { id: id }).then(function (j) {
          if (j.estado === 'listo') return ok(j.resultado || {});
          if (j.estado === 'error' || j.estado === 'cancelado') return ok(null);
          setTimeout(vuelta, 400);
        }, mal);
      })();
    });
  }
  function ciclo() {
    if (E.activo || !puede()) return;
    E.activo = true;
    pedir0('/identificar', {}).then(function (j) { return esperar(j.trabajo); }).then(function (r) {
      E.activo = false;
      if (!r) return;
      if (r.ok) return encontrado(r);
      CM.audit('Huella: sin coincidencia', 'Equipo ' + (r.equipo || (H.st && H.st.equipo) || ''));
      CM.toast('☝ Esa huella no está registrada. Buscá al paciente por nombre, legajo o documento.', true); E.pausa = Date.now() + 1500;
    }, function () { E.activo = false; E.pausa = Date.now() + 8000; });
  }
  setInterval(ciclo, 1200);
  function encontrado(r) {
    var p = CM.pacPorHuella(r.ref);
    if (!p) {
      var e = (CM.db.staff || []).filter(function (x) { return x.huella && x.huella.ref === r.ref && x.activo !== false; })[0];
      CM.toast(e ? '☝ Huella de ' + nom(e) + ' (equipo). Para marcar entrada o salida usá «☝ Fichar».' : '☝ La huella no está asociada a un legajo activo.', !e);
      E.pausa = Date.now() + 2000; return;
    }
    CM.audit('Huella: paciente identificado', 'Legajo ' + (p.leg || '—') + ' · equipo ' + (r.equipo || '') + ' · automática');
    CM.huellaADispensa(p);
  }
  /* lleva al paciente a la Dispensa (si había otra a medias, queda en pausa) */
  CM.huellaADispensa = function (p) {
    var ST = CM.dispensaST;
    if (ST) {
      if (ST.lines && ST.lines.length && ST.dni && ST.dni !== p.dni && CM.dzPausar) CM.dzPausar('huella');
      ST.dni = p.dni; ST.pq = '';
    }
    var enDz = /^#\/dispensa(\b|$)/.test(location.hash), ae = d.activeElement;
    var escribiendo = !enDz && ae && /^(INPUT|TEXTAREA|SELECT)$/.test(ae.tagName) && ae.closest('form') && (ae.value || '').trim();
    if (escribiendo) return CM.toast('☝ ' + nom(p) + ' identificado. Cuando termines, abrí la Dispensa (F1): ya está cargado.');
    CM.toast('☝ Paciente identificado: ' + nom(p) + '.');
    if (enDz) CM.render(); else location.hash = '#/dispensa';
  };
  /* una lectura pedida por el usuario (registrar, identificar con botón) corta la escucha automática */
  var pedir0 = H.pedir;
  H.pedir = function (ruta, cuerpo) {
    if ((ruta === '/identificar' || ruta === '/enrolar') && E.activo) {
      E.parar = true;
      return new Promise(function (ok) { var n = 0; (function esp() { if (!E.activo || n++ > 40) return ok(); setTimeout(esp, 100); })(); }).then(function () { return pedir0(ruta, cuerpo); });
    }
    return pedir0(ruta, cuerpo);
  };
  var idf0 = CM.huellaIdentificar;
  CM.huellaIdentificar = function () {
    H._ocupado = true;
    return idf0.apply(this, arguments).then(function (p) { H._ocupado = false; E.pausa = Date.now() + 1500; return p; }, function (e) { H._ocupado = false; E.pausa = Date.now() + 1500; throw e; });
  };

  /* ---------- F8: huella primero, en cualquier pantalla ---------- */
  CM.huellaF8 = function () {
    if (on() && H.listo()) {
      CM.huellaIdentificar().then(function (p) {
        if (p && !p.sinLegajo) CM.huellaADispensa(p);
        else { CM.toast(p && p.sinLegajo ? 'La huella no está en un legajo activo. Buscalo por nombre o documento.' : 'No se encontró esa huella. Buscalo por nombre, legajo o documento.', true); irBuscar(); }
      }, function (e) { if (e && e.message !== 'Cancelado.') CM.toast(e.message, true); irBuscar(); });
    } else irBuscar();
  };
  function irBuscar() {
    if (!/^#\/dispensa(\b|$)/.test(location.hash)) location.hash = '#/dispensa';
    setTimeout(function () { var i = d.getElementById('dzPac'); if (i) { i.focus(); i.select(); } }, 150);
  }
  g.addEventListener('keydown', function (e) {
    if (e.key !== 'F8' || e.ctrlKey || e.altKey || e.metaKey || !sesion() || CM.modal.isOpen()) return;
    if (/^#\/dispensa(\b|$)/.test(location.hash)) return; /* en la Dispensa lo atiende su barra (F8 = Paciente, con huella primero) */
    e.preventDefault(); CM.huellaF8();
  }, true);
})(window);
