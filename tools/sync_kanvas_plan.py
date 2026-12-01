#!/usr/bin/env python3
"""Importa sólo grupos/tareas que falten usando la CLI OFICIAL de Kanvas.

No escribe kanvas.json directamente, no aprueba propuestas ni modifica tareas
existentes. Puede repetirse después de ampliar docs/kanvas-plan.json.
"""
import json
import os
from pathlib import Path
import subprocess
import sys

ROOT = Path(__file__).resolve().parents[1]
BOARD = ROOT / 'kanvas.json'
PLAN = ROOT / 'docs' / 'kanvas-plan.json'
CLI = ROOT / '.agents' / 'skills' / 'kanvas' / 'kanvas.py'


def main():
    if not BOARD.exists() or not CLI.exists():
        sys.exit('Primero ejecuta python tools/setup_kanvas.py para instalar Kanvas.')
    board = json.loads(BOARD.read_text(encoding='utf-8'))
    plan = json.loads(PLAN.read_text(encoding='utf-8'))
    existing_groups = {g['name'].casefold() for g in board.get('groups', [])}
    existing_tasks = {t['title'].casefold() for t in board.get('tasks', [])}
    pending = {
        'groups': [g for g in plan['groups'] if g.casefold() not in existing_groups],
        'tasks': [t for t in plan['tasks'] if t['title'].casefold() not in existing_tasks]
    }
    if not pending['groups'] and not pending['tasks']:
        print('Tablero al día: ningún grupo ni tarea nuevos.')
        return
    print(f"Añadiendo {len(pending['groups'])} grupos y {len(pending['tasks'])} propuestas nuevas...", flush=True)
    env = dict(os.environ, KANVAS_AGENT='chatgpt')
    subprocess.run(
        [sys.executable, str(CLI), 'batch'],
        input=json.dumps(pending, ensure_ascii=False),
        text=True,
        cwd=ROOT,
        env=env,
        check=True,
    )
    subprocess.run([sys.executable, str(CLI), 'check'], cwd=ROOT, env=env, check=True)
    subprocess.run([sys.executable, str(CLI), 'status'], cwd=ROOT, env=env, check=True)


if __name__ == '__main__':
    main()
