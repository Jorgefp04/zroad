#!/usr/bin/env python3
"""Start Codex locally when an approved Kanvas task becomes ready."""

import argparse
from contextlib import contextmanager
import importlib.util
import json
import os
from pathlib import Path
import shutil
import subprocess
import sys
import time
import webbrowser

ROOT = Path(__file__).resolve().parents[1]
CLI = ROOT / ".agents" / "skills" / "kanvas" / "kanvas.py"
ACTOR = "codex-kanvas"
CODEX_MODEL = "gpt-6.1-sol"
CODEX_EFFORT = "medium"
INTERVAL_SECONDS = 2
PANEL_PORT = 8766


def load_kanvas():
    spec = importlib.util.spec_from_file_location("kanvas", CLI)
    module = importlib.util.module_from_spec(spec)
    previous = sys.dont_write_bytecode
    sys.dont_write_bytecode = True
    try:
        spec.loader.exec_module(module)
    finally:
        sys.dont_write_bytecode = previous
    return module


kanvas = load_kanvas()


@contextmanager
def monitor_lock(path):
    # The OS releases this lock if the monitor dies. The checkpoint survives.
    with path.open("a+b") as handle:
        handle.seek(0, os.SEEK_END)
        if handle.tell() == 0:
            handle.write(b"0")
            handle.flush()
        handle.seek(0)
        try:
            if os.name == "nt":
                import msvcrt
                msvcrt.locking(handle.fileno(), msvcrt.LK_NBLCK, 1)
            else:
                import fcntl
                fcntl.flock(handle.fileno(), fcntl.LOCK_EX | fcntl.LOCK_NB)
        except OSError as error:
            raise RuntimeError("Ya hay un monitor activo para este tablero.") from error
        yield


def windows_store_codex():
    # Ask Windows for this user's registered package, without listing WindowsApps.
    import ctypes
    from ctypes import wintypes

    kernel = ctypes.WinDLL("kernel32")
    packages = kernel.GetPackagesByPackageFamily
    uint_pointer = ctypes.POINTER(wintypes.UINT)
    packages.argtypes = [wintypes.LPCWSTR, uint_pointer, ctypes.POINTER(wintypes.LPWSTR),
                         uint_pointer, wintypes.LPWSTR]
    packages.restype = wintypes.LONG
    package_path = kernel.GetPackagePathByFullName
    package_path.argtypes = [wintypes.LPCWSTR, uint_pointer, wintypes.LPWSTR]
    package_path.restype = wintypes.LONG

    insufficient_buffer = 122
    count = wintypes.UINT()
    size = wintypes.UINT()
    family = "OpenAI.Codex_2p2nqsd0c76g0"
    if packages(family, ctypes.byref(count), None, ctypes.byref(size), None) != insufficient_buffer:
        return None
    names = (wintypes.LPWSTR * count.value)()
    buffer = ctypes.create_unicode_buffer(size.value)
    if packages(family, ctypes.byref(count), names, ctypes.byref(size), buffer) != 0:
        return None

    for full_name in names[:count.value]:
        size = wintypes.UINT()
        if package_path(full_name, ctypes.byref(size), None) != insufficient_buffer:
            continue
        location = ctypes.create_unicode_buffer(size.value)
        if package_path(full_name, ctypes.byref(size), location) == 0:
            executable = Path(location.value) / "app" / "resources" / "codex.exe"
            if executable.is_file():
                return executable
    return None


def find_codex(explicit):
    name = "codex.exe" if os.name == "nt" else "codex"
    resources = os.environ.get("CODEX_ELECTRON_RESOURCES_PATH")
    candidate = explicit or shutil.which(name)
    if not candidate and resources and (Path(resources) / name).is_file():
        candidate = Path(resources) / name
    if not candidate and os.name == "nt":
        candidate = windows_store_codex()
    if not candidate or not Path(candidate).is_file():
        raise RuntimeError("No se encuentra Codex. Indica la ruta del ejecutable con --codex.")
    exe = Path(candidate).resolve()
    if os.name == "nt" and exe.suffix.lower() != ".exe":
        raise RuntimeError("En Windows, --codex debe apuntar a codex.exe.")
    return exe


def task_is_ready(board, task):
    if task["state"] != "todo":
        return False
    task_id = task["id"].upper()
    # A YOLO dependency would go straight to Done instead of Review.
    via = kanvas.yolo_cover(board).get(task_id)
    return (kanvas.view_state(task, kanvas.task_map(board)) == "todo"
            and (via is None or via.upper() == task_id))


class Monitor:
    def __init__(self, board, executable):
        self.board = board.resolve(strict=True)
        self.workspace = self.board.parent
        self.folder = self.workspace / (self.board.name + ".codex")
        self.folder.mkdir(exist_ok=True)
        self.checkpoint = self.folder / "queue.json"
        self.preference = self.folder / "listening.json"
        self.executable = executable

    def read_listening(self, default):
        try:
            value = json.loads(self.preference.read_text(encoding="utf-8"))
        except FileNotFoundError:
            return default, None
        except OSError:
            return False, "No se pudo leer el archivo de preferencias de escucha."
        except ValueError:
            return False, "El archivo de preferencias de escucha contiene datos dañados."
        if not isinstance(value, bool):
            return False, "La preferencia de escucha debe ser true o false."
        return value, None

    def save_listening(self, enabled):
        kanvas.write_text_atomic(self.preference, json.dumps(enabled) + "\n")

    def read_state(self):
        if not self.checkpoint.exists():
            return {"active": None, "held": []}
        return json.loads(self.checkpoint.read_text(encoding="utf-8"))

    def save_state(self, state):
        kanvas.write_text_atomic(self.checkpoint, json.dumps(state, indent=2) + "\n")

    def claim(self, task_id):
        def claim_ready(board):
            task = kanvas.task_map(board).get(task_id)
            if task is None or not task_is_ready(board, task):
                return False
            task["state"] = "doing"
            task["started"] = {"at": kanvas.now_iso(), "by": ACTOR}
            kanvas.add_note(task, "Arranque automático de Codex solicitado para esta tarea.", ACTOR)
            return True
        return kanvas.mutate(self.board, claim_ready)

    def codex_command(self, task_id):
        prompt = (
            f"Completa exclusivamente la tarea {task_id} del tablero de Kanvas {self.board.name}. "
            f"Ya fue aprobada por la persona y pasó a Doing con el agente {ACTOR}. "
            "Lee AGENTS.md y la tarea con la CLI de Kanvas. Usa --board con el archivo indicado "
            "en todos los comandos de Kanvas. Respeta el alcance aprobado, "
            "Consulta show ID y sus notas. Lee solo las secciones y funciones necesarias; "
            "evita volcar kanvas.json, el juego entero o todo el catálogo de pruebas. "
            "Usa la salida resumida de tools/run_tests.py y --verbose solo ante fallos. "
            "Reutiliza escenarios de revisión existentes si cubren el caso. "
            "ejecuta sus comprobaciones y usa Kanvas para dejar la tarea en Review con un resumen. "
            "Los casos nuevos del menú que revisen jugabilidad deben dejar un escenario jugable "
            "con Phaser activo, controles funcionales y opción de repetir. Verifica mediante "
            "automatización programática del navegador que la mecánica evoluciona. "
            "Computer Use, CUA y el modo 'is using your computer' requieren una petición explícita "
            "de la persona para esa ejecución. Las tareas automáticas usan pruebas de lógica y "
            "automatización programática del navegador. Registra las comprobaciones visuales pendientes. "
            "La propuesta de seguimiento debe mejorar una mecánica jugable o introducir una nueva "
            "que aporte decisiones, variedad o desafíos. Integra las pruebas móviles en la validación "
            "de la tarea cuando proceda y dedica la propuesta a desarrollar la jugabilidad. "
            "Si necesitas una decisión, registra la pregunta en Kanvas y detente. "
            "No trabajes en otras tareas aprobadas ni las marques Done."
        )
        # Non-interactive Codex uses the normal workspace sandbox. Board text is
        # read by Codex from the selected workspace, never expanded by a shell.
        return [str(self.executable), "--ask-for-approval", "never", "exec",
                "--model", CODEX_MODEL, "-c", f'model_reasoning_effort="{CODEX_EFFORT}"',
                "--sandbox", "workspace-write", "--skip-git-repo-check", "--color", "never", prompt]

    def run_codex(self, task_id, log):
        env = dict(os.environ, KANVAS_AGENT=ACTOR)
        with log.open("wb") as output:
            return subprocess.run(self.codex_command(task_id), cwd=self.workspace, env=env, stdin=subprocess.DEVNULL,
                                  stdout=output, stderr=subprocess.STDOUT, check=False).returncode

    def record_result(self, task_id, problem, log):
        def report(board):
            task = kanvas.task_map(board).get(task_id)
            if task is None:
                return None
            status = task["state"]
            if status == "done" or kanvas.open_question(task):
                return status
            if problem or status != "review":
                reason = problem or f"Codex terminó con la tarea en {status}"
                kanvas.add_note(task, f"Arranque automático: {reason}. Registro local: {log.name}.", ACTOR)
            else:
                kanvas.add_note(task, "Arranque automático completado. La tarea está en Review.", ACTOR)
            return status
        return kanvas.mutate(self.board, report)

    def dispatch(self):
        state = self.read_state()
        if state["active"]:
            raise RuntimeError(f"La ejecución de {state['active']} quedó sin confirmar. "
                               "Comprueba que Codex terminó antes de usar --recover.")
        board = kanvas.load_board(self.board)
        task = next((task for task in board["tasks"] if kanvas.ID_RE.fullmatch(task["id"])
                     and task["id"].upper() not in state["held"] and task_is_ready(board, task)), None)
        if task is None:
            return False

        task_id = task["id"].upper()
        state["active"] = task_id
        self.save_state(state)
        if self.claim(task_id):
            state["last_launch"] = {"task": task_id, "model": CODEX_MODEL, "effort": CODEX_EFFORT}
            self.save_state(state)
            log = self.folder / f"{task_id}-{time.time_ns()}.log"
            print(f"{task_id}: iniciando Codex. Registro: {log}", flush=True)
            problem = None
            try:
                code = self.run_codex(task_id, log)
                if code:
                    problem = f"Codex salió con código {code}"
            except OSError as error:
                problem = f"No se pudo ejecutar Codex ({error.strerror or type(error).__name__})"
            status = self.record_result(task_id, problem, log)
            if status == "todo":
                state["held"].append(task_id)
            print(f"{task_id}: {problem or status or 'tarea eliminada'}", flush=True)
        state["active"] = None
        self.save_state(state)
        return True

    def recover(self, task_id):
        state = self.read_state()
        if state["active"] not in (None, task_id):
            raise RuntimeError(f"Hay otra ejecución pendiente de confirmar: {state['active']}.")

        def requeue(board):
            task = kanvas.task_map(board).get(task_id)
            if task and task["state"] == "doing" and kanvas.started_by(task) == ACTOR:
                if kanvas.open_question(task):
                    raise RuntimeError("La tarea espera una respuesta en Kanvas.")
                task["state"] = "todo"
                task.pop("started", None)
                kanvas.add_note(task, "La persona solicitó reintentar el arranque automático.", ACTOR)
        kanvas.mutate(self.board, requeue)
        state["active"] = None
        state["held"] = [held for held in state["held"] if held != task_id]
        self.save_state(state)


def open_panel(board, executable, port=PANEL_PORT, no_open=False, tailscale=False):
    from kanvas_panel import make_panel

    board = board.resolve(strict=True)
    base = f"http://127.0.0.1:{port}/"
    try:
        with kanvas.LOCAL.open(base + "api/boards", timeout=2) as response:
            boards = json.load(response)["boards"]
    except (OSError, ValueError, KeyError):
        boards = None
    if boards is not None:
        # Verify the running server supports Codex before reusing it.
        if boards:
            with kanvas.LOCAL.open(base + boards[0]["name"] + "/api/codex", timeout=2):
                pass
        url, _ = kanvas.join_running(base, str(board))
        with kanvas.LOCAL.open(url + "api/codex", timeout=2):
            pass
        print(f"Kanvas con control de Codex: {url}", flush=True)
        if not no_open:
            webbrowser.open(url)
        return

    server, _, url = make_panel(
        kanvas, lambda path: Monitor(path, executable), monitor_lock, board,
        INTERVAL_SECONDS, port, initial_enabled=True)
    with server:
        if server.server_port != port:
            raise RuntimeError(f"El puerto {port} esta ocupado. Cierra ese servidor y reintenta.")
        if tailscale:
            server.open_to_phone()
        print(f"Kanvas con control de Codex: {url}", flush=True)
        if not no_open:
            webbrowser.open(url)
        server.serve_forever()


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--board", type=Path, default=ROOT / "kanvas.json")
    parser.add_argument("--codex", type=Path, help="ruta al ejecutable de Codex")
    parser.add_argument("--port", type=int, default=PANEL_PORT)
    parser.add_argument("--no-open", action="store_true")
    parser.add_argument("--tailscale", action="store_true")
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument("--once", action="store_true", help="intenta tomar una tarea y sale")
    mode.add_argument("--recover", metavar="ID", help="reencola tras comprobar que Codex ya terminó")
    options = parser.parse_args(argv)
    try:
        executable = None if options.recover else find_codex(options.codex)
        monitor = Monitor(options.board, executable)
        if not options.once and not options.recover:
            open_panel(monitor.board, executable, options.port, options.no_open, options.tailscale)
            return 0
        with monitor_lock(monitor.folder / "monitor.lock"):
            if options.recover:
                monitor.recover(options.recover.upper())
                print("Recuperación registrada. Vuelve a iniciar el monitor.")
                return 0
            print(f"Vigilando {monitor.board}", flush=True)
            while True:
                monitor.dispatch()
                if options.once:
                    return 0
                time.sleep(INTERVAL_SECONDS)
    except KeyboardInterrupt:
        return 130
    except (kanvas.KanvasError, OSError, RuntimeError, ValueError) as error:
        print(f"Monitor de Kanvas: {error}", file=sys.stderr)
        return 1


if __name__ == "__main__":
    sys.exit(main())
