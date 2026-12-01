"""Build the static Pages/WebView bundle with the Python standard library.

Run from any directory: python tools/build_web.py
Cloudflare Pages: build command above, output directory dist, root directory repo.
"""

from __future__ import annotations

import re
import shutil
import sys
import tempfile
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urlsplit


ROOT = Path(__file__).resolve().parent.parent
DIST = ROOT / "dist"
CSS_URL = re.compile(r"url\(\s*['\"]?([^'\")]+)", re.IGNORECASE)
CSS_IMPORT = re.compile(r"@import\s+['\"]([^'\"]+)['\"]", re.IGNORECASE)
JS_IMPORT = re.compile(
    r"\b(?:import\s*(?:[^;]*?\s+from\s*)?|export\s+[^;]*?\s+from\s*)"
    r"['\"](\.[^'\"]+)['\"]|\bimport\(\s*['\"](\.[^'\"]+)['\"]\s*\)"
)


class References(HTMLParser):
    def __init__(self) -> None:
        super().__init__()
        self.paths: list[str] = []

    def handle_starttag(self, tag: str, attributes: list[tuple[str, str | None]]) -> None:
        attrs = dict(attributes)
        if tag in {"script", "img", "source", "audio", "video"} and attrs.get("src"):
            self.paths.append(attrs["src"])
        if tag in {"img", "source"} and attrs.get("srcset"):
            self.paths.extend(candidate.strip().split()[0]
                              for candidate in attrs["srcset"].split(",") if candidate.strip())
        if tag == "video" and attrs.get("poster"):
            self.paths.append(attrs["poster"])
        if tag == "link" and attrs.get("href"):
            asset_relations = {"stylesheet", "icon", "manifest", "preload", "modulepreload",
                               "apple-touch-icon"}
            if asset_relations.intersection((attrs.get("rel") or "").split()):
                self.paths.append(attrs["href"])


def inside_repo(path: Path) -> Path:
    resolved = path.resolve()
    if not resolved.is_relative_to(ROOT):
        raise ValueError(f"Fuera del proyecto: {path}")
    return resolved


def asset_path(reference: str, parent: Path) -> Path | None:
    url = urlsplit(reference)
    if url.scheme or url.netloc or not url.path or reference.startswith("data:"):
        return None
    name = unquote(url.path)
    return inside_repo(ROOT / name.lstrip("/") if name.startswith("/") else parent / name)


def dependencies(source: Path) -> list[str]:
    content = source.read_text(encoding="utf-8")
    if source.suffix == ".html":
        parser = References()
        parser.feed(content)
        return parser.paths
    if source.suffix == ".css":
        return CSS_URL.findall(content) + CSS_IMPORT.findall(content)
    if source.suffix == ".js":
        return [left or right for left, right in JS_IMPORT.findall(content)]
    return []


def build() -> None:
    # Check every source before touching the previous output.
    required = {inside_repo(ROOT / "index.html")}
    required.update(inside_repo(path) for path in (ROOT / "src").rglob("*") if path.is_file())
    pending = list(required)
    while pending:
        source = pending.pop()
        if not source.is_file():
            raise FileNotFoundError(f"Recurso no encontrado: {source.relative_to(ROOT)}")
        for reference in dependencies(source):
            linked = asset_path(reference, source.parent)
            if linked and linked not in required:
                required.add(linked)
                pending.append(linked)

    staging = Path(tempfile.mkdtemp(prefix=".dist-", dir=ROOT))
    backup = ROOT / ".dist-backup"
    try:
        for source in sorted(required):
            target = staging / source.relative_to(ROOT)
            target.parent.mkdir(parents=True, exist_ok=True)
            shutil.copyfile(source, target)
        if (staging / "functions").exists():
            raise ValueError("functions/ debe permanecer fuera de dist/")
        if backup.exists():
            raise RuntimeError(f"Build anterior sin recuperar: {backup}")
        if DIST.is_symlink() or backup.is_symlink():
            raise ValueError("La salida de build no puede ser un enlace simbólico")
        inside_repo(backup)
        if DIST.exists():
            inside_repo(DIST)
            DIST.rename(backup)
        try:
            staging.rename(DIST)
        except OSError:
            if backup.exists():
                backup.rename(DIST)
            raise
        if backup.exists():
            inside_repo(backup)
            shutil.rmtree(backup)
        print(f"dist/ listo ({len(required)} archivos). Pages sirve functions/ desde la raíz.")
    finally:
        if staging.exists():
            inside_repo(staging)
            shutil.rmtree(staging)


if __name__ == "__main__":
    try:
        build()
    except (OSError, ValueError, RuntimeError) as error:
        print(f"Error de build: {error}", file=sys.stderr)
        sys.exit(1)
