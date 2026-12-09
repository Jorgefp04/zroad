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
    OBJECT_ENTRY_START_FRACTION: 0.25, OBJECT_ENTRY_SPREAD_FRACTION: 0.55,
    FAST_FIRST_WAVE: 4, TOUGH_FIRST_WAVE: 6,
    BOSS_WAVE: 5, BOSS_WIDTH: 80, TRAFFIC_GAP: 6,
    PICKUP_TYPES: { RAPID_FIRE: 0, DAMAGE: 1, SPEED: 2 },
    POWERUP_DAMAGE_CHANCE: 0.45, POWERUP_SPEED_CHANCE: 0.45
};

function campaign(seed, magnet) {
    const state = createMatchState({ initialZombies: 6, initialZombieHealth: 1,
        initialSpawnInterval: 1600, baseFireRate: 250, startingLives: 3,
        shotSoundCooldown: 80 });
    state.encounterSeed = seed;
    state.encounterRandomState = seed;
    state.bossUpgrades.magnet = magnet ? 1 : 0;
    const trace = [];
    for (let wave = 1; wave <= 50; wave++) {
        state.currentWave = wave;
        state.zombiesPerWave = wave % 5 === 0
            ? Math.min(3, 1 + Math.floor((wave - 5) / 10)) : 6 + (wave - 1) * 3;
        state.spawnInterval = Math.max(400, 1600 - (wave - 1) * 90);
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

test('JG-107 botiquines: porcentaje por oleada y mejora absoluta del imán', () => {
    assert.equal(planner.medkitChance(1), 0.25);
    assert.equal(planner.medkitChance(4), 0.25);
    assert.equal(planner.medkitChance(5).toFixed(2), '0.24');
    assert.equal(planner.medkitChance(19), 0.10);
    assert.equal(planner.medkitChance(50, true), 0.25);
    for (const [wave, magnet] of [[1, false], [5, false], [30, false], [30, true]]) {
        let offered = 0;
        for (let seed = 1; seed <= 2000; seed++) {
            const state = createMatchState({ initialZombies: 7, initialZombieHealth: 1,
                initialSpawnInterval: 2000, baseFireRate: 250, startingLives: 3,
                shotSoundCooldown: 80 });
            state.encounterRandomState = seed;
            state.currentWave = wave;
            state.bossUpgrades.magnet = magnet ? 1 : 0;
            planner.planWaveObjects(state, settings);
            const events = state.waveObjects.filter(event => event.type === 'medkit');
            assert.ok(events.length <= 1);
            offered += events.length;
        }
        assert.ok(Math.abs(offered / 2000 - planner.medkitChance(wave, magnet)) < 0.04,
            `oleada ${wave}, imán ${magnet}: ${offered}/2000`);
    }
});

test('JG-105 médicos infrecuentes y botiquín al matarlos en una de cada cuatro semillas', () => {
    for (const [wave, expected] of [[9, 0], [12, 0.15], [25, 0.35]]) {
        let offered = 0;
        for (let seed = 1; seed <= 2000; seed++) {
            const state = createMatchState({ initialZombies: 25, initialZombieHealth: 2,
                initialSpawnInterval: 1000, baseFireRate: 250, startingLives: 3,
                shotSoundCooldown: 80 });
            state.currentWave = wave;
            state.encounterRandomState = seed;
            planner.planWaveObjects(state, settings);
            const doctors = state.zombiePlan.filter(entry => entry.type === 'medic').length +
                state.waveObjects.filter(event => event.type === 'medic').length;
            assert.ok(doctors <= 1, 'máximo un médico por oleada');
            offered += doctors;
        }
        assert.ok(Math.abs(offered / 2000 - expected) < 0.05,
            `oleada ${wave}: ${offered}/2000`);
    }
    const baseline = Array.from({ length: 2000 }, (_, index) =>
        planner.medicDropRoll(index + 1, 25, 1)).filter(roll => roll < 0.25).length;
    const magnet = Array.from({ length: 2000 }, (_, index) =>
        planner.medicDropRoll(index + 1, 25, 1)).filter(roll => roll < 0.40).length;
    assert.ok(Math.abs(baseline / 2000 - 0.25) < 0.04);
    assert.ok(Math.abs(magnet / 2000 - 0.40) < 0.04);
});

test('AR-14: 50 oleadas reproducibles con semillas e imán distintos', () => {
    assert.equal(campaign(1, false), campaign(1, false));
    assert.notEqual(campaign(1, false), campaign(7391, false));
    assert.notEqual(campaign(998723, true), campaign(998723, false));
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

test('JG-91: 200 semillas introducen túneles con daño gradualmente y dejan rutas libres', () => {
    let encounters = 0;
    for (let seed = 1; seed <= 200; seed++) {
        const state = createMatchState({ initialZombies: 7, initialZombieHealth: 1,
            initialSpawnInterval: 2000, baseFireRate: 250, startingLives: 3,
            shotSoundCooldown: 80 });
        state.encounterSeed = seed;
        state.encounterRandomState = seed;
        state.currentWave = seed % 2 ? 11 : 21;
        state.zombiesPerWave = 60;
        state.spawnInterval = 500;
        state.zombiesSpeed = 2.5;
        state.waveStartedAt = 1000;
        state.closedLane = seed % 3 === 0 ? 0 : seed % 3 === 1 ? 4 : undefined;
        state.encounterExposure = { road: 2, spikes: 2, gate: 2, barricade: 2,
            scout: 2, fast: 2, tough: 2 };
        planner.planWaveObjects(state, settings);
        const signature = JSON.stringify(state.waveObjects);
        const again = createMatchState({ initialZombies: 7, initialZombieHealth: 1,
            initialSpawnInterval: 2000, baseFireRate: 250, startingLives: 3,
            shotSoundCooldown: 80 });
        Object.assign(again, { encounterSeed: seed, encounterRandomState: seed,
            currentWave: state.currentWave, zombiesPerWave: 60, spawnInterval: 500,
            zombiesSpeed: 2.5, waveStartedAt: 1000, closedLane: state.closedLane,
            encounterExposure: { ...state.encounterExposure } });
        planner.planWaveObjects(again, settings);
        assert.equal(JSON.stringify(again.waveObjects), signature);
        for (const event of state.waveObjects.filter(event => event.tunnelSpikes)) {
            encounters++;
            assert.equal(event.roadKind, 'tunnel');
            const first = Math.min(2, event.lane);
            const spikeLane = first + event.tunnelSpikes.laneOffset;
            assert.notEqual(spikeLane, state.closedLane);
            assert.ok([48, 72, 96].includes(event.tunnelSpikes.columns * 24));
            assert.ok(event.tunnelSpikes.rows >= 1 && event.tunnelSpikes.rows <= 3);
            assert.ok(event.due >= state.waveStartedAt);
            assert.ok([0, 1, 2].filter(lane => first + lane !== state.closedLane &&
                first + lane !== spikeLane).length >= 1);
            assert.equal(state.waveObjects.some(other => other.type === 'spikes'), false);
        }
    }
    assert.ok(encounters > 0);
});

test('JG-139: cajas, botiquines y tramos varian su entrada sin adelantarse a zombis', () => {
    const bins = { supply: new Set(), medkit: new Set(), road: new Set() };
    let roads = 0;
    for (let seed = 1; seed <= 500; seed++) {
        const state = createMatchState({ initialZombies: 6, initialZombieHealth: 1,
            initialSpawnInterval: 1600, baseFireRate: 250, startingLives: 3,
            shotSoundCooldown: 80 });
        Object.assign(state, { encounterSeed: seed, encounterRandomState: seed,
            currentWave: 16, zombiesPerWave: 51, spawnInterval: 500,
            zombiesSpeed: 2.4, waveStartedAt: 1000,
            encounterExposure: { road: 2, spikes: 2, barricade: 2, scout: 2, gate: 2,
                fast: 2, tough: 2 } });
        planner.planWaveObjects(state, settings);
        const duration = state.zombiesPerWave * state.spawnInterval;
        for (const event of state.waveObjects.filter(e => bins[e.type])) {
            const fraction = (event.due - state.waveStartedAt) / duration;
            assert.ok(fraction >= 0.25 && fraction <= 0.8, `${event.type}: ${fraction}`);
            assert.equal(planner.isEventDue(event, state, event.due - 1, 0), false);
            bins[event.type].add(Math.min(2, Math.floor((fraction - 0.25) / 0.55 * 3)));
            if (event.type === 'road') roads++;
        }
        const supply = state.waveObjects.find(e => e.guaranteed);
        assert.ok(supply && !supply.expires);
        assert.equal(supply.progress, Infinity);
        const medkit = state.waveObjects.find(e => e.type === 'medkit');
        if (medkit) assert.ok(Math.abs(supply.due - medkit.due) >= 1200);
    }
    assert.ok(roads > 20, `tramos encontrados: ${roads}`);
    for (const [type, positions] of Object.entries(bins))
        assert.deepEqual([...positions].sort(), [0, 1, 2], `${type} debe aparecer temprano, a mitad y tarde`);
});

test('JG-139: un tramo tardio se conserva si acaba pronto la ronda o interviene un jefe', () => {
    const road = { type: 'road', card: 'road', cost: 2, due: 16000, expires: 21500,
        progress: Infinity, done: false, offeredWave: 6 };
    const state = { waveObjects: [road], deferredEncounters: [] };
    assert.deepEqual(planner.prepareCarriedEncounters(state, true, 6000, 550), []);
    state.waveObjects = [];
    assert.deepEqual(planner.prepareCarriedEncounters(state, false, 9000, 550), [road]);
    assert.equal(road.due, 16000);
    assert.equal(road.expires, 21500);
    state.waveObjects = [road];
    assert.deepEqual(planner.prepareCarriedEncounters(state, false, 17000, 550), [road]);
    assert.equal(road.due, 17550);
    assert.equal(road.expires, 23050);
});

test('JG-139: en rondas de jefe el botiquin espera a que el jefe entre y no hay caja', () => {
    for (let seed = 1; seed <= 120; seed++) {
        const state = createMatchState({ initialZombies: 6, initialZombieHealth: 1,
            initialSpawnInterval: 1600, baseFireRate: 250, startingLives: 3,
            shotSoundCooldown: 80 });
        Object.assign(state, { currentWave: 5, zombiesPerWave: 1,
            waveStartedAt: 1000, encounterRandomState: seed });
        planner.planWaveObjects(state, settings);
        assert.ok(!state.waveObjects.some(event => event.guaranteed));
        for (const medkit of state.waveObjects.filter(event => event.type === 'medkit'))
            assert.ok(medkit.due >= state.waveStartedAt + 2560);
    }
});

test('JG-137: jefe generador aparece por semilla desde la ronda diez y solo una vez', () => {
    let generators = 0;
    for (let seed = 1; seed <= 400; seed++) {
        const state = createMatchState({ initialZombies: 6, initialZombieHealth: 1,
            initialSpawnInterval: 1600, baseFireRate: 250, startingLives: 3,
            shotSoundCooldown: 80 });
        Object.assign(state, { currentWave: 25, zombiesPerWave: 3,
            encounterRandomState: seed });
        planner.planWaveObjects(state, settings);
        const plan = JSON.stringify(state.zombiePlan);
        state.encounterRandomState = seed;
        planner.planWaveObjects(state, settings);
        assert.equal(JSON.stringify(state.zombiePlan), plan);
        const chosen = state.zombiePlan.filter(boss => boss.style === 'generator');
        assert.ok(chosen.length <= 1);
        if (chosen.length) assert.equal(state.zombiePlan[0].style, 'generator');
        generators += chosen.length;
    }
    assert.ok(generators > 80 && generators < 200, `generadores: ${generators}`);
});

test('JG-140: uno de cada cuatro tuneles elegibles ofrece dano con pinchos y ruta libre', () => {
    let tunnels = 0;
    let rewards = 0;
    for (let seed = 1; seed <= 2200; seed++) {
        const state = createMatchState({ initialZombies: 6, initialZombieHealth: 1,
            initialSpawnInterval: 1600, baseFireRate: 250, startingLives: 3,
            shotSoundCooldown: 80 });
        Object.assign(state, { currentWave: seed % 2 ? 16 : 21,
            zombiesPerWave: 60, spawnInterval: 400, zombiesSpeed: 2.5,
            encounterRandomState: seed,
            closedLane: seed % 3 === 0 ? 0 : seed % 3 === 1 ? 4 : undefined,
            encounterExposure: { road: 2, spikes: 2, gate: 2, barricade: 2,
                scout: 2, fast: 2, tough: 2 } });
        planner.planWaveObjects(state, settings);
        const signature = JSON.stringify(state.waveObjects);
        state.encounterRandomState = seed;
        planner.planWaveObjects(state, settings);
        assert.equal(JSON.stringify(state.waveObjects), signature);
        for (const event of state.waveObjects.filter(e => e.roadKind === 'tunnel')) {
            const start = Math.min(2, event.lane);
            const outside = [start - 1, start + 3].filter(lane =>
                lane >= 0 && lane < 5 && lane !== state.closedLane);
            if (outside.length) tunnels++;
            else assert.equal(event.tunnelReward, undefined);
            if (!event.tunnelReward) continue;
            rewards++;
            const { lane, offsetY, spikeOffsetY } = event.tunnelReward;
            assert.equal(offsetY, 245);
            assert.equal(spikeOffsetY, 290);
            assert.ok(outside.includes(lane));
            assert.ok(lane < start || lane > start + 2);
            assert.notEqual(lane, state.closedLane);
            assert.ok([0, 1, 2].some(offset => start + offset !== state.closedLane));
        }
    }
    assert.ok(tunnels > 200, `tuneles: ${tunnels}`);
    assert.ok(Math.abs(rewards / tunnels - 0.25) < 0.04,
        `premios ${rewards}/${tunnels}`);
});
