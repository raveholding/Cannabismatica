"""2027-01-02 · Velocidad: la nube baja igual y rápido aunque haya muchos registros, y no pierde lo que se carga mientras baja. Nube simulada, datos ficticios.
Uso: python3 t/e2e_velocidad_0102.py [factor] (RAIZ_ONG=carpeta, PAGINA=index.html, TOPE=segundos)"""
import http.server, os, socketserver, threading, sys, json, time
from playwright.sync_api import sync_playwright
F=float(sys.argv[1]) if len(sys.argv)>1 else 1;res=[]
def chk(c,m):res.append(bool(c));print(('ok    ' if c else 'FALLA ')+m)
os.chdir(os.environ.get('RAIZ_ONG') or os.path.dirname(os.path.dirname(os.path.abspath(__file__))));import re
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
srv=socketserver.ThreadingTCPServer(('127.0.0.1',0),Q);threading.Thread(target=srv.serve_forever,daemon=True).start()
PG=os.environ.get('PAGINA','index.html');INI=os.environ.get('INI','');NUBE=re.search(r'https://[a-z]+\.supabase\.co',open(PG.split('/')[-1] if False else PG,encoding='utf8').read());NUBE=NUBE.group(0) if NUBE else 'https://x.supabase.co';U='http://127.0.0.1:%d/%s'%(srv.server_address[1],PG+INI)
GEN=r'''F=>{const d=CM.db,R=[];let q=0;const add=(c,i,x)=>R.push({col:c,id:String(i),data:x,v:1,seq:++q,borrado:false});const cl=o=>JSON.parse(JSON.stringify(o));
 const multi=(c,n,pre)=>{const A=(d[c]||[]).filter(Boolean);if(!A.length)return;for(let i=0;i<n;i++){const o=cl(A[i%A.length]);if(o.eq==null)o.eq=1;o.id=pre+String(i+1).padStart(6,'0');if(o.ts){o.ts=new Date(Date.now()-(n-i)*6e5).toISOString()}add(c,o.id,o)}};
 const P=Object.keys(d.pacientes);for(let i=0;i<P.length;i++)add('pacientes',P[i],d.pacientes[P[i]]);for(let i=P.length;i<160*Math.min(F,3);i++){const o=cl(d.pacientes[P[i%P.length]]);o.dni='77'+String(100000000+i);o.leg='L-9'+String(i).padStart(4,'0');o.nombre='Paciente '+i;add('pacientes',o.dni,o)}
 (d.lotes||[]).forEach(o=>add('lotes',o.id,o));multi('movs',380*F,'MV-');multi('disp',1180*F,'D-');multi('aportes',700*F,'A-');
 for(let i=0;i<6236*F;i++)add('audit','AU-'+String(i+1).padStart(6,'0'),{id:'AU-'+String(i+1).padStart(6,'0'),ts:new Date(Date.now()-(6236*F-i)*3e5).toISOString(),user:'Prueba',rol:'admin',accion:'Dispensación registrada',detalle:'D-'+i+' '+'x'.repeat(120),prev:'a'.repeat(64),h:'b'.repeat(64),dv:1});
 ['rubros','irubros','insumos','org','seg','cultivos','cultReg','staff','tareas','planes','promos'].forEach(c=>(d[c]||[]).forEach(o=>o&&o.id!=null&&add(c,o.id,o)));
 const cfg=cl(d.cfg);['rol','operador','ejemplo','audAlt'].forEach(k=>delete cfg[k]);add('cfg','main',cfg);add('ong','main',d.ong);add('m_draft','main',d.menu.draft);add('m_pub','main',d.menu.pub);return [R,d.perms]}'''
LT="window.__lt=[];new PerformanceObserver(l=>l.getEntries().forEach(e=>__lt.push([Math.round(e.startTime),Math.round(e.duration)]))).observe({entryTypes:['longtask']});"
with sync_playwright() as pw:
    b=pw.chromium.launch(args=['--no-proxy-server']);c0=b.new_context();p=c0.new_page();c0.route(lambda u:not u.startswith('http://127.0.0.1'),lambda r:r.abort())
    p.route('**/js/config.js*',lambda r:r.fulfill(status=200,content_type='application/javascript',body="window.CM_CFG={url:'',key:'',inactividadMin:15};"))
    p.goto(U);p.wait_for_timeout(1500);R,PERM=p.evaluate(GEN,F);c0.close();print('registros',len(R),'MB',round(len(json.dumps(R))/1e6,1))
    cx=b.new_context(viewport={'width':1366,'height':850},service_workers='block');cx.add_init_script(LT);SUB=[];NET=[]
    H={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'*','Access-Control-Allow-Methods':'*'}
    def nube(r):
        u=r.request.url;NET.append(u.split('.co')[1][:60])
        if r.request.method=='OPTIONS':return r.fulfill(status=200,headers=H,body='')
        time.sleep(0.12);b='null'
        if '/token' in u:b=json.dumps({'access_token':'x','refresh_token':'y','expires_in':3600,'user':{'id':'u1'}})
        elif 'miembro_actual' in u:b=json.dumps({'nombre':'Prueba','correo':'a@a.com','rol':'admin','perms':PERM,'tenant':{'nombre':'ONG'}})
        elif 'equipo_num' in u:b='7'
        elif '/registros?' in u:
            s=int(u.split('seq=gt.')[1].split('&')[0]) if 'seq=gt.' in u else 0;b=json.dumps(R[s:s+1000]) if 'seq=gt.' in u else '[]'
        elif 'sync_push' in u:
            k=r.request.post_data_json['p_cambios'];SUB.extend(k);b=json.dumps([{'ok':True,'v':2} for _ in k])
        elif 'solicitudes_listar' in u:b='[]'
        elif 'bootstrap_estado' in u:b='true'
        elif 'pub_menu' in u:b='null'
        elif '/functions/' in u:b='{}'
        r.fulfill(status=200,content_type='application/json',body=b,headers=H)
    cx.route('**/*.supabase.co/**',nube);cx.route('**/js/config.js*',lambda r:r.fulfill(status=200,content_type='application/javascript',body="window.CM_CFG={url:'"+NUBE+"',key:'sb_publishable_x',inactividadMin:60};"))
    cx.route('https://fonts.*/**',lambda r:r.abort());p=cx.new_page();E=[];p.on('pageerror',lambda e:E.append(str(e)[:200]))
    p.goto(U);p.wait_for_timeout(1500)
    def espera():
        while not p.evaluate("!CM.nube.enCurso&&CM.nube.ultSync>0"):p.wait_for_timeout(40)
    t=time.time();p.evaluate("()=>{CM.nube.login('a@a.com','Clave12345').then(()=>{location.hash='#/inicio';CM.render()})}")
    # mientras baja: alguien registra auditoría (entra adelante de la lista) y carga un paciente
    hecho=0
    while not p.evaluate("CM.nube.ultSync>0"):
        if not hecho and p.evaluate("!CM.nube.anon&&CM.db.disp.length>50"):
            p.evaluate("()=>{CM.audit('Prueba durante la bajada','x');CM.audit('Prueba durante la bajada','y');CM.db.tareas.unshift({id:'T-PRUEBA',titulo:'durante',estado:'pend'});CM.save()}");hecho=1
        p.wait_for_timeout(15)
    espera();seg=time.time()-t;TOPE=float(os.environ.get('TOPE','0'))
    print(f'{len(R)} registros, al día en {seg:.1f} s');TOPE and chk(seg<TOPE,f'equipo nuevo al día en menos de {TOPE:.0f} s')
    chk(hecho==1,'se cargó algo mientras bajaba')
    for _ in range(40):
        if any(x['id']=='T-PRUEBA' for x in SUB) and sum(x['col']=='audit' for x in SUB)>=2:break
        p.wait_for_timeout(300)
    chk(sum(x['id']=='T-PRUEBA' for x in SUB)==1 and sum(x['col']=='audit' and 'durante la bajada' in json.dumps(x) for x in SUB)==2,'lo cargado mientras bajaba subió una sola vez y nada se pisó')
    otros=[x for x in SUB if x['id']!='T-PRUEBA' and x['col']!='audit'];chk(not otros,f'no volvió a subir nada de lo que ya estaba ({sorted(set(x["col"] for x in otros))})')
    dup=p.evaluate("()=>['audit','disp','aportes','movs','lotes','tareas'].filter(k=>new Set(CM.db[k].map(x=>x.id)).size!==CM.db[k].length)");chk(not dup,f'sin repetidos {dup}')
    cant=p.evaluate("()=>['audit','disp','aportes','movs'].map(k=>CM.db[k].length)");esp=[sum(r['col']==k for r in R) for k in ('audit','disp','aportes','movs')];chk(cant[1:]==esp[1:] and cant[0]==esp[0]+2,f'están todos: {cant}')
    mal=p.evaluate("R=>{const D=CM.db,X={};['lotes','movs','disp','aportes','audit','seg','rubros','irubros','insumos','org','cultivos','cultReg','staff','tareas','planes','promos'].forEach(k=>{X[k]={};(D[k]||[]).forEach(x=>X[k][x.id]=x)});X.pacientes=D.pacientes;const cn=o=>JSON.stringify(o,(k,v)=>v&&typeof v==='object'&&!Array.isArray(v)?Object.keys(v).sort().reduce((a,q)=>(a[q]=v[q],a),{}):v);return R.filter(r=>X[r.col]&&cn(X[r.col][r.id])!==cn(r.data)).map(r=>r.col+'|'+r.id).slice(0,5)}",R);chk(not mal,f'cada registro quedó igual al de la nube {mal}')
    p.evaluate("()=>CM.nube.salir('manual',true)");p.wait_for_timeout(2500);SUB.clear();p.goto('about:blank');p.goto(U);p.wait_for_timeout(1500)
    t=time.time();p.evaluate("()=>{CM.nube.login('a@a.com','Clave12345').then(()=>{location.hash='#/inicio';CM.render()})}");p.wait_for_timeout(300);espera()
    chk(p.evaluate("()=>CM.db.disp.length")==esp[1] and not [x for x in SUB if x['col'] in('disp','aportes','movs','pacientes')],f'al volver a entrar abre lo guardado ({time.time()-t:.1f} s) y no sube de nuevo')
    chk(p.evaluate("()=>CM.db.audit.filter(a=>a.accion==='Prueba durante la bajada').length")==2,'lo cargado quedó guardado en el equipo')
    chk(not E,'sin errores '+str(E[:2]));b.close()
print('TODO OK' if all(res) else 'CON FALLAS');sys.exit(not all(res))
