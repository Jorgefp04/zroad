// Integración programática en Edge headless, sin capturas ni control del escritorio.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const os = require('node:os');
const path = require('node:path');
const { spawn } = require('node:child_process');

const root = path.resolve(__dirname, '..');
const edge = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
const server = http.createServer((request, response) => {
    const file = path.resolve(root, '.' + decodeURIComponent(new URL(request.url, 'http://localhost').pathname));
    if (!file.startsWith(root + path.sep)) return response.writeHead(403).end();
    fs.readFile(file, (error, content) => {
        if (error) return response.writeHead(404).end();
        response.setHeader('Content-Type', file.endsWith('.js') ? 'text/javascript'
            : file.endsWith('.css') ? 'text/css' : 'text/html; charset=utf-8');
        response.end(content);
    });
});

async function waitFor(check, label, timeout = 12000) {
    const deadline = Date.now() + timeout;
    while (Date.now() < deadline) {
        const result = await check();
        if (result) return result;
        await sleep(80);
    }
    throw Error('Tiempo agotado: ' + label);
}

async function connectToPage(port) {
    const targets = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
    const target = targets.find(item => item.type === 'page' && item.url.includes('review-regressions'));
    if (!target) return null;
    const socket = new WebSocket(target.webSocketDebuggerUrl);
    await new Promise((resolve, reject) => {
        socket.addEventListener('open', resolve, { once: true });
        socket.addEventListener('error', reject, { once: true });
    });
    let id = 0;
    const pending = new Map();
    socket.addEventListener('message', event => {
        const message = JSON.parse(event.data);
        if (!message.id || !pending.has(message.id)) return;
        const { resolve, reject } = pending.get(message.id);
        pending.delete(message.id);
        if (message.error) reject(Error(message.error.message));
        else resolve(message.result);
    });
    const command = (method, params = {}) => new Promise((resolve, reject) => {
        const nextId = ++id;
        pending.set(nextId, { resolve, reject });
        socket.send(JSON.stringify({ id: nextId, method, params }));
    });
    const evaluate = async expression => {
        const result = await command('Runtime.evaluate', { expression, returnByValue: true });
        if (result.exceptionDetails) throw Error(result.exceptionDetails.text);
        return result.result.value;
    };
    return { socket, evaluate, command };
}

(async () => {
    let browser;
    let activeSocket;
    await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
    try {
        for (const id of ['JG-116', 'JG-91', 'JG-113']) {
            const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'zroad-review-'));
            const url = `http://127.0.0.1:${server.address().port}/tests/review-regressions.html` +
                (id === 'JG-91' ? '?seed=91&stage=advanced&wave=16&soldiers=8' :
                    id === 'JG-116' ? '?seed=116' : '?seed=113&stage=advanced&wave=10') + '#' + id;
            browser = spawn(edge, ['--headless=new', '--disable-gpu', '--window-size=1280,1000', '--no-first-run',
                '--no-default-browser-check', '--remote-debugging-port=0',
                '--user-data-dir=' + profile, url], { windowsHide: true, stdio: 'ignore' });
            const portFile = path.join(profile, 'DevToolsActivePort');
            const port = await waitFor(() => fs.existsSync(portFile) &&
                Number(fs.readFileSync(portFile, 'utf8').split(/\r?\n/)[0]), 'DevToolsActivePort');
            const client = await waitFor(() => connectToPage(port).catch(() => null), 'pestaña');
            const { evaluate, command } = client;
            activeSocket = client.socket;
            const result = await waitFor(async () => {
                const text = await evaluate("document.getElementById('result')?.textContent || ''");
                return /^(PASS|FAIL):/.test(text) ? text : null;
            }, id);
            assert.match(result, new RegExp('^PASS: ' + id));
            if (id === 'JG-116') {
                assert.equal(await evaluate('barricade?.kind'), 'cone');
                assert.equal(await evaluate('match.score'), 0);
                await evaluate('hitBarricade.call(game.scene.scenes[0], {damage: 1, destroy(){}})');
                assert.equal(await evaluate('match.score'), 2);
                assert.equal(await evaluate('scoreText.text'), 'Score: 2');
                await evaluate('damageBarricade.call(game.scene.scenes[0], 10)');
                assert.equal(await evaluate('match.score'), 2, 'No duplicar un obstáculo destruido');
                await waitFor(async () => await evaluate('!document.querySelector("#replay + button").disabled'),
                    'siguiente obstáculo disponible');
                assert.equal(await evaluate('(() => { document.querySelector("#replay + button").click(); return barricade?.kind; })()'), 'tire');
                await evaluate('hitBarricade.call(game.scene.scenes[0], {damage: 1, destroy(){}})');
                assert.equal(await evaluate('match.score'), 5);
                assert.equal(await evaluate('scoreText.text'), 'Score: 5');
            } else if (id === 'JG-91') {
                assert.equal(await evaluate('roadSection?.kind'), 'tunnel');
                assert.equal(await evaluate('roadSection?.tunnelSpike?.lane'), 2);
                const before = await evaluate('match.simulationTick');
                await sleep(220);
                assert.ok(await evaluate('match.simulationTick') > before, 'Debe avanzar la partida');
                const startX = await evaluate('players.children.entries[0].x');
                await command('Input.dispatchKeyEvent', { type: 'keyDown', key: 'ArrowRight',
                    code: 'ArrowRight', windowsVirtualKeyCode: 39 });
                await waitFor(async () => await evaluate('players.children.entries[0].x') > startX + 2,
                    'movimiento por teclado');
                await command('Input.dispatchKeyEvent', { type: 'keyUp', key: 'ArrowRight',
                    code: 'ArrowRight', windowsVirtualKeyCode: 39 });
                await evaluate("game.canvas.scrollIntoView({ block: 'center' })");
                const pointer = await evaluate(`(() => {
                    const box = game.canvas.getBoundingClientRect();
                    return { x: box.x + box.width / 2, y: box.y + box.height * 0.8,
                        dx: box.width * 0.12 };
                })()`);
                const pointerStartX = await evaluate('players.children.entries[0].x');
                const element = await evaluate(`document.elementFromPoint(${pointer.x},${pointer.y})?.tagName`);
                await command('Input.dispatchMouseEvent', { type: 'mousePressed',
                    x: pointer.x, y: pointer.y, button: 'left', clickCount: 1 });
                await sleep(80);
                const pointerDownId = await evaluate('match.dragPointerId');
                await command('Input.dispatchMouseEvent', { type: 'mouseMoved',
                    x: pointer.x - pointer.dx, y: pointer.y, button: 'left', buttons: 1 });
                await sleep(80);
                const pointerMovedX = await evaluate('players.children.entries[0].x');
                await command('Input.dispatchMouseEvent', { type: 'mouseReleased',
                    x: pointer.x - pointer.dx, y: pointer.y, button: 'left', clickCount: 1 });
                const pointerEndX = await evaluate('players.children.entries[0].x');
                assert.ok(pointerEndX < pointerStartX,
                    'Debe responder al arrastre: ' + JSON.stringify({ pointerStartX, pointerEndX,
                        pointerDownId, pointerMovedX, element, pointer }));
                await evaluate('togglePause.call(game.scene.scenes[0])');
                const paused = await evaluate('match.simulationTick');
                await sleep(180);
                assert.equal(await evaluate('match.simulationTick'), paused);
                await evaluate('togglePause.call(game.scene.scenes[0])');
                await evaluate("document.getElementById('replay').click()");
                await waitFor(async () => (await evaluate("document.getElementById('result')?.textContent || ''"))
                    .startsWith('PASS: JG-91'), 'repetición JG-91');
            } else {
                await evaluate('openBossReward.call(game.scene.scenes[0])');
                await waitFor(async () => await evaluate("match.bossRewardOptions.includes('turret')"),
                    'opción de torreta');
                await evaluate("chooseBossReward.call(game.scene.scenes[0], 'turret')");
                assert.equal(await evaluate('match.turretPlacementPending'), true);
                await evaluate('finishTurretChoice.call(game.scene.scenes[0], 4)');
                assert.equal(await evaluate('turrets.length'), 1);
            }
            console.log(id + ': PASS en Phaser ' + await evaluate('Phaser.VERSION'));
            client.socket.close();
            activeSocket = null;
            browser.kill();
            browser = null;
        }
    } finally {
        activeSocket?.close();
        browser?.kill();
        server.closeAllConnections();
        server.close();
    }
})().catch(error => { console.error(error); process.exitCode = 1; });
