
from http.server import BaseHTTPRequestHandler, HTTPServer
from pathlib import Path
import os
import secrets

ROOT = Path(r"D:\Fatoni\ai-integrator-v3.2-multi-provider")
TOKEN = os.environ["TRANSFER_TOKEN"]

FILES = {
    "env": ".env",
    "root-ca": "certs/kaspersky-root-ca.crt",
    "chain-ca": "certs/kaspersky-chain-ca.crt",
    "flows": "node-red/data/flows.json",
    "flows-cred": "node-red/data/flows_cred.json",
    "runtime": "node-red/data/.config.runtime.json",
}

class Handler(BaseHTTPRequestHandler):
    def do_GET(self):
        if not secrets.compare_digest(
            self.headers.get("Authorization", ""),
            f"Bearer {TOKEN}"
        ):
            self.send_error(401)
            return

        file_id = self.path.removeprefix("/download/")
        relative = FILES.get(file_id)

        if not relative:
            self.send_error(404)
            return

        path = (ROOT / relative).resolve()

        if not path.is_relative_to(ROOT) or not path.is_file():
            self.send_error(404)
            return

        data = path.read_bytes()

        self.send_response(200)
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

server = HTTPServer(("0.0.0.0", 8000), Handler)
print("Transfer server running on port 8000")
server.serve_forever()
