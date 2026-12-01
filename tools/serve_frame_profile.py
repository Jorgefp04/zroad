"""Servidor local del banco AR-05; conserva las muestras enviadas por la página."""
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import json
import os

ROOT = Path(__file__).resolve().parents[1]


class Handler(SimpleHTTPRequestHandler):
    def do_POST(self):
        if self.path != '/ar-05-results':
            self.send_error(404)
            return
        length = int(self.headers.get('Content-Length', 0))
        if not 0 < length < 2_000_000:
            self.send_error(400)
            return
        try:
            data = json.loads(self.rfile.read(length))
            profile = data['profile']
            if profile not in ('desktop', 'mobile-emulation') or len(data['samples']) != 1080:
                raise ValueError('Perfil o muestras no válidos')
            if data['error'] or not data['countsValid']:
                raise ValueError('Escenario no válido')
        except (KeyError, ValueError):
            self.send_error(400)
            return
        destination = ROOT / 'docs' / f'ar-05-{profile}.json'
        destination.write_text(json.dumps(data, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
        self.send_response(200)
        self.end_headers()
        self.wfile.write(b'OK')


if __name__ == '__main__':
    os.chdir(ROOT)
    print('AR-05: http://127.0.0.1:8021/tests/frame-profile.html', flush=True)
    ThreadingHTTPServer(('127.0.0.1', 8021), Handler).serve_forever()
