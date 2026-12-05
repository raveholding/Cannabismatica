"""2026-12-05 (Chromium real, modo local con datos FICTICIOS). Celular más simple: barra de abajo de 5 botones,
«Más» con todas las pantallas, tablas como tarjetas, ayudas plegadas; en la computadora no cambia nada.
Uso: python3 t/e2e_movil_1205.py   (PAGINA=index.html para el paquete publicado)"""
import http.server, os, socketserver, threading
from playwright.sync_api import sync_playwright
RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); os.chdir(RAIZ)
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = socketserver.TCPServer(('127.0.0.1', 0), Q); threading.Thread(target=srv.serve_forever, daemon=True).start()
U = 'http://127.0.0.1:%d/%s' % (srv.server_address[1], os.environ.get('PAGINA', 'dev.html'))
oks, fallas = [0], []
def chk(c, n):
    if c: oks[0] += 1; print('ok  ' + n)
    else: fallas.append(n); print('FALLA ' + n)
VISTAS = ['inicio', 'dispensa', 'pacientes', 'dispensaciones', 'aportes', 'reprocann', 'caja', 'trazabilidad', 'cultivo', 'inventario', 'personal', 'fidelizacion', 'auditoria', 'ajustes']
with sync_playwright() as pw:
    b = pw.chromium.launch()
    def pagina(w):
        p = b.new_page(viewport={'width': w, 'height': 860}, is_mobile=w < 900, has_touch=w < 900); errs = []
        p.on('pageerror', lambda e: errs.append(str(e)))
        p.route('**/js/config.js*', lambda r: r.fulfill(status=200, content_type='application/javascript', body="window.CM_CFG={url:'',key:'',inactividadMin:15};"))
        p.route('**/*supabase.co/**', lambda r: r.abort())
        p.goto(U); p.wait_for_timeout(700)
        p.evaluate("(()=>{const u=CM.db.users[0];u.activo=true;u.rol='admin';CM.ses.set(u.id);CM.db.cfg.rol='admin';CM.db.cfg.operador=u.nombre;})()")
        return p, errs
    # ---- celular ----
    p, errs = pagina(390); ev = p.evaluate
    p.goto(U + '#/inicio'); p.wait_for_timeout(500)
    chk(p.locator('#mvTab .mv-t').count() == 5, 'barra de abajo con 5 botones')
    chk(ev("[...document.querySelectorAll('#mvTab .mv-t span')].map(s=>s.textContent).join('|')") == 'Inicio|Dispensa|Pacientes|Caja|Más', 'Inicio · Dispensa · Pacientes · Caja · Más')
    chk(not p.locator('#nav').is_visible(), 'el menú deslizable de antes no se muestra')
    chk(p.locator('#sideCta').is_visible(), '«Registrar dispensación» sigue a mano (botón flotante)')
    cta, tab = p.locator('#sideCta').bounding_box(), p.locator('#mvTab').bounding_box()
    chk(cta['y'] + cta['height'] <= tab['y'] + 1, 'el botón flotante no tapa la barra')
    n = ev("new Promise(r=>{let c=0;const o=new MutationObserver(()=>c++);o.observe(document.getElementById('mvTab'),{childList:true,subtree:true});setTimeout(()=>{o.disconnect();r(c)},1200)})")
    chk(n == 0, 'la barra no se repinta sola (%d)' % n)
    p.tap('#mvTab [data-act=mv-mas]'); p.wait_for_timeout(400)
    chk(ev("document.querySelectorAll('.mv-mas .mv-i').length") == ev("document.querySelectorAll('#nav a').length"), '«Más» muestra todas las pantallas del menú')
    chk(ev("[...document.querySelectorAll('.mv-mas .mv-sh')].map(h=>h.textContent).includes('Producción y stock')"), '«Más» ordenado por secciones')
    p.tap('.mv-mas a[href="#/cultivo"]'); p.wait_for_timeout(500)
    chk(p.url.endswith('#/cultivo') and not ev("CM.modal.isOpen()") and 'Más' in ev("document.querySelector('#mvTab [aria-current]').textContent"), 'tocar una pantalla la abre y marca «Más»')
    malas = []
    for v in VISTAS:
        p.goto(U + ('#/pacientes' if v == 'inicio' else '#/inicio')); p.wait_for_timeout(60); p.goto(U + '#/' + v); p.wait_for_timeout(400)
        r = ev("""(()=>{const m=document.querySelector('#main');return [document.documentElement.scrollWidth-document.documentElement.clientWidth,
          [...m.querySelectorAll('table.mv-c')].filter(t=>t.scrollWidth>t.clientWidth+2).length]})()""")
        if r[0] > 2 or r[1]: malas.append((v, r))
    chk(not malas, 'sin desborde ni tablas cortadas en %d pantallas %s' % (len(VISTAS), malas))
    p.goto(U + '#/inicio'); p.wait_for_timeout(60); p.goto(U + '#/pacientes'); p.wait_for_timeout(400)
    chk(ev("!!document.querySelector('#main table.mv-c td[data-l]')"), 'la lista de pacientes se ve como tarjetas')
    p.locator('#main table.mv-c tbody tr').first.tap(); p.wait_for_timeout(400)
    chk('#/paciente/' in p.url, 'tocar una tarjeta abre la ficha')
    p.goto(U + '#/inicio'); p.wait_for_timeout(60); p.goto(U + '#/caja'); p.wait_for_timeout(400)
    cl = p.locator('#main .mv-clamp').first
    if cl.count():
        h0 = cl.bounding_box()['height']; cl.tap(); p.wait_for_timeout(150)
        chk(cl.bounding_box()['height'] > h0 and cl.get_attribute('aria-expanded') == 'true', 'las ayudas largas se despliegan al tocarlas')
    chk(not errs, 'celular sin errores de JavaScript: %s' % errs[:2]); p.close()
    # ---- computadora: igual que antes ----
    p, errs = pagina(1280); ev = p.evaluate
    p.goto(U + '#/pacientes'); p.wait_for_timeout(500)
    chk(p.locator('#mvTab').count() == 0 and p.locator('#nav').is_visible(), 'en la computadora queda el menú lateral de siempre')
    chk(ev("document.querySelectorAll('#main table.mv-c').length") == 0, 'en la computadora las tablas siguen siendo tablas')
    chk(not errs, 'computadora sin errores de JavaScript: %s' % errs[:2]); p.close()
    b.close()
print('%d ok · %d fallas %s' % (oks[0], len(fallas), fallas))
