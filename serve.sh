#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
START_PORT="${PORT:-8788}"

exec python3 - "$ROOT" "$START_PORT" <<'PY'
import functools
import http.server
import os
import socket
import socketserver
import sys

root = sys.argv[1]
start_port = int(sys.argv[2])

class MastercraftHandler(http.server.SimpleHTTPRequestHandler):
    extensions_map = {
        **http.server.SimpleHTTPRequestHandler.extensions_map,
        '.js': 'application/javascript; charset=utf-8',
        '.mjs': 'application/javascript; charset=utf-8',
        '.css': 'text/css; charset=utf-8',
        '.html': 'text/html; charset=utf-8',
        '.json': 'application/json; charset=utf-8',
        '.md': 'text/plain; charset=utf-8',
        '.tsv': 'text/tab-separated-values; charset=utf-8',
        '.svg': 'image/svg+xml',
        '.png': 'image/png',
        '.jpg': 'image/jpeg',
        '.jpeg': 'image/jpeg',
        '.webp': 'image/webp',
        '.splat': 'application/octet-stream',
        '.wasm': 'application/wasm',
    }

    def end_headers(self):
        self.send_header('Cache-Control', 'no-cache')
        super().end_headers()

    def log_message(self, fmt, *args):
        sys.stderr.write(f"[x28-gallery] {self.address_string()} - {fmt % args}\n")

class ReuseTCPServer(http.server.ThreadingHTTPServer):
    allow_reuse_address = True
    daemon_threads = True

def find_server(port_start):
    for port in range(port_start, port_start + 32):
        try:
            handler = functools.partial(MastercraftHandler, directory=root)
            return ReuseTCPServer(('127.0.0.1', port), handler), port
        except OSError:
            continue
    handler = functools.partial(MastercraftHandler, directory=root)
    srv = ReuseTCPServer(('127.0.0.1', 0), handler)
    return srv, srv.server_address[1]

os.chdir(root)
server, port = find_server(start_port)
url = f"http://127.0.0.1:{port}/"
print(f"\n  X28 Mastercraft Unified Local Gallery", flush=True)
print(f"  Root : {root}", flush=True)
print(f"  URL  : {url}", flush=True)
print(f"  Stop : Ctrl+C\n", flush=True)
try:
    server.serve_forever()
except KeyboardInterrupt:
    print("\n  Gallery server stopped.", flush=True)
finally:
    server.server_close()
PY
