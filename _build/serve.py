"""Local preview: python3 _build/serve.py [port]. Like http.server, plus byte ranges: Safari and iPhones play video only with them."""
import os, re, sys
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

class H(SimpleHTTPRequestHandler):
    left = None
    def end_headers(self):
        self.send_header("Accept-Ranges", "bytes"); self.send_header("Cache-Control", "no-cache"); super().end_headers()
    def send_head(self):
        self.left = None
        m, path = re.fullmatch(r"bytes=(\d*)-(\d*)", self.headers.get("Range", "")), self.translate_path(self.path)
        if not m or not any(m.groups()) or not os.path.isfile(path): return super().send_head()
        size, (a, b) = os.path.getsize(path), m.groups()
        start = int(a) if a else max(0, size - int(b))
        end = min(int(b), size - 1) if a and b else size - 1
        if start > end: self.send_error(416); return None
        f = open(path, "rb"); f.seek(start); self.left = end - start + 1
        self.send_response(206); self.send_header("Content-Type", self.guess_type(path)); self.send_header("Content-Range", f"bytes {start}-{end}/{size}")
        self.send_header("Content-Length", str(self.left)); self.end_headers(); return f
    def copyfile(self, src, out):
        try:
            if self.left is None: return super().copyfile(src, out)
            while self.left > 0 and (d := src.read(min(65536, self.left))): out.write(d); self.left -= len(d)
        except (BrokenPipeError, ConnectionResetError): pass
    def log_message(self, *a): pass

root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ThreadingHTTPServer(("", int(sys.argv[1]) if len(sys.argv) > 1 else 4173), partial(H, directory=root)).serve_forever()
