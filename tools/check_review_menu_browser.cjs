// Navegación y geometría DOM con Phaser real, sin control visual del escritorio.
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
        const ext = path.extname(file);
        res.setHeader('Content-Type', ext === '.js' ? 'text/javascript' : ext === '.css'
            ? 'text/css' : 'text/html; charset=utf-8');
        res.end(data);
    });
});
(async () => {
    await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
    const browser = await chromium.launch({ channel: 'msedge', headless: true });
    const reports = [];
    try {
        for (const viewport of [{ width: 1100, height: 1000 }, { width: 390, height: 844 },
            { width: 320, height: 568 }]) {
            const mobile = viewport.width < 761;
            const context = await browser.newContext({ viewport, isMobile: mobile, hasTouch: mobile });
            const page = await context.newPage(); page.setDefaultTimeout(10000);
            const errors = []; page.on('pageerror', error => errors.push(error.message));
            const url = `http://127.0.0.1:${server.address().port}/tests/review-regressions.html`;
            await page.goto(url);
            await page.waitForFunction(() => typeof menuOverlay !== 'undefined' && menuOverlay);
            assert.equal(await page.locator('#caseBrowser').getAttribute('open') !== null, !mobile);
            if (mobile) await page.locator('#caseBrowser > summary').click();
            const originals = await page.locator('#reviewCases a').evaluateAll(links => links.map(a => a.getAttribute('href')));
            const times = await page.locator('#reviewCases time').evaluateAll(nodes => nodes.map(n => n.dateTime));
            assert.deepEqual(times, [...times].sort().reverse());
            await page.locator('#caseSearch').fill('BOTIQUIN');
            assert.ok(await page.locator('#reviewCases > li:visible').count() >= 2);
            await page.locator('#caseGroup').selectOption('AR');
            assert.equal(await page.locator('#reviewCases > li:visible').count(), 0);
            assert.match(await page.locator('#filterStatus').textContent(), /Sin resultados/);
            await page.locator('#clearFilters').click();
            assert.equal(await page.locator('#reviewCases > li:visible').count(), times.length);
            assert.deepEqual(await page.locator('#reviewCases a').evaluateAll(links => links.map(a => a.getAttribute('href'))), originals);
            await page.locator('#caseSearch').fill('PO-32');
            await page.locator('#caseSearch').press('Space');
            assert.equal(await page.evaluate(() => match.gameStarted), false);
            await page.locator('#reviewCases a[href="?obstacle=cone#PO-32"]').click();
            await page.waitForFunction(() => document.getElementById('result').textContent.startsWith('PASS: PO-32'));
            assert.equal(await page.locator('a[aria-current="page"]').getAttribute('href'), '?obstacle=cone#PO-32');
            assert.equal(await page.locator('#caseBrowser').getAttribute('open') !== null, !mobile);
            await page.evaluate(() => window.scrollTo(0, 0));
            const layout = await page.evaluate(() => {
                const b = document.querySelector('canvas').getBoundingClientRect();
                return { x: b.x, y: b.y, width: b.width, height: b.height, bottom: b.bottom,
                    viewport: innerHeight, overflow: document.documentElement.scrollWidth > innerWidth };
            });
            assert.equal(layout.overflow, false);
            assert.ok(layout.y >= 0 && layout.bottom <= viewport.height + 1, JSON.stringify(layout));
            assert.ok(layout.width > 100 && layout.height > 200, JSON.stringify(layout));
            const before = await page.evaluate(() => ({ tick: match.simulationTick, y: barricade.shape.y, x: players.children.entries[0].x }));
            await page.waitForFunction(tick => match.simulationTick >= tick + 15, before.tick);
            assert.ok(await page.evaluate(y => barricade.shape.y > y && bullets.children.entries.length > 0, before.y));
            if (mobile) {
                const cdp = await context.newCDPSession(page);
                const x = layout.x + layout.width * .5, y = layout.y + layout.height * .8;
                await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
                await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x + 25, y }] });
                await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
            } else {
                await page.keyboard.down('ArrowRight');
                await page.waitForFunction(x => players.children.entries[0].x > x + 20, before.x);
                await page.keyboard.up('ArrowRight');
            }
            assert.ok(await page.evaluate(x => players.children.entries[0].x > x + 10, before.x));
            await page.keyboard.press('Escape', { delay: 60 });
            await page.waitForFunction(() => match.pausedAt !== null);
            const paused = await page.evaluate(() => match.simulationTick);
            await page.waitForTimeout(150);
            assert.equal(await page.evaluate(() => match.simulationTick), paused);
            await page.keyboard.press('Escape', { delay: 60 });
            await page.waitForFunction(tick => match.simulationTick > tick, paused);
            await page.locator('#replay').click();
            await page.waitForFunction(() => document.getElementById('result').textContent.startsWith('PASS: PO-32') && match.simulationTick < 20);
            assert.ok(await page.evaluate(() => barricade?.kind === 'cone' && !match.gameOver));
            // Reabrir catálogo, navegar por teclado a otro escenario y usar atrás.
            if (mobile) await page.locator('#caseBrowser > summary').click();
            await page.locator('#caseSearch').fill('JG-68');
            const medkit = page.locator('#reviewCases a[href="#JG-68"]');
            await medkit.focus(); await page.keyboard.press('Enter');
            await page.waitForFunction(() => document.getElementById('result').textContent.startsWith('PASS: JG-68'));
            await page.goBack();
            await page.waitForFunction(() => document.getElementById('result').textContent.startsWith('PASS: PO-32'));
            assert.deepEqual(errors, []);
            reports.push({ viewport, phaser: await page.evaluate(() => Phaser.VERSION), cases: times.length,
                layout, filters: 'PASS', linksAndDates: 'PASS', keyboardNavigationAndBack: 'PASS',
                evolution: 'PASS', control: mobile ? 'táctil CDP' : 'teclado', pauseAndRepeat: 'PASS', errors });
            await context.close();
        }
        const report = JSON.stringify({ result: 'PASS', checkedAt: new Date().toISOString(),
            browser: 'Microsoft Edge headless', reports,
            pending: ['Legibilidad y aspecto visual por la persona', 'Comodidad del catálogo y arrastre en móvil físico'] }, null, 2);
        if (process.argv[2]) fs.writeFileSync(process.argv[2], report + '\n');
        console.log(report);
    } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; }).finally(() => server.close());
