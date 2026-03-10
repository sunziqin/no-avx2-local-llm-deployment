#!/usr/bin/env python
import argparse
import json
import os
import urllib.error
import urllib.request
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer


MSG_NOT_FOUND = "\u63a5\u53e3\u4e0d\u5b58\u5728"
MSG_INVALID_JSON = "\u8bf7\u6c42\u4f53\u4e0d\u662f\u6709\u6548\u7684 JSON"
MSG_MESSAGES_REQUIRED = "\u7f3a\u5c11 messages \u53c2\u6570"
MSG_BACKEND_HTTP_ERROR = "\u6a21\u578b\u670d\u52a1\u8fd4\u56de\u5f02\u5e38"
MSG_BACKEND_UNAVAILABLE = "\u65e0\u6cd5\u8fde\u63a5\u6a21\u578b\u670d\u52a1"


def post_json(url: str, payload: dict, timeout: int = 600):
    data = json.dumps(payload).encode("utf-8")
    req = urllib.request.Request(
        url,
        data=data,
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        return resp.getcode(), resp.read()


def get_url(url: str, timeout: int = 5):
    req = urllib.request.Request(url, method="GET")
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        return resp.getcode(), resp.read()


class Handler(SimpleHTTPRequestHandler):
    llama_url = "http://127.0.0.1:8080"
    static_dir = os.path.join(os.path.dirname(__file__), "webui")
    extensions_map = {
        ".html": "text/html; charset=utf-8",
        ".htm": "text/html; charset=utf-8",
        ".css": "text/css; charset=utf-8",
        ".js": "application/javascript; charset=utf-8",
        ".json": "application/json; charset=utf-8",
        ".png": "image/png",
        ".jpg": "image/jpeg",
        ".jpeg": "image/jpeg",
        ".gif": "image/gif",
        ".svg": "image/svg+xml",
        ".ico": "image/x-icon",
        "": "application/octet-stream",
    }

    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=self.static_dir, **kwargs)

    def _json(self, status: int, payload: dict):
        body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def end_headers(self):
        self.send_header("Cache-Control", "no-store, no-cache, must-revalidate, max-age=0")
        self.send_header("Pragma", "no-cache")
        super().end_headers()

    def do_GET(self):
        if self.path == "/api/health":
            try:
                code, _ = get_url(f"{self.llama_url}/health")
                self._json(200, {"ok": code == 200, "backend": "llama.cpp"})
            except Exception:
                self._json(200, {"ok": False, "backend": "llama.cpp"})
            return
        return super().do_GET()

    def do_POST(self):
        if self.path != "/api/chat":
            self._json(404, {"error": "not_found", "detail": MSG_NOT_FOUND})
            return

        try:
            content_length = int(self.headers.get("Content-Length", "0"))
            raw = self.rfile.read(content_length).decode("utf-8")
            payload = json.loads(raw) if raw else {}
        except Exception:
            self._json(400, {"error": "invalid_json", "detail": MSG_INVALID_JSON})
            return

        messages = payload.get("messages", [])
        if not isinstance(messages, list) or not messages:
            self._json(400, {"error": "messages_required", "detail": MSG_MESSAGES_REQUIRED})
            return

        stream = bool(payload.get("stream"))
        llama_payload = {
            "model": "local-model",
            "messages": messages,
            "stream": stream,
            "temperature": payload.get("temperature", 0.7),
            "max_tokens": payload.get("max_tokens", 512),
            "top_p": payload.get("top_p", 0.9),
        }

        try:
            if not stream:
                _, body = post_json(f"{self.llama_url}/v1/chat/completions", llama_payload)
                data = json.loads(body.decode("utf-8", errors="replace"))
                reply = data.get("choices", [{}])[0].get("message", {}).get("content", "")
                self._json(200, {"reply": reply, "raw": data})
                return

            # Stream mode: relay SSE from llama.cpp
            req = urllib.request.Request(
                f"{self.llama_url}/v1/chat/completions",
                data=json.dumps(llama_payload).encode("utf-8"),
                headers={"Content-Type": "application/json"},
                method="POST",
            )
            with urllib.request.urlopen(req, timeout=600) as resp:
                self.send_response(200)
                self.send_header("Content-Type", "text/event-stream; charset=utf-8")
                self.send_header("Cache-Control", "no-cache")
                self.send_header("Connection", "keep-alive")
                self.end_headers()
                for raw in resp:
                    try:
                        self.wfile.write(raw)
                        self.wfile.flush()
                    except Exception:
                        break
        except urllib.error.HTTPError as e:
            detail = e.read().decode("utf-8", errors="replace")
            self._json(
                502,
                {"error": "backend_http_error", "detail": f"{MSG_BACKEND_HTTP_ERROR}: {detail}"},
            )
        except Exception as e:
            self._json(
                502,
                {"error": "backend_unavailable", "detail": f"{MSG_BACKEND_UNAVAILABLE}: {e}"},
            )


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--port", type=int, default=7860)
    parser.add_argument("--llama-port", type=int, default=8080)
    args = parser.parse_args()

    Handler.llama_url = f"http://127.0.0.1:{args.llama_port}"
    httpd = ThreadingHTTPServer(("127.0.0.1", args.port), Handler)
    print(f"\u4e2d\u6587\u9875\u9762\u5730\u5740: http://127.0.0.1:{args.port}")
    print(f"\u6a21\u578b\u670d\u52a1\u5730\u5740: {Handler.llama_url}")
    httpd.serve_forever()


if __name__ == "__main__":
    main()
