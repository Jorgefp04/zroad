#!/usr/bin/env python3
"""Publica trabajos ya implementados como Review, sólo si el humano aprobó tareas.

No aprueba propuestas, no borra tareas y no marca Done. Respeta dependencias de Kanvas.
Ejecutar tras inicializar el tablero y aprobar propuestas en la interfaz:
    python tools/publish_reviews.py
"""
import json
import os
from pathlib import Path
import subprocess
import sys

ROOT = Path(__file__).resolve().parents[1]
BOARD = ROOT / 'kanvas.json'
CLI = ROOT / '.agents' / 'skills' / 'kanvas' / 'kanvas.py'

RESULTS = {
    'Definir los tests de regresión del juego':
        'Entregado docs/TEST_PLAN.md: 25 casos con criterios de aceptación, clasificación Node/navegador/táctil y procedimiento repetible. REVISAR: cobertura y prioridades.',
    'Automatizar y ejecutar las pruebas de regresión':
        'tests/game.test.cjs contiene 20 pruebas que pasan con Node, sin dependencias; tools/run_tests.py comprueba sintaxis y casos. REVISAR: ejecutar comando y contrastar con docs/TEST_PLAN.md. No sustituye Phaser real.',
    'Comprobar el fallo de la puerta con 8 soldados':
        'Se evita recrear la formación con 8 soldados y la recogida se procesa fuera del bucle. Prueba de lógica: tres puertas positivas consecutivas sin error. REVISAR: repetir con Phaser real y observar consola.',
    'Evitar que una bala impacte dos veces':
        'Corregido el recorrido: una bala sólo impacta al primer objetivo. Pruebas automatizadas de dos zombis y puerta superpuestos. REVISAR: disparos con objetos solapados en el navegador.',
    'Revisar reinicios y fin de oleada':
        'Reinicio de lastSpawn, Game Over idempotente y eliminación de listeners en shutdown; tests de oleadas, reinicio y cierre de escena superados. REVISAR: reiniciar varias veces en navegador.',
    'Añadir sistema de 3 vidas':
        'Añadidas tres vidas y HUD; cada fuga destruye al zombi y su barra y consume una vida; Game Over a 0. Contacto directo mantiene Game Over. Prueba lógica: 3 fugas y final de oleada. REVISAR en Phaser real.',
    'Añadir controles táctiles de desplazamiento':
        'Arrastre relativo horizontal con clamp a la pantalla para 1–8 soldados, sin quitar teclado. Tests de bordes superados. REVISAR: táctil físico y ratón.',
    'Crear menú inicial sencillo':
        'Pantalla de inicio con START/ENTER/ESPACIO, instrucciones y reinicio táctil/SPACE. Test de inicio superado. REVISAR: presentación visual y navegación en móvil.',
    'Mejorar feedback visual básico':
        'Partículas geométricas al matar, sacudida y flash de vidas al perder una; se mantienen mensajes de mejoras. REVISAR: visibilidad y rendimiento en móvil.',
    'Incorporar sonidos mínimos':
        'Sonidos breves sintetizados con Web Audio, sin assets ni dependencias, desactivados inicialmente y con control M/toque. REVISAR: activación y reproducción en navegador real.',
}


def main():
    if not BOARD.is_file() or not CLI.is_file():
        sys.exit('Kanvas no está inicializado. Primero ejecuta python tools/setup_kanvas.py.')

    board = json.loads(BOARD.read_text(encoding='utf-8'))
    tasks = {task['id']: task for task in board['tasks']}
    env = dict(os.environ, KANVAS_AGENT='chatgpt')
    published = 0
    for task in board['tasks']:
        title = task['title']
        if title not in RESULTS or task['state'] != 'todo':
            continue
        blockers = [dep for dep in task.get('deps', []) if tasks.get(dep, {}).get('state') != 'done']
        if blockers:
            print(f"Bloqueada {task['id']}: depende de {', '.join(blockers)}")
            continue
        task_id = task['id']
        subprocess.run([sys.executable, str(CLI), 'start', task_id,
                        '-m', 'Código ya preparado; verificaciones en docs/REVIEW.md.'],
                       cwd=ROOT, env=env, check=True)
        subprocess.run([sys.executable, str(CLI), 'finish', task_id,
                        '-m', RESULTS[title]], cwd=ROOT, env=env, check=True)
        published += 1

    print(f'{published} tarea(s) enviada(s) a revisión. Ninguna aprobada ni marcada Done.')
    if not published:
        print('Comprueba aprobaciones y dependencias en la interfaz de Kanvas.')


if __name__ == '__main__':
    main()
