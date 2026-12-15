"""2026-12-05 (Chromium real, modo local con datos FICTICIOS). La huella en todos los trámites (barra de arriba, Inicio,
campos «Paciente» de las ventanas) y el resumen del Inicio respetando los permisos de Dashboard y Donaciones.
El lector se simula: CM.huella.activa() = true y CM.huellaIdentificar devuelve un paciente ficticio.
Uso: python3 t/e2e_huella_tramites_1205.py   (PAGINA=index.html para el paquete publicado)"""
import http.server, os, socketserver, threading, json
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
with sync_playwright() as pw:
    b = pw.chromium.launch()
    p = b.new_page(viewport={'width': 1280, 'height': 900}); errs = []
    p.on('pageerror', lambda e: errs.append(str(e)))
    p.route('**/js/config.js*', lambda r: r.fulfill(status=200, content_type='application/javascript', body="window.CM_CFG={url:'',key:'',inactividadMin:15};"))
    p.route('**/*supabase.co/**', lambda r: r.abort())
    p.goto(U); p.wait_for_timeout(700)
    ev = p.evaluate
    ev("(()=>{const u=CM.db.users[0];u.activo=true;u.rol='admin';CM.ses.set(u.id);CM.db.cfg.rol='admin';CM.db.cfg.operador=u.nombre;})()")
    dni = ev("Object.keys(CM.db.pacientes)[0]")
    sim = "CM.db.cfg.huella=Object.assign(CM.db.cfg.huella||{},{on:true});CM.huellaIdentificar=()=>Promise.resolve(CM.db.pacientes[%s]);" % json.dumps(dni)
    def ir(h): p.goto(U + '#/inicio'); p.wait_for_timeout(80); p.goto(U + h); p.wait_for_timeout(350); ev(sim); ev("CM.render&&CM.render()"); p.wait_for_timeout(250)
    # ---- sin lector activo no aparece nada ----
    p.goto(U + '#/inicio'); p.wait_for_timeout(400)
    chk(p.locator('#btnHuella').count() == 0 and p.locator('[data-act=hu-campo]').count() == 0, 'sin lector activo no se muestra la huella')
    # ---- barra de arriba ----
    ir('#/pacientes')
    chk(p.locator('#btnHuella').count() == 1, 'barra de arriba: botón «☝ Huella»')
    p.click('#btnHuella'); p.wait_for_timeout(400)
    chk(p.url.endswith('#/paciente/' + dni), 'la huella abre el legajo del paciente')
    ir('#/pacientes'); p.keyboard.press('Alt+h'); p.wait_for_timeout(400)
    chk(p.url.endswith('#/paciente/' + dni), 'Alt + H también identifica')
    # ---- Inicio ----
    ir('#/inicio')
    chk(p.locator('#main [data-act=hu-abrir]').count() == 1, 'Inicio: «Identificar con huella» junto al buscador')
    # ---- ventana de donación ----
    ir('#/aportes'); ev("CM.acts.aporte({getAttribute:()=>''})"); p.wait_for_timeout(300)
    chk(p.locator('#modalRoot [data-act=hu-campo]').count() >= 1, 'la ventana de donación suma «☝ Identificar con huella»')
    p.click('#modalRoot [data-act=hu-campo] >> nth=0'); p.wait_for_timeout(300)
    v = ev("(document.querySelector('#modalRoot #apDni')||document.querySelector('#modalRoot input[name=dni]')||{}).value||''")
    pac = ev("CM.db.pacientes[%s]" % json.dumps(dni))
    chk(v in (pac.get('leg') or '', dni) and v != '', 'completa el paciente (%s)' % v)
    ev("CM.modal.close(true)")
    # ---- dispensa: sigue teniendo su propio botón (sin duplicar) ----
    ev("CM.acts.dispensar({getAttribute:()=>''})"); p.wait_for_timeout(300)
    chk(p.locator('#modalRoot [data-act=hu-ds]').count() == 1 and p.locator('#modalRoot [data-act=hu-campo]').count() == 0, 'la dispensa conserva su botón y no se duplica')
    ev("CM.modal.close(true)")
    # ---- permisos: el resumen del Inicio respeta Dashboard y Donaciones ----
    ev("(()=>{CM.db.perms=CM.db.perms||CM.permsDefault();CM.db.perms.operador=CM.db.perms.operador||{};CM.db.perms.operador.dashboard='';CM.db.perms.operador.aportes='';CM.db.cfg.rol='operador';CM.save();})()")
    p.goto(U + '#/inicio'); p.wait_for_timeout(400)
    t = p.locator('#main').inner_text()
    chk('Donaciones voluntarias del mes' not in t and 'Dispensaciones por día' not in t and 'Pacientes en el sistema' not in t, 'sin permiso de Dashboard el Inicio no muestra el resumen')
    chk('buscar paciente' in t.lower() and 'alertas' in t.lower(), 'el Inicio sigue con el buscador y las alertas')
    chk(p.locator('#nav a[href="#/dashboard"]').count() == 0, 'el menú no muestra Dashboard')
    p.goto(U + '#/dashboard'); p.wait_for_timeout(300)
    chk('Sin permiso' in p.locator('#main').inner_text(), 'entrar por dirección a #/dashboard dice «Sin permiso»')
    ev("(()=>{CM.db.perms.operador.dashboard='ver';CM.save();})()")
    p.goto(U + '#/pacientes'); p.wait_for_timeout(200); p.goto(U + '#/inicio'); p.wait_for_timeout(400)
    t = p.locator('#main').inner_text()
    chk('Pacientes en el sistema' in t and 'Donaciones voluntarias del mes' not in t, 'con Dashboard pero sin Donaciones: resumen sin el importe donado')
    ev("(()=>{CM.db.cfg.rol='admin';CM.save();})()")
    p.goto(U + '#/pacientes'); p.wait_for_timeout(200); p.goto(U + '#/inicio'); p.wait_for_timeout(400)
    t = p.locator('#main').inner_text()
    chk('Donaciones voluntarias del mes' in t, 'la administración ve el resumen completo')
    chk(not errs, 'sin errores de JavaScript: %s' % errs[:2])
    b.close()
print('%d ok · %d fallas %s' % (oks[0], len(fallas), fallas))
