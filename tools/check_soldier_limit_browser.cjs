// Phaser real, Edge headless y entrada programática; sin control del escritorio.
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
    let browser;
    const reports = [];
    try {
        browser = await chromium.launch({channel: 'msedge', headless: true});
        for (const width of [1100, 390, 320]) for (const [wave, limit] of [[5,4],[15,4],[25,22],[25,24]]) {
            console.log(`JG-89: ${width}px, ronda ${wave}, capacidad ${limit}`);
            const mobile = width < 500;
            const context = await browser.newContext({viewport:{width,height:mobile?844:1000},
                isMobile:mobile,hasTouch:mobile});
            const page = await context.newPage(); page.setDefaultTimeout(25000);
            const errors = []; page.on('pageerror', e => errors.push(e.message));
            const url = `http://127.0.0.1:${server.address().port}/tests/review-regressions.html` +
                `?seed=76&stage=advanced&wave=${wave}&limit=${limit}#JG-89`;
            await page.goto(url);
            await page.waitForFunction(() => document.getElementById('result').textContent.startsWith('PASS: JG-89'));
            const plan = await page.evaluate(() => JSON.stringify(match.zombiePlan));
            assert.equal(await page.evaluate(() => match.soldierLimit),limit);
            assert.ok(await page.evaluate(() => players.children.entries.length <= match.soldierLimit));
            async function moveTo(x) {
                if (!mobile) {
                    const before = await page.evaluate(() => players.children.entries[0].x);
                    const key = before < x ? 'ArrowRight' : 'ArrowLeft';
                    await page.keyboard.down(key);
                    await page.waitForFunction(({x,key}) => key === 'ArrowRight'
                        ? players.children.entries[0].x >= x-5 : players.children.entries[0].x <= x+5,{x,key});
                    await page.keyboard.up(key);
                } else {
                    await page.locator('canvas').scrollIntoViewIfNeeded();
                    const c = await page.evaluate(x => {
                        const b = document.querySelector('canvas').getBoundingClientRect();
                        const p = players.children.entries[0];
                        return {x:b.x+b.width/2,y:b.y+b.height*.85,delta:(x-p.x)*b.width/GAME_WIDTH};
                    },x);
                    const cdp = await context.newCDPSession(page);
                    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:c.x,y:c.y}]});
                    for(let i=1;i<=12;i++) {
                        await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:c.x+c.delta*i/12,y:c.y}]});
                        await page.waitForTimeout(20);
                    }
                    await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
                    await cdp.detach();
                }
            }
            await moveTo(80);
            assert.ok(await page.evaluate(() => players.children.entries[0].x < GAME_WIDTH/2-30));
            await page.keyboard.press('Escape', {delay:80});
            await page.waitForFunction(() => match.pausedAt !== null).catch(async error => {
                console.error(await page.evaluate(() => ({started:match.gameStarted,over:match.gameOver,
                    wave:match.currentWave,tick:match.simulationTick,paused:match.pausedAt})));
                throw error;
            });
            const tick = await page.evaluate(() => match.simulationTick);
            await page.waitForTimeout(160);
            assert.equal(await page.evaluate(() => match.simulationTick),tick);
            await page.keyboard.press('Escape', {delay:80});
            await page.waitForFunction(() => zombies.children.entries.length > 0);
            const initial = await page.evaluate(() => ({tick:match.simulationTick,y:zombies.children.entries[0].y}));
            await page.waitForFunction(t => match.simulationTick > t+10,initial.tick);
            assert.ok(await page.evaluate(y => zombies.children.entries[0].y > y,initial.y));
            // Apuntar con controles hasta derrotar la ronda: no se inyectan bajas ni daño.
            const deadline = Date.now()+45000;
            while (await page.evaluate(w => match.currentWave === w,wave)) {
                if (Date.now()>deadline) throw new Error(`Ronda ${wave} no vencida (${width}px)`);
                const state = await page.evaluate(() => ({over:match.gameOver,
                    x:zombies.children.entries.find(z => z.active)?.x}));
                assert.equal(state.over,false);
                if (state.x !== undefined) await moveTo(state.x);
                await page.waitForTimeout(100);
            }
            const expected = Math.min(24,limit+2);
            assert.equal(await page.evaluate(() => match.soldierLimit),expected);
            assert.match(await page.evaluate(() => soldiersText.text),new RegExp(' / '+expected+'$'));
            assert.ok(await page.evaluate(() => match.numSoldiers <= match.soldierLimit));
            await page.locator('#replay').click();
            await page.waitForFunction(() => document.getElementById('result').textContent.startsWith('PASS: JG-89'));
            assert.equal(await page.evaluate(() => match.soldierLimit),limit);
            assert.equal(await page.evaluate(() => JSON.stringify(match.zombiePlan)),plan);
            assert.deepEqual(errors,[]);
            reports.push({width,wave,limit,after:expected,phaser:await page.evaluate(() => Phaser.VERSION),
                controls:mobile?'touch CDP':'keyboard',evolution:true,pause:true,replay:true});
            await context.close();
        }
        const report = {reports,visualPending:'Aspecto del HUD y lectura en dispositivo móvil físico.'};
        if(process.argv[2]) fs.writeFileSync(process.argv[2],JSON.stringify(report,null,2)+'\n');
        console.log(`PASS JG-89: ${reports.length} escenarios con Phaser real, teclado/táctil, combate, pausa y repetición.`);
    } finally {
        await browser?.close(); await new Promise(resolve => server.close(resolve));
    }
})().catch(error => {console.error(error);process.exitCode=1;});
