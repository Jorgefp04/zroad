const test = require('node:test');
const assert = require('node:assert/strict');
const labels = require('../src/ui/labels.js');
const input = require('../src/runtime/input-rules.js');
const viewport = require('../src/runtime/viewport-rules.js');
const fs = require('node:fs');
const path = require('node:path');

test('AR-18: pantallas altas usan el area util sin deformar el ancho del mundo', () => {
    for (const [width, height] of [[390, 844], [320, 900], [360, 780]]) {
        const logical = viewport.logicalHeight(width, height);
        const scale = width / 520;
        assert.ok(logical > 700);
        assert.ok(Math.abs(logical * scale - height) < 1);
    }
    assert.equal(viewport.logicalHeight(1200, 900), 700);
    assert.equal(viewport.logicalHeight(0, 0), 700);
    const index = fs.readFileSync(path.join(__dirname, '../index.html'), 'utf8');
    assert.match(index, /viewport-fit=cover/);
    assert.match(index, /safe-area-inset-top/);
    assert.match(index, /id="game-surface"/);
    assert.match(index, /src\/runtime\/viewport-rules\.js/);
});

test('AR-16: el ranking acorta nombres por caracteres y muestra vacios', () => {
    assert.deepEqual(labels.rankingRow({ name: '🧟'.repeat(21), score: 100 }, 0),
        { name: '1. ' + '🧟'.repeat(20), score: '100' });
    assert.deepEqual(labels.rankingRow(null, 0),
        { name: 'Sin puntuaciones', score: '' });
    assert.deepEqual(labels.rankingRow(null, 4), { name: '', score: '' });
});

test('AR-16: resumen, progreso y preferencias conservan las etiquetas', () => {
    const match = { currentWave: 8, livesLost: 1, livesRecovered: 2,
        spikeLosses: 3, barricadeLosses: 4, roadLosses: 5,
        bulletDamage: 2, permanentFireRateBonus: 15 };
    assert.equal(labels.stats(match), 'DMG: 2 | SPD: +15');
    assert.match(labels.finalStats(match), /Wave: 8  \|  Lives lost: 1/);
    assert.match(labels.finalStats(match), /Spike losses: 3  \|  Barrier: 4  \|  Road: 5/);
    assert.equal(labels.recordDifference(0), 'TIED BEST');
    assert.equal(labels.recordDifference(-3), '3 BELOW BEST');
    assert.equal(labels.scoreProgress(99, 100), '2 TO BEAT BEST');
    assert.equal(labels.scoreProgress(101, 100), 'BEST BEATEN!');
    assert.equal(labels.motion('system', true).label, 'Motion: system (reduced) [R]');
    assert.equal(labels.volume(0.25), 'FX: 25% [V]');
});

test('AR-16: deslizar verticalmente cambia formacion solo si no hay arrastre horizontal', () => {
    assert.deepEqual(input.classifySwipe(2, -40, false, 34, 1.25),
        { direction: 1, horizontal: false });
    assert.deepEqual(input.classifySwipe(2, 40, false, 34, 1.25),
        { direction: -1, horizontal: false });
    assert.deepEqual(input.classifySwipe(50, -40, false, 34, 1.25),
        { direction: 0, horizontal: false });
    assert.deepEqual(input.classifySwipe(50, -8, false, 34, 1.25),
        { direction: 0, horizontal: true });
    assert.deepEqual(input.classifySwipe(2, -40, true, 34, 1.25),
        { direction: 0, horizontal: false });
});
