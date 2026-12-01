import argparse
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit

HERE = Path(__file__).resolve().parent
REPO = HERE.parents[2]
FRONTEND = REPO / "frontend"
TOKENS = FRONTEND / "src/shared/styles/tokens"
ASSETS = {
    "/assets/mark.png": REPO / "docs/readme/mark.light.png",
    **{f"/assets/tokens/{name}.css": TOKENS / f"{name}.css" for name in ("palette", "semantic", "typography", "motion", "keyframes")},
}


class Preview(SimpleHTTPRequestHandler):
    def translate_path(self, path: str) -> str:
        asset = ASSETS.get(urlsplit(path).path)
        return str(asset) if asset else super().translate_path(path)


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--port", type=int, default=4186)
    port = parser.parse_args().port
    ThreadingHTTPServer(("127.0.0.1", port), partial(Preview, directory=str(HERE))).serve_forever()
