// Automatización programática con Playwright del entorno; no añade dependencias.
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
        for (const mobile of [false, true]) {
            const context = await browser.newContext({ viewport: mobile ? { width: 390, height: 844 }
                : { width: 1100, height: 1000 }, isMobile: mobile, hasTouch: mobile });
            const page = await context.newPage();
            page.setDefaultTimeout(8000);
            const errors = [];
            page.on('pageerror', error => errors.push(error.message));
            await page.goto(`http://127.0.0.1:${server.address().port}/tests/review-regressions.html#PO-31`);
            await page.waitForFunction(() => /^(PASS|FAIL):/.test(document.getElementById('result').textContent));
            assert.match(await page.locator('#result').textContent(), /^PASS: PO-31/);
            const first = await page.evaluate(() => {
                window.roadPhases = new Set();
                game.scene.scenes[0].events.on('postupdate', () =>
                    window.roadPhases.add(players.children.entries[0]?.texture.key));
                return { tick: match.simulationTick, offset: roadOffset, gate: soldierPowerups[0].circle.y,
                    spike: spikeStrip.shape.y, zombie: zombies.children.entries[0].y,
                    x: players.children.entries[0].x, y: players.children.entries[0].y };
            });
            await page.waitForFunction(tick => match.simulationTick >= tick + 24, first.tick);
            const evolved = await page.evaluate(() => ({ tick: match.simulationTick, offset: roadOffset,
                gate: soldierPowerups[0].circle.y, spike: spikeStrip.shape.y,
                zombie: zombies.children.entries[0].y, phases: [...window.roadPhases],
                x: players.children.entries[0].x, y: players.children.entries[0].y,
                bullets: bullets.children.entries.length, phaser: Phaser.VERSION }));
            const ticks = evolved.tick - first.tick;
            assert.equal(evolved.gate - first.gate, ticks * 2);
            assert.equal((evolved.offset - first.offset + 128) % 128, ticks * 2 % 128);
            assert.ok(evolved.spike > first.spike && evolved.zombie > first.zombie);
            assert.equal(evolved.x, first.x); assert.equal(evolved.y, first.y);
            assert.equal(evolved.phases.length, 2); assert.ok(evolved.bullets > 0);
            await page.keyboard.press('Escape', { delay: 80 });
            await page.waitForFunction(() => match.pausedAt !== null);
            const snapshot = () => page.evaluate(() => [match.simulationTick, roadOffset,
                players.children.entries[0].texture.key, soldierPowerups[0].circle.y, spikeStrip.shape.y]);
            const paused = await snapshot();
            await page.waitForTimeout(180);
            assert.deepEqual(await snapshot(), paused);
            await page.keyboard.press('Escape', { delay: 80 });
            await page.waitForFunction(() => match.pausedAt === null);
            if (!mobile) {
                await page.keyboard.down('ArrowLeft');
                await page.waitForFunction(x => players.children.entries[0].x < x - 35, first.x);
                await page.keyboard.up('ArrowLeft');
            } else {
                await page.locator('canvas').scrollIntoViewIfNeeded();
                const coords = await page.evaluate(() => {
                    const bounds = document.querySelector('canvas').getBoundingClientRect();
                    return { x: bounds.x + bounds.width * 0.5, y: bounds.y + bounds.height * 0.8,
                        to: bounds.x + bounds.width * 0.3 };
                });
                const cdp = await context.newCDPSession(page);
                await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: coords.x, y: coords.y }] });
                for (let step = 1; step <= 10; step++) {
                    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{
                        x: coords.x + (coords.to - coords.x) * step / 10, y: coords.y }] });
                    await page.waitForTimeout(16);
                }
                await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
                assert.ok(await page.evaluate(x => players.children.entries[0].x < x - 35, first.x));
            }
            await page.evaluate(() => applyReducedMotion(true));
            const reducedOffset = await page.evaluate(() => roadOffset);
            await page.waitForTimeout(150);
            assert.equal(await page.evaluate(() => roadOffset), reducedOffset);
            assert.equal(await page.evaluate(() => players.children.entries[0].texture.key), 'soldier');
            await page.evaluate(() => applyReducedMotion(false));
            await page.waitForFunction(offset => roadOffset !== offset, reducedOffset);
            await page.locator('#replay').click();
            await page.waitForFunction(() => document.getElementById('result').textContent.startsWith('PASS: PO-31'));
            assert.ok(await page.evaluate(() => !match.gameOver && match.numSoldiers === 4 &&
                spikeStrip && soldierPowerups.length === 1 && zombies.children.entries.length === 3));
            assert.deepEqual(errors, []);
            reports.push({ control: mobile ? 'táctil CDP 390×844' : 'teclado', ...evolved,
                pause: 'PASS', reducedMotion: 'PASS', repeat: 'PASS', errors });
            await context.close();
        }
        const report = JSON.stringify({ result: 'PASS', checkedAt: new Date().toISOString(),
            browser: 'Microsoft Edge headless', reports,
            pending: ['Percepción visual del avance y pinchos a ras de asfalto', 'Comodidad en móvil físico'] }, null, 2);
        if (process.argv[2]) fs.writeFileSync(process.argv[2], report + '\n');
        console.log(report);
    } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; }).finally(() => server.close());
