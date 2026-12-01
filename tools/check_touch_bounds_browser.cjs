// Phaser real y eventos táctiles CDP; sin control visual del escritorio.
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
        res.setHeader('Content-Type', file.endsWith('.js') ? 'text/javascript' :
            file.endsWith('.css') ? 'text/css' : 'text/html; charset=utf-8');
        res.end(data);
    });
});
(async () => {
    await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
    const browser = await chromium.launch({ channel: 'msedge', headless: true });
    const reports = [];
    try {
        for (const route of ['/index.html', '/tests/review-regressions.html#PO-36']) {
            const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
            const page = await context.newPage();
            const errors = []; page.on('pageerror', e => errors.push(e.message));
            await page.goto(`http://127.0.0.1:${server.address().port}${route}`);
            await page.waitForFunction(() => typeof match !== 'undefined' && !!match);
            if (route.includes('index')) await page.keyboard.press('Enter');
            else await page.waitForFunction(() => /^PASS: PO-36/.test(document.getElementById('result').textContent));
            // Index conserva su update y disparos; se aíslan enemigos para repetir el recorrido.
            await page.evaluate(() => { match.lastSpawn = Infinity; match.waveObjects = []; });
            const cdp = await context.newCDPSession(page);
            const send = (type, x, y) => cdp.send('Input.dispatchTouchEvent', {
                type, touchPoints: type === 'touchEnd' || type === 'touchCancel' ? [] : [{ x, y }]
            });
            for (const viewport of [{ width: 390, height: 744 }, { width: 390, height: 844 },
                { width: 844, height: 320 }, { width: 844, height: 390 }]) {
                await page.setViewportSize(viewport);
                await page.waitForTimeout(300);
                await page.locator('canvas').scrollIntoViewIfNeeded();
                const geometry = await page.evaluate(() => {
                    const b = game.canvas.getBoundingClientRect();
                    return { x: b.x + b.width / 2, y: b.y + b.height * .8,
                        bottom: innerHeight - 2, canvasBottom: b.bottom,
                        scale: b.width / GAME_WIDTH, scroll: scrollY, tick: match.simulationTick };
                });
                const x0 = await page.evaluate(() => players.children.entries[0].x);
                await send('touchStart', geometry.x, geometry.y);
                for (let step = 1; step <= 8; step++) {
                    await send('touchMove', geometry.x, geometry.y + (geometry.bottom - geometry.y) * step / 8);
                }
                await send('touchMove', geometry.x + 35 * geometry.scale, geometry.bottom);
                await page.waitForTimeout(60);
                const right = await page.evaluate(() => players.children.entries[0].x);
                assert.ok(right > x0 + 25, `derecha ${route} ${JSON.stringify(viewport)}: ${right} vs ${x0}`);
                await send('touchMove', geometry.x - 35 * geometry.scale, geometry.bottom);
                await page.waitForTimeout(60);
                assert.ok(await page.evaluate(x => players.children.entries[0].x < x - 25, x0));
                // Volver dentro no duplica el delta ni salta al valor anterior de Phaser.
                await send('touchMove', geometry.x, geometry.y);
                await page.waitForTimeout(60);
                assert.ok(await page.evaluate(x => Math.abs(players.children.entries[0].x - x) < 4, x0));
                await send('touchMove', geometry.x, geometry.bottom);
                await send('touchEnd');
                assert.equal(await page.evaluate(() => match.dragPointerId), null);
                await send('touchStart', geometry.x, geometry.y);
                await send('touchMove', geometry.x + 20 * geometry.scale, geometry.bottom);
                await page.waitForTimeout(60);
                assert.ok(await page.evaluate(x => players.children.entries[0].x > x + 12, x0));
                await send('touchCancel');
                assert.equal(await page.evaluate(() => match.dragPointerId), null);
                assert.equal(await page.evaluate(() => scrollY), geometry.scroll);
                assert.ok(await page.evaluate(t => match.simulationTick > t && bullets.children.entries.length > 0, geometry.tick));
                reports.push({ route, viewport, phaser: await page.evaluate(() => Phaser.VERSION),
                    outsideCanvas: geometry.bottom > geometry.canvasBottom, result: 'PASS' });
            }
            // Ratón y teclado siguen operativos después de las entradas táctiles.
            const before = await page.evaluate(() => players.children.entries[0].x);
            await page.keyboard.down('ArrowLeft'); await page.waitForTimeout(120); await page.keyboard.up('ArrowLeft');
            assert.ok(await page.evaluate(x => players.children.entries[0].x < x, before));
            const b = await page.locator('canvas').boundingBox();
            await page.mouse.move(b.x + b.width / 2, b.y + b.height * .8); await page.mouse.down();
            const mouseX = await page.evaluate(() => players.children.entries[0].x);
            await page.mouse.move(b.x + b.width / 2 + 10, b.y + b.height * .8); await page.mouse.up();
            assert.ok(await page.evaluate(x => players.children.entries[0].x > x, mouseX));
            if (!route.includes('index')) {
                await page.locator('#replay').click();
                await page.waitForFunction(() => /^PASS: PO-36/.test(document.getElementById('result').textContent));
                assert.equal(await page.evaluate(() => match.dragPointerId), null);
            }
            assert.deepEqual(errors, []);
            await context.close();
        }
        const output = { task: 'PO-36', reports, limitations: 'Alturas simulan barras; pendiente móvil físico con barras reales, revisión visual y comodidad. Sin CUA.' };
        fs.writeFileSync(path.join(root, 'docs/PO-36-validation.json'), JSON.stringify(output, null, 2) + '\n');
        console.log(`PASS PO-36: ${reports.length} recorridos, Phaser real, teclado, ratón, cancelar y Repetir.`);
    } finally { await browser.close(); server.close(); }
})().catch(error => { console.error(error); server.close(); process.exitCode = 1; });
