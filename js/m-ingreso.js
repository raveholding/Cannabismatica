/* Sistema VB ONG · Ingreso de Vincular Business · 2027-01-02
   Igual que en los demás sistemas: correo y clave (como siempre), PIN, huella o rostro, y Google. Cada persona elige, en cada equipo.
   · No cambia la nube, los usuarios ni los datos. La clave sigue siendo la misma y el formulario de siempre queda en la pantalla.
   · PIN (4 a 8 números): abre, sólo en este equipo, la clave guardada cifrada (PBKDF2 200.000 vueltas + llave del equipo que no se puede exportar).
     A los 5 PIN equivocados se borra y hay que entrar con la clave.
   · Huella, rostro o Windows Hello del propio equipo (WebAuthn con PRF): la clave queda cifrada con una llave que sólo sale del lector cuando la
     persona se identifica. No es el lector de huellas del fichaje ni guarda la huella. Si el equipo no lo permite, queda el PIN.
   · Google: confirma el correo. La primera vez en cada equipo se pide la clave del sistema, y se recuerda sólo si la persona lo acepta.
   · Si cambia la clave, lo guardado en el equipo deja de servir y se vuelve a pedir. Nada de esto viaja ni va en el respaldo. */
(function (g) {
  'use strict';
  var CM = g.CM, d = g.document, N = CM && CM.nube;
  if (!N || !N.activa || !N._i || !N.login) return;
  var I = N._i, esc = CM.esc, fail = CM.U.fail, c = g.crypto, te = new g.TextEncoder(), td = new g.TextDecoder();
  var GID = '545253967176-llv88as4mirvnbh0rgdv4flu9m90qddn.apps.googleusercontent.com'; /* credencial pública de Vincular Business */
  var MAX = 5, S = { L: [], sel: '', pin: false, bio: false, sop: false, pass: null, pt: 0, gmail: '', listo: false };
  N.ingreso = S;
  function mm(x) { return String(x || '').trim().toLowerCase(); }
  function rnd(n) { return c.getRandomValues(new Uint8Array(n)); }
  function pinOk(p) { return /^\d{4,8}$/.test(String(p || '')); }
  function poner(k, v) { return I.idbPut(k, v); }
  function soporta() {
    try {
      if (!(g.PublicKeyCredential && g.navigator.credentials && g.isSecureContext)) return Promise.resolve(false);
      return g.PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable().catch(function () { return false; });
    } catch (e) { return Promise.resolve(false); }
  }

  /* ---------- cifrado ---------- */
  async function llaveEquipo() {
    var r = await I.idbGet('ing_dev');
    if (!r || !r.key) { r = { key: await c.subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']) }; await poner('ing_dev', r); }
    return r.key;
  }
  async function sellar(k, aad, bytes) { var iv = rnd(12); return { iv: I.b64(iv), ct: I.b64(await c.subtle.encrypt({ name: 'AES-GCM', iv: iv, additionalData: te.encode(aad) }, k, bytes)) }; }
  async function abrir(k, aad, o) { return new Uint8Array(await c.subtle.decrypt({ name: 'AES-GCM', iv: I.unb64(o.iv), additionalData: te.encode(aad) }, k, I.unb64(o.ct))); }

  /* ---------- PIN ---------- */
  async function pinGuardar(m, clave, pin) {
    var salt = rnd(16), dentro = await sellar(await I.derivar(pin, salt), 'pin|' + m, te.encode(clave));
    var fuera = await sellar(await llaveEquipo(), 'pin|' + m, te.encode(JSON.stringify(dentro)));
    await poner('ing_pin_' + m, { v: 1, salt: I.b64(salt), o: fuera, mal: 0 });
  }
  async function pinAbrir(m, pin) {
    var r = await I.idbGet('ing_pin_' + m); if (!r) return { err: 'nada' };
    try {
      var dentro = JSON.parse(td.decode(await abrir(await llaveEquipo(), 'pin|' + m, r.o)));
      var clave = td.decode(await abrir(await I.derivar(pin, I.unb64(r.salt)), 'pin|' + m, dentro));
      if (r.mal) { r.mal = 0; await poner('ing_pin_' + m, r); }
      return { clave: clave };
    } catch (e) {
      r.mal = (r.mal || 0) + 1;
      if (r.mal >= MAX) { await I.idbDel('ing_pin_' + m); return { err: 'bloq' }; }
      await poner('ing_pin_' + m, r); return { err: 'mal', quedan: MAX - r.mal };
    }
  }

  /* ---------- huella o rostro del equipo ---------- */
  async function llavePrf(prf, salt) {
    var k = await c.subtle.importKey('raw', prf, 'HKDF', false, ['deriveKey']);
    return c.subtle.deriveKey({ name: 'HKDF', hash: 'SHA-256', salt: salt, info: te.encode('vb-huella') }, k, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  }
  function salida(cr) { var x = cr && cr.getClientExtensionResults().prf; return x && x.results && x.results.first ? new Uint8Array(x.results.first) : null; }
  async function leer(id, ps) {
    return salida(await g.navigator.credentials.get({ publicKey: { challenge: rnd(32), allowCredentials: [{ type: 'public-key', id: id, transports: ['internal'] }], userVerification: 'required', timeout: 60000, extensions: { prf: { eval: { first: ps } } } } }));
  }
  async function bioCrear(m, clave, nombre) {
    var ps = rnd(32), org = (CM.db && CM.db.ong && CM.db.ong.nombre) || d.title || 'Sistema';
    var cr = await g.navigator.credentials.create({ publicKey: { challenge: rnd(32), rp: { name: String(org).slice(0, 60) }, user: { id: rnd(16), name: m, displayName: nombre || m }, pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -257 }],
      authenticatorSelection: { authenticatorAttachment: 'platform', userVerification: 'required', residentKey: 'preferred' }, attestation: 'none', timeout: 60000, extensions: { prf: { eval: { first: ps } } } } });
    var id = new Uint8Array(cr.rawId), x = cr.getClientExtensionResults().prf;
    if (!x || (!x.enabled && !x.results)) throw new Error('SIN_PRF');
    var s = salida(cr) || await leer(id, ps); if (!s) throw new Error('SIN_PRF');
    var salt = rnd(16);
    await poner('ing_bio_' + m, { v: 1, id: I.b64(id), ps: I.b64(ps), salt: I.b64(salt), o: await sellar(await llavePrf(s, salt), 'bio|' + m, te.encode(clave)) });
  }
  async function bioAbrir(m) {
    var r = await I.idbGet('ing_bio_' + m); if (!r) return null;
    var s = await leer(I.unb64(r.id), I.unb64(r.ps)); if (!s) throw new Error('SIN_PRF');
    return td.decode(await abrir(await llavePrf(s, I.unb64(r.salt)), 'bio|' + m, r.o));
  }
  function errBio(e) {
    if (e && (e.name === 'NotAllowedError' || e.name === 'AbortError')) return 'No se confirmó la huella. Probá de nuevo o usá tu clave.';
    if (e && e.message === 'SIN_PRF') return 'Este equipo no permite entrar con huella de forma segura. Podés usar un PIN.';
    return 'No se pudo leer la huella. Usá tu clave.';
  }

  /* ---------- pantalla de acceso ---------- */
  async function cargar() {
    var L = await I.idbGet('ing_gente'); S.L = Array.isArray(L) ? L : [];
    if (!S.sel && S.L[0]) S.sel = S.L[0].m;
    S.sop = await soporta();
    await cargarSel(); S.listo = true;
  }
  async function cargarSel() { S.pin = !!(S.sel && await I.idbGet('ing_pin_' + S.sel)); S.bio = !!(S.sel && S.sop && await I.idbGet('ing_bio_' + S.sel)); }
  function enAcceso() { return /^#\/acceso/.test(g.location.hash) && N.anon && d.querySelector('[data-form="acceso"]'); }
  function repintar(msg) {
    if (!enAcceso()) return; var f = d.querySelector('[data-form="acceso"]');
    if (f.elements.clave.value || (d.activeElement && d.activeElement.name === 'pin')) { if (msg) error(msg); return; }
    pintar(); if (msg) error(msg);
  }
  /* otros módulos vuelven a dibujar la pantalla apenas carga (menú, carpetas): si alguien ya está escribiendo su clave o leyendo un aviso, no se le borra */
  var r0 = CM.render, mio = false;
  function pintar() { mio = true; try { r0.apply(CM, arguments); } finally { mio = false; } }
  CM.render = function () {
    var f = !mio && enAcceso(), x = null;
    if (f) { var a = d.activeElement, pi = d.getElementById('ingPin'), rc = d.getElementById('ingRec');
      x = { c: f.elements.correo.value, k: f.elements.clave.value, p: pi && pi.value, rec: rc && rc.checked, e: [].map.call(d.querySelectorAll('.login .err'), function (n) { return [n.textContent, n.hidden]; }), foco: a && a.name && a.form ? [a.form.getAttribute('data-form'), a.name] : null, dis: [].some.call(d.querySelectorAll('.login button[type=submit]'), function (n) { return n.disabled; }) }; 
      if (x.dis) return; }
    r0.apply(this, arguments);
    f = x && enAcceso(); if (!f) return;
    if (x.c) f.elements.correo.value = x.c; f.elements.clave.value = x.k; var q = d.getElementById('ingPin'), rr = d.getElementById('ingRec'); if (q && x.p) q.value = x.p; if (rr && x.rec != null) rr.checked = x.rec;
    var n = d.querySelectorAll('.login .err'); if (n.length === x.e.length) x.e.forEach(function (v, i) { n[i].textContent = v[0]; n[i].hidden = v[1]; });
    if (x.foco) { var o = d.querySelector('[data-form="' + x.foco[0] + '"] [name="' + x.foco[1] + '"]'); if (o) { o.focus(); try { o.setSelectionRange(o.value.length, o.value.length); } catch (er) { /* correo no lo permite */ } } }
  };
  function error(t) { var e = d.querySelector('.ing-err'); if (e) { e.textContent = t || ''; e.hidden = !t; } }
  var DEDO = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M12 11v3a9 9 0 0 1-1.5 5M8 11a4 4 0 0 1 8 0v2a15 15 0 0 1-1 6M5 15v-4a7 7 0 0 1 12-5M19 10v3a18 18 0 0 1-.5 4"/></svg>';
  function bloque() {
    var h = '<p class="ing-err err" role="alert" hidden></p>';
    if (S.L.length) h += '<div class="ing-q"><b>¿Quién sos?</b><div>' + S.L.map(function (p) {
      var si = p.m === S.sel; return '<button type="button" class="btn' + (si ? ' pri' : '') + '" data-act="ing-quien" data-v="' + esc(p.m) + '" aria-pressed="' + si + '"><span>' + esc(p.n || p.m) + '</span><small>' + esc(p.r || '') + '</small></button>';
    }).join('') + '</div></div>';
    if (S.bio) h += '<button type="button" class="btn pri ing-h" data-act="ing-huella">' + DEDO + '<span>Entrar con huella o rostro</span></button>';
    if (S.pin) h += '<form data-form="ing-pin" class="f ing-p" autocomplete="off" novalidate><label class="sr" for="ingPin">PIN de este equipo</label><span class="pwrow"><input class="in" id="ingPin" name="pin" type="password" inputmode="numeric" pattern="[0-9]*" maxlength="8" autocomplete="off" placeholder="PIN de este equipo"><button class="btn' + (S.bio ? '' : ' pri') + '" type="submit">Entrar con PIN</button></span><p class="err" role="alert" data-err></p></form>';
    if (S.bio || S.pin) h += '<div class="ing-o"><span>o con tu correo y clave</span></div>';
    if (S.gmail) h += '<div class="note info">Google confirmó que sos <b>' + esc(S.gmail) + '</b>. Por única vez en este equipo, escribí tu clave del sistema.<label class="chk" style="margin-top:8px"><input type="checkbox" id="ingRec"> Recordarme en este equipo para entrar con Google sin la clave. Marcalo sólo si este equipo es tuyo.</label></div>';
    return h;
  }
  var v0 = CM.VIEWS.acceso;
  CM.VIEWS.acceso = function () {
    var h = v0.apply(this, arguments), a = '<form data-form="acceso"', i = typeof h === 'string' ? h.indexOf(a) : -1;
    if (i < 0) return h;
    var mail = S.gmail || S.sel; h = h.slice(0, i) + bloque() + h.slice(i);
    if (mail) h = h.replace('name="correo"', 'name="correo" value="' + esc(mail) + '"');
    /* Google va debajo del formulario; si no hay internet no aparece */
    h = h.replace(/(<form data-form="acceso"[\s\S]*?<\/form>)/, function (m) { return m + '<div id="ingGw" hidden><div class="ing-o"><span>o</span></div><div id="ingG"></div></div>'; });
    g.setTimeout(google, 0);
    return h;
  };

  /* ---------- entrar ---------- */
  var ocupado = false;
  function entrar(m, clave, tipo) {
    return N.login(m, clave).then(function () { S.gmail = ''; CM.audit('Ingreso con ' + tipo, 'en este equipo'); g.location.hash = '#/inicio'; pintar(); }, async function (e) {
      var st = e && e.status;
      if (st === 400 || st === 401 || st === 422) {
        await olvidar(m, true); await cargarSel(); pintar(); error('Tu clave cambió: entrá con la nueva y volvé a elegir cómo entrar en este equipo.'); return;
      }
      error(e && e.localErr ? e.localErr : e && e.sinMiembro ? 'Tu usuario no está habilitado en esta organización. Consultá con la administración.' : st === 429 ? 'Demasiados intentos. Esperá unos minutos y probá de nuevo.' : 'No hay conexión con el servidor. Probá de nuevo en un momento.');
    });
  }
  async function olvidar(m, credenciales) { await I.idbDel('ing_pin_' + m); await I.idbDel('ing_bio_' + m); await I.idbDel('ing_goo_' + m); if (!credenciales) { await poner('ing_gente', S.L = S.L.filter(function (p) { return p.m !== m; })); } }
  CM.acts['ing-quien'] = function (t) { S.sel = mm(t.getAttribute('data-v')); S.gmail = ''; cargarSel().then(function () { pintar(); var e = d.querySelector('.ing-h') || d.querySelector('#ingPin') || d.querySelector('[data-form="acceso"] [name=clave]'); if (e) e.focus(); }); };
  CM.acts['ing-huella'] = function (t) {
    if (ocupado) return; ocupado = true; error(''); t.disabled = true;
    bioAbrir(S.sel).then(function (p) { return p ? entrar(S.sel, p, 'huella o rostro') : cargarSel().then(function () { pintar(); }); }, function (e) { error(errBio(e)); })
      .then(function () { ocupado = false; if (t.isConnected) t.disabled = false; }, function () { ocupado = false; });
  };
  CM.forms['ing-pin'] = function (f) {
    var p = f.elements.pin.value; if (!pinOk(p)) return fail(f, 'pin', 'El PIN son de 4 a 8 números.');
    if (ocupado) return; ocupado = true; var b = f.querySelector('button[type=submit]'); b.disabled = true;
    pinAbrir(S.sel, p).then(async function (r) {
      f.elements.pin.value = '';
      if (r.clave) return entrar(S.sel, r.clave, 'PIN');
      if (r.err === 'mal') return fail(f, 'pin', 'PIN incorrecto. Te queda' + (r.quedan === 1 ? ' 1 intento.' : 'n ' + r.quedan + ' intentos.'));
      await cargarSel(); pintar(); error(r.err === 'bloq' ? 'Demasiados PIN equivocados: entrá con tu clave y creá el PIN de nuevo.' : 'Este equipo no tiene PIN. Entrá con tu clave.');
    }).then(function () { ocupado = false; if (b.isConnected) b.disabled = false; }, function () { ocupado = false; if (b.isConnected) b.disabled = false; error('No se pudo abrir el PIN. Entrá con tu clave.'); });
  };

  /* ---------- Google ---------- */
  function gis() { return g.google && g.google.accounts && g.google.accounts.id; }
  function google() {
    var w = d.getElementById('ingGw'), b = d.getElementById('ingG'); if (!w || !b || g.navigator.onLine === false) return;
    if (gis()) {
      gis().initialize({ client_id: GID, callback: respuesta });
      b.innerHTML = ''; gis().renderButton(b, { theme: 'outline', size: 'large', width: Math.min(380, Math.max(220, w.parentNode.clientWidth - 40 || 320)), text: 'continue_with', locale: 'es' }); w.hidden = false; return;
    }
    if (d.getElementById('ingGs')) return;
    var s = d.createElement('script'); s.id = 'ingGs'; s.src = 'https://accounts.google.com/gsi/client'; s.async = true; s.onload = google; s.onerror = function () { s.remove(); }; d.head.appendChild(s);
  }
  function respuesta(r) {
    var j; try {
      var p = r.credential.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'); j = JSON.parse(td.decode(I.unb64(p + '='.repeat((4 - p.length % 4) % 4))));
      if (j.aud !== GID || !/^(https:\/\/)?accounts\.google\.com$/.test(j.iss) || j.exp * 1000 < Date.now() || !j.email_verified) throw 0;
    } catch (e) { return error('Google no confirmó tu cuenta. Probá de nuevo.'); }
    var m = mm(j.email);
    I.idbGet('ing_goo_' + m).then(async function (x) {
      if (x) { try { var cl = td.decode(await abrir(await llaveEquipo(), 'goo|' + m, x)); S.sel = m; return entrar(m, cl, 'Google'); } catch (e) { await I.idbDel('ing_goo_' + m); } }
      S.gmail = m; S.sel = m; await cargarSel(); pintar(); var f = d.querySelector('[data-form="acceso"] [name=clave]'); if (f) f.focus();
    });
  }
  S._google = respuesta;

  /* ---------- después de entrar ---------- */
  var l0 = N.login;
  N.login = function (correo, clave) {
    var rec = d.getElementById('ingRec'), recordar = !!(rec && rec.checked && S.gmail && S.gmail === mm(correo));
    return l0.apply(this, arguments).then(function (r) { try { alEntrar(mm(correo), clave, recordar); } catch (e) { /* entrar siempre funciona */ } return r; });
  };
  async function alEntrar(m, clave, recordar) {
    var s = N.ses, me = (s && s.me) || {}; S.gmail = '';
    S.sel = m; S.L = [{ m: m, n: me.nombre, r: CM.ROLES[me.rol] || '', ts: Date.now() }].concat((await I.idbGet('ing_gente') || []).filter(function (p) { return p.m !== m; })).slice(0, 8);
    await poner('ing_gente', S.L);
    if (me.cambiar) return;                       /* clave temporal: primero elige la suya */
    if (recordar) await poner('ing_goo_' + m, await sellar(await llaveEquipo(), 'goo|' + m, te.encode(clave)));
    S.pass = clave; clearTimeout(S.pt); S.pt = setTimeout(function () { S.pass = null; }, 180000);
    await cargarSel();
    if (S.pin || S.bio || await I.idbGet('ing_no_' + m)) return;
    setTimeout(function () { if (N.ses === s && !CM.modal.isOpen()) elegir(true); }, 1500);
  }
  function elegir(primera) {
    var op = function (a, ic, t, x) { return '<button type="button" class="btn ing-op" data-act="' + a + '"><i aria-hidden="true">' + ic + '</i><span><b>' + t + '</b><small>' + x + '</small></span></button>'; };
    CM.modal.open({ title: primera ? '¿Cómo querés entrar la próxima vez?' : 'Cómo entro en este equipo', body: '<p style="margin-top:0">Elegí para <b>este equipo</b>. Tu correo y tu clave siguen funcionando siempre.</p><div class="ing-ops">' +
      (S.sop ? (S.bio ? op('ing-bio-no', '👆', 'Huella o rostro: activado', 'Tocá para quitarlo de este equipo') : op('ing-bio-si', '👆', 'Huella o rostro', 'Con el lector o la cámara de este equipo')) : '') +
      (S.pin ? op('ing-pin-no', '🔢', 'PIN: activado', 'Tocá para quitarlo de este equipo') : op('ing-pin-si', '🔢', 'PIN de 4 a 8 números', 'El más rápido en el mostrador')) +
      (primera ? op('ing-despues', '✉️', 'Seguir con correo y clave', 'No volver a preguntar en este equipo') : op('ing-olvidar', '🚪', 'Olvidarme en este equipo', 'Saca tu nombre, PIN, huella y Google de esta computadora')) + '</div>' +
      (S.sop ? '<p class="hint" style="margin:10px 0 0">Activá la huella sólo si las huellas guardadas en este equipo son tuyas.</p>' : ''),
      footer: '<button class="btn" data-act="modal-close">' + (primera ? 'Ahora no' : 'Cerrar') + '</button>' });
  }
  CM.acts['mi-ingreso'] = function () { S.sel = mm(N.ses && N.ses.correo); cargar().then(function () { elegir(false); }); };
  CM.acts['ing-despues'] = function () { poner('ing_no_' + S.sel, 1); CM.modal.close(true); };
  function pedir(pin) {
    CM.modal.open({ title: pin ? 'Elegí tu PIN' : 'Entrar con huella o rostro', body: '<form id="fING" data-form="ing-activar" class="f" autocomplete="off" novalidate><input type="hidden" name="tipo" value="' + (pin ? 'pin' : 'bio') + '">' +
      (S.pass ? '' : CM.U.fl('Tu clave actual', '<input class="in" type="password" name="act" autocomplete="current-password">')) +
      (pin ? CM.U.fl('PIN (4 a 8 números)', '<input class="in" type="password" name="p1" inputmode="numeric" maxlength="8" autocomplete="off">') + CM.U.fl('Repetí el PIN', '<input class="in" type="password" name="p2" inputmode="numeric" maxlength="8" autocomplete="off">') : '<p style="margin:0">El equipo te va a pedir la huella, el rostro o el PIN de Windows. No guardamos tu huella.</p>') +
      '<p class="err" role="alert" data-err></p></form>', footer: '<button class="btn" data-act="modal-close">Cancelar</button><button class="btn pri" type="submit" form="fING">' + (pin ? 'Guardar PIN' : 'Activar') + '</button>' });
  }
  CM.acts['ing-pin-si'] = function () { pedir(true); };
  CM.acts['ing-bio-si'] = function () { if (S.pass) activar(S.pass, null).then(ok, function (e) { CM.toast(errBio(e), true); }); else pedir(false); };
  CM.acts['ing-pin-no'] = function () { I.idbDel('ing_pin_' + S.sel).then(cargarSel).then(function () { CM.audit('PIN quitado', 'de este equipo'); CM.modal.close(true); CM.toast('Este equipo ya no entra con tu PIN.'); }); };
  CM.acts['ing-bio-no'] = function () { I.idbDel('ing_bio_' + S.sel).then(cargarSel).then(function () { CM.audit('Huella de ingreso quitada', 'de este equipo'); CM.modal.close(true); CM.toast('Este equipo ya no entra con tu huella.'); }); };
  CM.acts['ing-olvidar'] = function () { var m = S.sel; olvidar(m).then(function () { S.sel = ''; S.pin = S.bio = false; CM.audit('Equipo olvidado', 'ingreso'); CM.modal.close(true); CM.toast('Listo: tu nombre y tus accesos salieron de este equipo.'); }); };
  function ok(t) { CM.modal.close(true); CM.toast(t); }
  async function activar(clave, pin) {
    var m = mm(N.ses.correo);
    if (pin) { await pinGuardar(m, clave, pin); CM.audit('PIN de ingreso creado', 'en este equipo'); } else { await bioCrear(m, clave, N.ses.me.nombre); CM.audit('Huella de ingreso activada', 'en este equipo'); }
    await I.idbDel('ing_no_' + m); S.sel = m; await cargarSel();
    return pin ? 'Listo: la próxima vez podés entrar con tu PIN en este equipo.' : 'Listo: la próxima vez entrás con tu huella.';
  }
  CM.forms['ing-activar'] = function (f) {
    var e = f.elements, pin = e.tipo.value === 'pin', s = N.ses; if (!s) return;
    if (e.act && !e.act.value) return fail(f, 'act', 'Escribí tu clave actual.');
    if (pin && !pinOk(e.p1.value)) return fail(f, 'p1', 'El PIN son de 4 a 8 números.');
    if (pin && /^(\d)\1+$|^(0123|1234|12345|123456|4321)$/.test(e.p1.value)) return fail(f, 'p1', 'Ese PIN es muy fácil de adivinar. Elegí otro.');
    if (pin && e.p1.value !== e.p2.value) return fail(f, 'p2', 'Los dos PIN no coinciden.');
    var b = d.querySelector('button[form=fING]'); if (b) b.disabled = true;
    /* la clave se comprueba contra los datos cifrados de este equipo: sirve también sin internet */
    var clave = e.act ? e.act.value : S.pass;
    (e.act ? I.guardarLocal().then(function () { return I.idbGet('db_' + s.uid); }).then(function (x) { return I.derivar(clave, I.unb64(x.s)).then(function (k) { return I.descifrar(k, x); }); }).then(function () { }, function () { var er = new Error('clave'); throw er; }) : Promise.resolve())
      .then(function () { return activar(clave, pin ? e.p1.value : null); }).then(ok, function (er) {
        if (b) b.disabled = false; if (er && er.message === 'clave') return fail(f, 'act', 'Esa no es tu clave actual.');
        fail(f, pin ? 'p1' : 'tipo', pin ? 'No se pudo guardar el PIN en este equipo.' : errBio(er));
      });
  };
  /* en «Mi clave», el acceso para cambiarlo cuando se quiera */
  var mc0 = CM.modalClave;
  CM.modalClave = function (forzada) {
    mc0.apply(this, arguments); if (forzada) return;
    var f = d.getElementById('fCL'); if (f) f.insertAdjacentHTML('beforebegin', '<button type="button" class="btn ing-op" data-act="mi-ingreso" style="margin-bottom:14px"><i aria-hidden="true">👆</i><span><b>Entrar con huella, rostro o PIN</b><small>Elegí cómo entrar en este equipo</small></span></button>');
  };
  /* al cerrar la sesión no queda la clave en memoria */
  var sa0 = N.salir; N.salir = function () { S.pass = null; return sa0.apply(this, arguments); };

  var st = d.createElement('style');
  st.textContent = '.ing-q>b{display:block;margin:0 0 8px}.ing-q>div{display:grid;grid-template-columns:1fr 1fr;gap:8px}.ing-q .btn{display:grid;gap:2px;justify-items:start;text-align:left;height:auto;min-height:54px;padding:9px 12px;overflow:hidden}.ing-q .btn span{font-weight:700;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.ing-q .btn small{opacity:.75}' +
    '.ing-h{display:flex!important;align-items:center;justify-content:center;gap:10px;min-height:50px;width:100%}.ing-p{margin:0}.ing-p .pwrow{display:flex;gap:8px}.ing-p .in{flex:1;min-width:0}.ing-o{display:flex;align-items:center;gap:12px;font-size:13px;opacity:.75;margin:2px 0}.ing-o:before,.ing-o:after{content:"";flex:1;height:1px;background:currentColor;opacity:.3}' +
    '#ingG{display:flex;justify-content:center;margin-top:10px;min-height:44px;color-scheme:light}.ing-ops{display:grid;gap:8px}.ing-op{display:flex!important;align-items:center;gap:12px;text-align:left;width:100%;height:auto;min-height:58px;padding:10px 14px;justify-content:flex-start;white-space:normal}.ing-op i{font-style:normal;font-size:22px}.ing-op span{display:grid;gap:2px}.ing-op small{opacity:.75;font-weight:400}.ing-err:empty{display:none}@media(max-width:420px){.ing-q>div{grid-template-columns:1fr}}';
  d.head.appendChild(st);
  cargar().then(function () { if (S.L.length) repintar(); }, function () { /* sin guardado en el equipo: queda el ingreso de siempre */ });
})(window);
