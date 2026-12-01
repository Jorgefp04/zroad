import contextlib
import io
import json
import os
from pathlib import Path
import sys
import tempfile
import threading
import time
import unittest
from unittest.mock import patch
from urllib.request import Request

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "tools"))
from kanvas_codex import ACTOR, CLI, Monitor, find_codex, kanvas, monitor_lock


class MonitorTest(unittest.TestCase):
    def setUp(self):
        temporary = tempfile.TemporaryDirectory(prefix="kanvas-codex-test-")
        self.addCleanup(temporary.cleanup)
        self.board = Path(temporary.name) / "kanvas.json"
        kanvas.write_text_atomic(self.board, kanvas.dumps(kanvas.new_board("AR-06 test")))
        self.cli("batch", payload={"groups": ["Pruebas"], "tasks": [
            {"group": "Pruebas", "title": "Abrir la cola"},
            {"group": "Pruebas", "title": "Comprobar el proyecto", "deps": ["Abrir la cola"]},
        ]})
        self.monitor = Monitor(self.board, Path(sys.executable))

    def cli(self, *args, payload=None):
        with contextlib.redirect_stdout(io.StringIO()):
            with patch.object(sys, "stdin", io.TextIOWrapper(io.BytesIO(json.dumps(payload).encode("utf-8")))):
                result = kanvas.main(["--board", str(self.board), *args])
        self.assertEqual(result, 0)

    def start_board(self):
        server = kanvas.start_server(self.board, port=0, quiet=True)
        self.addCleanup(server.server_close)
        thread = threading.Thread(target=server.serve_forever, daemon=True)
        thread.start()
        self.addCleanup(thread.join, 3)
        self.addCleanup(server.shutdown)
        name = next(iter(server.boards))
        return f"http://127.0.0.1:{server.server_port}/{name}/api/board"

    def human_sets(self, url, task_id, state):
        with kanvas.LOCAL.open(url, timeout=5) as response:
            tag = response.headers["ETag"]
            board = json.load(response)
        kanvas.task_map(board)[task_id]["state"] = state
        request = Request(url, data=kanvas.dumps(board).encode("utf-8"), method="PUT",
                          headers={"Content-Type": "application/json", "If-Match": tag})
        with kanvas.LOCAL.open(request, timeout=5) as response:
            self.assertEqual(response.status, 200)

    def task(self, task_id):
        return kanvas.task_map(kanvas.load_board(self.board))[task_id]

    def test_approval_waits_for_dependencies_and_runs_once(self):
        url = self.start_board()
        self.human_sets(url, "PR-02", "todo")
        self.assertFalse(self.monitor.dispatch())

        calls = []

        def command(task_id):
            calls.append(task_id)
            self.assertEqual(self.task(task_id)["started"]["by"], ACTOR)
            script = (
                "import subprocess, sys; "
                "subprocess.run([sys.executable, '--version'], check=True); "
                "subprocess.run([sys.executable, sys.argv[1], '--board', 'kanvas.json', "
                "'finish', sys.argv[2], '-m', 'Prueba completada.'], check=True)"
            )
            return [sys.executable, "-c", script, str(CLI), task_id]

        with patch.object(self.monitor, "codex_command", side_effect=command):
            self.human_sets(url, "PR-01", "todo")
            self.assertTrue(self.monitor.dispatch())
            self.assertFalse(self.monitor.dispatch())
            self.human_sets(url, "PR-01", "done")
            self.assertTrue(self.monitor.dispatch())
            self.assertFalse(self.monitor.dispatch())

        self.assertEqual(calls, ["PR-01", "PR-02"])
        task = self.task("PR-02")
        self.assertEqual(task["state"], "review")
        self.assertIn("completado", task["notes"][-1]["text"])

    def test_panel_controls_only_the_selected_board(self):
        from kanvas_panel import make_panel
        other = self.board.parent / "other.json"
        other.write_bytes(self.board.read_bytes())
        server, _, url = make_panel(kanvas, lambda p: Monitor(p, Path(sys.executable)),
                                    monitor_lock, self.board, 0.02, 0)
        other_name = server.add_board(str(other))
        second = f"http://127.0.0.1:{server.server_port}/{other_name}/"
        self.addCleanup(server.server_close)
        thread = threading.Thread(target=server.serve_forever, daemon=True)
        thread.start()
        self.addCleanup(server.shutdown)

        def control(address, enabled=None):
            request = Request(address + "api/codex")
            if enabled is not None:
                request.data = json.dumps({"enabled": enabled}).encode()
                request.add_header("Content-Type", "application/json")
            with kanvas.LOCAL.open(request, timeout=5) as response:
                return json.load(response)

        with kanvas.LOCAL.open(url) as response:
            self.assertIn(b'id="codex-switch"', response.read())
        self.human_sets(second + "api/board", "PR-01", "todo")
        with patch.object(Monitor, "run_codex", autospec=True,
                          side_effect=lambda monitor, task_id, log: self.cli("finish", task_id, "-m", "OK") or 0):
            control(url, True)
            self.human_sets(url + "api/board", "PR-01", "todo")
            deadline = time.monotonic() + 5
            while self.task("PR-01")["state"] != "review" and time.monotonic() < deadline:
                time.sleep(0.02)
            self.assertEqual(self.task("PR-01")["state"], "review")
            paused = control(url, False)
            self.assertFalse(paused["enabled"])
            self.assertIn("Último arranque: PR-01 · Modelo: gpt-6.1-sol · Esfuerzo: medium",
                          paused["status"])
            self.human_sets(url + "api/board", "PR-01", "done")
            self.human_sets(url + "api/board", "PR-02", "todo")
            time.sleep(0.1)
            self.assertEqual(self.task("PR-02")["state"], "todo")
            other_state = control(second)
            self.assertFalse(other_state["enabled"])
            self.assertNotIn("Último arranque", other_state["status"])
            self.assertEqual(kanvas.task_map(kanvas.load_board(other))["PR-01"]["state"], "todo")

    def test_errors_are_visible_and_allow_an_explicit_retry(self):
        url = self.start_board()
        self.human_sets(url, "PR-01", "todo")
        with patch.object(self.monitor, "run_codex", return_value=7):
            self.assertTrue(self.monitor.dispatch())
            self.assertFalse(self.monitor.dispatch())
        self.assertIn("código 7", self.task("PR-01")["notes"][-1]["text"])
        self.monitor.recover("PR-01")
        self.assertEqual(self.task("PR-01")["state"], "todo")

    def test_panel_restores_each_boards_listening_mode(self):
        from kanvas_panel import make_panel
        other = self.board.parent / "other.json"
        other.write_bytes(self.board.read_bytes())

        @contextlib.contextmanager
        def panel():
            server, _, primary = make_panel(
                kanvas, lambda path: Monitor(path, Path(sys.executable)),
                monitor_lock, self.board, 0.02, 0, initial_enabled=True)
            name = server.add_board(str(other))
            secondary = f"http://127.0.0.1:{server.server_port}/{name}/"
            thread = threading.Thread(target=server.serve_forever, daemon=True)
            thread.start()
            try:
                yield server, name, primary, secondary
            finally:
                server.shutdown()
                thread.join()
                server.server_close()

        def enabled(url, value=None):
            data = None if value is None else json.dumps({"enabled": value}).encode()
            request = Request(url + "api/codex", data=data, headers={"Content-Type": "application/json"})
            with kanvas.LOCAL.open(request, timeout=5) as response:
                return json.load(response)["enabled"]

        with panel() as (server, name, primary, secondary):
            self.assertTrue(enabled(primary))
            self.assertFalse(enabled(secondary))
            self.assertFalse(enabled(primary, False))
            self.assertTrue(enabled(secondary, True))
            self.assertTrue(server.remove_board(name))
            self.assertEqual(server.add_board(str(other)), name)
            self.assertTrue(enabled(secondary))

        with patch.object(Monitor, "dispatch", autospec=True, return_value=False) as dispatch:
            with panel() as (_, _, primary, secondary):
                deadline = time.monotonic() + 5
                while not dispatch.called and time.monotonic() < deadline:
                    time.sleep(0.02)
                self.assertTrue(dispatch.called)
                self.assertFalse(enabled(primary))
                self.assertTrue(enabled(secondary))
            self.assertEqual({call.args[0].board for call in dispatch.call_args_list}, {other.resolve()})

    def test_panel_recovers_from_damaged_listening_preference(self):
        from kanvas_panel import make_panel
        self.monitor.preference.write_bytes(b"{")
        server, _, url = make_panel(kanvas, lambda _: self.monitor, monitor_lock,
                                    self.board, 1, 0, initial_enabled=True)
        self.addCleanup(server.server_close)
        thread = threading.Thread(target=server.serve_forever, daemon=True)
        thread.start()
        self.addCleanup(thread.join, 3)
        self.addCleanup(server.shutdown)

        def control(data=None):
            request = Request(url + "api/codex", data=data,
                              headers={"Content-Type": "application/json"})
            with kanvas.LOCAL.open(request, timeout=5) as response:
                return json.load(response)

        state = control()
        self.assertFalse(state["enabled"])
        self.assertIn("Manual", state["status"])
        self.assertIn("datos dañados", state["status"])
        self.assertEqual(self.monitor.preference.read_bytes(), b"{")
        self.assertTrue(control(b'{"enabled":true}')["enabled"])
        self.assertNotIn("dañados", control()["status"])
        self.assertEqual(self.monitor.read_listening(False), (True, None))

    def test_interrupted_run_is_not_relaunched_after_restart(self):
        url = self.start_board()
        self.human_sets(url, "PR-01", "todo")
        with patch.object(self.monitor, "run_codex", side_effect=KeyboardInterrupt):
            with self.assertRaises(KeyboardInterrupt):
                self.monitor.dispatch()
        restarted = Monitor(self.board, Path(sys.executable))
        with self.assertRaisesRegex(RuntimeError, "PR-01"):
            restarted.dispatch()
        restarted.recover("PR-01")
        self.assertIsNone(restarted.read_state()["active"])

    def test_second_monitor_cannot_take_the_same_board(self):
        lock = self.monitor.folder / "monitor.lock"
        with monitor_lock(lock):
            with self.assertRaisesRegex(RuntimeError, "monitor activo"):
                with monitor_lock(lock):
                    self.fail("El segundo monitor obtuvo el bloqueo.")

    def test_serve_reuses_panel_and_preserves_pause(self):
        from kanvas_codex import open_panel
        from kanvas_panel import make_panel
        self.monitor.save_listening(False)
        server, _, url = make_panel(kanvas, lambda _: self.monitor, monitor_lock,
                                    self.board, 1, 0, initial_enabled=True)
        self.addCleanup(server.server_close)
        thread = threading.Thread(target=server.serve_forever, daemon=True)
        thread.start()
        self.addCleanup(thread.join, 3)
        self.addCleanup(server.shutdown)
        with patch('kanvas_codex.webbrowser.open') as browser:
            open_panel(self.board, Path(sys.executable), server.server_port)
            browser.assert_called_once_with(url)
            open_panel(self.board, Path(sys.executable), server.server_port, no_open=True)
            browser.assert_called_once()
        with kanvas.LOCAL.open(url + 'api/codex', timeout=5) as response:
            self.assertFalse(json.load(response)['enabled'])
        with kanvas.LOCAL.open(url, timeout=5) as response:
            self.assertIn(b'id="codex-switch"', response.read())

    def test_launch_command_uses_the_board_workspace_and_sandbox(self):
        executable = Path(sys.executable)
        with patch("kanvas_codex.subprocess.run") as run:
            run.return_value.returncode = 0
            self.assertEqual(self.monitor.run_codex("PR-01", self.monitor.folder / "command.log"), 0)
        command = run.call_args.args[0]
        options = run.call_args.kwargs
        self.assertEqual(command[0], str(executable))
        self.assertEqual(command[command.index("--model") + 1], "gpt-6.1-sol")
        self.assertEqual(command[command.index("-c") + 1], 'model_reasoning_effort="medium"')
        self.assertEqual(command[command.index("--sandbox") + 1], "workspace-write")
        self.assertIn("PR-01", command[-1])
        self.assertEqual(options["cwd"], self.board.parent.resolve())
        self.assertEqual(options["env"]["KANVAS_AGENT"], ACTOR)
        self.assertFalse(options.get("shell", False))

    @unittest.skipUnless(os.environ.get("KANVAS_TEST_REAL_CODEX"), "requiere activar Codex real")
    def test_real_codex_can_open_and_finish_approved_task(self):
        url = self.start_board()
        project = self.board.parent
        instructions = (
            "# Prueba aislada\n"
            "La tarea PR-01 consiste solo en ejecutar `python --version` y dejarla en Review. "
            "Usa la CLI oficial de Kanvas en la ruta indicada para registrar el resultado.\n"
            f'`python "{CLI}" --board "{self.board}" finish PR-01 -m "Python comprobado."`\n'
        )
        (project / "AGENTS.md").write_text(instructions, encoding="utf-8")
        self.human_sets(url, "PR-01", "todo")
        monitor = Monitor(self.board, find_codex(None))
        self.assertTrue(monitor.dispatch())
        task = self.task("PR-01")
        if task["state"] != "review":
            log = next(monitor.folder.glob("PR-01-*.log"))
            lines = [line for line in log.read_text(encoding="utf-8", errors="replace").splitlines()
                     if line.startswith(("ERROR:", "Error:", "WARNING:", "warning:"))]
            self.fail(task["notes"][-1]["text"] + "\n" + "\n".join(lines[-6:]))


if __name__ == "__main__":
    unittest.main()
