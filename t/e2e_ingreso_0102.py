"""2027-01-02 · Ingreso de Vincular Business en las ONG: correo y clave (como siempre), PIN, huella o rostro y Google. Nube simulada, datos ficticios.
Uso: python3 t/e2e_ingreso_0102.py [carpeta de capturas] (RAIZ_ONG, PAGINA)"""
import http.server, os, re, socketserver, threading, sys, json, time, base64
from playwright.sync_api import sync_playwright
CAP = sys.argv[1] if len(sys.argv) > 1 else ''
os.chdir(os.environ.get('RAIZ_ONG') or os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = socketserver.ThreadingTCPServer(('127.0.0.1', 0), Q); threading.Thread(target=srv.serve_forever, daemon=True).start()
PG = os.environ.get('PAGINA', 'index.html'); html = open(PG, encoding='utf8').read()
NUBE = re.search(r'https://[a-z]{20}\.supabase\.co', html).group(0); U = 'http://localhost:%d/%s' % (srv.server_address[1], PG); res = []
def chk(c, m, x=''): res.append(bool(c)); print(('ok    ' if c else 'FALLA ') + m, '' if c else x)
CL = {'ana@ong.org': 'ClaveAna2027', 'luis@ong.org': 'ClaveLuis2027'}; GEN = {'ana@ong.org': ('Ana Prueba', 'admin', 'u-ana'), 'luis@ong.org': ('Luis Prueba', 'operador', 'u-luis')}
ST = {'red': True, 'quien': '', 'logins': []}
H = {'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*', 'Access-Control-Allow-Methods': '*'}
def nube(r):
    u = r.request.url
    if not ST['red']: return r.abort()
    if r.request.method == 'OPTIONS': return r.fulfill(status=200, headers=H, body='')
    b, s = 'null', 200
    if 'grant_type=password' in u:
        j = r.request.post_data_json; ST['logins'].append(j['email'])
        if CL.get(j['email']) != j['password']: b, s = '{"error_code":"invalid_credentials","msg":"Invalid login credentials"}', 400
        else: ST['quien'] = j['email']; b = json.dumps({'access_token': 'x', 'refresh_token': 'y', 'expires_in': 3600, 'user': {'id': GEN[j['email']][2]}})
    elif '/token' in u: b = json.dumps({'access_token': 'x', 'refresh_token': 'y', 'expires_in': 3600, 'user': {'id': GEN[ST['quien']][2]}})
    elif 'miembro_actual' in u: n, rol, _ = GEN[ST['quien']]; b = json.dumps({'nombre': n, 'correo': ST['quien'], 'rol': rol, 'tenant': {'nombre': 'ONG'}})
    elif 'equipo_num' in u: b = '3'
    elif 'sync_push' in u: b = json.dumps([{'ok': True, 'v': 1} for _ in r.request.post_data_json['p_cambios']])
    elif '/registros?' in u or 'solicitudes_listar' in u: b = '[]'
    elif 'bootstrap_estado' in u: b = 'true'
    elif '/functions/' in u: b = '{}'
    r.fulfill(status=s, content_type='application/json', body=b, headers=H)
def jwt(mail, **k):
    e = lambda o: base64.urlsafe_b64encode(json.dumps(o).encode()).decode().rstrip('=')
    return e({'alg': 'RS256'}) + '.' + e(dict({'iss': 'https://accounts.google.com', 'aud': '545253967176-llv88as4mirvnbh0rgdv4flu9m90qddn.apps.googleusercontent.com', 'exp': int(time.time()) + 600, 'email': mail, 'email_verified': True}, **k)) + '.x'
with sync_playwright() as pw:
    b = pw.chromium.launch(args=['--no-proxy-server']); cx = b.new_context(viewport={'width': 1366, 'height': 900}, service_workers='block')
    cx.route('**/*.supabase.co/**', nube); cx.route(re.compile(r'https://(fonts|accounts|apis)\.'), lambda r: r.abort())
    cx.route('**/js/config.js*', lambda r: r.fulfill(status=200, content_type='application/javascript', body="window.CM_CFG={url:'%s',key:'sb_publishable_x',inactividadMin:60};" % NUBE))
    p = cx.new_page(); E = []; p.on('pageerror', lambda e: E.append(str(e)[:200])); ev = p.evaluate
    cdp = cx.new_cdp_session(p); cdp.send('WebAuthn.enable'); au = cdp.send('WebAuthn.addVirtualAuthenticator', {'options': {'protocol': 'ctap2', 'ctap2Version': 'ctap2_1', 'transport': 'internal', 'hasResidentKey': True, 'hasUserVerification': True, 'hasPrf': True, 'isUserVerified': True, 'automaticPresenceSimulation': True}})['authenticatorId']
    def foto(n): CAP and p.screenshot(path=f'{CAP}/{n}.png')
    def acceso(): p.goto('about:blank'); p.goto(U + '#/acceso'); p.wait_for_selector('[data-form=acceso]'); p.wait_for_timeout(900)
    def clave(m, c): p.fill('[data-form=acceso] [name=correo]', m); p.fill('[data-form=acceso] [name=clave]', c); p.click('[data-form=acceso] button[type=submit]')
    def dentro(t=9000):
        for _ in range(t // 100):
            if ev("!CM.nube.anon&&!!CM.nube.ses&&!!CM.usuarioActual()"): return True
            p.wait_for_timeout(100)
        return False
    def salir(): ev("()=>{CM.modal.isOpen()&&CM.modal.close(true);CM.nube.salir('manual',true)}"); p.wait_for_timeout(900); acceso()
    acceso(); foto('1-acceso-equipo-nuevo')
    chk(p.locator('[data-form=acceso] [name=clave]').is_visible() and not p.locator('.ing-q,[data-form=ing-pin],.ing-h').count(), 'equipo nuevo: el ingreso de siempre, sin nada de más')
    clave('ana@ong.org', 'mala1234'); p.wait_for_timeout(700); chk('incorrectos' in p.inner_text('[data-form=acceso]') and not dentro(300), 'clave equivocada: no entra')
    clave('ana@ong.org', CL['ana@ong.org']); chk(dentro(), 'entra con correo y clave como siempre'); p.wait_for_selector('#modalRoot .ing-ops', timeout=6000); foto('2-elegir')
    chk(p.locator('[data-act=ing-pin-si]').count() == 1 and p.locator('[data-act=ing-bio-si]').count() == 1, 'ofrece una vez huella, PIN o seguir igual')
    # PIN
    p.click('[data-act=ing-pin-si]'); p.fill('#fING [name=p1]', '1234'); p.fill('#fING [name=p2]', '1234'); p.click('button[form=fING]'); chk('fácil' in p.inner_text('#fING'), 'PIN demasiado fácil: lo rechaza')
    p.fill('#fING [name=p1]', '739184'); p.fill('#fING [name=p2]', '739180'); p.click('button[form=fING]'); chk('no coinciden' in p.inner_text('#fING'), 'PIN repetido distinto: lo rechaza')
    p.fill('#fING [name=p2]', '739184'); p.click('button[form=fING]'); p.wait_for_timeout(1200); chk(not ev("CM.modal.isOpen()") and ev("CM.nube.ingreso.pin"), 'PIN guardado')
    salir(); foto('3-acceso-con-pin'); chk('Ana Prueba' in p.inner_text('.ing-q') and p.locator('#ingPin').is_visible() and p.input_value('[data-form=acceso] [name=correo]') == 'ana@ong.org', 'muestra quién usa el equipo, el PIN y abajo correo y clave')
    p.fill('#ingPin', '111222'); p.click('[data-form=ing-pin] button'); p.wait_for_timeout(2200); chk('4 intentos' in p.inner_text('[data-form=ing-pin]'), 'PIN equivocado: avisa cuántos quedan', p.inner_text('.login'))
    p.fill('#ingPin', '739184'); p.press('#ingPin', 'Enter'); chk(dentro(), 'entra con el PIN'); p.wait_for_timeout(1900); chk(not ev("CM.modal.isOpen()"), 'no vuelve a preguntar')
    # nada legible en el equipo
    todo = ev("""()=>new Promise(ok=>{const r=indexedDB.open((window.VB_CLIENTE?'':'')+'cmv3',1);r.onsuccess=()=>{const t=r.result.transaction('b').objectStore('b'),K=t.getAllKeys();K.onsuccess=()=>{const V=t.getAll();V.onsuccess=()=>ok(JSON.stringify([K.result,V.result.map(x=>x&&x.key instanceof CryptoKey?{cripto:x.key.extractable}:x)])+JSON.stringify(Object.assign({},localStorage)))}}})""")
    chk(CL['ana@ong.org'] not in todo and '739184' not in todo and '"cripto":false' in todo, 'ni la clave ni el PIN quedan legibles, y la llave del equipo no se puede exportar')
    # huella
    ev("CM.acts['mi-clave']()"); p.wait_for_timeout(200); foto('4-mi-clave'); p.click('[data-act=mi-ingreso]'); p.wait_for_timeout(500); ev("CM.nube.ingreso.pass=null"); p.click('[data-act=ing-bio-si]'); p.wait_for_timeout(200)
    p.fill('#fING [name=act]', 'otra1234'); p.click('button[form=fING]'); p.wait_for_timeout(1200); chk('no es tu clave' in p.inner_text('#fING'), 'activar huella pide la clave actual y la comprueba')
    p.fill('#fING [name=act]', CL['ana@ong.org']); p.click('button[form=fING]'); p.wait_for_timeout(1800); chk(ev("CM.nube.ingreso.bio"), 'huella activada', p.inner_text('#modalRoot') if ev("CM.modal.isOpen()") else '')
    salir(); foto('5-acceso-completo'); p.click('[data-act=ing-huella]'); chk(dentro(), 'entra con huella o rostro')
    salir(); cdp.send('WebAuthn.setUserVerified', {'authenticatorId': au, 'isUserVerified': False}); p.click('[data-act=ing-huella]'); p.wait_for_timeout(1000); [p.wait_for_timeout(500) for _ in range(130) if not p.locator('.ing-err').is_visible()]; chk(not ev("!!CM.nube.ses") and p.locator('.ing-err').is_visible(), 'si la huella no coincide, no entra y lo dice'); cdp.send('WebAuthn.setUserVerified', {'authenticatorId': au, 'isUserVerified': True})
    # sin internet
    acceso(); ST['red'] = False; n = len(ST['logins']); p.fill('#ingPin', '739184'); p.click('[data-form=ing-pin] button'); chk(dentro(), 'sin internet también entra con el PIN'); ST['red'] = True; p.wait_for_timeout(400)
    # otra persona en el mismo equipo
    salir(); clave('luis@ong.org', CL['luis@ong.org']); chk(dentro() and ev("CM.usuarioActual().correo") == 'luis@ong.org', 'otra persona entra con su correo'); p.wait_for_selector('#modalRoot .ing-ops', timeout=6000); p.click('[data-act=ing-despues]'); p.wait_for_timeout(300)
    salir(); chk(p.locator('.ing-q button').count() == 2 and not p.locator('#ingPin').count(), 'aparecen las dos personas; Luis no tiene PIN')
    clave('luis@ong.org', CL['luis@ong.org']); dentro(); p.wait_for_timeout(2200); chk(not ev("CM.modal.isOpen()"), '«Seguir con correo y clave»: no pregunta más'); salir()
    p.click('.ing-q button:has-text("Ana")'); p.wait_for_timeout(500); chk(p.locator('#ingPin').count() == 1 and p.locator('.ing-h').count() == 1, 'al tocar a Ana aparecen su PIN y su huella')
    # Google
    ev("t=>CM.nube.ingreso._google({credential:t})", jwt('ana@ong.org', aud='otro')); p.wait_for_timeout(300); chk('no confirmó' in p.inner_text('.ing-err'), 'Google: una credencial de otra aplicación no sirve')
    ev("t=>CM.nube.ingreso._google({credential:t})", jwt('ana@ong.org', email_verified=False)); p.wait_for_timeout(300); chk(not ev("!!CM.nube.ses"), 'Google: correo sin verificar no sirve')
    ev("t=>CM.nube.ingreso._google({credential:t})", jwt('ana@ong.org')); p.wait_for_timeout(600); foto('6-google-primera-vez'); chk('Google confirmó' in p.inner_text('.login') and not ev("!!CM.nube.ses"), 'Google, primera vez: pide la clave una sola vez')
    p.check('#ingRec'); p.fill('[data-form=acceso] [name=clave]', CL['ana@ong.org']); ev('CM.render()'); chk(p.is_checked('#ingRec') and p.input_value('[data-form=acceso] [name=clave]') == CL['ana@ong.org'], 'si la pantalla se vuelve a dibujar no se borra lo escrito'); p.click('[data-form=acceso] button[type=submit]'); dentro(); p.wait_for_timeout(900); salir()
    ev("t=>CM.nube.ingreso._google({credential:t})", jwt('ana@ong.org')); chk(dentro(), 'Google, después: entra directo')
    salir(); ev("t=>CM.nube.ingreso._google({credential:t})", jwt('nadie@gmail.com')); p.wait_for_timeout(500); p.fill('[data-form=acceso] [name=clave]', 'cualquiera12'); p.click('[data-form=acceso] button[type=submit]'); p.wait_for_timeout(700); chk(not ev("!!CM.nube.ses"), 'Google con un correo que no es del equipo: no entra')
    # cambia la clave
    CL['ana@ong.org'] = 'ClaveNueva2027'; acceso(); p.click('.ing-q button:has-text("Ana")'); p.wait_for_timeout(500); p.fill('#ingPin', '739184'); p.click('[data-form=ing-pin] button'); p.wait_for_timeout(1500)
    chk('clave cambió' in p.inner_text('.login') and not p.locator('#ingPin').count() and not p.locator('.ing-h').count(), 'si la clave cambió, el PIN y la huella viejos dejan de servir', p.inner_text('.login'))
    clave('ana@ong.org', 'ClaveNueva2027'); chk(dentro(), 'entra con la clave nueva'); p.wait_for_selector('#modalRoot .ing-ops', timeout=6000); p.click('[data-act=ing-pin-si]'); p.fill('#fING [name=p1]', '5522'); p.fill('#fING [name=p2]', '5522'); p.click('button[form=fING]'); [p.wait_for_timeout(200) for _ in range(60) if not ev('CM.nube.ingreso.pin') or ev('CM.modal.isOpen()')]
    # bloqueo y olvidar
    salir()
    for i in range(5):
        p.fill('#ingPin', '9999'); p.click('[data-form=ing-pin] button'); p.wait_for_timeout(300)
        for _ in range(60):
            if not p.locator('#ingPin').count() or p.locator('[data-form=ing-pin] button').is_enabled(): break
            p.wait_for_timeout(100)
    chk('Demasiados PIN' in p.inner_text('.login') and not p.locator('#ingPin').count(), 'a los 5 PIN equivocados se borra')
    clave('ana@ong.org', 'ClaveNueva2027'); dentro(); p.wait_for_timeout(500); ev("CM.modal.isOpen()&&CM.modal.close(true)"); ev("CM.acts['mi-ingreso']()"); p.wait_for_timeout(600); p.click('[data-act=ing-olvidar]'); p.wait_for_timeout(600); salir(); chk('Ana' not in p.inner_text('.login'), '«Olvidarme en este equipo» saca el nombre y los accesos')
    p.set_viewport_size({'width': 390, 'height': 844}); acceso(); foto('7-celular'); chk(ev("document.documentElement.scrollWidth<=innerWidth"), 'en el celular entra sin correrse')
    chk(not E, 'sin errores', E[:3]); b.close()
print('TODO OK' if all(res) else 'CON FALLAS', len(res)); sys.exit(not all(res))
