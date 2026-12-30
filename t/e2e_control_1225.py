"""2026-12-25 · Control de caja en las ONG (datos FICTICIOS, modo local). Uso: python3 t/e2e_control_1225.py  (PAGINA, RAIZ_ONG, INI como en e2e_asistente_1225)"""
import http.server, os, socketserver, sys, threading
from playwright.sync_api import sync_playwright
os.chdir(os.environ.get('RAIZ_ONG') or os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = socketserver.ThreadingTCPServer(('127.0.0.1', 0), Q); threading.Thread(target=srv.serve_forever, daemon=True).start()
U = 'http://127.0.0.1:%d/%s' % (srv.server_address[1], os.environ.get('PAGINA', 'index.html'))
fallas = []; CLI = bool(os.environ.get('RAIZ_ONG'))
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
        rol = lambda r: ev("r=>{const u=CM.db.users[0];u.activo=true;u.rol=r;CM.ses.set(u.id);CM.db.cfg.rol=r;CM.db.cfg.operador=r==='admin'?'Dirección prueba':'Mostrador prueba';}", r)
        ir = lambda h: (p.goto(U + '#/' + h), p.wait_for_timeout(250), ev("CM.render()"), p.wait_for_timeout(350))
        au = lambda k: ev("k=>CM.db.audit.filter(a=>a.accion==='Control: '+k).map(a=>a.detalle)", k)
        ev("CM.db.cfg.vbx={motivo:false}"); rol('admin')
        ev("""(()=>{const h=CM.hoy();for(const [i,n] of [['A1','Zafiro prueba'],['A3','Rubí prueba']]){CM.db.lotes.push({id:'LT-'+i,nombre:n,prod:'flores',quim:'—',unidad:'g',ingreso:h,min:0,sug:350000,cu:'',gen:'',genVar:''});CM.addMov('LT-'+i,'ingreso',50,'','');}
          CM.addMov('LT-A1','ajuste',-2,'','merma');CM.save();})()""")
        ir('caja')
        if not ev("!!CM.cajaAbierta()"): ev("CM.acts['caja-abrir']()"); p.fill('[name=ini]', '10000'); p.click('button[form=fCA]'); p.wait_for_timeout(300)
        esp = ev("CM.totCaja(CM.cajaAbierta()).esperadoEf"); chk('Al cerrar' not in p.inner_text('#main'), 'administración ve lo esperado (%d)' % w)
        rol('mostrador'); ir('dispensa')
        L = lambda s: (ev(s), p.wait_for_timeout(1700))
        L("CM.dispensaST.lines=[{lote:'LT-A1',cant:3},{lote:'LT-A3',cant:1}];CM.render()")
        L("CM.dispensaST.lines.splice(0,1);CM.render()"); chk(any('3 Gr. × Zafiro prueba' in x and '10.500' in x for x in au('producto quitado')), 'registra el producto quitado', au('producto quitado'))
        ev("CM.acts['dz-vaciar']()"); p.wait_for_timeout(1700); chk(any('Rubí' in x for x in au('producto quitado')+au('sin cobrar')), 'registra lo borrado sin confirmar', au('sin cobrar'))
        n = len(au('sin cobrar')); nq = len(au('producto quitado')); L("CM.dispensaST.lines=[{lote:'LT-A1',cant:1}];CM.render()"); ev("CM.acts['dz-pausa']()"); p.wait_for_timeout(1700); chk(len(au('sin cobrar')) == n and len(au('producto quitado')) == nq, 'pausar no cuenta como borrado')
        ev("CM.acts['dz-descartar']({getAttribute:()=>CM.dzPausas()[0].id})"); p.wait_for_timeout(400); chk(len(au('pausa descartada')) == 1, 'registra la pausa descartada')
        ev("CM.modal.isOpen()&&CM.modal.close(true)")
        L("CM.dispensaST.lines=[{lote:'LT-A1',cant:2}];CM.render()"); ev("CM.audit('Dispensación','prueba');CM.dispensaST.lines=[]"); p.wait_for_timeout(1500); chk(len(au('sin cobrar')) == n, 'lo confirmado no se registra')
        L("CM.dispensaST.lines=[{lote:'LT-A1',cant:4}];CM.render()"); ir('dispensa'); p.reload(); p.wait_for_timeout(2600); chk(any('4 Gr. × Zafiro' in x for x in au('sistema cerrado con productos')), 'registra si se cierra con productos cargados', au('sistema cerrado con productos'))
        rol('mostrador'); ir('caja'); t = p.inner_text('#main'); m = ev("CM.fmtMoney(%d)" % esp).replace('\xa0', ' ')
        chk('Al cerrar' in t, 'mostrador no ve lo esperado', t[:300]); chk(p.locator('[data-act=ctl-abrir]').count() == 0, 'mostrador no ve el control')
        ev("CM.acts['cx-corte']({getAttribute:()=>null})"); chk(p.locator('.vbctrl h2').inner_text().endswith('Contar la caja'), 'el corte X lleva a contar'); p.click('.vbctrl [data-x]')
        ir('cierre'); chk(p.locator('#arEsp').count() == 0, 'arqueo sin lo esperado para mostrador'); ir('caja')
        p.click('[data-act=ctl-contar]'); p.fill('#vb1000', '1'); p.click('.vbctrl [data-ok]'); p.click('.vbctrl [data-ok]'); p.wait_for_timeout(200); chk('Segundo conteo' in p.inner_text('.vbctrl'), 'pide contar otra vez, sin decir cuánto falta'); chk('falta' not in p.inner_text('.vbctrl').lower(), 'no dice cuánto falta')
        ov = ev("document.querySelector('.vbctrl>div').scrollWidth-document.querySelector('.vbctrl>div').clientWidth"); chk(ov <= 0, 'sin desborde contar', ov)
        if len(sys.argv) > 1: p.screenshot(path=sys.argv[1] + '/ong_contar_%d.png' % w)
        p.fill('#vb1000', '2'); p.fill('.vbctrl [data-c=no]', 'faltó cambio'); p.click('.vbctrl [data-ok]'); p.click('.vbctrl [data-ok]'); p.wait_for_timeout(300); chk(p.locator('.vbctrl').count() == 0 and any('segundo conteo' in x for x in au('caja contada')), 'entrega el conteo', au('caja contada'))
        chk(ev("!!CM.cajaAbierta()"), 'la caja sigue abierta: la cierra quien tiene permiso')
        rol('admin'); ir('caja'); p.click('[data-act=ctl-abrir]'); t = p.inner_text('.vbctrl'); chk(('Mostrador prueba' in t or 'ejemplo' in t or CLI) and 'Zafiro' in t, 'resumen por persona', t)
        if len(sys.argv) > 1: p.screenshot(path=sys.argv[1] + '/ong_control_%d.png' % w)
        p.click('.vbctrl [data-t=con]'); t = p.inner_text('.vbctrl'); chk('falta' in t and 'faltó cambio' in t, 'conteo contra lo esperado', t)
        p.click('.vbctrl [data-t=per]'); t = p.inner_text('.vbctrl'); chk('merma' in t and '7.000' in t, 'pérdidas del mes', t)
        chk(ev("document.querySelector('.vbctrl>div').scrollWidth-document.querySelector('.vbctrl>div').clientWidth") <= 0 and ev("document.documentElement.scrollWidth-innerWidth") <= 0, 'sin desborde'); p.click('.vbctrl [data-x]')
        chk(ev("CM.uxAvisos().some(a=>a.k==='ctl')"), 'aviso en la barra')
        ev("CM.acts['ctl-ciego']()"); rol('mostrador'); ir('caja'); chk('Al cerrar' not in p.inner_text('#main'), 'se puede apagar el conteo a ciegas')
        chk(ev("(()=>{const v=CM.verificarAuditoria();return !v||v.ok!==false&&!(v.malos&&v.malos.length)})()"), 'la auditoría sigue encadenada', ev("JSON.stringify(CM.verificarAuditoria()).slice(0,200)")); chk(not errs, 'sin errores', errs[:3]); p.close()
    b.close()
print('FALLAS', fallas) if fallas else print('TODO OK')
