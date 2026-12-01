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
            const mobile = width !== 1100;
            const context = await browser.newContext({ viewport: { width, height: mobile ? (width === 320 ? 568 : 844) : 1000 },
                isMobile: mobile, hasTouch: mobile });
            const page = await context.newPage(); page.setDefaultTimeout(12000);
            const errors = []; page.on('pageerror', error => errors.push(error.message));
            await page.goto(`http://127.0.0.1:${server.address().port}/tests/review-regressions.html#JG-69`);
            await page.waitForFunction(() => document.getElementById('result').textContent.startsWith('PASS: JG-69'));
            const initial = await page.evaluate(() => {
                window.ammoCar = barricade;
                window.ammoFollower = zombies.children.entries[0];
                window.ammoHits = new Map();
                const original = processBulletZombieHit;
                processBulletZombieHit = function(bullet, zombie) {
                    if (bullet.remainingTargets === 2 || bullet.hitZombies) {
                        const set = ammoHits.get(bullet) || new Set(); set.add(zombie); ammoHits.set(bullet, set);
                    }
                    return original.call(this, bullet, zombie);
                };
                return { tick: match.simulationTick, carY: barricade.shape.y, followerY: ammoFollower.y, phaser: Phaser.VERSION };
            });
            await page.waitForFunction(tick => match.simulationTick >= tick + 20, initial.tick);
            assert.ok(await page.evaluate(initial => barricade.shape.y > initial.carY &&
                ammoFollower.y > initial.followerY && bullets.children.entries.length > 0, initial));
            if (!mobile) {
                await page.keyboard.down('ArrowLeft');
                await page.waitForFunction(() => players.children.entries[0].x <= ammoCar.shape.x + 3);
                await page.keyboard.up('ArrowLeft');
            } else {
                await page.locator('canvas').scrollIntoViewIfNeeded();
                const coords = await page.evaluate(() => {
                    const b = document.querySelector('canvas').getBoundingClientRect();
                    return { x: b.x + b.width * 0.5, y: b.y + b.height * 0.8,
                        delta: (ammoCar.shape.x - players.children.entries[0].x) * b.width / GAME_WIDTH };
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
            assert.ok(await page.evaluate(() => Math.abs(players.children.entries[0].x - ammoCar.shape.x) < 10));
            await page.waitForFunction(() => !ammoCar.shape.active);
            assert.equal(await page.evaluate(() => powerups.children.entries.filter(p => p.powerupType === PICKUP_TYPES.PIERCING).length), 1);
            const released = await page.evaluate(() => ({ tick: match.simulationTick, y: ammoFollower.y }));
            await page.waitForFunction(() => match.piercingUntil > 0);
            const collected = await page.evaluate(() => ({ tick: match.simulationTick, until: match.piercingUntil,
                text: piercingText.text, crates: powerups.children.entries.filter(p => p.powerupType === PICKUP_TYPES.PIERCING).length,
                followerY: ammoFollower.y }));
            assert.equal(collected.crates, 0); assert.match(collected.text, /PIERCING x2/);
            assert.ok(collected.followerY > released.y);
            await page.keyboard.press('Escape', { delay: 80 });
            await page.waitForFunction(() => match.pausedAt !== null);
            const snapshot = () => page.evaluate(() => [match.simulationTick, match.piercingUntil, piercingText.text]);
            const paused = await snapshot(); await page.waitForTimeout(200); assert.deepEqual(await snapshot(), paused);
            await page.keyboard.press('Escape', { delay: 80 });
            await page.waitForFunction(() => match.pausedAt === null);
            await page.waitForFunction(() => [...ammoHits.values()].some(set => set.size === 2));
            await page.waitForFunction(() => match.piercingUntil === 0);
            await page.waitForFunction(() => match.gameOver || bullets.children.entries.some(b => b.remainingTargets === 1 && !b.hitZombies));
            assert.ok(await page.evaluate(() => !match.gameOver && piercingText.text === '' &&
                bullets.children.entries.some(b => b.remainingTargets === 1 && !b.hitZombies)));
            const expired = await page.evaluate(() => ({ tick: match.simulationTick,
                sharedBulletHits: Math.max(...[...ammoHits.values()].map(s => s.size)), lives: match.lives }));
            assert.equal(expired.sharedBulletHits, 2);
            await page.locator('#replay').click();
            await page.waitForFunction(() => document.getElementById('result').textContent.startsWith('PASS: JG-69'));
            assert.ok(await page.evaluate(() => barricade?.kind === 'car' && match.piercingUntil === 0 && !match.gameOver));
            // Dejar pasar el coche desde la posición inicial no concede cajas.
            await page.waitForFunction(() => !barricade);
            assert.equal(await page.evaluate(() => powerups.children.entries.filter(p => p.powerupType === PICKUP_TYPES.PIERCING).length), 0);
            assert.equal(await page.evaluate(() => match.piercingUntil), 0);
            assert.deepEqual(errors, []);
            reports.push({ width, control: mobile ? 'táctil CDP' : 'teclado', initial, released, collected, expired,
                evolution: 'PASS', pause: 'PASS', repeat: 'PASS', passedCarWithoutReward: 'PASS', errors });
            await context.close();
        }
        const report = JSON.stringify({ result: 'PASS', checkedAt: new Date().toISOString(), browser: 'Edge headless', reports,
            pending: ['Aspecto y lectura del indicador', 'Comodidad en móvil físico', 'Balance en partidas completas'] }, null, 2);
        if (process.argv[2]) fs.writeFileSync(process.argv[2], report + '\n');
        console.log(report);
    } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; }).finally(() => server.close());
