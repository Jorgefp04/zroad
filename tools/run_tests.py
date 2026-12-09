#!/usr/bin/env python3
"""Ejecuta los controles de sintaxis y regresión, sin dependencias nuevas."""
import os
import argparse
from pathlib import Path
import shutil
import subprocess
import sys

ROOT = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--verbose', action='store_true', help='mostrar cada prueba')
args = parser.parse_args()
node = shutil.which('node') or os.environ.get('CODEX_TASK_WORKSPACE_NODE')
if not node or not Path(node).is_file():
    sys.exit('Se necesita Node.js >=18 para ejecutar tests/game.test.cjs.')
for command in ([node, "--check", "src/match-state.js"],
                [node, "--check", "src/road-rules.js"],
                [node, "--check", "src/formation-rules.js"],
                [node, "--check", "src/wave-planner.js"],
                [node, "--check", "src/traffic-rules.js"],
                [node, "--check", "src/collision-rules.js"],
                [node, "--check", "src/runtime/input-rules.js"],
                [node, "--check", "src/runtime/viewport-rules.js"],
                [node, "--check", "src/ui/labels.js"],
                [node, "--check", "src/runtime/visuals.js"],
                [node, "--check", "src/runtime/terrain.js"],
                [node, "--check", "src/runtime/formation.js"],
                [node, "--check", "src/runtime/controls.js"],
                [node, "--check", "src/runtime/audio.js"],
                [node, "--check", "src/runtime/spawning.js"],
                [node, "--check", "src/runtime/combat.js"],
                [node, "--check", "src/ui/screens.js"],
                [node, "--check", "src/game.js"],
                [node, "--check", "src/records.js"],
                [node, "--check", "functions/api/records.js"],
                [node, "--test", "tests/game.test.cjs"],
                [node, "--test", "tests/rules.test.cjs", "tests/wave-planner.test.cjs",
                 "tests/traffic-collision.test.cjs", "tests/runtime-ui.test.cjs"],
                [node, "--test", "tests/records.test.cjs"],
                [node, "--test", "tests/records-client.test.cjs"]):
    result = subprocess.run(command, cwd=ROOT, check=False, text=True,
                            stdout=subprocess.PIPE, stderr=subprocess.STDOUT)
    if result.returncode:
        print('+', ' '.join(command), flush=True)
        print(result.stdout, end='', flush=True)
        sys.exit(result.returncode)
    if args.verbose:
        print('+', ' '.join(command), flush=True)
        print(result.stdout, end='', flush=True)
    elif '--test' in command:
        summary = [line.strip() for line in result.stdout.splitlines()
                   if any(f' {label} ' in line for label in ('tests', 'pass', 'fail'))]
        print(' | '.join(summary) if summary else 'Pruebas de lógica superadas.', flush=True)
print('\nOK: sintaxis y pruebas de lógica. Faltan pruebas con Phaser real en navegador.', flush=True)
