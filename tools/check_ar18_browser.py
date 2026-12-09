"""Smoke real de Phaser y del area util, sin dependencias de automatizacion."""
import re
import subprocess
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CHROME = Path(r"C:\Program Files\Google\Chrome\Application\chrome.exe")
if not CHROME.exists():
    raise SystemExit("Chrome no disponible: prueba real pendiente")


def open_page(url, width, height):
    with tempfile.TemporaryDirectory(prefix="zroad-viewport-") as profile:
        result = subprocess.run([
            str(CHROME), "--headless=new", "--disable-gpu", "--no-sandbox",
            f"--user-data-dir={profile}", f"--window-size={width},{height}",
            "--virtual-time-budget=3000", "--dump-dom", url
        ], capture_output=True, text=True, timeout=30, check=True)
    return result.stdout


for height in (900, 1100):
    html = open_page((ROOT / "index.html").as_uri(), 504, height)
    canvas = re.search(r'<canvas width="(\d+)" height="(\d+)" style="([^"]+)"', html)
    assert canvas, "Phaser no creo el canvas"
    logical_width, logical_height, style = canvas.groups()
    displayed = dict(re.findall(r'(width|height): ([\d.]+)px', style))
    assert logical_width == '520'
    assert int(logical_height) > 700
    assert float(displayed['width']) > 490
    assert abs(float(displayed['width']) / float(displayed['height']) -
               520 / int(logical_height)) < .003
    print(f"AR-18 PASS: {height}px, mundo 520x{logical_height}, "+
          f"canvas {displayed['width']}x{displayed['height']}")

review = (ROOT / 'tests/review-regressions.html').as_uri()
for case, query in [('JG-136', '?seed=136&stage=advanced&wave=3'),
                    ('JG-137', '?seed=1&stage=advanced&wave=10'),
                    ('JG-137', '?seed=1&stage=advanced&wave=25'),
                    ('JG-139', '?seed=2&stage=advanced&wave=16'),
                    ('JG-140', '?seed=7&stage=advanced&wave=16'),
                    ('JG-140', '?seed=72&stage=advanced&wave=16')]:
    html = open_page(review + query + '#' + case, 504, 900)
    assert f'<pre id="result" aria-live="polite">PASS: {case}' in html, case
    if case == 'JG-137':
        expected = 1 if 'wave=10' in query else 3
        assert f'Jefes planificados {expected};' in html, query
    print(f"{case} PASS: escenario jugable con Phaser real")
