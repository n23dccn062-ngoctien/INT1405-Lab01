import http.client
import json
import threading
import unittest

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

    def post(self, data, expected, mime="application/json"):
        body = data if isinstance(data, bytes) else json.dumps(data)
        connection = http.client.HTTPConnection(*self.server.server_address, timeout=5)
        try:
            connection.request("POST", "/api/register", body, {"Content-Type": mime})
            response = connection.getresponse()
            self.assertEqual(response.status, expected, response.read())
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
