"""Local Kanvas panel for managing Codex workers per board."""
import json
from pathlib import Path
import threading
from urllib.parse import quote

CONTROL = b"""
<div id="codex-panel" style="display:flex;align-items:center;gap:.6rem;padding:.35rem 1rem">
  <button id="codex-switch" type="button" disabled>Codex</button>
  <span role="status" id="codex-status"></span>
</div>
<script>
(() => {
  const button = document.getElementById('codex-switch');
  const label = document.getElementById('codex-status');
  let busy = false;
  let enabled;
  async function sync(change) {
    if (busy) return;
    busy = true;
    button.disabled = true;
    try {
      const response = await fetch('api/codex', change ? {
        method: 'POST', headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({enabled: !enabled})
      } : {cache: 'no-store'});
      if (!response.ok) throw Error('HTTP ' + response.status);
      const state = await response.json();
      enabled = state.enabled;
      button.textContent = enabled ? 'Pausar Codex' : 'Activar Codex';
      button.setAttribute('aria-pressed', String(enabled));
      label.textContent = state.status;
      button.disabled = false;
    } catch (error) { label.textContent = 'Sin conexi\xc3\xb3n con el monitor (' + error.message + ')'; }
    finally { busy = false; }
  }
  button.onclick = () => sync(true);
  sync(false);
  setInterval(() => sync(false), 2000);
})();
</script>
"""


class BoardWorker:
    def __init__(self, monitor, lock, interval):
        self.monitor = monitor
        self.lock = lock
        self.interval = interval
        self.condition = threading.Condition()
        self.enabled = False
        self.status = "Manual"
        self.preference_warning = None
        self.thread = None

    def snapshot(self):
        with self.condition:
            status = self.status
            if self.preference_warning:
                status = f"Manual. {self.preference_warning}"
            return {"enabled": self.enabled, "status": status}

    def switch(self, enabled, remember=False, preference_warning=None):
        with self.condition:
            if remember:
                self.monitor.save_listening(enabled)
            self.preference_warning = preference_warning
            self.enabled = enabled
            if enabled and self.thread is None:
                self.status = "Iniciando"
                self.thread = threading.Thread(target=self.run, daemon=True)
                self.thread.start()
            elif not enabled:
                self.status = "Pausa solicitada" if self.thread else "Manual"
            self.condition.notify_all()

    def run(self):
        try:
            with self.lock(self.monitor.folder / "monitor.lock"):
                while True:
                    with self.condition:
                        if not self.enabled:
                            break
                        self.status = "Escuchando"
                    self.monitor.dispatch()
                    with self.condition:
                        self.condition.wait_for(lambda: not self.enabled, self.interval)
        except Exception as error:
            with self.condition:
                self.enabled = False
                self.status = str(error)
                self.thread = None
        else:
            with self.condition:
                self.status = "Manual"
                self.thread = None
                if self.enabled:
                    self.switch(True)


def make_panel(kanvas, monitor_factory, lock, board, interval, port, initial_enabled=False):
    workers = {}
    opened = set()
    registry = threading.Lock()

    class PanelHandler(kanvas.BoardHandler):
        def control_path(self):
            parts = self._route()
            if parts[1:] == ["api", "codex"]:
                return self.server.board_path(parts[0])
            return None

        def handle_control(self, change):
            if not self._host_allowed() or not self._may_manage():
                return self._error(403, "Control local")
            path = self.control_path()
            if change:
                raw = self._read_json()
                if raw is None:
                    return
                try:
                    value = json.loads(raw)["enabled"]
                    if not isinstance(value, bool):
                        raise ValueError()
                except (ValueError, TypeError, KeyError):
                    return self._error(400, "Se esperaba enabled booleano")
            with registry:
                if path not in opened:
                    return self._error(404, "Tablero cerrado")
                current = workers[path]
                if change:
                    try:
                        current.switch(value, remember=True)
                    except OSError:
                        return self._error(500, "No se pudo guardar el modo de escucha")
            state = current.snapshot()
            try:
                queue = current.monitor.read_state()
            except (OSError, ValueError):
                queue = {}
            if state["enabled"] and state["status"] == "Escuchando" and queue.get("active"):
                state["status"] = "Trabajando en " + queue["active"]
            launch = queue.get("last_launch")
            if launch:
                state["status"] += (f" · Último arranque: {launch['task']}"
                                    f" · Modelo: {launch['model']} · Esfuerzo: {launch['effort']}")
            return self._send(200, json.dumps(state).encode(), headers={"Cache-Control": "no-store"})

        def do_GET(self):
            if self.control_path():
                return self.handle_control(False)
            parts = self._route()
            if (self._host_allowed() and self._may_manage() and parts[1:] in ([""], ["index.html"])
                    and self.server.board_path(parts[0])):
                html = Path(kanvas.HTML_FILE).read_bytes()
                return self._send(200, html.replace(b"</header>", b"</header>" + CONTROL, 1),
                                  "text/html; charset=utf-8")
            return super().do_GET()

        def do_POST(self):
            if self.control_path():
                return self.handle_control(True)
            return super().do_POST()

    server = kanvas.start_server(None, port=port, quiet=True)
    server.RequestHandlerClass = PanelHandler
    close = server.server_close
    remove = server.remove_board
    add = server.add_board

    def open_board(path, save=True):
        with registry:
            name = add(path, save=save)
            board_path = server.board_path(name)
            if board_path not in opened:
                if board_path not in workers:
                    workers[board_path] = BoardWorker(monitor_factory(Path(board_path)), lock, interval)
                item = workers[board_path]
                enabled, warning = item.monitor.read_listening(board_path == str(board) and initial_enabled)
                item.switch(enabled, preference_warning=warning)
                opened.add(board_path)
        return name

    def close_panel():
        close()
        with registry:
            active = list(workers.values())
        for item in active:
            item.switch(False)
        for item in active:
            thread = item.thread
            if thread:
                thread.join()

    def close_board(name):
        with registry:
            path = server.board_path(name)
            removed = remove(name)
            if removed and path in opened:
                opened.remove(path)
                workers[path].switch(False)
        return removed

    server.server_close = close_panel
    server.remove_board = close_board
    server.add_board = open_board
    name = server.add_board(str(board))
    url = f"http://127.0.0.1:{server.server_port}/{quote(name)}/"
    return server, workers[server.board_path(name)], url
