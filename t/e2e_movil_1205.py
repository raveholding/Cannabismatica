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
    chk(ev("[...document.querySelectorAll('#mvTab .mv-t span:not(.mv-em)')].map(s=>s.textContent).join('|')") == 'Dispensa|REPROCANN|Pacientes|Historia|Más', 'Dispensa · REPROCANN · Pacientes · Historia clínica · Más')
    chk(not p.locator('#nav').is_visible(), 'el menú deslizable de antes no se muestra')
    chk(p.locator('#sideCta').is_visible(), '«Registrar dispensación» sigue a mano (botón flotante)')
    cta, tab = p.locator('#sideCta').bounding_box(), p.locator('#mvTab').bounding_box()
    chk(cta['y'] + cta['height'] <= tab['y'] + 1, 'el botón flotante no tapa la barra')
    n = ev("new Promise(r=>{let c=0;const o=new MutationObserver(()=>c++);o.observe(document.getElementById('mvTab'),{childList:true,subtree:true});setTimeout(()=>{o.disconnect();r(c)},1200)})")
    chk(n == 0, 'la barra no se repinta sola (%d)' % n)
    p.tap('#mvTab [data-act=mv-mas]'); p.wait_for_timeout(400)
    chk(ev("document.querySelectorAll('.mv-mas .mv-i').length") == ev("document.querySelectorAll('#nav a[href^=\"#/\"]').length") and ev("document.querySelectorAll('.mv-mas .dev-firma, .mv-mas a.mv-i:not([href^=\"#/\"])').length") == 0, '«Más» muestra todas las pantallas del menú, sin los datos del desarrollador')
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
    # ---- celular como lo usa la ONG: rol limitado, nube con persona y estado ----
    p, errs = pagina(390); ev = p.evaluate
    ev("(()=>{const u=CM.db.users[0];u.rol='operador';CM.db.cfg.rol='operador';CM.db.perms.operador.caja='oper';CM.save()})()")
    p.goto(U + '#/pacientes'); p.wait_for_timeout(100); p.goto(U + '#/caja'); p.wait_for_timeout(500)
    ev("""(()=>{const c=document.getElementById('userChip');c.hidden=false;c.innerHTML='<span class="uc-n"><b>Lucía</b><small>Operador/a</small></span><button type="button" class="btn sm" data-act="mi-clave">Mi clave</button><button type="button" class="btn sm" data-act="salir">Salir</button>';const s=document.getElementById('syncChip');s.hidden=false;s.className='pill p-ok';s.textContent='☁ Sincronizado';CM.huella.activa=()=>true;document.body.appendChild(document.createElement('i'))})()""")
    p.wait_for_timeout(300)
    chk(ev("document.documentElement.scrollWidth-document.documentElement.clientWidth") <= 0, 'con la nube conectada la pantalla no se corre de costado')
    chk(ev("document.querySelector('header.top').getBoundingClientRect().height") < 80, 'barra de arriba en una sola línea')
    chk(not p.locator('#userChip').is_visible() and not p.locator('#syncChip').is_visible() and p.locator('#btnHuella').is_visible(), 'arriba queda la huella; cuenta y nube van a «Más»')
    n = p.locator('#mvTab .mv-t').count()
    chk(n in (4, 5) and abs(ev("(()=>{const t=document.getElementById('mvTab').children;return t[t.length-1].getBoundingClientRect().right})()") - 374) < 3, 'barra de abajo flotante como la demo, de punta a punta con los botones del rol (%d)' % n)
    p.locator('#mvTab [data-act="mv-mas"]').tap(); p.wait_for_timeout(300)
    bx = ev("(()=>{const b=document.querySelector('#modalRoot .md').getBoundingClientRect();return [b.top,b.left,b.width,b.height]})()")
    chk(bx[0] == 0 and bx[1] == 0 and bx[2] == 390 and bx[3] == 860, '«Más» ocupa toda la pantalla')
    chk(p.locator('#mdT').is_visible() and ev("(()=>{const d=document.querySelector('#modalRoot .bd');d.scrollTop=9999;return d.scrollTop>0})()") and p.locator('#mdT').is_visible(), '«Más» se desplaza y el título queda fijo')
    chk(ev("[...document.querySelectorAll('.mv-cb .btn')].map(x=>x.dataset.act).join()") == 'mi-clave,tema-ciclo,salir', '«Más» trae Mi clave, Tema y Salir')
    p.locator('.mv-cb [data-act="mi-clave"]').tap(); p.wait_for_timeout(300)
    chk(ev("document.getElementById('modalRoot').className") == '' and p.locator('#mdT').text_content() == 'Cambiar mi clave', 'Mi clave abre su ventana normal (no a pantalla completa)')
    chk(not errs, 'rol limitado sin errores de JavaScript: %s' % errs[:2]); p.close()
    # ---- computadora: igual que antes ----
    p, errs = pagina(1280); ev = p.evaluate
    p.goto(U + '#/pacientes'); p.wait_for_timeout(500)
    chk(p.locator('#mvTab').count() == 0 and p.locator('#nav').is_visible(), 'en la computadora queda el menú lateral de siempre')
    chk(ev("document.querySelectorAll('#main table.mv-c').length") == 0, 'en la computadora las tablas siguen siendo tablas')
    chk(not errs, 'computadora sin errores de JavaScript: %s' % errs[:2]); p.close()
    b.close()
print('%d ok · %d fallas %s' % (oks[0], len(fallas), fallas))
