#!/bin/zsh
set -eu
cd "${0:A:h}/.."
root="$PWD/dist"
if [[ ! -f "$root/index.html" && -f "$PWD/../verify/dist/index.html" ]]; then
  root="$PWD/../verify/dist"
fi
if [[ ! -f "$root/index.html" ]]; then
  echo 'Primero genera la aplicación con npm run build:web'
  exit 1
fi
python3 - "$root" "${LECTOR_PORT:-4196}" <<'PY'
import os, re, sys
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlsplit
root = os.path.abspath(sys.argv[1])
port = int(sys.argv[2])
class Preview(SimpleHTTPRequestHandler):
    def __init__(self,*args,**kwargs):
        super().__init__(*args,directory=root,**kwargs)
    def send_head(self):
        path = urlsplit(self.path).path
        self.remaining = None
        # Mobile browsers probe byte ranges before allowing video playback and seeking.
        local = self.translate_path(path)
        if path.endswith('.mp4') and os.path.isfile(local):
            size = os.path.getsize(local)
            part = re.fullmatch(r'bytes=(\d{0,18})-(\d{0,18})', self.headers.get('Range',''))
            if part and any(part.groups()):
                left, right = part.groups()
                start = int(left) if left else max(0, size-int(right))
                end = min(size-1,int(right)) if left and right else size-1
                if start > end:
                    self.send_response(416)
                    self.send_header('Content-Range',f'bytes */{size}')
                    self.end_headers()
                    return None
                stream = open(local,'rb')
                stream.seek(start)
                self.remaining = end-start+1
                self.send_response(206)
                self.send_header('Content-Type','video/mp4')
                self.send_header('Content-Range',f'bytes {start}-{end}/{size}')
                self.send_header('Content-Length',str(self.remaining))
                self.end_headers()
                return stream
        if not os.path.splitext(path)[1] and not os.path.isfile(self.translate_path(path)):
            self.path='/index.html'
        return super().send_head()
    def copyfile(self, source, outputfile):
        if self.remaining is None:
            return super().copyfile(source, outputfile)
        while self.remaining:
            chunk = source.read(min(65536,self.remaining))
            if not chunk:
                break
            outputfile.write(chunk)
            self.remaining -= len(chunk)
    def end_headers(self):
        if urlsplit(self.path).path.endswith('.mp4'):
            self.send_header('Accept-Ranges','bytes')
        self.send_header('Cache-Control','no-store')
        super().end_headers()
    def log_message(self,*args):
        pass
print(f'Abre http://localhost:{port}/welcome en tu navegador. Para detener la vista previa pulsa Control+C.',flush=True)
ThreadingHTTPServer(('127.0.0.1',port),Preview).serve_forever()
PY
