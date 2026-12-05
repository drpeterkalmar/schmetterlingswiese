# Lokaler Test-Server für die Tal-Läufe (W2): mehrfädig, große Warteschlange (viele parallele Modul-Anfragen), nur
# 127.0.0.1. Start (Hintergrund, mit Zeitlimit): exec timeout 3000 python3 tal/tools/serve_tal.py 8792
import http.server, os, sys
os.chdir(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))

class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')
        super().end_headers()

class S(http.server.ThreadingHTTPServer):
    request_queue_size = 128
    daemon_threads = True

S(('127.0.0.1', int(sys.argv[1]) if len(sys.argv) > 1 else 8792), Quiet).serve_forever()
