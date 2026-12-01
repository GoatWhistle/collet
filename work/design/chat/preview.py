import argparse
import json
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import unquote, urlsplit

HERE = Path(__file__).resolve().parent
REPO = HERE.parents[2]
TOKEN_ORDER = ("palette", "color", "semantic")
FONT_SCOPES = ("@fontsource/", "@fontsource-variable/")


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

    def dependencies(self) -> list[str]:
        manifest = self.frontend / "package.json"
        if not manifest.is_file():
            return []
        names = json.loads(manifest.read_text(encoding="utf-8")).get("dependencies", {})
        return sorted(name for name in names if name.startswith(FONT_SCOPES))

    def stylesheet(self) -> str:
        return "".join(f'@import url("tokens/{name}");\n' for name in self.token_files)

    def font_sheet(self) -> str:
        return "".join(f'@import url("fontsource/{name}/index.css");\n' for name in self.fonts)

    def resolve(self, path: str) -> Path | None:
        if path == "/assets/mark.svg":
            return self.mark
        if path.startswith("/assets/tokens/"):
            name = path.removeprefix("/assets/tokens/")
            return self.tokens / name if name in self.token_files else None
        if path.startswith("/assets/fontsource/"):
            rest = path.removeprefix("/assets/fontsource/")
            package = next((name for name in self.fonts if rest.startswith(name + "/")), None)
            return inside(self.frontend / "node_modules" / package, rest.removeprefix(package + "/")) if package else None
        return None


class Preview(SimpleHTTPRequestHandler):
    def __init__(self, *args, system: DesignSystem, **kwargs) -> None:
        self.system = system
        super().__init__(*args, **kwargs)

    def end_headers(self) -> None:
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def do_GET(self) -> None:
        path = unquote(urlsplit(self.path).path)
        generated = {"/assets/design-system.css": self.system.stylesheet, "/assets/fonts.css": self.system.font_sheet}
        if path in generated:
            body = generated[path]().encode()
            self.send_response(200)
            self.send_header("Content-Type", "text/css; charset=utf-8")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)
            return
        if path.startswith("/assets/") and self.system.resolve(path) is None:
            self.send_error(404)
            return
        super().do_GET()

    def translate_path(self, path: str) -> str:
        asset = self.system.resolve(unquote(urlsplit(path).path))
        return str(asset) if asset else super().translate_path(path)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Serve the chat preview with a project's design system.")
    parser.add_argument("--port", type=int, default=4186)
    parser.add_argument("--frontend", type=Path, default=REPO / "frontend", help="frontend directory whose tokens, fonts and mark to use")
    arguments = parser.parse_args()
    system = DesignSystem(arguments.frontend)
    print(f"Chat preview on http://127.0.0.1:{arguments.port}/ with tokens from {system.tokens}", flush=True)
    print(f"Tokens: {', '.join(system.token_files)}. Fonts: {', '.join(system.fonts) or 'none installed'}.", flush=True)
    handler = partial(Preview, directory=str(HERE), system=system)
    ThreadingHTTPServer(("127.0.0.1", arguments.port), handler).serve_forever()
