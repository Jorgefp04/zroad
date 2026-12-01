// Escenarios jugables con Phaser real y Edge headless, sin control visual del escritorio.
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
        res.setHeader('Content-Type', file.endsWith('.js') ? 'text/javascript' :
            file.endsWith('.css') ? 'text/css' : 'text/html; charset=utf-8');
        res.end(data);
    });
});
(async () => {
    await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
    const browser = await chromium.launch({ channel: 'msedge', headless: true });
    try {
        const reports = [];
        for (const viewport of [{ width: 1100, height: 900 }, { width: 390, height: 844 }]) {
            const context = await browser.newContext({ viewport,
                isMobile: viewport.width < 500, hasTouch: viewport.width < 500 });
            const page = await context.newPage();
            page.setDefaultTimeout(15000);
            const errors = []; page.on('pageerror', error => errors.push(error.message));
            for (const scenario of ['?seed=7391#JG-74', '?seed=7391&stage=advanced#JG-74',
                '?section=cut#JG-75', '?section=tunnel#JG-75',
                '?seed=1&stage=advanced&wave=74#JG-79',
                '?seed=54&stage=advanced&wave=6#JG-81',
                '?seed=76&stage=advanced&wave=15#JG-76',
                '?seed=60&stage=advanced&wave=7#JG-77',
                '?seed=5&stage=advanced&wave=12#JG-77']) {
                await page.goto(`http://127.0.0.1:${server.address().port}/tests/review-regressions.html${scenario}`);
                await page.waitForFunction(() => /^(PASS|FAIL):/.test(document.getElementById('result').textContent));
                assert.match(await page.locator('#result').textContent(), /^PASS:/);
                if (scenario.endsWith('#JG-81')) {
                    await page.getByRole('button', { name: 'Terminar pronto esta oleada' }).click();
                    assert.match(await page.locator('#result').textContent(), /^PASS:/);
                    assert.match(await page.locator('#replay + p').textContent(), /conservada en/);
                }
                const before = await page.evaluate(() => ({ tick: match.simulationTick, x: players.children.entries[0].x }));
                await page.waitForFunction(tick => match.simulationTick >= tick + 12, before.tick);
                if (viewport.width >= 500) {
                    await page.keyboard.down('ArrowLeft');
                    await page.waitForTimeout(300);
                    await page.keyboard.up('ArrowLeft');
                } else {
                    const box = await page.locator('canvas').boundingBox();
                    await page.mouse.move(box.x + box.width * 0.7, box.y + box.height * 0.8);
                    await page.mouse.down();
                    await page.mouse.move(box.x + box.width * 0.3, box.y + box.height * 0.8, { steps: 12 });
                    await page.mouse.up();
                }
                assert.ok(await page.evaluate(x => players.children.entries[0].x < x, before.x));
                await page.keyboard.press('Escape');
                await page.waitForFunction(() => match.pausedAt !== null);
                const tick = await page.evaluate(() => match.simulationTick);
                await page.waitForTimeout(100);
                assert.equal(await page.evaluate(() => match.simulationTick), tick);
                await page.keyboard.press('Escape');
                await page.locator('#replay').click();
                await page.waitForFunction(() => /^(PASS|FAIL):/.test(document.getElementById('result').textContent));
                assert.match(await page.locator('#result').textContent(), /^PASS:/);
                reports.push({ viewport: viewport.width, scenario, controls: true, pause: true, replay: true });
            }
            assert.deepEqual(errors, []);
            await context.close();
        }
        const report = JSON.stringify({ browser: 'Edge headless', reports }, null, 2);
        if (process.argv[2]) fs.writeFileSync(process.argv[2], report + '\n');
        console.log(report);
    } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; }).finally(() => server.close());
