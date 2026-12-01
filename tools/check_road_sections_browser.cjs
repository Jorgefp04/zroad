// Phaser local y Playwright del runtime existente. Sin Computer Use ni capturas.
const { chromium } = require('playwright');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const root = path.resolve(__dirname, '..');
const server = http.createServer((req, res) => {
    const file = path.resolve(root, '.' + new URL(req.url, 'http://localhost').pathname);
    if (!file.startsWith(root + path.sep)) { res.writeHead(403).end(); return; }
    fs.readFile(file, (error, data) => {
        if (error) { res.writeHead(404).end(); return; }
        res.setHeader('Content-Type', file.endsWith('.js') ? 'text/javascript'
            : file.endsWith('.css') ? 'text/css' : 'text/html; charset=utf-8');
        res.end(data);
    });
});
(async () => {
    await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
    const browser = await chromium.launch({ channel: 'msedge', headless: true });
    const reports = [];
    try {
        // Cada tamaño usa sus propias escenas; las tres ejecuciones son independientes.
        await Promise.all([{ width: 1100, height: 1000 }, { width: 390, height: 844 },
            { width: 320, height: 568 }].map(async viewport => {
            const mobile = viewport.width < 761;
            const context = await browser.newContext({ viewport, isMobile: mobile, hasTouch: mobile });
            const page = await context.newPage(); page.setDefaultTimeout(15000);
            const errors = []; page.on('pageerror', error => errors.push(error.message));
            const cdp = mobile ? await context.newCDPSession(page) : null;
            const open = async kind => {
                await page.goto(`http://127.0.0.1:${server.address().port}/tests/review-regressions.html?section=${kind}#PO-33`);
                await page.waitForFunction(() => /^(PASS|FAIL):/.test(document.getElementById('result').textContent));
                assert.match(await page.locator('#result').textContent(), /^PASS: PO-33/);
                await page.locator('canvas').scrollIntoViewIfNeeded();
            };
            const move = async (direction, hold = 0, fraction = 0.8) => {
                if (!mobile) {
                    await page.keyboard.down(direction < 0 ? 'ArrowLeft' : 'ArrowRight');
                    await page.waitForTimeout(hold || 650);
                    await page.keyboard.up(direction < 0 ? 'ArrowLeft' : 'ArrowRight');
                } else {
                    const b = await page.locator('canvas').boundingBox();
                    const start = { x: b.x + b.width * (direction < 0 ? 0.9 : 0.1), y: b.y + b.height * 0.8 };
                    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [start] });
                    for (let i = 1; i <= 12; i++) {
                        await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{
                            x: start.x + direction * b.width * fraction * i / 12, y: start.y }] });
                        await page.waitForTimeout(16);
                    }
                    if (hold) await page.waitForTimeout(hold);
                    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
                }
            };
            for (const kind of ['tunnel', 'rail', 'cut', 'damage']) {
                await open(kind);
                const initial = await page.evaluate(() => ({ tick: match.simulationTick, phaser: Phaser.VERSION,
                    y: roadSection?.y ?? spikeStrip.shape.y, soldiers: match.numSoldiers }));
                await page.waitForFunction(tick => match.simulationTick >= tick + 20, initial.tick);
                assert.ok(await page.evaluate(y => (roadSection?.y ?? spikeStrip.shape.y) > y &&
                    bullets.children.entries.length > 0, initial.y));
                await page.keyboard.press('Escape', { delay: 50 });
                await page.waitForFunction(() => match.pausedAt !== null);
                const snapshot = () => page.evaluate(() => [match.simulationTick, roadSection?.y ?? spikeStrip?.shape.y,
                    match.numSoldiers]);
                const paused = await snapshot(); await page.waitForTimeout(120); assert.deepEqual(await snapshot(), paused);
                await page.keyboard.press('Escape', { delay: 50 });
                await page.waitForFunction(() => match.pausedAt === null);
                let result;
                if (kind === 'tunnel' || kind === 'rail') {
                    await page.waitForFunction(() => roadSection.y + roadSection.height / 2 > 700);
                    const steps = [];
                    for (const direction of [-1, 1]) {
                        if (mobile) await move(direction, 350);
                        await move(direction, 1100);
                        const state = await page.evaluate(() => ({ count: match.numSoldiers, losses: match.roadLosses,
                            step: match.edgeFormationStep, edge: match.formationEdge,
                            left: getFormationBounds(players.children.entries).left,
                            right: getFormationBounds(players.children.entries).right }));
                        assert.equal(state.count, 8); assert.equal(state.losses, 0);
                        assert.ok(state.step > 0, JSON.stringify({ viewport, kind, direction, state }));
                        assert.equal(state.edge, direction);
                        assert.ok(state.left >= (kind === 'rail' ? 208 : 104) - 1e-6 && state.right <= (kind === 'rail' ? 520 : 416) + 1e-6);
                        steps.push(state);
                    }
                    await page.waitForFunction(() => !roadSection);
                    await move(kind === 'rail' ? -1 : 1, 700);
                    assert.ok(await page.evaluate(kind => kind === 'rail'
                        ? getFormationBounds(players.children.entries).left < 208
                        : getFormationBounds(players.children.entries).right > 416, kind));
                    result = { wallsAndCoupling: steps, fullWidthAfterExit: true };
                } else {
                    // Salvar a todo el grupo antes de que llegue el peligro, después cruzarlo de lado.
                    await move(-1);
                    assert.equal(await page.evaluate(() => match.numSoldiers), 8);
                    // Desplegar primero la fila acoplada, todavía lejos del peligro.
                    if (mobile) await move(1, 0, 0.02);
                    await page.waitForFunction(() => (roadSection
                        ? Math.abs(roadSection.y - 650) < 35 : Math.abs(spikeStrip.shape.y - 650) < 12));
                    await move(1, 700);
                    assert.ok(await page.evaluate(() => match.numSoldiers < 8));
                    result = await page.evaluate(() => ({ soldiers: match.numSoldiers,
                        falls: match.roadLosses, damagedAsphalt: match.spikeLosses, gameOver: match.gameOver }));
                    assert.ok(kind === 'cut' ? result.falls > 0 : result.damagedAsphalt > 0);
                }
                await page.locator('#replay').click();
                await page.waitForFunction(() => document.getElementById('result').textContent.startsWith('PASS: PO-33'));
                assert.equal(await page.evaluate(() => match.numSoldiers), 8);
                assert.equal(await page.evaluate(() => match.roadLosses + match.spikeLosses), 0);
                // Entrada fuera del paso: pérdidas sin movimiento ni teletransporte al interior.
                if (kind === 'tunnel' || kind === 'rail') {
                    await page.locator('canvas').scrollIntoViewIfNeeded();
                    await move(-1);
                    await page.waitForFunction(() => match.roadLosses > 0);
                    assert.equal(await page.evaluate(() => match.lives), 3);
                    result.entryFalls = await page.evaluate(() => match.roadLosses);
                }
                reports.push({ viewport, control: mobile ? 'táctil CDP' : 'teclado', kind,
                    initial, evolution: 'PASS', pause: 'PASS', repeat: 'PASS', result });
                console.log(`PASS ${viewport.width} ${kind}`);
            }
            for (const columns of [2, 3, 4]) for (let rows = 1; rows <= 5; rows++) {
                await open(`damage&columns=${columns}&rows=${rows}`);
                const size = await page.evaluate(() => ({ width: spikeStrip.shape.width,
                    height: spikeStrip.shape.height, y: spikeStrip.shape.y, tick: match.simulationTick }));
                assert.equal(size.width, columns * 24); assert.equal(size.height, rows * 30);
                await page.waitForFunction(tick => match.simulationTick >= tick + 20, size.tick);
                assert.ok(await page.evaluate(y => spikeStrip.shape.y > y, size.y));
                reports.push({ viewport, columns, rows, dimensions: size, evolution: 'PASS' });
            }
            for (const wave of [6, 7, 8]) {
                await page.goto(`http://127.0.0.1:${server.address().port}/index.html`);
                await page.waitForFunction(() => typeof menuOverlay !== 'undefined' && menuOverlay);
                await page.keyboard.press('Enter', { delay: 50 });
                await page.evaluate(wave => {
                    match.currentWave = wave - 1;
                    advanceWave.call(game.scene.scenes[0]);
                    match.numSoldiers = 8;
                    updateSoldiersFormation.call(game.scene.scenes[0]);
                }, wave);
                await page.waitForFunction(() => roadSection !== null);
                const entry = await page.evaluate(() => ({ tick: match.simulationTick, y: roadSection.y }));
                await page.waitForFunction(tick => match.simulationTick >= tick + 20, entry.tick);
                const natural = await page.evaluate(() => ({ kind: roadSection.kind, y: roadSection.y,
                    enemies: zombies.children.entries.length, bullets: bullets.children.entries.length,
                    objects: match.waveObjects.length, alive: !match.gameOver }));
                assert.equal(natural.kind, ['cut', 'tunnel', 'rail'][wave - 6]);
                assert.ok(natural.y > entry.y && natural.enemies > 0 && natural.bullets > 0 && natural.alive);
                reports.push({ viewport, wave, naturalGenerator: natural });
                console.log(`PASS ${viewport.width} natural wave ${wave}`);
            }
            assert.deepEqual(errors, []);
            await context.close();
        }));
        const report = { result: 'PASS', checkedAt: new Date().toISOString(),
            browser: 'Microsoft Edge headless', reports,
            pending: ['Aspecto de túnel, barandilla, cortes y asfalto dañado', 'Legibilidad de avisos',
                'Comodidad en móvil físico', 'Balance durante partidas completas'] };
        if (process.argv[2]) fs.writeFileSync(process.argv[2], JSON.stringify(report, null, 2) + '\n');
        console.log(`PASS: ${reports.length} escenarios Phaser reales`);
    } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; }).finally(() => server.close());
