"""2026-12-05 (Chromium real, modo local con datos FICTICIOS). Dispensa con el facturador del Sistema VB y promociones
que se pueden editar, agregar, deshacer, eliminar y recuperar; menú ordenado por secciones sin quitar pantallas.
Uso: python3 t/e2e_dispensa_1205.py   (PAGINA=index.html para el paquete publicado)"""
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
    for w in (1280, 390):
        p = b.new_page(viewport={'width': w, 'height': 900}); errs = []
        p.on('pageerror', lambda e: errs.append(str(e)))
        p.route('**/js/config.js*', lambda r: r.fulfill(status=200, content_type='application/javascript', body="window.CM_CFG={url:'',key:'',inactividadMin:15};"))
        p.route('**/*supabase.co/**', lambda r: r.abort())
        p.goto(U); p.wait_for_timeout(700)
        ev = p.evaluate
        ev("(()=>{const u=CM.db.users[0];u.activo=true;u.rol='admin';CM.ses.set(u.id);CM.db.cfg.rol='admin';CM.db.cfg.operador=u.nombre;CM.db.promos=[];})()")
        def ir(h): p.goto(U + '#/inicio'); p.wait_for_timeout(80); p.goto(U + h); p.wait_for_timeout(350)
        L = ev("""(()=>{const h=CM.hoy();const l={id:'LT-DZ1',nombre:'Gelato prueba',prod:'flores',quim:'—',unidad:'g',ingreso:h,min:0,sug:100000,cu:'',gen:'',genVar:''};CM.db.lotes.push(l);CM.addMov(l.id,'ingreso',500,'','');
          CM.db.promos=[{id:'PR-T10',nombre:'10 + 1',tipo:'nm',base:10,extra:1,min:0,prods:['flores'],gens:[],desde:'',hasta:'',dias:[],activo:true,archivada:false,hist:[],creada:{ts:'',user:'prueba'}},
                        {id:'PR-T20',nombre:'20 + 2',tipo:'nm',base:20,extra:2,min:0,prods:['flores'],gens:[],desde:'',hasta:'',dias:[],activo:true,archivada:false,hist:[],creada:{ts:'',user:'prueba'}}];CM.save();return l.id;})()""")
        dni = ev("Object.keys(CM.db.pacientes).find(k=>CM.reglasDispensar(CM.db.pacientes[k]).bloquea===false)")
        nom = ev("CM.db.pacientes[%s].nombre" % json.dumps(dni))
        # ---- menú ----
        if w == 1280:
            nav = ev("CM.NAV.filter(n=>n[0]!=='-').map(n=>n[0])")
            chk(all(k in nav for k in ['inicio', 'dispensa', 'pacientes', 'dispensaciones', 'aportes', 'reprocann', 'trazabilidad', 'caja', 'inventario', 'personal', 'usuarios', 'ajustes', 'auditoria', 'cultivo']), 'el menú conserva todas las pantallas (%d)' % len(nav))
            chk(len(nav) == len(set(nav)), 'sin pantallas repetidas en el menú')
        # ---- dispensa ----
        ir('#/dispensa')
        chk(p.locator('.dz-bar .fk').count() == 12, 'barra F1–F12')
        p.click('#dzList [data-id="LT-DZ1"]'); p.wait_for_timeout(150)
        chk(ev("CM.dispensaST.lines.length") == 1, 'tocar la tarjeta agrega el lote')
        cb = p.locator('.dz-cb .btn').all_inner_texts()
        chk(any('10 + 1' in x for x in cb) and any('20 + 2' in x for x in cb), 'combos de un toque: %s' % cb)
        p.click('.dz-cb .btn >> nth=0'); p.wait_for_timeout(150)
        chk(ev("CM.dispensaST.lines[0].cant") == 11, 'combo 10 + 1 pone 11 g')
        chk('1 g sin aporte' in p.locator('.dz-pr').inner_text(), 'muestra el gramo sin aporte')
        p.fill('#dzPac', nom); p.press('#dzPac', 'Enter'); p.wait_for_timeout(150)
        chk(ev("CM.dispensaST.dni") == dni, 'Enter busca al paciente')
        n0, s0 = ev("CM.db.disp.length"), ev("CM.stockLote('LT-DZ1')")
        if w == 1280: p.keyboard.press('F12')
        else: p.click('.dz-mob .btn')
        p.wait_for_timeout(400)
        chk(p.locator('#fDS').count() == 1 and p.input_value('#fDS [name=cant]') == '11' and p.input_value('#fDS [name=aporte]') == '10000', 'F12 abre la confirmación completa (%s g · $%s)' % (p.input_value('#fDS [name=cant]') if p.locator('#fDS').count() else '-', p.input_value('#fDS [name=aporte]') if p.locator('#fDS').count() else '-'))
        if w == 1280: p.keyboard.press('F12')
        else: ev("document.getElementById('fDS').requestSubmit()")
        p.wait_for_timeout(500)
        chk(ev("CM.db.disp.length") == n0 + 1 and abs(ev("CM.stockLote('LT-DZ1')") - (s0 - 11)) < 1e-9, 'se registra la dispensa y descuenta 11 g del lote')
        ev("CM.modal.isOpen()&&CM.modal.close(true)")
        chk(ev("document.documentElement.scrollWidth-document.documentElement.clientWidth") <= 2, 'sin desborde horizontal (%d px)' % w)
        # ---- promociones: editar, deshacer, eliminar, recuperar ----
        if w == 1280:
            ev("CM.acts.promos()"); p.wait_for_timeout(150)
            p.click('#modalRoot [data-act=promo-ed][data-id="PR-T10"]'); p.wait_for_timeout(150)
            p.fill('#fPR [name=nombre]', 'Once por diez'); p.click('#modalRoot button[type=submit][form=fPR]'); p.wait_for_timeout(250)
            chk(ev("CM.promo('PR-T10').nombre") == 'Once por diez', 'editar cambia el nombre')
            p.click('#modalRoot [data-act=promo-deshacer][data-id="PR-T10"]'); p.wait_for_timeout(250)
            chk(ev("CM.promo('PR-T10').nombre") == '10 + 1' and ev("CM.promo('PR-T10').activo"), 'deshacer vuelve atrás la edición')
            p.click('#modalRoot [data-act=promo-eliminar][data-id="PR-T20"]'); p.wait_for_timeout(150)
            p.click('#modalRoot [data-act=promo-elim-ok]'); p.wait_for_timeout(250)
            chk(not ev("CM.promosLista().some(p=>p.id==='PR-T20')") and ev("!!CM.promo('PR-T20').eliminada"), 'eliminar la saca de la lista y queda guardada')
            chk(ev("CM.calcAporte(100000,22,CM.lote('LT-DZ1'),'').promo.id") == 'PR-T10', 'la eliminada ya no se aplica')
            chk('Eliminadas (1)' in p.locator('#modalRoot').inner_text(), 'figura en «Eliminadas»')
            p.click('#modalRoot [data-act=promo-deshacer][data-id="PR-T10"]') if False else None
            ev("document.querySelector('#modalRoot details').open=true"); p.click('#modalRoot [data-act=promo-recuperar][data-id="PR-T20"]'); p.wait_for_timeout(250)
            chk(ev("CM.promosLista().some(p=>p.id==='PR-T20') && !CM.promo('PR-T20').activo"), 'recuperar la devuelve en pausa')
            p.click('#modalRoot [data-act=promo-deshacer][data-id="PR-T20"]'); p.wait_for_timeout(250)
            chk(ev("!!CM.promo('PR-T20').eliminada"), 'deshacer la recuperación la vuelve a eliminar')
            p.click('#modalRoot [data-act=promo-ed][data-id=""]'); p.wait_for_timeout(150)
            p.fill('#fPR [name=nombre]', '20 + 2'); p.click('#modalRoot button[type=submit][form=fPR]'); p.wait_for_timeout(250)
            chk(p.locator('#fPR').count() == 0, 'se puede volver a crear una con el nombre de una eliminada')
            ev("CM.modal.isOpen()&&CM.modal.close(true)")
            aud = ev("CM.db.audit.slice(-8).map(a=>a.accion).join(' | ')")
            chk('Promoción eliminada' in aud and 'Promoción: se deshizo' in aud, 'todo queda en la auditoría')
        chk(not errs, 'sin errores de JavaScript: %s' % errs[:2])
        p.close()
    b.close()
print('%d ok · %d fallas %s' % (oks[0], len(fallas), fallas))
