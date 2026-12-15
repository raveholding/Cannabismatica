"""2026-12-15 (Chromium real + DOS agentes SIMULADOS = dos computadoras; datos FICTICIOS).
· Huellas compartidas: llave de la ONG creada en la PC A, escrita en la PC B (código equivocado rechazado), la huella registrada
  en A llega cifrada (sobre) y se carga en B; quitada en A, se borra en B; consentimiento viejo no se comparte hasta renovarlo.
· Huella automática en cualquier pantalla → Dispensa con el paciente; F8 fuera de la Dispensa → huella primero.
· Dispensa: búsqueda de paciente en vivo (palabras en cualquier orden, flechas y Enter), pausa (Alt+E / Alt+R), ingreso y
  egreso, calculadora (Alt+C), confirmación compacta con 2 productos, «Imprimir detalle» y ticket de la ONG al confirmar.
· Lectura: títulos en mayúscula, nombre del dato en negrita; botón «Carpeta del legajo».
Uso: python3 t/e2e_1215.py"""
import http.server, os, socketserver, threading, json, subprocess, tempfile, time, re, queue
from playwright.sync_api import sync_playwright
RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); os.chdir(RAIZ)
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = socketserver.TCPServer(('127.0.0.1', 0), Q); threading.Thread(target=srv.serve_forever, daemon=True).start()
ORIG = 'http://127.0.0.1:%d' % srv.server_address[1]
U = ORIG + '/' + os.environ.get('PAGINA', 'dev.html')
oks, fallas = [0], []
def chk(c, n):
    if c: oks[0] += 1; print('ok  ' + n)
    else: fallas.append(n); print('FALLA ' + n)
tmp = tempfile.mkdtemp(); exe = os.path.join(tmp, 'agente')
subprocess.run(['go', 'build', '-o', exe, '.'], cwd='tools/agente-huellas', check=True)
AG = {}
def agente(nom, puerto):
    dd = os.path.join(tmp, nom); os.makedirs(dd)
    open(os.path.join(dd, 'agente.json'), 'w').write(json.dumps({'puerto': puerto, 'origenes': ['https://raveholding.github.io'], 'equipo': 'PC-' + nom}))
    pr = subprocess.Popen([exe, '-simular', '-origen', ORIG], env=dict(os.environ, VBONG_HUELLAS_DIR=dd), stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True)
    q = queue.Queue(); threading.Thread(target=lambda: [q.put(l) for l in pr.stdout], daemon=True).start()
    AG[nom] = (pr, q, puerto)
agente('A', 52181); agente('B', 52192)
def codigo(nom):
    q = AG[nom][1]; t0 = time.time(); visto = False
    while time.time() - t0 < 5:
        try: l = q.get(timeout=0.5)
        except queue.Empty: continue
        if 'emparejar' in l: visto = True
        m = re.search(r'\b(\d{6})\b', l)
        if m and visto: return m.group(1)
    return None
time.sleep(0.8)
try:
    with sync_playwright() as pw:
        b = pw.chromium.launch()
        errs = []
        def pagina():
            ctx = b.new_context(viewport={'width': 1366, 'height': 900})
            p = ctx.new_page()
            p.on('pageerror', lambda e: errs.append(str(e))); p.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
            p.route('**/js/config.js*', lambda r: r.fulfill(status=200, content_type='application/javascript', body="window.CM_CFG={url:'',key:'',inactividadMin:15};"))
            p.route('**/*supabase.co/**', lambda r: r.abort())
            p.goto(U); p.wait_for_timeout(700)
            p.evaluate("(()=>{const u=CM.db.users[0];u.activo=true;u.rol='admin';CM.ses.set(u.id);CM.db.cfg.rol='admin';CM.db.cfg.operador=u.nombre;CM.save();})()")
            return p
        A = pagina(); B = pagina()
        def ir(p, h): p.goto(U + '#/inicio'); p.wait_for_timeout(80); p.goto(U + h); p.wait_for_timeout(450)
        def dedo(p, d, veces=1, cada=1.1):
            for _ in range(veces):
                p.evaluate("CM.huella.pedir('/sim/dedo',{dedo:%s})" % json.dumps(d)); time.sleep(cada)
        def emparejar(p, nom):
            port = 52181  # la página siempre habla con 127.0.0.1:52181; la «PC B» se redirige a su agente
            if nom == 'B': p.route('http://127.0.0.1:52181/**', lambda r: r.fulfill(response=r.fetch(url=r.request.url.replace(':52181/', ':52192/'))))
            p.evaluate("(()=>{CM.db.cfg.huella={on:true,puerto:%d,legal:{ts:new Date().toISOString(),user:'prueba',version:'H2'}};CM.save();})()" % port)
            p.evaluate("fetch('http://127.0.0.1:%d/emparejar/iniciar',{method:'POST'})" % port); time.sleep(0.6)
            cod = codigo(nom)
            j = p.evaluate("fetch('http://127.0.0.1:%d/emparejar/confirmar',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({Codigo:%s})}).then(r=>r.json())" % (port, json.dumps(cod)))
            p.evaluate("(j=>{localStorage.setItem('vbong_huella_par',JSON.stringify({clave:j.clave,equipo:j.equipo,ts:Date.now()}));})(%s)" % json.dumps(j))
            p.evaluate("CM.huella.detectar()"); p.wait_for_timeout(600)
            return p.evaluate("CM.huella.listo()")
        chk(emparejar(A, 'A') and emparejar(B, 'B'), 'dos computadoras con su lector emparejado')
        dnis = A.evaluate("Object.keys(CM.db.pacientes).filter(k=>CM.reglasDispensar(CM.db.pacientes[k]).bloquea===false).slice(0,2)")
        A.evaluate("(()=>{%s.forEach((d,i)=>{CM.db.pacientes[d].leg='L-COMP0'+i;});CM.save();})()" % json.dumps(dnis))
        # ---- llave de la ONG en A ----
        ir(A, '#/perifericos')
        chk(A.locator('h2', has_text='Huellas en todas las computadoras').count() == 1 and A.locator('[data-act=hu3-crear]').count() == 1, 'Periféricos ofrece crear la llave de huellas de la ONG')
        A.click('[data-act=hu3-crear]'); A.wait_for_timeout(700)
        cod = (re.search(r'HV-[A-Z2-7-]+', A.locator('#modalRoot').inner_text()) or [None])[0]
        chk(bool(cod) and A.evaluate("!!CM.db.cfg.huella.llave && CM.huella.st.llave===CM.db.cfg.huella.llave"), 'llave creada: se muestra el código %s y la ONG guarda sólo el control' % cod)
        chk(A.evaluate("JSON.stringify(CM.db).indexOf(%s)<0" % json.dumps(cod or 'x')), 'el código de la llave no se guarda en la base (no va a la nube)')
        A.click('#modalRoot [data-act=modal-close]'); A.wait_for_timeout(200)
        # ---- registrar huella en A ----
        ir(A, '#/paciente/' + dnis[0]); A.click('[data-act=hu-enrolar]'); A.wait_for_timeout(300)
        chk('cualquiera de sus computadoras' in A.locator('#modalRoot').inner_text(), 'el consentimiento nuevo explica que se comparte cifrada entre las PC de la ONG')
        A.check('#fHU [name=acepta]'); A.click('#modalRoot button[type=submit][form=fHU]'); A.wait_for_timeout(500)
        dedo(A, 'X', 3, 2.0); A.wait_for_timeout(1500)
        h = A.evaluate("CM.db.pacientes[%s].huella" % json.dumps(dnis[0]))
        chk(h and h.get('sobre') and h.get('llave') == A.evaluate("CM.db.cfg.huella.llave"), 'registrada en A con su sobre cifrado')
        chk(h and 'dedo|X' not in json.dumps(h) and A.evaluate("CM.huellaCompartida(CM.db.pacientes[%s])" % json.dumps(dnis[0])), 'el legajo no lleva la plantilla legible')
        # ---- «la nube»: B recibe el legajo y la configuración ----
        pac = A.evaluate("CM.db.pacientes[%s]" % json.dumps(dnis[0])); cfgA = A.evaluate("CM.db.cfg.huella")
        B.evaluate("(([d,p,c])=>{CM.db.pacientes[d]=p;CM.db.cfg.huella=Object.assign(CM.db.cfg.huella,{llave:c.llave});CM.save();})(%s)" % json.dumps([dnis[0], pac, cfgA]))
        ir(B, '#/perifericos'); B.wait_for_timeout(400)
        chk(B.locator('[data-form=hu3-poner]').count() == 1, 'en B pide el código de la llave')
        B.fill('[data-form=hu3-poner] [name=codigo]', 'HV-AAAAA-AAAAA-AAAAA-AAAAA-AAAAA-A'); B.click('[data-form=hu3-poner] button[type=submit]'); B.wait_for_timeout(700)
        chk('no es el de la llave' in B.locator('[data-form=hu3-poner] [data-err]').inner_text() and not B.evaluate("CM.huella.st.llave"), 'un código equivocado se rechaza sin tocar el lector')
        B.fill('[data-form=hu3-poner] [name=codigo]', cod.lower()); B.click('[data-form=hu3-poner] button[type=submit]'); B.wait_for_timeout(2500)
        reg = B.evaluate("CM.huella.pedir('/registradas',{}).then(j=>j.refs)")
        chk(reg.get('L-COMP00') == h['hash'], 'B cargó la huella de A en su lector (mismo hash)')
        # ---- huella automática en B, en cualquier pantalla ----
        ir(B, '#/pacientes'); B.wait_for_timeout(1800)
        dedo(B, 'X', 1, 0.3); B.wait_for_timeout(2500)
        chk(B.evaluate("location.hash") == '#/dispensa' and B.evaluate("CM.dispensaST.dni") == dnis[0], 'apoyar el dedo en cualquier pantalla abre la Dispensa con el paciente (huella registrada en otra PC)')
        chk(B.evaluate("CM.db.audit.some(a=>a.accion==='Huella: paciente identificado'&&/automática/.test(a.detalle||a.det||JSON.stringify(a)))"), 'la identificación automática queda en la auditoría')
        # ---- F8 fuera de la Dispensa ----
        B.evaluate("CM.dispensaST.dni='';CM.huella.escucha.pausa=Date.now()+60000"); ir(B, '#/inicio'); B.wait_for_timeout(300)
        B.keyboard.press('F8'); B.wait_for_timeout(500)
        chk('Identificar por huella' in (B.locator('#mdT').inner_text() if B.locator('#mdT').count() else ''), 'F8 en cualquier pantalla: huella primero')
        dedo(B, 'X', 1, 0.3); B.wait_for_timeout(2200)
        chk(B.evaluate("location.hash") == '#/dispensa' and B.evaluate("CM.dispensaST.dni") == dnis[0], 'F8 + dedo → Dispensa con el paciente')
        B.evaluate("CM.huella.escucha.pausa=0")
        # ---- quitar en A → se borra en B ----
        A.evaluate("CM.huella.escucha.pausa=Date.now()+60000")
        ir(A, '#/paciente/' + dnis[0]); A.click('[data-act=hu-quitar]'); A.wait_for_timeout(300)
        A.fill('#fHQ [name=motivo]', 'lo pidió el paciente'); A.click('#modalRoot button[type=submit][form=fHQ]'); A.wait_for_timeout(800)
        pac = A.evaluate("CM.db.pacientes[%s]" % json.dumps(dnis[0]))
        B.evaluate("(([d,p])=>{CM.db.pacientes[d]=p;CM.save();})(%s)" % json.dumps([dnis[0], pac]))
        r = B.evaluate("CM.huella.sincronizar(true)")
        reg = B.evaluate("CM.huella.pedir('/registradas',{}).then(j=>j.refs)")
        chk('L-COMP00' not in reg and r and r['borradas'] == 1, 'quitada en A, se borra también en B: %s' % r)
        # ---- consentimiento viejo: no se comparte hasta renovarlo ----
        ir(A, '#/paciente/' + dnis[1]); A.click('[data-act=hu-enrolar]'); A.wait_for_timeout(300)
        A.check('#fHU [name=acepta]'); A.click('#modalRoot button[type=submit][form=fHU]'); A.wait_for_timeout(500)
        dedo(A, 'Y', 3, 2.0); A.wait_for_timeout(1500)
        A.evaluate("(()=>{const h=CM.db.pacientes[%s].huella;delete h.sobre;delete h.llave;h.consent.version='H1-2026-11-21';CM.save();})()" % json.dumps(dnis[1]))
        A.evaluate("CM.huella.sincronizar(true)")
        chk(A.evaluate("!CM.db.pacientes[%s].huella.sobre" % json.dumps(dnis[1])), 'huella con el consentimiento anterior: no se sube')
        ir(A, '#/paciente/' + dnis[1])
        chk(A.locator('[data-act=hu3-renovar]').count() == 1, 'el legajo ofrece «Renovar consentimiento»')
        A.click('[data-act=hu3-renovar]'); A.wait_for_timeout(300); A.check('#fHR [name=acepta]'); A.click('#modalRoot button[type=submit][form=fHR]'); A.wait_for_timeout(2000)
        chk(A.evaluate("CM.huellaCompartida(CM.db.pacientes[%s])" % json.dumps(dnis[1])), 'renovado el consentimiento, la huella se comparte')
        A.evaluate("CM.huella.escucha.pausa=0")

        # ================= Dispensa (en B) =================
        p = B; ev = p.evaluate
        ev("CM.huella.escucha.pausa=Date.now()+600000")
        x = ev("(()=>{const ps=Object.values(CM.db.pacientes).filter(p=>!p.baja&&CM.reglasDispensar(p).bloquea===false&&/\\s/.test(p.nombre));return ps[0];})()")
        pal = x['nombre'].split()
        ir(p, '#/dispensa')
        p.fill('#dzPac', (pal[-1][:4] + ' ' + pal[0][:3]).lower()); p.wait_for_timeout(300)
        chk(p.locator('#dzPacL .dz-po').count() >= 1 and x['nombre'] in p.locator('#dzPacL').inner_text(), 'buscar paciente: la lista aparece mientras se escribe (palabras en cualquier orden)')
        n = p.locator('#dzPacL .dz-po').count(); idx = [i for i in range(n) if x['nombre'] in p.locator('#dzPacL .dz-po').nth(i).inner_text()][0]
        for _ in range(idx): p.keyboard.press('ArrowDown')
        p.keyboard.press('Enter'); p.wait_for_timeout(300)
        chk(ev("CM.dispensaST.dni") == x['dni'], 'flechas + Enter eligen al paciente')
        lid = ev("CM.lotesVivos().filter(l=>CM.stockLote(l.id)>2)[0].id"); lid2 = ev("CM.lotesVivos().filter(l=>CM.stockLote(l.id)>2)[1].id")
        ev("CM.acts['dz-add']({getAttribute:()=>%s})" % json.dumps(lid)); p.wait_for_timeout(200)
        p.locator('body').click(position={'x': 5, 'y': 5}); p.keyboard.press('Alt+e'); p.wait_for_timeout(400)
        chk(ev("CM.dispensaST.lines.length===0 && CM.dzPausas().length===1"), 'Alt+E pone la dispensa en pausa (no toca stock)')
        p.keyboard.press('Alt+r'); p.wait_for_timeout(400)
        chk(p.locator('#modalRoot [data-act=dz-retomar]').count() == 1, 'Alt+R lista las dispensas en pausa')
        p.click('#modalRoot [data-act=dz-retomar]'); p.wait_for_timeout(400)
        chk(ev("CM.dispensaST.lines.length===1 && CM.dispensaST.dni===%s && CM.dzPausas().length===0" % json.dumps(x['dni'])), 'retomada con el paciente y los productos')
        chk(p.locator('.dz-ex [data-act=caja-mov][data-tipo=ingreso]').count() == 1 and p.locator('.dz-ex [data-act=caja-mov][data-tipo=egreso]').count() == 1, 'Dispensa con Ingreso y Egreso')
        p.click('.dz-ex [data-act=caja-mov][data-tipo=egreso]'); p.wait_for_timeout(400)
        chk(p.locator('#modalRoot').inner_text().strip() != '' or p.locator('.toast', has_text='Abrí la caja').count() >= 1, 'Egreso abre el movimiento de caja (o pide abrir la caja)')
        if p.locator('#modalRoot .ov').count(): p.click('#modalRoot [data-act=modal-close]'); p.wait_for_timeout(200)
        p.locator('body').click(position={'x': 5, 'y': 5}); p.keyboard.press('Alt+c'); p.wait_for_timeout(300)
        chk(p.locator('#vbkalc').is_visible(), 'Alt+C abre la calculadora')
        for k in ['1', '2', '+', '8', 'Enter']: p.keyboard.press(k)
        chk('20' in p.locator('#vbkalc .vbk-tot').inner_text(), 'la calculadora suma: %s' % p.locator('#vbkalc .vbk-tot').inner_text())
        p.keyboard.press('Alt+c'); p.wait_for_timeout(200)
        # dos productos → confirmación compacta
        ev("CM.acts['dz-add']({getAttribute:()=>%s})" % json.dumps(lid2)); p.wait_for_timeout(200)
        ev("CM.acts['dz-ok']()"); p.wait_for_timeout(700)
        chk(ev("document.getElementById('fDS').classList.contains('ds-varios')"), 'confirmación con 2 productos')
        hrow = ev("Math.max(...[...document.querySelectorAll('#fDS .ds-row')].map(r=>r.getBoundingClientRect().height))")
        chk(hrow < 150, 'cada producto en una fila compacta (alto %d px)' % hrow)
        chk(p.locator('#fDS fieldset [data-act=ds-detalle]').count() == 1 and p.locator('#fDS [name=tkauto]').count() == 1, 'al pie de la donación: «Imprimir detalle» y «ticket al confirmar»')
        ev("void(window.__tk=[],CM.ticketImprimir=(t,x)=>{window.__tk.push([t,x]);return Promise.resolve();})")
        p.click('#fDS [data-act=ds-detalle]'); p.wait_for_timeout(200)
        chk(ev("window.__tk.length===1 && /DETALLE DE DISPENSA/.test(window.__tk[0][1])"), 'imprime el detalle antes de confirmar')
        p.check('#fDS [name=tkauto]')
        if p.locator('#fDS [name=obs]').count(): p.fill('#fDS [name=obs]', 'prueba automática')
        p.click('#modalRoot button[type=submit][form=fDS]'); p.wait_for_timeout(1200)
        tk = ev("(window.__tk.slice(-1)[0]||['',''])[1]")
        ong = ev("CM.db.ong.nombre").upper()
        chk('COMPROBANTE DE DISPENSA' in tk and ong.split()[0] in tk and 'Legajo' in tk, 'ticket de la ONG impreso al confirmar')
        chk(ev("localStorage.getItem('vbong_tk_auto')") == '1', 'la opción del ticket se recuerda en esta PC')
        if p.locator('#modalRoot .ov').count(): p.click('#modalRoot [data-act=modal-close]'); p.wait_for_timeout(200)
        # lectura y carpeta
        ir(p, '#/paciente/' + x['dni'])
        chk(ev("getComputedStyle(document.querySelector('.card h2')).textTransform") == 'uppercase', 'títulos de sección en mayúscula')
        chk(ev("(()=>{const s=document.querySelector('.kv>div>small');return s?+getComputedStyle(s).fontWeight:0;})()") >= 700, 'nombre del dato en negrita')
        chk(p.locator('[data-act=ir-carpeta]').count() == 1, 'botón «Carpeta del legajo» junto a «Editar historia clínica»')
        p.click('[data-act=ir-carpeta]'); p.wait_for_timeout(900)
        chk(ev("(()=>{const r=document.getElementById('carpetaLegajo').getBoundingClientRect();return r.top>=0&&r.top<innerHeight;})()"), 'lleva directo a la carpeta del legajo')
        malos = [e for e in errs if 'supabase' not in e and 'Failed to load' not in e and '5219' not in e and '52181' not in e and 'ERR_CONNECTION_REFUSED' not in e and 'net::' not in e]
        chk(not malos, 'consola sin errores: %s' % malos[:4])
        b.close()
finally:
    for pr, _, _ in AG.values():
        if pr.poll() is None: pr.terminate()
print('\n%d ok · %d fallas' % (oks[0], len(fallas)))
if fallas: raise SystemExit(1)
