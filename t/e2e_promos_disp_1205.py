"""2026-12-05 (Chromium real, modo local con datos FICTICIOS).
1) Módulos activos: el formulario guardaba sin querer Dispensaciones y Pacientes como «apagados» (dos casilleros con el
   mismo nombre). Ahora hay un casillero por módulo y esos valores viejos no ocultan Dispensa ni Pacientes.
2) Promociones desde la misma dispensa: botón «🎁 Promociones y descuentos», se edita o crea una promoción y se vuelve a la
   dispensa con todo lo cargado.  Uso: python3 t/e2e_promos_disp_1205.py   (PAGINA=index.html para el paquete)"""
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
with sync_playwright() as pw:
    b = pw.chromium.launch()
    p = b.new_page(viewport={'width': 1280, 'height': 900}); errs = []
    p.on('pageerror', lambda e: errs.append(str(e)))
    p.route('**/js/config.js*', lambda r: r.fulfill(status=200, content_type='application/javascript', body="window.CM_CFG={url:'',key:'',inactividadMin:15};"))
    p.route('**/*supabase.co/**', lambda r: r.abort())
    p.goto(U); p.wait_for_timeout(700); ev = p.evaluate
    ev("(()=>{const u=CM.db.users[0];u.activo=true;u.rol='admin';CM.ses.set(u.id);CM.db.cfg.rol='admin';CM.db.cfg.operador=u.nombre;})()")
    def ir(h): p.goto(U + '#/inicio'); p.wait_for_timeout(80); p.goto(U + h); p.wait_for_timeout(350)
    # ---- 1) módulos: los valores que dejó el error no ocultan Dispensa ni Pacientes ----
    ev("(()=>{CM.db.cfg.mods={dispensaciones:false,pacientes:false,cultivo:true};delete CM.db.cfg.modsV;CM.save()})()")
    ir('#/inicio')
    chk(p.locator('#nav a[href="#/dispensa"]').count() == 1 and p.locator('#nav a[href="#/pacientes"]').count() == 1, 'con los valores viejos del error, Dispensa y Pacientes se ven en el menú')
    ir('#/ajustes')
    fm = p.locator('form[data-form=cfg-mods]')
    chk(fm.locator('input[name=dispensaciones]').count() == 1 and fm.locator('input[name=pacientes]').count() == 1, 'un solo casillero por módulo')
    chk(fm.locator('input[name=dispensaciones]').is_checked() and fm.locator('input[name=pacientes]').is_checked(), 'Dispensaciones y Pacientes aparecen tildados')
    ev("document.querySelector('form[data-form=cfg-mods]').requestSubmit()"); p.wait_for_timeout(300)
    chk(ev("CM.db.cfg.mods.dispensaciones===true && CM.db.cfg.mods.pacientes===true && CM.db.cfg.modsV===2"), 'al guardar quedan prendidos (antes se apagaban solos)')
    ir('#/ajustes'); ev("(()=>{const f=document.querySelector('form[data-form=cfg-mods]');f.querySelector('input[name=cultivo]').checked=false;f.requestSubmit()})()"); p.wait_for_timeout(300)
    chk(p.locator('#nav a[href="#/cultivo"]').count() == 0 and p.locator('#nav a[href="#/dispensa"]').count() == 1, 'apagar un módulo sigue funcionando y no toca los demás')
    ev("(()=>{CM.db.cfg.mods.dispensaciones=false;CM.save()})()"); ir('#/inicio')
    chk(p.locator('#nav a[href="#/dispensa"]').count() == 0, 'si la administración apaga Dispensaciones a propósito (formulario nuevo), se respeta')
    ev("(()=>{CM.db.cfg.mods.dispensaciones=true;CM.save()})()")
    # ---- 2) promociones desde la dispensa ----
    ev("""(()=>{const h=CM.hoy();const l={id:'LT-PD1',nombre:'Flor prueba',prod:'flores',quim:'—',unidad:'g',ingreso:h,min:0,sug:100000,cu:'',gen:'',genVar:''};CM.db.lotes.push(l);CM.addMov('LT-PD1','ingreso',500,'','');CM.save()})()""")
    dni = ev("Object.keys(CM.db.pacientes).find(k=>CM.reglasDispensar(CM.db.pacientes[k]).bloquea===false)")
    ir('#/paciente/' + dni)
    ev("CM.acts.dispensar({getAttribute:()=>%r})" % dni); p.wait_for_timeout(300)
    f = '#fDS'
    p.select_option(f + ' select[name=lote]', 'LT-PD1'); p.fill(f + ' input[name=cant]', '12'); p.locator(f + ' input[name=cant]').dispatch_event('input')
    p.fill(f + ' [name=obs]', 'Observación de prueba'); p.wait_for_timeout(150)
    chk(p.locator(f + ' [data-act=ds-promos]').count() == 1, 'la dispensa tiene el botón «🎁 Promociones y descuentos»')
    p.click(f + ' [data-act=ds-promos]'); p.wait_for_timeout(300)
    chk('Promociones de la dispensa' in p.locator('#mdT').inner_text(), 'abre la lista de promociones')
    p.click('#modalRoot [data-act=promo-ed][data-id=""]'); p.wait_for_timeout(300)
    fe = p.locator('#modalRoot form').first
    nm = fe.locator('[name=nombre]')
    chk(nm.count() == 1, 'formulario de nueva promoción')
    nm.fill('10+1 prueba')
    sel = fe.locator('select[name=tipo]')
    if sel.count(): sel.select_option('nm')
    for k, v in (('base', '10'), ('extra', '1')):
        if fe.locator('[name=%s]' % k).count(): fe.locator('[name=%s]' % k).fill(v)
    p.locator('#modalRoot button[type=submit]').first.click(); p.wait_for_timeout(400)
    chk(ev("CM.promosLista().some(x=>x.nombre==='10+1 prueba')"), 'se creó la promoción nueva desde la dispensa: %s' % (p.locator('#modalRoot [data-err]').first.inner_text() if p.locator('#modalRoot [data-err]').count() else ''))
    if p.locator('#mdT').count() and 'Promociones' in p.locator('#mdT').inner_text():
        p.click('#modalRoot [data-act=modal-close]'); p.wait_for_timeout(400)
    chk(p.locator(f).count() == 1, 'al cerrar las promociones vuelve a la dispensa')
    chk(p.input_value(f + ' select[name=lote]') == 'LT-PD1' and p.input_value(f + ' input[name=cant]') in ('12', '12,0', '12.0'), 'conserva el lote y la cantidad')
    chk(p.input_value(f + ' [name=obs]') == 'Observación de prueba' and p.input_value(f + ' [name=dni]') == dni, 'conserva el paciente y la observación')
    chk('10+1 prueba' in p.locator(f + ' select[name=promo]').inner_text(), 'la promoción nueva ya aparece en el producto')
    p.click('#modalRoot [data-act=modal-close]'); p.wait_for_timeout(300)
    chk(p.locator('#modalRoot .ov').count() == 0, 'cerrar la dispensa no la vuelve a abrir')
    chk(not errs, 'sin errores de JavaScript: %s' % errs[:2])
    b.close()
print('%d ok · %d fallas %s' % (oks[0], len(fallas), fallas))
