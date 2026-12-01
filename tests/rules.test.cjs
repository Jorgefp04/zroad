const test = require('node:test');
const assert = require('node:assert/strict');
const formation = require('../src/formation-rules.js');
const road = require('../src/road-rules.js');

const config = {
    perRow: 8, spacing: 40, playerWidth: 24, playerHeight: 37,
    gameHeight: 700, singleRowBottom: 50, multiRowBottom: 22,
    compactRowGap: 40, rowGap: 52, maxRows: 3
};
const openRoad = () => ({ left: 0, right: 520 });

test('AR-13: la formación se compacta al borde y conserva el número de soldados', () => {
    assert.deepEqual(formation.getFormationRows(4, 0, 8), [4]);
    assert.deepEqual(formation.getFormationRows(8, 0, 8), [8]);
    assert.deepEqual(formation.getFormationRows(8, 1, 8), [7, 1]);
    assert.deepEqual(formation.getFormationRows(8, 3, 8), [5, 3]);
    for (const count of [1, 4, 8, 16, 20]) {
        for (const edge of [-1, 0, 1]) {
            const slots = formation.getFormationSlots(count, 260, edge, 2, config, openRoad);
            assert.equal(slots.length, count);
            assert.ok(slots.every(({ x, y }) => x >= 12 && x <= 508 && y <= 678));
        }
    }
    const left = formation.getFormationSlots(8, 260, -1, 1, config, openRoad);
    const right = formation.getFormationSlots(8, 260, 1, 1, config, openRoad);
    assert.equal(Math.min(...left.map(slot => slot.x)), 12);
    assert.equal(Math.max(...right.map(slot => slot.x)), 508);
});

test('AR-13: el movimiento y el borde respetan la carretera y el carril cerrado', () => {
    const soldiers = [{ x: 120, y: 650, width: 24, height: 37 },
        { x: 160, y: 650, width: 24, height: 37 }];
    const bounds = () => ({ left: 104, right: 416 });
    assert.equal(formation.movementDelta(soldiers, -90, 520, 24, bounds), -4);
    assert.equal(formation.movementDelta(soldiers, 400, 520, 24, bounds), 244);
    assert.equal(formation.edgeDirection(soldiers, -1, bounds), 0);
    soldiers[0].x = 116;
    assert.equal(formation.edgeDirection(soldiers, -1, bounds), -1);
    assert.equal(formation.edgeDirection(soldiers, 1, bounds), 0);
});

test('AR-13: túnel, guardarraíl, corte y puente mantienen sus límites y contactos', () => {
    const section = { kind: 'tunnel', left: 110, right: 410, y: 650, height: 100 };
    assert.deepEqual(road.getRoadBounds(650, 37, section, undefined, 520, 5),
        { left: 110, right: 410 });
    assert.deepEqual(road.getRoadBounds(300, 37, section, 0, 520, 5),
        { left: 104, right: 520 });
    assert.equal(road.roadBlocksSweep({ x: 105, y: 650, width: 24, height: 37 },
        section, undefined, 520, 5), true);
    assert.equal(road.roadBlocksSweep({ x: 260, y: 650, width: 24, height: 37 },
        section, undefined, 520, 5), false);
    assert.equal(road.closedLaneBlocks(100, 24, 0, 520, 5), true);
    assert.equal(road.closedLaneBlocks(400, 24, 4, 520, 5), false);
    const cut = { ...section, kind: 'cut' };
    assert.equal(road.roadBlocksSweep({ x: 260, y: 650, width: 24, height: 37 },
        cut, undefined, 520, 5), true);
    assert.equal(road.roadBlocksSweep({ x: 80, y: 650, width: 24, height: 37 },
        cut, undefined, 520, 5), false);
    assert.equal(road.roadBlocksSweep({ x: 260, y: 650, width: 24, height: 37 },
        { ...cut, kind: 'bridge', bridgeState: 'open' }, undefined, 520, 5), false);
    assert.deepEqual(road.getRoadBounds(650, 37, { ...section, kind: 'rail' }, 4, 520, 5),
        { left: 110, right: 410 });
});

test('AR-13: la reserva de entradas prevé la llegada del tramo', () => {
    const cut = { kind: 'cut', left: 200, right: 320, y: 100, height: 70 };
    const entry = { x: 260, y: -30, width: 24, height: 30, speed: 4 };
    assert.equal(road.roadBlocksEntry(entry, cut, 520, 700, 2), true);
    assert.equal(road.roadBlocksEntry({ ...entry, x: 100 }, cut, 520, 700, 2), false);
    assert.equal(road.roadBlocksEntry(entry, null, 520, 700, 2), false);
});
