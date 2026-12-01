#!/usr/bin/env python3
"""Mide el banco denso AR-05 en Chrome escritorio y emulacion movil."""
import argparse
import json
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
CHROME = Path(r'C:\Program Files\Google\Chrome\Application\chrome.exe')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--label', default='after', help='nombre de la medicion')
    parser.add_argument('--device', choices=['desktop', 'mobile', 'both'], default='both')
    args = parser.parse_args()
    url = (ROOT / 'tests' / 'frame-profile.html').as_uri()
    profiles = {}
    with sync_playwright() as playwright:
        launch = {'headless': True}
        if CHROME.is_file():
            launch['executable_path'] = str(CHROME)
        browser = playwright.chromium.launch(**launch)
        for name, options in (
            ('desktop', {'viewport': {'width': 1280, 'height': 800}}),
            ('mobile', {'viewport': {'width': 390, 'height': 844},
                        'device_scale_factor': 3, 'is_mobile': True, 'has_touch': True}),
        ):
            if args.device != 'both' and name != args.device:
                continue
            page = browser.new_page(**options)
            errors = []
            page.on('pageerror', lambda error: errors.append(str(error)))
            page.goto(url, wait_until='domcontentloaded', timeout=20000)
            page.wait_for_function('window.frameProfile !== undefined', timeout=75000)
            profile = page.evaluate('window.frameProfile')
            if errors or profile['error'] or not profile['countsValid']:
                raise RuntimeError(f'{name}: errores={errors}, perfil={profile["error"]}, '
                                   f'cantidades validas={profile["countsValid"]}')
            samples = profile.pop('samples')
            profile['sampleCount'] = len(samples)
            profiles[name] = profile
            print(name, json.dumps(profile['summary']), flush=True)
            page.close()
        browser.close()
    destination = ROOT / 'docs' / f'AR-15-{args.label}.json'
    destination.write_text(json.dumps(profiles, indent=2) + '\n', encoding='utf-8')
    print(destination)


if __name__ == '__main__':
    main()
