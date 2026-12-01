// Usa Playwright disponible en el entorno, sin añadir dependencias al proyecto.
// NODE_PATH debe apuntar al node_modules del runtime si no está instalado globalmente.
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
            const context = await browser.newContext({ viewport: mobile ? { width: 390, height: 844 } :
                { width: 1100, height: 1000 }, isMobile: mobile, hasTouch: mobile });
            const page = await context.newPage();
            const errors = [];
            page.on('pageerror', error => errors.push(error.message));
            await page.goto(`http://127.0.0.1:${server.address().port}/tests/review-regressions.html#JG-66`);
            await page.waitForFunction(() => document.getElementById('result').textContent.startsWith('PASS:') ||
                document.getElementById('result').textContent.startsWith('FAIL:'));
            assert.match(await page.locator('#result').textContent(), /^PASS: JG-66/);
            page.setDefaultTimeout(8000);
            await page.locator('#replay').click();
            const before = await page.evaluate(() => ({ tick: match.simulationTick, y: barrel.shape.y }));
            await page.waitForFunction(tick => match.simulationTick > tick + 5, before.tick);
            assert.ok(await page.evaluate(y => barrel.shape.y > y, before.y));
            await page.evaluate(() => togglePause.call(game.scene.scenes[0]));
            const paused = await page.evaluate(() => [match.simulationTick, barrel.shape.y]);
            await page.waitForTimeout(150);
            assert.deepEqual(await page.evaluate(() => [match.simulationTick, barrel.shape.y]), paused);
            await page.evaluate(() => togglePause.call(game.scene.scenes[0]));
            await page.locator('#replay').click();
            if (!mobile) {
                await page.keyboard.down('ArrowRight');
                await page.waitForFunction(() => players.children.entries[0].x >= barrel.shape.x - 4);
                await page.keyboard.up('ArrowRight');
            } else {
                await page.locator('canvas').scrollIntoViewIfNeeded();
                const coords = await page.evaluate(() => {
                    const rect = game.canvas.getBoundingClientRect();
                    const start = players.children.entries[0].x;
                    return { x: rect.x + start * rect.width / GAME_WIDTH,
                        to: rect.x + barrel.shape.x * rect.width / GAME_WIDTH,
                        y: rect.y + 600 * rect.height / GAME_HEIGHT };
                });
                const cdp = await context.newCDPSession(page);
                await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: coords.x, y: coords.y }] });
                for (let step = 1; step <= 12; step++) {
                    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{
                        x: coords.x + (coords.to - coords.x) * step / 12, y: coords.y }] });
                    await page.waitForTimeout(16);
                }
                await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
                assert.ok(await page.evaluate(() => Math.abs(players.children.entries[0].x - barrel.shape.x) < 4));
            }
            await page.waitForFunction(() => !barrel && match.score >= 20, null, { timeout: 7000 });
            const result = await page.evaluate(() => ({ phaser: Phaser.VERSION, tick: match.simulationTick,
                score: match.score, zombies: match.zombiesInWave, soldiers: match.numSoldiers,
                lives: match.lives, trunk: !!barricade }));
            assert.equal(result.soldiers, 1); assert.equal(result.lives, 3); assert.equal(result.trunk, false);
            assert.equal(result.score, 20); assert.equal(result.zombies, 2);
            const survivor = await page.evaluate(() => {
                const zombie = zombies.children.entries.find(z => z.x === getLaneCenter(2));
                return { y: zombie.y, health: zombie.health, tick: match.simulationTick };
            });
            assert.equal(survivor.health, 5);
            await page.waitForFunction(tick => match.simulationTick >= tick + 12, survivor.tick);
            assert.ok(await page.evaluate(before => {
                const zombie = zombies.children.entries.find(z => z.x === getLaneCenter(2));
                const steps = match.simulationTick - before.tick;
                return zombie.y - before.y > BARRICADE_SPEED * steps;
            }, survivor), 'La cola superviviente avanza libre tras destruir el tronco');
            await page.locator('#replay').click();
            assert.ok(await page.evaluate(() => barrel?.health === 2 && match.score === 0 && match.zombiesInWave === 4));
            assert.deepEqual(errors, []);
            reports.push({ control: mobile ? 'táctil emulado 390×844' : 'teclado', ...result,
                pause: 'PASS', repeat: 'PASS', releasedQueue: 'PASS', errors });
            await context.close();
        }
        const report = JSON.stringify({ result: 'PASS', checkedAt: new Date().toISOString(),
            browser: 'Microsoft Edge headless', reports }, null, 2);
        if (process.argv[2]) fs.writeFileSync(process.argv[2], report + '\n');
        console.log(report);
    } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; }).finally(() => server.close());
