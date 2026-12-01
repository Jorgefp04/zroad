// Phaser real con automatización programática; no controla el escritorio.
const { chromium } = require('playwright');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const root = path.resolve(__dirname, '..');
const server = http.createServer((req, res) => {
    const file = path.resolve(root, '.' + new URL(req.url, 'http://localhost').pathname);
    if (!file.startsWith(root + path.sep)) return res.writeHead(403).end();
    fs.readFile(file, (error, data) => {
        if (error) return res.writeHead(404).end();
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
            const page = await context.newPage(); page.setDefaultTimeout(15000);
            const errors = []; page.on('pageerror', error => errors.push(error.message));
            const ready = async () => {
                await page.waitForFunction(() => /^(PASS|FAIL):/.test(document.getElementById('result').textContent));
                assert.match(await page.locator('#result').textContent(), /^PASS: JG-78/);
            };
            await page.goto(`http://127.0.0.1:${server.address().port}/tests/review-regressions.html#JG-78`);
            await ready();
            const initial = await page.evaluate(() => ({ y: roadSection.y, tick: match.simulationTick, phaser: Phaser.VERSION }));
            await page.waitForFunction(() => roadSection?.bridgeState === 'open');
            const opened = await page.evaluate(() => ({ y: roadSection.y, tick: match.simulationTick,
                health: roadSection.bridgeHealth, closes: roadSection.bridgeClosesAt,
                safe: !roadBlocksSweep(players.children.entries[0]) }));
            assert.ok(opened.y > initial.y && opened.tick > initial.tick && opened.safe);
            assert.equal(opened.health, 0);
            // La pausa conserva el reloj del puente.
            await page.keyboard.press('Escape');
            await page.waitForFunction(() => match.pausedAt !== null);
            const paused = await page.evaluate(() => [match.simulationTick, roadSection.bridgeClosesAt]);
            await page.waitForTimeout(180);
            assert.deepEqual(await page.evaluate(() => [match.simulationTick, roadSection.bridgeClosesAt]), paused);
            await page.keyboard.press('Escape');
            await page.waitForFunction(() => match.pausedAt === null);
            // Permitir que el soldado cruce sobre el tablero antes de salir del carril.
            await page.waitForFunction(() => roadOverlaps(players.children.entries[0].y, PLAYER_HEIGHT));
            assert.equal(await page.evaluate(() => match.roadLosses), 0);
            if (!mobile) {
                await page.keyboard.down('ArrowLeft');
                await page.waitForFunction(() => players.children.entries[0].x < 170);
                await page.keyboard.up('ArrowLeft');
            } else {
                await page.locator('canvas').scrollIntoViewIfNeeded();
                const b = await page.locator('canvas').boundingBox();
                const cdp = await context.newCDPSession(page);
                const x = b.x + b.width * 0.5, y = b.y + b.height * 0.85;
                await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
                for (let n = 1; n <= 10; n++) {
                    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x - b.width * 0.3 * n / 10, y }] });
                    await page.waitForTimeout(20);
                }
                await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
                assert.ok(await page.evaluate(() => players.children.entries[0].x < 170));
            }
            await page.waitForFunction(() => roadSection?.marker.text.includes('CLOSING!'));
            const warning = await page.evaluate(() => ({ tick: match.simulationTick, text: roadSection.marker.text,
                visible: roadSection.marker.visible }));
            assert.ok(warning.visible);
            await page.waitForFunction(() => roadSection?.bridgeState === 'closed');
            const closed = await page.evaluate(() => ({ tick: match.simulationTick, losses: match.roadLosses,
                blocked: roadBlocksSweep({ x: 260, y: roadSection.y, width: 20, height: 37 }),
                alternate: roadBlocksSweep({ x: 52, y: roadSection.y, width: 20, height: 37 }),
                gameOver: match.gameOver }));
            assert.ok(closed.blocked && !closed.alternate && !closed.gameOver);
            assert.equal(closed.losses, 0);
            await page.locator('#replay').click(); await ready();
            await page.waitForFunction(() => roadSection?.bridgeState === 'open');
            // Quedarse en el puente al cerrarse conserva el peligro real del hueco.
            await page.waitForFunction(() => match.gameOver);
            assert.equal(await page.evaluate(() => match.roadLosses), 1);
            assert.deepEqual(errors, []);
            reports.push({ width, control: mobile ? 'touch CDP' : 'keyboard', initial, opened, warning, closed,
                pause: 'PASS', replay: 'PASS', closureLoss: 'PASS', errors });
            await context.close();
        }
        const report = JSON.stringify({ result: 'PASS', reports,
            pending: ['Revisión visual por la persona', 'Comodidad en móvil físico', 'Balance en partida completa'] }, null, 2);
        if (process.argv[2]) fs.writeFileSync(process.argv[2], report + '\n');
        console.log(report);
    } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; }).finally(() => server.close());
