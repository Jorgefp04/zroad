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
        for (const mobile of [false, true]) for (const kind of ['car', 'tire', 'cone', 'log']) {
            const context = await browser.newContext({ viewport: mobile ? { width: 390, height: 844 }
                : { width: 1100, height: 1000 }, isMobile: mobile, hasTouch: mobile });
            const page = await context.newPage(); page.setDefaultTimeout(10000);
            const errors = []; page.on('pageerror', error => errors.push(error.message));
            await page.goto(`http://127.0.0.1:${server.address().port}/tests/review-regressions.html?obstacle=${kind}#PO-32`);
            await page.waitForFunction(() => /^(PASS|FAIL):/.test(document.getElementById('result').textContent));
            assert.match(await page.locator('#result').textContent(), /^PASS: PO-32/);
            const first = await page.evaluate(() => {
                window.reviewObstacle = barricade;
                window.reviewFollower = zombies.children.entries[0];
                return { tick: match.simulationTick, y: barricade.shape.y, follower: reviewFollower.y,
                    width: barricade.shape.width, height: barricade.shape.height,
                    label: !!barricade.label, hp: barricade.health, phaser: Phaser.VERSION };
            });
            assert.equal(first.label, ['car', 'log'].includes(kind));
            if (!first.label) assert.equal(first.hp, 1);
            await page.waitForFunction(tick => match.simulationTick >= tick + 20, first.tick);
            const evolved = await page.evaluate(() => ({ tick: match.simulationTick, y: barricade.shape.y,
                follower: reviewFollower.y, bullets: bullets.children.entries.length }));
            assert.ok(evolved.y > first.y && evolved.follower > first.follower && evolved.bullets > 0);
            assert.ok(Math.abs((evolved.y - first.y) - (evolved.follower - first.follower)) < 0.001);
            await page.keyboard.press('Escape', { delay: 80 });
            await page.waitForFunction(() => match.pausedAt !== null);
            const snapshot = () => page.evaluate(() => [match.simulationTick, barricade.shape.y, reviewFollower.y]);
            const paused = await snapshot(); await page.waitForTimeout(150);
            assert.deepEqual(await snapshot(), paused);
            await page.keyboard.press('Escape', { delay: 80 });
            await page.waitForFunction(() => match.pausedAt === null);
            if (!mobile) {
                const target = await page.evaluate(() => barricade.shape.x);
                await page.keyboard.down('ArrowLeft');
                await page.waitForFunction(x => players.children.entries[0].x <= x + 3, target);
                await page.keyboard.up('ArrowLeft');
            } else {
                await page.locator('canvas').scrollIntoViewIfNeeded();
                const coords = await page.evaluate(() => {
                    const b = document.querySelector('canvas').getBoundingClientRect();
                    return { x: b.x + b.width * 0.5, y: b.y + b.height * 0.8,
                        delta: (barricade.shape.x - players.children.entries[0].x) * b.width / GAME_WIDTH };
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
            assert.ok(await page.evaluate(() => Math.abs(players.children.entries[0].x - reviewObstacle.shape.x) < 10));
            await page.waitForFunction(() => !reviewObstacle.shape.active);
            const freed = await page.evaluate(() => ({ tick: match.simulationTick, y: reviewFollower.y,
                hp: reviewObstacle.health, alive: !match.gameOver, lives: match.lives, score: match.score,
                labelCleaned: !reviewObstacle.label || !reviewObstacle.label.active }));
            assert.equal(freed.hp, 0); assert.equal(freed.alive, true);
            assert.equal(freed.lives, 3); assert.equal(freed.labelCleaned, true); assert.equal(freed.score, 0);
            // Apartarse para observar que el perseguidor queda libre sin matarlo.
            await page.keyboard.down('ArrowRight');
            await page.waitForFunction(tick => match.simulationTick >= tick + 18, freed.tick);
            await page.keyboard.up('ArrowRight');
            const advanced = await page.evaluate(() => ({ tick: match.simulationTick, y: reviewFollower.y }));
            assert.ok((advanced.y - freed.y) / (advanced.tick - freed.tick) > 1.8);
            await page.locator('#replay').click();
            await page.waitForFunction(() => document.getElementById('result').textContent.startsWith('PASS: PO-32'));
            assert.ok(await page.evaluate(kind => barricade?.kind === kind && !match.gameOver &&
                zombies.children.entries.length === 2, kind));
            assert.deepEqual(errors, []);
            reports.push({ kind, control: mobile ? 'táctil CDP 390×844' : 'teclado', first, evolved,
                destroyedByAutomaticShots: freed, freedFollower: advanced, pause: 'PASS', repeat: 'PASS', errors });
            await context.close();
        }
        const report = JSON.stringify({ result: 'PASS', checkedAt: new Date().toISOString(),
            browser: 'Microsoft Edge headless', reports,
            pending: ['Reconocimiento visual de coches, ruedas, conos y troncos', 'Comodidad en móvil físico',
                'Balance durante partidas completas'] }, null, 2);
        if (process.argv[2]) fs.writeFileSync(process.argv[2], report + '\n');
        console.log(report);
    } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; }).finally(() => server.close());
