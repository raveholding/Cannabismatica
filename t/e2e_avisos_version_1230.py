"""2026-12-30 · Avisos al entrar, notificación por service worker (celular) y versión nueva. Datos ficticios."""
import http.server, os, re, socketserver, threading, sys
from playwright.sync_api import sync_playwright
os.chdir(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); nueva = [False]
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
    def do_GET(self):
        if nueva[0] and 'index.html' in self.path:
            t = re.sub(r'app\.min\.js\?v=[a-f0-9]+', 'app.min.js?v=abc123', open('index.html', encoding='utf-8').read()).encode(); self.send_response(200); self.send_header('content-type', 'text/html'); self.end_headers(); self.wfile.write(t); return
        super().do_GET()
srv = socketserver.ThreadingTCPServer(('127.0.0.1', 0), Q); threading.Thread(target=srv.serve_forever, daemon=True).start()
O = 'http://127.0.0.1:%d' % srv.server_address[1]; U = O + '/index.html'; fallas = []
def chk(c, n, x=''): print(('ok    ' if c else 'FALLA ') + n, '' if c else x); c or fallas.append(n)
with sync_playwright() as pw:
    b = pw.chromium.launch(); cx = b.new_context(viewport={'width': 400, 'height': 820}); cx.grant_permissions(['notifications'], origin=O); p = cx.new_page(); errs = []; p.on('pageerror', lambda e: errs.append(str(e))); ev = p.evaluate
    cx.route('**/js/config.js*', lambda r: r.fulfill(status=200, content_type='application/javascript', body="window.CM_CFG={url:'',key:'',inactividadMin:15};"))
    p.goto(U); p.wait_for_timeout(700)
    ev("navigator.serviceWorker.register('sw.js',{scope:'./'}).then(()=>navigator.serviceWorker.ready).then(()=>1)"); p.wait_for_timeout(300)
    ev("(()=>{const u=CM.db.users[0];u.activo=true;u.rol='admin';CM.ses.set(u.id);CM.db.cfg.rol='admin';localStorage.removeItem('cm.vb.avisos.vistos');CM.db.menu.hcs=[1,2].map(i=>({id:'HC-'+i,estado:'pendiente',nombre:'Ficticio '+i,leg:'L'+i,ts:'2026-12-30T12:00:00'}));CM.nube.ses={me:{}};location.hash='#/inicio'})()"); p.wait_for_timeout(2600)
    chk('2 solicitudes para atender' in p.inner_text('body'), 'al entrar avisa lo que llegó con el sistema cerrado'); bb = p.locator('.vb-nt').first.bounding_box(); chk(p.locator('.vb-nt').count() == 1 and bb['width'] > 300 and bb['height'] < 160, 'con un solo cartel, bien visible', bb)
    ev("window.Notification=class{constructor(){throw new TypeError('Illegal constructor')}static get permission(){return 'granted'}static requestPermission(){return Promise.resolve('granted')}};ServiceWorkerRegistration.prototype.showNotification=function(t,o){(window.__n=window.__n||[]).push(t);return Promise.resolve()};0")
    ev("CM.db.menu.hcs.push({id:'HC-9',estado:'pendiente',nombre:'Ficticio Nueve',leg:'L9',ts:'2026-12-30T12:00:00'});0"); p.wait_for_timeout(2600)
    n = ev("window.__n||[]"); chk(any('Ficticio Nueve' in x for x in n), 'como en el celular: la notificación sale por el service worker', n)
    p.screenshot(path='/tmp/lt/aviso.png'); nueva[0] = True; ev("CM.mirarVersion()"); p.wait_for_timeout(900); chk(p.locator('#vbAct').count() == 1, 'versión nueva con alguien trabajando: avisa, no recarga'); p.screenshot(path='/tmp/lt/version.png')
    ev("CM.ses.clear();CM.nube.ses=null;document.getElementById('vbAct').remove();window.__viva=1;location.hash='#/m'"); p.wait_for_timeout(500)
    try: ev("CM.mirarVersion()")
    except Exception: pass
    p.wait_for_timeout(1500); chk(ev("window.__viva") is None, 'sin sesión: se actualiza sola'); chk(not errs, 'sin errores', errs[:3]); b.close()
print('FALLAS', fallas) if fallas else print('TODO OK'); sys.exit(bool(fallas))
