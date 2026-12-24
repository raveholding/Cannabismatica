"""2026-12-15 · Cajas y sucursales + tickets profesionales (Chromium real, datos FICTICIOS, modo local).
Uso: python3 t/e2e_suc_1215.py"""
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
    b = pw.chromium.launch(); p = b.new_page(viewport={'width': 1366, 'height': 900}); errs = []
    p.on('pageerror', lambda e: errs.append(str(e))); p.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
    p.route('**/js/config.js*', lambda r: r.fulfill(status=200, content_type='application/javascript', body="window.CM_CFG={url:'',key:'',inactividadMin:15};"))
    p.goto(U); p.wait_for_timeout(700); ev = p.evaluate
    ev("(()=>{const u=CM.db.users[0];u.activo=true;u.rol='admin';CM.ses.set(u.id);CM.db.cfg.rol='admin';CM.db.cfg.operador=u.nombre;CM.db.cajas=CM.db.cajas.filter(c=>c.estado!=='abierta');CM.save();})()")
    def ir(h): ev("location.hash='#/inicio'"); p.wait_for_timeout(80); ev("location.hash=%s" % json.dumps(h)); p.wait_for_timeout(450)
    ir('#/caja'); p.mouse.move(700, 600); p.wait_for_timeout(500); p.click('[data-act=caja-abrir]'); p.wait_for_timeout(300)
    chk(p.locator('#fCA [name=cdef]').count() == 0, 'perfil simple: abrir caja igual que siempre')
    p.click('#modalRoot [data-act=modal-close]'); p.wait_for_timeout(200)
    ir('#/cajas-suc')
    chk(p.locator('.ux-grp a[href="#/cajas-suc"]').count() == 1 and p.locator('h1', has_text='Cajas y sucursales').count() == 1, 'pestaña «Cajas y sucursales» en Gestión de caja')
    p.select_option('#csPerfil', 'branches'); p.click('[data-act=cs-perfil]'); p.wait_for_timeout(300); p.click('[data-act=cs-perfil-ok]'); p.wait_for_timeout(400)
    chk(ev("CM.db.cfg.cajaPerfil") == 'branches' and ev("CM.db.audit.some(a=>a.accion==='Perfil de caja')"), 'perfil multisucursal aplicado y auditado')
    for nom, dom in [('Sede Centro', 'Av. Belgrano 100, Salta'), ('Sede Norte', 'Calle 2 345, Salta')]:
        p.click('[data-act=cs-suc]:not([data-id])'); p.wait_for_timeout(250)
        p.fill('#fCS [name=nombre]', nom); p.fill('#fCS [name=domicilio]', dom); p.click('#modalRoot button[type=submit][form=fCS]'); p.wait_for_timeout(300)
    chk(ev("CM.db.cfg.sucursales.length") == 2, 'dos sucursales agregadas')
    p.click('[data-act=cs-suc]:not([data-id])'); p.wait_for_timeout(250); p.fill('#fCS [name=nombre]', 'sede centro'); p.click('#modalRoot button[type=submit][form=fCS]'); p.wait_for_timeout(250)
    chk('Ya hay una sucursal' in p.locator('#fCS [data-err]').inner_text(), 'no permite sucursales repetidas'); p.click('#modalRoot [data-act=modal-close]'); p.wait_for_timeout(200)
    s1, s2 = ev("CM.db.cfg.sucursales.map(s=>s.id)")
    for nom, s in [('Dispensario', s1), ('Recepción', s2)]:
        p.click('[data-act=cs-caja]:not([data-id])'); p.wait_for_timeout(250)
        p.fill('#fCC [name=nombre]', nom); p.select_option('#fCC [name=suc]', s); p.click('#modalRoot button[type=submit][form=fCC]'); p.wait_for_timeout(300)
    chk(ev("CM.db.cfg.cajasDef.length") == 2, 'dos cajas con su sucursal')
    p.select_option('[data-form=cs-pc] [name=suc]', s1); p.select_option('[data-form=cs-pc] [name=caja]', ev("CM.db.cfg.cajasDef[0].id")); p.click('[data-form=cs-pc] button[type=submit]'); p.wait_for_timeout(300)
    ir('#/caja'); p.click('[data-act=caja-abrir]'); p.wait_for_timeout(300)
    ops = p.locator('#fCA [name=cdef] option').all_inner_texts()
    chk(any('Dispensario' in o for o in ops) and not any('Recepción' in o for o in ops), 'al abrir se elige la caja de la sucursal de esta PC: %s' % ops)
    p.fill('#fCA [name=ini]', '1000'); p.click('#modalRoot button[type=submit][form=fCA]'); p.wait_for_timeout(500)
    cj = ev("CM.cajaAbierta()")
    chk(cj and cj.get('defN') == 'Dispensario' and cj.get('sucN') == 'Sede Centro', 'la caja abierta guarda caja y sucursal')
    chk('Dispensario' in p.locator('h1').first.inner_text(), 'la Caja muestra cuál está abierta')
    ir('#/cajas-tr'); p.click('[data-act=cp-abrir]'); p.wait_for_timeout(300)
    p.select_option('#fCP [name=suc]', s1); p.fill('#fCP [name=ini]', '0'); p.click('#modalRoot button[type=submit][form=fCP]'); p.wait_for_timeout(500)
    chk(ev("(CM.cajaPrincipal()||{}).sucN") == 'Sede Centro', 'caja principal de la sucursal')
    chk('Principal · Sede Centro' in p.locator('main, body').first.inner_text() or 'Dispensario · Sede Centro' in p.content(), 'Cajas y traspasos muestra el nombre y la sucursal')
    ir('#/cajas-suc')
    chk(p.locator('h2', has_text='Consolidado por sucursal').count() == 1 and 'Sede Centro' in p.locator('section', has_text='Consolidado por sucursal').inner_text(), 'consolidado por sucursal')
    p.click('[data-act=cs-suc][data-id="%s"]' % s1); p.wait_for_timeout(250); p.uncheck('#fCS [name=activa]'); p.click('#modalRoot button[type=submit][form=fCS]'); p.wait_for_timeout(250)
    chk('cajas abiertas' in p.locator('#fCS [data-err]').inner_text() and ev("CM.db.cfg.sucursales[0].activa") is not False, 'no se desactiva una sucursal con cajas abiertas'); p.click('#modalRoot [data-act=modal-close]'); p.wait_for_timeout(200)
    did = ev("(CM.db.disp.filter(x=>!x.anulada)[0]||{}).id")
    tk = ev("CM.ticketDispensa([%s])" % json.dumps(did)) if did else ''
    chk('Sucursal Sede Centro' in tk and 'Av. Belgrano 100' in tk, 'el ticket lleva la sucursal y su domicilio')
    h = ev("CM.ticketHtml(%s,80)" % json.dumps(tk))
    chk('class="tkh tkh80"' in h and '<hr>' in h and 'class="r' in h, 'ticket armado: encabezado, renglones con importe y separadores')
    ev("document.getElementById('printArea').innerHTML=CM.ticketHtml(%s,80)" % json.dumps(tk))
    w = ev("(()=>{const pa=document.getElementById('printArea');pa.style.display='block';const r=pa.querySelector('.tkh').getBoundingClientRect().width;const o=[...pa.querySelectorAll('.tkh div')].some(x=>x.scrollWidth>x.clientWidth+1);pa.style.display='';pa.innerHTML='';return [r,o];})()")
    chk(abs(w[0] - 72 * 96 / 25.4) < 3 and not w[1], 'ticket de 72 mm sin textos cortados (%.0f px)' % w[0])
    pg = ev("[...document.styleSheets].flatMap(s=>{try{return [...s.cssRules]}catch(e){return []}}).flatMap(r=>r.cssRules?[...r.cssRules]:[r]).filter(r=>r.type===6).map(r=>r.cssText)")
    chk(any('margin: 0' in x for x in pg) and not any('12mm' in x for x in pg), 'impresiones sin la dirección de la web (página sin margen del navegador): %s' % pg)
    ev("CM.db.cfg.cajaPerfil='simple';CM.save()"); ir('#/caja')
    chk(ev("CM.cajaAbierta().defN") == 'Dispensario', 'volver a simple no borra ni mueve nada')
    chk(not errs, 'consola sin errores: %s' % errs[:3])
    b.close()
print('\n%d ok · %d fallas' % (oks[0], len(fallas)))
if fallas: raise SystemExit(1)
