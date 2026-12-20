"""Opción A (2026-12-20): ventas y donaciones de un equipo sin caja abierta entran a la caja principal (o a la abierta más antigua).
Uso: python3 t/e2e_opcionA_1220.py   (PAGINA=index.html para el paquete publicado)"""
import http.server, os, socketserver, threading
from playwright.sync_api import sync_playwright
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = socketserver.TCPServer(('127.0.0.1', 0), Q); threading.Thread(target=srv.serve_forever, daemon=True).start()
U = 'http://127.0.0.1:%d/%s' % (srv.server_address[1], os.environ.get('PAGINA', 'dev.html'))
oks, fallas = [0], []
def chk(c, n):
    if c: oks[0] += 1; print('ok  ' + n)
    else: fallas.append(n); print('FALLA ' + n)
with sync_playwright() as pw:
    b = pw.chromium.launch(args=['--no-proxy-server']); p = b.new_page(); errs = []
    p.on('pageerror', lambda e: errs.append(str(e)))
    p.route('**/js/config.js*', lambda r: r.fulfill(status=200, content_type='application/javascript', body="window.CM_CFG={url:'',key:'',inactividadMin:15};"))
    p.route('**/*supabase.co/**', lambda r: r.abort())
    p.goto(U); p.wait_for_timeout(700); ev = p.evaluate
    ev("""(()=>{const u=CM.db.users[0];u.activo=true;u.rol='admin';CM.ses.set(u.id);CM.db.cfg.rol='admin';CM.db.cfg.operador=u.nombre;
      const h=CM.hoy();CM.db.cajas=CM.db.cajas.filter(c=>c.estado!=='abierta');
      CM.db.cajas.push({id:'CJ-12-T1',nro:12,fecha:'2026-12-01',estado:'abierta',apTs:'2026-12-01T10:00:00Z',inicial:0,cierre:null});
      CM.db.cajas.push({id:'CJ-22-T1',nro:22,fecha:h,estado:'abierta',apTs:h+'T09:00:00Z',inicial:0,cierre:null});
      CM.db.ventas=[{id:'VT-T43',ts:'2026-12-10T12:00:00Z',fecha:'2026-12-10',eq:43,user:'op',medio:'efectivo',total:5000,items:[{rub:'IR-X',n:'Picador',cant:1,sub:5000,rfN:'Parafernalia'}],estado:'ok'},
                    {id:'VT-T22',ts:h+'T12:00:00Z',fecha:h,eq:22,user:'op',medio:'efectivo',total:700,items:[{rub:'IR-X',n:'Papel',cant:1,sub:700,rfN:'Parafernalia'}],estado:'ok'}];
      CM.db.aportes.push({id:'AP-T41',ts:h+'T11:00:00Z',fecha:h,eq:41,estado:'registrado',cent:3000,medio:'efectivo',concepto:'Donación prueba',dni:''});
      CM.db.aportes.push({id:'AP-OLD5',ts:'2026-11-01T11:00:00Z',fecha:'2026-11-01',eq:5,estado:'registrado',cent:999,medio:'efectivo',concepto:'vieja',dni:''});})()""")
    ev("""(()=>{CM._porEquipo=true;const b=CM.cajaMovs;CM.cajaMovs=function(c){const ms=b.apply(this,arguments);return (c.estado==='cerrada'&&c.cierre)?ms:ms.filter(m=>!(m.derivado&&/^AP-/.test(m.id)&&!/sin caja$/.test(m.motivo||'')&&(()=>{const a=CM.db.aportes.find(x=>x.id===m.ref);return a&&a.eq!=null&&a.eq!==c.nro})()));};})()""")
    cj = lambda i: "CM.cajaMovs(CM.db.cajas.find(c=>c.id==='%s'))" % i
    ids = lambda i: ev(cj(i) + ".map(m=>m.id).join(',')")
    chk(CM_h := ev("CM.cajaHuerfanos().id") == 'CJ-12-T1', 'sin principal, los huérfanos van a la caja abierta más antigua')
    m12, m22 = ids('CJ-12-T1'), ids('CJ-22-T1')
    chk('VE-VT-T43' in m12 and 'VE-VT-T43' not in m22, 'venta de un equipo sin caja (y de otro día) entra a la caja más antigua')
    chk('VE-VT-T22' in m22 and 'VE-VT-T22' not in m12, 'la venta de un equipo con caja va a su caja')
    chk('AP-AP-T41' in m12 and 'AP-AP-T41' not in m22, 'donación de un equipo sin caja entra a la caja más antigua')
    chk('AP-OLD5' not in m12 + m22, 'las donaciones sueltas viejas (antes de la regla) no se mueven solas')
    ev("""(()=>{const h=CM.hoy();CM.db.cajas.push({id:'CJ-P-T1',nro:0,principal:true,fecha:h,estado:'abierta',apTs:h+'T08:00:00Z',inicial:0,cierre:null});})()""")
    mp, m12 = ids('CJ-P-T1'), ids('CJ-12-T1')
    chk('VE-VT-T43' in mp and 'AP-AP-T41' in mp and 'VE-VT-T43' not in m12 and 'AP-AP-T41' not in m12, 'con caja principal abierta, ventas y donaciones huérfanas van a la principal')
    chk(ev("CM.venta('VT-T43').caja") == 'CJ-P-T1', 'el detalle de la venta dice que está en la caja principal')
    tot = ev("(()=>{const ms=%s;return CM.totPorRubro(ms).reduce((a,r)=>a+r.ing-r.egr,0)})()" % cj('CJ-P-T1'))
    chk(tot == 8000, 'totales por rubro de la principal suman venta + donación (%s)' % tot)
    # cierre de la principal: queda sellado y no se repite
    ev("""(()=>{const c=CM.db.cajas.find(x=>x.id==='CJ-P-T1');const ms=CM.cajaMovs(c);c.estado='cerrada';c.cierre={movs:ms};})()""")
    chk('VE-VT-T43' not in ids('CJ-12-T1') and 'AP-AP-T41' not in ids('CJ-12-T1'), 'cerrada la principal, lo que entró ahí no reaparece en otra caja')
    chk(not errs, 'sin errores de JS %s' % errs[:2])
    b.close()
print('\n%d ok · %d fallas' % (oks[0], len(fallas)))
