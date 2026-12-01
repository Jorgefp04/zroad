const test = require('node:test');
const assert = require('node:assert/strict');
const traffic = require('../src/traffic-rules.js');
const collision = require('../src/collision-rules.js');

test('AR-15: la cola respeta el orden, la barrera y los jefes', () => {
    const rear = { x: 100, y: 80, width: 30, height: 40 };
    const front = { x: 100, y: 140, width: 30, height: 40, active: true };
    assert.equal(traffic.getQueuedY(rear, 20, [front], 12, 6, 520, 6), 94);
    assert.equal(traffic.getQueuedY(rear, 20, [front], 1, 6, 520, 6), 100);
    assert.equal(traffic.getQueuedY(rear, 20,
        [{ ...front, x: 500, type: 'boss' }], 12, 6, 520, 6), 94);
    assert.equal(traffic.getQueuedY(rear, 20,
        [{ ...front, active: false }], 12, 6, 520, 6), 100);
    const entry = { ...rear, speed: 3, zombie: true };
    assert.equal(traffic.canEnterTraffic(entry,
        [{ ...front, speed: 2, gate: true }], 6, 700), false);
    assert.equal(traffic.canEnterTraffic({ ...entry, queues: true },
        [{ ...front, speed: 2, barrier: true }], 6, 700), true);
});

test('AR-15: la vista viva y las reservas conservan sus objetos y orden', () => {
    const enemies = [{ x: 10, y: 20, width: 30, height: 40, active: true,
        type: 'normal', speedMultiplier: 1 },
    { x: 40, y: 20, width: 30, height: 40, active: false }];
    const gate = { circle: { x: 100, y: 200, width: 50, height: 20, active: true } };
    const pickup = { x: 250, y: 10, width: 20, height: 20, active: true };
    const spike = { shape: { x: 200, y: 250, width: 30, height: 20, active: true } };
    const barricade = { shape: { x: 150, y: 300, width: 40, height: 20, active: true } };
    const shapes = traffic.getTrafficShapes(enemies, [gate], [pickup], spike, barricade);
    assert.deepEqual(shapes, [enemies[0], gate.circle, pickup, spike.shape, barricade.shape]);
    const reservations = traffic.descendingTraffic(enemies, [gate], [pickup], spike,
        barricade, { zombiesSpeed: 3, gateSpeed: 2, pickupSpeed: 3,
            spikeSpeed: 2, barricadeSpeed: 1.8, wave: 12, tacticalFirstWave: 6 });
    assert.deepEqual(reservations.map(object => object.speed), [3, 2, 3, 2, 1.8]);
    assert.equal(reservations.at(-1).barrier, true);
    assert.equal(reservations[0].zombie, true);
    assert.equal(reservations[1].gate, true);
});

test('AR-15: paredes, esquinas y dimensiones preservan el impacto', () => {
    const shot = { x: 20, y: 30, width: 5, height: 18 };
    const target = { x: 26, y: 30, width: 10, height: 10 };
    assert.equal(collision.checkCollision(shot, target, 20, 30), true);
    assert.equal(collision.sweepsObstacle(shot, 20, 20,
        { x: 27, y: 30, width: 10, height: 10, roundObstacle: true }), true);
    assert.equal(collision.sweepsObstacle({ ...shot, y: 48 }, 20, 20,
        { x: 27, y: 30, width: 10, height: 10, roundObstacle: true }), false);
    const tunnel = { kind: 'tunnel', left: 80, right: 440,
        y: 250, previousY: 240, height: 120 };
    assert.equal(collision.tunnelWallBlocksBullet({ ...shot, y: 250 }, tunnel, 180), true);
    assert.equal(collision.tunnelWallBlocksBullet({ ...shot, x: 260, y: 250 }, tunnel, 180), false);
});

test('AR-15: indice denso y recorrido completo dan los mismos impactos y orden con semilla fija', () => {
    for (const seed of [1, 7391, 998723]) {
        let value = seed;
        const random = () => {
            value ^= value << 13; value ^= value >>> 17; value ^= value << 5;
            return (value >>> 0) / 0x100000000;
        };
        const enemies = Array.from({ length: 60 }, (_, id) => ({
            id, x: random() * 520, y: 100 + random() * 400,
            width: id % 4 === 0 ? 42 : 30, height: 45, active: id % 11 !== 0
        }));
        const buckets = collision.bucketZombiesByLane(enemies, 5, 520, 5, 30);
        for (let shot = 0; shot < 128; shot++) {
            const bullet = { x: random() * 520, y: 100 + random() * 400,
                width: 5, height: 18 };
            const full = enemies.filter(zombie => zombie.active &&
                collision.checkCollision(bullet, zombie, 20, 30)).map(zombie => zombie.id);
            const indexed = buckets[collision.getCollisionLane(bullet.x, 520, 5)]
                .filter(zombie => zombie.active &&
                    collision.checkCollision(bullet, zombie, 20, 30)).map(zombie => zombie.id);
            assert.deepEqual(indexed, full);
        }
    }
});
