(() => {
    const panel = document.getElementById('records');
    const list = document.getElementById('records-list');
    const form = document.getElementById('records-form');
    const input = document.getElementById('records-name');
    const status = document.getElementById('records-status');
    const scoreLabel = document.getElementById('records-score');
    const retry = document.getElementById('records-retry');
    const replay = document.getElementById('records-replay');
    const title = document.getElementById('records-title');
    const summaryPanel = document.getElementById('records-summary');
    const waveLabel = document.getElementById('records-wave');
    const bestLabel = document.getElementById('records-best');
    const statsLabel = document.getElementById('records-stats');
    const differenceLabel = document.getElementById('records-difference');
    // Campo nativo integrado sobre la pantalla Phaser, sin panel HTML alrededor.
    if (form?.parentElement && panel?.parentElement) panel.parentElement.append(form);
    const reviewApi = location.pathname?.endsWith('/tests/review-regressions.html') &&
        location.hash?.toUpperCase() === '#PO-37' ? window.zroadRecordsReviewApi : null;
    const enabled = location.protocol === 'https:' ||
        (location.hostname === 'localhost' && location.port === '8788') || !!reviewApi;
    const requestRecords = reviewApi || fetch;
    let records = [];
    let gameScore = 0;
    let submissionId = null;
    let sending = false;
    let viewVersion = 0;
    let restartGame = null;
    let restarting = false;
    let onChange = null;

    function positionForm() {
        if (form.hidden || !form.style || typeof game === 'undefined' || !game.canvas) return;
        const canvas = game.canvas.getBoundingClientRect();
        const parent = panel.parentElement.getBoundingClientRect();
        const scale = canvas.width / game.scale.gameSize.width;
        form.style.left = `${canvas.left - parent.left + canvas.width / 2}px`;
        const offset = Math.max(0, (game.scale.gameSize.height - 700) / 2);
        const bottom = window.visualViewport
            ? window.visualViewport.offsetTop + window.visualViewport.height : window.innerHeight;
        const desired = canvas.top + (530 + offset) * scale;
        form.style.top = `${Math.max(canvas.top + 8, Math.min(desired, bottom - 58)) - parent.top}px`;
        form.style.width = `${Math.max(0, Math.min(canvas.width - 16, 410 * scale))}px`;
        form.style.transform = 'translateX(-50%)';
    }

    function publish() {
        onChange?.({ mode: panel.dataset.mode, records: records.slice(),
            status: status.textContent, retry: !retry.hidden, form: !form.hidden });
        positionForm();
    }
    window.addEventListener?.('resize', positionForm);
    window.visualViewport?.addEventListener?.('resize', positionForm);

    function draw() {
        list.replaceChildren();
        for (const [index, record] of records.entries()) {
            const row = document.createElement('li');
            const name = document.createElement('span');
            const score = document.createElement('span');
            name.textContent = `${index + 1}. ${record.name}`;
            score.textContent = String(record.score);
            row.append(name);
            row.append(score);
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
            publish();
            return;
        }
        retry.hidden = true;
        publish();
        const version = ++viewVersion;
        try {
            const response = await requestRecords('/api/records', { cache: 'no-store' });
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
            publish();
        } catch {
            if (version === viewVersion) {
                form.hidden = true;
                status.textContent = 'Ranking temporalmente no disponible';
                retry.hidden = false;
                publish();
            }
        }
    }

    function showMenu() {
        viewVersion++;
        panel.hidden = false;
        panel.dataset.mode = 'menu';
        title.textContent = 'Top 5 mundial';
        summaryPanel.hidden = true;
        scoreLabel.hidden = true;
        replay.hidden = true;
        form.hidden = true;
        retry.hidden = true;
        restartGame = null;
        restarting = false;
        status.textContent = '';
        draw();
        publish();
        refresh();
    }

    function showGameOver(score, onRestart, summary = {}) {
        viewVersion++;
        panel.hidden = false;
        panel.dataset.mode = 'finished';
        title.textContent = 'GAME OVER';
        summaryPanel.hidden = false;
        gameScore = score;
        restartGame = onRestart;
        restarting = false;
        replay.disabled = false;
        scoreLabel.textContent = `Puntuación final: ${score}`;
        scoreLabel.hidden = false;
        waveLabel.textContent = `Oleada ${summary.wave ?? 1}`;
        bestLabel.textContent = summary.bestText ?? '';
        statsLabel.textContent = summary.statsText ?? '';
        differenceLabel.textContent = summary.differenceText ?? '';
        replay.hidden = false;
        submissionId = enabled && globalThis.crypto?.randomUUID ? crypto.randomUUID()
            : reviewApi ? '00000000-0000-4000-8000-000000000001' : null;
        form.hidden = true;
        status.textContent = 'Consultando clasificación…';
        draw();
        publish();
        refresh();
    }

    retry.addEventListener('click', refresh);
    function restart() {
        if (panel.dataset.mode !== 'finished') return false;
        if (restarting) return true;
        restarting = true;
        replay.disabled = true;
        publish();
        restartGame?.();
        return true;
    }
    replay.addEventListener('click', restart);
    panel.addEventListener('keydown', event => event.stopPropagation());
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
        publish();
        try {
            const response = await requestRecords('/api/records', {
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
            publish();
        } catch (error) {
            if (version === viewVersion)
                status.textContent = error.message + '. Reintenta el envío.';
        } finally {
            sending = false;
            form.querySelector('button').disabled = false;
            publish();
        }
    });

    window.zroadRecords = { showMenu, showGameOver, restart, refresh,
        subscribe(callback) {
            onChange = callback;
            publish();
            return () => { if (onChange === callback) onChange = null; };
        },
        hide() {
        viewVersion++;
        panel.hidden = true;
        form.hidden = true;
        retry.hidden = true;
        panel.dataset.mode = 'playing';
        publish();
    } };
})();
