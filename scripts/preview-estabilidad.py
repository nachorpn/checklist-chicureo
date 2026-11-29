#!/usr/bin/env python3
"""Vista aislada de Gestark: sirve el shell y el Inicio de esta rama, no la base real."""
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit, parse_qs
from html import escape
import argparse, mimetypes, json, socket

ROOT = Path(__file__).resolve().parents[1]
REAL = {"gestark-app.html", "gestark-inicio.html", "gestark-gestiones-inicio.js",
        "gestark-sw.js", "icon-192.png", "icon-512.png", "apple-touch-icon.png",
        "icon-maskable-512.png", "aviso-transferencia-chicureo.jpg", "gestark-version.json"}
MODULES = {"checklist.html":"Checklist", "entregas-clientes.html":"Entregas clientes",
           "notas-transferencias.html":"Transferencias", "repositorio.html":"Repositorio",
           "contingencias.html":"Contingencias", "entregas-contingentes.html":"Contingencias",
           "directorio-clientes.html":"Directorio", "calendario.html":"Calendario",
           "admin.html":"Administración", "laboratorio.html":"Laboratorio",
           "traslados.html":"Traslados", "escaner.html":"Escáner",
           "gestark-gestiones/movil.html":"Gestiones Móvil",
           "gestark-gestiones/oficina.html":"Gestiones Oficina"}
CSP = ("default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; "
       "img-src 'self' data: blob:; connect-src 'self'; frame-src 'self'; "
       "worker-src 'self'; object-src 'none'; form-action 'none'; base-uri 'self'")
GUARD = """
<script>
document.addEventListener('click',e=>{
  const a=e.target.closest?.('a[href]');
  if(!a)return;
  const u=new URL(a.href,location.href);
  if(u.origin!==location.origin){e.preventDefault();e.stopImmediatePropagation();alert('En esta prueba no se abren servicios externos.');}
},true);
window.open=()=>{alert('Apertura externa desactivada en el entorno de prueba.');return null;};
</script>
"""
AUTH = """
(()=>{'use strict';
const p=Object.freeze({uid:'preview-only',provider:'firebase',username:'CIBC',
  name:'PRUEBA · sin datos reales',role:'admin'});
let current=null;
window.GestarkAuth={getUser:()=>current,logout:async()=>{current=null;document.documentElement.classList.remove('gestark-unlocked');document.dispatchEvent(new CustomEvent('gestark:sessionlost'));return true;}};
const start=()=>{current=p;document.documentElement.classList.add('gestark-unlocked');document.dispatchEvent(new CustomEvent('gestark:ready',{detail:p}));};
setTimeout(start, __DELAY__);
})();
"""
ALERTS = """
window.GestarkOperationalAlerts={init(){window.dispatchEvent(new Event('gestark:operational-summary'));},status:()=>({ready:true,pending:4})};
if(window.__gestarkPendingPushUser)window.GestarkOperationalAlerts.init();
"""
PUSH = """
window.GestarkPush={init(){if(document.getElementById('gs-push-action'))return;const b=document.createElement('button');b.id='gs-push-action';b.className='menu-row';b.textContent='Notificaciones (simuladas)';b.onclick=()=>alert('No se envían notificaciones en la prueba.');document.querySelector('#more-view .more-inner')?.append(b);}};
if(window.__gestarkPendingPushUser)window.GestarkPush.init();
"""
def mock_module(path, query):
    title = escape(MODULES[path])
    new = " Nueva gestión" if query.get("nueva") == ["1"] else ""
    return ('<!doctype html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'
            '<style>body{font:16px system-ui;background:#f3f7f5;color:#245840;margin:20px}a{color:#147755}'
            'section{padding:20px;background:white;border:1px solid #dbe6dc;border-radius:14px}h1{font-size:24px}</style>'
            '<body><section><h1>'+title+new+'</h1><p>Entorno de prueba. Esta sección representa solo la navegación; no usa datos reales.</p>'
            '<a href="/gestark-app.html#home" target="_top">Volver al Inicio</a></section>'
            '<script src="/gestark-auth.js"></script></body></html>')

def shell_markup(s):
    s=s.replace('<head>','<head>'+GUARD,1)
    s=s.replace('Sucursal Chicureo</div></div></div><div class="header-actions">',
                'PRUEBA · sin datos reales</div></div></div><div class="header-actions">',1)
    return s

class Handler(BaseHTTPRequestHandler):
    def reply(self, body, content_type, status=200):
        if isinstance(body,str): body=body.encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type",content_type)
        self.send_header("Content-Length",str(len(body)))
        self.send_header("Content-Security-Policy",CSP)
        self.send_header("Cache-Control","no-store")
        self.send_header("X-Content-Type-Options","nosniff")
        self.send_header("Referrer-Policy","no-referrer")
        self.end_headers()
        self.wfile.write(body)
    def do_GET(self):
        u=urlsplit(self.path); p=u.path.lstrip("/"); q=parse_qs(u.query)
        if p in ("","index.html"):
            self.reply('<!doctype html><meta charset="utf-8"><script>location.replace("/gestark-app.html#home")</script><a href="/gestark-app.html#home">Abrir prueba</a>',"text/html; charset=utf-8");return
        if p=="gestark-auth.js":
            self.reply(AUTH.replace("__DELAY__",str(self.server.auth_delay)),"text/javascript; charset=utf-8");return
        if p=="gestark-operational-alerts.js":
            self.reply(ALERTS,"text/javascript; charset=utf-8");return
        if p=="gestark-push.js":
            self.reply(PUSH,"text/javascript; charset=utf-8");return
        if p in MODULES:
            self.reply(mock_module(p,q),"text/html; charset=utf-8");return
        if p not in REAL:
            # No se expone el repositorio ni la configuración Firebase.
            self.reply("No disponible en esta prueba","text/plain; charset=utf-8",404);return
        file=ROOT/p
        if not file.is_file():
            self.reply("Falta el archivo de la rama","text/plain; charset=utf-8",404);return
        if p=="gestark-app.html":
            self.reply(shell_markup(file.read_text(encoding="utf-8")),"text/html; charset=utf-8");return
        if p=="gestark-inicio.html":
            s=file.read_text(encoding="utf-8").replace("<head>","<head>"+GUARD,1)
            # Permite ver el diálogo de cobranza, pero no compartir realmente.
            s=s.replace("if(imageFile && typeof navigator.share","if(false && imageFile && typeof navigator.share")
            self.reply(s,"text/html; charset=utf-8");return
        kind=mimetypes.guess_type(p)[0] or "application/octet-stream"
        if p.endswith(".js"):kind="text/javascript; charset=utf-8"
        self.reply(file.read_bytes(),kind)
    def do_POST(self): self.reply("Solo lectura de archivos de prueba","text/plain",405)

def main():
    a=argparse.ArgumentParser(description=__doc__)
    a.add_argument("--lan",action="store_true",help="Permitir pruebas desde un teléfono en la misma red de confianza")
    a.add_argument("--port",type=int,default=8765)
    a.add_argument("--auth-delay",type=int,default=0,choices=[0,350,1500,5000])
    opts=a.parse_args()
    if not (ROOT/"gestark-inicio.html").exists():a.error("Ejecuta desde la rama refactor-estabilidad.")
    bind="0.0.0.0" if opts.lan else "127.0.0.1"
    with ThreadingHTTPServer((bind,opts.port),Handler) as s:
        s.auth_delay=opts.auth_delay
        print(f"Gestark PRUEBA (sin Firebase): http://localhost:{opts.port}/",flush=True)
        if opts.lan:
            try:
                with socket.socket(socket.AF_INET,socket.SOCK_DGRAM) as probe:
                    probe.connect(("192.0.2.1",9));ip=probe.getsockname()[0]
                print(f"Desde el teléfono, misma Wi-Fi: http://{ip}:{opts.port}/",flush=True)
            except OSError: print("Busca la IP local del Mac y agrega el puerto indicado.",flush=True)
            print("Usa solo una red de confianza. Ctrl+C detiene el servidor.",flush=True)
        try:s.serve_forever()
        except KeyboardInterrupt:pass

if __name__=="__main__":main()
