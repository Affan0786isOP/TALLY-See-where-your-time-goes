"""Lumi intent classification. Study records and answers stay in the browser."""
import hashlib
import json
import tempfile
import threading
import time
from http.server import BaseHTTPRequestHandler
from pathlib import Path
from urllib.request import urlopen

EXAMPLES = {
    "plan": ["what should i study next", "plan my study time today", "how to revise before dinner"],
    "progress": ["how much have i studied this week", "weekly goal progress", "time left to reach my target"],
    "weak": ["which subject needs more work", "my weakest subject", "lowest confidence rating"],
    "exam": ["when is my next test", "upcoming exams", "prepare for my exam"],
    "focus": ["pomodoro timer", "when should i take a break", "how long should i focus"],
}
_lock = threading.Lock()
_model = None
_retry = 0


def asset(name, digest):
    path = Path(tempfile.gettempdir()) / 'lumi-ml' / name.split('/')[-1]
    if path.exists():
        data = path.read_bytes()
        if hashlib.sha256(data).hexdigest() == digest:
            return data
    url = 'https://huggingface.co/Xenova/all-MiniLM-L6-v2/resolve/751bff37182d3f1213fa05d7196b954e230abad9/' + name
    with urlopen(url, timeout=20) as response:
        data = response.read(25_000_000)
    if hashlib.sha256(data).hexdigest() != digest:
        raise ValueError('Unexpected model revision')
    path.parent.mkdir(exist_ok=True)
    path.write_bytes(data)
    return data


def load():
    import numpy as np
    import onnxruntime as ort
    from tokenizers import Tokenizer
    tokenizer = Tokenizer.from_str(asset('tokenizer.json', 'da0e79933b9ed51798a3ae27893d3c5fa4a201126cef75586296df9b4d2c62a0').decode())
    tokenizer.enable_padding()
    tokenizer.enable_truncation(max_length=48)
    options = ort.SessionOptions()
    options.intra_op_num_threads = 1
    session = ort.InferenceSession(asset('onnx/model_quantized.onnx', 'afdb6f1a0e45b715d0bb9b11772f032c399babd23bfc31fed1c170afc848bdb1'),
                                   options, providers=['CPUExecutionProvider'])

    def encode(texts):
        batch = tokenizer.encode_batch(texts)
        ids = np.array([item.ids for item in batch], dtype=np.int64)
        mask = np.array([item.attention_mask for item in batch], dtype=np.int64)
        hidden = session.run(None, dict(input_ids=ids, attention_mask=mask, token_type_ids=np.zeros_like(ids)))[0]
        sums = (hidden * mask[:, :, None]).sum(axis=1)
        return sums / np.maximum(np.linalg.norm(sums, axis=1, keepdims=True), 1e-9)

    labels = [key for key, values in EXAMPLES.items() for _ in values]
    vectors = encode([text for values in EXAMPLES.values() for text in values])

    def predict(text):
        scores = vectors @ encode([text])[0]
        best = int(scores.argmax())
        return labels[best] if scores[best] >= 0.42 else 'unknown'
    return predict


def classify(text):
    global _model, _retry
    with _lock:
        if _model is None:
            if time.monotonic() < _retry:
                raise RuntimeError('Model unavailable')
            _retry = time.monotonic() + 60
            _model = load()
    return _model(text)


class handler(BaseHTTPRequestHandler):
    def log_message(self, *args):
        pass

    def reply(self, status, value=None):
        self.send_response(status)
        self.send_header('Content-Type', 'application/json')
        self.send_header('Cache-Control', 'no-store')
        self.end_headers()
        self.wfile.write(json.dumps(value).encode())

    def do_POST(self):
        if self.headers.get('Sec-Fetch-Site') != 'same-origin':
            return self.reply(403)
        if self.headers.get('Content-Type') != 'application/json':
            return self.reply(415)
        try:
            size = int(self.headers.get('Content-Length', '0'))
            if not 0 < size <= 512:
                return self.reply(413)
            body = json.loads(self.rfile.read(size))
            if not isinstance(body, dict) or list(body) != ['words']:
                return self.reply(400)
            words = body['words']
            if not isinstance(words, str) or not 1 <= len(words) <= 160 or not words.replace(' ', '').isalpha() or not words.isascii():
                return self.reply(400)
        except ValueError:
            return self.reply(400)
        try:
            result = classify(words)
        except Exception:
            return self.reply(503)
        self.reply(200, result)
