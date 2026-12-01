// Automatización programática de Phaser real, sin control visual del escritorio.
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
        for (const mobile of [false, true]) for (const wave of [3, 7]) {
            const context = await browser.newContext({ viewport: mobile ? { width: 390, height: 844 }
                : { width: 1100, height: 1000 }, isMobile: mobile, hasTouch: mobile });
            const page = await context.newPage(); page.setDefaultTimeout(20000);
            const errors = []; page.on('pageerror', e => errors.push(e.message));
            await page.goto(`http://127.0.0.1:${server.address().port}/tests/review-regressions.html?wave=${wave}#JG-68`);
            await page.waitForFunction(() => document.getElementById('result').textContent.startsWith('PASS: JG-68'));
            const initial = await page.evaluate(() => ({ tick: match.simulationTick, lives: match.lives,
                hasMedkit: hasPickup(PICKUP_TYPES.MEDKIT),
                due: match.waveObjects.find(e => e.type === 'medkit').due, phaser: Phaser.VERSION }));
            assert.equal(initial.hasMedkit, false); assert.equal(initial.lives, 2);
            // La pausa anterior a la entrada tampoco consume la espera.
            await page.keyboard.press('Escape', { delay: 60 });
            await page.waitForFunction(() => match.pausedAt !== null);
            const paused = await page.evaluate(() => match.simulationTick);
            await page.waitForTimeout(180);
            assert.equal(await page.evaluate(() => match.simulationTick), paused);
            await page.keyboard.press('Escape', { delay: 60 });
            await page.waitForFunction(() => hasPickup(PICKUP_TYPES.MEDKIT));
            const entered = await page.evaluate(() => {
                window.reviewMedkit = powerups.children.entries.find(p => p.powerupType === PICKUP_TYPES.MEDKIT);
                return { tick: match.simulationTick, time: simulationTime(), y: reviewMedkit.y,
                    x: reviewMedkit.x, reserved: getConcentratedZombieLane(), lane: getCollisionLane(reviewMedkit.x) };
            });
            assert.ok(entered.time >= initial.due && entered.y < 30);
            assert.notEqual(entered.lane, entered.reserved);
            await page.waitForFunction(tick => match.simulationTick >= tick + 20, entered.tick);
            const evolved = await page.evaluate(() => ({ tick: match.simulationTick, y: reviewMedkit.y,
                shots: bullets.children.entries.length }));
            assert.ok(evolved.y > entered.y && evolved.shots > 0);
            if (!mobile) {
                const direction = await page.evaluate(() => reviewMedkit.x < players.children.entries[0].x ? 'ArrowLeft' : 'ArrowRight');
                await page.keyboard.down(direction);
                await page.waitForFunction(() => Math.abs(players.children.entries[0].x - reviewMedkit.x) <= PLAYER_SPEED);
                await page.keyboard.up(direction);
            } else {
                await page.locator('canvas').scrollIntoViewIfNeeded();
                const coords = await page.evaluate(() => {
                    const b = document.querySelector('canvas').getBoundingClientRect();
                    return { x: b.x + b.width / 2, y: b.y + b.height * 0.8,
                        delta: (reviewMedkit.x - players.children.entries[0].x) * b.width / GAME_WIDTH };
                });
                const cdp = await context.newCDPSession(page);
                await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: coords.x, y: coords.y }] });
                for (let step = 1; step <= 10; step++) {
                    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{
                        x: coords.x + coords.delta * step / 10, y: coords.y }] });
                    await page.waitForTimeout(16);
                }
                await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
            }
            await page.waitForFunction(() => match.lives === 3 && !reviewMedkit.active);
            const collected = await page.evaluate(() => ({ tick: match.simulationTick, lives: match.lives,
                recovered: match.livesRecovered, consumed: match.medkitSpawnedThisWave, marker: medkitMarker.visible }));
            assert.equal(collected.recovered, 1); assert.equal(collected.consumed, true); assert.equal(collected.marker, false);
            await page.waitForTimeout(350);
            assert.equal(await page.evaluate(() => hasPickup(PICKUP_TYPES.MEDKIT)), false);
            await page.locator('#replay').click();
            await page.waitForFunction(() => document.getElementById('result').textContent.startsWith('PASS: JG-68'));
            assert.ok(await page.evaluate(() => match.lives === 2 && !match.medkitSpawnedThisWave &&
                !hasPickup(PICKUP_TYPES.MEDKIT) && match.gameStarted && !match.gameOver));
            assert.deepEqual(errors, []);
            reports.push({ wave, control: mobile ? 'táctil CDP 390×844' : 'teclado', initial, entered, evolved,
                collected, pause: 'PASS', repeat: 'PASS', errors });
            await context.close();
        }
        const historical = [];
        for (const id of ['JG-35', 'JG-37', 'JG-53']) {
            const page = await browser.newPage();
            await page.goto(`http://127.0.0.1:${server.address().port}/tests/review-regressions.html#${id}`);
            await page.waitForFunction(() => /^(PASS|FAIL):/.test(document.getElementById('result').textContent));
            const result = await page.locator('#result').textContent();
            assert.match(result, new RegExp('^PASS: ' + id));
            historical.push({ id, result });
            await page.close();
        }
        const report = { result: 'PASS', checkedAt: new Date().toISOString(), browser: 'Edge headless', reports, historical,
            pending: ['Revisión visual del descenso y del aviso', 'Comodidad en móvil físico', 'Balance en partida completa'] };
        if (process.argv[2]) fs.writeFileSync(process.argv[2], JSON.stringify(report, null, 2) + '\n');
        console.log(JSON.stringify(report, null, 2));
    } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; }).finally(() => server.close());
