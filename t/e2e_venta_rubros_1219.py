"""2026-12-19 (Chromium real, modo local con datos FICTICIOS). Venta de otros rubros (p. ej. Parafernalia) en la Dispensa:
rubro de venta y producto con stock desde Inventario, venta sin paciente que descuenta stock y entra a la misma caja,
la dispensa de cannabis sigue pidiendo paciente, operación mixta, anulación, cierre con totales por rubro y, sin rubros
de venta, todo igual que antes.
Uso: python3 t/e2e_venta_rubros_1219.py   (PAGINA=index.html para el paquete publicado)"""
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
    ctx = b.new_context(viewport={'width': 1280, 'height': 900})
    p = ctx.new_page(); errs = []
    p.on('pageerror', lambda e: errs.append(str(e)))
    p.route('**/js/config.js*', lambda r: r.fulfill(status=200, content_type='application/javascript', body="window.CM_CFG={url:'',key:'',inactividadMin:15};"))
    p.route('**/*supabase.co/**', lambda r: r.abort())
    p.goto(U); p.wait_for_timeout(700)
    ev = p.evaluate
    ev("(()=>{const u=CM.db.users[0];u.activo=true;u.rol='admin';CM.ses.set(u.id);CM.db.cfg.rol='admin';CM.db.cfg.operador=u.nombre;CM.db.promos=[];})()")
    def ir(h): p.goto(U + '#/inicio'); p.wait_for_timeout(80); p.goto(U + h); p.wait_for_timeout(350)
    def cerrar_modal(): ev("CM.modal.isOpen()&&CM.modal.close(true)")
    ev("""(()=>{const h=CM.hoy();const l={id:'LT-VR1',nombre:'Gelato prueba',prod:'flores',quim:'—',unidad:'g',ingreso:h,min:0,sug:100000,cu:'',gen:'',genVar:''};CM.db.lotes.push(l);CM.addMov(l.id,'ingreso',100,'','');CM.save();})()""")
    dni = ev("Object.keys(CM.db.pacientes).find(k=>CM.reglasDispensar(CM.db.pacientes[k]).bloquea===false)")
    nom = ev("CM.db.pacientes[%s].nombre" % json.dumps(dni))

    # ---- 1. sin rubros de venta: todo como antes ----
    chk(ev("CM.VTA.hay()") is False, 'los datos de ejemplo no traen rubros de venta')
    ir('#/dispensa')
    chk(p.locator('.dz-tv').count() == 0 and '🛍' not in p.locator('#main').inner_text(), 'sin rubros de venta, la Dispensa no muestra nada nuevo')
    p.click('#dzList [data-id="LT-VR1"]'); p.wait_for_timeout(120)
    chk('Dispensar (F12)' in p.locator('.dz-go').inner_text(), 'el botón sigue siendo «Dispensar (F12)»')
    p.keyboard.press('F12'); p.wait_for_timeout(300)
    chk(p.locator('#fDS').count() == 0 and p.locator('#fVT').count() == 0, 'sin paciente, F12 no abre nada: la dispensa pide paciente')
    ev("CM.acts['dz-vaciar']()")
    ir('#/caja')
    chk('Totales por rubro' not in p.locator('#main').inner_text(), 'sin rubros de venta, la caja no cambia')

    # caja abierta
    if not ev("!!CM.cajaAbierta()"):
        p.click('[data-act="caja-abrir"]'); p.wait_for_timeout(150)
        p.fill('#fCA [name=ini]', '1000'); p.click('#modalRoot button[type=submit][form=fCA]'); p.wait_for_timeout(250)
    caja = ev("CM.cajaAbierta().id")
    chk(bool(caja), 'hay una caja abierta (%s)' % caja)

    # ---- 2. crear rubro «Parafernalia» y un producto con stock ----
    ir('#/inventario')
    p.click('[data-act="inv-sec"][data-v="vta"]'); p.wait_for_timeout(200)
    chk('Todavía no hay rubros de venta' in p.locator('#main').inner_text(), 'Inventario → Venta de otros rubros explica qué hacer')
    p.click('[data-act="vta-rub-nuevo"]'); p.wait_for_timeout(150)
    p.fill('#fIR [name=n]', 'Parafernalia'); p.click('#modalRoot button[type=submit][form=fIR]'); p.wait_for_timeout(250)
    r = ev("CM.db.irubros.filter(r=>r.venta).map(r=>({id:r.id,n:r.n,rf:r.rf}))")
    chk(len(r) == 1 and r[0]['n'] == 'Parafernalia', 'se crea el rubro de venta Parafernalia')
    rfn = ev("(CM.rubro(%s)||{}).n" % json.dumps(r[0]['rf']))
    chk(rfn == 'Venta · Parafernalia', 'y su rubro financiero para la caja: %s' % rfn)
    chk(ev("CM.db.audit.slice(0,3).some(a=>a.accion==='Rubro de venta')"), 'el alta del rubro queda en la auditoría')
    p.click('[data-act="vta-prod-nuevo"]'); p.wait_for_timeout(150)
    p.fill('#fIN [name=n]', 'Picador metálico (prueba)'); p.fill('#fIN [name=precio]', '5000'); p.fill('#fIN [name=ini]', '10'); p.fill('#fIN [name=codigo]', '7790000000017')
    p.click('#modalRoot button[type=submit][form=fIN]'); p.wait_for_timeout(250)
    pid = ev("CM.VTA.prods()[0] && CM.VTA.prods()[0].id")
    chk(bool(pid) and ev("CM.VTA.prod(%s).precio" % json.dumps(pid)) == 500000, 'producto con precio en centavos (500000)')
    chk(ev("CM.VTA.stock(%s)" % json.dumps(pid)) == 10, 'stock inicial 10')
    chk(ev("CM.db.imovs.every(m=>m.ins!==%s)" % json.dumps(pid)), 'el stock de venta no va a los insumos (imovs)')
    chk('Picador metálico (prueba)' not in (ev("(CM.inv.sec='ins',CM.render(),document.getElementById('main').innerText)")), 'el producto no aparece entre los insumos')
    ev("CM.inv.sec='vta';CM.render()")

    # ---- 3. venta sin paciente ----
    ir('#/dispensa')
    chk(p.locator('.dz-tv').count() == 1, 'la Dispensa muestra el producto de venta')
    chk(p.locator('[data-act="dz-prod"][data-p^="vr:"]').count() == 1, 'y el filtro del rubro Parafernalia')
    p.click('.dz-tv'); p.click('.dz-tv'); p.wait_for_timeout(150)
    chk(ev("CM.dispensaST.lines.length===1 && CM.dispensaST.lines[0].cant===2"), 'dos toques = 2 unidades')
    chk('no hace falta paciente' in p.locator('#dzTk').inner_text() and 'Cobrar venta (F12)' in p.locator('.dz-go').inner_text(), 'avisa que no hace falta paciente y el botón cobra')
    cm0 = ev("CM.db.cmovs.length")
    p.keyboard.press('F12'); p.wait_for_timeout(300)
    chk(p.locator('#fVT').count() == 1, 'F12 abre el cobro de la venta sin pedir paciente')
    p.fill('#fVT [name=recibido]', '12000'); p.wait_for_timeout(100)
    chk('Vuelto: $' in p.locator('[data-vt-cambio]').inner_text() and '2.000' in p.locator('[data-vt-cambio]').inner_text(), 'calcula el vuelto: %s' % p.locator('[data-vt-cambio]').inner_text())
    p.keyboard.press('F12'); p.wait_for_timeout(400)
    chk(ev("CM.VTA.stock(%s)" % json.dumps(pid)) == 8, 'el stock baja de 10 a 8')
    vs = ev("CM.ventas().map(v=>({id:v.id,total:v.total,caja:v.caja,medio:v.medio,cambio:v.cambio}))")
    chk(len(vs) == 1 and vs[0]['total'] == 1000000 and vs[0]['caja'] == caja and vs[0]['cambio'] == 200000, 'la venta entra a la misma caja: %s' % vs)
    mv = ev("CM.cajaMovs(CM.cajaAbierta()).filter(m=>/^Venta VT-/.test(m.motivo)).map(m=>[m.tipo,m.cent,m.rubroN,m.medio])")
    chk(mv == [['ingreso', 1000000, 'Venta · Parafernalia', 'efectivo']], 'ingreso de caja con el rubro Venta · Parafernalia: %s' % mv)
    chk(ev("CM.db.cmovs.length") == cm0 + 1, 'un solo movimiento de caja por rubro')
    chk(ev("CM.db.audit.slice(0,4).some(a=>a.accion==='Venta de mostrador' && /sin paciente/.test(a.detalle))"), 'la venta queda en la auditoría')
    chk(ev("CM.db.disp.every(d=>!/^VT-/.test(d.id))") and ev("CM.dispensaST.lines.length") == 0, 'no crea dispensación y la Dispensa queda limpia')
    tk = ev("CM.ventaTicket(%s)" % json.dumps(vs[0]['id']))
    chk('COMPROBANTE DE VENTA' in tk and 'Picador' in tk and 'Cambio' in tk, 'ticket de la venta')
    cerrar_modal()
    chk(ev("CM.db.movs.filter(m=>/^VTA:/.test(m.lote)).length") == 2, 'el stock de venta va en movs con clave VTA:')
    ir('#/trazabilidad')
    chk('VTA:' not in p.locator('#main').inner_text(), 'la trazabilidad de lotes no muestra los productos de venta')

    # ---- 4. una dispensa normal sigue pidiendo paciente ----
    ir('#/dispensa')
    p.click('#dzList [data-id="LT-VR1"]'); p.wait_for_timeout(120)
    p.keyboard.press('F12'); p.wait_for_timeout(300)
    chk(p.locator('#fDS').count() == 0 and p.locator('#fVT').count() == 0, 'con cannabis y sin paciente, F12 no dispensa')
    # ---- 5. operación mixta: dispensa (con paciente) y después la venta ----
    p.click('.dz-tv'); p.wait_for_timeout(120)
    chk('Venta de mostrador' in p.locator('#dzTk').inner_text(), 'el total separa dispensa y venta')
    p.fill('#dzPac', nom); p.press('#dzPac', 'Enter'); p.wait_for_timeout(150)
    n0 = ev("CM.db.disp.length")
    p.keyboard.press('F12'); p.wait_for_timeout(400)
    chk(p.locator('#fDS').count() == 1, 'con paciente, F12 abre la confirmación de la dispensa')
    chk(ev("document.querySelectorAll('#fDS [name^=lote]').length") == 1, 'la confirmación sólo lleva el lote (no el producto de venta)')
    p.keyboard.press('F12'); p.wait_for_timeout(900)
    chk(ev("CM.db.disp.length") == n0 + 1, 'se registra la dispensa')
    chk(p.locator('#fVT').count() == 1, 'después se abre el cobro de la venta')
    p.keyboard.press('F12'); p.wait_for_timeout(400)
    chk(ev("CM.VTA.stock(%s)" % json.dumps(pid)) == 7 and len(ev("CM.ventas()")) == 2, 'se cobra la venta: stock 7, dos ventas')
    cerrar_modal()

    # ---- 6. anular una venta ----
    ir('#/caja')
    chk('Totales por rubro' in p.locator('#main').inner_text(), 'la caja muestra los totales por rubro')
    p.click('[data-act="vta-anular"] >> nth=0'); p.wait_for_timeout(150)
    p.fill('#fVA [name=motivo]', 'devolución de prueba'); p.click('#modalRoot button[type=submit][form=fVA]'); p.wait_for_timeout(300)
    chk(ev("CM.ventas().filter(v=>v.anulada).length") == 1, 'la venta queda anulada')
    st = ev("CM.VTA.stock(%s)" % json.dumps(pid))
    chk(st in (8, 9), 'vuelve el stock (%s)' % st)
    chk(ev("CM.db.audit.slice(0,3).some(a=>a.accion==='Venta anulada')"), 'la anulación queda en la auditoría')

    # ---- 7. cierre con totales por rubro ----
    ir('#/cierre')
    txt = p.locator('#main').inner_text()
    chk('Totales por rubro' in txt and 'Venta · Parafernalia' in txt and 'Dispensa (donaciones voluntarias)' in txt, 'el arqueo muestra Dispensa y Parafernalia por separado')
    rub = ev("CM.totPorRubro(CM.cajaMovs(CM.cajaAbierta())).map(x=>[x.label,x.neto])")
    vta = [x for x in rub if x[0] == 'Venta · Parafernalia']
    chk(vta and vta[0][1] == ev("CM.ventas().filter(v=>!v.anulada).reduce((a,v)=>a+v.total,0)"), 'el neto de Parafernalia = ventas no anuladas: %s' % rub)
    esp = ev("CM.totCaja(CM.cajaAbierta()).esperadoEf")
    p.fill('#arTot', str(esp // 100) + (',%02d' % (esp % 100))); p.wait_for_timeout(100)
    p.click('form[data-form=cierre] button[type=submit]'); p.wait_for_timeout(200)
    p.click('[data-act="cierre-ok"]'); p.wait_for_timeout(600)
    chk(ev("CM.db.cajas.find(c=>c.id===%s).estado" % json.dumps(caja)) == 'cerrada', 'la caja se cierra')
    chk(ev("CM.verificarCierre(CM.db.cajas.find(c=>c.id===%s).cierre)" % json.dumps(caja)), 'el sello del cierre es íntegro')
    chk(p.locator('#modalRoot .vt-rub').count() == 1 and 'Venta · Parafernalia' in p.locator('#modalRoot .vt-rub').inner_text(), 'el detalle del cierre trae los totales por rubro')
    tkc = ev("CM.cierreTicket(%s)" % json.dumps(caja))
    chk('TOTALES POR RUBRO' in tkc and 'Venta · Parafernalia' in tkc and 'Dispensa' in tkc, 'ticket del cierre con totales por rubro')
    chk(p.locator('#modalRoot [data-act="vta-cierre-tk"]').count() == 1, 'botón «Ticket del cierre»')
    cerrar_modal()
    # sin caja abierta no se cobra
    ir('#/dispensa'); p.click('.dz-tv'); p.wait_for_timeout(100); p.keyboard.press('F12'); p.wait_for_timeout(300)
    chk('Abrí la caja' in p.locator('#modalRoot').inner_text() and p.locator('#fVT').count() == 0, 'sin caja abierta, pide abrirla antes de cobrar')
    cerrar_modal(); ev("CM.acts['dz-vaciar']()")
    # permisos: un operador (sin Caja) no cobra
    ev("CM.db.cfg.rol='operador'")
    chk(ev("(CM.dispensaST.lines=[{ins:%s,cant:1}], CM.ventaAbrir('efectivo'), !document.getElementById('fVT'))" % json.dumps(pid)), 'un rol sin permiso de Caja no puede cobrar')
    ev("CM.db.cfg.rol='admin';CM.dispensaST.lines=[]")
    chk(not errs, 'sin errores de JavaScript: %s' % errs[:2])
    p.close()

    # ---- 8. celular ----
    p = ctx.new_page(); p.set_viewport_size({'width': 390, 'height': 844}); errs2 = []
    p.on('pageerror', lambda e: errs2.append(str(e)))
    p.route('**/js/config.js*', lambda r: r.fulfill(status=200, content_type='application/javascript', body="window.CM_CFG={url:'',key:'',inactividadMin:15};"))
    p.route('**/*supabase.co/**', lambda r: r.abort())
    p.goto(U); p.wait_for_timeout(700); ev = p.evaluate
    ev("(()=>{const u=CM.db.users[0];u.activo=true;u.rol='admin';CM.ses.set(u.id);CM.db.cfg.rol='admin';CM.db.cfg.operador=u.nombre;})()")
    p.goto(U + '#/dispensa'); p.wait_for_timeout(400)
    chk(p.locator('.dz-tv').count() >= 1, 'celular: el producto de venta está en la Dispensa')
    p.click('.dz-tv'); p.wait_for_timeout(150)
    chk('Cobrar' in p.locator('.dz-mob .btn').inner_text(), 'celular: la barra de abajo dice «Cobrar»')
    chk(ev("document.documentElement.scrollWidth-document.documentElement.clientWidth") <= 2, 'celular: sin desborde horizontal')
    p.goto(U + '#/inventario'); p.wait_for_timeout(300); ev("CM.inv.sec='vta';CM.render()"); p.wait_for_timeout(200)
    chk(ev("document.documentElement.scrollWidth-document.documentElement.clientWidth") <= 2, 'celular: Inventario → Venta sin desborde')
    chk(not errs2, 'celular sin errores de JavaScript: %s' % errs2[:2])
    b.close()
print('%d ok · %d fallas %s' % (oks[0], len(fallas), fallas))
