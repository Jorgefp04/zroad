// Pruebas de lógica con dobles de Phaser: no sustituyen una prueba visual real.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '../src/game.js'), 'utf8');
const { createMatchState } = require('../src/match-state.js');
const planner = require('../src/wave-planner.js');

test('JG-134 rondas normales un zombi menos y entradas más seguidas con aviso intacto', () => {
    for (const wave of [1, 2, 4, 6, 16, 25, 50]) {
        const h = harness(); h.call('startGame'); h.call('clearSoldierPowerups');
        h.set('match.currentWave', wave - 1);
        h.call('advanceWave');
        const boss = wave % 5 === 0;
        const expected = boss ? Math.min(3, 1 + Math.floor((wave - 5) / 10))
            : 6 + (wave - 1) * 3;
        const interval = Math.max(400, 1600 - (wave - 1) * 90);
        assert.equal(h.get('match.zombiesPerWave'), expected, `ronda ${wave}`);
        assert.equal(h.get('match.spawnInterval'), interval, `cadencia de ronda ${wave}`);
        if (boss) continue;
        assert.equal(h.get('match.zombiePlan').length, expected);
        assert.ok(expected * interval < (7 + (wave - 1) * 3) *
            Math.max(500, 2000 - (wave - 1) * 100), 'la ventana prevista es más corta');
        const due = h.get('match.lastSpawn');
        h.call('updateEntryWarning', due - h.get('match.entryWarningLead') + 1);
        const type = h.call('getZombieGroup').type;
        if (type !== 'mini') assert.equal(h.get('entryMarker.visible'), true);
        h.call('handleZombieSpawning', due + 1);
        assert.equal(h.get('match.zombiesSpawned'), 1);
        assert.equal(h.get('match.lastSpawn'), due + 1 + interval);
    }
});

test('JG-135 cada jefe gana 150 vidas por cinco rondas y todos disparan desde la 15', () => {
    for (const wave of [5, 10, 15, 20, 25]) {
        const h = harness(); h.call('startGame'); h.call('clearSoldierPowerups');
        h.set('match.currentWave', wave);
        h.set('match.currentZombieHealth', wave);
        h.set('match.zombiesPerWave', wave >= 25 ? 3 : wave >= 15 ? 2 : 1);
        h.call('planWaveObjects');
        for (const [index, style] of ['brute', 'weaver', 'spitter'].entries()) {
            h.get('match.zombiePlan')[Math.min(index, h.get('match.zombiesPerWave') - 1)].style = style;
            h.set('match.zombiesSpawned', Math.min(index, h.get('match.zombiesPerWave') - 1));
            h.call('spawnZombie', 'boss');
            const boss = h.get('zombies.children.entries').at(-1);
            assert.equal(boss.health, wave + 100 + 150 * (wave / 5 - 1));
            assert.equal(boss.maxHealth, boss.health);
            assert.equal(boss.bossShootsFire, wave >= 15 || style === 'spitter');
            boss.y = 100; boss.nextShotAt = 0;
            const shots = h.get('bossShots.length');
            h.call('moveBoss', boss);
            assert.equal(h.get('bossShots.length'), shots + (boss.bossShootsFire ? 1 : 0));
            h.call('removeZombie', boss);
        }
    }
});

test('JG-135 aviso central oculta entradas juntas y reproducibles incluso con lateral cerrado', () => {
    function entry(wave, seed, closed) {
        const h = harness(); h.call('startGame'); h.call('clearSoldierPowerups');
        h.set('match.currentWave', wave);
        h.set('match.zombiesPerWave', Math.min(3, 1 + Math.floor((wave - 5) / 10)));
        h.set('match.zombiesSpawned', 0);
        h.set('match.closedLane', closed);
        h.set('match.encounterSeed', seed);
        h.set('match.encounterRandomState', seed);
        h.call('planWaveObjects');
        h.set('match.waveObjects', []);
        h.set('match.entryWarningLead', 2000);
        h.set('match.lastSpawn', 1000);
        const positions = [];
        for (let index = 0; index < h.get('match.zombiesPerWave'); index++) {
            const due = h.get('match.lastSpawn');
            h.call('updateEntryWarning', due - 1000);
            assert.equal(h.get('entryMarker.visible'), true);
            assert.equal(h.get('entryMarker.x'), h.get('GAME_WIDTH') / 2);
            const reserved = h.get('match.warnedZombieX');
            assert.notEqual(reserved, null);
            h.call('handleZombieSpawning', due + 1);
            const boss = h.get('zombies.children.entries').at(-1);
            assert.equal(boss.x, reserved, 'el aviso centrado conserva la posición reservada');
            assert.equal(h.call('closedLaneBlocks', boss.x, boss.width), false);
            positions.push(boss.x);
            if (index + 1 < h.get('match.zombiesPerWave')) {
                assert.equal(h.get('match.lastSpawn') - due, 1101);
                assert.equal(h.get('match.entryWarningLead'), 1100);
            }
        }
        const sorted = positions.slice().sort((a, b) => a - b);
        for (let index = 1; index < sorted.length; index++)
            assert.ok(sorted[index] - sorted[index - 1] >=
                h.get('ZOMBIE_TYPES.boss.width') + h.get('TRAFFIC_GAP'));
        return JSON.stringify(positions);
    }
    for (const wave of [5, 10, 15, 20, 25]) for (const closed of [undefined, 0, 4])
        assert.equal(entry(wave, 135, closed), entry(wave, 135, closed));
    const locations = new Set(Array.from({ length: 12 }, (_, seed) => entry(5, seed + 1)));
    assert.ok(locations.size > 2, 'el jefe único no aparece siempre en el centro');
});

test('JG-135 el jefe reserva su posición y solo recibe disparos al ser visible', () => {
    const h = harness(); h.call('startGame'); h.call('clearSoldierPowerups');
    h.set('match.currentWave', 5);
    h.set('match.zombiesPerWave', 1);
    h.call('planWaveObjects');
    h.call('spawnZombie', 'boss', h.call('getNextZombiePositions')[0]);
    const boss = h.get('zombies.children.entries').at(-1);
    const x = boss.x;
    h.call('moveBoss', boss);
    assert.equal(boss.x, x, 'el jefe espera fuera de pantalla en su carril');
    const bullet = fakeBullet(h, x, boss.y, 1);
    h.call('handleBulletCollisions');
    assert.equal(boss.health, boss.maxHealth);
    assert.equal(bullet.active, true);
    boss.y = 100; bullet.y = 100;
    h.call('handleBulletCollisions');
    assert.equal(boss.health, boss.maxHealth - 1);
    assert.equal(bullet.active, false);
});

test('JG-135 los jefes buscan entrada visible con túnel, guardarraíl o corte', () => {
    for (const kind of ['tunnel', 'rail', 'cut']) {
        const h = harness(); h.call('startGame'); h.call('clearSoldierPowerups');
        h.set('match.currentWave', 5);
        h.set('match.zombiesPerWave', 1);
        h.set('match.encounterSeed', 135);
        h.set('match.encounterRandomState', 135);
        h.call('planWaveObjects');
        h.set('match.waveObjects', []);
        assert.equal(h.call('spawnRoadSection', kind, 1, 3), true);
        h.set('match.lastSpawn', 1000);
        h.set('match.entryWarningLead', 2000);
        h.call('updateEntryWarning', 0);
        assert.equal(h.get('entryMarker.x'), h.get('GAME_WIDTH') / 2);
        const x = h.get('match.warnedZombieX');
        assert.ok(h.call('canSpawnZombieAt', h.call('getZombieGroup'), x));
        h.call('handleZombieSpawning', 1001);
        assert.equal(h.get('zombies.children.entries').at(-1).x, x);
        if (kind !== 'cut') {
            assert.ok(x - 40 >= h.get('roadSection.left'));
            assert.ok(x + 40 <= h.get('roadSection.right'));
        }
    }
});

test('JG-134 y JG-135 abren escenas jugables con pausa, repetición y ayudas avanzadas', () => {
    const casesSource = fs.readFileSync(path.join(__dirname, 'review-cases-recent.js'), 'utf8');
    const menu = fs.readFileSync(path.join(__dirname, 'review-regressions.html'), 'utf8');
    for (const [id, wave] of [['JG-134', 1], ['JG-134', 16], ['JG-135', 5], ['JG-135', 15], ['JG-135', 25]]) {
        const h = harness(); h.call('startGame');
        const replay = { hidden: true, after() {} };
        const elements = [];
        h.sandbox.document.getElementById = () => replay;
        h.sandbox.document.createElement = () => {
            const element = { after() {}, append() {}, querySelectorAll: () => [] };
            elements.push(element);
            return element;
        };
        const query = wave === 1 ? '?seed=134' : `?seed=135&stage=advanced&wave=${wave}`;
        h.sandbox.location = { search: query,
            href: `http://localhost/tests/review-regressions.html${query}#${id}` };
        h.sandbox.URLSearchParams = URLSearchParams;
        h.sandbox.URL = URL;
        h.sandbox.assert = (condition, message) => assert.ok(condition, message);
        h.sandbox.compareFormationHold = () => '';
        h.get('game').loop = { wake() {} };
        vm.runInContext(casesSource, h.sandbox);
        h.get('cases')[id](h.scene);
        h.scene.events.emit('postupdate');
        assert.equal(h.get('match.gameStarted'), true);
        assert.equal(typeof replay.onclick, 'function');
        assert.ok(elements.some(element => element.textContent?.includes('entradas')));
        assert.match(menu, new RegExp(wave === 1 ? 'seed=134#JG-134' : `wave=${wave}#${id}`));
        if (wave >= 15) {
            assert.ok(h.get('match.lives') >= 8);
            assert.ok(h.get('match.numSoldiers') >= 4);
        }
    }
});

test('ES-05 la escena jugable enlaza aviso y entrada con semilla fija y admite repetición', () => {
    const source = fs.readFileSync(path.join(__dirname, 'review-cases-recent.js'), 'utf8');
    const menu = fs.readFileSync(path.join(__dirname, 'review-regressions.html'), 'utf8');
    const h = harness(); h.call('startGame');
    const replay = { hidden: true, after() {} };
    const elements = [];
    h.sandbox.document.getElementById = () => replay;
    h.sandbox.document.createElement = () => {
        const element = { after() {} }; elements.push(element); return element;
    };
    h.sandbox.location = { search: '?seed=5&stage=advanced&wave=12',
        href: 'http://localhost/tests/review-regressions.html?seed=5&stage=advanced&wave=12#ES-05' };
    h.sandbox.URLSearchParams = URLSearchParams;
    h.sandbox.URL = URL;
    h.sandbox.assert = (condition, message) => assert.ok(condition, message);
    h.sandbox.compareFormationHold = () => '';
    h.get('game').loop = { wake() {} };
    vm.runInContext(source, h.sandbox);
    h.get('cases')['ES-05'](h.scene);
    const due = h.get('match.lastSpawn');
    h.call('updateEntryWarning', due - 500);
    assert.equal(h.get('entryMarker.x'), h.call('getLaneCenter', 0));
    h.scene.events.emit('postupdate');
    h.call('handleZombieSpawning', due + 1);
    h.scene.events.emit('postupdate');
    assert.equal(h.get('zombies.children.entries').at(-1).x, h.call('getLaneCenter', 0));
    assert.match(elements.at(-2).textContent, /correspondencias 1/);
    assert.equal(typeof elements.at(-1).onclick, 'function');
    assert.equal(typeof replay.onclick, 'function');
    assert.match(menu, /wave=12#ES-05/);
});

test('ES-05 el aviso izquierdo reserva el carril hasta la entrada y se oculta al bloquearse', () => {
    const h = harness(); h.call('startGame'); h.call('clearSoldierPowerups');
    h.set('match.currentWave', 12); h.set('match.plannedWave', 12);
    h.set('match.zombiesSpawned', 0); h.set('match.zombiesPerWave', 2);
    h.set('match.zombiePlan', [{ type: 'normal', laneIndex: 2 },
        { type: 'normal', laneIndex: 4 }]);
    h.set('match.waveObjects', []); h.set('match.entryWarningLead', 550);
    h.set('match.lastSpawn', 1000);
    h.call('updateEntryWarning', 500);
    const left = h.call('getLaneCenter', 0);
    assert.equal(h.get('entryMarker.visible'), true);
    assert.equal(h.get('entryMarker.x'), left);
    h.call('spawnZombie', 'normal', left);
    const blocker = h.get('zombies.children.entries').at(-1);
    h.call('handleZombieSpawning', 1001);
    h.call('updateEntryWarning', 1001);
    assert.equal(h.get('match.zombiesSpawned'), 0);
    assert.equal(h.get('entryMarker.visible'), false, 'no se avisa mientras no se puede entrar');
    h.call('removeZombie', blocker);
    h.call('handleZombieSpawning', 1152);
    assert.equal(h.get('match.lastSpawn'), 1702, 'se concede de nuevo el aviso completo');
    h.call('updateEntryWarning', 1152);
    assert.equal(h.get('entryMarker.x'), left);
    h.call('handleZombieSpawning', 1703);
    assert.equal(h.get('match.zombiesSpawned'), 1);
    assert.equal(h.get('zombies.children.entries').at(-1).x, left);
    assert.equal(h.get('match.warnedZombieIndex'), -1);
});

test('ES-05 el cierre permanente sustituye el aviso izquierdo por el carril abierto', () => {
    const h = harness(); h.call('startGame'); h.call('clearSoldierPowerups');
    h.set('match.currentWave', 12); h.set('match.plannedWave', 12);
    h.set('match.zombiesSpawned', 0); h.set('match.zombiesPerWave', 1);
    h.set('match.zombiePlan', [{ type: 'normal', laneIndex: 2 }]);
    h.set('match.waveObjects', []); h.set('match.entryWarningLead', 550);
    h.set('match.lastSpawn', 1000);
    h.call('updateEntryWarning', 500);
    assert.equal(h.get('entryMarker.x'), h.call('getLaneCenter', 0));
    h.set('match.closedLane', 0);
    h.call('handleZombieSpawning', 1001);
    assert.equal(h.get('match.zombiesSpawned'), 0);
    h.call('updateEntryWarning', 1001);
    const other = h.get('entryMarker.x');
    assert.equal(h.get('entryMarker.visible'), true);
    assert.notEqual(other, h.call('getLaneCenter', 0));
    h.call('handleZombieSpawning', 1552);
    assert.equal(h.get('zombies.children.entries').at(-1).x, other);
});

test('ES-05 semillas y rondas conservan el carril anunciado, los minis no lo anuncian', () => {
    function run(wave, seed) {
        const h = harness(); h.call('startGame'); h.call('clearSoldierPowerups');
        h.set('match.currentWave', wave);
        h.set('match.zombiesPerWave', wave === 25 ? 3 : 7);
        h.set('match.encounterSeed', seed);
        h.set('match.encounterRandomState', seed);
        h.call('planWaveObjects');
        h.set('match.waveObjects', []);
        h.set('match.warnedZombieIndex', -1);
        h.set('match.warnedZombieX', null);
        h.set('match.lastSpawn', 1000);
        h.set('match.entryWarningLead', 550);
        const type = h.call('getZombieGroup').type;
        h.call('updateEntryWarning', 500);
        const warned = h.get('entryMarker.visible') ? h.get('entryMarker.x') : null;
        h.call('handleZombieSpawning', 1001);
        const entrant = h.get('zombies.children.entries').at(-1);
        assert.ok(entrant && h.get('match.zombiesSpawned') === 1);
        if (type === 'mini') assert.equal(warned, null);
        else if (wave % 5 === 0) {
            assert.equal(warned, h.get('GAME_WIDTH') / 2);
            assert.equal(entrant.x, h.get('match.zombiePlan[0].style') === 'generator'
                ? h.get('GAME_WIDTH') / 2 : h.get('match.zombiePlan[0].entryShift') +
                h.get('GAME_WIDTH') / 2 - (h.get('match.zombiesPerWave') - 1) / 2 *
                (h.get('ZOMBIE_TYPES.boss.width') + h.get('TRAFFIC_GAP')));
        } else assert.equal(entrant.x, warned, `ronda ${wave} semilla ${seed}`);
        return JSON.stringify([type, warned, entrant.x]);
    }
    for (const wave of [3, 12, 16, 25]) for (const seed of [3, 11, 45])
        assert.equal(run(wave, seed), run(wave, seed));
});

test('JG-128 tocar o mantener bordes solo mueve, únicamente Arriba/Abajo cambia filas', () => {
    for (const count of [4, 8, 16, 24]) {
        const h = harness(); h.call('startGame'); h.call('clearSoldierPowerups');
        h.set('match.soldierLimit', 24); h.set('match.numSoldiers', count);
        h.call('updateSoldiersFormation');
        for (let frame = 0; frame < 60; frame++) h.call('moveSoldiers', -150, frame === 0, true);
        assert.equal(h.get('match.edgeFormationStep'), 0);
        for (let frame = 0; frame < 60; frame++) h.call('moveSoldiers', 150, frame === 0, true);
        assert.equal(h.get('match.edgeFormationStep'), 0);
        h.scene.input.keyboard.emit('keydown-UP', {});
        const step = h.get('match.edgeFormationStep');
        assert.equal(step, count === 24 ? 0 : 1, `grupo ${count}`);
        h.scene.input.keyboard.emit('keyup-UP', {});
        for (let frame = 0; frame < 60; frame++) h.call('moveSoldiers', 150, frame === 0, true);
        assert.equal(h.get('match.edgeFormationStep'), step);
        for (let frame = 0; frame < 60; frame++) h.call('moveSoldiers', -150, frame === 0, true);
        assert.equal(h.get('match.edgeFormationStep'), step);
        h.scene.input.keyboard.emit('keydown-DOWN', {});
        assert.equal(h.get('match.edgeFormationStep'), 0);
        h.scene.input.keyboard.emit('keyup-DOWN', {});
    }
});

test('JG-122 el inteligente busca carril libre, cambia rumbo y admite disparos', () => {
    const h = harness(); h.call('startGame'); h.call('clearSoldierPowerups');
    h.call('spawnZombie', 'smart', h.call('getLaneCenter', 2));
    const zombie = h.get('zombies.children.entries').at(-1);
    zombie.y = 120;
    const soldiers = h.get('players.children.entries');
    soldiers.forEach(s => { s.x = 130; });
    for (let frame = 0; frame < 35; frame++) h.call('moveSmartZombie', zombie);
    assert.ok(zombie.x > 320, 'se aparta rápidamente de la trayectoria de disparo');
    for (let frame = 0; frame < 140; frame++) h.call('moveSmartZombie', zombie);
    const right = zombie.x;
    assert.ok(right > 350, `esquiva al grupo a la izquierda: ${right}`);
    soldiers.forEach(s => { s.x = 390; });
    for (let frame = 0; frame < 35; frame++) h.call('moveSmartZombie', zombie);
    assert.ok(zombie.x < right - 120, 'reacciona en pocos fotogramas a la recolocación');
    for (let frame = 0; frame < 170; frame++) h.call('moveSmartZombie', zombie);
    assert.ok(zombie.x < right - 100, 'invierte su ruta si el jugador cambia de carril');
    h.call('shootBulletFrom', soldiers[0]);
    const bullet = h.get('bullets.children.entries').at(-1);
    bullet.x = zombie.x; bullet.y = zombie.y; bullet.previousY = bullet.y;
    const before = zombie.health;
    h.call('handleBulletCollisions');
    assert.ok(zombie.health < before, 'las balas impactan en el zombi inteligente');
});

test('JG-122 no atraviesa lateral cerrado, túnel ni corte; trayectoria y plan repetibles', () => {
    function trace(seed, road, closed) {
        const h = harness(); h.call('startGame'); h.call('clearSoldierPowerups');
        h.set('match.encounterSeed', seed);
        h.set('match.closedLane', closed);
        h.call('spawnZombie', 'smart', h.call('getLaneCenter', 2));
        const zombie = h.get('zombies.children.entries').at(-1);
        zombie.y = 100;
        if (road) {
            h.call('spawnRoadSection', road, 1, 3);
            h.set('roadSection.y', 100);
        }
        const soldiers = h.get('players.children.entries');
        const path = [];
        for (let frame = 0; frame < 180; frame++) {
            soldiers.forEach(s => { s.x = frame < 90 ? 390 : 130; });
            h.call('moveSmartZombie', zombie);
            path.push(zombie.x);
            assert.equal(h.call('closedLaneBlocks', zombie.x, zombie.width), false);
            assert.equal(h.call('roadBlocksSweep', { x: zombie.x, y: zombie.y,
                width: zombie.width, height: zombie.height }), false);
        }
        return JSON.stringify(path);
    }
    for (const [road, closed] of [[null, 0], [null, 4], ['tunnel', undefined],
        ['rail', undefined], ['cut', undefined]])
        assert.equal(trace(123, road, closed), trace(123, road, closed));
    function plan(seed) {
        const h = harness(); h.call('startGame'); h.set('match.currentWave', 18);
        h.set('match.encounterRandomState', seed); h.call('planWaveObjects');
        return JSON.stringify(h.get('match.zombiePlan').filter(z => z.type === 'smart'));
    }
    assert.ok(Array.from({ length: 60 }, (_, i) => plan(i + 1)).some(p => p !== '[]'));
    assert.equal(plan(21), plan(21));
});

test('JG-123 al desaparecer túnel o puente se conservan las filas y posiciones elegidas', () => {
    for (const count of [4, 8, 16, 24]) for (const kind of ['tunnel', 'bridge'])
        for (const lane of [0, 1, 2]) {
        const h = harness(); h.call('startGame'); h.call('clearSoldierPowerups');
        h.set('match.soldierLimit', 24); h.set('match.numSoldiers', count);
        h.call('updateSoldiersFormation');
        for (let step = 0; step < 3; step++) h.call('changeFormationStep', 1);
        const chosenStep = h.get('match.edgeFormationStep');
        const soldiers = h.get('players.children.entries');
        const before = soldiers.map(s => [s.x, s.y]);
        assert.equal(h.call('spawnRoadSection', kind, lane, 3), true);
        h.set('roadSection.y', h.get('GAME_HEIGHT') + h.get('roadSection.height') / 2 + 1);
        h.call('updateRoadSection', 100);
        assert.equal(h.get('roadSection'), null);
        assert.equal(h.get('match.edgeFormationStep'), chosenStep);
        assert.equal(JSON.stringify(soldiers.map(s => [s.x, s.y])), JSON.stringify(before));
        assert.equal(new Set(before.map(pos => pos.join(','))).size, count);
        assert.equal(h.get('match.numSoldiers'), count);
    }
});

test('JG-132 el guardarraíl de ambos lados conserva el desacoplamiento elegido al salir', () => {
    for (const count of [8, 16]) for (const lane of [0, 2]) {
        const h = harness(); h.call('startGame'); h.call('clearSoldierPowerups');
        h.set('match.soldierLimit', 24); h.set('match.numSoldiers', count);
        h.call('updateSoldiersFormation');
        for (let step = 0; step < 3; step++) h.call('changeFormationStep', 1);
        const soldiers = h.get('players.children.entries');
        for (let step = 0; step < 10 &&
            h.call('getFormationBounds', soldiers).right -
            h.call('getFormationBounds', soldiers).left > 210; step++)
            h.call('changeFormationStep', 1);
        const bounds = h.call('getFormationBounds', soldiers);
        const laneWidth = h.get('GAME_WIDTH') / h.get('ZOMBIE_SPAWN_LANES');
        const shift = (lane + 1.5) * laneWidth - (bounds.left + bounds.right) / 2;
        soldiers.forEach(s => { s.x += shift; });
        const before = soldiers.map(s => [s.x, s.y]);
        const chosenStep = h.get('match.edgeFormationStep');
        assert.ok(chosenStep > 0, `soldados ${count}, carril ${lane}, etapa ${chosenStep}`);
        assert.equal(h.call('spawnRoadSection', 'rail', lane, 3), true);
        h.set('roadSection.y', soldiers[0].y);
        assert.ok(soldiers.every(s => !h.call('roadBlocksSweep', {
            x: s.x, y: s.y, width: s.width, height: s.height
        })), `la formación de ${count} cabe por el guardarraíl ${lane}`);
        h.call('applyRoadContact');
        assert.equal(h.get('match.roadLosses'), 0,
            `la formación de ${count} cruza guardarraíl ${lane} intacta`);
        h.set('roadSection.y', h.get('GAME_HEIGHT') + h.get('roadSection.height') / 2 + 1);
        h.call('updateRoadSection', 100);
        assert.equal(h.get('roadSection'), null);
        assert.equal(h.get('match.edgeFormationStep'), chosenStep);
        assert.equal(JSON.stringify(soldiers.map(s => [s.x, s.y])), JSON.stringify(before));
        assert.equal(h.get('match.numSoldiers'), count);
    }
});

test('JG-124 mini nace en los arcenes sin aviso; respeta cierre y túnel', () => {
    const h = harness(); h.call('startGame'); h.call('clearSoldierPowerups');
    h.set('match.currentWave', 12); h.set('match.zombiesSpawned', 0);
    h.set('match.zombiesPerWave', 2); h.set('match.plannedWave', 12);
    h.set('match.zombiePlan', [{ type: 'mini', laneIndex: 0 }, { type: 'normal', laneIndex: 2 }]);
    const left = h.get('ZOMBIE_TYPES.mini.width') / 2 + 2;
    const right = h.get('GAME_WIDTH') - left;
    assert.ok(left < h.call('getLaneCenter', 0) - 25, 'el mini avanza por el andén, fuera del carril exterior');
    assert.equal(h.call('getNextZombiePositions')[0], left);
    h.set('match.lastSpawn', 500); h.set('match.entryWarningLead', 550);
    h.call('updateEntryWarning', 100);
    assert.equal(h.get('entryMarker.visible'), false);
    h.set('match.closedLane', 0);
    assert.equal(h.call('getNextZombiePositions')[0], right);
    h.set('match.closedLane', undefined);
    h.call('spawnRoadSection', 'tunnel', 1, 3);
    assert.equal(h.call('getNextZombiePositions').length, 0);
    h.call('clearRoadSection');
    h.call('handleZombieSpawning', 501);
    const mini = h.get('zombies.children.entries').at(-1);
    assert.equal(mini.type, 'mini');
    assert.equal(mini.y, -mini.height);
    assert.ok([left, right].includes(mini.x));
    h.call('updateEntryWarning', h.get('match.lastSpawn') - 100);
    assert.equal(h.get('entryMarker.visible'), true, 'los normales mantienen el aviso');
    h.call('damageZombie', mini, mini.health, false);
    assert.equal(mini.active, false);
});

test('JG-124 lado y frecuencia mini son reproducibles por semilla', () => {
    function plan(seed) {
        const h = harness(); h.call('startGame');
        h.set('match.currentWave', 12); h.set('match.encounterSeed', seed);
        h.set('match.encounterRandomState', seed);
        h.call('planWaveObjects');
        return JSON.stringify(h.get('match.zombiePlan').filter(z => z.type === 'mini'));
    }
    assert.equal(plan(19), plan(19));
    assert.ok(Array.from({ length: 60 }, (_, i) => plan(i + 1)).some(result => result !== '[]'));
    assert.ok(Array.from({ length: 60 }, (_, i) => plan(i + 1)).some(result => result === '[]'));
});

test('JG-125 BACK UP respeta el máximo anterior lleno y el nuevo límite tras todos los jefes', () => {
    for (const [wave, limit, count] of [[5, 4, 1], [15, 8, 2], [25, 22, 3], [25, 24, 3]]) {
        const h = harness(); h.call('startGame'); h.call('clearSoldierPowerups');
        h.set('match.soldierLimit', limit); h.set('match.numSoldiers', limit);
        h.call('updateSoldiersFormation');
        h.set('match.currentWave', wave - 1); h.call('advanceWave');
        h.set('match.waveObjects', []);
        for (let i = 0; i < count; i++) h.call('handleZombieSpawning', h.get('match.lastSpawn') + 1);
        const bosses = [...h.get('zombies.children.entries')].filter(z => z.type === 'boss');
        assert.equal(bosses.length, count);
        for (const boss of bosses.slice(0, -1)) {
            h.call('damageZombie', boss, boss.health);
            assert.equal(h.get('match.soldierLimit'), limit);
        }
        h.call('damageZombie', bosses.at(-1), bosses.at(-1).health);
        assert.equal(h.get('match.soldierLimit'), Math.min(24, limit + 2));
        assert.equal(h.get('match.bossRewardPending'), true);
        if (limit === 24) {
            assert.equal(h.get('match.bossRewardOptions').includes('backup'), false);
            continue;
        }
        h.set('match.bossRewardOptions', ['backup', 'damage']);
        assert.equal(h.call('chooseBossReward', 'backup'), true);
        assert.equal(h.get('match.numSoldiers'), limit + 2);
        assert.equal(h.get('players.children.entries').length, limit + 2);
        assert.match(h.get('soldiersText.text'), new RegExp(String(limit + 2)));
    }
});

test('JG-125 la escena jugable ofrece BACK UP tras el jefe y permite sumar dos soldados', () => {
    const source = fs.readFileSync(path.join(__dirname, 'review-cases-recent.js'), 'utf8');
    const menu = fs.readFileSync(path.join(__dirname, 'review-regressions.html'), 'utf8');
    for (const [limit, wave] of [[4, 5], [22, 25], [24, 25]]) {
        const h = harness(); h.call('startGame');
        const replay = { hidden: true, after() {} };
        h.sandbox.document.getElementById = () => replay;
        h.sandbox.document.createElement = () => ({ after() {} });
        h.sandbox.location = { search: `?seed=125&stage=advanced&wave=${wave}&limit=${limit}`,
            href: `http://localhost/tests/review-regressions.html?seed=125&stage=advanced&wave=${wave}&limit=${limit}#JG-125` };
        h.sandbox.URLSearchParams = URLSearchParams;
        h.sandbox.URL = URL;
        h.sandbox.assert = (condition, message) => assert.ok(condition, message);
        h.sandbox.compareFormationHold = () => '';
        h.get('game').loop = { wake() {} };
        vm.runInContext(source, h.sandbox);
        h.get('cases')['JG-125'](h.scene);
        assert.equal(h.get('match.soldierLimit'), limit);
        assert.equal(h.get('match.numSoldiers'), limit);
        const count = h.get('match.zombiesPerWave');
        for (let i = 0; i < count; i++) h.call('handleZombieSpawning', h.get('match.lastSpawn') + 1);
        for (const boss of [...h.get('zombies.children.entries')].filter(z => z.type === 'boss'))
            h.call('damageZombie', boss, boss.health);
        assert.equal(h.get('match.bossRewardPending'), true);
        const offered = h.get('match.bossRewardOptions').includes('backup');
        assert.equal(offered, limit < 24);
        if (offered) {
            assert.equal(h.call('chooseBossReward', 'backup'), true);
            assert.equal(h.get('match.numSoldiers'), limit + 2);
        }
        assert.match(menu, new RegExp(`limit=${limit}#JG-125`));
    }
});

test('JG-126 furgoneta: semilla, cargamento visible, daño parcial y pasajeros al romperla', () => {
    function plan(seed) {
        const h = harness(); h.call('startGame');
        h.set('match.currentWave', 14); h.set('match.encounterSeed', seed);
        h.set('match.encounterRandomState', seed);
        h.set('match.encounterExposure', { gate: 2, road: 2, spikes: 2, barricade: 2, van: 2 });
        h.call('planWaveObjects');
        return { h, vans: h.get('match.waveObjects').filter(event => event.type === 'van')
            .map(event => [event.lane, event.cargo, event.due]) };
    }
    let chosen;
    for (let seed = 1; seed <= 200 && !chosen; seed++) {
        const candidate = plan(seed);
        if (candidate.vans.length) chosen = { seed, ...candidate };
    }
    assert.ok(chosen, 'alguna semilla debe programar la furgoneta');
    assert.equal(JSON.stringify(plan(chosen.seed).vans), JSON.stringify(chosen.vans));
    const { h } = chosen;
    const event = h.get('match.waveObjects').find(item => item.type === 'van');
    h.set('match.zombiesSpawned', 0);
    h.call('updateWaveObjects', event.due + 1);
    const van = h.get('zombies.children.entries').find(item => item.type === 'van');
    assert.ok(van && event.done);
    assert.equal(van.cargoHeads.list.length, event.cargo);
    assert.ok(van.cargoHeads.list.every(head => head.texture.key === 'zombie-van-head'));
    assert.equal(JSON.stringify(van.cargoHeads.list.map(head => [head.x, head.y])),
        JSON.stringify(Array.from({ length: event.cargo }, (_, index) =>
            [index % 2 === 0 ? -27 : 27, index < 2 ? 49 : 23])));
    assert.equal(van.cargoWindowFrame.texture.key, 'zombie-van-window-frame');
    van.y = 175;
    h.call('updateEntities');
    assert.equal(van.cargoHeads.y, van.y - van.height / 2);
    assert.equal(van.cargoHeads.x, van.x);
    assert.equal(van.cargoWindowFrame.y, van.y);
    h.call('damageZombie', van, 1, false);
    assert.equal(h.get('zombies.children.entries').filter(item => item.type === 'normal').length, 0);
    h.call('damageZombie', van, van.health, false);
    assert.equal(van.cargoHeads.active, false);
    assert.equal(van.cargoWindowFrame.active, false);
    const passengers = h.get('zombies.children.entries').filter(item => item.type === 'normal');
    assert.equal(passengers.length, event.cargo);
    assert.ok(passengers.every(item => item.y <= h.get('GAME_HEIGHT') - 360));
    assert.equal(h.get('match.lives'), h.get('STARTING_LIVES'));
    for (const passenger of passengers) h.call('removeZombie', passenger);
    assert.equal(h.get('match.zombiesInWave'), 0);
});

test('JG-126 dos pasajeros asoman delante y cuatro ocupan ambas ventanas laterales', () => {
    const h = harness(); h.call('startGame'); h.call('clearSoldierPowerups');
    for (const cargo of [2, 4]) {
        h.call('spawnZombie', 'van', 200, cargo);
        const van = h.get('zombies.children.entries').at(-1);
        assert.equal(JSON.stringify(van.cargoHeads.list.map(head => [head.x, head.y])),
            JSON.stringify(cargo === 2 ? [[-27, 49], [27, 49]] :
                [[-27, 49], [27, 49], [-27, 23], [27, 23]]));
        assert.ok(van.cargoHeads.list[0].y > van.cargoHeads.list.at(-1).y || cargo === 2,
            'los asientos delanteros están en la parte inferior de la imagen');
        assert.ok(van.cargoHeads.list.every(head => Math.abs(head.x) + 8 > van.width / 2),
            'las cabezas sobresalen del costado de la carrocería');
        h.call('removeZombie', van);
    }
});

test('JG-126 escapar descuenta cada pasajero una sola vez, incluso varias furgonetas y sin vidas negativas', () => {
    const h = harness(); h.call('startGame'); h.call('clearSoldierPowerups');
    h.set('match.waveObjects', []); h.set('match.zombiesSpawned', 0);
    h.set('match.zombiesPerWave', 99);
    h.set('match.lives', 8);
    h.call('spawnZombie', 'van', 260, 3);
    h.call('spawnZombie', 'van', 156, 2);
    const vans = [...h.get('zombies.children.entries')].filter(item => item.type === 'van');
    for (const van of vans) van.y = h.get('GAME_OVER_THRESHOLD') + 1;
    h.call('updateEntities');
    assert.equal(h.get('match.lives'), 3);
    assert.equal(h.get('match.livesLost'), 5);
    h.call('updateEntities');
    assert.equal(h.get('match.livesLost'), 5);
    h.call('spawnZombie', 'van', 260, 4);
    h.get('zombies.children.entries').at(-1).y = h.get('GAME_OVER_THRESHOLD') + 1;
    h.call('updateEntities');
    assert.equal(h.get('match.lives'), 0);
    assert.equal(h.get('match.gameOver'), true);
});

test('PO-37 la tabla comparte las pantallas Phaser START y GAME OVER', () => {
    let summary;
    let restarts = 0;
    const records = {
        showMenu() {}, hide() {},
        showGameOver(_score, _restart, details) { summary = details; },
        restart() { restarts++; return true; }
    };
    const h = harness({ zroadRecords: records });
    h.call('startGame');
    h.set('match.score', 123);
    h.set('match.currentWave', 8);
    h.call('triggerGameOver');
    assert.equal(summary.wave, 8);
    assert.match(summary.statsText, /Wave: 8/);
    assert.equal(h.get('gameOverText.visible'), true);
    assert.equal(h.get('restartText.visible'), true);
    assert.equal(h.get('finalStatsText.visible'), true);
    assert.equal(h.get('rankingFinalView.title.visible'), true);
    assert.equal(h.get('rankingFinalView.title.y') > h.get('finalStatsText.y'), true);
    assert.equal(h.get('rankingFinalView.title.y') < h.get('restartText.y'), true);
    h.scene.input.keyboard.emit('keydown-SPACE', { target: { closest: () => true } });
    assert.equal(restarts, 0);
    h.scene.input.keyboard.emit('keydown-SPACE', {});
    assert.equal(restarts, 1);
    assert.equal(h.scene.scene.restarts, 0);
});

test('PO-37 clasificación y reintento se dibujan en los menús Phaser', () => {
    let update;
    let retries = 0;
    const records = {
        subscribe(callback) { update = callback; },
        showMenu() { update({ mode: 'menu', records: [{ name: 'Ana', score: 100 }],
            status: '', retry: false }); },
        hide() { update({ mode: 'playing', records: [], status: '', retry: false }); },
        showGameOver() { update({ mode: 'finished', records: [{ name: 'Ana', score: 100 }],
            status: 'Ranking temporalmente no disponible', retry: true }); },
        refresh() { retries++; }
    };
    const h = harness({ zroadRecords: records });
    assert.equal(h.get('rankingMenuView.rows[0].name.text'), '1. Ana');
    assert.equal(h.get('rankingMenuView.rows[0].score.text'), '100');
    h.call('startGame');
    h.call('triggerGameOver');
    assert.equal(h.get('rankingFinalView.rows[0].name.text'), '1. Ana');
    assert.match(h.get('rankingFinalView.status.text'), /no disponible/);
    assert.equal(h.get('rankingFinalView.retry.visible'), true);
    h.get('rankingFinalView.retry').emit('pointerdown');
    assert.equal(retries, 1);
    const previous = h.get('rankingFinalView');
    h.call('create');
    assert.equal(previous.title.active, false);
    assert.equal(h.get('rankingFinalView.title.visible'), false);
    assert.equal(h.get('rankingMenuView.title.visible'), true);
});

function prepareBossRound(h, wave) {
    h.set('match.currentWave', wave - 1);
    h.call('advanceWave');
    h.set('match.waveObjects', []); // Aísla la recompensa del jefe de los apoyos opcionales.
    for (let i = 0; i < h.get('match.zombiesPerWave'); i++)
        h.call('handleZombieSpawning', h.get('match.lastSpawn') + 1);
    return [...h.get('zombies.children.entries')];
}

test('JG-105 médico lento cura cerca hasta la vida máxima y acompaña jefes desde la 25', () => {
    const h = harness(); h.call('startGame'); h.call('clearSoldierPowerups');
    assert.ok(h.get('ZOMBIE_TYPES.medic.speed') < h.get('ZOMBIE_TYPES.tough.speed'));
    h.call('spawnZombie', 'medic', 260); h.call('spawnZombie', 'normal', 260);
    const [medic, patient] = h.get('zombies.children.entries');
    medic.y = 100; patient.y = 115; patient.health = patient.maxHealth - 2;
    h.call('healNearMedics', 0); assert.equal(patient.health, patient.maxHealth - 1);
    h.call('healNearMedics', 500); assert.equal(patient.health, patient.maxHealth - 1);
    h.call('healNearMedics', 901); assert.equal(patient.health, patient.maxHealth);
    h.set('match.currentWave', 20); h.call('planWaveObjects');
    assert.ok(h.get('match.waveObjects').every(event => event.type !== 'medic'));
    h.set('match.currentWave', 25); h.call('planWaveObjects');
    assert.ok(h.get('match.waveObjects').filter(event => event.type === 'medic').length <= 1);
});

test('JG-105 matar al médico sortea un único botiquín al 25% con semilla fija', () => {
    for (const shouldDrop of [false, true]) {
        const h = harness(); h.call('startGame'); h.call('clearSoldierPowerups');
        h.set('match.currentWave', 12);
        let seed = 1;
        while ((planner.medicDropRoll(seed, 12, 1) < 0.25) !== shouldDrop) seed++;
        h.set('match.encounterSeed', seed);
        h.call('spawnZombie', 'medic', 260);
        const medic = h.get('zombies.children.entries[0]');
        medic.y = 150;
        h.call('damageZombie', medic, medic.health, false);
        const drops = h.get('powerups.children.entries').filter(p => p.active &&
            p.powerupType === h.get('PICKUP_TYPES.MEDKIT'));
        assert.equal(drops.length, shouldDrop ? 1 : 0);
        if (shouldDrop) assert.equal(drops[0].x, 260);
        h.call('damageZombie', medic, 999, false);
        assert.equal(h.get('powerups.children.entries').filter(p => p.active &&
            p.powerupType === h.get('PICKUP_TYPES.MEDKIT')).length, drops.length);
    }
});

test('JG-106 jefes patrullan más rápido y ancho al entrar en pantalla', () => {
    const h = harness(); h.call('startGame'); h.call('clearSoldierPowerups');
    for (const [wave, factor] of [[5, 1], [10, 1.15], [25, 1.6]]) {
        h.set('match.currentWave', wave);
        h.set('match.zombiesPerWave', 1);
        h.set('match.zombiesSpawned', 0);
        h.call('planWaveObjects');
        h.get('match.zombiePlan[0]').style = 'brute';
        h.call('spawnZombie', 'boss');
        const boss = h.get('zombies.children.entries').at(-1);
        boss.patrolTurnAt = Infinity;
        assert.equal(boss.health, h.get('match.currentZombieHealth') + 100 +
            150 * (wave / 5 - 1));
        assert.ok(Math.abs(boss.patrolVelocity) >= h.get('BOSS_PATROL_SPEED') * factor *
            (boss.bossStyle === 'spitter' ? 0.65 : 1) - 1e-8);
        boss.y = 100;
        const start = boss.x;
        for (let frame = 0; frame < 60; frame++) h.call('moveBoss', boss);
        assert.ok(Math.abs(boss.x - start) > 40);
        h.call('removeZombie', boss);
    }
});

test('JG-106 tres jefes patrullan por separado sin invadir el lateral cerrado', () => {
    for (const closed of [undefined, 0, 4]) {
        const h = harness(); h.call('startGame'); h.call('clearSoldierPowerups');
        h.set('match.closedLane', closed);
        h.set('match.currentWave', 24); h.call('advanceWave');
        for (let i = 0; i < 3; i++) h.call('handleZombieSpawning', h.get('match.lastSpawn') + 1);
        const bosses = [...h.get('zombies.children.entries')];
        assert.equal(bosses.length, 3, `cierre ${closed}`);
        bosses.forEach(boss => { boss.y = 100; });
        const xs = bosses.map(() => []);
        for (let tick = 0; tick < 720; tick++) {
            h.set('match.simulationTick', tick);
            for (const boss of bosses) h.call('moveBoss', boss);
            bosses.forEach((boss, index) => xs[index].push(boss.x));
            for (const boss of bosses) {
                const bounds = h.call('getRoadBounds', boss.y, boss.height);
                assert.ok(boss.x - boss.width / 2 >= bounds.left - 1e-6);
                assert.ok(boss.x + boss.width / 2 <= bounds.right + 1e-6);
                assert.equal(h.call('closedLaneBlocks', boss.x, boss.width), false);
            }
            for (let i = 1; i < bosses.length; i++)
                assert.ok(bosses[i].x - bosses[i - 1].x >= bosses[i].width + h.get('TRAFFIC_GAP') - 1e-6);
        }
        const ranges = xs.map(path => Math.max(...path) - Math.min(...path));
        assert.ok(ranges.every(range => range > (closed === undefined ? 150 : 100)),
            `patrullas individuales con lateral ${closed}: ${ranges}`);
        assert.notDeepEqual(xs[0], xs[1], 'cada jefe recorre su propia trayectoria');
    }
});

test('JG-106 los giros y cambios de ritmo siguen la semilla sin salir del carril abierto', () => {
    function trace(seed, closed) {
        const h = harness(); h.call('startGame'); h.call('clearSoldierPowerups');
        h.set('match.currentWave', 24);
        h.set('match.encounterSeed', seed);
        h.call('advanceWave');
        h.set('match.closedLane', closed);
        for (let i = 0; i < 3; i++) h.call('handleZombieSpawning', h.get('match.lastSpawn') + 1);
        const bosses = h.get('zombies.children.entries');
        bosses.forEach(boss => { boss.y = 100; });
        const samples = bosses.map(() => []);
        const changes = bosses.map(() => []);
        const lastDirections = bosses.map(boss => Math.sign(boss.patrolVelocity));
        for (let tick = 0; tick < 720; tick++) {
            h.set('match.simulationTick', tick);
            for (const [index, boss] of bosses.entries()) {
                h.call('moveBoss', boss);
                const direction = Math.sign(boss.patrolVelocity);
                if (direction !== lastDirections[index]) changes[index].push(tick);
                lastDirections[index] = direction;
                if (tick % 20 === 0) samples[index].push(Math.round(boss.x * 10) / 10);
            }
            for (const boss of bosses) assert.equal(h.call('closedLaneBlocks', boss.x, boss.width), false);
        }
        assert.ok(changes.every(turns => turns.length >= 2));
        assert.notDeepEqual(changes[0], changes[1]);
        return { samples, changes };
    }
    assert.deepEqual(trace(123, 0), trace(123, 0));
    assert.notDeepEqual(trace(123, 0), trace(941, 0));
    trace(123, 4);
});

test('JG-95 sorteo independiente reproducible, distinto y limitado en 200 semillas', () => {
    const h = harness();
    const seen = new Set();
    h.set('match.currentWave', 5);
    for (let seed = 1; seed <= 200; seed++) {
        h.set('match.encounterSeed', seed);
        const before = h.get('match.encounterRandomState');
        const options = [...h.call('drawBossRewards')];
        assert.equal(options.length, 2);
        assert.notEqual(options[0], options[1]);
        assert.deepEqual(options, [...h.call('drawBossRewards')]);
        assert.equal(h.get('match.encounterRandomState'), before);
        options.forEach(option => seen.add(option));
    }
    assert.ok(seen.size >= 7);
    h.set('match.currentWave', 25);
    const lateRewards = new Set();
    for (let seed = 1; seed <= 200; seed++) {
        h.set('match.encounterSeed', seed);
        for (const option of h.call('drawBossRewards')) lateRewards.add(option);
    }
    assert.equal(lateRewards.size, 18);
    h.set('match.bossUpgrades.caliber', 2);
    h.set('match.bossUpgrades.reinforcement', 2);
    h.set('match.soldierLimit', 24);
    assert.ok(!h.call('drawBossRewards').includes('caliber'));
    assert.ok(!h.call('drawBossRewards').includes('reinforcement'));
    h.set('match.numSoldiers', h.get('match.soldierLimit'));
    assert.ok(!h.call('drawBossRewards').includes('backup'));
});

test('JG-95 perforación, calibre y munición fría se aplican al disparar', () => {
    const h = harness(); h.call('startGame');
    h.set('match.bossUpgrades.piercing', 1);
    h.set('match.bossUpgrades.caliber', 2);
    h.set('match.bossUpgrades.cold', 1);
    const soldier = h.get('players.children.entries[0]');
    for (let shot = 1; shot <= 4; shot++) {
        h.call('shootBulletFrom', soldier);
        const bullet = h.get('bullets.children.entries').at(-1);
        assert.equal(bullet.remainingTargets, 2);
        assert.equal(bullet.displayWidth, bullet.width * 1.5);
        assert.equal(!!bullet.cold, shot === 4);
    }
});

test('JG-95 los niveles y las opciones inválidas no conceden recompensas', () => {
    const h = harness(); h.call('startGame');
    h.set('match.currentWave', 25);
    h.set('match.bossRewardPending', true);
    h.set('match.bossRewardOptions', ['reinforcement', 'poison']);
    const before = h.get('match.soldierLimit');
    assert.equal(h.call('chooseBossReward', 'damage'), false);
    assert.equal(h.get('match.soldierLimit'), before);
    h.call('chooseBossReward', 'reinforcement');
    assert.equal(h.get('match.soldierLimit'), before + 2);
    assert.equal(h.get('match.bossUpgrades.reinforcement'), 1);
});

test('JG-113 la torreta elige carril, dispara a mitad de cadencia y sobrevive a pinchos', () => {
    const h = harness(); h.call('startGame');
    h.set('match.currentWave', 10);
    h.set('match.bossRewardPending', true);
    h.set('match.bossRewardOptions', ['turret', 'damage']);
    h.set('bossRewardOverlay', h.call('createBossRewardOverlay', ['turret', 'damage']));
    assert.equal(h.call('chooseBossReward', 'turret'), false);
    assert.equal(h.get('match.turretPlacementPending'), true);
    assert.equal(h.call('finishTurretChoice', 4), true);
    const turret = h.get('turrets[0]');
    assert.equal(turret.x, h.call('getLaneCenter', 4));
    assert.equal(h.get('match.numSoldiers'), 1);
    h.call('updateTurrets', 1);
    assert.equal(h.get('bullets.children.entries').length, 1);
    assert.equal(h.get('bullets.children.entries[0].damage'), h.get('match.bulletDamage'));
    const next = turret.nextShotAt;
    assert.equal(next, 1 + h.get('match.currentFireRate') * 2);
    h.call('updateTurrets', next);
    assert.equal(h.get('bullets.children.entries').length, 1);
    h.call('updateTurrets', next + 1);
    assert.equal(h.get('bullets.children.entries').length, 2);
    h.set('spikeStrip', { shape: { x: turret.x, y: turret.y, width: 96, height: 60 } });
    h.call('updateTurrets', next + 2);
    assert.equal(turret.active, true);
    h.set('spikeStrip', null);
    h.call('spawnRoadSection', 'tunnel', 0, 3);
    h.set('roadSection.y', turret.y);
    h.call('updateTurrets', next + 3);
    assert.equal(turret.active, false);
});

test('JG-91 el túnel hiere una vez solo a los soldados tocados con 4, 8 y 24', () => {
    for (const [count, profile] of [[4, 'wide'], [8, 'balanced'], [24, 'compact']]) {
        const h = harness({}, profile); h.call('startGame');
        h.set('match.soldierLimit', 24);
        h.set('match.numSoldiers', count);
        h.call('updateSoldiersFormation');
        assert.equal(h.call('spawnRoadSection', 'tunnel', 1, 3,
            { laneOffset: 1, columns: 3, rows: 3, offsetY: 0 }), true);
        const soldiers = [...h.get('players.children.entries')];
        soldiers[0].x = h.call('getLaneCenter', 1);
        h.set('roadSection.y', soldiers[Math.floor(count / 2)].y);
        h.set('roadSection.tunnelSpike.shape.y', h.get('roadSection.y'));
        const shape = h.get('roadSection.tunnelSpike.shape');
        const touched = soldiers.filter(soldier => h.get('ZDCollisionRules')
            .sweepsObstacle(soldier, soldier.x, soldier.x, shape)).length;
        assert.ok(touched > 0 && touched < count, `Perfil ${profile}: ${touched}/${count}`);
        h.call('applyTunnelSpikeContact');
        assert.equal(h.get('match.numSoldiers'), count - touched);
        assert.equal(h.get('match.spikeLosses'), touched);
        assert.equal(h.get('match.soldierLimit'), 24);
        h.call('applyTunnelSpikeContact');
        assert.equal(h.get('match.spikeLosses'), touched);
        assert.equal(h.get('match.gameOver'), false);
        h.call('togglePause');
        const tick = h.get('match.simulationTick');
        h.call('update', 0, 100);
        assert.equal(h.get('match.simulationTick'), tick);
        h.call('create');
        assert.equal(h.get('roadSection'), null);
        assert.equal(h.get('match.spikeLosses'), 0);
    }
});

test('JG-91 el túnel impide entradas en el carril dañado y ofrece otros', () => {
    const h = harness(); h.call('startGame');
    h.call('spawnRoadSection', 'tunnel', 1, 3,
        { laneOffset: 1, columns: 3, rows: 2, offsetY: -50 });
    const entry = { y: -250, width: 25, height: 25, speed: 3 };
    assert.equal(h.call('roadBlocksEntry', { ...entry, x: h.call('getLaneCenter', 2) }), true);
    assert.equal(h.call('roadBlocksEntry', { ...entry, x: h.call('getLaneCenter', 1) }), false);
});

test('BACK UP incorpora dos soldados al instante y respeta el máximo actual', () => {
    for (const [initial, limit, expected] of [[1, 4, 3], [3, 4, 4]]) {
        const h = harness(); h.call('startGame');
        h.set('match.numSoldiers', initial);
        h.call('updateSoldiersFormation');
        h.set('match.soldierLimit', limit);
        h.set('match.bossRewardPending', true);
        h.set('match.bossRewardOptions', ['backup', 'damage']);
        assert.equal(h.call('chooseBossReward', 'backup'), true);
        assert.equal(h.get('match.numSoldiers'), expected);
        assert.equal(h.get('players.children.entries').length, expected);
        assert.equal(h.get('match.soldierLimit'), limit);
    }
});

test('JG-95 escudo evita el final inmediato', () => {
    const shield = harness(); shield.call('startGame');
    shield.set('match.bossUpgrades.shield', 1);
    const soldier = shield.get('players.children.entries[0]');
    shield.call('hitPlayer', soldier, null);
    assert.equal(shield.get('match.lives'), 2);
    assert.equal(shield.get('match.gameOver'), false);
    shield.call('hitPlayer', soldier, null);
    assert.equal(shield.get('match.lives'), 2);

});

test('JG-95 veneno y frío conservan pulsos y ralentización', () => {
    const h = harness(); h.call('startGame');
    h.set('match.bossUpgrades.poison', 1);
    h.set('match.bossUpgrades.cold', 1);
    h.call('spawnZombie');
    const zombie = h.get('zombies.children.entries[0]');
    zombie.health = zombie.maxHealth = 5;
    const soldier = h.get('players.children.entries[0]');
    for (let shot = 0; shot < 4; shot++) h.call('shootBulletFrom', soldier);
    const bullet = h.get('bullets.children.entries').at(-1);
    h.call('processBulletZombieHit', bullet, zombie);
    assert.equal(zombie.slowFactor, 0.75);
    assert.equal(zombie.poisonNext, 1000);
    h.set('match.simulationTick', 61);
    const health = zombie.health;
    h.call('updateEntities');
    assert.ok(zombie.health < health);
    assert.equal(zombie.poisonNext, 2000);
});

test('JG-121 botiquín con vidas completas concede 100 puntos una vez y conserva la reserva', () => {
    for (const reserve of [false, true]) {
        let finalScore;
        const h = harness({ zroadRecords: {
            showMenu() {}, hide() {}, showGameOver(score) { finalScore = score; }
        } });
        h.call('startGame');
        h.set('match.score', 25);
        if (reserve) h.set('match.bossUpgrades.reserve', 1);
        h.call('createPickup', 250, 300, h.get('PICKUP_TYPES.MEDKIT'));
        const pickup = h.get('powerups.children.entries').at(-1);
        const soldier = h.get('players.children.entries[0]');
        h.call('collectPowerup', soldier, pickup);
        assert.equal(h.get('match.score'), 125);
        assert.equal(h.get('scoreText.text'), 'Score: 125');
        assert.equal(h.get('match.lives'), h.get('STARTING_LIVES'));
        assert.equal(h.get('match.livesRecovered'), 0);
        assert.equal(h.get('match.reserveMedkit'), reserve);
        h.call('collectPowerup', soldier, pickup);
        assert.equal(h.get('match.score'), 125);
        h.call('triggerGameOver');
        assert.equal(finalScore, 125);
    }
});

test('JG-121 botiquín que cura o desaparece sin recogerse no da puntos', () => {
    const h = harness(); h.call('startGame');
    const soldier = h.get('players.children.entries[0]');
    h.call('createPickup', 250, 300, h.get('PICKUP_TYPES.MEDKIT'));
    const lost = h.get('powerups.children.entries').at(-1);
    lost.destroy();
    assert.equal(h.get('match.score'), 0);
    h.set('match.lives', h.get('STARTING_LIVES') - 1);
    h.set('match.bossUpgrades.reserve', 1);
    h.call('createPickup', 250, 300, h.get('PICKUP_TYPES.MEDKIT'));
    const heal = h.get('powerups.children.entries').at(-1);
    h.call('collectPowerup', soldier, heal);
    assert.equal(h.get('match.lives'), h.get('STARTING_LIVES'));
    assert.equal(h.get('match.livesRecovered'), 1);
    assert.equal(h.get('match.score'), 0);
    assert.equal(h.get('match.reserveMedkit'), false);
});

test('JG-95 un botiquín sobrante se guarda y recupera una vida perdida', () => {
    const h = harness(); h.call('startGame');
    h.set('match.bossUpgrades.reserve', 1);
    h.call('createPickup', 250, 300, h.get('PICKUP_TYPES.MEDKIT'));
    h.call('collectPowerup', h.get('players.children.entries[0]'),
        h.get('powerups.children.entries[0]'));
    assert.equal(h.get('match.reserveMedkit'), true);
    const lives = h.get('match.lives');
    h.call('loseLife');
    assert.equal(h.get('match.lives'), lives);
    assert.equal(h.get('match.reserveMedkit'), false);
});

test('JG-95 adrenalina se activa al perder soldados y espera seis segundos', () => {
    const h = harness(); h.call('startGame');
    h.set('match.bossUpgrades.adrenaline', 1);
    h.set('match.previousSoldiers', 3);
    h.set('match.numSoldiers', 2);
    h.call('updateSoldierCountDisplay');
    assert.equal(h.get('match.adrenalineUntil'), 3000);
    assert.equal(h.get('match.adrenalineReadyAt'), 6000);
    h.set('match.numSoldiers', 1);
    h.call('updateSoldierCountDisplay');
    assert.equal(h.get('match.adrenalineUntil'), 3000);
});

test('JG-95 recluta de reserva se incorpora una vez entre rondas jefe', () => {
    const h = harness(); h.call('startGame');
    h.set('match.bossUpgrades.recruit', 1);
    h.set('match.zombiesSpawned', h.get('match.zombiesPerWave'));
    h.set('match.zombiesInWave', 0);
    h.set('match.waveObjects', []);
    h.call('checkWaveComplete');
    assert.equal(h.get('match.numSoldiers'), 2);
    assert.equal(h.get('match.reserveRecruitUsed'), true);
});

test('JG-95 cerrar un arcén desvía enemigos y suministros desde la siguiente ronda', () => {
    const h = harness(); h.call('startGame');
    h.set('match.currentWave', 15);
    h.set('match.bossRewardPending', true);
    h.set('match.bossRewardOptions', ['shoulder', 'damage']);
    h.set('match.shoulderChoicePending', true);
    h.call('finishShoulderChoice', 0);
    assert.equal(h.get('match.currentWave'), 16);
    assert.equal(h.get('match.closedLane'), 0);
    h.call('spawnZombie', 'normal', h.get('GAME_WIDTH') / 10);
    assert.equal(h.call('closedLaneBlocks', h.get('zombies.children.entries[0].x'),
        h.get('zombies.children.entries[0].width')), false);
    assert.equal(h.call('findTrafficLane', { y: -20, width: 10, height: 10,
        speed: 1 }, 0) !== h.get('GAME_WIDTH') / 10, true);
});

test('JG-95 la elección de lateral requiere una segunda pulsación y no contamina el jefe siguiente', () => {
    const h = harness(); h.call('startGame');
    h.set('match.currentWave', 15);
    h.call('openBossReward');
    h.set('match.bossRewardOptions', ['shoulder', 'damage']);
    assert.equal(h.call('chooseBossReward', 'shoulder'), false);
    assert.equal(h.get('match.bossRewardPending'), true);
    h.call('chooseBossReward', 'damage');
    assert.equal(h.get('match.closedLane'), 4);
    assert.equal(h.get('match.shoulderChoicePending'), false);
});

test('JG-95 la octava baja empuja y el rebote alcanza a un vecino', () => {
    const h = harness(); h.call('startGame');
    h.set('match.bossUpgrades.shockwave', 1);
    h.set('match.bossUpgrades.ricochet', 1);
    h.set('match.normalKills', 7);
    h.call('spawnZombie'); h.call('spawnZombie'); h.call('spawnZombie');
    const [first, second, neighbor] = h.get('zombies.children.entries');
    first.health = first.maxHealth = 1;
    second.health = second.maxHealth = 1;
    neighbor.health = neighbor.maxHealth = 5;
    first.y = second.y = neighbor.y = 60;
    h.call('shootBulletFrom', h.get('players.children.entries[0]'));
    const bullet = h.get('bullets.children.entries[0]');
    h.call('processBulletZombieHit', bullet, first);
    assert.equal(first.active, false);
    assert.equal(second.active, true);
    assert.ok(second.health < 1);
    assert.ok(neighbor.y < 60);
});

test('JG-95 imán aumenta suministros positivos con 200 semillas reproducibles', () => {
    const h = harness();
    let extraBoxes = 0;
    let baselinePositive = 0;
    let boostedPositive = 0;
    for (let seed = 1; seed <= 200; seed++) {
        const plan = magnet => {
            h.set('match.currentWave', 16);
            h.set('match.zombiesPerWave', 25);
            h.set('match.lives', 2);
            h.set('match.waveObjects', []);
            h.set('match.encounterSeed', seed);
            h.set('match.encounterRandomState', seed);
            h.set('match.bossUpgrades.magnet', magnet);
            h.set('match.encounterExposure', { gate: 1, medkit: 1, scout: 1,
                spikes: 1, barricade: 1, road: 1, decoy: 1 });
            h.call('planWaveObjects');
            return [...h.get('match.waveObjects')];
        };
        const base = plan(0);
        const boosted = plan(1);
        assert.equal(base.filter(event => event.type === 'supply').length, 1);
        assert.deepEqual(boosted.map(event => [event.type, event.lane, event.due]),
            plan(1).map(event => [event.type, event.lane, event.due]));
        extraBoxes += boosted.filter(event => event.type === 'supply').length - 1;
        baselinePositive += base.filter(event => ['medkit', 'scout'].includes(event.type)).length;
        boostedPositive += boosted.filter(event => ['medkit', 'scout'].includes(event.type)).length;
    }
    assert.ok(extraBoxes >= 15 && extraBoxes <= 45);
    assert.ok(boostedPositive > baselinePositive);
});

test('JG-95 tiro de apertura empuja una vez al zombi sano', () => {
    const h = harness(); h.call('startGame');
    h.set('match.bossUpgrades.opening', 1);
    h.call('spawnZombie');
    const zombie = h.get('zombies.children.entries[0]');
    zombie.health = zombie.maxHealth = 5;
    zombie.y = 80;
    h.call('shootBulletFrom', h.get('players.children.entries[0]'));
    h.call('processBulletZombieHit', h.get('bullets.children.entries[0]'), zombie);
    assert.equal(zombie.y, 80 - zombie.height / 2);
    assert.equal(zombie.openingHit, true);
});

test('JG-95 congelacion y tiro inicial no duplican el retroceso del mismo zombi', () => {
    const h = harness(); h.call('startGame');
    h.set('match.bossUpgrades.opening', 1);
    h.set('match.bossUpgrades.cold', 1);
    h.call('spawnZombie');
    const zombie = h.get('zombies.children.entries[0]');
    zombie.health = zombie.maxHealth = 100;
    zombie.y = 120;
    const soldier = h.get('players.children.entries[0]');
    for (let shot = 0; shot < 4; shot++) h.call('shootBulletFrom', soldier);
    const coldBullet = h.get('bullets.children.entries').at(-1);
    assert.equal(coldBullet.cold, true);
    h.call('processBulletZombieHit', coldBullet, zombie);
    const pushedY = zombie.y;
    assert.equal(pushedY, 120 - zombie.height / 2);
    assert.equal(zombie.slowFactor, 0.75);
    h.call('processBulletZombieHit', coldBullet, zombie);
    assert.equal(zombie.y, pushedY);
    h.call('shootBulletFrom', soldier);
    h.call('processBulletZombieHit', h.get('bullets.children.entries').at(-1), zombie);
    assert.equal(zombie.y, pushedY);
    assert.equal(zombie.openingHit, true);
});

test('JG-95 tiro de apertura también empuja zombis rápidos y anchos, sin afectar a jefes', () => {
    for (const type of ['fast', 'tough', 'boss']) {
        const h = harness(); h.call('startGame');
        h.set('match.bossUpgrades.opening', 1);
        h.call('spawnZombie', type);
        const zombie = h.get('zombies.children.entries[0]');
        zombie.health = zombie.maxHealth = 100;
        zombie.y = 80;
        h.call('shootBulletFrom', h.get('players.children.entries[0]'));
        h.call('processBulletZombieHit', h.get('bullets.children.entries[0]'), zombie);
        assert.equal(zombie.y, type === 'boss' ? 80 : 80 - zombie.height / 2);
    }
});

test('JG-95 el cierre construye una barrera permanente y se limpia al reiniciar', () => {
    const h = harness(); h.call('startGame');
    h.call('activateClosedLane', 0);
    const barrier = h.get('match.closedLaneShape');
    assert.ok(barrier);
    assert.match(h.get('match.closedLaneLabel.text'), /GUARDARRAÍL/);
    h.call('resetGameState');
    assert.equal(h.get('match.closedLane'), undefined);
});

test('JG-95 el guardarraíl frena la formación y deja fuera zombis, cajas y puertas', () => {
    for (const lane of [0, 4]) {
        const h = harness(); h.call('startGame');
        const edge = h.get('GAME_WIDTH') / 5;
        const closedX = lane === 0 ? edge / 2 : h.get('GAME_WIDTH') - edge / 2;
        const soldier = h.get('players.children.entries[0]');
        h.call('activateClosedLane', lane);
        h.call('moveSoldiers', lane === 0 ? -1000 : 1000);
        assert.equal(soldier.active, true);
        assert.equal(h.get('match.gameOver'), false);
        assert.equal(h.call('closedLaneBlocks', soldier.x, soldier.width), false);
        h.call('updateEntities');
        assert.equal(soldier.active, true);

        h.call('spawnZombie', 'fast', closedX);
        assert.equal(h.call('closedLaneBlocks', h.get('zombies.children.entries[0].x'), 28), false);
        h.get('zombies.children.entries[0]').destroy();
        h.call('createPickup', closedX, -40, h.get('PICKUP_TYPES.MEDKIT'), true);
        assert.equal(h.call('closedLaneBlocks', h.get('powerups.children.entries[0].x'),
            h.get('powerups.children.entries[0].width')), false);
        h.get('powerups.children.entries[0]').destroy();
        h.call('spawnSoldierPowerup', lane);
        assert.equal(h.call('closedLaneBlocks', h.get('soldierPowerups[0].circle.x'),
            h.get('soldierPowerups[0].circle.width')), false);
        h.set('match.currentWave', 25);
        h.set('match.zombiesPerWave', 4);
        h.set('match.zombiesSpawned', lane === 0 ? 0 : 3);
        const bossPositions = h.call('getNextZombiePositions', { type: 'boss' });
        assert.equal(bossPositions.length, 1);
        assert.equal(h.call('closedLaneBlocks', bossPositions[0],
            h.get('ZOMBIE_TYPES.boss.width')), false);
    }
});

test('JG-89 capacidad 4, ronda completa, bajas únicas, conservación y tope 24', () => {
    const h = harness(); h.call('startGame');
    assert.equal(h.get('match.soldierLimit'), 4);
    assert.equal(h.get('MAX_SOLDIERS'), 24);
    assert.match(h.get('soldiersText.text'), /1 \/ 4/);
    const original = h.get('players.children.entries[0]');
    for (let round = 1; round <= 12; round++) {
        const enemies = prepareBossRound(h, round * 5);
        const before = h.get('match.soldierLimit');
        for (const [index, boss] of enemies.entries()) {
            h.call('damageZombie', boss, boss.health, false);
            h.call('damageZombie', boss, 999, false);
            assert.equal(h.get('match.soldierLimit'), index === enemies.length - 1
                ? Math.min(24, before + 2) : before);
        }
        assert.equal(h.get('match.numSoldiers'), 1);
        assert.equal(h.get('players.children.entries[0]'), original);
        h.call('checkWaveComplete');
        assert.equal(h.get('match.bossRewardPending'), true);
        h.set('match.bossRewardOptions', ['damage', 'speed']);
        assert.equal(h.call('chooseBossReward', round % 2 ? 'damage' : 'speed'), true);
        assert.equal(h.get('match.bossesDefeatedInWave'), 0);
    }
    assert.equal(h.get('match.soldierLimit'), 24);
    h.call('resetGameState');
    assert.equal(h.get('match.soldierLimit'), 4);
    assert.equal(h.get('match.bossesDefeatedInWave'), 0);
});

test('JG-89 jefe fugado no premia; reemplazo y pausa conservan la progresión', () => {
    const h = harness(); h.call('startGame');
    const [boss] = prepareBossRound(h, 5);
    boss.y = h.get('GAME_OVER_THRESHOLD') + 1;
    h.call('updateEntities');
    assert.equal(h.get('match.soldierLimit'), 4);
    assert.equal(h.get('match.currentWave'), 5);
    h.call('handleZombieSpawning', h.get('match.lastSpawn') + 1);
    const replacement = h.get('zombies.children.entries[0]');
    h.call('togglePause');
    const tick = h.get('match.simulationTick');
    h.call('update', 10000, 1000);
    assert.equal(h.get('match.simulationTick'), tick);
    assert.equal(h.get('match.soldierLimit'), 4);
    h.call('togglePause');
    h.call('damageZombie', replacement, replacement.health);
    assert.equal(h.get('match.soldierLimit'), 6);
    h.set('match.bossRewardOptions', ['damage', 'speed']);
    assert.equal(h.call('chooseBossReward', 'damage'), true);
    const enemies = prepareBossRound(h, 15);
    h.call('damageZombie', enemies[0], enemies[0].health, false);
    enemies[1].y = h.get('GAME_OVER_THRESHOLD') + 1;
    h.call('updateEntities');
    assert.equal(h.get('match.currentWave'), 16);
    assert.equal(h.get('match.soldierLimit'), 6);
});

test('JG-89 puertas, formación, HUD y revisión avanzada respetan la capacidad', () => {
    const h = harness(); h.call('startGame'); h.call('spawnSoldierPowerup');
    const gate = h.get('soldierPowerups[0]'); gate.value = 30;
    assert.equal(h.call('getSoldierCountAfterGate', gate), 4);
    h.call('collectSoldierPowerup', gate);
    assert.equal(h.get('match.numSoldiers'), 4);
    assert.equal(h.get('players.children.entries.length'), 4);
    assert.match(h.get('soldiersText.text'), /4 \/ 4/);
    const soldiers = [...h.get('players.children.entries')];
    const enemies = prepareBossRound(h, 5);
    h.call('damageZombie', enemies[0], enemies[0].health);
    assert.match(h.get('soldiersText.text'), /4 \/ 6/);
    h.set('match.bossRewardOptions', ['damage', 'speed']);
    assert.equal(h.call('chooseBossReward', 'damage'), true);
    assert.deepEqual(h.get('players.children.entries'), soldiers);
    h.call('spawnSoldierPowerup');
    const next = h.get('soldierPowerups[0]'); next.value = 50;
    h.call('collectSoldierPowerup', next);
    assert.equal(h.get('match.numSoldiers'), 6);
    h.set('match.numSoldiers', 24); h.call('updateSoldiersFormation');
    assert.equal(h.get('players.children.entries.length'), 6);
    vm.runInContext(fs.readFileSync(path.join(__dirname, 'review-cases-recent.js'), 'utf8').split('const cases =')[0], h.sandbox);
    h.set('match.currentWave', 99);
    h.call('prepareAdvancedEncounterReview', h.scene);
    assert.equal(h.get('match.numSoldiers'), 6);
});

test('JG-89 explorador recluta hasta el límite dinámico y no recrea la formación llena', () => {
    for (const [limit, count] of [[4,3],[4,4],[6,5],[24,24]]) {
        const h = harness(); h.call('startGame');
        h.set('match.soldierLimit', limit);
        h.set('match.numSoldiers', count); h.call('updateSoldiersFormation');
        h.set('match.waveObjects', [{type:'scout',done:true,enteredAt:0}]);
        h.call('updateScout', 0);
        const actor = h.get('scout');
        const soldier = h.get('players.children.entries[0]');
        soldier.x = h.get('GAME_WIDTH') / 2;
        soldier.y = h.get('SCOUT_Y');
        actor.x = soldier.x - h.get('SCOUT_SPEED');
        const original = [...h.get('players.children.entries')];
        h.call('updateScout', 1);
        assert.equal(h.get('match.numSoldiers'), Math.min(limit, count+1));
        assert.equal(actor.active, false);
        if(count === limit) assert.deepEqual(h.get('players.children.entries'), original);
        h.call('updateScout', 2);
        assert.equal(h.get('match.numSoldiers'), Math.min(limit, count+1));
    }
});

test('JG-94 una elección tras el último jefe congela el juego y avanza una sola ronda', () => {
    for (const [wave, choice] of [[5, 'damage'], [15, 'speed'], [25, 'damage']]) {
        const h = harness(); h.call('startGame');
        const bosses = prepareBossRound(h, wave);
        const tick = h.get('match.simulationTick');
        const damage = h.get('match.bulletDamage');
        const bonus = h.get('match.permanentFireRateBonus');
        const score = h.get('match.score');
        for (const boss of bosses.slice(0, -1)) {
            h.call('damageZombie', boss, boss.health);
            assert.equal(h.get('match.bossRewardPending'), false);
            assert.equal(h.get('match.currentWave'), wave);
        }
        const last = bosses.at(-1);
        h.call('damageZombie', last, last.health);
        assert.equal(h.get('match.bossRewardPending'), true);
        assert.equal(h.get('match.currentWave'), wave);
        assert.equal(h.scene.physics.paused, true);
        assert.equal(h.scene.time.paused, true);
        assert.equal(h.get('bossRewardOverlay.active'), true);
        h.call('damageZombie', last, 999);
        h.call('checkWaveComplete');
        h.call('update', 30000, 30000);
        h.call('togglePause');
        h.scene.input.keyboard.emit('keydown-UP', { repeat: false });
        h.scene.input.emit('pointerdown', { id: 8, x: 180, y: 440, button: 0 });
        assert.equal(h.get('match.simulationTick'), tick);
        assert.equal(h.get('match.dragPointerId'), null);
        assert.equal(h.get('match.pausedAt'), null);
        assert.equal(h.call('chooseBossReward', 'invalid'), false);
        const buttons = h.get('bossRewardOverlay.childrenList');
        assert.equal(buttons[4].y, buttons[5].y);
        assert.ok(buttons[4].x < buttons[5].x);
        assert.ok(buttons[4].text.length > 0);
        assert.ok(buttons[5].text.length > 0);
        h.set('match.bossRewardOptions', [choice, choice === 'damage' ? 'speed' : 'damage']);
        h.call('chooseBossReward', choice);
        assert.equal(h.get('match.currentWave'), wave + 1);
        assert.equal(h.get('match.bossRewardPending'), false);
        assert.equal(h.scene.physics.paused, false);
        assert.equal(h.scene.time.paused, false);
        assert.equal(h.get('bossRewardOverlay'), null);
        assert.equal(h.get('match.bulletDamage'), damage + (choice === 'damage' ? 1 : 0));
        assert.equal(h.get('match.permanentFireRateBonus'), bonus + (choice === 'speed' ? 15 : 0));
        assert.equal(h.get('match.score'), score + bosses.length * h.get('BOSS_REWARD') + 50);
        assert.equal(h.call('chooseBossReward', choice), false);
        h.call('checkWaveComplete');
        assert.equal(h.get('match.currentWave'), wave + 1);
        h.call('resetGameState');
        assert.equal(h.get('match.bossRewardPending'), false);
        assert.equal(h.get('bossRewardOverlay'), null);
        assert.equal(h.get('match.permanentFireRateBonus'), 0);
    }
});

test('JG-94 pausa previa, jefe fugado y fin de partida no conceden elecciones', () => {
    const h = harness(); h.call('startGame');
    const [boss] = prepareBossRound(h, 5);
    h.call('togglePause');
    h.call('damageZombie', boss, boss.health, false);
    h.call('checkWaveComplete');
    assert.equal(h.get('match.bossRewardPending'), false);
    assert.notEqual(h.get('match.pausedAt'), null);
    h.call('togglePause');
    h.call('checkWaveComplete');
    assert.equal(h.get('match.bossRewardPending'), true);
    h.set('match.bossRewardOptions', ['speed', 'damage']);
    h.call('chooseBossReward', 'speed');
    const bosses = prepareBossRound(h, 15);
    h.call('damageZombie', bosses[0], bosses[0].health, false);
    bosses[1].y = h.get('GAME_OVER_THRESHOLD') + 1;
    h.call('updateEntities');
    assert.equal(h.get('match.currentWave'), 16);
    assert.equal(h.get('match.bossRewardPending'), false);
    const final = prepareBossRound(h, 25);
    h.call('triggerGameOver');
    h.call('damageZombie', final[0], final[0].health);
    assert.equal(h.get('match.bossRewardPending'), false);
});

test('JG-94 las tres rondas tienen escenario jugable con ayuda, pausa y repetición', () => {
    const source = fs.readFileSync(path.join(__dirname, 'review-cases-recent.js'), 'utf8');
    const menu = fs.readFileSync(path.join(__dirname, 'review-regressions.html'), 'utf8');
    for (const wave of [5, 15, 25]) {
        const h = harness(); h.call('startGame');
        const replay = { hidden: true, after() {} };
        h.sandbox.document.getElementById = () => replay;
        h.sandbox.document.createElement = () => ({ after() {} });
        h.sandbox.location = { search: `?seed=94&stage=advanced&wave=${wave}`,
            href: `http://localhost/tests/review-regressions.html?seed=94&stage=advanced&wave=${wave}#JG-94` };
        h.sandbox.URLSearchParams = URLSearchParams;
        h.sandbox.URL = URL;
        h.sandbox.assert = (condition, message) => assert.ok(condition, message);
        h.get('game').loop = { wake() {} };
        vm.runInContext(source.slice(0, source.indexOf("    'JG-79'(scene)")) + '};', h.sandbox);
        h.get('cases')['JG-94'](h.scene);
        assert.equal(h.get('match.currentWave'), wave);
        assert.equal(h.get('match.zombiesPerWave'), 1 + (wave - 5) / 10);
        assert.equal(h.get('match.numSoldiers'), 8);
        assert.ok(h.get('match.bulletDamage') >= Math.ceil((h.get('match.currentZombieHealth') +
            h.get('ZOMBIE_TYPES').boss.bonusHealth * wave / 5) / 80));
        assert.equal(h.get('match.zombiesSpeed'), 1.5);
        assert.equal(h.get('nextLightObstacleAt'), Infinity);
        assert.equal(replay.hidden, false);
        assert.equal(typeof replay.onclick, 'function');
        assert.match(menu, new RegExp(`wave=${wave}#JG-94`));
    }
});

function harness(window = {}, formationProfile) {
    class FakeObject {
        constructor(x = 0, y = 0, width = 0, height = 0, content = '') {
            Object.assign(this, { x, y, width, height, text: content, active: true, alpha: 1,
                visible: true, callbacks: new Map(), groups: new Set() });
        }
        destroy() {
            if (!this.active) return;
            this.active = false;
            for (const group of this.groups) {
                const index = group.children.entries.indexOf(this);
                if (index >= 0) group.children.entries.splice(index, 1);
            }
            this.childrenList?.forEach(child => child.destroy());
        }
        setPosition(x, y) { this.x = x; this.y = y; return this; }
        setText(text) { this.text = text; return this; }
        setColor(color) { this.color = color; return this; }
        setBackgroundColor(color) { this.backgroundColor = color; return this; }
        setOrigin() { return this; }
        setVisible(visible) { this.visible = visible; return this; }
        setInteractive() { return this; }
        setDepth() { return this; }
        setAlpha(alpha) { this.alpha = alpha; return this; }
        setTexture(key) { this.texture = { key }; return this; }
        setStrokeStyle() { return this; }
        setFillStyle(color) { this.fill = color; return this; }
        setScale(scale) { this.scaleX = scale; this.scaleY = scale; this.displayWidth = this.width * scale; return this; }
        setTint(color) { this.tint = color; return this; }
        clearTint() { this.tint = null; return this; }
        removeAllListeners(name) { this.callbacks.delete(name); return this; }
        on(name, callback) { this.callbacks.set(name, callback); return this; }
        emit(name, ...args) { this.callbacks.get(name)?.(...args); }
    }
    function group() {
        const obj = {
            children: { entries: [] },
            add(child) { this.children.entries.push(child); child.groups.add(this); },
            clear(destroyChildren) {
                if (destroyChildren) [...this.children.entries].forEach(o => o.destroy());
                this.children.entries = [];
            }
        };
        return obj;
    }
    function events() {
        const listeners = new Map();
        return {
            on(name, callback) {
                if (!listeners.has(name)) listeners.set(name, []);
                listeners.get(name).push(callback);
            },
            once(name, callback) {
                const wrapper = (...args) => { this.off(name, wrapper); callback(...args); };
                this.on(name, wrapper);
            },
            off(name, callback) {
                listeners.set(name, (listeners.get(name) || []).filter(cb => cb !== callback));
            },
            emit(name, ...args) { for (const cb of [...(listeners.get(name) || [])]) cb(...args); },
            count(name) { return (listeners.get(name) || []).length; }
        };
    }
    const keyboard = Object.assign(events(), {
        createCursorKeys: () => ({ left: { isDown: false }, right: { isDown: false } })
    });
    const input = Object.assign(events(), { keyboard });
    const textures = new Map();
    const graphics = () => ({
        fillStyle() { return this; },
        fillRect() { return this; },
        fillRoundedRect() { return this; },
        fillCircle() { return this; },
        fillEllipse() { return this; },
        fillTriangle() { return this; },
        setName() { return this; },
        lineStyle() { return this; },
        lineBetween() { return this; },
        strokeCircle() { return this; },
        strokeEllipse() { return this; },
        setDepth() { return this; },
        clear() { return this; },
        destroy() {},
        generateTexture(key, width, height) { textures.set(key, [width, height]); }
    });
    const scene = {
        textures: { exists: key => textures.has(key) },
        events: events(),
        add: {
            graphics,
            image: (x, y, key) => new FakeObject(x, y, ...textures.get(key)).setTexture(key),
            rectangle: (x, y, w, h) => new FakeObject(x, y, w, h),
            circle: (x, y, r) => new FakeObject(x, y, 2 * r, 2 * r),
            text: (x, y, content) => new FakeObject(x, y, 0, 0, content),
            container: (x, y, children) => {
                const container = new FakeObject(x, y);
                container.childrenList = children;
                container.list = children;
                container.add = child => { container.list.push(child); return container; };
                return container;
            },
            line: (x, y) => new FakeObject(x, y)
        },
        physics: { world: { singleStep() {} }, paused: false, pause() { this.paused = true; },
            resume() { this.paused = false; }, add: {
            group,
            existing: object => {
                object.body = {
                    velocity: { x: 0, y: 0 },
                    reset(x, y) { object.setPosition(x, y); },
                    setVelocityY(y) { this.velocity.y = y; },
                    setSize() {},
                    setVelocity(x, y) { this.velocity = { x, y }; }
                };
            },
            overlap: () => {}
        } },
        input,
        time: { now: 0, delayed: [], delayedCall(delay, cb) { this.delayed.push({ delay, cb }); } },
        tweens: { add(config) { config.onStart?.(); config.onComplete?.(); }, killTweensOf() {}, pauseAll() {}, resumeAll() {} },
        cameras: { main: { shakes: 0, shake() { this.shakes++; } } },
        scene: { restarts: 0, restart() { this.restarts++; } }
    };
    const sandbox = {
        createMatchState,
        document: { getElementById: () => ({ dataset: { formation: formationProfile } }) },
        Phaser: {
            AUTO: 'auto', Game: class {}, Scale: { FIT: 'fit', CENTER_BOTH: 'center' },
            Scenes: { Events: { SHUTDOWN: 'shutdown' } },
            Math: {
                Clamp: (value, min, max) => Math.max(min, Math.min(max, value)),
                Between: (a, b) => Math.round((a + b) / 2),
                Distance: { Between: (x1, y1, x2, y2) => Math.hypot(x1 - x2, y1 - y2) }
            }
        },
        window
    };
    vm.createContext(sandbox);
    for (const file of ['road-rules.js', 'formation-rules.js', 'wave-planner.js',
        'traffic-rules.js', 'collision-rules.js',
        'runtime/input-rules.js', 'ui/labels.js',
        'runtime/visuals.js',
        'runtime/terrain.js',
        'runtime/formation.js',
        'runtime/controls.js',
        'ui/screens.js',
        'runtime/audio.js',
        'runtime/spawning.js',
        'runtime/combat.js']) {
        vm.runInContext(fs.readFileSync(path.join(__dirname, '../src', file), 'utf8'),
            sandbox, { filename: file });
    }
    vm.runInContext(source, sandbox, { filename: 'game.js' });
    sandbox.create.call(scene);
    vm.runInContext('match.encounterSeed = 7391; match.encounterRandomState = 7391', sandbox);
    const get = name => vm.runInContext(name, sandbox);
    const set = (name, value) => { sandbox._value = value; vm.runInContext(`${name} = _value`, sandbox); };
    const call = (name, ...args) => sandbox[name].call(scene, ...args);
    return { scene, get, set, call, sandbox };
}

test('JG-74 reproduce encuentros con semilla, reserva el jefe y enseña antes de combinar', () => {
    const run = seed => {
        const h = harness(); h.call('startGame');
        h.set('match.encounterSeed', seed); h.set('match.encounterRandomState', seed);
        const plans = [];
        for (let wave = 1; wave <= 50; wave++) {
            h.set('match.currentWave', wave);
            h.set('match.zombiesPerWave', wave === 5 ? 1 : 7 + (wave - 1) * 3);
            h.set('match.lives', 2);
            h.call('planWaveObjects');
            const events = h.get('match.waveObjects').filter(e => !e.guaranteed && e.card !== 'medkit_roll');
            const duration = Math.max(8000, h.get('match.zombiesPerWave') *
                h.get('match.spawnInterval'));
            assert.ok(events.length <= Math.max(3, Math.floor(duration / h.get('ENCOUNTER_WINDOW_MS'))));
            assert.ok(new Set(events.filter(e => !e.guaranteed && e.card !== 'medkit_roll' && !h.get('match.encounterExposure')[e.type])
                .map(e => e.type)).size <= 1);
            assert.ok(events.every(e => !['spike_horde', 'log_barrel', 'horde_reward'].includes(e.card) ||
                e.type === 'spikes' || e.type === 'barricade' || e.type === 'gate'));
            if (wave === 1 || wave === 5) assert.equal(events.length, 0);
            if (wave === 5) assert.equal(h.get('match.zombiePlan[0].type'), 'boss');
            plans.push(events.map(e => [e.card, e.lane, Math.round(e.due),
                e.gateWidth, e.spikeSize, e.obstacleKind, e.roadKind, e.pickupType]));
            for (const event of events) h.get('match.encounterExposure')[event.type] =
                (h.get('match.encounterExposure')[event.type] ?? 0) + 1;
            if (events.some(e => e.type === 'medkit' || e.type === 'scout')) h.set('match.lastAidWave', wave);
        }
        return JSON.parse(JSON.stringify(plans));
    };
    assert.deepEqual(run(7391), run(7391));
    assert.notDeepEqual(run(7391)[30], run(7392)[30]);
});

test('JG-79 ventanas largas sin tope y variantes congeladas por semilla', () => {
    const h = harness(); h.call('startGame');
    const sample = (seed, wave) => {
        h.set('match.encounterRandomState', seed);
        h.set('match.encounterExposure', { gate: 2, upgrade: 2, spikes: 2,
            barricade: 2, road: 2, scout: 2, medkit: 2, fast: 2, tough: 2 });
        h.set('match.encounterLastSeen', {});
        h.set('match.lastAidWave', -100);
        h.set('match.lives', 2);
        h.set('match.currentWave', wave);
        h.set('match.zombiesPerWave', 7 + (wave - 1) * 3);
        h.set('match.spawnInterval', 500);
        h.set('match.zombiesSpeed', 2 + (wave - 1) * h.get('ZOMBIE_SPEED_PER_WAVE'));
        h.call('planWaveObjects');
        return JSON.parse(JSON.stringify(h.get('match.waveObjects')));
    };
    let beyondSix = 0;
    const variants = new Set();
    for (let seed = 1; seed <= 200; seed++) {
        for (const wave of [49, 74, 99]) {
            const events = sample(seed, wave);
            beyondSix += Number(events.length > 6);
            assert.deepEqual(events, sample(seed, wave));
            assert.ok(events.every(event => event.due <= h.get('match.waveStartedAt') +
                Math.max(8000, h.get('match.zombiesPerWave') * 500)));
            for (const event of events) {
                if (event.type === 'road') variants.add(event.roadKind);
                if (event.type === 'barricade') variants.add(event.obstacleKind);
                if (event.type === 'gate') assert.ok([56, 72, 88].includes(event.gateWidth));
            }
        }
    }
    assert.ok(beyondSix > 0);
    assert.ok(['cut', 'tunnel', 'rail', 'bridge', 'car', 'tire', 'cone', 'log']
        .every(kind => variants.has(kind)));
});

test('JG-81 primeras rondas elegibles conservan jefe y una sola novedad', () => {
    const targets = [[3, 'spikes'], [4, 'barrier'], [6, 'road']];
    const h = harness(); h.call('startGame');
    for (const [wave, card] of targets) {
        let found = false;
        for (let seed = 1; seed <= 200 && !found; seed++) {
            h.set('match.encounterRandomState', seed);
            h.set('match.currentWave', wave);
            h.set('match.zombiesPerWave', 7 + (wave - 1) * 3);
            h.set('match.spawnInterval', Math.max(500, 2000 - (wave - 1) * 100));
            h.set('match.zombiesSpeed', 2 + (wave - 1) * h.get('ZOMBIE_SPEED_PER_WAVE'));
            h.set('match.encounterExposure', {});
            h.set('match.encounterLastSeen', {});
            h.call('planWaveObjects');
            const events = h.get('match.waveObjects');
            assert.ok(new Set(events.filter(e => !e.guaranteed && e.card !== 'medkit_roll' && !h.get('match.encounterExposure')[e.type])
                .map(e => e.type)).size <= 1);
            found = events.some(e => e.card === card);
        }
        assert.ok(found, `${card} debe ser posible desde la oleada ${wave}`);
    }
    h.set('match.currentWave', 5); h.call('planWaveObjects');
    assert.ok(h.get('match.waveObjects').every(event => event.type === 'medkit'));
});

test('JG-81 una oleada rápida conserva la elección y solo recuerda la oferta visible', () => {
    const h = harness(); h.call('startGame');
    h.call('clearSoldierPowerups');
    h.get('entryMarker').setVisible(false);
    const event = { type: 'gate', card: 'gate', cost: 1, lane: 2, gateWidth: 88,
        due: 5000, expires: 10500, retryAt: 0, progress: 0.75, done: false,
        offeredWave: 2, layout: { pressureLane: 1, rewardLane: 2 } };
    h.set('match.currentWave', 2);
    h.set('match.waveObjects', [event]);
    h.call('advanceWave');
    assert.ok(h.get('match.waveObjects').includes(event));
    h.set('match.waveObjects', [event]); // Aísla la puerta del sorteo independiente de botiquines.
    h.get('powerups').clear(true);
    assert.equal(h.get('match.encounterLastSeen.gate'), undefined);
    h.get('entryMarker').setVisible(false);
    h.call('updateWaveObjects', event.due);
    assert.equal(event.done, true);
    assert.equal(h.get('soldierPowerups[0].circle.width'), 88);
    assert.equal(h.get('match.encounterLastSeen.gate'), undefined);
    h.get('soldierPowerups[0].circle').y = 15;
    h.call('recordVisibleEncounters');
    assert.equal(h.get('match.encounterLastSeen.gate'), 3);
    h.call('recordVisibleEncounters');
    assert.equal(h.get('match.encounterExposure.gate'), 1);
    h.set('match.currentWave', 4);
    const later = { ...event, done: false, seen: false, due: 12000, expires: 17500 };
    h.set('match.waveObjects', [later]);
    h.call('advanceWave');
    assert.equal(h.get('match.currentWave'), 5);
    assert.equal(h.get('match.waveObjects.length'), 0);
    assert.ok(h.get('match.deferredEncounters').includes(later));
    h.call('advanceWave');
    assert.equal(h.get('match.currentWave'), 6);
    assert.ok(h.get('match.waveObjects').includes(later));
    assert.ok(later.due >= h.get('match.waveStartedAt'));
});

test('JG-81 la cola reutiliza una vista viva del tráfico por paso', () => {
    const h = harness(); h.call('startGame'); h.set('match.currentWave', 12);
    h.call('spawnBarricade', 2, 'log');
    h.get('barricade.shape').y = 300;
    for (let i = 0; i < 20; i++) h.call('spawnZombie', 'normal', 260);
    h.get('zombies.children.entries').forEach((z, i) => { z.y = 100 + i * 8; });
    let builds = 0;
    const original = h.sandbox.getTrafficShapes;
    h.sandbox.getTrafficShapes = () => { builds++; return original(); };
    h.call('updateEntities');
    assert.equal(builds, 1);
    const zombies = h.get('zombies.children.entries');
    assert.ok(zombies.every((z, i) => !i || z.y >= zombies[i - 1].y));
    const shared = original();
    const baseline = zombies.map(z => h.call('getQueuedY', z, 2));
    const reused = zombies.map(z => h.call('getQueuedY', z, 2, shared));
    assert.deepEqual(reused, baseline);
    assert.equal(builds, 1 + zombies.length);
});

test('JG-74 una entrada bloqueada conserva la elección y caduca sin detener las otras', () => {
    const h = harness(); h.call('startGame'); h.call('clearSoldierPowerups');
    h.set('match.currentWave', 12);
    h.set('match.waveObjects', [
        { type: 'gate', lane: 2, gateWidth: 88, due: 100, progress: 0.1,
            retryAt: 0, done: false, expires: 600 },
        { type: 'scout', lane: 4, due: 100, progress: 0.1, retryAt: 0, done: false, expires: 600 }
    ]);
    h.sandbox.findTrafficLane = () => null;
    h.call('updateWaveObjects', 100);
    assert.equal(h.get('match.waveObjects[0].done'), false);
    assert.equal(h.get('match.waveObjects[1].done'), true);
    h.call('updateWaveObjects', 700);
    assert.equal(h.get('match.waveObjects[0].cancelled'), true);
});

test('JG-75 el terreno proyectado desvía las entradas y el refuerzo ocupa asfalto', () => {
    for (const kind of ['cut', 'tunnel', 'bridge']) {
        const h = harness(); h.call('startGame'); h.call('clearSoldierPowerups');
        h.set('match.currentWave', 8);
        const gap = kind !== 'tunnel';
        h.call('spawnRoadSection', kind, gap ? 2 : 1, 3);
        const blocked = gap ? 260 : 52;
        assert.equal(h.call('roadBlocksEntry', { x: blocked, y: -25, width: 25, height: 25, speed: 3 }), true);
        assert.equal(h.call('spawnPowerup', blocked, -25, 1), false);
        h.call('spawnSoldierPowerup', gap ? 2 : 0);
        assert.equal(h.get('soldierPowerups.length'), 0);
        h.call('spawnSoldierPowerup');
        assert.ok(h.get('soldierPowerups.length'));
        assert.equal(h.call('roadBlocksEntry', { x: h.get('soldierPowerups[0].circle.x'),
            y: -16, width: h.get('soldierPowerups[0].circle.width'), height: 32, speed: 2 }), false);
        h.call('handleZombieSpawning', h.get('match.lastSpawn') + 1);
        assert.ok(h.get('zombies.children.entries.length') > 0);
        assert.ok(h.get('zombies.children.entries').every(zombie =>
            !h.call('roadBlocksEntry', { x: zombie.x, y: -zombie.height,
                width: zombie.width, height: zombie.height, speed: 2 })));
        h.set('roadSection.y', 650);
        h.set('match.soldierLimit', h.get('MAX_SOLDIERS')); // Capacidad desbloqueada para la prueba fisica.
        h.set('match.numSoldiers', 8);
        h.call('updateSoldiersFormation');
        assert.ok(h.get('players.children.entries').every(soldier => !h.call('roadBlocksSweep', soldier)));
    }
});

test('JG-75 el barril lateral cambia de lado al lindar con un corte', () => {
    const h = harness(); h.call('startGame');
    h.set('match.currentWave', 8);
    h.call('spawnRoadSection', 'cut', 2, 3);
    h.call('spawnBarricade', 1, 'log');
    assert.ok(h.get('barricade'));
    h.call('spawnBarrel');
    assert.ok(h.get('barrel'));
    assert.equal(h.call('roadBlocksEntry', { x: h.get('barrel.shape.x'),
        y: h.get('barrel.shape.y'), width: 26, height: 26, speed: 1.8 }), false);
});

test('JG-74 solo aprende una oferta visible y comparte descanso entre ayudas', () => {
    const h = harness(); h.call('startGame'); h.call('loseLife');
    h.set('match.currentWave', 8);
    h.set('match.waveObjects', [{ type: 'medkit', done: true, seen: false }]);
    h.call('recordVisibleEncounters');
    assert.equal(h.get('match.encounterExposure.medkit'), undefined);
    h.call('createPickup', 52, -25, h.get('PICKUP_TYPES.MEDKIT'));
    h.call('recordVisibleEncounters');
    assert.equal(h.get('match.encounterExposure.medkit'), undefined);
    h.get('powerups.children.entries[0]').y = 12;
    h.call('recordVisibleEncounters');
    assert.equal(h.get('match.encounterExposure.medkit'), 1);
    assert.equal(h.get('match.lastAidWave'), 8);
    for (const wave of [9, 10]) {
        h.set('match.currentWave', wave); h.call('planWaveObjects');
        assert.ok(h.get('match.waveObjects').every(event => event.type !== 'scout'));
    }
});

test('JG-74 muestreo reproducible de 200 semillas hasta oleada 50', () => {
    const h = harness(); h.call('startGame');
    const stages = [[1, 5], [6, 15], [16, 30], [31, 50]];
    const stats = stages.map(() => ({ waves: 0, cost: 0, duration: 0, combo: 0,
        cards: new Set(), aids: 0, retries: 0, compositions: new Set() }));
    for (let seed = 1; seed <= 200; seed++) {
        h.call('create');
        h.set('match.encounterSeed', seed); h.set('match.encounterRandomState', seed);
        h.set('match.lives', 2);
        for (let wave = 1; wave <= 50; wave++) {
            h.set('match.currentWave', wave);
            h.set('match.zombiesPerWave', wave === 5 ? 1 : 7 + (wave - 1) * 3);
            h.set('match.spawnInterval', Math.max(500, 2000 - (wave - 1) * 100));
            h.set('match.zombiesSpeed', 2 + (wave - 1) * h.get('ZOMBIE_SPEED_PER_WAVE'));
            h.call('planWaveObjects');
            const events = h.get('match.waveObjects');
            const stage = stats.findIndex((_, i) => wave >= stages[i][0] && wave <= stages[i][1]);
            const row = stats[stage];
            row.waves++;
            const duration = Math.max(8000, h.get('match.zombiesPerWave') *
                Math.min(h.get('match.spawnInterval'), 620));
            row.duration += duration / 60000;
            row.cost += events.reduce((sum, e) => sum + e.cost, 0);
            row.combo += events.filter(e => e.card === 'spike_horde' ||
                e.card === 'log_barrel' || e.card === 'horde_reward').length;
            row.aids += events.filter(e => e.type === 'medkit' || e.type === 'scout').length;
            events.forEach(e => {
                row.cards.add(e.card);
                // Escenario de exposición: la oferta llega a la zona visible.
                h.get('match.encounterExposure')[e.type] =
                    (h.get('match.encounterExposure')[e.type] ?? 0) + 1;
            });
            if (events.some(e => e.type === 'medkit' || e.type === 'scout'))
                h.set('match.lastAidWave', wave);
            if (wave === 32) row.compositions.add(events.map(e => e.card).join(','));
        }
    }
    const report = stats.map((row, i) => ({ waves: stages[i].join('-'),
        threatPerMinute: +(row.cost / row.duration).toFixed(2), variety: row.cards.size,
        combinationShare: +(row.combo / Math.max(1, row.cost)).toFixed(3),
        aidsPerWave: +(row.aids / row.waves).toFixed(3), retries: row.retries,
        compositions: row.compositions.size }));
    console.log('Encuentros planificados, 200 semillas: ' + JSON.stringify(report));
    assert.ok(report[3].threatPerMinute > report[0].threatPerMinute);
    assert.ok(report[3].combinationShare > report[1].combinationShare);
    assert.ok(report[3].compositions > 1);
});

test('JG-88 las cartas de horda quedan desactivadas y otras combinaciones siguen disponibles', () => {
    const h = harness(); h.call('startGame');
    const found = {};
    for (let seed = 1; seed <= 200; seed++) {
        h.set('match.encounterRandomState', seed);
        h.set('match.encounterExposure', { gate: 2, upgrade: 2, spikes: 2,
            barricade: 2, road: 2, medkit: 2, scout: 2, fast: 2, tough: 2 });
        h.set('match.currentWave', 32);
        h.set('match.zombiesPerWave', 100);
        h.set('match.spawnInterval', 500);
        h.set('match.zombiesSpeed', 2 + 31 * h.get('ZOMBIE_SPEED_PER_WAVE'));
        h.call('planWaveObjects');
        for (const event of h.get('match.waveObjects')) {
            assert.ok(!['spike_horde', 'horde_reward'].includes(event.card));
            if (event.card === 'log_barrel' && !(event.card in found)) found[event.card] = seed;
        }
    }
    console.log('Semillas combinadas oleada 32: ' + JSON.stringify(found));
    assert.ok(found.log_barrel);
});

test('JG-74 ejecución de entradas en 200 semillas con tráfico simulado', t => {
    const h = harness(); h.call('startGame');
    const ranges = [[1, 5], [6, 15], [16, 30], [31, 50]];
    const rows = ranges.map(() => ({ planned: 0, entered: 0, retries: 0, cancelled: 0,
        threat: 0, minutes: 0, combo: 0, aids: 0 }));
    for (let seed = 1; seed <= 200; seed++) {
        h.call('create'); h.call('startGame');
        h.set('match.encounterSeed', seed); h.set('match.encounterRandomState', seed);
        h.set('match.lives', 2);
        for (let wave = 1; wave <= 50; wave++) {
            h.call('clearSoldierPowerups'); h.call('clearSpikeStrip');
            h.call('clearBarricade'); h.call('clearBarrel'); h.call('clearRoadSection');
            h.call('clearScout'); h.get('powerups').clear(true, true);
            h.set('match.currentWave', wave);
            h.set('match.zombiesPerWave', wave === 5 ? 1 : 7 + (wave - 1) * 3);
            h.set('match.spawnInterval', Math.max(500, 2000 - (wave - 1) * 100));
            h.set('match.zombiesSpeed', 2 + (wave - 1) * h.get('ZOMBIE_SPEED_PER_WAVE'));
            h.set('match.waveStartedAt', wave * 120000);
            h.set('match.powerupSpawnedThisWave', false);
            h.set('match.medkitSpawnedThisWave', false);
            h.set('match.wavePowerupType', null);
            h.call('planWaveObjects');
            const events = [...h.get('match.waveObjects')].sort((a, b) => a.due - b.due);
            const row = rows.find((_, i) => wave >= ranges[i][0] && wave <= ranges[i][1]);
            row.planned += events.length;
            const duration = Math.max(8000, h.get('match.zombiesPerWave') *
                h.get('match.spawnInterval'));
            row.minutes += duration / 60000;
            let clock = wave * 120000;
            const advanceTo = at => {
                const steps = Math.max(0, (at - clock) / h.get('SIMULATION_STEP_MS'));
                clock = Math.max(clock, at);
                for (const gate of h.get('soldierPowerups')) gate.circle.y += 2 * steps;
                for (const pickup of h.get('powerups.children.entries')) pickup.y += 3 * steps;
                if (h.get('spikeStrip')) h.get('spikeStrip.shape').y += 2 * steps;
                if (h.get('barricade')) h.get('barricade.shape').y += 1.8 * steps;
                if (h.get('roadSection')) h.get('roadSection').y += 2 * steps;
                h.get('soldierPowerups').filter(gate => gate.circle.y > 750)
                    .forEach(gate => h.call('destroySoldierPowerup', gate));
                h.get('powerups.children.entries').filter(pickup => pickup.y > 750)
                    .forEach(pickup => pickup.destroy());
                if (h.get('spikeStrip?.shape.y') > 850) h.call('clearSpikeStrip');
                if (h.get('barricade?.shape.y') > 850) h.call('clearBarricade');
                if (h.get('roadSection?.y') > 900) h.call('clearRoadSection');
                h.call('updateScout', clock);
                h.call('recordVisibleEncounters');
            };
            for (const event of events) {
                for (let attempt = 0; attempt <= 37 && !event.done; attempt++) {
                    const at = Math.max(clock, event.due + attempt * h.get('TRAFFIC_RETRY_MS'));
                    advanceTo(at);
                    h.call('updateWaveObjects', at);
                    if (!event.done) row.retries++;
                }
                if (event.done && !event.cancelled) {
                    row.entered++;
                    row.threat += event.cost;
                    row.combo += Number(['spike_horde', 'log_barrel', 'horde_reward'].includes(event.card));
                    row.aids += Number(event.type === 'medkit' || event.type === 'scout');
                } else row.cancelled++;
            }
            advanceTo(wave * 120000 + duration + 12000);
        }
    }
    const report = rows.map((row, i) => ({
        waves: ranges[i].join('-'), threatPerMinute: +(row.threat / row.minutes).toFixed(2),
        entered: row.entered, planned: row.planned, retries: row.retries,
        cancelled: row.cancelled, combinations: row.combo, aids: row.aids }));
    t.diagnostic('Entradas con tráfico simulado: ' + JSON.stringify(report));
    assert.ok(report.every(row => row.threatPerMinute > 0));
});

test('JG-69 solo destruir un coche deja una caja, incluso con tráfico y daño repetido', () => {
    for (const kind of ['car', 'log', 'tire', 'cone']) {
        const h = harness(); h.call('startGame'); h.call('clearSoldierPowerups');
        h.set('match.currentWave', 10); h.call('spawnBarricade', 1, kind);
        const shape = h.get('barricade.shape'); shape.y = 300;
        h.call('spawnZombie', 'normal', shape.x);
        h.get('zombies.children.entries')[0].y = 300;
        h.call('damageBarricade', 100); h.call('damageBarricade', 100);
        const crates = h.get('powerups.children.entries');
        assert.equal(crates.length, kind === 'car' ? 1 : 0);
        if (kind === 'car') {
            assert.equal(crates[0].powerupType, h.get('PICKUP_TYPES.PIERCING'));
            assert.equal(crates[0].x, shape.x); assert.equal(crates[0].y, 300);
        }
    }
    const h = harness(); h.call('startGame'); h.call('clearSoldierPowerups');
    h.set('match.currentWave', 10); h.call('spawnBarricade', 1, 'car');
    h.set('barricade.shape.y', 800); h.call('updateBarricade');
    assert.equal(h.get('powerups.children.entries.length'), 0);
});

test('JG-69 cada bala perforante daña dos zombis distintos una sola vez y la normal solo uno', () => {
    for (const dense of [false, true]) {
        const h = harness(); h.call('startGame'); h.call('clearSoldierPowerups');
        h.set('match.piercingUntil', 3000);
        const soldier = h.get('players.children.entries')[0];
        for (let i = 0; i < (dense ? 8 : 3); i++) {
            h.call('spawnZombie', 'normal', soldier.x);
            const z = h.get('zombies.children.entries').at(-1);
            z.y = 300; z.health = z.maxHealth = 10;
        }
        h.call('shootBulletFrom', soldier);
        const shot = h.get('bullets.children.entries')[0]; shot.y = 300;
        const targets = [...h.get('zombies.children.entries')];
        targets[1].y = 200;
        // Activar también el índice de carriles, sin que otras balas acierten.
        if (dense) for (let i = 0; i < 7; i++) h.call('shootBulletFrom', soldier);
        targets.slice(2).forEach(z => { z.y = 100; });
        h.call('handleBulletCollisions'); h.call('handleBulletCollisions');
        assert.equal(targets[0].health, 9); assert.equal(shot.active, true);
        shot.y = 200; h.call('handleBulletCollisions');
        assert.equal(targets[1].health, 9); assert.equal(shot.active, false);
        assert.equal(targets[2].health, 10);
        h.set('match.piercingUntil', 0); h.call('shootBulletFrom', soldier);
        const normal = h.get('bullets.children.entries').at(-1); normal.y = 100;
        h.call('handleBulletCollisions');
        assert.equal(normal.active, false); assert.equal(targets[2].health, 9);
    }
});

test('JG-69 recogida única, tres segundos de simulación, pausa, caducidad y reinicio', () => {
    const h = harness(); h.call('startGame'); h.call('clearSoldierPowerups');
    h.call('createPickup', 200, 500, h.get('PICKUP_TYPES.PIERCING'));
    const crate = h.get('powerups.children.entries')[0];
    const soldier = h.get('players.children.entries')[0];
    h.call('collectPowerup', soldier, crate);
    assert.equal(h.get('match.piercingUntil'), 3000);
    assert.match(h.get('piercingText.text'), /x2: 3.0s/);
    h.set('match.simulationTick', 60); h.call('collectPowerup', soldier, crate);
    assert.equal(h.get('match.piercingUntil'), 3000);
    h.call('togglePause'); h.call('update', 99999, 200);
    assert.equal(h.get('match.simulationTick'), 60);
    assert.equal(h.get('match.piercingUntil'), 3000);
    h.call('togglePause');
    h.set('match.simulationTick', 179); h.call('updatePiercing', h.call('simulationTime'));
    h.call('shootBulletFrom', soldier);
    assert.equal(h.get('bullets.children.entries').at(-1).remainingTargets, 2);
    h.set('match.simulationTick', 180); h.call('updatePiercing', h.call('simulationTime'));
    h.call('shootBulletFrom', soldier);
    assert.equal(h.get('bullets.children.entries').at(-1).remainingTargets, 1);
    assert.equal(h.get('piercingText.text'), '');
    h.set('match.piercingUntil', 6000); h.call('create');
    assert.equal(h.get('match.piercingUntil'), 0);
    assert.equal(h.get('piercingText.text'), '');
    assert.equal(h.get('powerups.children.entries.length'), 0);
});

test('JG-69 conserva el bloqueo de obstáculos y puertas y resuelve dos bajas sin duplicar recompensas', () => {
    for (const target of ['gate', 'log', 'barrel']) {
        const h = harness(); h.call('startGame');
    // El caso aísla las bajas tras una oferta ya visible (espera cubierta en JG-87).
    h.get('match.waveObjects').filter(e => e.guaranteed).forEach(e => { e.seen = true; }); h.call('clearSoldierPowerups');
        h.set('match.currentWave', 10); h.set('match.piercingUntil', 3000);
        const soldier = h.get('players.children.entries')[0];
        let shape;
        if (target === 'gate') {
            h.call('spawnSoldierPowerup', 2); shape = h.get('soldierPowerups[0].circle');
        } else {
            h.call('spawnBarricade', 2, 'log');
            if (target === 'barrel') { h.call('spawnBarrel'); shape = h.get('barrel.shape'); }
            else shape = h.get('barricade.shape');
        }
        shape.y = 300;
        h.call('shootBulletFrom', soldier);
        const shot = h.get('bullets.children.entries')[0]; shot.x = shape.x; shot.y = 300;
        h.call('handleBulletCollisions');
        assert.equal(shot.active, false, target);
    }
    const h = harness(); h.call('startGame');
    // El caso aísla las bajas tras una oferta ya visible (espera cubierta en JG-87).
    h.get('match.waveObjects').filter(e => e.guaranteed).forEach(e => { e.seen = true; }); h.call('clearSoldierPowerups');
    h.set('match.piercingUntil', 3000); h.set('match.powerupSpawnedThisWave', true);
    h.set('match.zombiesPerWave', 2); h.set('match.zombiesSpawned', 2);
    const soldier = h.get('players.children.entries')[0];
    for (let i = 0; i < 2; i++) {
        h.call('spawnZombie', 'normal', soldier.x);
        h.get('zombies.children.entries').at(-1).y = 300;
    }
    h.call('shootBulletFrom', soldier);
    h.get('bullets.children.entries')[0].y = 300;
    h.call('handleBulletCollisions'); h.call('handleBulletCollisions');
    assert.equal(h.get('match.currentWave'), 2);
    assert.equal(h.get('match.score'), 20);
    assert.equal(h.get('match.zombiesInWave'), 0);
});

test('PO-33 el corte pierde solo soldados tocados, conserva cuerpos y cadencias y detecta un arrastre completo', () => {
    const h = harness(); h.call('startGame'); h.call('clearSoldierPowerups');
    h.set('match.soldierLimit', h.get('MAX_SOLDIERS')); // Capacidad desbloqueada para la prueba fisica.
    h.set('match.numSoldiers', 8); h.call('updateSoldiersFormation');
    const soldiers = [...h.get('players.children.entries')];
    soldiers.forEach((s, i) => { s.nextShotAt = 100 + i; });
    h.call('spawnRoadSection', 'cut', 2);
    h.set('roadSection.y', 650);
    const victims = soldiers.filter(s => s.x + s.width / 2 > 208 && s.x - s.width / 2 < 312);
    h.call('applyRoadContact'); h.call('applyRoadContact');
    assert.equal(h.get('match.roadLosses'), victims.length);
    assert.equal(h.get('match.numSoldiers'), 8 - victims.length);
    for (const survivor of soldiers.filter(s => !victims.includes(s))) {
        assert.ok(h.get('players.children.entries').includes(survivor));
        assert.equal(survivor.nextShotAt, 100 + soldiers.indexOf(survivor));
    }
    assert.equal(h.get('match.lives'), 3);
    h.call('clearRoadSection'); h.set('match.numSoldiers', 1); h.call('updateSoldiersFormation');
    h.get('players.children.entries')[0].x = 160;
    h.call('spawnRoadSection', 'cut', 2); h.set('roadSection.y', 650);
    h.call('moveSoldiers', 200);
    assert.equal(h.get('match.gameOver'), true);
    assert.equal(h.get('match.numSoldiers'), 0);
    assert.match(h.get('finalStatsText.text'), /Road: /);
});

test('PO-33 túnel y barandilla causan bajas en la entrada y respetan ambos bordes sin caer', () => {
    for (const count of [8, 16, 24]) for (const kind of ['tunnel', 'rail']) for (const direction of [-1, 1]) {
        const h = harness(); h.call('startGame'); h.call('clearSoldierPowerups');
        h.set('match.soldierLimit', h.get('MAX_SOLDIERS')); // Capacidad desbloqueada para la prueba fisica.
        h.set('match.numSoldiers', count); h.call('updateSoldiersFormation');
        h.call('spawnRoadSection', kind, 1, 3);
        if (kind === 'rail') h.call('moveSoldiers', 104);
        h.set('roadSection.y', 650);
        h.call('applyRoadContact');
        const original = [...h.get('players.children.entries')];
        for (let i = 0; i < 60; i++) {
            h.set('match.simulationTick', i * 20);
            h.call('moveSoldiers', direction * 50, false, true);
        }
        assert.equal(h.get('match.roadLosses'), 0);
        assert.equal(h.get('match.numSoldiers'), count);
        assert.equal(h.get('match.edgeFormationStep'), 0,
            'la pared no modifica la formación al mantener el movimiento horizontal');
        assert.ok(h.get('players.children.entries').every(s => s.x - 10 >= h.get('roadSection.left') - 1e-6 && s.x + 10 <= h.get('roadSection.right') + 1e-6));
        assert.ok(original.every(s => h.get('players.children.entries').includes(s)));
        // Alejarse del borde conserva la formación y respeta las paredes.
        for (let i = 0; i < 10; i++) h.call('moveSoldiers', -direction * 5, true);
        assert.ok(h.get('players.children.entries').every(s => s.x - 10 >= h.get('roadSection.left') - 1e-6 && s.x + 10 <= h.get('roadSection.right') + 1e-6));
        h.set('roadSection.y', 900); h.call('applyRoadContact');
        assert.equal(h.get('match.roadLosses'), 0);
        h.call('clearRoadSection');
        h.get('players.children.entries').forEach(s => { s.x = kind === 'rail' || direction < 0 ? 10 : 510; });
        h.call('spawnRoadSection', kind, 1, 3); h.set('roadSection.y', 650);
        h.call('applyRoadContact');
        assert.equal(h.get('match.numSoldiers'), 0);
        assert.equal(h.get('match.gameOver'), true);
    }
});

test('PO-33 asfalto variable conserva dimensiones y contacto en sus quince tamaños', () => {
    for (const columns of [2, 3, 4]) for (let rows = 1; rows <= 5; rows++) {
        const h = harness(); h.call('startGame'); h.call('clearSoldierPowerups');
        h.set('match.currentWave', 6);
        h.call('spawnSpikeStrip', 2, { columns, rows });
        const shape = h.get('spikeStrip.shape');
        assert.equal(shape.width, columns * 24); assert.equal(shape.height, rows * 30);
        const soldier = h.get('players.children.entries')[0];
        soldier.x = shape.x; shape.y = soldier.y - shape.height / 2 - soldier.height / 2 - 3;
        h.call('updateSpikeStrip'); assert.equal(h.get('match.numSoldiers'), 1);
        h.call('updateSpikeStrip'); assert.equal(h.get('match.numSoldiers'), 0);
        assert.equal(h.get('match.spikeLosses'), 1);
        assert.equal(h.get('match.gameOver'), true);
        h.call('clearSpikeStrip'); assert.equal(shape.active, false);
    }
    const sizes = new Set();
    for (let wave = 3; wave <= 50; wave++) {
        const h = harness(); h.call('startGame'); h.call('clearSoldierPowerups');
        h.set('match.currentWave', wave); h.call('spawnSpikeStrip', 2);
        if (h.get('spikeStrip')) sizes.add(h.get('spikeStrip.shape.width') + 'x' + h.get('spikeStrip.shape.height'));
    }
    assert.equal(sizes.size, 15);
    for (const lane of [0, 2]) {
        const h = harness(); h.call('spawnRoadSection', 'rail', lane, 3);
        assert.ok(h.get('roadSection.left') === 0 || h.get('roadSection.right') === 520);
    }
});

test('PO-33 la entrada se resuelve fila a fila sin reagrupar ni salvar soldados externos', () => {
    const h = harness(); h.call('startGame'); h.call('clearSoldierPowerups');
    h.set('match.soldierLimit', h.get('MAX_SOLDIERS')); // Capacidad desbloqueada para la prueba fisica.
    h.set('match.numSoldiers', 16); h.call('updateSoldiersFormation');
    h.call('spawnRoadSection', 'tunnel', 1, 3);
    const soldiers = [...h.get('players.children.entries')];
    const frontY = soldiers[0].y;
    soldiers[0].x = 80; soldiers.at(-1).x = 440;
    h.set('roadSection.y', frontY - 190);
    h.call('applyRoadContact');
    assert.equal(h.get('match.roadLosses'), 1);
    assert.equal(soldiers.at(-1).active, true);
    h.set('roadSection.y', soldiers.at(-1).y - 190);
    h.call('applyRoadContact');
    assert.equal(h.get('match.roadLosses'), 2);
    assert.equal(h.get('match.numSoldiers'), 14);
    assert.ok(h.get('players.children.entries').every(s => soldiers.includes(s)));
});

test('PO-33 terreno bloquea recolocaciones que crucen un hueco y se libera al salir', () => {
    const h = harness(); h.call('startGame'); h.call('clearSoldierPowerups');
    h.call('spawnRoadSection', 'cut', 2); h.set('roadSection.y', 650);
    const soldier = h.get('players.children.entries')[0]; soldier.x = 150;
    assert.equal(h.call('applyFormationSlots', [soldier], [{ x: 360, y: soldier.y }]), false);
    assert.equal(soldier.x, 150);
    const section = h.get('roadSection');
    h.set('roadSection.y', 892); h.call('updateRoadSection', 0);
    assert.equal(h.get('roadSection'), null);
    assert.equal(section.marker.active, false);
    h.call('moveSoldiers', 200);
    assert.ok(soldier.x > 312);
});

test('PO-32 bajas por contacto y variación en el calendario conservan los barriles', () => {
    for (const kind of ['car', 'tire', 'cone']) {
        const h = harness(); h.call('startGame'); h.call('clearSoldierPowerups');
        h.set('match.currentWave', 10); h.call('spawnBarricade', 1, kind);
        const soldier = h.get('players').children.entries[0];
        const obstacle = h.get('barricade');
        obstacle.shape.x = soldier.x; obstacle.shape.y = soldier.y;
        h.call('applyBarricadeContact');
        assert.equal(h.get('match.numSoldiers'), 0);
        assert.equal(h.get('match.gameOver'), true);
        assert.equal(h.get('match.barricadeLosses'), 1);
    }
    for (const [wave, kind, barrel] of [[4, 'car', false], [9, 'tire', false],
        [10, 'cone', false], [7, 'log', false], [6, 'log', true]]) {
        const h = harness(); h.call('startGame'); h.call('clearSoldierPowerups');
        h.set('match.currentWave', wave);
        h.set('match.waveObjects', [{ type: 'barricade', progress: 0, due: 0,
            retryAt: 0, done: false, lane: 1, layout: { barrel } }]);
        h.call('updateWaveObjects', 1);
        assert.equal(h.get('barricade.kind'), kind);
        assert.equal(h.get('barrel !== null'), barrel);
    }
});

function fakeZombie(h, y = 300) {
    h.call('spawnZombie');
    const z = h.get('zombies').children.entries.at(-1);
    z.y = y;
    return z;
}
function fakeBullet(h, x, y, damage = 1) {
    const b = h.scene.add.rectangle(x, y, 5, 12);
    h.get('bullets').add(b);
    b.damage = damage;
    return b;
}

test('el impacto actualiza la barra y solo el modo completo anima la baja y la recogida', () => {
    for (const reduced of [false, true]) {
        const h = harness();
        h.call('startGame');
        h.call('applyReducedMotion', reduced);
        h.get('match').powerupSpawnedThisWave = true;
        const circles = [];
        const addCircle = h.scene.add.circle;
        h.scene.add.circle = (...args) => {
            const circle = addCircle(...args);
            circles.push(circle);
            return circle;
        };
        const survivor = fakeZombie(h);
        survivor.x = 90;
        survivor.health = survivor.maxHealth = 3;
        const defeated = fakeZombie(h);
        defeated.x = 260;
        defeated.health = defeated.maxHealth = 1;
        fakeBullet(h, survivor.x, survivor.y);
        fakeBullet(h, defeated.x, defeated.y);
        for (let i = 0; i < 6; i++) fakeBullet(h, 55 + 56 * i, 480);
        h.call('handleBulletCollisions');

        const pickup = h.scene.add.image(200, 600, 'powerup-' + h.get('PICKUP_TYPES.DAMAGE'));
        pickup.powerupType = h.get('PICKUP_TYPES.DAMAGE');
        h.call('collectPowerup', h.get('players').children.entries[0], pickup);
        assert.equal(survivor.health, 2);
        assert.equal(defeated.active, false);
        assert.equal(h.get('bullets').children.entries.length, 6);
        assert.equal(survivor.healthBar.scaleX, 2 / 3);
        assert.equal(pickup.active, false);
        const effects = circles.map(circle => [circle.x, circle.y, circle.width]);
        const particles = Array.from({ length: 5 }, () => [defeated.x, defeated.y, 6]);
        assert.deepEqual(effects, reduced ? [] : [...particles, [200, 600, 24]]);
        assert.ok(circles.every(circle => !circle.active));
    }
});

test('el menú detiene la simulación y permite iniciar por teclado o botón', () => {
    const h = harness();
    h.call('update', 1000);
    assert.equal(h.get('zombies').children.entries.length, 0);
    assert.equal(h.get('soldierPowerups.length'), 0);
    h.scene.input.keyboard.emit('keydown-ENTER');
    assert.equal(h.get('match.gameStarted'), true);
    assert.equal(h.get('soldierPowerups.length'), 0);
    h.call('update', 1000);
    assert.equal(h.get('zombies').children.entries.length, 1);
});

test('al maximo se recogen varias puertas positivas sin recrear la formación', () => {
    const h = harness(); h.call('startGame'); h.call('spawnSoldierPowerup');
    h.set('match.soldierLimit', h.get('MAX_SOLDIERS')); // Capacidad desbloqueada para la prueba fisica.
    h.set('match.numSoldiers', h.get('MAX_SOLDIERS'));
    h.call('updateSoldiersFormation');
    const original = [...h.get('players').children.entries];
    for (let i = 0; i < 3; i++) {
        if (i) h.call('spawnSoldierPowerup');
        const gate = h.get('soldierPowerups[0]');
        gate.value = 7;
        gate.circle.x = original[0].x;
        gate.circle.y = original[0].y - original[0].height / 2 - gate.circle.height / 2 - 1;
        h.call('updateEntities');
        assert.equal(h.get('match.numSoldiers'), h.get('MAX_SOLDIERS'));
        assert.equal(h.get('players').children.entries.length, h.get('MAX_SOLDIERS'));
        assert.equal(h.get('soldierPowerups.length'), 0);
        assert.deepEqual(h.get('players').children.entries, original);
    }
});

test('la puerta limita la formacion arriba y termina la partida por una perdida superior', () => {
    const h = harness(); h.call('startGame'); h.call('spawnSoldierPowerup');
    h.set('match.soldierLimit', h.get('MAX_SOLDIERS'));
    let gate = h.get('soldierPowerups[0]'); gate.value = h.get('MAX_SOLDIERS');
    h.call('collectSoldierPowerup', gate);
    assert.equal(h.get('match.numSoldiers'), h.get('MAX_SOLDIERS'));
    assert.equal(h.get('players').children.entries.length, h.get('MAX_SOLDIERS'));
    h.call('spawnSoldierPowerup');
    gate = h.get('soldierPowerups[0]'); gate.value = -30;
    h.call('collectSoldierPowerup', gate);
    assert.equal(h.get('match.numSoldiers'), 0);
    assert.equal(h.get('players.children.entries.length'), 0);
    assert.equal(h.get('match.gameOver'), true);
    assert.equal(h.get('match.lives'), 3);
});

test('bala impacta un solo zombi aunque dos estén solapados y haya una puerta', () => {
    const h = harness(); h.call('startGame');
    h.set('match.currentWave', 2); h.call('spawnSoldierPowerup');
    const z1 = fakeZombie(h); const z2 = fakeZombie(h);
    z1.x = 200; z2.x = 200;
    const gate = h.get('soldierPowerups[0]');
    gate.circle.x = 200; gate.circle.y = z1.y;
    const oldGateValue = gate.value;
    const bullet = fakeBullet(h, 200, z1.y);
    h.call('handleBulletCollisions');
    assert.equal(bullet.active, false);
    assert.equal(z1.active, false);
    assert.equal(z2.active, true);
    assert.equal(z2.health, 1);
    assert.equal(gate.value, oldGateValue);
    assert.equal(h.get('match.score'), 10);
});

test('una bala suma sólo +1 a la puerta y no vuelve a impactar', () => {
    const h = harness(); h.call('startGame');
    h.set('match.currentWave', 2); h.call('spawnSoldierPowerup');
    const gate = h.get('soldierPowerups[0]');
    const initial = gate.value;
    fakeBullet(h, gate.circle.x, gate.circle.y);
    h.call('handleBulletCollisions');
    h.call('handleBulletCollisions');
    assert.equal(gate.value, initial + 1);
});

test('cada fuga resta exactamente una vida, limpia su barra y las tres terminan la partida', () => {
    const h = harness(); h.call('startGame');
    const zombies = [fakeZombie(h, 621), fakeZombie(h, 621), fakeZombie(h, 621)];
    const bars = zombies.map(z => z.healthBar);
    h.call('updateEntities');
    assert.equal(h.get('match.lives'), 0);
    assert.equal(h.get('match.gameOver'), true);
    assert.equal(h.get('livesText').text, 'Lives: 0');
    assert.ok(zombies.every(z => !z.active));
    assert.ok(bars.every(bar => !bar.active));
    assert.equal(h.scene.cameras.main.shakes, 3);
    h.call('updateEntities');
    assert.equal(h.get('match.lives'), 0);
});

test('el HUD muestra tres vidas iniciales y resta una por cada fuga consecutiva', () => {
    const h = harness();
    h.call('startGame');
    assert.equal(h.get('livesText').text, 'Lives: 3');

    for (let remaining = 2; remaining >= 0; remaining--) {
        const zombie = fakeZombie(h, 621);
        h.call('updateEntities');
        assert.equal(h.get('match.lives'), remaining);
        assert.equal(h.get('livesText').text, `Lives: ${remaining}`);
        assert.equal(h.get('gameOverText').visible, remaining === 0);
        assert.equal(zombie.active, false);
        assert.equal(zombie.healthBar.active, false);
    }

    h.call('create');
    assert.equal(h.get('match.lives'), 3);
    assert.equal(h.get('livesText').text, 'Lives: 3');
    assert.equal(h.get('gameOverText').visible, false);
});

test('las fugas también permiten avanzar de oleada al sobrevivir', () => {
    const h = harness(); h.call('startGame');
    // El caso aísla las bajas tras una oferta ya visible (espera cubierta en JG-87).
    h.get('match.waveObjects').filter(e => e.guaranteed).forEach(e => { e.seen = true; });
    h.set('match.zombiesSpawned', h.get('match.zombiesPerWave'));
    fakeZombie(h, 621);
    h.call('updateEntities');
    assert.equal(h.get('match.currentWave'), 2);
    assert.equal(h.get('match.lives'), 2);
    assert.equal(h.get('match.zombiesSpawned'), 0);
});

test('Game Over por contacto sigue siendo inmediato e idempotente', () => {
    const h = harness(); h.call('startGame');
    h.call('hitPlayer');
    h.call('hitPlayer');
    assert.equal(h.get('match.gameOver'), true);
    assert.equal(h.get('match.lives'), 3);
    assert.equal(h.get('gameOverText').visible, true);
    h.scene.input.keyboard.emit('keydown-SPACE');
    assert.equal(h.scene.scene.restarts, 1);
});

test('JG-58 lleva la velocidad anterior de la oleada 8 a la 50 y la reinicia', () => {
    const h = harness(); h.call('startGame');
    for (let wave = 1; wave <= 51; wave++) {
        if (wave > 1) h.call('advanceWave');
        const speed = h.get('match.zombiesSpeed');
        assert.ok(Math.abs(speed - (2 + (wave - 1) * 0.3 / 7)) < 1e-9);
        if (![1, 8, 50, 51].includes(wave)) continue;
        h.call('clearSoldierPowerups');
        h.call('clearSpikeStrip');
        h.call('clearBarricade');
        h.get('powerups').clear(true);
        for (const [type, multiplier] of [['normal', 1], ['fast', 1.65], ['tough', 0.7], ['boss', 0.35]]) {
            h.call('spawnZombie', type);
            const zombie = h.get('zombies').children.entries.at(-1);
            const y = zombie.y;
            h.call('updateEntities');
            assert.ok(Math.abs(zombie.y - y - speed * multiplier) < 1e-9);
            h.call('removeZombie', zombie);
        }
        if (wave === 8) assert.ok(Math.abs(speed - 2.3) < 1e-9);
        if (wave === 50) assert.ok(Math.abs(speed - 4.1) < 1e-9);
    }
    h.call('resetGameState');
    assert.equal(h.get('match.currentWave'), 1);
    assert.equal(h.get('match.zombiesSpeed'), 2);
});

test('reinicio limpia lastSpawn, vidas y estado previo', () => {
    const h = harness(); h.call('startGame');
    h.set('match.lastSpawn', 30000); h.set('match.lives', 1);
    h.set('match.soldierLimit', h.get('MAX_SOLDIERS')); // Capacidad desbloqueada para la prueba fisica.
    h.set('match.score', 100); h.set('match.numSoldiers', 8);
    h.call('resetGameState');
    assert.equal(h.get('match.lastSpawn'), 0);
    assert.equal(h.get('match.score'), 0);
    assert.equal(h.get('match.numSoldiers'), 1);
    assert.equal(h.get('match.lives'), 3);
    assert.equal(h.get('match.gameStarted'), false);
});

test('dos reinicios con ESPACIO recrean el menu y mantienen un solo control', () => {
    const h = harness();
    const { scene } = h;
    const { keyboard } = scene.input;
    scene.scene.restart = () => {
        scene.scene.restarts++;
        scene.events.emit('shutdown');
        h.call('create');
    };

    for (let round = 1; round <= 2; round++) {
        keyboard.emit('keydown-ENTER');
        assert.equal(h.get('match.gameStarted'), true);
        h.set('match.lastSpawn', 30000);
        h.set('match.score', 100);
        h.set('match.currentWave', 4);
        h.call('hitPlayer');

        keyboard.emit('keydown-SPACE');
        assert.equal(scene.scene.restarts, round);
        assert.equal(keyboard.count('keydown-SPACE'), 1);
        assert.equal(scene.input.count('pointermove'), 1);
        assert.ok(h.get('menuOverlay').active);
        assert.equal(h.get('match.gameStarted'), false);
        assert.equal(h.get('match.gameOver'), false);
        assert.equal(h.get('match.lastSpawn'), 0);
        assert.equal(h.get('scoreText').text, 'Score: 0');
        assert.equal(h.get('waveText').text, 'Wave: 1');
    }
});

test('arrastrar no teletransporta el grupo y respeta límites con 1 y 8 soldados', () => {
    const h = harness(); h.call('startGame');
    const down = x => h.scene.input.emit('pointerdown', { id: 1, x, isDown: true });
    const move = x => h.scene.input.emit('pointermove', { id: 1, x, isDown: true });
    const up = x => h.scene.input.emit('pointerup', { id: 1, x, isDown: false });
    down(10); move(-900); up(-900);
    assert.equal(h.get('players').children.entries[0].x, h.get('PLAYER_WIDTH') / 2);
    h.set('match.soldierLimit', h.get('MAX_SOLDIERS')); // Capacidad desbloqueada para la prueba fisica.
    h.set('match.numSoldiers', 8); h.call('updateSoldiersFormation');
    down(100); move(999); up(999);
    const positions = h.get('players').children.entries.map(s => s.x);
    assert.equal(positions.length, 8);
    assert.equal(Math.max(...positions), h.get('GAME_WIDTH') - h.get('PLAYER_WIDTH') / 2);
    assert.ok(Math.min(...positions) >= h.get('PLAYER_WIDTH') / 2);
    h.get('cursors').left.isDown = true;
    h.call('handlePlayersMovement');
    assert.ok(h.call('getFormationBounds', h.get('players').children.entries).right < h.get('GAME_WIDTH'));
});

test('PO-36 continúa fuera del canvas, ignora otro dedo y limpia al cancelar o reiniciar', () => {
    const listeners = new Map();
    const h = harness({
        addEventListener(name, fn) { listeners.set(name, fn); },
        removeEventListener(name, fn) { if (listeners.get(name) === fn) listeners.delete(name); }
    });
    h.call('startGame');
    h.scene.input.manager = { pointers: [null, { identifier: 42 }] };
    h.get('game').scale = { transformX: x => x * 2 };
    h.sandbox.document.elementFromPoint = () => null;
    const touch = (identifier, x) => ({ changedTouches: [{ identifier, pageX: x, clientX: x, clientY: 900 }],
        cancelable: true, preventDefault() {} });
    h.scene.input.emit('pointerdown', { id: 1, x: 100 });
    const initial = h.get('players').children.entries[0].x;
    listeners.get('touchmove')(touch(99, 70));
    assert.equal(h.get('players').children.entries[0].x, initial);
    listeners.get('touchmove')(touch(42, 70));
    assert.equal(h.get('players').children.entries[0].x, initial + 40);
    listeners.get('touchmove')(touch(42, 50));
    assert.equal(h.get('players').children.entries[0].x, initial);
    listeners.get('touchcancel')(touch(42, 50));
    assert.equal(h.get('match.dragPointerId'), null);
    listeners.get('touchmove')(touch(42, 70));
    assert.equal(h.get('players').children.entries[0].x, initial);
    h.scene.input.emit('pointerdown', { id: 1, x: 100 });
    listeners.get('touchmove')(touch(42, 60));
    assert.equal(h.get('players').children.entries[0].x, initial + 20);
    listeners.get('blur')();
    assert.equal(h.get('match.dragPointerId'), null);
    h.scene.events.emit('shutdown');
    assert.equal(listeners.size, 0);
});

test('power-up velocidad respeta fuego rápido y no baja del mínimo', () => {
    const h = harness(); h.call('startGame');
    h.call('activateRapidFire');
    assert.ok(h.get('match.currentFireRate') >= 60);
    h.call('applyPermanentUpgrade', 'speed');
    assert.ok(h.get('match.currentFireRate') >= 60);
    h.set('match.permanentFireRateBonus', 1000);
    h.call('applyPermanentUpgrade', 'speed');
    assert.equal(h.get('match.currentFireRate'), 60);
    h.call('updateRapidFire', h.get('match.rapidFireUntil'));
    assert.equal(h.get('match.currentFireRate'), 60);
});

test('sonido opcional permanece silenciado sin AudioContext', () => {
    const h = harness(); h.call('startGame');
    h.call('toggleSound');
    assert.equal(h.get('match.soundEnabled'), false);
    assert.equal(h.get('soundText').text, 'Sound: OFF (M)');
});


test('el shutdown de la escena retira los listeners de control', () => {
    const h = harness();
    assert.equal(h.scene.input.keyboard.count('keydown-SPACE'), 1);
    assert.equal(h.scene.input.count('pointermove'), 1);
    h.scene.events.emit('shutdown');
    assert.equal(h.scene.input.keyboard.count('keydown-SPACE'), 0);
    assert.equal(h.scene.input.count('pointermove'), 0);
    assert.equal(h.scene.input.keyboard.count('keydown-V'), 0);
    for (const key of ['ONE', 'TWO', 'NUMPAD_ONE', 'NUMPAD_TWO'])
        assert.equal(h.scene.input.keyboard.count('keydown-' + key), 0);
});

test('AR-16 reiniciar y apagar retira la suscripcion anterior del ranking', () => {
    const subscribers = new Set();
    const records = {
        subscribe(callback) {
            subscribers.add(callback);
            return () => subscribers.delete(callback);
        },
        showMenu() {}, hide() {}, showGameOver() {}
    };
    const h = harness({ zroadRecords: records });
    assert.equal(subscribers.size, 1);
    h.call('create');
    assert.equal(subscribers.size, 1);
    assert.equal(h.scene.input.keyboard.count('keydown-ONE'), 2);
    h.scene.events.emit('shutdown');
    assert.equal(subscribers.size, 0);
    for (const key of ['ONE', 'TWO', 'NUMPAD_ONE', 'NUMPAD_TWO'])
        assert.equal(h.scene.input.keyboard.count('keydown-' + key), 0);
});

test('START por puntero inicia una sola vez y no duplica la puerta', () => {
    const h = harness();
    const menu = h.get('menuOverlay');
    const button = menu.childrenList.find(child => child.text.startsWith('START'));
    button.emit('pointerdown');
    assert.equal(h.get('match.gameStarted'), true);
    const gate = h.get('soldierPowerups[0]');
    h.call('startGame');
    assert.equal(h.get('soldierPowerups[0]'), gate);
    assert.equal(h.get('menuOverlay'), null);
});

test('disparo automático respeta la cadencia y velocidad de bala', () => {
    const h = harness(); h.call('startGame');
    h.call('handlePlayersShooting', 251);
    const first = h.get('bullets').children.entries[0];
    assert.ok(first);
    assert.equal(first.body.velocity.y, -900);
    h.call('handlePlayersShooting', 300);
    assert.equal(h.get('bullets').children.entries.length, 1);
    h.call('handlePlayersShooting', 502);
    assert.equal(h.get('bullets').children.entries.length, 2);
});

test('puerta que sale por abajo libera círculo y texto', () => {
    const h = harness(); h.call('startGame'); h.call('spawnSoldierPowerup');
    const gate = h.get('soldierPowerups[0]');
    gate.circle.x = 370;
    gate.circle.y = 751;
    h.call('updateEntities');
    assert.equal(gate.circle.active, false);
    assert.equal(gate.text.active, false);
    assert.equal(h.get('soldierPowerups.length'), 0);
});

test('matar el último zombi avanza la oleada solo una vez', () => {
    const h = harness(); h.call('startGame');
    // El caso aísla las bajas tras una oferta ya visible (espera cubierta en JG-87).
    h.get('match.waveObjects').filter(e => e.guaranteed).forEach(e => { e.seen = true; });
    h.set('match.zombiesSpawned', h.get('match.zombiesPerWave'));
    const zombie = fakeZombie(h);
    const bullet = fakeBullet(h, zombie.x, zombie.y);
    h.call('processBulletZombieHit', bullet, zombie);
    assert.equal(h.get('match.currentWave'), 2);
    assert.equal(h.get('match.zombiesPerWave'), 9);
    assert.equal(h.get('match.zombiesSpawned'), 0);
    assert.equal(h.get('match.score'), 10);
    h.call('checkWaveComplete');
    assert.equal(h.get('match.currentWave'), 2);
});

test('el frame se interrumpe al agotar las vidas, sin impactos posteriores', () => {
    const h = harness(); h.call('startGame');
    h.set('match.lives', 1);
    const escaping = fakeZombie(h, 621);
    const target = fakeZombie(h, 300);
    const bullet = fakeBullet(h, target.x, target.y + 2);
    h.call('update', 1000);
    assert.equal(h.get('match.gameOver'), true);
    assert.equal(escaping.active, false);
    assert.equal(bullet.active, true, 'la bala no debe impactar tras Game Over');
    assert.equal(target.health, 1);
    assert.equal(h.get('match.score'), 0);
});

test('los controles de arrastre ignoran gestos cuando la partida no ha empezado o ha terminado', () => {
    const h = harness();
    const x0 = h.get('players').children.entries[0].x;
    h.scene.input.emit('pointerdown', { id: 1, x: 10, isDown: true });
    h.scene.input.emit('pointermove', { id: 1, x: 200, isDown: true });
    assert.equal(h.get('players').children.entries[0].x, x0);
    h.call('startGame'); h.call('triggerGameOver');
    h.scene.input.emit('pointerdown', { id: 1, x: 10, isDown: true });
    h.scene.input.emit('pointermove', { id: 1, x: 200, isDown: true });
    assert.equal(h.get('players').children.entries[0].x, x0);
});


test('pausa con Esc y reanuda con boton sin consumir el intervalo de disparo', () => {
    const h = harness();
    h.call('startGame');
    h.call('update', 100);
    const bulletCount = h.get('bullets').children.entries.length;
    const zombie = h.get('zombies').children.entries[0];
    const y = zombie.y;
    const deadline = h.get('players.children.entries[0].nextShotAt');

    h.scene.time.now = 100;
    h.scene.input.keyboard.emit('keydown-ESC');
    h.scene.input.keyboard.emit('keydown-ESC', { repeat: true });
    assert.equal(h.scene.physics.paused, true);
    assert.equal(h.scene.time.paused, true);
    h.call('update', 900);
    assert.equal(zombie.y, y);
    assert.equal(h.get('bullets').children.entries.length, bulletCount);

    h.scene.time.now = 900;
    h.get('pauseButton').emit('pointerdown');
    assert.equal(h.scene.physics.paused, false);
    assert.equal(h.scene.time.paused, false);
    assert.equal(h.get('players.children.entries[0].nextShotAt'), deadline);
    h.call('update', 901);
    assert.equal(h.get('bullets').children.entries.length, bulletCount);
});


test('JG-59 genera una sola puerta rectangular por oleada y la recoge sin duplicar impactos', () => {
    const h = harness();
    h.call('startGame'); h.call('spawnSoldierPowerup');
    for (let wave = 1; wave <= 50; wave++) {
        h.set('match.currentWave', wave);
        const previous = h.get('soldierPowerups[0]');
        h.call('spawnSoldierPowerup');
        assert.equal(h.get('soldierPowerups.length'), 1);
        assert.ok(!previous.circle.active && !previous.frame.active && !previous.text.active);
        const gate = h.get('soldierPowerups[0]');
        assert.equal(gate.circle.height, 32);
        assert.equal(gate.frame.height, 32);
        assert.ok(gate.circle.width > gate.circle.height);
        const value = gate.value;
        fakeBullet(h, gate.circle.x, gate.circle.y);
        h.call('handleBulletCollisions');
        h.call('handleBulletCollisions');
        assert.equal(gate.value, value + 1);
    }
    const left = h.get('soldierPowerups[0]');
    h.set('match.soldierLimit', h.get('MAX_SOLDIERS'));
    left.value = h.get('MAX_SOLDIERS');
    left.circle.x = h.get('players.children.entries[0]').x;
    const front = h.get('players.children.entries[0]');
    left.circle.y = front.y - front.height / 2 - left.circle.height / 2 - 1;
    h.call('updateEntities');
    assert.equal(h.get('match.numSoldiers'), h.get('MAX_SOLDIERS'));
    assert.equal(h.get('soldierPowerups.length'), 0);
    assert.ok(!left.circle.active && !left.frame.active && !left.text.active);
});

test('JG-59 la colisión respeta esquinas, altura fina y recorrido horizontal', () => {
    const h = harness();
    h.call('startGame'); h.call('spawnSoldierPowerup');
    const gate = h.get('soldierPowerups[0]');
    gate.circle.setPosition(260, 300);
    const bullet = fakeBullet(h, 260, 300 + 16 + 6 + 1);
    assert.equal(h.call('checkGateCollision', bullet, gate), false);
    bullet.setPosition(260 + gate.circle.width / 2 + 2, 300 + 16 + 5);
    assert.equal(h.call('checkGateCollision', bullet, gate), true);
    const soldier = h.get('players.children.entries[0]');
    soldier.setPosition(360, 300);
    assert.equal(h.call('checkGateCollision', soldier, gate), false);
    assert.equal(h.call('checkGateCollision', soldier, gate, 200), true);
    soldier.y = 300 + 16 + soldier.height / 2 + 1;
    assert.equal(h.call('checkGateCollision', soldier, gate, 200), false);
});



test('JG-63 desvanece toda la puerta desde la primera fila y conserva el cierre al cambiar de formación', () => {
    for (const profile of ['compact', 'balanced', 'wide']) for (const count of [1, 9, 17, 24]) {
        const h = harness({}, profile); h.call('startGame'); h.call('spawnSoldierPowerup');
        h.set('match.soldierLimit', h.get('MAX_SOLDIERS')); // Capacidad desbloqueada para la prueba fisica.
        h.set('match.numSoldiers', count); h.call('updateSoldiersFormation');
        const gate = h.get('soldierPowerups[0]');
        const top = Math.min(...h.get('players').children.entries.map(s => s.y - s.height / 2));
        gate.circle.setPosition(20, top - gate.circle.height / 2 - 2);
        h.call('updateEntities');
        assert.equal(gate.circle.alpha, 1, 'el contacto exacto sin solapamiento sigue visible');
        h.call('updateEntities');
        assert.ok(gate.passedFront && gate.circle.alpha < 1 && gate.circle.alpha > 0);
        assert.equal(gate.circle.alpha, gate.frame.alpha);
        assert.equal(gate.circle.alpha, gate.text.alpha);
        const previousAlpha = gate.circle.alpha;
        h.set('match.numSoldiers', 1); h.call('updateSoldiersFormation');
        h.call('updateEntities');
        assert.ok(gate.circle.alpha < previousAlpha, 'no reaparece al desaparecer las filas');
        for (let i = 0; i < 40; i++) h.call('updateEntities');
        assert.equal(gate.circle.alpha, 0);
        assert.equal(gate.frame.alpha, 0);
        assert.equal(gate.text.alpha, 0);
        gate.circle.y = h.get('GAME_HEIGHT') + 51;
        h.call('updateEntities');
        assert.equal(h.get('soldierPowerups.length'), 0);
        assert.ok(!gate.circle.active && !gate.frame.active && !gate.text.active);
        h.call('resetGameState'); h.call('spawnSoldierPowerup');
        assert.equal(h.get('soldierPowerups[0]').circle.alpha, 1);
        assert.ok(!h.get('soldierPowerups[0]').passedFront);
    }
});

test('JG-63 ninguna fila recoge puertas pasadas, cualquiera que sea su valor o dirección', () => {
    for (const value of [-30, 0, 3]) for (const direction of [-1, 1]) for (const drag of [false, true]) {
        const h = harness(); h.call('startGame'); h.call('spawnSoldierPowerup');
        h.set('match.soldierLimit', h.get('MAX_SOLDIERS')); // Capacidad desbloqueada para la prueba fisica.
        h.set('match.numSoldiers', 17); h.call('updateSoldiersFormation');
        const gate = h.get('soldierPowerups[0]'); gate.value = value;
        const group = h.get('players').children.entries;
        const front = group[0];
        gate.circle.setPosition(front.x + direction * 180, front.y);
        h.call('updateEntities'); // Pasa de largo por la primera fila.
        for (const soldier of [group[0], group[8], group[16]]) {
            gate.circle.setPosition(soldier.x + direction * 80, soldier.y);
            const steps = drag ? [direction * 160] : Array(32).fill(direction * 5);
            for (const step of steps) h.call('moveSoldiers', step);
            // Tampoco se recoge al caer sobre una fila posterior.
            gate.circle.x = group[0].x;
            for (let tick = 0; tick < 30; tick++) h.call('updateEntities');
            assert.equal(h.get('match.numSoldiers'), 17);
            assert.equal(h.get('match.gameOver'), false);
            assert.equal(h.get('soldierPowerups[0]'), gate);
        }
    }
});

test('JG-63 la primera fila recoge de frente valores negativos, cero y positivos', () => {
    for (const count of [1, 9, 17]) for (const value of [-1, 0, 2]) {
        const h = harness(); h.call('startGame'); h.call('spawnSoldierPowerup');
        h.set('match.soldierLimit', h.get('MAX_SOLDIERS')); // Capacidad desbloqueada para la prueba fisica.
        h.set('match.numSoldiers', count); h.call('updateSoldiersFormation');
        const front = h.get('players.children.entries[0]');
        const gate = h.get('soldierPowerups[0]'); gate.value = value;
        gate.circle.setPosition(front.x, front.y - front.height / 2 - gate.circle.height / 2 - 1);
        h.call('updateEntities');
        assert.equal(h.get('match.numSoldiers'), count + value);
        assert.equal(h.get('match.gameOver'), count + value === 0);
        assert.equal(h.get('soldierPowerups.length'), 0);
    }
});

test('JG-59 cruzar lateralmente una puerta negativa no recoge ni termina la partida', () => {
    for (const count of [1, 17]) for (const direction of [-1, 1]) for (const drag of [false, true]) {
        const h = harness(); h.call('startGame'); h.call('spawnSoldierPowerup');
        h.set('match.soldierLimit', h.get('MAX_SOLDIERS')); // Capacidad desbloqueada para la prueba fisica.
        h.set('match.numSoldiers', count); h.call('updateSoldiersFormation');
        const gate = h.get('soldierPowerups[0]');
        const soldier = h.get('players').children.entries.reduce((back, item) => item.y > back.y ? item : back);
        gate.value = -30;
        gate.circle.setPosition(soldier.x + direction * 80, soldier.y);
        // El arrastre atraviesa la puerta de una vez; las flechas pasan por su interior.
        const steps = drag ? [direction * 160] : Array(32).fill(direction * 5);
        for (const step of steps) {
            h.call('moveSoldiers', step);
            h.call('updateEntities');
            assert.equal(h.get('match.gameOver'), false);
            assert.equal(h.get('match.numSoldiers'), count);
            assert.equal(h.get('soldierPowerups[0]'), gate);
        }
    }
});

test('JG-59 la puerta negativa sigue penalizando al caer de frente', () => {
    const h = harness(); h.call('startGame'); h.call('spawnSoldierPowerup');
    const gate = h.get('soldierPowerups[0]');
    const soldier = h.get('players.children.entries[0]');
    gate.value = -1;
    gate.circle.setPosition(soldier.x,
        soldier.y - soldier.height / 2 - gate.circle.height / 2 - 1);
    h.call('updateEntities');
    assert.equal(h.get('match.gameOver'), true);
    assert.equal(h.get('match.numSoldiers'), 0);
    assert.equal(h.get('soldierPowerups.length'), 0);
});

test('variantes se distinguen, avanzan a ritmos distintos y cuentan para cerrar la oleada', () => {
    const h = harness();
    h.call('startGame');
    // El caso aísla las bajas tras una oferta ya visible (espera cubierta en JG-87).
    h.get('match.waveObjects').filter(e => e.guaranteed).forEach(e => { e.seen = true; });
    h.set('match.currentWave', 3);
    h.set('match.zombiesPerWave', 2);
    h.call('spawnZombie', 'fast', 100);
    h.call('spawnZombie', 'tough', 350);
    h.set('match.zombiesSpawned', 2);
    const [fast, tough] = h.get('zombies').children.entries;
    assert.equal(fast.width, 28);
    assert.ok(fast.width < tough.width);
    assert.ok(tough.health > fast.health);

    const fastY = fast.y;
    const toughY = tough.y;
    h.call('updateEntities');
    assert.ok(fast.y - fastY > tough.y - toughY);

    fast.y = 621;
    h.call('updateEntities');
    assert.equal(h.get('match.lives'), 2);
    assert.equal(h.get('match.currentWave'), 3);
    tough.y = 621;
    h.call('updateEntities');
    assert.equal(h.get('match.lives'), 1);
    assert.equal(h.get('match.currentWave'), 4);
});


test('la oleada cinco tiene un jefe que patrulla y otorga su recompensa una sola vez', () => {
    const h = harness();
    h.call('startGame');
    h.set('match.currentWave', 4);
    h.call('advanceWave');
    h.call('handleZombieSpawning', h.get('match.lastSpawn') + 1);
    h.call('handleZombieSpawning', 3000);

    const enemies = h.get('zombies').children.entries;
    assert.equal(enemies.length, 1);
    const boss = enemies[0];
    assert.equal(boss.type, 'boss');
    assert.ok(boss.healthBar.width > h.get('ZOMBIE_WIDTH'));
    boss.y = 100;
    boss.x = h.get('GAME_WIDTH') - boss.width / 2;
    boss.patrolVelocity = Math.abs(boss.patrolVelocity);
    h.call('updateEntities');
    assert.ok(boss.patrolVelocity < 0);

    boss.y = 621;
    h.call('updateEntities');
    assert.equal(h.get('match.currentWave'), 5);
    assert.equal(h.get('match.lives'), 2);
    h.call('handleZombieSpawning', 6000);

    const replacement = enemies[0];
    assert.equal(replacement.type, 'boss');
    replacement.y = 100;
    const bullet = fakeBullet(h, replacement.x, replacement.y, replacement.health);
    h.call('handleBulletCollisions');
    h.call('handleBulletCollisions');
    assert.equal(bullet.active, false);
    assert.equal(h.get('match.score'), h.get('BOSS_REWARD'));
    assert.equal(h.get('match.bossRewardPending'), true);
    assert.equal(h.get('match.currentWave'), 5);
    assert.equal(h.call('chooseBossReward', 'damage'), true);
    assert.equal(h.get('match.currentWave'), 6);
    assert.equal(h.get('match.zombiesPerWave'), 21);
});


test('el audio sintetizado reproduce los eventos solo mientras esta activado', () => {
    const h = harness();
    const played = [];
    const parameter = { setValueAtTime() {}, exponentialRampToValueAtTime() {} };
    h.sandbox.window.AudioContext = class {
        state = 'running';
        currentTime = 0;
        destination = {};
        createOscillator() {
            return { frequency: parameter, connect() {}, start() {}, stop: time => played.push(time) };
        }
        createGain() { return { gain: parameter, connect() {} }; }
    };

    h.call('startGame');
    h.scene.input.keyboard.emit('keydown-M');
    h.call('playSound', 'shot');
    assert.deepEqual(played, []);
    h.scene.input.keyboard.emit('keydown-M');
    for (const event of ['shot', 'shot', 'kill', 'powerup', 'life']) h.call('playSound', event);
    assert.deepEqual(played, [0.045, 0.12, 0.15, 0.25]);
    h.scene.input.keyboard.emit('keydown-M');
    h.call('playSound', 'kill');
    assert.equal(played.length, 4);
});


test('una puerta negativa acepta todos los impactos aunque ya de varios refuerzos', () => {
    const h = harness();
    h.call('startGame'); h.call('spawnSoldierPowerup');
    const gate = h.get('soldierPowerups[0]');
    assert.ok(gate.value < -1);
    assert.match(gate.text.text, /^-\d+\nGET -1$/);
    assert.doesNotMatch(gate.text.text, /GAME OVER/);
    const needed = -gate.value + 5;
    for (let shot = 0; shot < needed; shot++) {
        const bullet = fakeBullet(h, gate.circle.x, gate.circle.y);
        h.call('handleBulletCollisions');
        assert.equal(bullet.active, false);
    }
    assert.equal(gate.value, 5);
    h.call('collectSoldierPowerup', gate);
    assert.equal(h.get('match.numSoldiers'), 4);
});

test('JG-90 puerta letal muestra la pérdida numérica y conserva el fin de partida', () => {
    for (const count of [1, 2, 4, 8]) {
        const h = harness(); h.call('startGame');
        h.set('match.soldierLimit', Math.max(4, count));
        h.set('match.numSoldiers', count);
        h.call('updateSoldiersFormation');
        h.call('spawnSoldierPowerup', 2, h.get('GATE_WIDTHS[0]'));
        const gate = h.get('soldierPowerups[0]');
        assert.ok(gate);
        gate.value = -count - 2;
        h.call('updateGateDisplay', gate);
        assert.equal(gate.text.text, `${gate.value}\nGET -${count}`);
        assert.doesNotMatch(gate.text.text, /GAME OVER/);
        h.call('collectSoldierPowerup', gate);
        assert.equal(h.get('match.gameOver'), true);
        assert.equal(h.get('match.numSoldiers'), 0);
    }
});

test('JG-90 escenarios jugables muestran puerta favorable y letal con pausa y repetición', () => {
    const source = fs.readFileSync(path.join(__dirname, 'review-cases-recent.js'), 'utf8');
    const menu = fs.readFileSync(path.join(__dirname, 'review-regressions.html'), 'utf8');
    for (const kind of ['lethal', 'gain']) {
        const h = harness(); h.call('startGame');
        const replay = { hidden: true };
        h.sandbox.document.getElementById = id => id === 'replay' ? replay : null;
        h.sandbox.location = { search: `?gate=${kind}`, reload() {} };
        h.sandbox.URLSearchParams = URLSearchParams;
        h.sandbox.assert = (condition, message) => assert.ok(condition, message);
        h.get('game').loop = { wake() {} };
        vm.runInContext(source.slice(0, source.indexOf("    'JG-76'(scene)")) + '};', h.sandbox);
        h.get('cases')['JG-90'](h.scene);
        const gate = h.get('soldierPowerups[0]');
        assert.ok(gate);
        assert.doesNotMatch(gate.text.text, /GAME OVER/);
        assert.match(menu, new RegExp(`gate=${kind}#JG-90`));
        assert.equal(replay.hidden, false);
        assert.equal(typeof replay.onclick, 'function');
        assert.ok(h.scene.input.keyboard.count('keydown-ESC') > 0);
        if (kind === 'lethal') {
            assert.equal(h.get('match.numSoldiers'), 4);
            assert.match(gate.text.text, /GET -4/);
            h.call('collectSoldierPowerup', gate);
            assert.equal(h.get('match.gameOver'), true);
        } else {
            assert.equal(h.get('match.numSoldiers'), 2);
            h.call('collectSoldierPowerup', gate);
            assert.equal(h.get('match.numSoldiers'), 4);
            assert.equal(h.get('match.gameOver'), false);
        }
    }
});

test('las puertas salen mas negativas al aumentar el grupo o acelerar su disparo', () => {
    const h = harness();
    h.call('startGame');
    const width = h.get('GATE_WIDTHS[0]');
    const single = h.call('getInitialGateValue', width);
    h.set('match.soldierLimit', h.get('MAX_SOLDIERS')); // Capacidad desbloqueada para la prueba fisica.
    h.set('match.numSoldiers', 17);
    const threeRows = h.call('getInitialGateValue', width);
    assert.ok(threeRows < single);
    h.set('match.permanentFireRateBonus', 50);
    assert.ok(h.call('getInitialGateValue', width) < threeRows);
    h.set('match.currentWave', 3);
    h.call('spawnSoldierPowerup');
    const gates = h.get('soldierPowerups');
    assert.equal(gates.length, 1);
    assert.ok(gates.every(gate => gate.value < 0));
});


test('nueve y dieciseis soldados forman dos filas centradas y conservan cadencia', () => {
    const h = harness();
    h.call('startGame');
    const soldiers = h.get('players').children.entries;
    const first = soldiers[0];
    first.nextShotAt = 600;

    for (const count of [8, 9, 16]) {
        h.set('match.soldierLimit', h.get('MAX_SOLDIERS')); // Capacidad desbloqueada para la prueba fisica.
        h.set('match.numSoldiers', count);
        h.call('updateSoldiersFormation');
        assert.equal(soldiers.length, count);
        assert.equal(soldiers[0], first);
        assert.equal(h.get('players.children.entries[0].nextShotAt'), 600);
        const front = soldiers.slice(0, 8);
        const rear = soldiers.slice(8);
        if (rear.length) {
            assert.ok(front[0].y < rear[0].y);
            const centerX = row => (row[0].x + row.at(-1).x) / 2;
            assert.equal(centerX(front), centerX(rear));
        }
        for (const delta of [-2000, 2000]) {
            h.call('moveSoldiers', delta);
            assert.ok(soldiers.every(s => s.x >= h.get('PLAYER_WIDTH') / 2 && s.x <= h.get('GAME_WIDTH') - h.get('PLAYER_WIDTH') / 2));
        }
    }

    for (const soldier of [soldiers[0], soldiers[8]]) {
        const zombie = fakeZombie(h, soldier.y);
        zombie.x = soldier.x;
        assert.ok(h.call('checkCollision', soldier, zombie));
    }

    h.set('match.soldierLimit', h.get('MAX_SOLDIERS')); // Capacidad desbloqueada para la prueba fisica.
    h.set('match.numSoldiers', 9);
    h.call('updateSoldiersFormation');
    assert.equal(soldiers.length, 9);
    assert.equal(soldiers[0], first);
    assert.ok(soldiers.slice(1).every(soldier => soldier.nextShotAt === 0));
});


test('un nuevo record se guarda y aparece al volver a cargar el juego', () => {
    let stored = '30';
    const storage = {
        getItem(key) { assert.equal(key, 'zombie-defense.best-score'); return stored; },
        setItem(key, value) { assert.equal(key, 'zombie-defense.best-score'); stored = value; }
    };
    const h = harness({ localStorage: storage });
    assert.equal(h.get('menuOverlay').childrenList.find(child => child.text.startsWith('Best:')).text, 'Best: 30');
    h.call('startGame');
    h.set('match.score', 50);
    h.call('triggerGameOver');
    assert.equal(stored, '50');
    assert.equal(h.get('finalBestScoreText').text, 'NEW BEST: 50');

    const reloaded = harness({ localStorage: storage });
    assert.equal(reloaded.get('menuOverlay').childrenList.find(child => child.text.startsWith('Best:')).text, 'Best: 50');
    reloaded.call('startGame');
    reloaded.set('score', 20);
    reloaded.call('triggerGameOver');
    assert.equal(stored, '50');
    assert.equal(reloaded.get('finalBestScoreText').text, 'Best: 50');
});

test('el record se conserva en memoria cuando localStorage esta bloqueado', () => {
    const h = harness({ get localStorage() { throw new Error('Storage blocked'); } });
    h.call('startGame');
    h.set('match.score', 10);
    h.call('triggerGameOver');
    assert.equal(h.get('finalBestScoreText').text, 'NEW BEST: 10');
    h.call('create');
    assert.equal(h.get('menuOverlay').childrenList.find(child => child.text.startsWith('Best:')).text, 'Best: 10');
});


test('JG-134 la primera oleada genera seis zombis y termina al eliminarlos', () => {
    const h = harness();
    h.call('startGame');
    // El caso aísla las bajas tras una oferta ya visible (espera cubierta en JG-87).
    h.get('match.waveObjects').filter(e => e.guaranteed).forEach(e => { e.seen = true; });
    const positions = new Set();
    for (let i = 0; i < 6; i++) {
        h.call('handleZombieSpawning', h.get('match.lastSpawn') + 1);
        const zombie = h.get('zombies').children.entries.at(-1);
        positions.add(zombie.x);
        h.call('removeZombie', zombie);
    }
    h.call('handleZombieSpawning', h.get('match.lastSpawn') + 1);
    assert.equal(h.get('match.zombiesSpawned'), 6);
    assert.ok(positions.size >= 2 && positions.size <= 6);
    assert.equal(h.get('match.zombiesInWave'), 0);
    h.call('checkWaveComplete');
    assert.equal(h.get('match.zombiesPerWave'), 9);
    assert.equal(h.get('match.currentWave'), 2);
});


test('los pinchos eliminan solo soldados tocados en ambas filas y conservan los temporizadores', () => {
    const h = harness();
    h.call('startGame');
    h.set('match.currentWave', 2);
    h.call('advanceWave');
    h.set('match.soldierLimit', h.get('MAX_SOLDIERS')); // Capacidad desbloqueada para la prueba fisica.
    h.set('match.numSoldiers', 16);
    h.call('updateSoldiersFormation');
    const soldiers = [...h.get('players').children.entries];
    const targets = [soldiers[0], soldiers[8]];
    const timers = soldiers.map((soldier, index) => index + 1);
    soldiers.forEach((soldier, index) => { soldier.nextShotAt = timers[index]; });
    h.call('spawnSpikeStrip');
    const strip = h.get('spikeStrip').shape;
    strip.width = 4;
    for (const soldier of targets) {
        strip.x = soldier.x;
        strip.y = soldier.y;
        h.call('updateSpikeStrip');
    }
    assert.ok(targets.every(soldier => !soldier.active));
    assert.deepEqual(h.get('players.children.entries').map(soldier => soldier.nextShotAt), timers.filter((_, index) => index !== 0 && index !== 8));
    assert.equal(h.get('match.numSoldiers'), 14);
    assert.equal(h.get('match.lives'), 3);
});

test('perder el ultimo soldado por pinchos termina la partida en ese paso', () => {
    const h = harness();
    h.call('startGame');
    h.set('match.currentWave', 3);
    h.call('spawnSpikeStrip');
    const soldier = h.get('players.children.entries[0]');
    const strip = h.get('spikeStrip').shape;
    strip.x = soldier.x;
    strip.y = soldier.y;
    h.call('updateSpikeStrip');
    assert.equal(h.get('match.numSoldiers'), 0);
    assert.equal(h.get('match.lives'), 3);
    assert.equal(h.get('match.gameOver'), true);
    assert.equal(h.get('gameOverText').visible, true);
    assert.equal(h.get('spikeStrip'), null);
    h.call('updateSpikeStrip');
    assert.equal(h.get('match.numSoldiers'), 0);
    h.call('create');
    assert.equal(h.get('match.numSoldiers'), 1);
    assert.equal(h.get('spikeStrip'), null);
});


test('la vista previa de la puerta respeta el cupo superior e inferior', () => {
    const h = harness();
    h.call('startGame');
    for (const [count, value, effective, expected] of [[23, 4, '+1', 24], [2, -1, '-1', 1]]) {
        h.set('match.soldierLimit', h.get('MAX_SOLDIERS')); // Capacidad desbloqueada para la prueba fisica.
        h.set('match.numSoldiers', count);
        h.call('updateSoldiersFormation');
        h.call('spawnSoldierPowerup');
        const gate = h.get('soldierPowerups[0]');
        gate.value = value;
        h.call('updateSoldierCountDisplay');
        assert.ok(gate.text.text.endsWith('GET ' + effective));
        h.call('collectSoldierPowerup', gate);
        assert.equal(h.get('match.numSoldiers'), expected);
    }
});


test('la fila trasera escalonada puede impactar antes sin ampliar los limites', () => {
    const h = harness();
    h.call('startGame');
    for (const count of [9, 16]) {
        h.set('match.soldierLimit', h.get('MAX_SOLDIERS')); // Capacidad desbloqueada para la prueba fisica.
        h.set('match.numSoldiers', count);
        h.call('updateSoldiersFormation');
        const soldiers = h.get('players').children.entries;
        const front = soldiers.slice(0, 8);
        const rear = soldiers.slice(8);
        const adjacent = count === 9 ? front[3] : front[0];
        const target = fakeZombie(h);
        target.x = rear[0].x;
        target.health = 10;
        const radius = (target.width + h.get('BULLET_WIDTH')) / 2;
        const y = target.y + Math.sqrt(radius ** 2 - (h.get('SOLDIER_SPACING') / 4) ** 2);
        const frontShot = fakeBullet(h, adjacent.x, y);
        const rearShot = fakeBullet(h, rear[0].x, y);
        h.call('handleBulletCollisions');
        assert.equal(frontShot.active, true);
        assert.equal(rearShot.active, false);
        assert.equal(target.health, 9);
        assert.ok(rear.every(soldier => soldier.x >= front[0].x && soldier.x <= front.at(-1).x));
        frontShot.destroy();
        h.call('removeZombie', target);
    }
});


test('el HUD muestra lo que falta para superar el record al puntuar', () => {
    const h = harness({ localStorage: { getItem() { return '55'; } } });
    h.call('startGame');
    const progress = h.get('recordProgressText');
    assert.equal(progress.text, '56 TO BEAT BEST');
    const zombie = fakeZombie(h);
    fakeBullet(h, zombie.x, zombie.y);
    h.call('handleBulletCollisions');
    assert.equal(progress.text, '46 TO BEAT BEST');
    h.call('applyPermanentUpgrade', 'damage');
    assert.equal(progress.text, 'BEST BEATEN!');
    h.call('triggerGameOver');
    assert.equal(progress.visible, false);
});


test('un arrastre rapido que cruza los pinchos tambien causa la baja', () => {
    const h = harness();
    h.call('startGame');
    h.set('match.currentWave', 3);
    h.call('spawnSpikeStrip');
    const soldier = h.get('players.children.entries[0]');
    const strip = h.get('spikeStrip.shape');
    strip.y = soldier.y;
    strip.x = soldier.x + 100;
    h.call('moveSoldiers', 220);
    assert.equal(soldier.active, false);
    assert.equal(h.get('match.lives'), 3);
    assert.equal(h.get('match.gameOver'), true);
});


test('la formacion no ocupa mas de un tercio ni al perder soldados', () => {
    const h = harness();
    h.call('startGame');
    for (const count of [1, 8, 9, 16, 11, 2]) {
        h.set('match.soldierLimit', h.get('MAX_SOLDIERS')); // Capacidad desbloqueada para la prueba fisica.
        h.set('match.numSoldiers', count);
        h.call('updateSoldiersFormation');
        for (const movement of [-1000, 1000]) {
            h.call('moveSoldiers', movement);
            const soldiers = h.get('players').children.entries;
            const left = Math.min(...soldiers.map(s => s.x - s.width / 2));
            const right = Math.max(...soldiers.map(s => s.x + s.width / 2));
            assert.ok(right - left <= h.get('GAME_WIDTH') / 3);
            assert.ok(left >= 0 && right <= h.get('GAME_WIDTH'));
        }
    }
});

test('PO-28 recuerda el volumen y vuelve al sonido activado tras recargar', () => {
    const values = new Map();
    const localStorage = {
        getItem: key => values.get(key) ?? null,
        setItem: (key, value) => values.set(key, value)
    };
    const first = harness({ localStorage });
    first.get('menuVolumeText').emit('pointerdown');
    first.get('menuVolumeText').emit('pointerdown');
    assert.equal(first.get('menuVolumeText').text, 'FX: 25% [V]');
    first.set('match.soundEnabled', false);

    const reloaded = harness({ localStorage });
    assert.equal(reloaded.get('menuVolumeText').text, 'FX: 25% [V]');
    assert.equal(reloaded.get('match.soundEnabled'), true);
    reloaded.call('startGame');
    assert.equal(reloaded.get('volumeText').text, 'FX: 25% [V]');
    assert.equal(reloaded.get('match.soundEnabled'), true);
});

test('el control de volumen cambia la ganancia sin activar el sonido', () => {
    const values = [];
    const parameter = { setValueAtTime() {}, exponentialRampToValueAtTime() {} };
    class AudioContext {
        state = 'running';
        currentTime = 0;
        createOscillator() {
            return { frequency: parameter, connect() {}, start() {}, stop() {} };
        }
        createGain() { return { gain: { ...parameter, setValueAtTime: value => values.push(value) }, connect() {} }; }
    }
    const h = harness({ AudioContext });
    h.call('toggleSound');
    h.get('volumeText').emit('pointerdown');
    h.call('playSound', 'kill');
    assert.deepEqual(values, []);
    h.call('toggleSound');
    h.call('playSound', 'kill');
    h.get('volumeText').emit('pointerdown');
    h.call('playSound', 'kill');
    assert.deepEqual(values, [0.0275, 0.01375]);
});

test('PO-34 sonido activado por defecto y ajustes visibles solo en inicio o pausa', () => {
    const h = harness({ AudioContext: class { state = 'running'; resume() { return Promise.resolve(); } } });
    assert.equal(h.get('match.soundEnabled'), true);
    assert.equal(h.get('soundText.text'), 'Sound: ON (M)');
    assert.equal(h.get('menuMotionText.visible'), true);
    assert.equal(h.get('menuVolumeText.visible'), true);
    h.call('startGame');
    assert.equal(h.get('volumeText.visible'), false);
    assert.equal(h.get('motionText.visible'), false);
    h.call('togglePause');
    assert.equal(h.get('volumeText.visible'), true);
    assert.equal(h.get('motionText.visible'), true);
    h.get('volumeText').emit('pointerdown');
    h.get('motionText').emit('pointerdown');
    h.call('togglePause');
    assert.equal(h.get('volumeText.visible'), false);
    assert.equal(h.get('motionText.visible'), false);
    h.call('create');
    assert.equal(h.get('match.soundEnabled'), true);
    assert.equal(h.get('menuVolumeText.visible'), true);
});

test('el resumen compara la puntuacion final con el record anterior', () => {
    for (const [score, label] of [[35, '5 ABOVE PREVIOUS BEST'], [30, 'TIED BEST'], [20, '10 BELOW BEST']]) {
        const h = harness({ localStorage: { getItem: () => '30', setItem() {} } });
        h.set('match.score', score);
        h.call('triggerGameOver');
        assert.equal(h.get('recordDifferenceText').text, label);
    }
});


test('la animacion al moverse conserva dimensiones y se congela al pausar', () => {
    const h = harness();
    h.call('startGame');
    const soldier = h.get('players').children.entries[0];
    const dimensions = [soldier.width, soldier.height];
    h.call('moveSoldiers', 10);
    const alpha = soldier.alpha;
    assert.ok(alpha < 1);
    h.call('togglePause');
    h.call('update', 100);
    assert.equal(soldier.alpha, alpha);
    h.call('togglePause');
    h.call('update', 200);
    assert.ok(soldier.alpha > alpha);
    assert.deepEqual([soldier.width, soldier.height], dimensions);
});

test('PO-31 carretera y pasos avanzan sin mover cuerpos, respetan pausa, reducción y reinicio', () => {
    const h = harness();
    const road = h.get('roadTiles');
    h.call('update', 0, 100);
    assert.equal(h.get('roadOffset'), 0, 'menú inmóvil');
    h.call('startGame');
    const soldier = h.get('players').children.entries[0];
    const body = soldier.body;
    const bounds = [soldier.x, soldier.y, soldier.width, soldier.height];
    const phases = new Set();
    for (let tick = 0; tick < 80; tick++) {
        h.call('update', 0, 1000 / 60);
        phases.add(soldier.texture.key);
        assert.deepEqual([soldier.x, soldier.y, soldier.width, soldier.height], bounds);
        assert.equal(soldier.body, body);
        for (let index = 1; index < road.length; index++)
            assert.equal(road[index].y - road[index - 1].y, 128, 'suelo continuo al reciclar');
    }
    assert.equal(phases.size, 2, 'alterna pies sin entrada horizontal');
    assert.equal(h.get('roadOffset'), 32, 'reciclado periódico');
    h.call('togglePause');
    const paused = [road[1].y, soldier.texture.key];
    h.call('update', 0, 200);
    assert.deepEqual([road[1].y, soldier.texture.key], paused);
    h.call('togglePause');
    h.call('applyReducedMotion', true);
    h.call('update', 0, 100);
    assert.equal(road[1].y, paused[0]);
    assert.equal(soldier.texture.key, 'soldier');
    h.call('applyReducedMotion', false);
    h.call('update', 0, 1000 / 60);
    assert.notEqual(road[1].y, paused[0]);
    h.call('triggerGameOver');
    const stopped = [road[1].y, soldier.texture.key];
    h.call('update', 0, 100);
    assert.deepEqual([road[1].y, soldier.texture.key], stopped);
    h.call('resetGameState');
    assert.equal(h.get('roadOffset'), 0);
    assert.equal(road[1].y, 0);
});


test('el estado puro crea partidas independientes', () => {
    const config = {
        initialZombies: 7, initialZombieHealth: 1, initialSpawnInterval: 2000,
        baseFireRate: 250, startingLives: 3, shotSoundCooldown: 80
    };
    const first = createMatchState(config);
    const other = createMatchState(config);
    first.lives = 1;
    first.lastSpawn = 900;
    assert.equal(other.lives, 3);
    assert.equal(other.lastSpawn, 0);
    assert.deepEqual(other, createMatchState(config));
});


test('el reloj mantiene movimiento, disparos y apariciones a 30, 60 y 120 Hz', () => {
    const snapshots = [30, 60, 120].map(rate => {
        const h = harness();
        h.call('startGame');
        h.get('cursors').left.isDown = true;
        for (let frame = 0; frame < rate; frame++) h.call('update', frame * 1000 / rate, 1000 / rate);
        return {
            state: h.get('match.simulationTick'),
            x: h.get('players.children.entries[0].x'),
            bullets: h.get('bullets.children.entries.length'),
            spawns: h.get('match.zombiesSpawned'),
            lastSpawn: h.get('match.lastSpawn'),
            zombieY: h.get('zombies.children.entries[0].y')
        };
    });
    assert.equal(snapshots[0].state, 60);
    assert.deepEqual(snapshots[0], snapshots[1]);
    assert.deepEqual(snapshots[1], snapshots[2]);
});

test('pausar no consume fuego rapido ni genera acumulacion al reanudar', () => {
    const h = harness();
    h.call('startGame');
    h.call('activateRapidFire');
    for (let i = 0; i < 71; i++) h.call('update', i);
    const time = h.call('simulationTime');
    const nextShot = h.get('players.children.entries[0].nextShotAt');
    h.call('togglePause');
    h.call('update', 20000, 20000);
    assert.equal(h.call('simulationTime'), time);
    assert.equal(h.get('match.rapidFireActive'), true);
    h.call('togglePause');
    h.call('update', 20001);
    assert.ok(h.call('simulationTime') < time + 17);
    assert.equal(h.get('players.children.entries[0].nextShotAt'), nextShot);
    for (let i = 0; i < 228; i++) h.call('update', i);
    assert.equal(h.get('match.rapidFireActive'), false);
});


test('el aviso de carril aparece antes de los pinchos y se congela en pausa', () => {
    const h = harness();
    h.call('startGame');
    h.set('match.currentWave', 3);
    h.call('spawnSpikeStrip');
    const strip = h.get('spikeStrip');
    const y = strip.shape.y;
    assert.ok(strip.marker.visible && y + strip.shape.height / 2 < 0);
    h.call('togglePause');
    h.call('update', 1000, 1000);
    assert.equal(strip.shape.y, y);
    h.call('togglePause');
    strip.shape.y = -strip.shape.height / 2;
    h.call('updateSpikeStrip');
    assert.equal(strip.marker.visible, false);
    h.call('clearSpikeStrip');
    assert.equal(strip.marker.active, false);
});

test('una puerta con cero cambio se distingue al llenar la formacion', () => {
    const h = harness();
    h.call('startGame'); h.call('spawnSoldierPowerup');
    const gate = h.get('soldierPowerups[0]');
    gate.value = 1;
    h.call('updateGateDisplay', gate);
    assert.match(gate.text.text, /GET \+1/);
    h.set('match.soldierLimit', h.get('MAX_SOLDIERS')); // Capacidad desbloqueada para la prueba fisica.
    h.set('match.numSoldiers', h.get('MAX_SOLDIERS'));
    h.call('updateSoldierCountDisplay');
    assert.match(gate.text.text, /NO CHANGE/);
    assert.equal(gate.circle.fill, 0x435261);
    h.set('match.soldierLimit', h.get('MAX_SOLDIERS')); // Capacidad desbloqueada para la prueba fisica.
    h.set('match.numSoldiers', h.get('MAX_SOLDIERS') - 1);
    h.call('updateSoldierCountDisplay');
    assert.match(gate.text.text, /GET \+1/);
});

test('el resumen registra oleada, vidas perdidas y bajas por pinchos y reinicia el contador', () => {
    const h = harness();
    h.call('startGame');
    h.set('match.currentWave', 3);
    h.call('spawnSpikeStrip');
    const strip = h.get('spikeStrip').shape;
    const soldier = h.get('players.children.entries[0]');
    strip.x = soldier.x;
    strip.y = soldier.y;
    h.call('loseLife');
    h.call('applySpikeContact');
    assert.equal(h.get('finalStatsText').text, 'Wave: 3  |  Lives lost: 1  |  Recovered: 0\nSpike losses: 1');
    h.call('create');
    assert.equal(h.get('match.spikeLosses'), 0);
    assert.equal(h.get('finalStatsText').visible, false);
});


test('el movimiento reducido preserva reglas, indicadores y pausa sin sacudidas', () => {
    const h = harness({ matchMedia: () => ({ matches: true }) });
    h.call('startGame');
    assert.equal(h.get('motionText').text, 'Motion: system (reduced) [R]');
    const soldier = h.get('players.children.entries[0]');
    const x = soldier.x;
    h.call('moveSoldiers', 10);
    assert.equal(soldier.x, x + 10);
    assert.equal(soldier.alpha, 1);
    h.call('loseLife');
    assert.equal(h.get('livesText').text, 'Lives: 2');
    assert.equal(h.scene.cameras.main.shakes, 0);
    h.call('togglePause');
    assert.equal(h.scene.physics.paused, true);
    h.get('motionText').emit('pointerdown');
    h.get('motionText').emit('pointerdown');
    assert.equal(h.get('motionText').text, 'Motion: full [R]');
});


test('los tres perfiles conservan el tercio, la separacion y los bordes al moverse', () => {
    for (const [profile, width, spacing, rowGap] of [
        [undefined, 20, 21, 50], ['balanced', 18, 22, 46], ['compact', 16, 20, 42], ['wide', 20, 21, 50]
    ]) {
        const h = harness({}, profile);
        h.call('startGame');
        h.set('match.soldierLimit', h.get('MAX_SOLDIERS')); // Capacidad desbloqueada para la prueba fisica.
        h.set('match.numSoldiers', 16);
        h.call('updateSoldiersFormation');
        const soldiers = h.get('players.children.entries');
        assert.equal(soldiers[0].width, width);
        assert.equal(soldiers[1].x - soldiers[0].x, spacing);
        assert.equal(soldiers[8].y - soldiers[0].y, rowGap);
        for (const dx of [-2000, 2000]) {
            h.call('moveSoldiers', dx);
            const left = Math.min(...soldiers.map(s => s.x - s.width / 2));
            const right = Math.max(...soldiers.map(s => s.x + s.width / 2));
            assert.ok(left >= 0 && right <= h.get('GAME_WIDTH'));
            assert.ok(right - left <= h.get('MAX_FORMATION_WIDTH'));
        }
    }
});


test('una puerta que resta exactamente la formacion termina la partida al caer de frente', () => {
    const h = harness();
    h.call('startGame'); h.call('spawnSoldierPowerup');
    const gate = h.get('soldierPowerups[0]');
    const soldier = h.get('players.children.entries[0]');
    gate.circle.setPosition(soldier.x, soldier.y - soldier.height / 2 - gate.circle.height / 2 - 1);
    h.call('updateEntities');
    assert.equal(h.get('match.gameOver'), true);
    assert.equal(h.get('match.numSoldiers'), 0);
    assert.equal(h.get('soldierPowerups.length'), 0);
});

test('el ancho variable de las puertas afecta los disparos y el contacto', () => {
    for (const [wave, width, hit] of [[1, 56, false], [2, 72, true]]) {
        const h = harness();
        h.call('startGame');
        h.set('match.currentWave', wave);
        h.call('spawnSoldierPowerup');
        const gate = h.get('soldierPowerups[0]');
        assert.equal(gate.circle.width, width);
        assert.ok(gate.value < 0);
        const bullet = fakeBullet(h, gate.circle.x + 34, gate.circle.y);
        assert.equal(h.call('checkGateCollision', bullet, gate), hit);
        h.call('handleBulletCollisions');
        assert.equal(!bullet.active, hit);
    }
});

test('el ancho variable de los pinchos coincide con las bajas por contacto', () => {
    for (const [wave, width, hit] of [[3, 48, false], [4, 72, true], [8, 96, true]]) {
        const h = harness();
        h.call('startGame');
        h.set('match.currentWave', wave);
        h.call('spawnSpikeStrip');
        const soldier = h.get('players.children.entries[0]');
        const shape = h.get('spikeStrip.shape');
        assert.equal(shape.width, width);
        shape.setPosition(soldier.x + 36, soldier.y);
        h.call('applySpikeContact');
        assert.equal(!soldier.active, hit);
        assert.equal(h.get('match.gameOver'), hit);
    }
});

test('la tercera fila conserva cuerpos, cadencia y anchura hasta en los bordes', () => {
    const h = harness();
    h.call('startGame');
    const first = h.get('players.children.entries[0]');
    first.nextShotAt = 250;
    for (const [count, expectedRows] of [[16, [8, 8]], [17, [8, 8, 1]], [24, [8, 8, 8]]]) {
        h.set('match.soldierLimit', h.get('MAX_SOLDIERS')); // Capacidad desbloqueada para la prueba fisica.
        h.set('match.numSoldiers', count);
        h.call('updateSoldiersFormation');
        const allies = h.get('players.children.entries');
        const rows = new Map();
        for (const soldier of allies) rows.set(soldier.y, (rows.get(soldier.y) ?? 0) + 1);
        assert.deepEqual([...rows.values()], expectedRows);
        assert.equal(allies[0], first);
        assert.equal(first.nextShotAt, 250);
        for (const dx of [-1000, 1000]) {
            h.call('moveSoldiers', dx);
            const bounds = h.call('getFormationBounds', allies);
            assert.ok(bounds.left >= 0 && bounds.right <= h.get('GAME_WIDTH'));
            assert.ok(bounds.right - bounds.left <= h.get('MAX_FORMATION_WIDTH'));
            assert.equal(new Set(allies.map(soldier => soldier.y)).size, h.call('getFormationRows', count, h.get('match.edgeFormationStep')).length);
            assert.ok(allies.every(soldier => soldier.y + soldier.height / 2 <= h.get('GAME_HEIGHT')));
        }
    }
});

test('una alineacion favorable durante toda la caida deja pocos refuerzos', t => {
    for (const count of [1, 8, 17]) {
        const h = harness();
        h.set('match.soldierLimit', h.get('MAX_SOLDIERS')); // Capacidad desbloqueada para la prueba fisica.
        h.set('match.numSoldiers', count);
        h.call('updateSoldiersFormation');
        h.call('startGame'); h.call('spawnSoldierPowerup');
        h.set('match.lastSpawn', Infinity);
        const gate = h.get('soldierPowerups[0]');
        const xs = h.get('players.children.entries').map(soldier => soldier.x);
        const radius = (gate.circle.width + h.get('BULLET_WIDTH')) / 2;
        let best = { shooters: 0, x: xs[0] };
        for (const left of xs) {
            for (const right of xs) {
                const x = (left + right) / 2;
                const shooters = xs.filter(soldierX => Math.abs(x - soldierX) < radius).length;
                if (shooters > best.shooters) best = { shooters, x };
            }
        }
        gate.circle.x = best.x;
        for (let frame = 1; frame <= 400 && gate.circle.active; frame++) {
            for (const bullet of h.get('bullets.children.entries')) bullet.y += bullet.body.velocity.y / 60;
            h.call('update', frame * 1000 / 60);
        }
        t.diagnostic('Puerta enfocada desde el inicio, ' + count + ' soldados: ' + gate.value);
        assert.equal(gate.circle.active, false);
        assert.ok(gate.value >= 1 && gate.value <= (count === 1 ? 7 : 3));
    }
});


test('la siguiente entrada se avisa en el carril correcto y respeta la pausa', () => {
    const h = harness();
    h.call('startGame');
    h.call('advanceWave');
    h.set('match.waveObjects', h.get('match.waveObjects').filter(event => event.type !== 'medkit'));
    h.get('powerups').clear(true);
    h.call('updateEntryWarning', h.call('simulationTime'));
    const marker = h.get('entryMarker');
    const x = h.call('getNextZombieX');
    assert.equal(marker.visible, true);
    assert.equal(marker.x, x);
    h.call('togglePause');
    h.call('update', 2000, 2000);
    assert.equal(h.get('match.zombiesSpawned'), 0);
    assert.equal(marker.visible, true);
    h.call('togglePause');
    for (let tick = 0; tick < 40 && h.get('match.zombiesSpawned') === 0; tick++) h.call('update', 0);
    assert.equal(marker.visible, false);
    assert.equal(h.get('zombies.children.entries[0].x'), x);
});

test('la preferencia de movimiento se actualiza en vivo sin duplicar listeners ni anular el ajuste manual', () => {
    const listeners = new Set();
    const preference = {
        matches: false,
        addEventListener(type, listener) { listeners.add(listener); },
        removeEventListener(type, listener) { listeners.delete(listener); }
    };
    const updateSystem = matches => {
        preference.matches = matches;
        listeners.forEach(listener => listener({ matches }));
    };
    const h = harness({ matchMedia: () => preference });
    updateSystem(true);
    assert.equal(h.get('motionText').text, 'Motion: system (reduced) [R]');
    h.scene.events.emit('shutdown');
    assert.equal(listeners.size, 0);
    h.call('create');
    assert.equal(listeners.size, 1);
    h.get('motionText').emit('pointerdown');
    h.get('motionText').emit('pointerdown');
    updateSystem(false);
    updateSystem(true);
    assert.equal(h.get('motionText').text, 'Motion: full [R]');
    h.scene.events.emit('shutdown');
    h.call('create');
    assert.equal(h.get('motionText').text, 'Motion: full [R]');
    assert.equal(listeners.size, 1);
    h.get('motionText').emit('pointerdown');
    assert.equal(h.get('motionText').text, 'Motion: system (reduced) [R]');
    updateSystem(false);
    assert.equal(h.get('motionText').text, 'Motion: system (full) [R]');

});


test('la recolocacion no desplaza una fila a traves de una franja de pinchos', () => {
    const h = harness();
    h.call('startGame');
    h.set('match.soldierLimit', h.get('MAX_SOLDIERS')); // Capacidad desbloqueada para la prueba fisica.
    h.set('match.numSoldiers', 16);
    h.call('updateSoldiersFormation');
    const group = h.get('players.children.entries');
    const delta = group[0].width / 2 - group[0].x;
    group.forEach(soldier => { soldier.x += delta; });
    const firstRear = group[8];
    const before = firstRear.x;
    h.set('match.currentWave', 3);
    h.call('spawnSpikeStrip');
    const shape = h.get('spikeStrip.shape');
    shape.width = 2;
    shape.setPosition(before - firstRear.width / 2 - 3, firstRear.y);
    h.call('repositionFormationAtEdge', -1, true);
    assert.equal(h.get('match.formationEdge'), -1);
    assert.equal(firstRear.x, before);
    assert.equal(h.get('match.numSoldiers'), 16);
});

test('el indice conserva el primer zombi entre carriles y su prioridad sobre la puerta', () => {
    const h = harness();
    h.call('startGame'); h.call('spawnSoldierPowerup');
    const border = h.get('GAME_WIDTH') / h.get('ZOMBIE_SPAWN_LANES');
    const first = fakeZombie(h, 240);
    const second = fakeZombie(h, 240);
    first.x = border + 3;
    second.x = border - 4;
    for (let i = 0; i < 8; i++) {
        fakeZombie(h, 10).x = 450;
        fakeBullet(h, 450, 600);
    }
    const gate = h.get('soldierPowerups[0]');
    gate.circle.setPosition(border - 2, first.y);
    const value = gate.value;
    const shot = fakeBullet(h, border - 2, first.y);
    h.call('handleBulletCollisions');
    assert.equal(shot.active, false);
    assert.equal(first.active, false);
    assert.equal(second.health, 1);
    assert.equal(gate.value, value);
});

test('el indice reduce comprobaciones en una oleada densa con 16 soldados', t => {
    const h = harness();
    h.call('startGame');
    h.set('match.soldierLimit', h.get('MAX_SOLDIERS')); // Capacidad desbloqueada para la prueba fisica.
    h.set('match.numSoldiers', 16);
    h.call('updateSoldiersFormation');
    for (let i = 0; i < 60; i++) {
        fakeZombie(h, 80).x = 36 + (i % 5) * 104;
    }
    const soldiers = h.get('players.children.entries');
    for (let i = 0; i < 128; i++) fakeBullet(h, soldiers[i % soldiers.length].x, 450);
    const bruteForce = vm.runInContext(`(function () {
        for (const bullet of [...bullets.children.entries]) {
            for (const zombie of [...zombies.children.entries]) {
                if (zombie.active && checkCollision(bullet, zombie)) break;
            }
            soldierPowerups.find(gate => checkGateCollision(bullet, gate));
        }
    })`, h.sandbox);
    const check = h.sandbox.checkCollision;
    let checks = 0;
    h.sandbox.checkCollision = (bullet, zombie) => {
        checks++;
        return check(bullet, zombie);
    };
    bruteForce();
    const baseline = checks;
    checks = 0;
    h.call('handleBulletCollisions');
    const indexed = checks;
    assert.equal(baseline, 7680);
    assert.ok(indexed > 0 && indexed < baseline / 2);

    h.sandbox.checkCollision = check;
    const run = benchmark => {
        const start = performance.now();
        for (let frame = 0; frame < 50; frame++) benchmark();
        return performance.now() - start;
    };
    const optimized = () => h.call('handleBulletCollisions');
    run(bruteForce);
    run(optimized);
    const before = run(bruteForce);
    const after = run(optimized);
    t.diagnostic(`50 iteraciones: ${baseline} -> ${indexed} comprobaciones por iteracion; ${before.toFixed(1)} -> ${after.toFixed(1)} ms total`);
});


test('el aviso deja tiempo sin marcador incluso a la cadencia maxima', () => {
    const h = harness();
    h.call('startGame');
    h.set('match.currentWave', 19);
    h.set('match.spawnInterval', 500);
    h.call('handleZombieSpawning', 1);
    const lead = h.get('match.entryWarningLead');
    const due = h.get('match.lastSpawn');
    assert.equal(lead, 250);
    assert.equal(h.call('getEntryWarningLead', 800), 400);
    assert.equal(h.call('getEntryWarningLead', 2000), 550);
    h.call('updateEntryWarning', due - lead - 1);
    assert.equal(h.get('entryMarker.visible'), false);
    h.call('updateEntryWarning', due - lead);
    assert.equal(h.get('entryMarker.visible'), true);
    h.call('updateEntryWarning', due);
    assert.equal(h.get('entryMarker.visible'), false);
});


test('JG-88 cada zombi aparece aislado con el intervalo completo', () => {
    const h = harness();
    h.call('startGame');
    h.set('match.currentWave', 8);
    const positions = new Set();
    for (let i = 0; i < 5; i++) {
        const at = h.get('match.lastSpawn') + 1;
        h.call('handleZombieSpawning', at);
        const zombie = h.get('zombies.children.entries').at(-1);
        assert.equal(h.get('match.lastSpawn'), at + h.get('match.spawnInterval'));
        assert.equal(h.get('match.zombiesSpawned'), i + 1);
        positions.add(zombie.x);
        h.call('removeZombie', zombie);
    }
    assert.ok(positions.size > 1);
});

test('JG-88 un carril ocupado desvía al siguiente zombi individual', () => {
    const h = harness();
    h.call('startGame');
    h.set('match.currentWave', 8);
    h.call('spawnZombie', 'tough', 52);
    const slow = h.get('zombies.children.entries[0]');
    slow.y = -20;
    h.call('handleZombieSpawning', 1);
    assert.equal(h.get('match.zombiesSpawned'), 1);
    assert.equal(h.get('zombies.children.entries.length'), 2);
    assert.notEqual(h.get('zombies.children.entries[1].x'), slow.x);
});

test('una puerta y una mejora respetan la trayectoria prevista de otros objetos', () => {
    const h = harness();
    h.call('startGame'); h.call('spawnSoldierPowerup');
    const gate = h.get('soldierPowerups[0]').circle;
    gate.y = 150;
    assert.equal(h.call('spawnPowerup', gate.x, 35), false);
    assert.equal(h.call('spawnPowerup', gate.x + 104, 35), true);
    h.set('match.currentWave', 4);
    h.call('spawnSpikeStrip');
    h.call('spawnBarricade');
    const traffic = h.call('getDescendingTraffic');
    for (let i = 0; i < traffic.length; i++) {
        assert.equal(h.call('canEnterTraffic', traffic[i], traffic.slice(i + 1)), true);
    }
});

test('la barricada quita solo soldados tocados y termina la partida si cae el ultimo', () => {
    const h = harness();
    h.call('startGame');
    h.set('match.currentWave', 4);
    h.set('match.numSoldiers', 2);
    h.call('updateSoldiersFormation');
    h.call('spawnBarricade');
    const barrier = h.get('barricade');
    barrier.shape.width = 8;
    for (const soldier of [...h.get('players.children.entries')]) {
        barrier.shape.setPosition(soldier.x, soldier.y);
        h.call('applyBarricadeContact');
        assert.equal(soldier.active, false);
    }
    assert.equal(h.get('match.barricadeLosses'), 2);
    assert.equal(h.get('match.spikeLosses'), 0);
    assert.equal(h.get('match.lives'), 3);
    assert.equal(h.get('match.gameOver'), true);
});


test('PO-35 el primero avisa dos segundos y los siguientes al entrar juntos', () => {
    for (const wave of [5, 15, 25]) {
        const h = harness();
        h.call('startGame');
        h.set('match.currentWave', wave - 1);
        h.set('match.lastSpawn', 0);
        h.call('advanceWave');
        assert.equal(h.get('match.lastSpawn') - h.call('simulationTime'), 2000);
        assert.equal(h.get('match.entryWarningLead'), 2000);
        const count = h.get('match.zombiesPerWave');
        for (let i = 0; i < count; i++) {
            const due = h.get('match.lastSpawn');
            const lead = i === 0 ? 2000 : 1100;
            h.call('updateEntryWarning', due - lead);
            assert.equal(h.get('entryMarker.visible'), true);
            assert.equal(h.get('entryMarker.text'), 'BOSS INCOMING');
            h.call('handleZombieSpawning', due - 1);
            assert.equal(h.get('match.zombiesSpawned'), i);
            h.call('handleZombieSpawning', due + 1);
            assert.equal(h.get('match.zombiesSpawned'), i + 1);
            if (i + 1 < count) {
                assert.equal(h.get('match.lastSpawn') - due, 1101);
                assert.equal(h.get('match.entryWarningLead'), 1100);
            }
        }
        h.call('updateEntryWarning', h.get('match.lastSpawn') - 1);
        assert.equal(h.get('entryMarker.visible'), false);
        h.set('match.lastSpawn', 0);
        h.call('advanceWave');
        assert.equal(h.get('match.entryWarningLead'), 550);
        h.call('resetGameState');
        assert.equal(h.get('match.entryWarningLead'), 0);
    }
});

test('el aviso del jefe es distinto y permanece visible durante la pausa', () => {
    const h = harness({ matchMedia: () => ({ matches: true }) });
    h.call('startGame');
    h.set('match.currentWave', 4);
    h.call('advanceWave');
    const marker = h.get('entryMarker');
    assert.equal(marker.text, 'BOSS INCOMING');
    assert.equal(marker.backgroundColor, '#5b3d16');
    assert.equal(marker.visible, true);
    const time = h.call('simulationTime');
    const due = h.get('match.lastSpawn');
    h.call('togglePause');
    h.call('update', 1500, 1500);
    assert.equal(marker.text, 'BOSS INCOMING');
    assert.equal(marker.visible, true);
    assert.equal(h.call('simulationTime'), time);
    assert.equal(h.get('match.lastSpawn'), due);
    h.call('togglePause');
    // Salto artificial de oleada: consumir el plazo pendiente del jefe.
    h.set('match.lastSpawn', h.call('simulationTime'));
    h.call('advanceWave');
    assert.equal(marker.text, 'ZOMBIES');
});

test('JG-88 las variantes tempranas aparecen de una en una', () => {
    const h = harness();
    for (const wave of [1, 2, 3, 4, 5, 6]) {
        h.set('match.currentWave', wave);
        const types = Array.from({ length: wave === 5 ? 1 : 7 + (wave - 1) * 3 }, (_, index) => {
            h.set('match.zombiesSpawned', index);
            return h.call('getZombieGroup').type;
        });
        if (wave < 4) assert.ok(types.every(type => type === 'normal'));
        if (wave === 4) {
            assert.equal(types.filter(type => type === 'fast').length, 4);
            assert.ok(!types.includes('tough'));
        }
        if (wave === 5) assert.deepEqual(types, ['boss']);
        if (wave === 6) assert.ok(types.includes('fast') && types.includes('tough'));
        if (wave === 4 || wave === 6) {
            assert.ok(types.every((type, index) => type === 'normal' || index === 0 || types[index - 1] === 'normal'));
        }
    }
});

test('daño y cadencia permanentes comparten el 90% de las mejoras', () => {
    const h = harness();
    const { DAMAGE, SPEED, RAPID_FIRE } = h.get('PICKUP_TYPES');
    const counts = Array(3).fill(0);
    for (let i = 0; i < 100; i++) counts[h.call('pickPowerupType', (i + 0.5) / 100)]++;
    assert.deepEqual([counts[DAMAGE], counts[SPEED], counts[RAPID_FIRE]], [45, 45, 10]);
});

test('JG-88 los carriles no se reservan ni aparecen parejas', () => {
    const h = harness();
    h.call('startGame');
    h.set('match.currentWave', h.get('PAIRED_ZOMBIE_FIRST_WAVE'));
    const lane = h.call('getConcentratedZombieLane');
    assert.equal(lane, null);
    const expected = h.call('getNextZombieX');
    h.call('handleZombieSpawning', h.get('match.lastSpawn') + 1);
    assert.equal(h.get('zombies.children.entries.length'), 1);
    assert.equal(h.get('zombies.children.entries[0].x'), expected);
});

test('JG-64 romper el tronco libera la mejora y el zombi sin duplicar el impacto', () => {
    const h = harness(); h.call('startGame'); h.call('clearSoldierPowerups');
    h.set('match.currentWave', 6); h.set('match.lastSpawn', Infinity);
    h.call('spawnBarricade', 2);
    const log = h.get('barricade'); log.shape.y = 350;
    assert.ok(h.call('spawnPowerup', log.shape.x, 315, h.get('PICKUP_TYPES.DAMAGE')));
    const zombie = fakeZombie(h, 270); zombie.x = log.shape.x;
    zombie.speedMultiplier = 1.65;
    const pickup = h.get('powerups.children.entries[0]');
    for (let i = 0; i < 20; i++) h.call('updateEntities');
    assert.ok(pickup.y + pickup.height / 2 < log.shape.y - log.shape.height / 2);
    assert.ok(zombie.y + zombie.height / 2 < pickup.y - pickup.height / 2);
    const before = pickup.y;
    const bullet = fakeBullet(h, log.shape.x, log.shape.y, log.health);
    h.call('handleBulletCollisions');
    assert.equal(bullet.active, false); assert.equal(h.get('barricade'), null);
    h.call('updateEntities');
    assert.equal(pickup.y - before, h.get('POWERUP_FALL_SPEED'));
    h.call('collectPowerup', h.get('players.children.entries[0]'), pickup);
    assert.equal(h.get('match.bulletDamage'), 2);
    assert.equal(pickup.active, false);
});

test('JG-66 una explosión que termina la oleada avanza una sola vez tras todas las bajas', () => {
    const h = harness(); h.call('startGame');
    // El caso aísla las bajas tras una oferta ya visible (espera cubierta en JG-87).
    h.get('match.waveObjects').filter(e => e.guaranteed).forEach(e => { e.seen = true; }); h.call('clearSoldierPowerups');
    h.set('match.currentWave', 6); h.set('match.zombiesSpawned', 2); h.set('match.zombiesPerWave', 2);
    h.call('spawnBarricade', 2); h.get('barricade').shape.y = 350;
    h.call('spawnBarrel');
    const barrel = h.get('barrel');
    for (const dy of [-40, 40]) {
        const z = fakeZombie(h, barrel.shape.y + dy);
        z.x = barrel.shape.x; z.health = 1;
    }
    const bullet = fakeBullet(h, barrel.shape.x, barrel.shape.y, 2);
    h.call('hitBarrel', bullet);
    assert.equal(h.get('match.currentWave'), 7);
    assert.equal(h.get('match.zombiesInWave'), 0);
    assert.equal(h.get('match.score'), 25);
    assert.equal(h.get('barrel'), null);
});

test('JG-116 cada obstáculo destruido puntúa una vez; salir de pantalla no puntúa', () => {
    for (const [kind, points] of Object.entries({ cone: 2, tire: 3, log: 8, car: 12 })) {
        const h = harness(); h.call('startGame'); h.call('clearSoldierPowerups');
        h.set('match.currentWave', 12);
        h.call('spawnBarricade', 2, kind);
        const obstacle = h.get('barricade');
        assert.ok(obstacle, kind + ' debe aparecer');
        h.call('hitBarricade', fakeBullet(h, obstacle.shape.x, obstacle.shape.y, obstacle.health));
        assert.equal(h.get('barricade'), null);
        assert.equal(h.get('match.score'), points, kind);
        assert.equal(h.get('scoreText').text, 'Score: ' + points);
        h.call('damageBarricade', 99);
        assert.equal(h.get('match.score'), points, kind + ' no se duplica');
        const offscreen = harness(); offscreen.call('startGame');
        offscreen.set('match.currentWave', 12);
        offscreen.call('spawnBarricade', 2, kind);
        assert.ok(offscreen.get('barricade'), kind + ' debe aparecer para salir');
        offscreen.get('barricade').shape.y = 900;
        offscreen.call('updateBarricade');
        assert.equal(offscreen.get('barricade'), null);
        assert.equal(offscreen.get('match.score'), 0, kind + ' fuera de pantalla');
    }
});

test('JG-116 el barril da puntos una vez y su explosión suma el tronco destruido', () => {
    const h = harness(); h.call('startGame'); h.call('clearSoldierPowerups');
    h.set('match.currentWave', 12);
    h.call('spawnBarricade', 2, 'log');
    h.get('barricade').health = 8;
    h.call('spawnBarrel');
    const barrel = h.get('barrel');
    assert.ok(barrel);
    h.call('hitBarrel', fakeBullet(h, barrel.shape.x, barrel.shape.y, barrel.health));
    assert.equal(h.get('barrel'), null);
    assert.equal(h.get('barricade'), null);
    assert.equal(h.get('match.score'), 13);
    assert.equal(h.get('scoreText').text, 'Score: 13');
    h.call('hitBarrel', fakeBullet(h, barrel.shape.x, barrel.shape.y, 3));
    h.call('damageBarricade', 30);
    assert.equal(h.get('match.score'), 13);
    h.call('triggerGameOver');
    assert.equal(h.get('scoreText').text, 'Final Score: 13');
});



test('JG-85 respeta encuentros pendientes, carriles bloqueados y objetos activos', () => {
    const h = harness(); h.call('startGame'); h.call('clearSoldierPowerups');
    h.set('match.currentWave', 12);
    h.set('match.waveObjects', [{ type: 'barricade', due: 3000, progress: 0.8, done: false }]);
    h.call('updateLightObstacles', 2000);
    assert.equal(h.get('barricade'), null);
    h.set('match.waveObjects', []);
    const findLane = h.sandbox.findTrafficLane;
    h.sandbox.findTrafficLane = () => null;
    h.call('updateLightObstacles', 3000);
    assert.equal(h.get('barricade'), null);
    assert.equal(h.get('lightObstacleIndex'), 0);
    assert.equal(h.get('nextLightObstacleAt'), 3150);
    h.sandbox.findTrafficLane = findLane;
    h.call('updateLightObstacles', 3150);
    assert.equal(h.get('barricade.kind'), 'cone');
    h.call('clearBarricade');
    h.call('spawnBarricade', 1, 'car');
    const car = h.get('barricade');
    h.call('updateLightObstacles', 50000);
    assert.equal(h.get('barricade'), car);
    h.call('clearBarricade'); h.set('match.gameOver', true);
    h.call('updateLightObstacles', 50001);
    assert.equal(h.get('barricade'), null);
});

test('JG-76 jefes exclusivos cada cinco oleadas, simultáneos y reproducibles', () => {
    const h = harness(); h.call('startGame'); h.call('clearSoldierPowerups');
    for (const wave of [5, 10, 15, 20, 25, 50]) {
        h.set('match.currentWave', wave - 1);
        h.call('advanceWave');
        const count = Math.min(3, 1 + Math.floor((wave - 5) / 10));
        assert.equal(h.get('match.zombiesPerWave'), count);
        assert.ok(h.get('match.waveObjects').every(event => ['medkit', 'medic'].includes(event.type)));
        const seed = wave * 119;
        h.set('match.encounterRandomState', seed);
        h.call('planWaveObjects');
        const plan = JSON.stringify(h.get('match.zombiePlan'));
        h.set('match.encounterRandomState', seed);
        h.call('planWaveObjects');
        assert.equal(JSON.stringify(h.get('match.zombiePlan')), plan);
        assert.ok(h.get('match.zombiePlan').every(e => e.type === 'boss'));
        if (wave === 5) assert.ok(h.get('match.zombiePlan').every(e => e.style === 'brute'));
        h.get('entryMarker').setVisible(false);
        for (let i = 0; i < count; i++) h.call('handleZombieSpawning', h.get('match.lastSpawn') + 1);
        assert.equal(h.get('zombies.children.entries').length, count);
        assert.equal(new Set(h.get('zombies.children.entries').map(z => z.x)).size, count);
        for (let tick = 0; tick < 30; tick++) h.call('updateEntities');
        const positions = h.get('zombies.children.entries').map(z => z.x).sort((a, b) => a - b);
        assert.ok(positions.every((x, i) => !i || x - positions[i - 1] >=
            h.get('ZOMBIE_TYPES.boss.width') + h.get('TRAFFIC_GAP') - 0.001));
        for (const zombie of [...h.get('zombies.children.entries')]) h.call('removeZombie', zombie);
    }
    h.set('match.currentWave', 11);
    assert.equal(h.call('isBossWave'), false);
});

test('JG-76 proyectil de jefe respeta pausa y reinicio', () => {
    const h = harness(); h.call('startGame');
    h.set('match.currentWave', 15); h.set('match.zombiesPerWave', 2);
    h.set('match.zombiePlan', [{ style: 'spitter', direction: 1 }]);
    h.call('spawnZombie', 'boss', 130);
    const boss = h.get('zombies.children.entries[0]'); boss.y = 150;
    boss.nextShotAt = 0;
    h.call('moveBoss', boss);
    assert.equal(h.get('bossShots.length'), 1);
    const y = h.get('bossShots[0].y');
    h.set('match.pausedAt', 10);
    h.call('update', 0, 200);
    assert.equal(h.get('bossShots[0].y'), y);
    h.set('match.pausedAt', null);
    h.call('updateBossShots');
    assert.ok(h.get('bossShots[0].y') > y);
    h.set('match.numSoldiers', 2);
    h.call('updateSoldiersFormation');
    const soldier = h.get('players.children.entries[0]');
    h.get('bossShots[0]').x = soldier.x;
    h.get('bossShots[0]').y = soldier.y - 2;
    h.call('updateBossShots');
    assert.equal(h.get('match.numSoldiers'), 1);
    assert.equal(h.get('match.gameOver'), false);
    h.call('resetGameState');
    assert.equal(h.get('bossShots.length'), 0);
});


test('JG-78 puente recibe balas, abre, avisa, cierra y reserva las entradas', () => {
    const h = harness();
    h.call('spawnRoadSection', 'bridge', 2);
    h.set('roadSection.y', 350);
    const entry = { x: 260, y: 350, width: 25, height: 25, speed: 3 };
    assert.equal(h.call('roadBlocksEntry', entry), true);
    assert.equal(h.call('roadBlocksSweep', entry), true);
    assert.equal(h.call('roadBlocksSweep', { ...entry, x: 52 }), false);
    for (let hit = 0; hit < h.get('roadSection.bridgeMaxHealth'); hit++) {
        h.call('shootBulletFrom', h.get('players.children.entries[0]'));
        h.get('bullets.children.entries.at(-1)').setPosition(260, 540);
        h.call('handleBulletCollisions');
        assert.equal(h.get('bullets.children.entries.length'), 0);
    }
    assert.equal(h.get('roadSection.bridgeState'), 'open');
    assert.equal(h.call('roadBlocksSweep', entry), false);
    assert.equal(h.call('roadBlocksEntry', entry), true);
    h.set('match.simulationTick', h.get('(BRIDGE_OPEN_MS - BRIDGE_WARNING_MS) / SIMULATION_STEP_MS'));
    h.call('updateRoadSection', h.call('simulationTime'));
    assert.match(h.get('roadSection.marker.text'), /CLOSING!/);
    h.set('match.simulationTick', h.get('BRIDGE_OPEN_MS / SIMULATION_STEP_MS'));
    h.call('updateRoadSection', h.call('simulationTime'));
    assert.equal(h.get('roadSection.bridgeState'), 'closed');
    assert.equal(h.call('roadBlocksSweep', entry), true);
    assert.equal(h.call('getBridgeTarget'), null);
    h.call('resetGameState');
    assert.equal(h.get('roadSection'), null);
});

test('JG-111 disparar mientras está abierto renueva el plazo repetidamente y el puente cierra si se deja de disparar', () => {
    const h = harness();
    h.call('spawnRoadSection', 'bridge', 2);
    h.set('roadSection.y', 350);
    const shootMechanism = () => {
        const target = h.call('getBridgeTarget');
        assert.ok(target);
        h.call('shootBulletFrom', h.get('players.children.entries[0]'));
        h.get('bullets.children.entries.at(-1)').setPosition(target.x, target.y);
        h.call('handleBulletCollisions');
        assert.equal(h.get('bullets.children.entries.length'), 0);
    };
    for (let shot = 0; shot < h.get('roadSection.bridgeMaxHealth'); shot++) shootMechanism();
    assert.equal(h.get('roadSection.bridgeState'), 'open');
    const target = h.call('getBridgeTarget');
    assert.equal(target.width, h.get('BRIDGE_RENEW_TARGET_WIDTH'));
    assert.equal(target.y, h.get('roadSection.y - roadSection.height / 2 + BRIDGE_TARGET_HEIGHT / 2'));
    assert.ok(target.x > h.get('(roadSection.left + roadSection.right) / 2'));
    assert.equal(h.call('roadBlocksSweep', { x: target.x, y: target.y,
        width: 25, height: 37 }), false, 'el interruptor no bloquea a los soldados');
    const freeShot = fakeBullet(h, h.get('(roadSection.left + roadSection.right) / 2'), target.y);
    h.call('handleBulletCollisions');
    assert.equal(freeShot.active, true, 'el interruptor lateral deja libres las balas del centro');
    freeShot.destroy();
    const initialDeadline = h.get('roadSection.bridgeClosesAt');
    shootMechanism();
    assert.equal(h.get('roadSection.bridgeClosesAt'), initialDeadline,
        'no se acumula tiempo por encima de los 4 segundos iniciales');
    h.set('match.simulationTick', h.get('SIMULATION_HZ / 10'));
    shootMechanism();
    assert.equal(h.get('roadSection.bridgeClosesAt'), initialDeadline + 100,
        'con 3,9 s restantes solo caben 0,1 s adicionales');
    h.set('match.simulationTick', h.get('SIMULATION_HZ'));
    const uncappedDeadline = h.get('roadSection.bridgeClosesAt');
    shootMechanism();
    assert.equal(h.get('roadSection.bridgeClosesAt'), uncappedDeadline + h.get('BRIDGE_HIT_EXTENSION_MS'));
    assert.ok(h.get('roadSection.bridgeClosesAt') - h.call('simulationTime') < h.get('BRIDGE_OPEN_MS'));
    for (let renewal = 0; renewal < 2; renewal++) {
        const deadline = h.get('roadSection.bridgeClosesAt');
        h.set('match.simulationTick', (deadline - h.get('BRIDGE_WARNING_MS')) /
            h.get('SIMULATION_STEP_MS'));
        h.call('updateRoadSection', h.call('simulationTime'));
        assert.match(h.get('roadSection.marker.text'), /CLOSING!/);
        shootMechanism();
        assert.equal(h.get('roadSection.bridgeClosesAt'), deadline + h.get('BRIDGE_HIT_EXTENSION_MS'));
        assert.ok(h.get('roadSection.bridgeClosesAt') - h.call('simulationTime') <= h.get('BRIDGE_OPEN_MS'));
        assert.ok(h.get('roadSection.bridgeClosesAt') > deadline);
        assert.match(h.get('roadSection.marker.text'), /BRIDGE OPEN/);
        assert.equal(h.get('roadSection.bridgeState'), 'open');
        assert.equal(h.call('roadBlocksEntry', { x: 260, y: 350, width: 25, height: 25, speed: 3 }), true);
    }
    const deadline = h.get('roadSection.bridgeClosesAt');
    h.set('match.pausedAt', h.call('simulationTime'));
    h.call('update', 0, 1000);
    assert.equal(h.get('roadSection.bridgeClosesAt'), deadline);
    assert.ok(h.call('simulationTime') < deadline);
    h.set('match.pausedAt', null);
    h.set('match.simulationTick', deadline / h.get('SIMULATION_STEP_MS'));
    h.call('updateRoadSection', h.call('simulationTime'));
    assert.equal(h.get('roadSection.bridgeState'), 'closed');
    assert.equal(h.call('getBridgeTarget'), null);
    h.call('resetGameState');
    assert.equal(h.get('roadSection'), null);
});

test('JG-111 cada puente real exige un impacto más y el cierre llega mientras sigue visible', () => {
    const h = harness();
    assert.ok(h.get('BRIDGE_OPEN_MS') <
        (h.get('GAME_HEIGHT') + h.get('ROAD_SECTION_HEIGHT / 2')) /
        h.get('SOLDIER_POWERUP_SPEED') * h.get('SIMULATION_STEP_MS'));
    assert.equal(h.get('match.bridgesSpawned'), 0);
    for (let index = 0; index < 3; index++) {
        assert.equal(h.call('spawnRoadSection', 'bridge', 2), true);
        assert.equal(h.get('roadSection.bridgeMaxHealth'), 5 + index);
        assert.equal(h.get('roadSection.bridgeHealth'), 5 + index);
        assert.match(h.get('roadSection.marker.text'), new RegExp(`${5 + index}/${5 + index}`));
        assert.equal(h.call('spawnRoadSection', 'bridge', 2), false);
        assert.equal(h.get('match.bridgesSpawned'), index + 1);
        h.call('clearRoadSection');
        h.call('spawnRoadSection', 'cut', 2);
        assert.equal(h.get('match.bridgesSpawned'), index + 1);
        h.call('clearRoadSection');
    }
    h.call('resetGameState');
    assert.equal(h.get('match.bridgesSpawned'), 0);
    h.call('spawnRoadSection', 'bridge', 2);
    assert.equal(h.get('roadSection.bridgeMaxHealth'), 5);
});

test('JG-111 escenario jugable desplaza el puente continuamente con controles y repetición', () => {
    const source = fs.readFileSync(path.join(__dirname, 'review-cases-recent.js'), 'utf8');
    const menu = fs.readFileSync(path.join(__dirname, 'review-regressions.html'), 'utf8');
    const h = harness(); h.call('startGame');
    const next = {};
    const replay = { hidden: true, after(button) { assert.equal(button, next); } };
    h.sandbox.document.getElementById = () => replay;
    h.sandbox.document.createElement = () => next;
    h.sandbox.location = { search: '', href: 'http://localhost/tests/review-regressions.html#JG-111' };
    h.get('game').loop = { wake() {} };
    vm.runInContext(source.slice(0, source.indexOf("    'JG-76'(scene)")) + '};', h.sandbox);
    h.get('cases')['JG-111'](h.scene);
    assert.match(menu, /href="#JG-111"/);
    assert.equal(h.get('roadSection.kind'), 'bridge');
    assert.equal(h.get('match.lastSpawn'), Infinity);
    assert.equal(replay.hidden, false);
    assert.equal(typeof replay.onclick, 'function');
    assert.equal(h.get('match.gameOver'), false);
    assert.equal(h.get('roadSection.y'), 0);
    assert.equal(h.call('getBridgeTarget').y, 190);
    assert.equal(h.get('roadSection.marker.visible'), true);
    assert.ok(h.get('roadSection.marker.y') > h.call('getBridgeTarget').y +
        h.get('BRIDGE_TARGET_HEIGHT / 2'));
    assert.match(h.get('roadSection.marker.text'), /SHOOT BRIDGE: 5\/5/);
    const firstHit = fakeBullet(h, h.call('getBridgeTarget').x, h.call('getBridgeTarget').y);
    h.call('handleBulletCollisions');
    assert.equal(firstHit.active, false);
    assert.match(h.get('roadSection.marker.text'), /SHOOT BRIDGE: 4\/5/);
    assert.equal(next.textContent, 'Siguiente puente');
    for (const health of [6, 7]) {
        next.onclick();
        assert.equal(h.get('roadSection.bridgeHealth'), health);
        assert.equal(h.get('roadSection.y'), 0);
        assert.match(h.get('roadSection.marker.text'), new RegExp(`${health}/${health}`));
    }
    h.set('roadSection.bridgeState', 'open');
    h.set('roadSection.bridgeHealth', 0);
    h.set('roadSection.bridgeClosesAt', h.get('BRIDGE_OPEN_MS'));
    const startY = h.get('roadSection.y');
    for (let frame = 0; frame < 10; frame++) h.call('updateRoadSection', h.call('simulationTime'));
    assert.equal(h.get('roadSection.y'), startY + 10 * h.get('SOLDIER_POWERUP_SPEED'));
    assert.equal(h.call('getBridgeTarget').y,
        h.get('roadSection.y - roadSection.height / 2 + BRIDGE_TARGET_HEIGHT / 2'));
    assert.equal(h.get('match.gameOver'), false);
});


test('JG-88 ignora señuelos heredados de planes anteriores', () => {
    const h = harness(); h.call('startGame');
    const event = { type: 'decoy', card: 'decoy', lane: 1, due: 0,
        retryAt: 0, done: false };
    h.set('match.waveObjects', [event]);
    h.call('updateWaveObjects', 100);
    assert.equal(event.done, true);
    assert.equal(event.cancelled, true);
    assert.equal(h.get('decoy'), null);
    assert.equal(h.get('match.decoyLane'), null);
    for (let seed = 1; seed <= 200; seed++) {
        h.set('match.encounterRandomState', seed);
        h.set('match.currentWave', 12);
        h.call('planWaveObjects');
        assert.ok(h.get('match.waveObjects').every(item => item.type !== 'decoy'));
    }
});

test('JG-87 200 semillas: caja planificada y visible en rondas tempranas, medias y largas; jefes sin caja', () => {
    const h = harness(); h.call('startGame'); h.call('clearSoldierPowerups');
    for (let seed = 1; seed <= 200; seed++) for (const wave of [1, 3, 12, 49, 99, 5, 15]) {
        h.get('powerups').clear(true);
        h.call('clearBarricade'); h.call('clearRoadSection'); h.call('clearSpikeStrip');
        h.call('clearSoldierPowerups');
        h.set('match.currentWave', wave);
        h.set('match.zombiesPerWave', 7 + (wave - 1) * 3);
        h.set('match.spawnInterval', Math.max(500, 2000 - (wave - 1) * 100));
        h.set('match.encounterRandomState', seed); h.call('planWaveObjects');
        const event = h.get('match.waveObjects').find(e => e.guaranteed);
        assert.ok(h.get('match.waveObjects').every(e => e.type !== 'upgrade' &&
            e.card !== 'decoy_supply'), 'ninguna semilla añade una mejora suelta');
        if (wave % 5 === 0) { assert.equal(event, undefined); continue; }
        assert.ok(event && !event.done && !event.expires);
        assert.equal(h.get('match.waveObjects').filter(e => e.guaranteed).length, 1);
        const signature = [event.lane, event.due, event.pickupType];
        h.set('match.encounterRandomState', seed); h.call('planWaveObjects');
        const repeat = h.get('match.waveObjects').find(e => e.guaranteed);
        assert.deepEqual([repeat.lane, repeat.due, repeat.pickupType], signature);
        assert.notEqual(repeat.lane, h.call('getConcentratedZombieLane'));
        h.set('match.waveObjects', [repeat]); // Verifica la caja sin interferencia del botiquín independiente.
        h.call('updateWaveObjects', repeat.due - 1); assert.equal(repeat.done, false);
        h.call('updateWaveObjects', repeat.due);
        assert.equal(repeat.done, true);
        assert.equal(repeat.entity.texture.key, 'supply-crate');
        assert.equal(repeat.entity.powerupType, null);
        assert.ok(h.get('powerups.children.entries').every(pickup => pickup.sealed ||
            pickup.powerupType === h.get('PICKUP_TYPES.MEDKIT')));
        for (let step = 0; step < 30; step++) h.call('updateEntities');
        h.call('recordVisibleEncounters');
        assert.equal(repeat.seen, true);
    }
});

test('JG-87 respeta tráfico y terreno, espera una ronda rápida y no sustituye la caja por otras mejoras', () => {
    for (const kind of ['tunnel', 'cut', 'bridge']) {
        const h = harness(); h.call('startGame'); h.call('clearSoldierPowerups');
        h.set('match.currentWave', 4); h.call('planWaveObjects');
        const event = h.get('match.waveObjects').find(e => e.guaranteed);
        h.set('match.waveObjects', [event]);
        event.lane = kind === 'tunnel' ? 0 : 2;
        h.call('spawnRoadSection', kind, kind === 'tunnel' ? 1 : 2, 3);
        h.set('match.powerupSpawnedThisWave', true);
        h.call('createPickup', 468, 250, h.get('PICKUP_TYPES.PIERCING'));
        h.set('match.zombiesSpawned', h.get('match.zombiesPerWave'));
        h.set('match.zombiesInWave', 0);
        h.call('checkWaveComplete'); assert.equal(h.get('match.currentWave'), 4);
        h.call('updateWaveObjects', event.due + 12000);
        assert.equal(event.done, false); assert.equal(event.cancelled, undefined);
        h.call('clearRoadSection');
        h.call('createPickup', h.call('getLaneCenter', event.lane), -25, 1);
        h.call('updateWaveObjects', event.retryAt); assert.equal(event.done, false);
        h.get('powerups.children.entries').at(-1).destroy();
        h.call('updateWaveObjects', event.retryAt);
        assert.equal(event.done, true);
        h.call('checkWaveComplete'); assert.equal(h.get('match.currentWave'), 4);
        for (let step = 0; step < 30; step++) h.call('updateEntities');
        h.call('recordVisibleEncounters'); h.call('checkWaveComplete');
        assert.equal(h.get('match.currentWave'), 5);
        assert.equal(h.get('powerups.children.entries').some(p => p.guaranteedSupply), false);
        assert.equal(h.get('match.waveObjects').some(e => e.guaranteed), false);
    }
});

test('JG-87 caja oculta, impacto único, recogida habitual, salida sin abrir y reinicio', () => {
    for (const type of [0, 1, 2]) {
        const h = harness(); h.call('startGame'); h.call('clearSoldierPowerups');
        h.set('match.waveObjects', []); h.call('createPickup', 260, 250, type, true);
        const crate = h.get('powerups.children.entries[0]');
        const before = [h.get('match.bulletDamage'), h.get('match.permanentFireRateBonus'), h.get('match.rapidFireUntil')];
        h.call('collectPowerup', null, crate); assert.equal(crate.active, true);
        assert.deepEqual([h.get('match.bulletDamage'), h.get('match.permanentFireRateBonus'), h.get('match.rapidFireUntil')], before);
        h.call('shootBulletFrom', h.get('players.children.entries[0]'));
        const bullet = h.get('bullets.children.entries').at(-1); bullet.x = crate.x; bullet.y = crate.y;
        h.call('handleBulletCollisions');
        assert.equal(crate.sealed, false); assert.equal(crate.powerupType, type);
        assert.equal(crate.texture.key, 'powerup-' + type); assert.equal(bullet.active, false);
        h.call('revealSupplyCrate', bullet, crate); assert.equal(h.get('powerups.children.entries.length'), 1);
        h.call('collectPowerup', null, crate);
        const after = [h.get('match.bulletDamage'), h.get('match.permanentFireRateBonus'), h.get('match.rapidFireUntil')];
        assert.notDeepEqual(after, before);
        h.call('collectPowerup', null, crate);
        assert.deepEqual([h.get('match.bulletDamage'), h.get('match.permanentFireRateBonus'), h.get('match.rapidFireUntil')], after);
        h.call('createPickup', 260, 751, type, true);
        h.call('updateEntities'); assert.equal(h.get('powerups.children.entries.length'), 0);
        h.call('create'); assert.equal(h.get('powerups.children.entries.length'), 0);
        assert.equal(h.get('match.waveObjects.length'), 0);
    }
});


test('JG-86 la salida del túnel no genera zombis ocultos en los flancos', () => {
    for (const lane of [0, 1, 2]) for (const type of ['normal', 'fast']) {
        const h = harness(); h.call('startGame'); h.call('clearSoldierPowerups');
        h.set('match.currentWave', 8);
        h.set('match.concentratedLane', lane === 1 ? 4 : 0);
        h.call('spawnRoadSection', 'tunnel', lane, 3);
        const section = h.get('roadSection');
        const positions = h.call('getNextZombiePositions', { type, laneIndex: 0, continues: false });
        assert.ok(positions.length, `túnel ${lane}: queda una ruta`);
        assert.ok(positions.every(x => x - h.get('ZOMBIE_TYPES')[type].width / 2 >= section.left &&
            x + h.get('ZOMBIE_TYPES')[type].width / 2 <= section.right));
        assert.equal(h.call('getNextZombieX'), h.call('getNextZombiePositions')[0]);
        const warned = h.call('getNextZombieX');
        h.set('match.lastSpawn', 0);
        h.call('handleZombieSpawning', 1000);
        assert.equal(h.get('zombies.children.entries[0].x'), warned);
        assert.ok(h.get('zombies.children.entries[0].y') < 0);
        const speed = h.get('match.zombiesSpeed') * h.get('ZOMBIE_TYPES')[type].speed;
        assert.ok((h.get('GAME_OVER_THRESHOLD') - h.get('zombies.children.entries[0].y')) / speed > 100,
            'la entrada superior deja tiempo para apuntar antes de llegar al jugador');
        h.set('roadSection.y', 350);
        assert.ok(h.call('getNextZombiePositions', { type, laneIndex: 4, continues: false })
            .every(x => x >= section.left && x <= section.right));
        h.set('roadSection.y', h.get('GAME_HEIGHT') + section.height);
        h.call('updateRoadSection', 0);
        assert.equal(h.get('roadSection'), null);
        h.call('spawnRoadSection', 'tunnel', lane, 3);
        h.call('clearRoadSection');
        assert.equal(h.get('roadSection'), null);
    }
});

test('JG-86 guardarrailes reservan los carriles visibles en ambos lados y hasta salir', () => {
    for (const lane of [0, 2]) for (const type of ['normal', 'fast']) {
        const h = harness(); h.call('startGame'); h.call('clearSoldierPowerups');
        h.set('match.currentWave', 8);
        assert.ok(h.call('spawnRoadSection', 'rail', lane, 3));
        const section = h.get('roadSection');
        for (const y of [-section.height / 2, 350, 680]) {
            h.set('roadSection.y', y);
            const positions = h.call('getNextZombiePositions', { type, laneIndex: 0 });
            const width = h.get('ZOMBIE_TYPES')[type].width;
            assert.ok(positions.length, 'hay una entrada disponible');
            assert.ok(positions.every(x => x - width / 2 >= section.left &&
                x + width / 2 <= section.right), 'ninguna entrada queda oculta en el lateral');
        }
        h.set('roadSection.y', h.get('GAME_HEIGHT') + section.height);
        h.call('updateRoadSection', 0);
        assert.equal(h.get('roadSection'), null);
    }
});

test('JG-86 las puertas reservan su carril incluso en rondas tempranas', () => {
    for (const wave of [2, 8]) for (const type of ['normal', 'fast']) {
        const h = harness(); h.call('startGame');
        h.set('match.currentWave', wave);
        h.call('spawnSoldierPowerup', 0, 56);
        assert.equal(h.get('soldierPowerups.length'), 1);
        const gate = h.get('soldierPowerups[0].circle');
        for (const y of [gate.y, 350, 650]) {
            gate.y = y;
            const positions = h.call('getNextZombiePositions', { type, laneIndex: 0 });
            assert.ok(positions.length, 'la puerta no bloquea todas las entradas');
            assert.ok(positions.every(x => Math.abs(x - gate.x) >=
                (h.get('ZOMBIE_TYPES')[type].width + gate.width) / 2 + h.get('TRAFFIC_GAP')));
        }
    }
});

test('JG-88 200 semillas sin hordas, con variantes, avisos y jefes', () => {
    const h = harness(); h.call('startGame');
    const lanes = new Set(); const types = new Set();
    for (let seed = 1; seed <= 200; seed++) {
        h.set('match.currentWave', 12);
        h.set('match.zombiesPerWave', 30);
        h.set('match.encounterRandomState', seed);
        h.set('match.encounterExposure', { fast: 2, tough: 2, gate: 2, upgrade: 2,
            spikes: 2, barricade: 2, road: 2, medkit: 2, scout: 2 });
        h.call('planWaveObjects');
        assert.equal(h.get('match.zombiePlan.length'), 30);
        assert.ok(h.get('match.zombiePlan').every(group => !group.continues && !group.paired));
        assert.ok(h.get('match.waveObjects').every(event => !['spike_horde', 'horde_reward'].includes(event.card)));
        for (const group of h.get('match.zombiePlan')) { lanes.add(group.laneIndex); types.add(group.type); }
    }
    assert.equal(lanes.size, h.get('ZOMBIE_SPAWN_LANES'));
    assert.ok(['normal', 'fast', 'tough'].every(type => types.has(type)));
    h.set('match.currentWave', 15); h.set('match.zombiesPerWave', 2);
    h.call('planWaveObjects');
    assert.ok(h.get('match.zombiePlan').every(group => group.type === 'boss'));
});

test('JG-86 y JG-88 escenarios jugables preparan ambos túneles y rondas sembradas', () => {
    const source = fs.readFileSync(path.join(__dirname, 'review-cases-recent.js'), 'utf8');
    const menu = fs.readFileSync(path.join(__dirname, 'review-regressions.html'), 'utf8');
    for (const [id, query, wave] of [
        ['JG-86', '?seed=86&side=left', 8], ['JG-86', '?seed=86&side=right', 8],
        ['JG-86', '?seed=86&side=left&obstacle=rail', 8],
        ['JG-86', '?seed=86&side=right&obstacle=rail', 8],
        ['JG-86', '?seed=86&side=left&obstacle=gate', 8],
        ['JG-86', '?seed=86&side=right&obstacle=gate', 8],
        ['JG-88', '?seed=88&stage=advanced&wave=12', 12],
        ['JG-88', '?seed=88&stage=advanced&wave=15', 15]
    ]) {
        const h = harness(); h.call('startGame');
        const replay = { hidden: true, after() {} };
        h.sandbox.document.getElementById = () => replay;
        h.sandbox.document.createElement = () => ({ after() {}, dataset: {} });
        h.sandbox.location = { search: query,
            href: `http://localhost/tests/review-regressions.html${query}#${id}` };
        h.sandbox.URLSearchParams = URLSearchParams;
        h.sandbox.URL = URL;
        h.sandbox.assert = (condition, message) => assert.ok(condition, message);
        h.get('game').loop = { wake() {} };
        vm.runInContext(source.slice(0, source.indexOf("    'JG-76'(scene)")) + '};', h.sandbox);
        h.get('cases')[id](h.scene);
        assert.equal(h.get('match.currentWave'), wave);
        assert.equal(replay.hidden, false);
        assert.match(menu, new RegExp(`#${id}`));
        if (id === 'JG-86') {
            if (query.includes('obstacle=gate')) {
                assert.equal(h.get('roadSection'), null);
                assert.equal(h.get('soldierPowerups.length'), 1);
                assert.equal(h.get('soldierPowerups[0].circle.x') < 200, query.includes('left'));
            } else {
                assert.equal(h.get('roadSection.kind'), query.includes('obstacle=rail') ? 'rail' : 'tunnel');
                assert.equal(h.get('roadSection.left') === 0, query.includes('left'));
            }
        } else {
            assert.ok(h.get('match.zombiePlan').every(entry => !entry.continues && !entry.paired));
            assert.ok(h.get('match.waveObjects').every(entry => !['spike_horde', 'horde_reward'].includes(entry.card)));
        }
    }
});

test('JG-99 las dos paredes rompen la bala barrida antes de alcanzar zombis, incluso perforante', () => {
    for (const lane of [0, 2]) for (const piercing of [false, true]) {
        const h = harness(); h.call('startGame'); h.call('clearSoldierPowerups');
        h.set('match.zombiesPerWave', 3);
        h.call('spawnRoadSection', 'tunnel', lane, 3);
        h.set('roadSection.y', 300);
        const section = h.get('roadSection');
        const rockX = lane === 0 ? section.right + 25 : section.left - 25;
        h.call('spawnZombie', 'normal', rockX);
        const zombie = h.get('zombies.children.entries[0]'); zombie.y = 300;
        const health = zombie.health;
        h.call('spawnSoldierPowerup');
        const gate = h.get('soldierPowerups[0]');
        assert.ok(gate);
        gate.circle.x = rockX; gate.circle.y = 300;
        const value = gate.value;
        h.call('createPickup', rockX, 300, h.get('PICKUP_TYPES.DAMAGE'), true);
        const crate = h.get('powerups.children.entries[0]');
        const bullet = fakeBullet(h, rockX, 300, 2);
        bullet.previousY = 500; // Un paso cruza la boca inferior del túnel.
        if (piercing) { bullet.remainingTargets = 2; bullet.hitZombies = new Set(); }
        h.call('handleBulletCollisions');
        assert.equal(bullet.active, false);
        assert.equal(zombie.health, health);
        assert.equal(gate.value, value);
        assert.equal(crate.sealed, true);
        assert.equal(h.get('match.score'), 0);
        h.call('handleBulletCollisions');
        assert.equal(zombie.health, health);
    }
});

test('JG-99 el carril abierto conserva impactos y la pared respeta movimiento, pausa y reinicio', () => {
    const h = harness(); h.call('startGame'); h.call('clearSoldierPowerups');
    h.set('match.zombiesPerWave', 3);
    h.call('spawnRoadSection', 'tunnel', 1, 3);
    h.set('roadSection.y', 320);
    h.call('updateRoadSection', 0);
    const section = h.get('roadSection');
    assert.equal(section.previousY, 320);
    const x = section.left + 40;
    h.call('spawnZombie', 'normal', x);
    const zombie = h.get('zombies.children.entries[0]'); zombie.y = 320;
    const health = zombie.health;
    const open = fakeBullet(h, x, 320, 1);
    h.call('handleBulletCollisions');
    assert.equal(open.active, false);
    assert.equal(zombie.health, health - 1);
    const side = fakeBullet(h, section.left - 20, 640, 1);
    side.previousY = 640; side.y = 90; // Cruza todo el túnel entre dos fotogramas.
    h.call('handleBulletCollisions');
    assert.equal(side.active, false);
    const outside = fakeBullet(h, section.left - 20, 700, 1);
    h.call('handleBulletCollisions');
    assert.equal(outside.active, true);
    const pausedY = outside.y;
    h.set('match.pausedAt', 5); h.call('update', 0, 500);
    assert.equal(outside.y, pausedY);
    h.set('match.pausedAt', null);
    h.call('clearRoadSection');
    const noTunnel = fakeBullet(h, section.left - 20, 320, 1);
    h.call('handleBulletCollisions');
    assert.equal(noTunnel.active, true);
    h.call('resetGameState');
    assert.equal(h.get('roadSection'), null);
});

test('JG-99 el menú abre túneles jugables a ambos lados con repetición y controles', () => {
    const source = fs.readFileSync(path.join(__dirname, 'review-cases-recent.js'), 'utf8');
    const menu = fs.readFileSync(path.join(__dirname, 'review-regressions.html'), 'utf8');
    for (const side of ['left', 'right']) {
        const h = harness(); h.call('startGame');
        const replay = { hidden: true, after() {} };
        h.sandbox.document.getElementById = () => replay;
        h.sandbox.document.createElement = () => ({ after() {} });
        h.sandbox.location = { search: `?seed=86&side=${side}`,
            href: `http://localhost/tests/review-regressions.html?seed=86&side=${side}#JG-99` };
        h.sandbox.URLSearchParams = URLSearchParams;
        h.sandbox.URL = URL;
        h.sandbox.assert = (condition, message) => assert.ok(condition, message);
        h.get('game').loop = { wake() {} };
        vm.runInContext(source.slice(0, source.indexOf("    'JG-76'(scene)")) + '};', h.sandbox);
        h.get('cases')['JG-99'](h.scene);
        assert.equal(replay.hidden, false);
        assert.equal(typeof replay.onclick, 'function');
        assert.equal(h.get('roadSection.kind'), 'tunnel');
        assert.equal(h.get('roadSection.left') === 0, side === 'left');
        assert.equal(h.get('roadSection.y'), 90);
        assert.equal(h.get('match.lastSpawn'), Infinity);
        assert.match(menu, new RegExp(`side=${side}#JG-99`));
        const section = h.get('roadSection');
        const rockX = side === 'left' ? section.right + 25 : section.left - 25;
        const shot = fakeBullet(h, rockX, 240);
        h.call('handleBulletCollisions');
        assert.equal(shot.active, false);
    }
});

test('JG-127 mantener flechas repite etapas con cadencia fija y soltar o pausar detiene el cambio', () => {
    for (const count of [1, 4, 8, 16, 24]) {
        const h = harness(); h.call('startGame'); h.call('clearSoldierPowerups');
        h.set('match.soldierLimit', 24); h.set('match.numSoldiers', count);
        h.call('updateSoldiersFormation');
        const key = h.scene.input.keyboard;
        key.emit('keydown-UP', { repeat: false });
        const first = h.get('match.edgeFormationStep');
        key.emit('keydown-UP', { repeat: true });
        h.set('match.simulationTick', 14); h.call('handlePlayersMovement');
        assert.equal(h.get('match.edgeFormationStep'), first);
        h.set('match.simulationTick', 15); h.call('handlePlayersMovement');
        const second = h.get('match.edgeFormationStep');
        assert.ok(second === first || second === first + 1);
        h.set('match.simulationTick', 25); h.call('handlePlayersMovement');
        const third = h.get('match.edgeFormationStep');
        assert.ok(third === second || third === second + 1);
        key.emit('keyup-UP');
        h.set('match.simulationTick', 50); h.call('handlePlayersMovement');
        assert.equal(h.get('match.edgeFormationStep'), third);
        key.emit('keydown-DOWN', { repeat: false });
        assert.ok(h.get('match.edgeFormationStep') <= third);
        h.call('togglePause');
        const paused = h.get('match.edgeFormationStep');
        h.set('match.simulationTick', 100); h.call('handlePlayersMovement');
        assert.equal(h.get('match.edgeFormationStep'), paused);
        h.call('togglePause');
        key.emit('keydown-DOWN', { repeat: true });
        h.set('match.simulationTick', 115); h.call('handlePlayersMovement');
        assert.equal(h.get('match.edgeFormationStep'), paused);
        assert.equal(h.get('match.formationKeyDirection'), 0);
    }
});

test('JG-127 un gesto largo recorre varias etapas y puede invertir sentido sin levantar el dedo', () => {
    const h = harness(); h.call('startGame'); h.call('clearSoldierPowerups');
    h.set('match.soldierLimit', 24); h.set('match.numSoldiers', 8);
    h.call('updateSoldiersFormation');
    const drag = (name, x, y) => h.scene.input.emit(name,
        { id: 1, x, y, isDown: name !== 'pointerup' });
    drag('pointerdown', 260, 500);
    drag('pointermove', 260, 466);
    assert.equal(h.get('match.edgeFormationStep'), 1);
    drag('pointermove', 260, 466);
    assert.equal(h.get('match.edgeFormationStep'), 1);
    drag('pointermove', 260, 398);
    assert.equal(h.get('match.edgeFormationStep'), 3);
    drag('pointermove', 260, 432);
    assert.equal(h.get('match.edgeFormationStep'), 2);
    drag('pointermove', 260, 500);
    assert.equal(h.get('match.edgeFormationStep'), 0);
    drag('pointerup', 260, 500);
    drag('pointermove', 260, 330);
    assert.equal(h.get('match.edgeFormationStep'), 0);
});

test('JG-127 la repetición no atraviesa peligros ni duplica el cambio junto a un borde', () => {
    const h = harness(); h.call('startGame'); h.call('clearSoldierPowerups');
    h.set('match.soldierLimit', 24); h.set('match.numSoldiers', 8);
    h.call('updateSoldiersFormation');
    const soldiers = h.get('players.children.entries');
    const slots = h.call('getFormationSlots', 8, h.get('GAME_WIDTH') / 2, 0, 1);
    const index = slots.findIndex((slot, i) => slot.y !== soldiers[i].y);
    const shape = h.scene.add.circle((soldiers[index].x + slots[index].x) / 2,
        (soldiers[index].y + slots[index].y) / 2, 3);
    h.set('spikeStrip', { shape });
    const key = h.scene.input.keyboard;
    key.emit('keydown-UP', { repeat: false });
    h.set('match.simulationTick', 15); h.call('handlePlayersMovement');
    assert.equal(h.get('match.edgeFormationStep'), 0);
    h.set('spikeStrip', null);
    h.set('match.simulationTick', 25); h.call('handlePlayersMovement');
    assert.equal(h.get('match.edgeFormationStep'), 1);
    h.call('moveSoldiers', -1000, true, true);
    assert.equal(h.get('match.edgeFormationStep'), 1);
    key.emit('keyup-UP');
    h.call('resetGameState');
    assert.equal(h.get('match.formationKeyDirection'), 0);
});

test('JG-93 flechas recorren formaciones válidas sin repetir, también junto al borde', () => {
    for (const count of [1, 4, 8, 16, 24]) {
        const h = harness(); h.call('startGame'); h.call('clearSoldierPowerups');
        h.set('match.soldierLimit', h.get('MAX_SOLDIERS'));
        h.set('match.numSoldiers', count); h.call('updateSoldiersFormation');
        const key = h.scene.input.keyboard;
        const soldiers = h.get('players.children.entries');
        const before = soldiers.map(s => s.x);
        let steps = 0;
        for (let i = 0; i < 24; i++) {
            const previous = h.get('match.edgeFormationStep');
            key.emit('keydown-UP', { repeat: false });
            const current = h.get('match.edgeFormationStep');
            key.emit('keyup-UP');
            assert.ok(current === previous || current === previous + 1);
            steps += current - previous;
            assert.deepEqual(soldiers.map(s => s.y),
                Array.from(h.call('getFormationSlots', count, h.get('GAME_WIDTH') / 2, 0, current), slot => slot.y));
            assert.ok(soldiers.every(s => s.x - s.width / 2 >= 0 &&
                s.x + s.width / 2 <= h.get('GAME_WIDTH')));
        }
        assert.equal(steps > 0,
            JSON.stringify(h.call('getFormationRows', count, 0)) !==
            JSON.stringify(h.call('getFormationRows', count, 1)), `soldados ${count}`);
        key.emit('keydown-UP', { repeat: true });
        assert.equal(h.get('match.edgeFormationStep'), steps);
        for (let i = 0; i < steps; i++) {
            key.emit('keydown-DOWN', { repeat: false });
            key.emit('keyup-DOWN');
        }
        assert.equal(h.get('match.edgeFormationStep'), 0);
        assert.deepEqual(soldiers.map(s => s.x), before);
        key.emit('keydown-DOWN', { repeat: false });
        assert.equal(h.get('match.edgeFormationStep'), 0);
        h.call('moveSoldiers', -1000, true);
        key.emit('keydown-UP', { repeat: false });
        assert.ok(h.get('match.edgeFormationStep') >= 1 || steps === 0);
        key.emit('keyup-UP');
        key.emit('keydown-DOWN', { repeat: false });
        key.emit('keyup-DOWN');
        h.call('togglePause');
        const pausedStep = h.get('match.edgeFormationStep');
        key.emit('keydown-UP', { repeat: false });
        assert.equal(h.get('match.edgeFormationStep'), pausedStep);
        h.call('togglePause');
        h.call('resetGameState');
        assert.equal(h.get('match.edgeFormationStep'), 0);
    }
});

test('JG-93 un gesto vertical da un paso y el arrastre horizontal mantiene su dirección', () => {
    const h = harness(); h.call('startGame'); h.call('clearSoldierPowerups');
    h.set('match.soldierLimit', 24); h.set('match.numSoldiers', 8);
    h.call('updateSoldiersFormation');
    const input = h.scene.input;
    const drag = (name, x, y) => input.emit(name, { id: 1, x, y, isDown: name !== 'pointerup' });
    drag('pointerdown', 260, 460);
    drag('pointermove', 263, 439);
    assert.equal(h.get('match.edgeFormationStep'), 0);
    drag('pointermove', 265, 410);
    assert.equal(h.get('match.edgeFormationStep'), 1);
    drag('pointermove', 270, 320);
    assert.equal(h.get('match.edgeFormationStep'), 4);
    drag('pointerup', 270, 320);
    drag('pointerdown', 260, 320);
    drag('pointermove', 260, 460);
    assert.equal(h.get('match.edgeFormationStep'), 0);
    drag('pointerup', 260, 460);
    const x = h.get('players.children.entries[0].x');
    drag('pointerdown', 260, 430);
    drag('pointermove', 320, 431);
    drag('pointermove', 322, 510);
    assert.equal(h.get('match.edgeFormationStep'), 0);
    assert.ok(h.get('players.children.entries[0].x') > x);
    drag('pointerup', 322, 510);
});

test('JG-93 la formación voluntaria no cruza pinchos, puerta, barricada ni pared del túnel', () => {
    for (const obstacle of ['spikeStrip', 'gate', 'barricade', 'tunnel']) {
        const h = harness(); h.call('startGame'); h.call('clearSoldierPowerups');
        h.set('match.soldierLimit', 24); h.set('match.numSoldiers', 8);
        h.call('updateSoldiersFormation');
        const soldiers = h.get('players.children.entries');
        const slots = h.call('getFormationSlots', 8, h.get('GAME_WIDTH') / 2, 0, 1);
        const index = slots.findIndex((slot, i) => slot.y !== soldiers[i].y);
        const shape = h.scene.add.circle((soldiers[index].x + slots[index].x) / 2,
            (soldiers[index].y + slots[index].y) / 2, 3);
        if (obstacle === 'gate') h.get('soldierPowerups').push({ circle: shape });
        else if (obstacle === 'tunnel') {
            h.call('spawnRoadSection', 'tunnel', 2, 3);
            h.set('roadSection.y', shape.y);
        } else h.set(obstacle, { shape });
        const original = soldiers.map(s => [s.x, s.y]);
        assert.equal(h.call('changeFormationStep', 1), false, obstacle);
        assert.deepEqual(soldiers.map(s => [s.x, s.y]), original);
        assert.equal(h.get('match.edgeFormationStep'), 0);
    }
});

test('JG-93 los cuatro enlaces abren una formación jugable con repetición', () => {
    const source = fs.readFileSync(path.join(__dirname, 'review-cases-recent.js'), 'utf8');
    const menu = fs.readFileSync(path.join(__dirname, 'review-regressions.html'), 'utf8');
    for (const count of [4, 8, 16, 24]) {
        const h = harness(); h.call('startGame');
        const replay = { hidden: true, after() {} };
        h.sandbox.document.getElementById = () => replay;
        h.sandbox.document.createElement = () => ({ after() {} });
        h.sandbox.location = { search: `?soldiers=${count}`,
            href: `http://localhost/tests/review-regressions.html?soldiers=${count}#JG-93` };
        h.sandbox.URLSearchParams = URLSearchParams;
        h.sandbox.URL = URL;
        h.sandbox.assert = (condition, message) => assert.ok(condition, message);
        h.get('game').loop = { wake() {} };
        vm.runInContext(source.slice(0, source.indexOf("    'JG-76'(scene)")) + '};', h.sandbox);
        h.get('cases')['JG-93'](h.scene);
        assert.equal(h.get('match.numSoldiers'), count);
        assert.equal(h.get('players.children.entries.length'), count);
        assert.equal(replay.hidden, false);
        assert.equal(typeof replay.onclick, 'function');
        assert.match(menu, new RegExp(`soldiers=${count}#JG-93`));
    }
});
test('JG-136: medico tiene veinte veces su vida previa y avanza a media velocidad', () => {
    for (const wave of [3, 12, 35]) {
        const h = harness(); h.call('startGame');
        h.set('match.currentWave', wave);
        h.set('match.currentZombieHealth', 1 + (wave - 1));
        h.call('spawnZombie', 'medic', 260);
        h.call('spawnZombie', 'normal', 364);
        const [medic, normal] = h.get('zombies.children.entries').slice(-2);
        const previousHealth = 1 + (wave - 1) + 4;
        assert.equal(medic.maxHealth, previousHealth * 20);
        assert.equal(normal.maxHealth, 1 + (wave - 1));
        assert.equal(medic.speedMultiplier, 0.11);
        assert.equal(h.get('ZOMBIE_TYPES.tough.speed'), 0.7);
        medic.y = 100;
        h.call('damageZombie', medic, previousHealth * 20 - 1, false);
        assert.equal(medic.health, 1);
        h.call('damageZombie', medic, 1, false);
        assert.equal(medic.active, false);
    }
});

test('JG-137: el generador central invoca alternando extremos y la recompensa espera a sus zombis', () => {
    const h = harness(); h.call('startGame'); h.call('clearSoldierPowerups');
    h.get('powerups').clear(true);
    h.set('match.currentWave', 10);
    h.set('match.zombiesPerWave', 1);
    h.set('match.zombiesSpawned', 0);
    h.set('match.waveObjects', []);
    h.set('match.zombiePlan', [{ style: 'generator', direction: 1 }]);
    h.call('spawnZombie', 'boss', 260);
    h.set('match.zombiesSpawned', 1);
    const boss = h.get('zombies.children.entries[0]'); boss.y = 100;
    assert.equal(boss.x, 260);
    assert.equal(boss.speedMultiplier, 0.35 * 0.55);
    for (let tick = 0; tick < 60; tick++) h.call('moveBoss', boss);
    assert.equal(boss.x, 260);
    const firstDue = boss.nextSummonAt;
    h.call('updateBossSummons', firstDue);
    const first = h.get('zombies.children.entries').at(-1);
    assert.notEqual(first.type, 'boss');
    assert.equal(first.x, h.call('getLaneCenter', 0));
    assert.equal(boss.nextSummonAt - firstDue, 1500);
    assert.ok(first.speedMultiplier >= 1.25);
    for (let tick = 0; tick < 240; tick++) {
        first.y = h.call('getQueuedY', first,
            h.get('match.zombiesSpeed') * first.speedMultiplier,
            h.call('getTrafficShapes'));
        boss.y += h.get('match.zombiesSpeed') * boss.speedMultiplier;
    }
    assert.ok(first.y > boss.y + boss.height / 2,
        'el invocado del extremo adelanta al generador central');
    const ordinary = { active: true, x: first.x, y: boss.y - 120,
        width: first.width, height: first.height };
    assert.ok(h.call('getQueuedY', ordinary, 300, h.call('getTrafficShapes')) <=
        boss.y - (boss.height + ordinary.height) / 2 - h.get('TRAFFIC_GAP'),
    'un zombi ajeno al generador conserva el bloqueo de los jefes');
    first.y = 250;
    h.call('updateBossSummons', boss.nextSummonAt);
    const second = h.get('zombies.children.entries').at(-1);
    assert.equal(second.x, h.call('getLaneCenter', 4));
    assert.equal(h.get('match.zombiesInWave'), 3);
    h.call('damageZombie', boss, boss.health);
    assert.equal(h.get('match.bossRewardPending'), false);
    h.call('updateBossSummons', boss.nextSummonAt + 10000);
    assert.equal(h.get('zombies.children.entries').filter(z => z.active).length, 2);
    h.call('damageZombie', first, first.health);
    h.call('damageZombie', second, second.health);
    assert.equal(h.get('match.bossRewardPending'), true);
});

test('JG-137: invocaciones reproducibles excluyen inteligentes, minis y jefes', () => {
    function run(seed) {
        const h = harness(); h.call('startGame'); h.call('clearSoldierPowerups');
        h.get('powerups').clear(true);
        h.set('match.currentWave', 25);
        h.set('match.encounterSeed', seed);
        h.set('match.zombiePlan', [{ style: 'generator' }]);
        h.call('spawnZombie', 'boss', 260);
        const boss = h.get('zombies.children.entries[0]'); boss.y = 100;
        const trace = [];
        for (let index = 0; index < 350; index++) {
            h.call('updateBossSummons', boss.nextSummonAt);
            const summoned = h.get('zombies.children.entries').at(-1);
            assert.ok(summoned && summoned !== boss, `entrada ${index}`);
            assert.equal(summoned.summoned, true);
            assert.ok(summoned.speedMultiplier >= 1.25);
            trace.push([summoned.type, summoned.x]);
            h.call('removeZombie', summoned);
        }
        return trace;
    }
    const first = run(137);
    assert.deepEqual(run(137), first);
    assert.deepEqual(new Set(first.map(([type]) => type)),
        new Set(['normal', 'fast', 'tough', 'van', 'medic']));
    assert.ok(first.every(([, x]) => x === 52 || x === 468));
});

test('JG-137: la prueba jugable de ronda diez configura un solo jefe', () => {
    const h = harness(); h.call('startGame'); h.call('clearSoldierPowerups');
    const source = fs.readFileSync(path.join(__dirname, 'review-cases-recent.js'), 'utf8');
    const replay = { hidden: true, after() {} };
    h.sandbox.document.getElementById = () => replay;
    h.sandbox.document.createElement = () => ({ after() {}, dataset: {} });
    h.sandbox.location = { search: '?seed=1&stage=advanced&wave=10',
        href: 'http://localhost/tests/review-regressions.html?seed=1&stage=advanced&wave=10#JG-137' };
    h.sandbox.URLSearchParams = URLSearchParams;
    h.sandbox.URL = URL;
    h.sandbox.assert = (condition, message) => assert.ok(condition, message);
    h.get('game').loop = { wake() {} };
    vm.runInContext(source.slice(0, source.indexOf("    'JG-76'(scene)")) + '};', h.sandbox);
    h.get('cases')['JG-137'](h.scene);
    assert.equal(h.get('match.zombiesPerWave'), 1);
    assert.equal(h.get('match.zombiePlan.length'), 1);
    assert.equal(h.get('match.zombiePlan[0].style'), 'generator');
});

test('JG-137: carril cerrado o tunel detienen la invocacion y reanudan el lateral libre', () => {
    const h = harness(); h.call('startGame'); h.call('clearSoldierPowerups');
    h.get('powerups').clear(true);
    h.set('match.currentWave', 15);
    h.set('match.zombiePlan', [{ style: 'generator' }]);
    h.call('spawnZombie', 'boss', 260);
    const boss = h.get('zombies.children.entries[0]'); boss.y = 100;
    h.call('activateClosedLane', 0);
    assert.equal(boss.x, 260);
    h.call('updateBossSummons', boss.nextSummonAt);
    assert.equal(h.get('zombies.children.entries').filter(z => z.active).length, 1);
    assert.equal(boss.summonLane, 4);
    assert.equal(h.call('spawnRoadSection', 'tunnel', 1, 3), true);
    h.call('updateBossSummons', boss.nextSummonAt);
    assert.equal(h.get('zombies.children.entries').filter(z => z.active).length, 1);
    h.call('clearRoadSection');
    h.call('updateBossSummons', boss.nextSummonAt);
    assert.equal(h.get('zombies.children.entries').at(-1).x, h.call('getLaneCenter', 4));
});

test('JG-140: premio anclado, pinchos anteriores, bajas parciales y limpieza del tunel', () => {
    const h = harness(); h.call('startGame'); h.call('clearSoldierPowerups');
    h.set('match.soldierLimit', 8);
    h.set('match.numSoldiers', 8);
    h.call('updateSoldiersFormation');
    assert.equal(h.call('spawnRoadSection', 'tunnel', 1, 3, null,
        { lane: 0, offsetY: 245, spikeOffsetY: 290 }), true);
    const reward = h.get('roadSection.tunnelReward.pickup');
    const hazards = h.get('roadSection.rewardSpikes');
    assert.equal(reward.powerupType, h.get('PICKUP_TYPES.DAMAGE'));
    assert.equal(reward.x, h.call('getLaneCenter', 0));
    assert.equal(hazards.length, 2);
    assert.equal(hazards[0].shape.y - reward.y, 45);
    assert.equal(hazards.map(hazard => hazard.shape.width).join(','), '30,30');
    assert.equal(reward.tunnelReward, true);
    const soldiers = h.get('players.children.entries');
    const rowY = soldiers[0].y;
    soldiers.forEach((soldier, index) => {
        soldier.x = [52, 19, 85][index] ?? 260;
        soldier.y = rowY;
    });
    h.set('roadSection.y', rowY - 290 - h.get('SOLDIER_POWERUP_SPEED'));
    h.call('updateRoadSection', 100);
    assert.equal(hazards[0].shape.y, rowY);
    assert.equal(reward.y, rowY - 45);
    assert.equal(h.get('match.spikeLosses'), 2);
    assert.equal(soldiers[0].active, true);
    assert.ok(h.get('match.numSoldiers') > 0);
    assert.equal(h.get('match.gameOver'), false);
    for (let frame = 0; frame < 22; frame++) h.call('updateRoadSection', 100 + frame);
    assert.equal(h.get('roadSection.y') + h.get('roadSection.height') / 2, rowY - 56);
    const damage = h.get('match.bulletDamage');
    h.call('collectPowerup', soldiers[0], reward);
    assert.equal(h.get('match.bulletDamage'), damage + 1);
    assert.equal(reward.active, false);
    for (let frame = 0; frame < 13; frame++) {
        soldiers[0].x += 5;
        h.call('updateRoadSection', 200 + frame);
    }
    assert.equal(soldiers[0].active, true, 'una retirada inmediata evita la pared');
    h.call('clearRoadSection');
    assert.equal(h.get('roadSection'), null);
    assert.equal(h.call('spawnRoadSection', 'tunnel', 1, 3, null,
        { lane: 4, offsetY: 245, spikeOffsetY: 290 }), true);
    const pending = h.get('roadSection.tunnelReward.pickup');
    h.call('clearRoadSection');
    assert.equal(pending.active, false);
});

test('JG-137: al cerrar un lateral con tres jefes el generador sigue en el centro', () => {
    const h = harness(); h.call('startGame'); h.call('clearSoldierPowerups');
    h.set('match.currentWave', 25);
    h.set('match.zombiesPerWave', 3);
    h.set('match.zombiePlan', [{ style: 'generator' }, { style: 'weaver' },
        { style: 'brute' }]);
    for (const [index, x] of [260, 145, 375].entries()) {
        h.set('match.zombiesSpawned', index);
        h.call('spawnZombie', 'boss', x);
    }
    const bosses = h.get('zombies.children.entries');
    bosses.forEach(boss => { boss.y = 100; });
    h.call('activateClosedLane', 4);
    assert.equal(bosses[0].x, 260);
    assert.equal(new Set(bosses.map(boss => boss.x)).size, 3);
    for (const boss of bosses) {
        assert.ok(boss.x + boss.width / 2 <= 416);
        h.call('moveBoss', boss);
    }
    assert.equal(bosses[0].x, 260);
});

test('JG-140: esperar en el carril del premio provoca impacto con la pared', () => {
    const h = harness(); h.call('startGame'); h.call('clearSoldierPowerups');
    h.set('match.numSoldiers', 4);
    h.call('updateSoldiersFormation');
    assert.equal(h.call('spawnRoadSection', 'tunnel', 1, 3, null,
        { lane: 0, offsetY: 245, spikeOffsetY: 290 }), true);
    const soldiers = h.get('players.children.entries');
    const target = soldiers[0];
    const y = target.y;
    soldiers.forEach((soldier, index) => {
        soldier.x = index === 0 ? 52 : 260;
        soldier.y = y;
    });
    h.set('roadSection.y', y - 245 - h.get('SOLDIER_POWERUP_SPEED'));
    h.call('updateRoadSection', 0);
    assert.equal(h.get('roadSection.tunnelReward.pickup.y'), y);
    assert.equal(h.get('roadSection.y') + h.get('roadSection.height') / 2, y - 55);
    assert.equal(target.active, true);
    for (let frame = 1; frame <= 20; frame++) h.call('updateRoadSection', frame);
    assert.equal(target.active, false);
    assert.equal(h.get('match.roadLosses'), 1);
    assert.equal(h.get('match.gameOver'), false);
});
