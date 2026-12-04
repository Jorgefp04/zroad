// Verifica JG-127 con Phaser real mediante teclado y eventos táctiles, sin control del escritorio.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { spawn } = require('node:child_process');
const { chromium } = require('playwright');

const url = pathToFileURL(path.resolve(__dirname, '../tests/review-regressions.html'));
url.searchParams.set('soldiers', '16');
url.hash = 'JG-127';

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

(async () => {
    const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'zroad-formation-'));
    const edge = spawn('C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe', [
        '--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check',
        '--remote-debugging-port=0', '--user-data-dir=' + profile, 'about:blank'
    ], { windowsHide: true, stdio: 'ignore' });
    let browser;
    try {
        let port;
        for (let attempt = 0; attempt < 120; attempt++) {
            const file = path.join(profile, 'DevToolsActivePort');
            if (fs.existsSync(file)) {
                port = Number(fs.readFileSync(file, 'utf8').split(/\r?\n/)[0]);
                break;
            }
            await sleep(100);
        }
        assert.ok(port, 'Edge no abrió el puerto de depuración');
        browser = await chromium.connectOverCDP(`http://127.0.0.1:${port}`);
        for (const viewport of [{ width: 1100, height: 900 }, { width: 390, height: 844 }]) {
            const mobile = viewport.width < 761;
            const context = await browser.newContext({ viewport, isMobile: mobile, hasTouch: mobile });
            const page = await context.newPage();
            try {
                const errors = [];
                page.on('pageerror', error => errors.push(error.message));
                await page.goto(url.href);
                await page.waitForFunction(() => document.getElementById('result')?.textContent.startsWith('PASS: JG-127'));
                await page.keyboard.down('ArrowUp');
                await page.waitForFunction(() => match.edgeFormationStep >= 3);
                await page.keyboard.up('ArrowUp');
                const stopped = await page.evaluate(() => match.edgeFormationStep);
                await page.waitForTimeout(500);
                assert.equal(await page.evaluate(() => match.edgeFormationStep), stopped);
                await page.keyboard.down('ArrowDown');
                await page.waitForFunction(() => match.edgeFormationStep === 0);
                await page.keyboard.up('ArrowDown');
                await page.keyboard.press('Escape');
                await page.keyboard.down('ArrowUp');
                await page.waitForTimeout(400);
                assert.equal(await page.evaluate(() => match.edgeFormationStep), 0);
                await page.keyboard.up('ArrowUp');
                await page.keyboard.press('Escape');
                if (mobile) {
                    await page.locator('canvas').scrollIntoViewIfNeeded();
                    const { x, y, scale } = await page.evaluate(() => {
                        const rect = game.canvas.getBoundingClientRect();
                        return { x: rect.x + rect.width / 2, y: rect.y + rect.height * .8,
                            scale: rect.width / GAME_WIDTH };
                    });
                    const cdp = await context.newCDPSession(page);
                    const touch = (type, ty) => cdp.send('Input.dispatchTouchEvent', {
                        type, touchPoints: type === 'touchEnd' ? [] : [{ x, y: ty }]
                    });
                    await touch('touchStart', y);
                    for (let step = 1; step <= 4; step++) await touch('touchMove', y - step * 34 * scale);
                    await page.waitForFunction(() => match.edgeFormationStep >= 3);
                    const still = await page.evaluate(() => match.edgeFormationStep);
                    await page.waitForTimeout(100);
                    assert.equal(await page.evaluate(() => match.edgeFormationStep), still);
                    for (let step = 3; step >= 0; step--) await touch('touchMove', y - step * 34 * scale);
                    await page.waitForFunction(() => match.edgeFormationStep === 0);
                    await touch('touchEnd');
                }
                assert.deepEqual(errors, []);
                console.log(`JG-127 Phaser ${viewport.width}x${viewport.height}: PASS`);
            } finally {
                await context.close();
            }
        }
    } finally {
        await browser?.close();
        edge.kill();
    }
})().catch(error => { console.error(error); process.exitCode = 1; });
