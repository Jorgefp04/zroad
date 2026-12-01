// Phaser real con Playwright existente; sin control visual del escritorio.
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
        for (const width of [1100, 390, 320]) for (const reduced of [false, true]) {
            const mobile = width < 500;
            const context = await browser.newContext({ viewport: { width,
                height: mobile ? width === 320 ? 568 : 844 : 1000 },
                isMobile: mobile, hasTouch: mobile, reducedMotion: reduced ? 'reduce' : 'no-preference' });
            const page = await context.newPage(); page.setDefaultTimeout(10000);
            const errors = []; page.on('pageerror', error => errors.push(error.message));
            const ready = async () => {
                await page.waitForFunction(() => /^(PASS|FAIL):/.test(document.getElementById('result').textContent));
                assert.match(await page.locator('#result').textContent(), /^PASS: JG-28/);
            };
            await page.goto(`http://127.0.0.1:${server.address().port}/tests/review-regressions.html#JG-28`);
            await ready();
            const initial = await page.evaluate(() => ({ phaser: Phaser.VERSION,
                lead: match.entryWarningLead, delay: match.lastSpawn - match.waveStartedAt,
                visible: entryMarker.visible, text: entryMarker.text,
                tick: match.simulationTick, x: players.children.entries[0].x,
                reduced: reducedMotion }));
            assert.equal(initial.lead, 2000); assert.equal(initial.delay, 2000);
            assert.equal(initial.visible, true); assert.equal(initial.text, 'BOSS INCOMING');
            assert.equal(initial.reduced, reduced);
            await page.keyboard.press('Escape', { delay: 30 });
            await page.waitForFunction(() => match.pausedAt !== null);
            const state = () => page.evaluate(() => ({ tick: match.simulationTick,
                due: match.lastSpawn, visible: entryMarker.visible, spawned: match.zombiesSpawned }));
            const paused = await state(); await page.waitForTimeout(200);
            assert.deepEqual(await state(), paused);
            await page.locator('canvas').scrollIntoViewIfNeeded();
            await page.keyboard.press('Escape', { delay: 30 });
            if (mobile) {
                const box = await page.locator('canvas').boundingBox();
                const x = box.x + box.width * 0.5, y = box.y + box.height * 0.8;
                const cdp = await context.newCDPSession(page);
                await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
                for (let i = 1; i <= 6; i++) {
                    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove',
                        touchPoints: [{ x: x + box.width * 0.18 * i / 6, y }] });
                    await page.waitForTimeout(16);
                }
                await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
            } else {
                await page.keyboard.down('ArrowRight'); await page.waitForTimeout(150);
                await page.keyboard.up('ArrowRight');
            }
            assert.ok(await page.evaluate(x => players.children.entries[0].x > x + 20, initial.x));
            await page.waitForFunction(() => simulationTime() - match.waveStartedAt >= 1500);
            assert.ok(await page.evaluate(() => entryMarker.visible && match.zombiesSpawned === 0));
            await page.waitForFunction(() => match.zombiesSpawned === 1);
            const entered = await page.evaluate(() => {
                window.warningBoss = zombies.children.entries[0];
                return { tick: match.simulationTick, elapsed: simulationTime() - match.waveStartedAt,
                    type: warningBoss.type, x: warningBoss.x, y: warningBoss.y, visible: entryMarker.visible };
            });
            assert.equal(entered.type, 'boss'); assert.equal(entered.visible, false);
            assert.ok(entered.elapsed > 2000 && entered.elapsed < 2200);
            await page.waitForFunction(tick => match.simulationTick >= tick + 20, entered.tick);
            assert.ok(await page.evaluate(first => warningBoss.y > first.y && warningBoss.x !== first.x, entered));
            await page.locator('#replay').click(); await ready();
            assert.ok(await page.evaluate(() => entryMarker.visible && match.zombiesSpawned === 0 &&
                match.entryWarningLead === 2000 && !match.gameOver && match.gameStarted));
            await page.goto(`http://127.0.0.1:${server.address().port}/tests/review-regressions.html#JG-24`);
            await page.waitForFunction(() => /^(PASS|FAIL):/.test(document.getElementById('result').textContent));
            assert.match(await page.locator('#result').textContent(), /^PASS: JG-24/);
            assert.ok(await page.evaluate(() => match.currentWave === 6 && match.entryWarningLead === 550 &&
                entryMarker.text === 'ZOMBIES'));
            assert.deepEqual(errors, []);
            reports.push({ width, reduced, initial, entered, controls: mobile ? 'touch CDP' : 'keyboard',
                pause: 'PASS', evolution: 'PASS', replay: 'PASS', normalWarning: 'PASS', errors });
            await context.close();
        }
        const report = { result: 'PASS', reports,
            pending: ['Legibilidad visual por la persona', 'Comodidad en móvil físico'] };
        if (process.argv[2]) fs.writeFileSync(process.argv[2], JSON.stringify(report, null, 2) + '\n');
        console.log(`PASS: ${reports.length} escenarios Phaser real; aviso, controles, pausa, entrada, patrulla y repetición.`);
    } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; }).finally(() => server.close());
