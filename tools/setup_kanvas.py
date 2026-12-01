#!/usr/bin/env python3
"""Inicializa Kanvas y sincroniza nuevas propuestas de Zombie Defense.

Se puede ejecutar varias veces desde cualquier directorio:
    python tools/setup_kanvas.py

Reutiliza Kanvas local. Si no está instalado, usa uvx para descargarlo.
"""

import shutil
from pathlib import Path
import subprocess
import sys

ROOT = Path(__file__).resolve().parents[1]
BOARD = ROOT / "kanvas.json"
CLI = ROOT / ".agents" / "skills" / "kanvas" / "kanvas.py"


def main():
    print(f"Proyecto: {ROOT}", flush=True)
    if not (BOARD.is_file() and CLI.is_file()):
        kanvas = shutil.which("kanvas")
        command = [kanvas, "init"] if kanvas else ["uvx", "kanvas-board", "init"]
        print("Inicializando Kanvas con", " ".join(command), flush=True)
        try:
            subprocess.run(command, cwd=ROOT, check=True)
        except FileNotFoundError:
            sys.exit("Instala Kanvas o uv: https://docs.astral.sh/uv/")
        except subprocess.CalledProcessError:
            sys.exit("Falló la inicialización de Kanvas. Revisa el error anterior.")

    if not (BOARD.is_file() and CLI.is_file()):
        sys.exit("Falta kanvas.json o la CLI local de Kanvas.")

    print('Sincronizando grupos y propuestas sin alterar tareas existentes...', flush=True)
    subprocess.run([sys.executable, str(ROOT / 'tools' / 'sync_kanvas_plan.py')],
                   cwd=ROOT, check=True)
    print("\nTablero inicializado. Para abrirlo en el navegador:", flush=True)
    print("  python .agents/skills/kanvas/kanvas.py serve", flush=True)
    print("Las nuevas tareas se importan como propuestas. Revisa y aprueba las que quieras realizar.", flush=True)


if __name__ == "__main__":
    main()
