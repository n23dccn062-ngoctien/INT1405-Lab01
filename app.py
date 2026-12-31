import json
import re
import time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Lock

PUBLIC = Path(__file__).parent / "public"
FILES = {
    "/": ("index.html", "text/html"),
    "/style.css": ("style.css", "text/css"),
    "/app.js": ("app.js", "text/javascript"),
}
EMAIL = re.compile(r"[^.\s@\ufeff]+(?:\.[^.\s@\ufeff]+)*@[^.\s@\ufeff]+(?:\.[^.\s@\ufeff]+)+")
DELAYS = (0, 100, 600, 1000, 2000)


class RegistrationServer(ThreadingHTTPServer):
    def __init__(self, port=3000):
        super().__init__(("127.0.0.1", port), Handler)
        self.emails = set()
        self.lock = Lock()


class Handler(BaseHTTPRequestHandler):
    def respond(self, status, body, mime):
        self.send_response(status)
        self.send_header("Content-Type", mime + "; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def message(self, status, text):
        body = json.dumps({"message": text}, ensure_ascii=False).encode()
        self.respond(status, body, "application/json")

    def do_GET(self):
        if self.path not in FILES:
            return self.message(404, "Sai đường dẫn.")
        filename, mime = FILES[self.path]
        self.respond(200, (PUBLIC / filename).read_bytes(), mime)

    def do_POST(self):
        if self.path != "/api/register":
            return self.message(404, "Sai đường dẫn.")
        try:
            size = int(self.headers.get("Content-Length", "0"))
        except ValueError:
            return self.message(400, "Thiếu dữ liệu.")
        if self.headers.get_content_type() != "application/json":
            if 0 < size <= 65536:
                self.rfile.read(size)
            return self.message(415, "Yêu cầu application/json.")
        if size > 8192:
            if size <= 65536:
                self.rfile.read(size)
            return self.message(413, "Dữ liệu quá lớn.")
        if size <= 0:
            return self.message(400, "Thiếu dữ liệu.")
        try:
            data = json.loads(self.rfile.read(size).decode())
        except (ValueError, RecursionError):
            return self.message(400, "JSON sai cú pháp.")
        if not isinstance(data, dict):
            return self.message(400, "Cần một đối tượng JSON.")
        delay = data.get("delay_ms", 600)
        if type(delay) is not int or delay not in DELAYS:
            return self.message(400, "Mức trễ không hợp lệ.")
        time.sleep(delay / 1000)
        name, email = data.get("name"), data.get("email")
        if not isinstance(name, str) or not 2 <= len(name.strip()) <= 80:
            return self.message(422, "Họ tên cần từ 2 đến 80 ký tự.")
        if not isinstance(email, str) or len(email) > 254 or not EMAIL.fullmatch(email):
            return self.message(422, "Email sai định dạng.")
        # Hai yêu cầu đồng thời không được đăng ký cùng một email.
        key = email.lower()
        with self.server.lock:
            duplicate = key in self.server.emails
            self.server.emails.add(key)
        if duplicate:
            return self.message(409, "Email đã đăng ký.")
        self.message(201, "Đăng ký thành công.")


if __name__ == "__main__":
    with RegistrationServer() as server:
        print("http://127.0.0.1:3000", flush=True)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass
