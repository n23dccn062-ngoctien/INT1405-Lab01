import http.client
import json
import threading
import unittest
from concurrent.futures import ThreadPoolExecutor

from app import RegistrationServer


class RegistrationTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.server = RegistrationServer(0)
        threading.Thread(target=cls.server.serve_forever, daemon=True).start()

    @classmethod
    def tearDownClass(cls):
        cls.server.shutdown()
        cls.server.server_close()

    def post(self, data, expected=None, mime="application/json"):
        body = data if isinstance(data, bytes) else json.dumps(data)
        connection = http.client.HTTPConnection(*self.server.server_address, timeout=5)
        try:
            connection.request("POST", "/api/register", body, {"Content-Type": mime})
            response = connection.getresponse()
            result = json.loads(response.read())
            self.assertIsInstance(result["message"], str)
            if expected is not None:
                self.assertEqual(response.status, expected, result)
            return response.status
        finally:
            connection.close()

    def test_bad_input(self):
        for name, email in [(" ", "a@b.vn"), ("Demo", "demo@"), ("Demo", None), ("Demo", "a@b..vn")]:
            self.post(dict(name=name, email=email, delay_ms=0), 422)

    def test_invalid_request(self):
        for data in [b"{", [], {"delay_ms": True}, {"delay_ms": -1}]:
            self.post(data, 400)
        self.post(b"x" * 8193, 413)
        self.post({}, 415, "text/plain")

    def test_duplicate(self):
        self.post(dict(name="Demo", email="a@b.vn", delay_ms=0), 201)
        self.post(dict(name="Demo", email="A@B.vn", delay_ms=0), 409)

    def test_missing_fields(self):
        for fields in [{}, {"name": "An"}, {"email": "an@b.vn"}, {"name": 12, "email": "an@b.vn"}]:
            self.post(dict(fields, delay_ms=0), 422)

    def test_name_limits(self):
        for name in ["", "\u00a0\u0085", " T ", "ế" * 81]:
            self.post(dict(name=name, email="name@b.vn", delay_ms=0), 422)
        self.post(dict(name="\u00a0An ", email="min@b.vn", delay_ms=0), 201)
        self.post(dict(name="𐐀" * 80, email="max@b.vn", delay_ms=0), 201)

    def test_email_limits(self):
        for email in ["", "an@b", "an..b@c.vn", "an@b.vn ", "a\u0085n@b.vn", "a@@b.vn", "x"*251 + "@b.c"]:
            self.post(dict(name="Tiến", email=email, delay_ms=0), 422)
        self.post(dict(name="Tiến", email="x"*250 + "@b.c", delay_ms=0), 201)
        self.post(dict(name="Tiến", email="tiến@ví.dụ", delay_ms=0), 201)

    def test_body_limits(self):
        for body in [b"", b"\xff", b"null"]:
            self.post(body, 400)
        body = b'{"name":"An","email":"limit@b.vn","delay_ms":0}'
        self.post(body.ljust(8192), 201, "application/json; charset=utf-8")

    def test_delay(self):
        for delay in ["100", 100.0, None, 500]:
            self.post({"delay_ms": delay}, 400)
        self.post({"name": "An", "email": "default@b.vn"}, 201)

    def test_simultaneous_registration(self):
        ready = threading.Barrier(2, timeout=5)

        def register():
            ready.wait()
            return self.post(dict(name="Tiến", email="pair@example.org", delay_ms=100))

        with ThreadPoolExecutor(max_workers=2) as pool:
            requests = [pool.submit(register) for _ in range(2)]
            statuses = sorted(request.result() for request in requests)
        self.assertEqual(statuses, [201, 409])
