#!/usr/bin/env python3
"""Sistema VB para ONG · arma la copia de otra organización a partir de este mismo sistema (2026-12-13).

Un solo sistema para todas las ONG de cannabis medicinal de Vincular Business: el código es el de acá
(Cannabismática); cada organización sólo cambia su marca, su nube y sus datos.

    python3 tools/build_cliente.py clientes/medicinal-terps.json

Cuidado con los datos (nunca se mezclan):
  · Cada copia guarda todo en el navegador con su propio prefijo (localStorage, sessionStorage e IndexedDB),
    aunque esté en el mismo sitio (raveholding.github.io) que otra organización.
  · Su service worker usa su propio nombre de caché y sólo borra las copias suyas.
  · Su nube es la de la organización (URL, clave publicable y esquema propio). Nunca la de otra.
  · No se copian datos de nadie: la copia arranca con los datos de ejemplo, con la marca de la organización.
"""
import json, os, re, shutil, subprocess, sys

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def leer(p):
    with open(p, encoding='utf-8') as f:
        return f.read()


def escribir(p, s):
    os.makedirs(os.path.dirname(p), exist_ok=True)
    with open(p, 'w', encoding='utf-8') as f:
        f.write(s)


def main(cfg_path):
    C = json.loads(leer(cfg_path))
    dst = os.path.abspath(os.path.join(os.path.dirname(cfg_path), C['destino']))
    subprocess.run([sys.executable, os.path.join(RAIZ, 'tools', 'build.py')], check=True, cwd=RAIZ)
    if os.path.isdir(dst):
        for n in os.listdir(dst):  # sólo lo que arma este script; nada de la organización vive acá
            p = os.path.join(dst, n)
            shutil.rmtree(p) if os.path.isdir(p) else os.remove(p)
    os.makedirs(dst, exist_ok=True)

    # 1) archivos del sistema
    for n in ['index.html', 'privacidad.html', 'manifest.webmanifest', 'sw.js']:
        shutil.copy(os.path.join(RAIZ, n), os.path.join(dst, n))
    # identidad propia de la app instalada: dos sistemas con el mismo id se pisan en el celular (30/12/2026)
    man = os.path.join(dst, 'manifest.webmanifest')
    t, k = re.subn(r'&de=[a-z0-9-]+', '&de=' + os.path.splitext(os.path.basename(cfg_path))[0], leer(man))
    if k != 1:
        raise SystemExit('El manifest no trae identidad propia (id con &de=…)')
    escribir(man, t)
    for d in ['js', 'css', 'assets', 'descargas']:
        os.makedirs(os.path.join(dst, d), exist_ok=True)
    idx = leer(os.path.join(dst, 'index.html'))
    for ref in re.findall(r'(?:src|href)="((?:js|css|assets)/[^"?#]+)', idx):
        o = os.path.join(RAIZ, ref)
        if os.path.isfile(o):
            os.makedirs(os.path.dirname(os.path.join(dst, ref)), exist_ok=True)
            shutil.copy(o, os.path.join(dst, ref))
    for n in os.listdir(os.path.join(RAIZ, 'assets')):
        shutil.copy(os.path.join(RAIZ, 'assets', n), os.path.join(dst, 'assets', n))
    for n in os.listdir(os.path.join(RAIZ, 'descargas')):
        shutil.copy(os.path.join(RAIZ, 'descargas', n), os.path.join(dst, 'descargas', n))
    # js que se cargan desde otros js (no figuran en index.html)
    for n in os.listdir(os.path.join(RAIZ, 'js')):
        if n.endswith('.js') and not os.path.exists(os.path.join(dst, 'js', n)) and n in ('pre.js', 'config.js'):
            shutil.copy(os.path.join(RAIZ, 'js', n), os.path.join(dst, 'js', n))

    # 2) marca: logo e íconos de la organización
    for k, v in C.get('imagenes', {}).items():
        shutil.copy(os.path.join(os.path.dirname(cfg_path), v), os.path.join(dst, 'assets', k))

    # 3) textos y colores
    REEMPLAZOS = [(a, b) for a, b in C.get('textos', [])]
    COLORES = [(a.lower(), b) for a, b in C.get('colores', [])]

    def marcar(s):
        for a, b in REEMPLAZOS:
            s = s.replace(a, b)
        for a, b in COLORES:
            s = re.sub(re.escape(a), b, s, flags=re.I)
        return s

    for base, _, fs in os.walk(dst):
        for n in fs:
            if n.endswith(('.js', '.css', '.html', '.webmanifest')):
                p = os.path.join(base, n)
                escribir(p, marcar(leer(p)))

    # 4) nube propia (o modo local si todavía no tiene) y CSP
    nube = C.get('nube', {})
    escribir(os.path.join(dst, 'js', 'config.js'),
             '/* Configuración pública de la nube de ' + C['nombre'] + '. Sólo URL, clave PUBLICABLE y esquema. */\n'
             'window.CM_CFG = ' + json.dumps({'url': nube.get('url', ''), 'key': nube.get('key', ''), 'schema': nube.get('schema', ''),
                                             'inactividadMin': 15}, ensure_ascii=False) + ';\n')
    idx = leer(os.path.join(dst, 'index.html'))
    idx = idx.replace('https://ouvfubqmrixdbgjhzhiu.supabase.co', nube.get('url') or 'https://localhost.invalid')

    # 5) guardado en el navegador separado por organización (va primero que todo)
    pref = C['prefijo']
    aisla = ('/* ' + C['nombre'] + ': todo lo que se guarda en el navegador lleva su propio prefijo, '
             'para no mezclarse nunca con otra organización del mismo sitio. */\n'
             '(function(g){"use strict";var P=' + json.dumps(pref) + ';\n'
             'function envolver(st){if(!st)return;var o=Object.getPrototypeOf(st),gi=o.getItem,si=o.setItem,ri=o.removeItem,ky=o.key;\n'
             ' o.getItem=function(k){return gi.call(this,P+k)};o.setItem=function(k,v){return si.call(this,P+k,v)};o.removeItem=function(k){return ri.call(this,P+k)};\n'
             ' o.clear=function(){var b=[];for(var i=0;i<this.length;i++){var k=ky.call(this,i);if(k&&k.indexOf(P)===0)b.push(k)}b.forEach(function(k){ri.call(this,k)},this)};\n'
             ' o.key=function(i){var b=[];for(var j=0;j<this.length;j++){var k=ky.call(this,j);if(k&&k.indexOf(P)===0)b.push(k.slice(P.length))}return b[i]==null?null:b[i]}}\n'
             'try{envolver(g.localStorage)}catch(e){}\n'
             'try{var I=g.indexedDB;if(I){var op=I.open.bind(I),de=I.deleteDatabase.bind(I);I.open=function(n,v){return v===undefined?op(P+n):op(P+n,v)};I.deleteDatabase=function(n){return de(P+n)}}}catch(e){}\n'
             'g.VB_CLIENTE=' + json.dumps({'id': C['id'], 'nombre': C['nombre'], 'prefijo': pref}, ensure_ascii=False) + ';})(window);\n')
    escribir(os.path.join(dst, 'js', 'cliente.js'), aisla)
    idx = re.sub(r'(<script src="js/config\.js)', '<script src="js/cliente.js?v=' + C['id'] + '1"></script>\n\\1', idx, count=1)
    if C.get('css'):
        escribir(os.path.join(dst, 'css', 'cliente.css'), '/* Marca de ' + C['nombre'] + ' */\n' + C['css'] + '\n')
        idx = idx.replace('</head>', '<link rel="stylesheet" href="css/cliente.css?v=' + C['id'] + '1">\n</head>', 1)
    # frente propio (opcional): la organización tiene su propio sitio público y el menú público del sistema lleva ahí
    if C.get('frente_js'):
        escribir(os.path.join(dst, 'js', 'frente.js'), C['frente_js'])
        idx = idx.replace('<script src="js/cliente.js', '<script src="js/frente.js?v=1"></script>\n<script src="js/cliente.js', 1)
    # huella propia de cada archivo de esta copia (config, pre, cliente…): así nunca queda una versión vieja en caché
    import hashlib
    def _huella(m):
        f = os.path.join(dst, m.group(2))
        return m.group(1) + m.group(2) + ('?v=' + hashlib.sha256(open(f, 'rb').read()).hexdigest()[:10] if os.path.exists(f) else m.group(3))
    idx = re.sub(r'((?:src|href)=")((?:js|css)/[^"?#]+)(\?v=[^"]*)', _huella, idx)
    escribir(os.path.join(dst, 'index.html'), idx)

    # 6) service worker con caché propia
    sw = leer(os.path.join(dst, 'sw.js'))
    sw = re.sub(r"var CACHE = 'vbong-v(\d+)';", lambda m: "var CACHE = '" + C['id'] + "-v" + str(int(m.group(1)) + int(C.get('sw_suma', 0))) + "';", sw)
    escribir(os.path.join(dst, 'sw.js'), sw)

    # controles: no puede quedar nada de la otra organización
    malos = []
    for base, _, fs in os.walk(dst):
        for n in fs:
            if n.endswith(('.js', '.css', '.html', '.webmanifest')):
                t = leer(os.path.join(base, n))
                for x in C.get('prohibidos', []):
                    if x in t:
                        malos.append((n, x))
    if malos:
        raise SystemExit('Quedan textos de otra organización: ' + repr(malos[:12]))
    print('Copia de', C['nombre'], 'lista en', dst)


if __name__ == '__main__':
    main(sys.argv[1] if len(sys.argv) > 1 else os.path.join(RAIZ, 'clientes', 'medicinal-terps.json'))
