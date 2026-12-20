"""Tests for the optional Studio companion, without sending billable API calls."""
import json
import os
import sys
import threading
import unittest
from http.client import HTTPConnection
from pathlib import Path
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import studio_server as studio

SCENES = ["Golden Spiral", "Cinematic Canvas"]
PALS = ["Gold Leaf", "Glacier"]
RECIPE = dict(scene="Golden Spiral", palette="Gold Leaf", react=1.2, trail=.85, glow=.7,
              depth=.4, motion=.3, atmosphere=.2, focus_x=.5, focus_y=.5,
              rationale="A calm look.", image_prompt="Golden geometry in space.")
BODY = dict(prompt="golden geometry", scenes=SCENES, palettes=PALS, audio={"energy": .25})


class ApiTests(unittest.TestCase):
    @patch("studio_server.openai")
    def test_direct_structured_output_and_vision(self, call):
        call.return_value = {"status": "completed", "output": [{"type": "reasoning"}, {"type": "message",
            "content": [{"type": "output_text", "text": json.dumps(RECIPE)}]}]}
        result = studio.direct({**BODY, "image": "data:image/jpeg;base64,YWJj"})
        self.assertEqual(result["recipe"], RECIPE)
        endpoint, payload = call.call_args.args
        self.assertEqual(endpoint, "responses")
        self.assertFalse(payload["store"])
        self.assertEqual(payload["model"], studio.DIRECTOR_MODEL)
        self.assertTrue(payload["text"]["format"]["strict"])
        self.assertEqual(payload["input"][0]["content"][1]["type"], "input_image")
        schema = payload["text"]["format"]["schema"]
        self.assertEqual(schema["properties"]["scene"]["enum"], SCENES)
        self.assertEqual(set(schema["required"]), set(RECIPE))

    @patch("studio_server.openai")
    def test_direct_refusal_and_incomplete(self, call):
        call.return_value = {"status": "completed", "output": [{"type": "message",
            "content": [{"type": "refusal", "refusal": "no"}]}]}
        with self.assertRaises(studio.StudioError):
            studio.direct(BODY)
        call.return_value = {"status": "incomplete"}
        with self.assertRaises(studio.StudioError):
            studio.direct(BODY)

    def test_recipe_outside_range_and_unknown_scene(self):
        for changed in ({"scene": "bad"}, {"motion": -1}, {"glow": float("nan")}, {"focus_y": True}):
            with self.assertRaises(studio.StudioError):
                studio.validate_recipe({**RECIPE, **changed}, SCENES, PALS)

    @patch("studio_server.openai")
    def test_image_size_quality_and_output(self, call):
        call.return_value = {"data": [{"b64_json": "YWJj"}]}
        result = studio.image({**BODY, "size": "3840x2160", "quality": "max"})
        self.assertEqual(result["image"], "YWJj")
        endpoint, payload = call.call_args.args
        self.assertEqual(endpoint, "images/generations")
        self.assertEqual(payload["quality"], "max")
        self.assertEqual(payload["size"], "3840x2160")
        self.assertEqual(payload["output_format"], "png")
        with self.assertRaises(studio.StudioError):
            studio.image({**BODY, "size": "99999x9999", "quality": "max"})

    def test_invalid_inputs(self):
        for bad in ("https://example.test/image.jpg", "data:image/svg+xml;base64,YWJj", "data:image/png;base64,=AA"):
            with self.assertRaises(studio.StudioError):
                studio.clean_image(bad)
        with self.assertRaises(studio.StudioError):
            studio.direct({**BODY, "scenes": []})

    def test_no_key(self):
        with patch.dict(os.environ, {}, clear=True):
            with self.assertRaises(studio.StudioError) as cm:
                studio.openai("responses", {})
            self.assertEqual(cm.exception.status, 503)


class HttpTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.server = studio.ThreadingHTTPServer(("127.0.0.1", 0), studio.Handler)
        cls.port = cls.server.server_port
        cls.thread = threading.Thread(target=cls.server.serve_forever, daemon=True)
        cls.thread.start()

    @classmethod
    def tearDownClass(cls):
        cls.server.shutdown()
        cls.server.server_close()

    def request(self, method, path, content=None, **headers):
        c = HTTPConnection("127.0.0.1", self.port, timeout=5)
        h = {"Host": f"127.0.0.1:{studio.PORT}", **headers}
        c.request(method, path, body=content, headers=h)
        r = c.getresponse()
        body = r.read()
        c.close()
        return r.status, body

    def test_status_and_page_and_no_secret_files(self):
        code, body = self.request("GET", "/api/studio/status")
        self.assertEqual(code, 200)
        self.assertIn("director_model", json.loads(body))
        self.assertEqual(self.request("GET", "/studio_server.py")[0], 404)
        self.assertEqual(self.request("GET", "/", Host="evil.test")[0], 403)
        self.assertIn(b'id="studio"', self.request("GET", "/")[1])

    def test_cross_site_requests_rejected(self):
        for origin in ("https://evil.test", "null", ""):
            code, _ = self.request("POST", "/api/studio/direct", json.dumps(BODY), Origin=origin,
                                   **{"Content-Type": "application/json"})
            self.assertEqual(code, 403)

    @patch("studio_server.direct", return_value={"model": "mock", "recipe": RECIPE})
    def test_same_origin_request(self, mock):
        code, body = self.request("POST", "/api/studio/direct", json.dumps(BODY),
                                  Origin=f"http://127.0.0.1:{studio.PORT}", **{"Content-Type": "application/json"})
        self.assertEqual(code, 200)
        self.assertEqual(json.loads(body)["recipe"], RECIPE)
        mock.assert_called_once()


if __name__ == "__main__":
    unittest.main()
