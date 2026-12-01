const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const planner = require('../src/wave-planner.js');
const { createMatchState } = require('../src/match-state.js');

const settings = {
    WAVE_OBJECT_MIN_DURATION_MS: 8000, ENCOUNTER_THREAT_RAMP_WAVES: 30,
    SPIKE_FIRST_WAVE: 3, ENCOUNTER_THREAT_START: 6, ENCOUNTER_THREAT_MAX: 14,
    ENCOUNTER_WINDOW_MS: 4500, GAME_WIDTH: 520, STARTING_LIVES: 3,
    ENCOUNTER_AID_REST_WAVES: 2, ZOMBIE_SPAWN_LANES: 5,
    ENCOUNTER_RETRY_LIMIT_MS: 5500, GATE_WIDTHS: [56, 72, 88],
    SPIKE_WIDTHS: [48, 72, 96], ROAD_DAMAGE_CELL_WIDTH: 24,
    ROAD_DAMAGE_MAX_ROWS: 5, ROAD_OBSTACLE_ORDER: ['car', 'tire', 'cone', 'log'],
    ROAD_SECTION_KINDS: ['cut', 'tunnel', 'rail', 'bridge'],
    SUPPLY_ENTRY_DURATION_FRACTION: 0.12, SUPPLY_ENTRY_MIN_MS: 600,
    SUPPLY_ENTRY_SPREAD_MS: 600, FAST_FIRST_WAVE: 4, TOUGH_FIRST_WAVE: 6,
    BOSS_WAVE: 5, PICKUP_TYPES: { RAPID_FIRE: 0, DAMAGE: 1, SPEED: 2 },
    POWERUP_DAMAGE_CHANCE: 0.45, POWERUP_SPEED_CHANCE: 0.45
};

function campaign(seed, magnet) {
    const state = createMatchState({ initialZombies: 7, initialZombieHealth: 1,
        initialSpawnInterval: 2000, baseFireRate: 250, startingLives: 3,
        shotSoundCooldown: 80 });
    state.encounterSeed = seed;
    state.encounterRandomState = seed;
    state.bossUpgrades.magnet = magnet ? 1 : 0;
    const trace = [];
    for (let wave = 1; wave <= 50; wave++) {
        state.currentWave = wave;
        state.zombiesPerWave = wave % 5 === 0
            ? Math.min(3, 1 + Math.floor((wave - 5) / 10)) : 7 + (wave - 1) * 3;
        state.spawnInterval = Math.max(500, 2000 - (wave - 1) * 100);
        state.zombiesSpeed = 2 + (wave - 1) * 0.3 / 7;
        state.waveStartedAt = wave * 1000;
        state.lives = 2;
        planner.planWaveObjects(state, settings);
        trace.push([state.waveObjects, state.zombiePlan,
            state.encounterRandomState, state.waveNovelty]);
        for (const event of state.waveObjects) {
            state.encounterExposure[event.type] = (state.encounterExposure[event.type] || 0) + 1;
            state.encounterLastSeen[event.card] = wave;
            if (['medkit', 'scout'].includes(event.type)) state.lastAidWave = wave;
        }
        for (const zombie of state.zombiePlan)
            state.encounterExposure[zombie.type] = (state.encounterExposure[zombie.type] || 0) + 1;
    }
    return crypto.createHash('sha256').update(JSON.stringify(trace)).digest('hex');
}

test('AR-14: 50 oleadas conservan las trazas anteriores para tres semillas', () => {
    assert.equal(campaign(1, false),
        '41902f1e5328b35b08d39375780fde31d281e707b962cd627d4322b1f8a97d62');
    assert.equal(campaign(7391, false),
        '48d3df3115d53928372bb780b43b7b118ac51429d69e074cf7085661c774b739');
    assert.equal(campaign(998723, true),
        '7483c251f7b0aa075530b848dc4c55175cafc43c89ca89cbbb6ed21fc3ab45a7');
});

test('AR-14: las entradas esperan a su turno y a la barricada', () => {
    const state = { zombiesSpawned: 0, zombiesPerWave: 10, waveObjects: [] };
    const event = { type: 'gate', progress: 0.5, due: 2000, afterBarrier: true };
    const barrier = { type: 'barricade', done: false, enteredAt: 1000 };
    state.waveObjects = [event, barrier];
    assert.equal(planner.isEventDue(event, state, 1500, 1300), false);
    assert.equal(planner.isEventDue(event, state, 2500, 1300), false);
    barrier.done = true;
    assert.equal(planner.isEventDue(event, state, 2200, 1300), false);
    assert.equal(planner.isEventDue(event, state, 2500, 1300), true);
    state.zombiesSpawned = 5;
    assert.equal(planner.isEventDue({ ...event, afterBarrier: false }, state, 1500, 1300), true);
});

test('AR-14: la aparicion actualiza introduccion y descanso al hacerse visible', () => {
    const state = { currentWave: 6, encounterExposure: {}, encounterLastSeen: {}, lastAidWave: -100 };
    planner.recordEncounterSeen(state, { type: 'scout', card: 'scout' });
    assert.equal(state.encounterExposure.scout, 1);
    assert.equal(state.encounterLastSeen.scout, 6);
    assert.equal(state.lastAidWave, 6);
    planner.recordEncounterSeen(state, { type: 'spikes', card: 'spikes' });
    assert.equal(state.lastAidWave, 6);
});

test('AR-14: el jefe aplaza pendientes y la siguiente ronda conserva su horario', () => {
    const pending = { type: 'road', due: 300, expires: 5800, retryAt: 350,
        done: false };
    const visible = { type: 'gate', done: true, seen: true, due: 100 };
    const supply = { type: 'supply', guaranteed: true, done: false, due: 100 };
    const state = { waveObjects: [pending, visible, supply], deferredEncounters: [] };
    assert.deepEqual(planner.prepareCarriedEncounters(state, true, 600, 550), []);
    assert.deepEqual(state.deferredEncounters, [pending]);
    state.waveObjects = [];
    const carry = planner.prepareCarriedEncounters(state, false, 2000, 550);
    assert.deepEqual(carry, [pending]);
    assert.equal(pending.due, 2550);
    assert.equal(pending.expires, 8050);
    assert.equal(pending.retryAt, 0);
    assert.deepEqual(state.deferredEncounters, []);
});
