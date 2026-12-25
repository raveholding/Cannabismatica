"""2026-12-25 · El cartel «Algunos cambios no se guardaron en la nube» ya no se repite (nube SIMULADA, datos ficticios).
Uso: python3 t/e2e_nube_permisos_1225.py   (PAGINA, RAIZ_ONG, INI como en las demás; VIEJO=1 sólo cuenta cuántas veces sale)"""
import http.server, json, os, re, socketserver, threading, urllib.parse
from playwright.sync_api import sync_playwright
os.chdir(os.environ.get('RAIZ_ONG') or os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = socketserver.ThreadingTCPServer(('127.0.0.1', 0), Q); threading.Thread(target=srv.serve_forever, daemon=True).start()
U = 'http://127.0.0.1:%d/%s' % (srv.server_address[1], os.environ.get('PAGINA', 'index.html')); fallas = []
def chk(c, n, x=''):
    print(('ok    ' if c else 'FALLA ') + n, '' if c else x); c or fallas.append(n)
PERMS = {'operador': {'caja': '', 'menu': '', 'ajustes': '', 'pacientes': 'oper', 'dispensaciones': 'oper', 'reprocann': 'oper'}, 'supervisor': {'menu': 'admin', 'ajustes': 'ver', 'pacientes': 'edit', 'dispensaciones': 'edit', 'trazabilidad': 'edit'}}
DB = {}; seq = [0]; rol = ['operador']; env = []
def pone(col, id, data): seq[0] += 1; DB[(col, id)] = {'col': col, 'id': id, 'data': data, 'v': DB.get((col, id), {}).get('v', 0) + 1, 'seq': seq[0], 'borrado': False}
def lee(r): return not (r['col'] == 'm_draft' and rol[0] == 'operador')
def nube(rt):
    q = rt.request; u = q.url; J = lambda o, s=200: rt.fulfill(status=s, headers={'access-control-allow-origin': '*', 'access-control-allow-headers': '*, authorization, apikey, content-type, x-client-info, prefer, accept-profile, content-profile', 'access-control-allow-methods': '*', 'content-type': 'application/json'}, body=json.dumps(o))
    if q.method == 'OPTIONS': return J({})
    if 'rpc/miembro_actual' in u: return J({'nombre': 'Persona prueba', 'correo': 'p@x.com', 'rol': rol[0], 'perms': PERMS, 'tenant': {'nombre': 'ONG prueba'}})
    if 'rpc/sync_push' in u:
        out = []
        for c in json.loads(q.post_data)['p_cambios']:
            env.append((c['col'], c['id'])); P = PERMS[rol[0]]
            if c['col'] in ('m_draft', 'm_pub') and P.get('menu') not in ('oper', 'edit', 'admin') or c['col'] == 'cfg': out.append({'col': c['col'], 'id': c['id'], 'ok': False, 'err': 'sin_permiso'}); continue
            if c['col'] == 'movs' and c['data']['cant'] < -100: out.append({'col': 'movs', 'id': c['id'], 'ok': False, 'err': 'stock_negativo'}); continue
            pone(c['col'], c['id'], c.get('data')); out.append({'col': c['col'], 'id': c['id'], 'ok': True, 'v': DB[(c['col'], c['id'])]['v']})
        return J(out)
    if 'rpc/' in u: return J([])
    if '/registros' in u:
        g = urllib.parse.parse_qs(urllib.parse.urlparse(u).query)
        if 'id' in g: r = DB.get((g['col'][0][3:], g['id'][0][3:])); return J([r] if r and lee(r) else [])
        d = int(g['seq'][0][3:]); return J(sorted([r for r in DB.values() if r['seq'] > d and lee(r)], key=lambda r: r['seq'])[:1000])
    return J([])
with sync_playwright() as pw:
    b = pw.chromium.launch(); p = b.new_context(bypass_csp=True, viewport={'width': 1280, 'height': 850}).new_page(); errs = []; p.on('pageerror', lambda e: errs.append(str(e)))
    p.route('**/js/config.js*', lambda r: r.fulfill(status=200, content_type='application/javascript', body="window.CM_CFG={url:'https://prueba.supabase.co',key:'sb_publishable_x',inactividadMin:15};"))
    p.route(re.compile(r'supabase\.co'), nube)
    p.goto(U + os.environ.get('INI', '')); p.wait_for_timeout(1500); ev = p.evaluate
    ev("""(()=>{window.__t=[];const t0=CM.toast;CM.toast=function(m){window.__t.push(m);return t0.apply(this,arguments)};})()""")
    pub = ev("JSON.parse(JSON.stringify(CM.db.menu.pub))"); borr = dict(pub, marca_prueba='BORRADOR REAL'); cfg = ev("(()=>{const c=JSON.parse(JSON.stringify(CM.db.cfg));['rol','operador','ejemplo','audAlt'].forEach(k=>delete c[k]);return c})()"); ong = ev("CM.db.ong")
    pone('m_pub', 'main', pub); pone('m_draft', 'main', borr); pone('cfg', 'main', cfg); pone('ong', 'main', ong)
    ev("(()=>{const N=CM.nube;N.dbVacia();CM.db._s.eq=1;N.anon=false;N.ses={access:'a',token:'a',at:'a',refresh:'r',rt:'r',exp:Date.now()+36e5,uid:'u',me:null};})()")
    sinc = lambda n=1: [(ev("CM.nube.sincronizar()"), p.wait_for_timeout(120)) for _ in range(n)]
    cart = lambda: ev("window.__t.filter(x=>/no se guard/i.test(x)).length"); rech = lambda: ev("CM.db.audit.filter(a=>/^Cambios rechazados/.test(a.accion)).map(a=>a.detalle)")
    sinc(6); print('      ' + str(ev("[CM.nube.err,CM.nube.online,CM.db.cfg.rol]")), 'carteles:', cart(), 'intentos de borrador:', env.count(('m_draft', 'main')))
    if os.environ.get('VIEJO'): raise SystemExit
    chk(ev("CM.nube.online===true&&!CM.nube.err"), 'sincroniza'); chk(cart() == 0 and not rech(), 'voluntario: 6 sincronizaciones sin cartel', rech()); chk(env.count(('m_draft', 'main')) == 0, 'no intenta subir el borrador del menú')
    ev("CM.addMov('LT-Z','ingreso',5,'','prueba');CM.save()"); sinc(1); chk(any(k[0] == 'movs' for k in DB), 'lo que sí puede guardar, se guarda')
    ev("CM.addMov('LT-Z','ajuste',-500,'','prueba')"); sinc(3); r = rech(); chk(cart() == 1 and len(r) == 1 and 'movimiento de stock' in r[0] and 'stock_negativo' in r[0], 'un rechazo verdadero avisa una sola vez y dice cuál fue', [cart(), r])
    rol[0] = 'supervisor'; ev("CM.nube._meTs=0"); sinc(2); chk(ev("CM.db.menu.draft.marca_prueba") == 'BORRADOR REAL', 'si le dan permiso, recibe el borrador verdadero'); chk(DB[('m_draft', 'main')]['data'].get('marca_prueba') == 'BORRADOR REAL', 'y no pisa el del servidor')
    ev("CM.db.menu.draft.marca_prueba='EDITADO'"); sinc(1); chk(DB[('m_draft', 'main')]['data']['marca_prueba'] == 'EDITADO', 'con permiso, sus cambios del menú se guardan')
    ev("CM.db.cfg.inventada=1"); sinc(3); chk(cart() == 1 and ev("CM.db.cfg.inventada") in (1, None), 'configuración sin permiso: queda la del servidor, sin cartel'); chk(DB[('cfg', 'main')]['data'].get('inventada') is None, 'la configuración del servidor no cambia')
    chk(ev("CM.verificarAuditoria().ok"), 'auditoría íntegra'); chk(not errs, 'sin errores', errs[:3]); b.close()
print('FALLAS', fallas) if fallas else print('TODO OK')
