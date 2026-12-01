"""Run with: python tests/build_web_test.py"""

import hashlib
import sys
import tempfile
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from tools import build_web  # noqa: E402


class WebBuildTest(unittest.TestCase):
    def test_build_verifies_assets_preserves_previous_output_and_excludes_functions(self):
        with tempfile.TemporaryDirectory() as temporary:
            root = Path(temporary).resolve()
            build_web.ROOT = root
            build_web.DIST = root / "dist"
            (root / "src").mkdir()
            (root / "functions" / "api").mkdir(parents=True)
            (root / "functions" / "api" / "records.js").write_text("export {};")
            (root / "index.html").write_text(
                '<link rel="stylesheet" href="src/site.css">'
                '<script type="module" src="src/main.js"></script>', encoding="utf-8"
            )
            (root / "src" / "site.css").write_text('body{background:url("../media/tile.png")}')
            (root / "src" / "main.js").write_text('import "./state.js";')
            build_web.DIST.mkdir()
            (build_web.DIST / "previous.txt").write_text("keep this on failure")

            with self.assertRaises(FileNotFoundError):
                build_web.build()
            self.assertEqual((build_web.DIST / "previous.txt").read_text(),
                             "keep this on failure")

            (root / "src" / "state.js").write_text('export const state = 1;')
            (root / "media").mkdir()
            (root / "media" / "tile.png").write_bytes(b"png")
            build_web.build()
            files = sorted(path.relative_to(build_web.DIST)
                           for path in build_web.DIST.rglob("*") if path.is_file())
            self.assertEqual([str(path).replace("\\", "/") for path in files],
                             ["index.html", "media/tile.png", "src/main.js",
                              "src/site.css", "src/state.js"])
            hashes = {str(path): hashlib.sha256((build_web.DIST / path).read_bytes()).digest()
                      for path in files}
            build_web.build()
            self.assertEqual(hashes, {str(path): hashlib.sha256(
                (build_web.DIST / path).read_bytes()).digest() for path in files})
            self.assertFalse((build_web.DIST / "functions").exists())


if __name__ == "__main__":
    unittest.main()
