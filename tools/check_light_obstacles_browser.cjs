// Automatización programática, Phaser local real; Playwright del runtime existente.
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
        for (const width of [1100, 390, 320]) {
            const mobile = width < 500;
            const context = await browser.newContext({ viewport: { width, height: mobile ? 844 : 1000 },
                isMobile: mobile, hasTouch: mobile });
            const page = await context.newPage(); page.setDefaultTimeout(20000);
            const errors = []; page.on('pageerror', error => errors.push(error.message));
            await page.goto(`http://127.0.0.1:${server.address().port}/tests/review-regressions.html#JG-85`);
            await page.waitForFunction(() => /^(PASS|FAIL):/.test(document.getElementById('result').textContent));
            assert.match(await page.locator('#result').textContent(), /^PASS: JG-85/);
            await page.waitForFunction(() => barricade?.kind === 'cone');
            const first = await page.evaluate(() => {
                window.firstObstacle = barricade;
                return { kind: barricade.kind, y: barricade.shape.y, tick: match.simulationTick,
                    x: players.children.entries[0].x, phaser: Phaser.VERSION, hp: barricade.health };
            });
            await page.waitForFunction(tick => match.simulationTick > tick + 15, first.tick);
            assert.ok(await page.evaluate(y => firstObstacle.shape.y > y, first.y));
            const target = await page.evaluate(() => firstObstacle.shape.x);
            if (!mobile) {
                const key = target < first.x ? 'ArrowLeft' : 'ArrowRight';
                await page.keyboard.down(key);
                await page.waitForFunction(x => Math.abs(players.children.entries[0].x - x) < 5, target);
                await page.keyboard.up(key);
            } else {
                await page.locator('canvas').scrollIntoViewIfNeeded();
                const coords = await page.evaluate(x => {
                    const b = document.querySelector('canvas').getBoundingClientRect();
                    return { x: b.x + b.width / 2, y: b.y + b.height * 0.8,
                        delta: (x - players.children.entries[0].x) * b.width / GAME_WIDTH };
                }, target);
                const cdp = await context.newCDPSession(page);
                await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: coords.x, y: coords.y }] });
                for (let i = 1; i <= 10; i++) {
                    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{
                        x: coords.x + coords.delta * i / 10, y: coords.y }] });
                    await page.waitForTimeout(16);
                }
                await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
            }
            assert.ok(await page.evaluate(x => Math.abs(players.children.entries[0].x - x) < 10, target));
            await page.waitForFunction(() => !firstObstacle.shape.active);
            assert.equal(await page.evaluate(() => firstObstacle.health), 0);
            await page.waitForFunction(() => barricade?.kind === 'tire');
            const second = await page.evaluate(() => ({ kind: barricade.kind, tick: match.simulationTick,
                hp: barricade.health, lives: match.lives }));
            assert.equal(second.hp, 1); assert.equal(second.lives, 3);
            await page.keyboard.press('Escape', { delay: 80 });
            await page.waitForFunction(() => match.pausedAt !== null);
            const paused = await page.evaluate(() => [match.simulationTick, barricade.shape.y, lightObstacleIndex]);
            await page.waitForTimeout(180);
            assert.deepEqual(await page.evaluate(() => [match.simulationTick, barricade.shape.y, lightObstacleIndex]), paused);
            await page.keyboard.press('Escape', { delay: 80 });
            await page.waitForFunction(() => match.pausedAt === null);
            try { await page.waitForFunction(() => barricade?.kind === 'cone'); }
            catch (error) {
                console.error(await page.evaluate(() => ({ tick: match.simulationTick, gameOver: match.gameOver,
                    paused: match.pausedAt, obstacle: barricade && { kind: barricade.kind, y: barricade.shape.y },
                    next: nextLightObstacleAt, wave: match.currentWave, events: match.waveObjects, errors: document.getElementById('result').textContent })));
                throw error;
            }
            assert.ok(await page.evaluate(() => lightObstacleIndex >= 3 && !match.gameOver));
            await page.locator('#replay').click();
            await page.waitForFunction(() => document.getElementById('result').textContent.startsWith('PASS: JG-85'));
            await page.waitForFunction(() => barricade?.kind === 'cone');
            assert.equal(await page.evaluate(() => lightObstacleIndex), 1);
            assert.deepEqual(errors, []);
            reports.push({ width, control: mobile ? 'táctil CDP' : 'teclado', first, second,
                movement: 'PASS', automaticShotDestruction: 'PASS', alternatingReplenishment: 'PASS',
                pause: 'PASS', replay: 'PASS', errors });
            await context.close();
        }
        const report = { result: 'PASS', checkedAt: new Date().toISOString(), browser: 'Edge headless',
            reports, pending: ['Aspecto y densidad visual', 'Comodidad en móvil físico', 'Balance en partidas completas'] };
        if (process.argv[2]) fs.writeFileSync(process.argv[2], JSON.stringify(report, null, 2) + '\n');
        console.log(JSON.stringify(report, null, 2));
    } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; }).finally(() => server.close());
