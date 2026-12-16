import json
from quota import reserve
from http.server import BaseHTTPRequestHandler, HTTPServer
from io import BytesIO
from pathlib import Path

import numpy as np
from PIL import Image, ImageOps
from tflite_runtime.interpreter import Interpreter


def load_model():
    lines = Path("/export/labels.txt").read_text(encoding="utf-8-sig").splitlines()
    labels = [line.removeprefix(f"{i} ").strip() for i, line in enumerate(lines)]
    if sorted(labels) != ["Kein Keks", "Keks"]:
        raise ValueError("Erwartete Klassen in Exportreihenfolge: Keks und Kein Keks")
    model = Interpreter(model_path="/export/model.tflite", num_threads=1)
    model.allocate_tensors()
    source, = model.get_input_details()
    target, = model.get_output_details()
    if (source["dtype"] != np.float32 or target["dtype"] != np.float32
            or list(source["shape"]) != [1, 224, 224, 3]
            or list(target["shape"]) != [1, 2]):
        raise ValueError("Benötigt Float32, RGB 224x224 und zwei Ausgabewerte")
    return model, labels, source["index"], target["index"]


def preprocess(data):
    with Image.open(BytesIO(data), formats=["JPEG", "PNG"]) as img:
        if img.width * img.height > 12_000_000:
            raise ValueError("Zu viele Pixel")
        rgb = ImageOps.exif_transpose(img).convert("RGB")
        crop = ImageOps.fit(rgb, (224, 224), method=Image.Resampling.LANCZOS)
        return np.asarray(crop, dtype=np.float32)[None, ...] / 127.5 - 1.0


def classify(pixels):
    model.set_tensor(source, pixels)
    model.invoke()
    scores = model.get_tensor(target)[0]
    if not (np.all(scores >= 0) and np.all(scores <= 1) and np.isclose(scores.sum(), 1)):
        raise ValueError("Ungültige Wahrscheinlichkeiten")
    best = int(scores.argmax())
    return {"label": labels[best], "confidence": float(scores[best])}


class Handler(BaseHTTPRequestHandler):
    def reply(self, status, result):
        body = json.dumps(result).encode()
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        if self.path == "/health":
            return self.reply(200, {"ready": True})
        self.reply(404, {})

    def do_POST(self):
        if self.path == "/reserve-review":
            return self.reply(200, {"allowed": reserve()})
        if self.path != "/predict":
            return self.reply(404, {})
        try:
            size = int(self.headers.get("Content-Length", "0"))
            if not 0 < size <= 5_242_880:
                return self.reply(413, {"error": "Bild fehlt oder zu groß"})
            pixels = preprocess(self.rfile.read(size))
        except (ValueError, OSError, Image.DecompressionBombError):
            return self.reply(400, {"error": "Ungültiges Bild"})
        try:
            self.reply(200, classify(pixels))
        except (ValueError, RuntimeError) as exc:
            print(exc)
            self.reply(500, {"error": "Inferenz fehlgeschlagen"})


if __name__ == "__main__":
    model, labels, source, target = load_model()
    classify(np.zeros((1, 224, 224, 3), dtype=np.float32))
    HTTPServer(("0.0.0.0", 8000), Handler).serve_forever()
