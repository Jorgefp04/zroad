// Prueba programatica con Phaser real; no usa control visual del escritorio.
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
    try {
        for (const width of [1100, 390]) {
            const page = await browser.newPage({ viewport: { width, height: 844 } });
            const errors = [];
            page.on('pageerror', error => errors.push(error.message));
            const url = `http://127.0.0.1:${server.address().port}/tests/review-regressions.html` +
                '?seed=2&stage=advanced&wave=16#JG-139';
            await page.goto(url);
            await page.waitForFunction(() => document.getElementById('result').textContent.startsWith('PASS: JG-139'));
            const initial = await page.evaluate(() => ({
                seed: match.encounterSeed, wave: match.currentWave,
                tick: match.simulationTick, planned: match.waveObjects.filter(e =>
                    ['supply', 'medkit', 'road'].includes(e.type)).map(e => [e.type, e.due]),
                duration: Math.max(WAVE_OBJECT_MIN_DURATION_MS, match.zombiesPerWave * match.spawnInterval),
                start: match.waveStartedAt
            }));
            assert.ok(initial.planned.some(([type]) => type === 'supply'));
            assert.ok(initial.planned.some(([type]) => type === 'road'));
            for (const [, due] of initial.planned) {
                assert.ok(due >= initial.start + initial.duration * .25);
                assert.ok(due <= initial.start + initial.duration * .8);
            }
            await page.waitForFunction(tick => match.simulationTick > tick + 10, initial.tick);
            await page.keyboard.press('Escape');
            await page.waitForFunction(() => match.pausedAt !== null);
            await page.keyboard.press('Escape');
            await page.waitForFunction(() => match.pausedAt === null);
            await page.locator('#replay').click();
            await page.waitForFunction(() => document.getElementById('result').textContent.startsWith('PASS: JG-139'));
            const repeated = await page.evaluate(() => match.waveObjects.filter(e =>
                ['supply', 'medkit', 'road'].includes(e.type)).map(e => [e.type, e.due - match.waveStartedAt]));
            assert.deepEqual(repeated, initial.planned.map(([type, due]) => [type, due - initial.start]));
            await page.getByText('Terminar pronto la ronda').click();
            await page.waitForFunction(() => match.currentWave === 17);
            assert.deepEqual(errors, []);
            console.log(`JG-139 PASS: ${width}px, Phaser real, tiempos, controles, pausa, repeticion y pendientes`);
            await page.close();
        }
    } finally { await browser.close(); server.close(); }
})().catch(error => { console.error(error); server.close(); process.exitCode = 1; });
