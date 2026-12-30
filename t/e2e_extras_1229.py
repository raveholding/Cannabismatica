"""Vincular Business 1.0 · funciones nuevas en la copia de la ONG (datos FICTICIOS, modo local, sin nube).
Uso: RAIZ_ONG=../medicinal-terps/equipo INI='#/acceso' python3 t/e2e_extras_1229.py · Con CANNA=1 comprueba que en Cannabismática siguen apagadas"""
import http.server, os, socketserver, threading
from playwright.sync_api import sync_playwright
os.chdir(os.environ.get('RAIZ_ONG') or os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = socketserver.ThreadingTCPServer(('127.0.0.1', 0), Q); threading.Thread(target=srv.serve_forever, daemon=True).start()
U = 'http://127.0.0.1:%d/%s' % (srv.server_address[1], os.environ.get('PAGINA', 'index.html')); fallas = []
def chk(c, n, x=''):
    print(('ok    ' if c else 'FALLA ') + n, '' if c else x); c or fallas.append(n)
with sync_playwright() as pw:
    b = pw.chromium.launch()
    for w in (1366, 390):
        p = b.new_page(viewport={'width': w, 'height': 850}); er = []; p.on('pageerror', lambda e: er.append(str(e))); ev = p.evaluate; W = lambda t=300: p.wait_for_timeout(t)
        p.route('**/js/config.js*', lambda r: r.fulfill(status=200, content_type='application/javascript', body="window.CM_CFG={url:'',key:'',inactividadMin:15};")); p.route('**/*supabase.co/**', lambda r: r.abort())
        p.goto(U + os.environ.get('INI', '')); W(900)
        rol = lambda r: ev("r=>{const u=CM.db.users[0];u.activo=true;u.rol=r;CM.ses.set(u.id);CM.db.cfg.rol=r;CM.db.cfg.operador=r==='admin'?'Dirección prueba':'Mostrador prueba';}", r)
        ir = lambda h: (p.goto(U + '#/' + h), W(250), ev("CM.render()"), W(450)); F = lambda n: p.screenshot(path='/tmp/xm-%d-%s.png' % (w, n)); au = lambda a: ev("a=>CM.db.audit.filter(x=>x.accion===a).map(x=>x.detalle)", a); des = lambda n: chk(ev("document.documentElement.scrollWidth-innerWidth") <= 2, 'sin desborde: ' + n)
        rol('admin'); ir('inicio')
        if os.environ.get('CANNA'):
            chk(p.locator('#vbxBtn').count() == 0 and not ev("!!CM.vbx") and 'Informes' not in p.inner_text('#nav'), 'en Cannabismática no cambia nada'); chk(not er, 'sin errores', er); continue
        ev("""(()=>{const h=CM.hoy();for(const [i,n,s] of [['A1','Zafiro prueba',350000],['A3','Rubí prueba',300000]]){CM.db.lotes.push({id:'LT-'+i,nombre:n,prod:'flores',quim:'THC',unidad:'g',ingreso:h,min:0,sug:s,cu:'',gen:'',genVar:'',codigo:i==='A1'?'2000000000015':''});CM.addMov('LT-'+i,'ingreso',50,'','');}
          const k=Object.keys(CM.db.pacientes)[0];const D=(id,l,c,a)=>CM.db.disp.push({id,fecha:h,ts:new Date().toISOString(),dni:k,lote:l,prod:'flores',nombre:CM.lote(l).nombre,unidad:'g',cant:c,user:'Mostrador prueba',aporte:a,anulada:null,grupo:'D-X1',indic:'',obs:''});D('D-X1','LT-A1',2,'A-X1');D('D-X2','LT-A3',1,'A-X1');
          CM.db.aportes.push({id:'A-X1',fecha:h,ts:new Date().toISOString(),dni:k,disp:'D-X1',cent:1000000,medio:'efectivo',concepto:'Donación voluntaria',estado:'registrado',user:'Mostrador prueba'});CM.save();})()""")
        ir('inicio'); chk(p.locator('#vbxBtn').count() == 1, 'botón de calendario'); F('inicio'); n = ev("CM.db.tareas.length")
        p.keyboard.press('Alt+a'); W(); chk(p.locator('#vbxCal').is_visible(), 'Alt + A abre el calendario'); F('cal'); p.click('#vbxCal [data-nu]'); p.fill('#vx-t', 'Prueba calendario'); p.fill('#vx-h', '10:30'); p.select_option('#vx-q', ''); p.click('#vbxCal form [type=submit]'); W()
        t = ev("CM.db.tareas[CM.db.tareas.length-1]"); chk(ev("CM.db.tareas.length") == n + 1 and t['t'] == 'Prueba calendario' and t['vence'] == ev("CM.hoy()") and t['hora'] == '10:30' and t['col'] == 'pend', 'el recordatorio es una tarea con fecha', t)
        p.locator('#vbxCal li', has_text='Prueba calendario').locator('input').check(); W(); chk(ev("CM.db.tareas[CM.db.tareas.length-1].col") == 'hecha', 'marcar hecho'); p.keyboard.press('Escape'); W(); chk(not p.locator('#vbxCal').is_visible(), 'Esc cierra')
        ir('tareas'); chk('Prueba calendario' in p.inner_text('#main'), 'se ve en Tareas')
        ev("CM.toast('Prueba de cartel')"); c = ev("(()=>{const s=getComputedStyle(document.querySelector('.toast'));return[s.color,s.backgroundColor]})()"); chk(c[0] != c[1], 'el cartel se lee', c)
        ir('dispensa'); chk(p.locator('#vbxC').count() == 1, 'botón Consultar en la Dispensa'); des('dispensa'); F('disp'); p.click('#vbxC'); W(); p.fill('#vx-c', '2000000000015'); p.press('#vx-c', 'Enter'); W(); x = p.inner_text('#vx-r'); chk('Zafiro' in x and '3.500' in x and '50' in x, 'consulta por código de barras', x); F('con')
        chk(ev("CM.dispensaST.lines.length") == 0, 'consultar no carga nada'); p.click('#vx-r [data-ag]'); W(500); chk(ev("CM.dispensaST.lines.length") == 1, 'agregar a la dispensa')
        ev("document.querySelector('[data-act=dz-del]').click()"); W(); chk(p.locator('.vbx-m').count() == 1 and ev("CM.dispensaST.lines.length") == 1, 'quitar el único pide motivo'); F('mot'); p.click('.vbx-m form [type=submit]'); W(100); chk('obligatorio' in p.inner_text('.vbx-m .vbx-e'), 'motivo obligatorio'); p.click('.vbx-m .vbx-3 [data-x]'); W(); chk(ev("CM.dispensaST.lines.length") == 1, '«Volver» no borra')
        W(1000); p.keyboard.press('F7'); W(); chk(p.locator('.vbx-m').count() == 1, 'F7 pide motivo'); p.locator('.vbx-m [name=mt]').nth(3).check(); p.click('.vbx-m form [type=submit]'); W(1700); chk(ev("CM.dispensaST.lines.length") == 0 and any('consulta' in z for z in au('Control: motivo')), 'F7 borra con motivo', au('Control: motivo'))
        ev("CM.dispensaST.lines=[{lote:'LT-A1',cant:1}];CM.render()"); W(900); ev("CM.acts['dz-pausa']()"); W(900); ev("CM.acts['dz-pausas']()"); W(); p.click('[data-act=dz-descartar]'); W(); chk(p.locator('.vbx-m').count() == 1 and ev("CM.dzPausas().length") == 1, 'descartar una pausa pide motivo'); p.locator('.vbx-m [name=mt]').first.check(); p.click('.vbx-m form [type=submit]'); W(); chk(ev("CM.dzPausas().length") == 0, 'y la descarta'); ev("CM.modal.isOpen()&&CM.modal.close(true)")
        ir('caja'); ev("CM.acts['ctl-abrir']()"); W(); chk('Era una consulta' in p.inner_text('.vbctrl'), 'el motivo se ve en Control de caja', p.inner_text('.vbctrl')[:400]); p.click('.vbctrl [data-x]')
        ir('informes'); t = p.inner_text('.vbx-i'); chk('Zafiro prueba' in t, 'informe con la dispensa', t[:600]); des('informes'); F('inf')
        tot = ev("(()=>{const m=CM.hoy().slice(0,7),A={};CM.db.disp.forEach(d=>{if(!d.anulada&&d.fecha.startsWith(m)&&d.aporte)A[d.aporte]=1});return CM.db.aportes.filter(a=>A[a.id]&&a.estado!=='anulado').reduce((s,a)=>s+a.cent,0)+CM.ventas(v=>!v.anulada&&v.fecha.startsWith(m)).reduce((s,v)=>s+v.total,0)})()"); chk(ev("c=>CM.fmtMoney(c).replace(/\\u00a0/g,' ').replace(/,00$/,'')", tot) in p.inner_text('.vbx-i .k4'), 'el total coincide', [tot, p.inner_text('.vbx-i .k4')])
        for k in ('pac', 'usr', 'dia', 'med', 'prod'): p.click('[data-itab=%s]' % k); W(120); chk(p.locator('.vbx-i tbody tr').count() > 0, 'informe por ' + k)
        p.locator('.vbx-i tbody tr').first.click(); W(); chk('Últimas entregas' in p.inner_text('.vbx-m'), 'detalle'); p.keyboard.press('Escape'); W()
        with p.expect_download() as dl: p.click('[data-icsv]')
        chk(open(dl.value.path(), encoding='utf-8-sig').read().startswith('"Producto";'), 'descarga la planilla')
        ir('ajustes'); x = p.locator('#vbxAv .cfg-head'); ev("(()=>{const b=[...document.querySelectorAll('.cfg-wrap button')].find(x=>/Sistema y apariencia/.test(x.textContent));b&&b.click()})()"); W(); chk('Vincular Business 1.0' in p.inner_text('#main') and x.is_visible(), 'versión y avisos en Configuración'); des('configuración'); x.click(); W(); p.select_option('#vbxAv [data-av=pos]', 'arriba'); W(100); chk('Sin guardar' not in p.inner_text('#vbxAv'), 'se guarda solo'); p.click('#vbxAv [data-avp]'); W(150); bx = p.locator('.toast').bounding_box(); chk(bx['y'] < 200, 'avisos arriba', bx); F('cfg')
        ir('modulos'); chk(p.locator('[data-vbx]').count() == 4, 'funciones en Módulos'); p.locator('[data-vbx=calendario]').scroll_into_view_if_needed(); F('mod'); p.locator('label:has([data-vbx=calendario])').click(); W(500); chk(p.locator('#vbxBtn').count() == 0 and ev("CM.db.cfg.vbx.calendario") is False, 'se apaga el calendario')
        rol('operador'); ir('informes'); chk(p.locator('.vbx-i').count() == 0, 'voluntario no ve informes', p.inner_text('#main')[:200]); ev("CM.db.cfg.ctlVe=false"); rol('mostrador'); ir('inicio'); chk('Informes' not in p.inner_text('#nav'), 'mostrador no ve informes en el menú'); ir('informes'); chk(p.locator('.vbx-i').count() == 0, 'ni entrando por la dirección')
        chk(ev("CM.verificarAuditoria().ok"), 'auditoría íntegra'); chk(not er, 'sin errores', er); p.close()
print('FALLAS', fallas or 'ninguna')
