"""2026-12-30 · Lotes: el voluntario no crea ni ajusta; el administrador corrige, une y da de baja aunque ya se haya dispensado. Datos ficticios.
Uso: python3 t/e2e_lotes_permisos_1230.py (PAGINA=index.html, RAIZ_ONG=carpeta)"""
import http.server, os, socketserver, threading, sys
from playwright.sync_api import sync_playwright
os.chdir(os.environ.get('RAIZ_ONG') or os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = socketserver.ThreadingTCPServer(('127.0.0.1', 0), Q); threading.Thread(target=srv.serve_forever, daemon=True).start()
U = 'http://127.0.0.1:%d/%s' % (srv.server_address[1], os.environ.get('PAGINA', 'index.html')); fallas = []
def chk(c, n, x=''): print(('ok    ' if c else 'FALLA ') + n, '' if c else x); c or fallas.append(n)
with sync_playwright() as pw:
    b = pw.chromium.launch(); p = b.new_page(viewport={'width': 1300, 'height': 900}); errs = []; p.on('pageerror', lambda e: errs.append(str(e)))
    p.route('**/js/config.js*', lambda r: r.fulfill(status=200, content_type='application/javascript', body="window.CM_CFG={url:'',key:'',inactividadMin:15};"))
    p.goto(U + os.environ.get('INI', '')); p.wait_for_timeout(900); ev = p.evaluate
    def rol(r): ev("r=>{const u=CM.db.users[0];u.activo=true;u.rol=r;CM.ses.set(u.id);CM.db.cfg.rol=r;CM.db.cfg.operador='Prueba '+r}", r)
    def ir(h): ev("h=>{CM.modal.close&&CM.modal.isOpen()&&CM.modal.close(true);location.hash='#/pacientes'}", h); p.wait_for_timeout(120); ev("h=>{location.hash=h}", h); p.wait_for_timeout(350)
    rol('operador'); ev("Object.assign(CM.db.perms.operador,{inventario:'ver',dispensaciones:'oper',trazabilidad:'',cultivo:'oper'})")
    ir('#/inventario'); chk(p.locator('main table').count() > 0 and p.locator('[data-act=lote-nuevo],[data-act=inv-aj],[data-act=inv-min],[data-act=lote-editar]').count() == 0, 'voluntario: ve el inventario, sin botones para crear ni ajustar')
    n = ev("CM.db.lotes.length"); m = ev("CM.db.movs.length"); ev("CM.acts['lote-nuevo']()"); chk(not ev("CM.modal.isOpen()"), 'voluntario: «Nuevo lote» no abre ni por atajo')
    ev("CM.acts['stock-ajuste']()"); chk(not ev("CM.modal.isOpen()") and [n, m] == ev("[CM.db.lotes.length,CM.db.movs.length]"), 'voluntario: tampoco ajusta stock')
    rol('mostrador'); ir('#/trazabilidad'); chk(p.locator('[data-act=lote-nuevo],[data-act=stock-ajuste]').count() == 0, 'mostrador (sólo ver): sin botones')
    rol('supervisor'); ev("CM.db.perms.supervisor.trazabilidad='edit'"); L = ev("(()=>{const c={};CM.db.disp.forEach(d=>{if(!d.anulada&&CM.lote(d.lote)&&CM.lote(d.lote).unidad==='g')c[d.lote]=(c[d.lote]||0)+1});return Object.keys(c).sort((a,b)=>c[b]-c[a])})()")
    ir('#/trazabilidad'); p.locator(f'[data-act=lote-borrar][data-id="{L[0]}"]').first.click(); p.wait_for_timeout(150); chk('administrador' in p.inner_text('#modalRoot'), 'supervisor con «Editar»: con dispensas lo manda al administrador')
    rol('admin'); ir('#/trazabilidad'); n = ev("l=>CM.db.disp.filter(d=>d.lote===l).length", L[0]); s = ev("l=>CM.stockLote(l)", L[0])
    p.locator(f'[data-act=lote-editar][data-id="{L[0]}"]').first.click(); p.wait_for_timeout(200)
    if len(sys.argv) > 1: p.screenshot(path=sys.argv[1] + '/lote.png')
    p.fill('#fLE [name=nombre]', 'Nombre Corregido'); p.fill('#fLE [name=stock]', '7,5'); p.fill('#fLE [name=motivo]', 'cargado mal'); p.click('button[form=fLE]'); p.wait_for_timeout(250)
    r = ev("l=>({n:CM.lote(l).nombre,s:CM.stockLote(l),d:CM.db.disp.filter(d=>d.lote===l).every(d=>d.nombre==='Nombre Corregido'&&d.edHist.length===1),h:CM.lote(l).edHist.length})", L[0])
    chk(r == {'n': 'Nombre Corregido', 's': 7.5, 'd': True, 'h': 1}, f'administrador: corrige nombre, stock ({s} → 7,5) y sus {n} dispensas', r)
    p.locator(f'[data-act=lote-editar][data-id="{L[0]}"]').first.click(); p.wait_for_timeout(150); p.fill('#fLE [name=stock]', '0'); p.fill('#fLE [name=motivo]', 'recuento'); p.click('button[form=fLE]'); p.wait_for_timeout(200); chk(ev("l=>CM.stockLote(l)", L[0]) == 0, 'puede dejar el stock en cero')
    ev("l=>{CM.addMov(l,'ajuste',7.5,'','prueba')}", L[0]); T = ev("l=>CM.lotesVivos().find(x=>x.id!==l&&x.unidad==='g').id", L[0]); sT = ev("l=>CM.stockLote(l)", T); nT = ev("l=>CM.db.disp.filter(d=>d.lote===l).length", T)
    ir('#/trazabilidad'); p.locator(f'[data-act=lote-editar][data-id="{L[0]}"]').first.click(); p.wait_for_timeout(150); p.click('#modalRoot summary'); p.select_option('#fLU [name=dest]', T); p.fill('#fLU [name=motivo]', 'repetido'); p.click('#fLU button[type=submit]'); p.wait_for_timeout(250)
    chk(ev("([a,b])=>[CM.stockLote(a),CM.stockLote(b),CM.db.disp.filter(d=>d.lote===a).length,CM.db.disp.filter(d=>d.lote===b).length,!!CM.lote(a).baja]", [L[0], T]) == [0, sT + 7.5, 0, n + nT, True], 'une dos lotes: stock y dispensas pasan, sin perder nada')
    d = ev("l=>CM.db.disp.find(d=>d.lote===l&&!d.anulada&&!d.mig)", T); s0 = ev("l=>CM.stockLote(l)", T); ev("id=>{CM.acts['anular-disp']({getAttribute:()=>id})}", d['id']); p.fill('#fAN [name=motivo]', 'prueba anular'); p.click('button[form=fAN]'); p.wait_for_timeout(150); chk(abs(ev("l=>CM.stockLote(l)", T) - s0 - d['cant']) < .001, 'anular una dispensa corregida devuelve el stock al lote que quedó')
    ir('#/trazabilidad'); p.locator(f'[data-act=lote-borrar][data-id="{T}"]').first.click(); p.wait_for_timeout(150); p.fill('#fCR [name=motivo]', 'cargado por error'); p.click('button[form=fCR]'); p.wait_for_timeout(250)
    chk(ev("l=>!!CM.lote(l).baja&&CM.stockLote(l)===0&&CM.db.disp.some(d=>d.lote===l)", T) and p.locator(f'[data-act=lote-borrar][data-id="{T}"]').count() == 0, 'administrador: da de baja un lote ya dispensado y la historia queda')
    ev("l=>CM.acts['lote-restaurar']({getAttribute:()=>l})", T); chk(ev("l=>!CM.lote(l).baja&&CM.stockLote(l)>0", T), 'y lo puede restaurar')
    chk(ev("CM.db.audit.some(a=>a.accion==='Lotes unidos')&&(!CM.verificarAuditoria||CM.verificarAuditoria().ok)"), 'todo queda en la auditoría'); chk(not errs, 'sin errores', errs[:3]); b.close()
print('FALLAS', fallas) if fallas else print('TODO OK'); sys.exit(bool(fallas))
