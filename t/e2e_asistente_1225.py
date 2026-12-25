"""2026-12-25 · Asistente de Vincular Business en las ONG (datos FICTICIOS, modo local). Uso: python3 t/e2e_asistente_1225.py
PAGINA=index.html prueba el paquete publicado; RAIZ_ONG=<carpeta> prueba la copia de otra organización."""
import http.server, os, socketserver, threading
from playwright.sync_api import sync_playwright
os.chdir(os.environ.get('RAIZ_ONG') or os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = socketserver.ThreadingTCPServer(('127.0.0.1', 0), Q); threading.Thread(target=srv.serve_forever, daemon=True).start()
U = 'http://127.0.0.1:%d/%s' % (srv.server_address[1], os.environ.get('PAGINA', 'index.html'))
fallas = []
def chk(c, n, x=''):
    print(('ok    ' if c else 'FALLA ') + n, '' if c else x); c or fallas.append(n)
with sync_playwright() as pw:
    b = pw.chromium.launch()
    for w in (1280, 390):
        p = b.new_page(viewport={'width': w, 'height': 850}); errs = []
        p.on('pageerror', lambda e: errs.append(str(e)))
        p.route('**/js/config.js*', lambda r: r.fulfill(status=200, content_type='application/javascript', body="window.CM_CFG={url:'',key:'',inactividadMin:15};"))
        p.route('**/*supabase.co/**', lambda r: r.abort())
        p.goto(U + os.environ.get('INI', '')); p.wait_for_timeout(900); ev = p.evaluate
        ev("(()=>{const u=CM.db.users[0];u.activo=true;u.rol='admin';CM.ses.set(u.id);CM.db.cfg.rol='admin';CM.db.cfg.operador=u.nombre;})()")
        ev("""(()=>{const h=CM.hoy();for(const [i,n] of [['A1','Zafiro prueba'],['A2','Zafiro prueba'],['A3','Rubí prueba']]){CM.db.lotes.push({id:'LT-'+i,nombre:n,prod:'flores',quim:'—',unidad:'g',ingreso:h,min:0,sug:350000,cu:'',gen:'',genVar:''});CM.addMov('LT-'+i,'ingreso',50,'','');}
          CM.db.irubros.push({id:'RV9',n:'Parafernalia',venta:true,color:'#000'});CM.db.insumos.push({id:'IN-T9',rubro:'RV9',n:'Picador turquesa',unidad:'u',min:0,activo:true,precio:850000});CM.addMov('VTA:IN-T9','ingreso',9,'','');
          CM.db.disp.push({id:'DT9',lote:'LT-A3',nombre:'Rubí prueba',cant:300,unidad:'g',fecha:h,ts:new Date().toISOString(),dni:'99000001',grupo:'DT9'});CM.save();})()""")
        p.goto(U + '#/inicio'); p.wait_for_timeout(500); ev("CM.render()"); p.wait_for_timeout(2800)
        chk(p.locator('#asisBtn .n2').count() == 1, 'el botón muestra cuántos avisos hay (%d px)' % w)
        p.click('#asisBtn'); p.wait_for_timeout(250)
        chk(p.locator('#asis').is_visible(), 'abre')
        def di(t):
            p.fill('#asQ', t); p.press('#asQ', 'Enter'); p.wait_for_timeout(180); return p.locator('#asis .am:not(.yo)').last.inner_text()
        sug = lambda i: ev("CM.lote('LT-%s').sug" % i)
        r = di('cambiá el aporte del zafiro a 4000'); chk('$ 3.500 a $ 4.000' in r and '2 lotes' in r, 'muestra antes y después', r); chk(sug('A1') == 350000, 'no cambia sin confirmar')
        r = di('no'); chk(sug('A1') == 350000, 'con «no» queda igual')
        di('cambiá el aporte del zafiro a 4000'); p.click('#asis .asok .si'); p.wait_for_timeout(300)
        chk(sug('A1') == 400000 and sug('A2') == 400000 and sug('A3') == 350000, 'confirma y cambia sólo los lotes de ese nombre')
        chk(ev("CM.db.audit.some(a=>/con el asistente/.test(JSON.stringify(a)))") and ev("CM.lote('LT-A1').sugHist.length") == 1, 'queda en auditoría e historial')
        r = di('subilo 10%'); chk('$ 4.400' in r, 'sigue con el mismo producto', r)
        r = di('¿cómo está la caja?'); chk('caja' in r.lower(), 'pregunta a mitad del cambio', r); r = di('sí'); chk(sug('A1') == 400000, 'un «sí» suelto no cambia nada', r)
        r = di('que el picador turquesa salga nueve mil'); chk('$ 9.000' in r, 'precio de otro rubro con palabras', r); di('dale'); chk(ev("CM.VTA.prod('IN-T9').precio") == 900000, 'precio cambiado')
        r = di('cambiar un precio'); chk('qué producto' in r, 'pregunta el producto', r); r = di('rubí'); chk('Cuánto' in r, 'pregunta el importe', r); r = di('3800'); chk('$ 3.800' in r, 'arma el cambio', r); di('cancelar'); chk(sug('A3') == 350000, 'cancelar no cambia')
        r = di('subí la dosis a 20'); chk('equipo médico' in r, 'no da indicaciones de dosis', r)
        r = di('¿qué hay pendiente?'); chk('[Urgente]' in r and 'Rubí' in r, 'avisa lo que se termina', r)
        p.click('#asis [data-t=avisos]'); p.wait_for_timeout(200); n = p.locator('#asis .asv').count(); chk(n > 0, 'pestaña Avisos (%d)' % n)
        tx = p.locator('#asis .avs').inner_text(); noms = ev("Object.values(CM.db.pacientes).map(p=>p.nombre)"); chk(not [x for x in noms if x in tx], 'los avisos no nombran pacientes')
        p.screenshot(path='/tmp/ong-%s-%d.png' % (os.path.basename(os.getcwd()), w))
        p.locator('#asis .asv [data-x=ok]').first.click(); p.wait_for_timeout(200); chk(p.locator('#asis .asv').count() == n - 1, '«Listo» lo saca de la lista')
        chk(ev("document.documentElement.scrollWidth-document.documentElement.clientWidth") <= 2, 'sin desborde')
        p.click('#asX')
        # sin permiso
        roles = ev("Object.keys(CM.ROLES)"); sin = [x for x in roles if ev("r=>{CM.db.users[0].rol=r;CM.db.cfg.rol=r;return !CM.can('trazabilidad','edit')&&!CM.can('inventario','edit')}", x)]
        if sin:
            ev("r=>{CM.db.users[0].rol=r;CM.db.cfg.rol=r;CM.render()}", sin[0]); r = ev("CM.asis.resolver('cambiá el aporte del zafiro a 5000').m"); chk('no puede' in r and sug('A1') == 400000, 'rol sin permiso (%s) no cambia' % sin[0], r)
        chk(not errs, 'sin errores de página', errs); p.close()
print('FALLAS:', fallas or 'ninguna')
