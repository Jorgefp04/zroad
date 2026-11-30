(() => {
    const panel = document.getElementById('records');
    const list = document.getElementById('records-list');
    const form = document.getElementById('records-form');
    const input = document.getElementById('records-name');
    const status = document.getElementById('records-status');
    const scoreLabel = document.getElementById('records-score');
    const retry = document.getElementById('records-retry');
    const replay = document.getElementById('records-replay');
    const enabled = location.protocol === 'https:' ||
        (location.hostname === 'localhost' && location.port === '8788');
    let records = [];
    let gameScore = 0;
    let submissionId = null;
    let sending = false;
    let viewVersion = 0;
    let restartGame = null;

    function draw() {
        list.replaceChildren();
        for (const [index, record] of records.entries()) {
            const row = document.createElement('li');
            row.textContent = `${index + 1}. ${record.name} — ${record.score}`;
            list.append(row);
        }
        if (!records.length) {
            const row = document.createElement('li');
            row.textContent = 'Aún no hay puntuaciones';
            list.append(row);
        }
    }

    async function refresh() {
        if (!enabled) {
            status.textContent = 'Ranking disponible en la versión online';
            return;
        }
        retry.hidden = true;
        const version = ++viewVersion;
        try {
            const response = await fetch('/api/records', { cache: 'no-store' });
            if (!response.ok) throw Error('Servicio no disponible');
            const data = await response.json();
            if (version !== viewVersion) return;
            records = data.records;
            draw();
            if (panel.dataset.mode === 'finished') {
                form.hidden = !(gameScore >= 0 &&
                    (records.length < 5 || gameScore > records.at(-1).score));
                if (!form.hidden) status.textContent = 'Tu puntuación puede entrar en el top 5';
                else status.textContent = 'Tu puntuación no entra en el top 5';
            } else {
                status.textContent = '';
            }
        } catch {
            if (version === viewVersion) {
                form.hidden = true;
                status.textContent = 'Ranking temporalmente no disponible';
                retry.hidden = false;
            }
        }
    }

    function showMenu() {
        viewVersion++;
        panel.hidden = false;
        panel.dataset.mode = 'menu';
        scoreLabel.hidden = true;
        replay.hidden = true;
        form.hidden = true;
        status.textContent = '';
        draw();
        refresh();
    }

    function showGameOver(score, onRestart) {
        viewVersion++;
        panel.hidden = false;
        panel.dataset.mode = 'finished';
        gameScore = score;
        restartGame = onRestart;
        scoreLabel.textContent = `Puntuación final: ${score}`;
        scoreLabel.hidden = false;
        replay.hidden = false;
        submissionId = enabled && globalThis.crypto?.randomUUID ? crypto.randomUUID() : null;
        form.hidden = true;
        status.textContent = 'Consultando clasificación…';
        draw();
        refresh();
    }

    retry.addEventListener('click', refresh);
    replay.addEventListener('click', () => restartGame?.());
    form.addEventListener('keydown', event => event.stopPropagation());
    form.addEventListener('submit', async event => {
        event.preventDefault();
        if (sending || !submissionId) return;
        const version = viewVersion;
        const name = input.value.normalize('NFC').trim().replace(/\s+/gu, ' ');
        if (Array.from(name).length < 2 || Array.from(name).length > 20) {
            status.textContent = 'Escribe un nombre de 2 a 20 caracteres';
            return;
        }
        sending = true;
        form.querySelector('button').disabled = true;
        try {
            const response = await fetch('/api/records', {
                method: 'POST', headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ submissionId, name, score: gameScore })
            });
            const data = await response.json();
            if (version !== viewVersion) return;
            if (!response.ok) throw Error(data.error || 'No se pudo guardar');
            records = data.records;
            draw();
            form.hidden = true;
            submissionId = null;
            status.textContent = data.listed ? `¡Puesto ${data.position} en el top 5!`
                : 'La clasificación cambió antes de recibir tu resultado';
        } catch (error) {
            if (version === viewVersion)
                status.textContent = error.message + '. Reintenta el envío.';
        } finally {
            sending = false;
            form.querySelector('button').disabled = false;
        }
    });

    window.zroadRecords = { showMenu, showGameOver, hide() {
        viewVersion++;
        panel.hidden = true;
        form.hidden = true;
        retry.hidden = true;
    } };
})();
