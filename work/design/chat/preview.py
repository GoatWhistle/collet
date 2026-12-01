import argparse
import json
import os
import re
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, unquote, urlsplit

from speech_proxy import MAX_AUDIO_BYTES, SpeechProxy

HERE = Path(__file__).resolve().parent
REPO = HERE.parents[2]
TOKEN_ORDER = ("palette", "color", "semantic")
FONT_SCOPES = ("@fontsource/", "@fontsource-variable/")
DARK_SCHEME = re.compile(r"@media\s*\(\s*prefers-color-scheme\s*:\s*dark\s*\)\s*\{")


def themed_mark(svg: str, theme: str) -> str:
    match = DARK_SCHEME.search(svg)
    if not match or theme not in ("light", "dark"):
        return svg
    depth, end = 1, match.end()
    while depth and end < len(svg):
        depth += {"{": 1, "}": -1}.get(svg[end], 0)
        end += 1
    inner = svg[match.end() : end - 1] if theme == "dark" else ""
    return svg[: match.start()] + inner + svg[end:]


def inside(root: Path, relative: str) -> Path | None:
    candidate = (root / relative).resolve()
    return candidate if candidate.is_file() and candidate.is_relative_to(root.resolve()) else None


class DesignSystem:
    def __init__(self, frontend: Path) -> None:
        self.frontend = frontend.resolve()
        self.tokens = self.frontend / "src/shared/styles/tokens"
        if not self.tokens.is_dir():
            raise SystemExit(f"No token directory at {self.tokens}")
        rank = {name: index for index, name in enumerate(TOKEN_ORDER)}
        files = sorted(self.tokens.glob("*.css"), key=lambda path: (rank.get(path.stem, len(rank)), path.name))
        self.token_files = [path.name for path in files]
        self.fonts = [name for name in self.dependencies() if (self.frontend / "node_modules" / name / "index.css").is_file()]
        mark = self.frontend / "public/favicon.svg"
        self.mark = mark if mark.is_file() else REPO / "frontend/public/favicon.svg"

    def missing_tokens(self) -> list[str]:
        chat = "".join(path.read_text(encoding="utf-8") for path in [*HERE.glob("*.css"), HERE / "index.html"])
        tokens = "".join((self.tokens / name).read_text(encoding="utf-8") for name in self.token_files)
        used = set(re.findall(r"var\((--[\w-]+)\)", chat))
        defined = set(re.findall(r"(--[\w-]+)\s*:", chat + tokens))
        return sorted(used - defined)

    def dependencies(self) -> list[str]:
        manifest = self.frontend / "package.json"
        if not manifest.is_file():
            return []
        try:
            data = json.loads(manifest.read_text(encoding="utf-8"))
        except (OSError, ValueError) as error:
            raise SystemExit(f"Cannot read {manifest}: {error}") from error
        names = {**data.get("dependencies", {}), **data.get("devDependencies", {})}
        return sorted(name for name in names if name.startswith(FONT_SCOPES))

    def stylesheet(self) -> str:
        return "".join(f'@import url("tokens/{name}");\n' for name in self.token_files)

    def font_files(self, name: str) -> list[str]:
        package = self.frontend / "node_modules" / name
        weights = sorted(path.name for path in package.glob("*.css") if re.fullmatch(r"[1-9]00(-italic)?", path.stem))
        return weights if name.startswith("@fontsource/") and weights else ["index.css"]

    def font_sheet(self) -> str:
        return "".join(f'@import url("fontsource/{name}/{file}");\n' for name in self.fonts for file in self.font_files(name))

    def resolve(self, path: str) -> Path | None:
        if path.startswith("/assets/tokens/"):
            name = path.removeprefix("/assets/tokens/")
            return self.tokens / name if name in self.token_files else None
        if path.startswith("/assets/fontsource/"):
            rest = path.removeprefix("/assets/fontsource/")
            package = next((name for name in self.fonts if rest.startswith(name + "/")), None)
            return inside(self.frontend / "node_modules" / package, rest.removeprefix(package + "/")) if package else None
        return None


class Preview(SimpleHTTPRequestHandler):
    def __init__(self, *args, system: DesignSystem, speech: SpeechProxy, **kwargs) -> None:
        self.system = system
        self.speech = speech
        super().__init__(*args, **kwargs)

    def reply(self, status: int, body: bytes | dict[str, object], kind: str = "application/json", head: bool = False) -> None:
        data = json.dumps(body, ensure_ascii=False).encode() if isinstance(body, dict) else body
        self.send_response(status)
        self.send_header("Content-Type", kind if isinstance(body, bytes) else "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        if not head:
            self.wfile.write(data)

    def do_POST(self) -> None:
        url = urlsplit(self.path)
        if url.path not in ("/api/v1/speech/transcriptions", "/api/v1/speech/synthesis"):
            self.send_error(404)
            return
        try:
            size = int(self.headers.get("Content-Length") or "0")
        except ValueError:
            size = -1
        if size < 0:
            self.reply(400, {"code": "bad_request", "message": "Content-Length must be a non-negative integer"})
            return
        if size > MAX_AUDIO_BYTES:
            self.reply(413, {"code": "audio_too_large", "message": "Audio is longer than 65 s"})
            return
        body = self.rfile.read(size)
        kind = (self.headers.get("Content-Type") or "").split(";")[0].strip()
        if url.path == "/api/v1/speech/transcriptions":
            if kind != "audio/wav":
                self.reply(422, {"code": "invalid_audio", "message": "Expected Content-Type audio/wav"})
                return
            self.reply(*self.speech.transcribe(body, parse_qs(url.query).get("language", [None])[0]))
            return
        try:
            request = json.loads(body) if kind == "application/json" else {}
        except ValueError:
            request = {}
        request = request if isinstance(request, dict) else {}
        status, answer = self.speech.synthesize(request.get("text"), request.get("language"))
        self.reply(status, answer, "audio/wav")

    def end_headers(self) -> None:
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def generated(self) -> tuple[bytes, str] | None:
        url = urlsplit(self.path)
        path = unquote(url.path)
        if path == "/assets/design-system.css":
            return self.system.stylesheet().encode(), "text/css; charset=utf-8"
        if path == "/assets/fonts.css":
            return self.system.font_sheet().encode(), "text/css; charset=utf-8"
        if path == "/assets/mark.svg":
            theme = parse_qs(url.query).get("theme", [""])[0]
            return themed_mark(self.system.mark.read_text(encoding="utf-8"), theme).encode(), "image/svg+xml"
        return None

    def respond(self, head: bool) -> None:
        if urlsplit(self.path).path == "/api/v1/speech":
            self.reply(200, self.speech.status(), head=head)
            return
        made = self.generated()
        if made:
            body, kind = made
            self.send_response(200)
            self.send_header("Content-Type", kind)
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            if not head:
                self.wfile.write(body)
            return
        path = unquote(urlsplit(self.path).path)
        if path.startswith("/assets/") and self.system.resolve(path) is None:
            self.send_error(404)
        elif head:
            super().do_HEAD()
        else:
            super().do_GET()

    def do_GET(self) -> None:
        self.respond(head=False)

    def do_HEAD(self) -> None:
        self.respond(head=True)

    def translate_path(self, path: str) -> str:
        asset = self.system.resolve(unquote(urlsplit(path).path))
        return str(asset) if asset else super().translate_path(path)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Serve the chat preview with a project's design system.")
    parser.add_argument("--port", type=int, default=4186)
    parser.add_argument("--frontend", type=Path, default=REPO / "frontend", help="frontend directory whose tokens, fonts and mark to use")
    parser.add_argument("--speech-url", default=os.environ.get("SPEECH_URL", "http://127.0.0.1:8003/v1"), help="speech service base URL; an empty value disables server voice")
    arguments = parser.parse_args()
    system = DesignSystem(arguments.frontend)
    print(f"Chat preview on http://127.0.0.1:{arguments.port}/ with tokens from {system.tokens}", flush=True)
    print(f"Tokens: {', '.join(system.token_files)}. Fonts: {', '.join(system.fonts) or 'none installed'}.", flush=True)
    missing = system.missing_tokens()
    print(f"Missing tokens: {', '.join(missing)}." if missing else "Missing tokens: none.", flush=True)
    speech = SpeechProxy(arguments.speech_url or None)
    state = speech.status()
    print(f"Speech: {arguments.speech_url or 'off'}, recognition {'ready' if state['available'] else 'unavailable'}, voices {', '.join(state['voices']) or 'none'}.", flush=True)
    handler = partial(Preview, directory=str(HERE), system=system, speech=speech)
    ThreadingHTTPServer(("127.0.0.1", arguments.port), handler).serve_forever()
