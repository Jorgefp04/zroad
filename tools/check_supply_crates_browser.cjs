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
        for (const width of [1100, 390, 320]) for (const wave of [12, 49]) {
            const mobile = width !== 1100;
            const context = await browser.newContext({ viewport: { width, height: mobile ? 844 : 1000 },
                isMobile: mobile, hasTouch: mobile });
            const page = await context.newPage(); page.setDefaultTimeout(15000);
            const errors = []; page.on('pageerror', e => errors.push(e.message));
            const url = 'http://127.0.0.1:' + server.address().port +
                '/tests/review-regressions.html?seed=87&wave=' + wave + '#JG-87';
            await page.goto(url);
            await page.waitForFunction(() => document.getElementById('result').textContent.startsWith('PASS: JG-87'));
            // Apartar la formación mediante controles para observar la caja cerrada.
            async function moveTo(x) {
                if (!mobile) {
                    const current = await page.evaluate(() => players.children.entries[0].x);
                    const key = x < current ? 'ArrowLeft' : 'ArrowRight';
                    await page.keyboard.down(key);
                    await page.waitForFunction(({x, key}) => key === 'ArrowLeft'
                        ? players.children.entries[0].x <= x + 5 : players.children.entries[0].x >= x - 5, {x, key});
                    await page.keyboard.up(key);
                } else {
                    await page.locator('canvas').scrollIntoViewIfNeeded();
                    const c = await page.evaluate(x => {
                        const b = document.querySelector('canvas').getBoundingClientRect();
                        return { x: b.x + b.width / 2, y: b.y + b.height * .85,
                            delta: (x - players.children.entries[0].x) * b.width / GAME_WIDTH };
                    }, x);
                    const cdp = await context.newCDPSession(page);
                    await cdp.send('Input.dispatchTouchEvent', {type:'touchStart',touchPoints:[{x:c.x,y:c.y}]});
                    for(let s=1;s<=10;s++) await cdp.send('Input.dispatchTouchEvent',
                        {type:'touchMove',touchPoints:[{x:c.x+c.delta*s/10,y:c.y}]});
                    await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
                }
            }
            const plan = await page.evaluate(() => {
                const e = match.waveObjects[0]; return { lane:e.lane, due:e.due, type:e.pickupType };
            });
            const x = (plan.lane + .5) * 520 / 5;
            await moveTo(x < 260 ? 440 : 60);
            await page.waitForFunction(() => powerups.children.entries.some(p => p.sealed && p.y > 20));
            const initial = await page.evaluate(() => {
                window.reviewCrate = powerups.children.entries.find(p => p.sealed);
                return {tick:match.simulationTick,y:reviewCrate.y,key:reviewCrate.texture.key,
                    type:reviewCrate.powerupType,phaser:Phaser.VERSION};
            });
            assert.equal(initial.key,'supply-crate'); assert.equal(initial.type,null);
            await page.keyboard.press('Escape');
            await page.waitForFunction(() => match.pausedAt !== null);
            const paused = await page.evaluate(() => ({tick:match.simulationTick,y:reviewCrate.y}));
            await page.waitForTimeout(180);
            assert.deepEqual(await page.evaluate(() => ({tick:match.simulationTick,y:reviewCrate.y})),paused);
            await page.keyboard.press('Escape');
            await page.waitForFunction(tick => match.simulationTick >= tick+15, initial.tick);
            assert.ok(await page.evaluate(y => reviewCrate.y > y,initial.y));
            const before = await page.evaluate(() => [match.bulletDamage,match.permanentFireRateBonus,match.rapidFireUntil]);
            await moveTo(x);
            await page.waitForFunction(() => !reviewCrate.sealed);
            assert.equal(await page.evaluate(() => reviewCrate.powerupType),plan.type);
            await page.waitForFunction(() => !reviewCrate.active);
            assert.notDeepEqual(await page.evaluate(() => [match.bulletDamage,match.permanentFireRateBonus,match.rapidFireUntil]),before);
            await page.locator('#replay').click();
            await page.waitForFunction(() => document.getElementById('result').textContent.startsWith('PASS: JG-87'));
            assert.deepEqual(await page.evaluate(() => {const e=match.waveObjects[0]; return {lane:e.lane,due:e.due,type:e.pickupType};}),plan);
            await moveTo(x < 260 ? 440 : 60);
            await page.waitForFunction(() => match.waveObjects[0].seen);
            await page.waitForFunction(() => powerups.children.entries.length === 0);
            assert.equal(await page.evaluate(() => match.waveObjects.length),1);
            assert.deepEqual(errors,[]);
            reports.push({width,wave,phaser:initial.phaser,control:mobile?'touch CDP':'keyboard',
                hidden:true,evolution:true,pause:true,open:true,collect:true,dodge:true,replay:true,errors});
            await context.close();
        }
        console.log(JSON.stringify(reports,null,2));
    } finally { await browser.close(); server.close(); }
})().catch(error => { console.error(error); server.close(); process.exitCode=1; });
