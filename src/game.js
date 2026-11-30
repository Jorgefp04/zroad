// ============ CONFIGURACIÓN GLOBAL ============
const BEST_SCORE_KEY = 'zombie-defense.best-score';
const EFFECT_VOLUME_KEY = 'zombie-defense.effect-volume';
const GAME_WIDTH = 520;
const GAME_HEIGHT = 700;
const SIMULATION_HZ = 60;
const SIMULATION_STEP_MS = 1000 / SIMULATION_HZ;
const MAX_FRAME_DELTA_MS = 250;
const PLAYER_SPEED = 5;
const EDGE_HOLD_MS = 250;
const EDGE_HOLD_REDUCTION_MS = 75;
const MIN_EDGE_HOLD_MS = 75;
const FORMATION_HINT_MS = 300;
const FORMATION_PROFILES = {
    balanced: { width: 18, spacing: 22, rowGap: 46 },
    compact: { width: 16, spacing: 20, rowGap: 42 },
    wide: { width: 20, spacing: 21, rowGap: 50 }
};
const requestedFormation = typeof document === 'object'
    ? document.getElementById('game')?.dataset.formation : undefined;
const formation = Object.hasOwn(FORMATION_PROFILES, requestedFormation)
    ? FORMATION_PROFILES[requestedFormation] : FORMATION_PROFILES.wide;
const PLAYER_WIDTH = formation.width;
const PLAYER_HEIGHT = 37;
const BULLET_SPEED = 900;
const BULLET_WIDTH = 5;
// A 60 Hz la bala avanza 15 px por paso. La estela une las posiciones visibles.
const BULLET_HEIGHT = 18;
const BASE_FIRE_RATE = 250;
const MIN_FIRE_RATE = 60;
const STARTING_LIVES = 3;
const HIT_FEEDBACK_DURATION = 100;
const PARTICLE_COUNT = 5;
const AUDIO_SHOT_COOLDOWN = 80;
const EFFECT_VOLUME_LEVELS = [1, 0.5, 0.25];
const ZOMBIE_WIDTH = 30;
const ZOMBIE_HEIGHT = 45;
const ZOMBIE_BASE_HEALTH = 1;
const ZOMBIE_HEALTH_PER_WAVE = 1;
// La velocidad anterior de la oleada 8 se alcanza ahora en la 50.
const ZOMBIE_SPEED_PER_WAVE = 0.3 / 7;
const FAST_FIRST_WAVE = 4;
const TOUGH_FIRST_WAVE = 6;
const MIXED_HORDE_FIRST_WAVE = 8;
const BOSS_WAVE = 5;
const BOSS_MAX_SIMULTANEOUS = 3;
const BOSS_SHOT_INTERVAL_MS = 1500;
const BOSS_SHOT_SPEED = 3.2;
const BOSS_PATROL_SPEED = 2.4;
const BOSS_REWARD = 200;
const ZOMBIE_REWARD = 10;
const ZOMBIE_TYPES = {
    normal: { width: ZOMBIE_WIDTH, height: ZOMBIE_HEIGHT, color: 0xff0000, speed: 1, bonusHealth: 0 },
    fast: { width: 28, height: 48, color: 0xff8844, speed: 1.65, bonusHealth: 0 },
    tough: { width: 42, height: 38, color: 0xaa44ff, speed: 0.7, bonusHealth: 2 },
    boss: { width: 80, height: 70, color: 0x9955dd, speed: 0.35, bonusHealth: 50 }
};
const INITIAL_ZOMBIES_PER_WAVE = 7;
const ZOMBIES_PER_WAVE_INCREASE = 3;
const ZOMBIE_SPAWN_LANES = 5;
const PAIRED_ZOMBIE_FIRST_WAVE = 7;
const CONCENTRATED_WAVE_INTERVAL = 4;
const HORDE_MEMBER_INTERVAL = 620;
const EARLY_HORDE_MEMBER_INTERVAL = 850;
const TRAFFIC_GAP = 6;
const TRAFFIC_RETRY_MS = 150;
const WAVE_OBJECT_MIN_DURATION_MS = 8000;
const ENCOUNTER_WINDOW_MS = 4500;
const TACTICAL_FIRST_WAVE = 6;
const TACTICAL_REWARD_DELAY_MS = 1300;
const DENSE_COLLISION_MIN_ENEMIES = 8;
const ENTRY_WARNING_MS = 550;
const BOSS_ENTRY_WARNING_MS = 2000;
const MIN_ENTRY_WARNING_MS = 250;
const SPIKE_FIRST_WAVE = 3;
const BARRICADE_FIRST_WAVE = 4;
const BARRICADE_WIDTH = 66;
const BARRICADE_HEIGHT = 30;
const BARRICADE_SPEED = 1.8;
const BARRICADE_BASE_HEALTH = 10;
const ROAD_OBSTACLES = {
    log: { width: BARRICADE_WIDTH, height: BARRICADE_HEIGHT, texture: 'barricade' },
    car: { width: 54, height: 94, texture: 'road-car' },
    tire: { width: 28, height: 28, texture: 'road-tire', round: true, health: 1 },
    cone: { width: 24, height: 24, texture: 'road-cone', round: true, health: 1 }
};
const ROAD_OBSTACLE_ORDER = ['car', 'tire', 'cone', 'log'];
const LIGHT_OBSTACLE_INTERVAL_MS = 2400;
const LIGHT_OBSTACLE_ORDER = ['cone', 'tire'];
const BARREL_SIZE = 26;
const BARREL_HEALTH = 2;
const BARREL_RADIUS = 110;
const BARREL_DAMAGE = 10;
const BARREL_OFFSET_X = 54;
const BARREL_OFFSET_Y = -65;
const SPIKE_WIDTHS = [48, 72, 96];
const SPIKE_HEIGHT = 30;
const ROAD_DAMAGE_CELL_WIDTH = 24;
const ROAD_DAMAGE_MAX_ROWS = 5;
const SPIKE_SPEED = 2;
const SPIKE_WARNING_DISTANCE = 96;
const BASE_SPAWN_INTERVAL = 2000;
const SPAWN_INTERVAL_REDUCTION = 100;
const MIN_SPAWN_INTERVAL = 500;
const POWERUP_SIZE = 25;
const SUPPLY_ENTRY_MIN_MS = 600;
const SUPPLY_ENTRY_SPREAD_MS = 600;
const SUPPLY_ENTRY_DURATION_FRACTION = 0.12;
const POWERUP_FALL_SPEED = 3;
const PICKUP_TYPES = { RAPID_FIRE: 0, DAMAGE: 1, SPEED: 2, MEDKIT: 3, PIERCING: 4 };
const EARLY_POWERUP_FIRST_WAVE = 2;
const POWERUP_FALLBACK_MS = 3500;
const POWERUP_DAMAGE_CHANCE = 0.45;
const POWERUP_SPEED_CHANCE = 0.45;
const MEDKIT_FIRST_WAVE = 3;
const MEDKIT_MARKER_Y = 340;
const MEDKIT_MARKER_DISTANCE = 135;
const PICKUP_ENTRY_Y = 190;
const PIERCING_DURATION = 3000;
const PIERCING_TARGETS = 2;
const RAPID_FIRE_DURATION = 5000;
const RAPID_FIRE_MULTIPLIER = 3;
const GAME_OVER_THRESHOLD = GAME_HEIGHT - 80;
const SOLDIERS_PER_ROW = 8;
const MAX_FORMATION_WIDTH = GAME_WIDTH / 3;
const SOLDIER_SPACING = Math.min(formation.spacing,
    Math.floor((MAX_FORMATION_WIDTH - PLAYER_WIDTH) / (SOLDIERS_PER_ROW - 1)));
const MAX_SOLDIER_ROWS = 3;
const MAX_SOLDIERS = SOLDIERS_PER_ROW * MAX_SOLDIER_ROWS;
const BOSS_SOLDIER_LIMIT_INCREASE = 2;
const SOLDIER_ROW_GAP = formation.rowGap;
const SINGLE_ROW_BOTTOM_MARGIN = 50;
const SCOUT_ENTRY_MS = 6500;
const SCOUT_WAVE_INTERVAL = 3;
const SCOUT_WARNING_MS = 1200;
const SCOUT_SPEED = 1.5;
const SCOUT_Y = GAME_HEIGHT - SINGLE_ROW_BOTTOM_MARGIN;
const SCOUT_EDGE_Y = SCOUT_Y - 220;
const MULTI_ROW_BOTTOM_MARGIN = 22;
const COMPACT_ROW_GAP = PLAYER_HEIGHT + 3;
const GATE_WIDTHS = [56, 72, 88];
const GATE_HEIGHT = 32;
const GATE_FADE_DISTANCE = 80;
const SOLDIER_POWERUP_SPEED = 2;
const ROAD_TILE_HEIGHT = 128;
const ROAD_SECTION_HEIGHT = 380;
const ROAD_SECTION_KINDS = ['cut', 'tunnel', 'rail', 'bridge'];
const BRIDGE_HEALTH = 3;
const BRIDGE_OPEN_MS = 6000;
const BRIDGE_WARNING_MS = 1800;
const BRIDGE_TARGET_HEIGHT = 28;
const SOLDIER_STEP_TICKS = 9;
const GATE_IDEAL_NET_RECRUITS = 2;
const GATE_THIRD_ROW_RESISTANCE = 2;
const GATE_FIRING_CLEARANCE = 10;
const EARLY_GATE_LAST_WAVE = 3;
const EARLY_GATE_AIM_FRACTION = 0.76;
const ENCOUNTER_THREAT_START = 6;
const ENCOUNTER_THREAT_MAX = 14;
const ENCOUNTER_THREAT_RAMP_WAVES = 30;
const ENCOUNTER_RETRY_LIMIT_MS = 5500;
const ENCOUNTER_AID_REST_WAVES = 2;
const DECOY_DURATION_MS = 4500;
const DECOY_TARGET_MS = 7000;
const DECOY_SIZE = 32;
const ENCOUNTER_CATALOG = [
    { id: 'rest', pieces: [], cost: 0, early: 3, late: 2, needs: [], minWave: 1, space: 0, lead: 0 },
    { id: 'gate', pieces: ['gate'], cost: 1, early: 5, late: 2, needs: [], minWave: 2, space: 88, lead: 1200 },
    { id: 'spikes', pieces: ['spikes'], cost: 2, early: 3, late: 2, needs: [], minWave: 3, space: 96, lead: 1600 },
    { id: 'barrier', pieces: ['barricade'], cost: 2, early: 3, late: 2, needs: [], minWave: 4, space: 66, lead: 1400 },
    { id: 'road', pieces: ['road'], cost: 2, early: 2, late: 2, needs: [], minWave: 6,
        space: 208, lead: 2200, restWaves: 1, incompatible: ['spike_horde'] },
    { id: 'aid', pieces: ['medkit'], cost: 1, early: 2, late: 2, needs: [], minWave: 3, space: 25, lead: 1200, restWaves: 2 },
    { id: 'scout', pieces: ['scout'], cost: 1, early: 2, late: 2, needs: [], minWave: 3, space: 20, lead: 1200, restWaves: 2 },
    { id: 'decoy', pieces: ['decoy'], cost: 2, early: 2, late: 3, needs: [], minWave: 7, space: 32, lead: 1800, restWaves: 1 },
    // JG-88: { id: 'spike_horde', pieces: ['spikes'], cost: 3, early: 0, late: 5, needs: ['spikes'], minWave: 7,
    //     space: 96, lead: 2200, horde: true, incompatible: ['road'] },
    { id: 'log_barrel', pieces: ['barricade'], cost: 4, early: 0, late: 4, needs: ['barricade'], minWave: 8, space: 120, lead: 2200, barrel: true },
    // JG-88: { id: 'horde_reward', pieces: ['gate'], cost: 3, early: 0, late: 5, needs: ['gate'], minWave: 8,
    //     space: 88, lead: 2200, horde: true }
].map(card => ({ incompatible: [], restWaves: 0, ...card }));

// ============ CONFIG PHASER ============
const config = {
    type: Phaser.AUTO,
    width: GAME_WIDTH,
    height: GAME_HEIGHT,
    parent: 'game',
    scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
    physics: {
        default: 'arcade',
        arcade: { gravity: { y: 0 }, fps: SIMULATION_HZ, customUpdate: true, debug: false }
    },
    scene: { preload, create, update }
};

const game = new Phaser.Game(config);

// ============ VARIABLES GLOBALES ============
let players, cursors, bullets, zombies, powerups;
let scoreText, waveText, powerupText, statsText, gameOverText, restartText, soldiersText, livesText;
let piercingText;
let menuOverlay, soundText, rapidFireText, pauseButton, pauseLabel;
let match;
let bestScore = 0;
let finalBestScoreText, recordProgressText;
let soldierPowerups = [];
let spikeStrip = null;
let barricade = null;
let nextLightObstacleAt = LIGHT_OBSTACLE_INTERVAL_MS;
let lightObstacleIndex = 0;
let barrel = null;
let scout = null;
let scoutWarning = null;
let bossShots = [];
let decoy = null;
let scoutEnteredThisWave = false;
let effectVolumeIndex = readEffectVolumeIndex();
let volumeText, recordDifferenceText, finalStatsText;
let motionText, menuMotionText, entryMarker, medkitMarker;
let menuVolumeText;
let formationHint;
let roadTiles = [];
let roadOffset = 0;
let roadSection = null;
const motionPreference = typeof window === 'undefined'
    ? null : window.matchMedia?.('(prefers-reduced-motion: reduce)');
let reducedMotion = motionPreference?.matches ?? false;
const motionModes = ['system', 'reduced', 'full'];
let motionMode = 'system';
let audioContext = null; // Recurso de audio del navegador; se conserva entre reinicios de escena.

function preload() {}

function create() {
    resetGameState();
    createGameTextures.call(this);
    createBackdrop.call(this);
    createPlayers.call(this);
    createGroups.call(this);
    setupCollisions.call(this);
    setupControls.call(this);
    createUI.call(this);
    setupMotionPreference.call(this);
    createStartMenu.call(this);
}

function update(_time, delta = SIMULATION_STEP_MS) {
    if (match.gameOver || !match.gameStarted || match.pausedAt !== null) return;

    match.pendingTime += Math.max(0, Math.min(delta, MAX_FRAME_DELTA_MS));
    while (match.pendingTime + 1e-8 >= SIMULATION_STEP_MS && !match.gameOver) {
        match.pendingTime = Math.max(0, match.pendingTime - SIMULATION_STEP_MS);
        match.simulationTick++;
        stepSimulation.call(this);
    }
}

function simulationTime() {
    return match.simulationTick * SIMULATION_STEP_MS;
}

function stepSimulation() {
    this.physics.world.singleStep();
    if (match.gameOver) return;
    const time = simulationTime();
    updateRapidFire(time);
    updatePiercing(time);
    updateRoadVisuals();
    updateRoadSection.call(this, time);
    if (match.gameOver) return;
    updateSoldierMotionVisuals();
    handlePlayersMovement.call(this);
    if (match.gameOver) return;
    handlePlayersShooting.call(this, time);
    updateWaveObjects.call(this, time);
    updateDecoy(time);
    handleZombieSpawning.call(this, time);
    updateLightObstacles.call(this, time);
    updateEntryWarning(time);
    updateEntities.call(this);
    updateBossShots.call(this, time);
    recordVisibleEncounters();
    checkWaveComplete.call(this);
    if (match.gameOver) return; // No procesar impactos después de perder la última vida.
    updateScout.call(this, time);
    handleBulletCollisions.call(this);
    cleanupOffscreenBullets();
}

// ============ FUNCIONES DE INICIALIZACIÓN ============

function resetGameState() {
    clearRoadSection();
    roadOffset = 0;
    roadTiles.forEach((tile, index) => tile.setPosition(GAME_WIDTH / 2,
        (index - 1) * ROAD_TILE_HEIGHT));
    formationHint = null;
    match = createMatchState({
        initialZombies: INITIAL_ZOMBIES_PER_WAVE,
        initialZombieHealth: ZOMBIE_BASE_HEALTH,
        initialSpawnInterval: BASE_SPAWN_INTERVAL,
        baseFireRate: BASE_FIRE_RATE,
        startingLives: STARTING_LIVES,
        shotSoundCooldown: AUDIO_SHOT_COOLDOWN
    });
    const requestedSeed = typeof location === 'object' ? Number(new URLSearchParams(location.search).get('seed')) : NaN;
    match.encounterSeed = Number.isSafeInteger(requestedSeed) && requestedSeed > 0
        ? requestedSeed >>> 0 : (Math.random() * 0x100000000) >>> 0;
    match.encounterRandomState = match.encounterSeed || 1;
    bestScore = Math.max(bestScore, readBestScore());
    soldierPowerups = [];
    spikeStrip = null;
    barricade = null;
    nextLightObstacleAt = LIGHT_OBSTACLE_INTERVAL_MS;
    lightObstacleIndex = 0;
    barrel = null;
    scout = null;
    scoutWarning = null;
    bossShots = [];
    decoy = null;
    scoutEnteredThisWave = false;
    menuOverlay = null;
    menuMotionText = null;
    menuVolumeText = null;
    soundText = null;
    rapidFireText = null;
    piercingText = null;
}

function encounterRandom() {
    let state = match.encounterRandomState;
    state ^= state << 13; state ^= state >>> 17; state ^= state << 5;
    match.encounterRandomState = state >>> 0;
    return match.encounterRandomState / 0x100000000;
}

function encounterChoice(items, weight) {
    let roll = encounterRandom() * items.reduce((sum, item) => sum + weight(item), 0);
    return items.find(item => (roll -= weight(item)) < 0) ?? items.at(-1);
}

function readBestScore() {
    try {
        const value = Number(window.localStorage.getItem(BEST_SCORE_KEY));
        return Number.isSafeInteger(value) && value > 0 ? value : 0;
    } catch {
        return 0;
    }
}

function saveBestScore(value) {
    try {
        window.localStorage.setItem(BEST_SCORE_KEY, String(value));
    } catch {
        // El record sigue disponible en memoria durante esta sesion.
    }
}

function createGameTextures() {
    if (this.textures.exists('soldier')) return;

    const art = this.add.graphics();
    const center = PLAYER_WIDTH / 2;
    for (const phase of [0, -1, 1]) {
        art.clear();
        art.fillStyle(0x172a2c).fillRoundedRect(2, 13, PLAYER_WIDTH - 4, 20, 3);
        // Sólo cambian los pies dentro de la misma textura y del mismo cuerpo.
        art.fillStyle(0x0c171b).fillRect(center - 5, 29 + phase * 2, 4, 6)
            .fillRect(center + 1, 29 - phase * 2, 4, 6);
        art.fillStyle(0x647d58).fillRoundedRect(1, 14, PLAYER_WIDTH - 2, 13, 4);
        art.fillStyle(0x344c41).fillRoundedRect(center - 5, 14, 10, 13, 2);
        art.fillStyle(0x97ad76).fillRect(center - 4, 20, 3, 4).fillRect(center + 1, 20, 3, 4);
        art.fillStyle(0xc49a73).fillCircle(center - 2, 12, 4);
        art.fillStyle(0x273a32).fillRoundedRect(center - 8, 4, 12, 10, 4);
        art.fillStyle(0xa5b87d).fillRoundedRect(center - 7, 4, 10, 7, 3);
        art.fillStyle(0x38544f).fillRect(center - 7, 10, 10, 2);
        art.fillStyle(0x101d23).fillRoundedRect(center + 3, 1, 4, 19, 1);
        art.fillStyle(0x9bafaf).fillRect(center + 4, 2, 1, 12);
        art.fillStyle(0xc49a73).fillRect(center + 3, 15, 4, 3);
        art.generateTexture(phase === 0 ? 'soldier' : 'soldier-step-' + phase, PLAYER_WIDTH, PLAYER_HEIGHT);
    }

    for (const [type, { width, height, color }] of Object.entries(ZOMBIE_TYPES)) {
        const fast = type === 'fast';
        const boss = type === 'boss';
        const broad = type === 'tough' || boss;
        const headX = width * (fast ? 0.66 : 0.49);
        const headY = height * 0.61;
        const head = Math.min(boss ? 14 : 9, width * 0.23);
        const shoulder = width * (broad ? 0.17 : 0.24);
        const skin = fast ? 0xa5a969 : 0x8ba978;

        art.clear();
        art.fillStyle(0x241d29).fillRoundedRect(width * 0.26, height * 0.08, width * 0.19, height * 0.42, 3);
        art.fillRoundedRect(width * 0.55, height * 0.02, width * 0.18, height * 0.46, 3);
        art.fillStyle(0x32283a).fillRoundedRect(shoulder - 2, height * 0.22, width - 2 * shoulder + 4, height * 0.43, 5);
        art.fillStyle(color).fillRoundedRect(shoulder, height * 0.24, width - 2 * shoulder, height * 0.32, 4);
        art.fillTriangle(shoulder, height * 0.47, width * 0.45, height * 0.57, width * 0.24, height * 0.66);
        art.fillStyle(0x352336).fillTriangle(width * 0.41, height * 0.27, width * 0.54, height * 0.27,
            width * 0.47, height * 0.45);
        art.fillStyle(skin).fillRoundedRect(width * (fast ? 0.16 : 0.04), height * 0.48, width * 0.20,
            height * (fast ? 0.29 : 0.38), 4);
        art.fillRoundedRect(width * 0.78, height * 0.51, width * 0.20, height * 0.46, 4);
        if (broad) {
            art.fillStyle(0x503449).fillRoundedRect(1, height * 0.32, width * 0.25, height * 0.26, 4);
            art.fillRoundedRect(width * 0.74, height * 0.32, width * 0.25, height * 0.26, 4);
        }
        art.fillStyle(0x30372b).fillCircle(headX, headY, head + 1);
        art.fillStyle(skin).fillCircle(headX, headY + 1, head);
        art.fillStyle(0x2b292b).fillRect(headX - head * 0.60, headY, head * 1.20, 2);
        art.fillRect(headX - head * 0.24, headY + head * 0.55, head * 0.6, 2);
        art.fillStyle(0xfbe5ad).fillRect(headX - head * 0.52, headY, 2, 1);
        art.fillRect(headX + head * 0.36, headY, 2, 1);
        if (boss) {
            art.fillStyle(0xd4c492).fillTriangle(headX - 13, headY - 5, headX - 10, headY - 18, headX - 4, headY - 8);
            art.fillTriangle(headX + 4, headY - 8, headX + 10, headY - 18, headX + 13, headY - 5);
        }
        art.generateTexture('zombie-' + type, width, height);
    }
    for (const [style, color] of Object.entries({ brute: 0x9955dd, weaver: 0x56b5c7, spitter: 0xd7806b })) {
        const { width, height } = ZOMBIE_TYPES.boss;
        art.clear().fillStyle(0x292331).fillRoundedRect(4, 5, width - 8, height - 10, 13);
        art.fillStyle(color).fillRoundedRect(10, 13, width - 20, height - 25, 12);
        art.fillStyle(0x242632).fillCircle(27, 32, 8).fillCircle(53, 32, 8);
        art.fillStyle(0xf7ebbd).fillCircle(27, 32, 3).fillCircle(53, 32, 3);
        if (style === 'spitter') art.fillStyle(0x482329).fillCircle(40, 52, 10);
        else if (style === 'weaver') art.fillStyle(0xd5f3f2).fillTriangle(28, 3, 40, 19, 52, 3);
        else art.fillStyle(0xf2d99c).fillRect(16, 48, 48, 7);
        art.generateTexture('zombie-boss-' + style, width, height);
    }

    art.clear().fillStyle(0xffc86d, 0.45).fillRoundedRect(1, 8, BULLET_WIDTH - 2, 10, 1);
    art.fillStyle(0xffe5a4).fillRoundedRect(1, 0, BULLET_WIDTH - 2, 12, 1);
    art.generateTexture('bullet', BULLET_WIDTH, BULLET_HEIGHT);

    for (const width of GATE_WIDTHS) {
        const middle = width / 2;
        art.clear().fillStyle(0x101923).fillRect(4, 4, width - 8, GATE_HEIGHT - 8);
        art.fillStyle(0x97abb4).fillRect(2, 7, 2, 18).fillRect(width - 4, 7, 2, 18);
        art.fillStyle(0xf5cd8e).fillRect(middle - 7, 2, 14, 2).fillRect(middle - 7, GATE_HEIGHT - 4, 14, 2);
        art.generateTexture('gate-frame-' + width, width, GATE_HEIGHT);
    }

    for (const width of SPIKE_WIDTHS) for (let rows = 1; rows <= ROAD_DAMAGE_MAX_ROWS; rows++) {
        const height = SPIKE_HEIGHT * rows;
        // Parche de asfalto roto: forma parte del suelo, sin pinchos elevados.
        art.clear().fillStyle(0x333737).fillRect(0, 0, width, height);
        for (let y = 0; y < height; y += 15) for (let x = 0; x < width; x += 12) {
            const shift = (x * 7 + y * 3) % 7;
            art.fillStyle(0x121b1e).fillTriangle(x, y + 2, x + 12, y + 5, x + shift, y + 14);
            art.fillStyle(0x555953).fillTriangle(x + 2, y + 2, x + 10, y + 4, x + 6, y + 8);
            art.lineStyle(1, 0x929080).lineBetween(x + 2, y + 2, x + 10, y + 4);
            art.lineStyle(1, 0x080f13).lineBetween(x + 6, y + 8, x + 11, y + 14);
            art.fillStyle(0x777468).fillRect(x + shift, y + 11, 2, 2);
        }
        art.generateTexture('spike-strip-' + width + (rows === 1 ? '' : '-' + rows), width, height);
    }

    // Tronco tumbado: corteza longitudinal y secciones de madera, sin travesaños.
    art.clear().fillStyle(0x38271c).fillRoundedRect(0, 0, BARRICADE_WIDTH, BARRICADE_HEIGHT, 9);
    art.fillStyle(0x795035).fillRoundedRect(3, 2, BARRICADE_WIDTH - 6, BARRICADE_HEIGHT - 5, 8);
    art.fillStyle(0xa57549).fillRoundedRect(6, 3, BARRICADE_WIDTH - 12, 7, 3);
    for (const y of [8, 14, 21, 26]) {
        art.lineStyle(2, y === 8 ? 0xc09260 : 0x4d3325)
            .lineBetween(10, y, 25, y - 2).lineBetween(27, y - 2, 53, y);
    }
    art.lineStyle(2, 0x402c21).strokeEllipse(37, 14, 10, 5);
    art.lineStyle(1, 0xb18252).lineBetween(34, 13, 39, 14);
    for (const x of [6, BARRICADE_WIDTH - 6]) {
        art.fillStyle(0x503524).fillEllipse(x, 15, 12, 28);
        art.fillStyle(0xd2a36b).fillEllipse(x, 14, 9, 23);
        art.lineStyle(1, 0x94623c).strokeEllipse(x, 14, 5, 16);
        art.lineBetween(x, 5, x + 1, 13).lineBetween(x + 1, 13, x - 2, 19);
    }
    art.generateTexture('barricade', BARRICADE_WIDTH, BARRICADE_HEIGHT);

    const car = ROAD_OBSTACLES.car;
    art.clear().fillStyle(0x13191c).fillRoundedRect(0, 12, car.width, 70, 4);
    art.fillStyle(0x70594a).fillRoundedRect(3, 0, car.width - 6, car.height, 7);
    art.fillStyle(0xa08368).fillRoundedRect(7, 4, 40, 24, 4);
    art.fillStyle(0x253b43).fillRect(9, 29, 36, 14).fillRect(9, 65, 36, 12);
    art.fillStyle(0x887765).fillRect(8, 44, 38, 20);
    art.lineStyle(2, 0x292c2c).lineBetween(17, 30, 30, 42).lineBetween(30, 42, 38, 32);
    art.fillStyle(0xd8cba1).fillRect(7, 2, 8, 4).fillRect(39, 2, 8, 4);
    art.fillStyle(0x773c31).fillRect(7, 87, 8, 4).fillRect(39, 87, 8, 4);
    art.generateTexture(car.texture, car.width, car.height);
    // Neumático a ras del suelo: el centro queda transparente, no es un tapacubos.
    art.clear().lineStyle(8, 0x101416).strokeCircle(14, 14, 10);
    art.lineStyle(2, 0x586064).strokeCircle(14, 14, 10);
    for (let index = 0; index < 12; index++) {
        const angle = index * Math.PI / 6;
        art.lineStyle(2, 0x343c3f).lineBetween(
            14 + Math.cos(angle) * 11, 14 + Math.sin(angle) * 11,
            14 + Math.cos(angle + 0.12) * 13, 14 + Math.sin(angle + 0.12) * 13);
    }
    art.lineStyle(1, 0x89918d).strokeCircle(14, 14, 7);
    art.lineStyle(2, 0x080d0f).strokeCircle(14, 14, 5);
    art.generateTexture(ROAD_OBSTACLES.tire.texture, 28, 28);
    // Base circular conservada; luces y punta desplazada dan volumen cenital.
    art.clear().fillStyle(0x171b1c).fillCircle(12, 12, 12);
    art.fillStyle(0xa94b20).fillCircle(12, 11, 10);
    art.lineStyle(1, 0xf9a345).strokeCircle(12, 11, 9);
    art.fillStyle(0xf08025).fillCircle(11, 10, 8);
    art.fillStyle(0xffeee0).fillCircle(10.5, 9, 6);
    art.fillStyle(0xb7b8ae).fillEllipse(12.5, 11, 5, 7);
    art.fillStyle(0xf58b2c).fillCircle(10, 8, 4);
    art.fillStyle(0xffbd60).fillCircle(9, 7, 2);
    art.fillStyle(0x8e3a19).fillCircle(10, 8, 1);
    art.generateTexture(ROAD_OBSTACLES.cone.texture, 24, 24);

    const pickupColors = [0xdca4ff, 0xffa886, 0x88eafe];
    for (const [index, color] of pickupColors.entries()) {
        art.clear().fillStyle(0x13242e).fillRoundedRect(1, 1, POWERUP_SIZE - 2, POWERUP_SIZE - 2, 5);
        art.fillStyle(color).fillRect(6, 3, 13, 1).fillRect(6, POWERUP_SIZE - 4, 13, 1);
        if (index === PICKUP_TYPES.RAPID_FIRE) {
            art.fillTriangle(6, 13, 13, 5, 13, 13).fillTriangle(12, 20, 19, 11, 12, 11);
        } else if (index === PICKUP_TYPES.DAMAGE) {
            art.fillTriangle(12.5, 5, 18, 12, 7, 12);
            art.fillRoundedRect(8, 11, 9, 8, 1);
            art.fillStyle(0x713c34).fillRect(8, 16, 9, 2);
        } else {
            for (const y of [7, 13]) {
                art.fillTriangle(6, y + 4, 12, y - 1, 12, y + 2);
                art.fillTriangle(12, y - 1, 19, y + 4, 12, y + 2);
            }
        }
        art.generateTexture('powerup-' + index, POWERUP_SIZE, POWERUP_SIZE);
    }
    art.clear().fillStyle(0x385344).fillRoundedRect(8, 1, 9, 7, 2);
    art.fillStyle(0xe8fff4).fillRoundedRect(0, 5, POWERUP_SIZE, POWERUP_SIZE - 6, 4);
    art.fillStyle(0x19865d).fillRect(10, 8, 5, 13).fillRect(6, 12, 13, 5);
    art.generateTexture('powerup-' + PICKUP_TYPES.MEDKIT, POWERUP_SIZE, POWERUP_SIZE);
    art.clear().fillStyle(0x183d48).fillRoundedRect(0, 0, POWERUP_SIZE, POWERUP_SIZE, 3);
    art.fillStyle(0x83eeff).fillRect(3, 4, 19, 2).fillRect(3, 19, 19, 2);
    for (const x of [7, 15]) {
        art.fillTriangle(x, 7, x + 4, 7, x + 2, 3).fillRect(x, 7, 4, 11);
    }
    art.generateTexture('powerup-' + PICKUP_TYPES.PIERCING, POWERUP_SIZE, POWERUP_SIZE);
    art.clear().fillStyle(0x495448).fillRoundedRect(0, 0, POWERUP_SIZE, POWERUP_SIZE, 3);
    art.fillStyle(0xc3b78d).fillRect(3, 4, 19, 3).fillRect(3, 18, 19, 3);
    for (const x of [6, 11, 16]) art.fillRect(x, 10, 3, 6);
    art.generateTexture('supply-crate', POWERUP_SIZE, POWERUP_SIZE);
    art.destroy();
}

function createBackdrop() {
    const art = this.add.graphics();
    art.fillStyle(0x282d31).fillRect(0, 0, GAME_WIDTH, ROAD_TILE_HEIGHT);
    art.fillStyle(0x444744).fillRect(0, 0, 12, ROAD_TILE_HEIGHT)
        .fillRect(GAME_WIDTH - 12, 0, 12, ROAD_TILE_HEIGHT);
    art.fillStyle(0xc5bc99).fillRect(14, 0, 2, ROAD_TILE_HEIGHT)
        .fillRect(GAME_WIDTH - 16, 0, 2, ROAD_TILE_HEIGHT);
    const laneWidth = GAME_WIDTH / ZOMBIE_SPAWN_LANES;
    for (let lane = 1; lane < ZOMBIE_SPAWN_LANES; lane++) {
        art.fillStyle(0x9c9f91, 0.5).fillRect(lane * laneWidth - 1, 12, 2, 42)
            .fillRect(lane * laneWidth - 1, 76, 2, 42);
    }
    // Textura periódica: no se generan objetos ni números aleatorios por paso.
    for (let index = 0; index < 64; index++) {
        art.fillStyle(index % 2 ? 0x383d3e : 0x1f262a, 0.5)
            .fillRect(20 + index * 73 % (GAME_WIDTH - 40), index * 37 % ROAD_TILE_HEIGHT, 2, 2);
    }
    if (!this.textures.exists('road')) art.generateTexture('road', GAME_WIDTH, ROAD_TILE_HEIGHT);
    art.destroy();
    roadTiles = Array.from({ length: Math.ceil(GAME_HEIGHT / ROAD_TILE_HEIGHT) + 2 }, (_, index) =>
        this.add.image(GAME_WIDTH / 2, (index - 1) * ROAD_TILE_HEIGHT, 'road')
            .setOrigin(0.5, 0).setDepth(-10));
    const overlay = this.add.graphics().setDepth(-9);
    overlay.fillStyle(0x9b6857, 0.5).fillRect(0, GAME_OVER_THRESHOLD, GAME_WIDTH, 2);
    overlay.fillStyle(0x0d1820, 0.82).fillRect(0, 0, GAME_WIDTH, 182);
}

function updateRoadVisuals() {
    if (reducedMotion) return;
    // Referencia de avance compartida con las puertas. Enemigos conservan su velocidad relativa.
    roadOffset = (roadOffset + SOLDIER_POWERUP_SPEED) % ROAD_TILE_HEIGHT;
    roadTiles.forEach((tile, index) => { tile.y = (index - 1) * ROAD_TILE_HEIGHT + roadOffset; });
}

// Los tramos no usan cuerpos físicos; el mecanismo del puente recibe balas.
function spawnRoadSection(kind, lane = 1, lanes = 3) {
    if (roadSection || !ROAD_SECTION_KINDS.includes(kind)) return false;
    const laneWidth = GAME_WIDTH / ZOMBIE_SPAWN_LANES;
    lane = Phaser.Math.Clamp(lane, 0, ZOMBIE_SPAWN_LANES - (isRoadGap(kind) ? 1 : lanes));
    // La barandilla protege un único corte lateral; enfrente queda el borde original.
    if (kind === 'rail') lane = lane < 1 ? 0 : ZOMBIE_SPAWN_LANES - lanes;
    roadSection = { kind, bridgeHealth: kind === 'bridge' ? BRIDGE_HEALTH : 0,
        bridgeState: kind === 'bridge' ? 'folded' : null, bridgeClosesAt: 0, left: lane * laneWidth,
        right: (lane + (isRoadGap(kind) ? 1 : lanes)) * laneWidth,
        y: -ROAD_SECTION_HEIGHT / 2, previousY: -ROAD_SECTION_HEIGHT / 2,
        height: ROAD_SECTION_HEIGHT,
        art: this.add.graphics().setDepth(-8),
        marker: this.add.text(GAME_WIDTH / 2, 202, kind === 'cut' ? 'ROAD GAP ↓' : 'NARROW ROAD ↓', {
            fontSize: '14px', fill: '#fff2cf', backgroundColor: '#6a3630', padding: { x: 5, y: 3 }
        }).setOrigin(0.5).setDepth(6) };
    drawRoadSection();
    return true;
}

function clearRoadSection() {
    if (!roadSection) return;
    roadSection.art.destroy();
    roadSection.marker.destroy();
    roadSection = null;
    if (match) {
        match.formationEdge = 0;
        match.edgeHoldStartedAt = null;
        match.edgeFormationStep = 0;
        match.edgeOpeningStep = 0;
        match.edgeFormationCenter = null;
    }
}

function isRoadGap(kind) {
    return kind === 'cut' || kind === 'bridge';
}

function getBridgeTarget() {
    if (roadSection?.kind !== 'bridge' || roadSection.bridgeState !== 'folded') return null;
    return { x: (roadSection.left + roadSection.right) / 2,
        y: roadSection.y + roadSection.height / 2,
        width: roadSection.right - roadSection.left, height: BRIDGE_TARGET_HEIGHT };
}

function hitBridge(bullet) {
    roadSection.bridgeHealth = Math.max(0, roadSection.bridgeHealth - bullet.damage);
    bullet.destroy();
    if (!roadSection.bridgeHealth) {
        roadSection.bridgeState = 'open';
        roadSection.bridgeClosesAt = simulationTime() + BRIDGE_OPEN_MS;
    }
    drawRoadSection();
}

function roadOverlaps(y, height) {
    return !!roadSection && Math.abs(y - roadSection.y) < (height + roadSection.height) / 2;
}

function getRoadBounds(y, height) {
    return !isRoadGap(roadSection?.kind) && roadOverlaps(y, height)
        ? { left: roadSection.left, right: roadSection.right }
        : { left: 0, right: GAME_WIDTH };
}

function roadBlocksSweep(swept) {
    if (!roadOverlaps(swept.y, swept.height)) return false;
    if (roadSection.kind === 'bridge' && roadSection.bridgeState === 'open') return false;
    if (isRoadGap(roadSection.kind)) return sweepsObstacle(swept, swept.x, swept.x, {
        x: (roadSection.left + roadSection.right) / 2, y: roadSection.y,
        width: roadSection.right - roadSection.left, height: roadSection.height
    });
    return swept.x - swept.width / 2 < roadSection.left - 1e-6 ||
        swept.x + swept.width / 2 > roadSection.right + 1e-6;
}

function roadBlocksEntry(entry, section = roadSection) {
    if (!section || entry.width > GAME_WIDTH) return false;
    // Reservar el hueco incluso abierto: una entrada podría seguir aquí al cerrarse.
    const { x, y, width, height, speed } = entry;
    const horizontal = isRoadGap(section.kind)
        ? x + width / 2 > section.left && x - width / 2 < section.right
        : x - width / 2 < section.left || x + width / 2 > section.right;
    if (!horizontal) return false;
    const relativeY = y - section.y;
    const relativeSpeed = speed - SOLDIER_POWERUP_SPEED;
    const radius = (height + section.height) / 2;
    const frames = Math.max(0, Math.min(900,
        (GAME_HEIGHT + height - y) / Math.max(speed, 0.1),
        (GAME_HEIGHT + section.height / 2 - section.y) / SOLDIER_POWERUP_SPEED));
    const first = relativeY;
    const last = relativeY + relativeSpeed * frames;
    return Math.min(first, last) < radius && Math.max(first, last) > -radius;
}

function applyRoadContact(movement = 0) {
    if (!roadSection) return;
    for (const soldier of [...players.children.entries]) {
        const swept = { x: soldier.x - movement / 2, y: soldier.y,
            width: soldier.width + Math.abs(movement), height: soldier.height };
        if (!roadBlocksSweep(swept)) continue;
        soldier.destroy();
        match.roadLosses++;
    }
    if (match.numSoldiers === players.children.entries.length) return;
    match.numSoldiers = players.children.entries.length;
    updateSoldierCountDisplay();
    if (!match.numSoldiers) triggerGameOver.call(this);
}

function updateRoadSection(time) {
    if (!roadSection) return;
    if (roadSection.bridgeState === 'open' && time >= roadSection.bridgeClosesAt)
        roadSection.bridgeState = 'closed';
    roadSection.previousY = roadSection.y;
    roadSection.y += SOLDIER_POWERUP_SPEED;
    drawRoadSection();
    applyRoadContact.call(this);
    if (!match.gameOver && roadSection.y - roadSection.height / 2 > GAME_HEIGHT) {
        clearRoadSection();
        updateSoldiersFormation.call(this);
    }
}

function drawRoadSection() {
    const { art, kind, left, right, y, height, marker } = roadSection;
    const top = y - height / 2;
    const bottom = y + height / 2;
    art.clear();
    const gap = (x, width) => {
        if (!width) return;
        art.fillStyle(0x080f14).fillRect(x, top, width, height);
        for (let offset = 0; offset < height; offset += 24) {
            art.fillStyle(0x4b4d46).fillTriangle(x, top + offset, x + 9, top + offset + 8, x, top + offset + 18);
            art.fillTriangle(x + width, top + offset, x + width - 9, top + offset + 8, x + width, top + offset + 18);
        }
        art.lineStyle(3, 0xe5b561).lineBetween(x, bottom, x + width, bottom);
    };
    if (isRoadGap(kind)) {
        gap(left, right - left);
        if (kind === 'bridge') {
            const open = roadSection.bridgeState === 'open';
            const warning = open && roadSection.bridgeClosesAt - simulationTime() <= BRIDGE_WARNING_MS;
            const color = warning ? 0xffaf40 : open ? 0x63bbaa : 0xa8a8ad;
            if (open) {
                art.fillStyle(0x526b69).fillRect(left + 3, top, right - left - 6, height);
                for (let offset = 0; offset < height; offset += 24)
                    art.lineStyle(2, color).lineBetween(left + 3, top + offset, right - 3, top + offset);
            } else if (roadSection.bridgeState === 'folded') {
                art.fillStyle(color).fillRect(left, bottom - BRIDGE_TARGET_HEIGHT / 2,
                    right - left, BRIDGE_TARGET_HEIGHT);
            }
        }
    }
    else {
        gap(0, left); gap(right, GAME_WIDTH - right);
        if (kind === 'tunnel') {
            // Macizo de roca, penumbra interior y boca abovedada vista desde arriba.
            art.fillStyle(0x424847).fillRect(0, top, left - 7, height)
                .fillRect(right + 7, top, GAME_WIDTH - right - 7, height);
            art.fillStyle(0x060e16, 0.48).fillRect(left, top, right - left, height);
            for (let inset = 0; inset < 24; inset += 6) {
                art.lineStyle(6, inset < 12 ? 0x8c938e : 0x343f43)
                    .lineBetween(left - 10 + inset, bottom - 32, left + 22, bottom - inset)
                    .lineBetween(left + 22, bottom - inset, right - 22, bottom - inset)
                    .lineBetween(right - 22, bottom - inset, right + 10 - inset, bottom - 32);
            }
        }
        for (const x of [left, right]) {
            if (kind === 'tunnel') {
                art.fillStyle(0x3c494f).fillRect(x - 7, top, 14, height);
                art.lineStyle(2, 0x94a5a8).lineBetween(x, top, x, bottom);
                for (let offset = 8; offset < height; offset += 48) {
                    art.fillStyle(0xffdc83).fillRect(x - 3, top + offset, 6, 12);
                }
            } else {
                if (x === 0 || x === GAME_WIDTH) continue;
                art.lineStyle(5, 0xadb9b9).lineBetween(x, top, x, bottom);
                for (let offset = 0; offset < height; offset += 28) {
                    art.fillStyle(0x59686c).fillRect(x - 7, top + offset, 14, 5);
                }
            }
        }
    }
    marker.setText(kind === 'cut' ? 'ROAD GAP ↓' : kind === 'tunnel' ? 'TUNNEL ↓' : 'GUARDRAIL ↓');
    if (kind === 'bridge') {
        const remaining = roadSection.bridgeClosesAt - simulationTime();
        marker.setText(roadSection.bridgeState === 'folded'
            ? `SHOOT BRIDGE: ${roadSection.bridgeHealth} ↓`
            : roadSection.bridgeState === 'closed' ? 'BRIDGE CLOSED ↓'
            : `${remaining <= BRIDGE_WARNING_MS ? 'CLOSING!' : 'BRIDGE OPEN'} ${Math.max(0, remaining / 1000).toFixed(1)}s ↓`);
        // Mantener el aviso de cierre dentro de la pantalla durante todo el cruce.
    }
    marker.setPosition((left + right) / 2,
        Math.max(202, kind === 'bridge' ? Math.min(GAME_HEIGHT - 100, bottom - 18) : bottom - 18));
    marker.setVisible(kind === 'bridge' || bottom < GAME_HEIGHT - SINGLE_ROW_BOTTOM_MARGIN - PLAYER_HEIGHT);
}

function createPlayers() {
    players = this.physics.add.group();
    updateSoldiersFormation.call(this);
}

function getFormationBounds(soldiers) {
    const halfSoldier = PLAYER_WIDTH / 2;
    return {
        left: Math.min(...soldiers.map(soldier => soldier.x)) - halfSoldier,
        right: Math.max(...soldiers.map(soldier => soldier.x)) + halfSoldier
    };
}

function getFormationRows(count, step) {
    if (!count) return [];
    if (count < SOLDIERS_PER_ROW * 2) {
        const front = Math.max(Math.ceil(count / 2), Math.min(count, SOLDIERS_PER_ROW) - step);
        return count === front ? [front] : [front, count - front];
    }

    let front = SOLDIERS_PER_ROW;
    let middle = SOLDIERS_PER_ROW;
    const targetFront = Math.ceil(count / 3);
    const targetMiddle = Math.ceil((count - targetFront) / 2);
    while (step > 0 && (front > targetFront || middle > targetMiddle)) {
        if (front > targetFront && front > middle) front--;
        else middle--;
        step--;
    }
    const rear = count - front - middle;
    return rear ? [front, middle, rear] : [front, middle];
}

function getFormationSlots(count, center, edge = 0, step = 0) {
    const rows = getFormationRows(count, step);
    if (!rows.length) return [];
    const frontCount = rows[0];
    const halfWidth = ((frontCount - 1) * SOLDIER_SPACING + PLAYER_WIDTH) / 2;
    const rowGap = rows.length === MAX_SOLDIER_ROWS ? COMPACT_ROW_GAP : SOLDIER_ROW_GAP;
    const frontY = rows.length === 1 ? GAME_HEIGHT - SINGLE_ROW_BOTTOM_MARGIN
        : GAME_HEIGHT - MULTI_ROW_BOTTOM_MARGIN - (rows.length - 1) * rowGap;
    const bounds = getRoadBounds((frontY + GAME_HEIGHT - MULTI_ROW_BOTTOM_MARGIN) / 2,
        GAME_HEIGHT - MULTI_ROW_BOTTOM_MARGIN - frontY + PLAYER_HEIGHT);
    if (edge) center = edge < 0 ? bounds.left + halfWidth : bounds.right - halfWidth;
    else center = Phaser.Math.Clamp(center, bounds.left + halfWidth, bounds.right - halfWidth);

    return rows.flatMap((rowCount, row) => {
        const staggeredMiddle = rows[1] === frontCount && frontCount > 2;
        let spacing = SOLDIER_SPACING;
        if (row === 1 && staggeredMiddle && (rows.length === MAX_SOLDIER_ROWS || !step)) spacing *= (rowCount - 2) / (rowCount - 1);
        if (row === 2 && staggeredMiddle && rowCount === frontCount) spacing *= (rowCount - 2) / (rowCount - 1);
        const inset = ((frontCount - 1) * SOLDIER_SPACING - (rowCount - 1) * spacing) / 2;
        const shift = edge ? edge * inset
            : row === 1 && rowCount < frontCount && rowCount % 2 === 0 ? Math.min(inset, SOLDIER_SPACING / 2) : 0;
        return Array.from({ length: rowCount }, (_, index) => ({
            x: center + (index - (rowCount - 1) / 2) * spacing + shift,
            y: frontY + row * rowGap
        }));
    });
}

function updateSoldiersFormation() {
    match.numSoldiers = Phaser.Math.Clamp(match.numSoldiers, 0, match.soldierLimit);
    const oldSoldiers = [...players.children.entries];
    let center = GAME_WIDTH / 2;
    if (oldSoldiers.length) {
        const { left, right } = getFormationBounds(oldSoldiers);
        center = (left + right) / 2;
    }
    match.formationEdge = 0;
    match.edgeFormationStep = 0;
    match.edgeOpeningStep = 0;
    match.edgeFormationCenter = null;
    match.edgeHoldStartedAt = null;
    for (const soldier of oldSoldiers.slice(match.numSoldiers)) soldier.destroy();

    let slots = getFormationSlots(match.numSoldiers, center);
    if (roadSection && slots.some(slot => roadBlocksSweep({ ...slot,
        width: PLAYER_WIDTH, height: PLAYER_HEIGHT }))) {
        const candidates = Array.from({ length: GAME_WIDTH + 1 }, (_, x) => x)
            .sort((a, b) => Math.abs(a - center) - Math.abs(b - center));
        for (const candidate of candidates) {
            const alternative = getFormationSlots(match.numSoldiers, candidate);
            if (alternative.every(slot => !roadBlocksSweep({ ...slot,
                width: PLAYER_WIDTH, height: PLAYER_HEIGHT }))) {
                slots = alternative;
                break;
            }
        }
    }
    for (const [index, { x, y }] of slots.entries()) {
        const existing = oldSoldiers[index];
        if (existing) {
            existing.body.reset(x, y);
        } else {
            const soldier = this.add.image(x, y, 'soldier');
            this.physics.add.existing(soldier);
            soldier.nextShotAt = 0;
            players.add(soldier);
        }
    }
}

function createGroups() {
    bullets = this.physics.add.group();
    zombies = this.physics.add.group();
    powerups = this.physics.add.group();
}

function setupCollisions() {
    this.physics.add.overlap(players, powerups, collectPowerup, null, this);
    this.physics.add.overlap(players, zombies, hitPlayer, null, this);
}

function setupControls() {
    cursors = this.input.keyboard.createCursorKeys();
    const onSpace = () => {
        if (match.gameOver) this.scene.restart();
        else if (!match.gameStarted) startGame.call(this);
    };
    const onEnter = () => {
        if (!match.gameStarted && !match.gameOver) startGame.call(this);
    };
    const onEscape = event => {
        if (!event?.repeat) togglePause.call(this);
    };
    this.input.keyboard.on('keydown-ESC', onEscape);
    const onMute = () => toggleSound.call(this);
    this.input.keyboard.on('keydown-SPACE', onSpace);
    this.input.keyboard.on('keydown-ENTER', onEnter);
    this.input.keyboard.on('keydown-M', onMute);
    const onVolume = event => {
        if (!event?.repeat) cycleEffectVolume();
    };
    this.input.keyboard.on('keydown-V', onVolume);
    const onMotion = event => {
        if (!event?.repeat) toggleReducedMotion();
    };
    this.input.keyboard.on('keydown-R', onMotion);

    // Arrastre relativo: tocar en un punto no teletransporta la formación.
    const onPointerDown = pointer => {
        if (!match.gameStarted || match.gameOver || match.pausedAt !== null ||
            (pointer.button ?? 0) !== 0 || match.dragPointerId !== null) return;
        match.dragPointerId = pointer.id;
        match.dragDirection = 0;
        if (!match.keyboardVelocity) match.edgeHoldStartedAt = null;
        match.dragFresh = true;
        match.dragLastX = pointer.x;
    };
    const onPointerMove = pointer => {
        if (!match.gameStarted || match.gameOver || match.pausedAt !== null || !pointer.isDown || pointer.id !== match.dragPointerId) return;
        const delta = pointer.x - match.dragLastX;
        if (delta) {
            const direction = Math.sign(delta);
            if (!match.keyboardVelocity && direction !== match.dragDirection) match.edgeHoldStartedAt = null;
            match.dragDirection = direction;
            const fresh = match.dragFresh;
            match.dragFresh = false;
            moveSoldiers.call(this, delta, fresh, !match.keyboardVelocity);
        }
        match.dragLastX = pointer.x;
    };
    const onPointerUp = pointer => {
        if (pointer.id !== match.dragPointerId) return;
        match.dragPointerId = null;
        match.dragDirection = 0;
        if (!match.keyboardVelocity) match.edgeHoldStartedAt = null;
    };
    this.input.on('pointerdown', onPointerDown);
    this.input.on('pointermove', onPointerMove);
    this.input.on('pointerup', onPointerUp);
    this.input.on('pointerupoutside', onPointerUp);

    // Phaser ignora touchmove fuera del canvas. Continuar solo el gesto ya
    // iniciado, con la misma conversión FIT y la misma lógica de movimiento.
    const touchWindow = typeof window !== 'undefined' && window.addEventListener ? window : null;
    const draggedTouch = event => {
        const pointer = this.input.manager?.pointers[match.dragPointerId];
        return pointer && [...event.changedTouches].find(touch => touch.identifier === pointer.identifier);
    };
    const onTouchMoveOutside = event => {
        const touch = draggedTouch(event);
        if (!touch) return;
        if (event.cancelable) event.preventDefault();
        if (document.elementFromPoint(touch.clientX, touch.clientY) === game.canvas) return;
        onPointerMove({ id: match.dragPointerId, isDown: true, x: game.scale.transformX(touch.pageX) });
    };
    const onTouchFinish = event => {
        if (draggedTouch(event)) onPointerUp({ id: match.dragPointerId });
    };
    const onWindowBlur = () => onPointerUp({ id: match.dragPointerId });
    touchWindow?.addEventListener('touchmove', onTouchMoveOutside, { passive: false });
    touchWindow?.addEventListener('touchend', onTouchFinish);
    touchWindow?.addEventListener('touchcancel', onTouchFinish);
    touchWindow?.addEventListener('blur', onWindowBlur);

    // Evitar duplicar listeners al reiniciar varias veces la escena.
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
        this.input.keyboard.off('keydown-SPACE', onSpace);
        this.input.keyboard.off('keydown-ENTER', onEnter);
        this.input.keyboard.off('keydown-M', onMute);
        this.input.keyboard.off('keydown-V', onVolume);
        this.input.keyboard.off('keydown-R', onMotion);
        this.input.keyboard.off('keydown-ESC', onEscape);
        this.input.off('pointerdown', onPointerDown);
        this.input.off('pointermove', onPointerMove);
        this.input.off('pointerup', onPointerUp);
        this.input.off('pointerupoutside', onPointerUp);
        touchWindow?.removeEventListener('touchmove', onTouchMoveOutside);
        touchWindow?.removeEventListener('touchend', onTouchFinish);
        touchWindow?.removeEventListener('touchcancel', onTouchFinish);
        touchWindow?.removeEventListener('blur', onWindowBlur);
    });
}

function createUI() {
    const textStyle = { fontSize: '20px', fill: '#e5f2f5', fontStyle: 'bold' };
    
    const statusStyle = { ...textStyle, padding: { x: 8, y: 4 } };
    livesText = this.add.text(10, 10, `Lives: ${STARTING_LIVES}`, {
        ...statusStyle, fill: '#d6ffe9', backgroundColor: '#1d4d42'
    }).setDepth(10);
    waveText = this.add.text(132, 10, 'Wave: 1', {
        ...statusStyle, backgroundColor: '#254552'
    }).setDepth(10);
    scoreText = this.add.text(10, 54, '', { fontSize: '17px', fill: '#e5f2f5', fontStyle: 'bold' });
    recordProgressText = this.add.text(GAME_WIDTH - 10, 78, '', {
        fontSize: '14px', fill: '#ffe087'
    }).setOrigin(1, 0).setVisible(false);
    updateScoreDisplay();
    statsText = this.add.text(10, 83, '', { fontSize: '16px', fill: '#9de6b5' });
    soldiersText = this.add.text(10, 108, 'Soldiers: 1 / ' + match.soldierLimit, { fontSize: '16px', fill: '#9de6b5' });
    powerupText = this.add.text(10, 145, '', { fontSize: '16px', fill: '#fff39b' });
    piercingText = this.add.text(10, 190, '', { fontSize: '16px', fill: '#83eeff' }).setDepth(10);
    rapidFireText = this.add.text(10, 168, '', { fontSize: '16px', fill: '#ff9ded' });
    soundText = this.add.text(GAME_WIDTH - 10, 10, 'Sound: ON (M)', {
        fontSize: '14px', fill: '#bbbbbb'
    }).setOrigin(1, 0).setInteractive({ useHandCursor: true });
    soundText.on('pointerdown', () => toggleSound.call(this));
    volumeText = this.add.text(GAME_WIDTH - 10, 102, '', {
        fontSize: '14px', fill: '#bbbbbb'
    }).setOrigin(1, 0).setInteractive({ useHandCursor: true }).setVisible(false);
    volumeText.on('pointerdown', cycleEffectVolume);
    updateVolumeDisplay();
    motionText = this.add.text(GAME_WIDTH - 10, 125, '', {
        fontSize: '14px', fill: '#bbbbbb'
    }).setOrigin(1, 0).setInteractive({ useHandCursor: true }).setVisible(false);
    motionText.on('pointerdown', toggleReducedMotion);
    updateMotionDisplay();
    entryMarker = this.add.text(0, 222, 'ZOMBIES', {
        fontSize: '12px', fill: '#d7fbff', backgroundColor: '#165368', padding: { x: 5, y: 3 }
    }).setOrigin(0.5).setDepth(6).setVisible(false);
    medkitMarker = this.add.text(0, MEDKIT_MARKER_Y, '+ MEDKIT', {
        fontSize: '12px', fill: '#effff6', backgroundColor: '#236741', padding: { x: 5, y: 3 }
    }).setOrigin(0.5).setDepth(6).setVisible(false);
    pauseButton = this.add.text(GAME_WIDTH - 10, 36, 'Pause (Esc)', {
        fontSize: '16px', fill: '#ffffff', backgroundColor: '#253e50', padding: { x: 8, y: 6 }
    }).setOrigin(1, 0).setDepth(60).setInteractive({ useHandCursor: true }).setVisible(false);
    pauseButton.on('pointerdown', () => togglePause.call(this));
    pauseLabel = this.add.text(GAME_WIDTH / 2, GAME_HEIGHT / 2, 'PAUSED', {
        fontSize: '36px', fill: '#ffffff', backgroundColor: '#253e50', padding: { x: 16, y: 10 }
    }).setOrigin(0.5).setDepth(60).setVisible(false);

    
    gameOverText = this.add.text(GAME_WIDTH/2, GAME_HEIGHT/2 - 50, 'GAME OVER', {
        fontSize: '48px', fill: '#ff0000', fontStyle: 'bold'
    }).setOrigin(0.5).setDepth(50).setVisible(false);
    
    finalBestScoreText = this.add.text(GAME_WIDTH / 2, GAME_HEIGHT / 2 + 4, '', {
        fontSize: '20px', fill: '#ffff00'
    }).setOrigin(0.5).setDepth(50).setVisible(false);
    recordDifferenceText = this.add.text(GAME_WIDTH / 2, GAME_HEIGHT / 2 + 32, '', {
        fontSize: '16px', fill: '#e5f2f5'
    }).setOrigin(0.5).setDepth(50).setVisible(false);
    finalStatsText = this.add.text(GAME_WIDTH / 2, GAME_HEIGHT / 2 + 62, '', {
        fontSize: '14px', fill: '#b9e2e7'
    }).setOrigin(0.5).setDepth(50).setVisible(false);
    restartText = this.add.text(GAME_WIDTH/2, GAME_HEIGHT/2 + 100, 'SPACE: restart', {
        fontSize: '20px', fill: '#ffffff'
    }).setOrigin(0.5).setDepth(50).setVisible(false).setInteractive({ useHandCursor: true });
    restartText.on('pointerdown', () => {
        if (match.gameOver) this.scene.restart();
    });

    updateStatsDisplay();
}

function showWorldRecords(mode, score, restart) {
    if (typeof window === 'undefined') return;
    if (window.zroadRecords) {
        if (mode === 'menu') window.zroadRecords.showMenu();
        else if (mode === 'finished') window.zroadRecords.showGameOver(score, restart);
        else window.zroadRecords.hide();
        return;
    }
    // Si no carga el script del ranking, el final de partida sigue mostrando
    // una explicación visible en vez de dejar el panel oculto sin aviso.
    const panel = document.getElementById('records');
    if (!panel) return;
    panel.hidden = mode === 'playing';
    panel.dataset.mode = mode;
    if (mode !== 'playing') {
        document.getElementById('records-status').textContent =
            'No se ha cargado el ranking. Comprueba /src/records.js';
    }
}

function createStartMenu() {
    showWorldRecords('menu');
    const background = this.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2,
        GAME_WIDTH, GAME_HEIGHT, 0x0c1620).setAlpha(0.9);
    const title = this.add.text(GAME_WIDTH / 2, 230, 'ZOMBIE DEFENSE', {
        fontSize: '34px', fill: '#81f0da', fontStyle: 'bold'
    }).setOrigin(0.5);
    const instructions = this.add.text(GAME_WIDTH / 2, 320,
        'Move: arrows / drag\nShoot: automatic\n3 lives - survive the waves', {
            fontSize: '19px', fill: '#ffffff', align: 'center', lineSpacing: 9
        }).setOrigin(0.5);
    const record = this.add.text(GAME_WIDTH / 2, 396, 'Best: ' + bestScore, {
        fontSize: '20px', fill: '#ffff00'
    }).setOrigin(0.5);
    const startButton = this.add.text(GAME_WIDTH / 2, 455, 'START  (ENTER / SPACE)', {
        fontSize: '22px', fill: '#ffff00', backgroundColor: '#253e50', padding: { x: 10, y: 8 }
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    startButton.on('pointerdown', () => startGame.call(this));
    menuMotionText = this.add.text(GAME_WIDTH / 2, 510, '', {
        fontSize: '18px', fill: '#e5f2f5', align: 'center', lineSpacing: 4,
        backgroundColor: '#253e50', padding: { x: 8, y: 6 }
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    menuMotionText.on('pointerdown', toggleReducedMotion);
    updateMotionDisplay();
    menuVolumeText = this.add.text(GAME_WIDTH / 2, 567, '', {
        fontSize: '16px', fill: '#e5f2f5', backgroundColor: '#253e50', padding: { x: 8, y: 6 }
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    menuVolumeText.on('pointerdown', cycleEffectVolume);
    updateVolumeDisplay();
    menuOverlay = this.add.container(0, 0, [
        background, title, instructions, record, startButton, menuMotionText, menuVolumeText
    ]);
    menuOverlay.setDepth(100);
}

function startGame() {
    if (match.gameStarted || match.gameOver) return;
    match.gameStarted = true;
    showWorldRecords('playing');
    recordProgressText.setVisible(true);
    pauseButton.setVisible(true);
    menuOverlay?.destroy();
    menuOverlay = null;
    menuMotionText = null;
    menuVolumeText = null;
    getAudioContext();
    planWaveObjects();
    updateWaveObjects.call(this, simulationTime());
}

// ============ FUNCIONES DE UPDATE ============

function togglePause() {
    if (!match.gameStarted || match.gameOver) return;

    if (match.pausedAt === null) {
        match.pausedAt = simulationTime();
        match.dragPointerId = null;
        match.dragDirection = 0;
        match.edgeHoldStartedAt = null;
        this.physics.pause();
        this.time.paused = true;
        this.tweens.pauseAll();
    } else {
        match.pausedAt = null;
        this.physics.resume();
        this.time.paused = false;
        this.tweens.resumeAll();
    }

    const paused = match.pausedAt !== null;
    pauseLabel.setVisible(paused);
    pauseButton.setText(paused ? 'Continue (Esc)' : 'Pause (Esc)');
    volumeText.setVisible(paused);
    motionText.setVisible(paused);
}

function handlePlayersMovement() {
    let velocity = 0;
    if (cursors.left.isDown) velocity = -PLAYER_SPEED;
    else if (cursors.right.isDown) velocity = PLAYER_SPEED;
    const fresh = velocity !== match.keyboardVelocity;
    if (fresh) match.edgeHoldStartedAt = null;
    match.keyboardVelocity = velocity;
    if (velocity) {
        moveSoldiers.call(this, velocity, fresh, true);
    } else if (match.dragPointerId !== null && match.dragDirection && match.formationEdge) {
        moveSoldiers.call(this, match.dragDirection * PLAYER_SPEED, false, true);
    }
}

function updateSoldierMotionVisuals() {
    for (const [index, soldier] of players.children.entries.entries()) {
        const phase = Math.floor(match.simulationTick / SOLDIER_STEP_TICKS + index / 2) % 2 ? -1 : 1;
        soldier.setTexture(reducedMotion ? 'soldier' : 'soldier-step-' + phase);
        if (soldier.alpha < 1) soldier.setAlpha(Math.min(1, soldier.alpha + 0.045));
    }
}

function moveSoldiers(deltaX, freshAttempt = false, allowHold = false) {
    if (deltaX === 0) return;
    const soldiers = players.children.entries;
    if (!soldiers.length) return;
    if (match.edgeFormationStep && Math.sign(deltaX) === -match.formationEdge) {
        unfoldFormationAtEdge(soldiers, freshAttempt, allowHold);
        return;
    }
    match.edgeOpeningStep = 0;
    const { left, right } = getFormationBounds(soldiers);
    let minDelta = -left, maxDelta = GAME_WIDTH - right;
    for (const soldier of soldiers) {
        const bounds = getRoadBounds(soldier.y, soldier.height);
        minDelta = Math.max(minDelta, bounds.left - soldier.x + soldier.width / 2);
        maxDelta = Math.min(maxDelta, bounds.right - soldier.x - soldier.width / 2);
    }
    const clampedDelta = Phaser.Math.Clamp(deltaX, minDelta, maxDelta);
    if (clampedDelta !== 0) {
        if (formationHint?.active) formationHint.destroy();
        for (const soldier of soldiers) {
            soldier.x += clampedDelta;
            if (!reducedMotion) soldier.setAlpha(0.85);
        }
        applyRoadContact.call(this, clampedDelta);
        if (!match.gameOver) applySpikeContact.call(this, clampedDelta);
        if (!match.gameOver) applyBarricadeContact.call(this, clampedDelta);
        if (!match.gameOver) collectTouchedGate.call(this, clampedDelta);
    }
    if (!match.gameOver) repositionFormationAtEdge.call(this, Math.sign(deltaX), freshAttempt, allowHold);
}

function repositionFormationAtEdge(direction, freshAttempt, allowHold, holdMs) {
    const soldiers = players.children.entries;
    if (!soldiers.length) return;
    const { left, right } = getFormationBounds(soldiers);
    const atEdge = soldiers.some(soldier => {
        const bounds = getRoadBounds(soldier.y, soldier.height);
        return direction < 0 ? soldier.x - soldier.width / 2 <= bounds.left + 1e-6
            : soldier.x + soldier.width / 2 >= bounds.right - 1e-6;
    }) ? direction : 0;
    const center = (left + right) / 2;
    if (match.formationEdge === -direction) expandFormationAwayFromEdge(soldiers, center, direction);
    if (!atEdge) {
        match.edgeHoldStartedAt = null;
        return;
    }

    if (atEdge !== match.formationEdge) {
        match.formationEdge = atEdge;
        match.edgeHoldStartedAt = null;
    }
    match.edgeFormationCenter = center;
    if (allowHold && match.edgeHoldStartedAt === null) match.edgeHoldStartedAt = simulationTime();
    const interval = holdMs ?? Math.max(MIN_EDGE_HOLD_MS,
        EDGE_HOLD_MS - Math.max(0, match.edgeFormationStep - 1) * EDGE_HOLD_REDUCTION_MS);
    const held = allowHold && simulationTime() - match.edgeHoldStartedAt >= interval;
    if (match.edgeFormationStep && !freshAttempt && !held) return;

    const step = match.edgeFormationStep + 1;
    const rows = getFormationRows(soldiers.length, step);
    const previousRows = getFormationRows(soldiers.length, step - 1);
    if (rows.length === previousRows.length && rows.every((count, row) => count === previousRows[row])) return;
    const slots = getFormationSlots(soldiers.length, center, atEdge, step);
    const frontY = slots[0].y;
    const rear = slots.find(({ x, y }, index) =>
        y > frontY && (x !== soldiers[index].x || y !== soldiers[index].y));
    if (!applyFormationSlots(soldiers, slots)) return;
    if (rear) showFormationHint.call(this, rear, slots);
    match.edgeFormationStep = step;
    const compacted = getFormationBounds(soldiers);
    match.edgeFormationCenter = (compacted.left + compacted.right) / 2;
    match.edgeHoldStartedAt = allowHold ? simulationTime() : null;
}

function unfoldFormationAtEdge(soldiers, freshAttempt, allowHold) {
    if (!match.edgeOpeningStep && match.edgeHoldStartedAt === null) match.edgeHoldStartedAt = simulationTime();
    const interval = Math.max(MIN_EDGE_HOLD_MS,
        EDGE_HOLD_MS - Math.max(0, match.edgeOpeningStep - 1) * EDGE_HOLD_REDUCTION_MS);
    const held = allowHold && simulationTime() - match.edgeHoldStartedAt >= interval;
    if (match.edgeOpeningStep && !freshAttempt && !held) return;
    const step = match.edgeFormationStep - 1;
    const slots = getFormationSlots(soldiers.length, 0, match.formationEdge, step);
    if (!applyFormationSlots(soldiers, slots)) return;
    match.edgeFormationStep = step;
    match.edgeOpeningStep++;
    match.edgeHoldStartedAt = allowHold ? simulationTime() : null;
    if (!step) {
        match.formationEdge = 0;
        match.edgeFormationCenter = null;
        match.edgeOpeningStep = 0;
    }
}

function expandFormationAwayFromEdge(soldiers, center, direction, openingDistance = SOLDIER_SPACING) {
    const spacing = SOLDIER_SPACING;
    while (match.edgeFormationStep > 0 && (center - match.edgeFormationCenter) * direction >= openingDistance - 1e-6) {
        const step = match.edgeFormationStep - 1;
        const [front] = getFormationRows(soldiers.length, step);
        const halfWidth = ((front - 1) * spacing + PLAYER_WIDTH) / 2;
        const bounds = getRoadBounds(soldiers[0].y, PLAYER_HEIGHT);
        if (center - halfWidth < bounds.left || center + halfWidth > bounds.right) return;
        const slots = getFormationSlots(soldiers.length, center, 0, step);
        if (!applyFormationSlots(soldiers, slots)) return;
        match.edgeFormationStep = step;
        match.edgeFormationCenter += direction * openingDistance;
    }
    if (!match.edgeFormationStep) {
        match.formationEdge = 0;
        match.edgeFormationCenter = null;
    }
}

function showFormationHint(rear, slots) {
    if (formationHint?.active) formationHint.destroy();
    const row = slots.filter(slot => slot.y === rear.y);
    const left = row[0].x - PLAYER_WIDTH / 2;
    const right = row.at(-1).x + PLAYER_WIDTH / 2;
    const outline = this.add.rectangle((left + right) / 2, rear.y, right - left, PLAYER_HEIGHT + 4, 0, 0)
        .setStrokeStyle(1, 0xb9fff2).setAlpha(0.55).setDepth(6);
    formationHint = outline;
    if (!reducedMotion) this.tweens.add({ targets: outline, alpha: 0, duration: FORMATION_HINT_MS });
    this.time.delayedCall(FORMATION_HINT_MS, () => {
        if (outline.active) outline.destroy();
        if (formationHint === outline) formationHint = null;
    });
}

function applyFormationSlots(soldiers, slots) {
    const blocked = soldiers.some((soldier, index) => {
        const { x, y } = slots[index];
        const swept = {
            x: (soldier.x + x) / 2,
            y: (soldier.y + y) / 2,
            width: soldier.width + Math.abs(soldier.x - x),
            height: soldier.height + Math.abs(soldier.y - y)
        };
        return roadBlocksSweep(swept) || sweepsSpike(swept, swept.x, swept.x) ||
            (barricade && sweepsObstacle(swept, swept.x, swept.x, barricade.shape)) ||
            soldierPowerups.some(gate => checkGateCollision(swept, gate));
    });
    if (blocked) return false;
    soldiers.forEach((soldier, index) => {
        const { x, y } = slots[index];
        if (soldier.x !== x || soldier.y !== y) soldier.body.reset(x, y);
    });
    return true;
}

function handlePlayersShooting(time) {
    for (const soldier of players.children.entries) {
        shootWhenReady.call(this, soldier, time);
    }
}

function shootWhenReady(soldier, time) {
    if (time <= soldier.nextShotAt) return;
    shootBulletFrom.call(this, soldier);
    soldier.nextShotAt = time + match.currentFireRate;
}

// JG-88: reactivar junto con el plan de grupos, las parejas y su cadencia.
// function getHordeSize() {
//     return match.currentWave >= 8 ? 4 : match.currentWave >= 4 ? 3 : 2;
// }

function getLaneCenter(lane) {
    return (lane + 0.5) * GAME_WIDTH / ZOMBIE_SPAWN_LANES;
}

function isBossWave(wave = match.currentWave) {
    return wave >= BOSS_WAVE && wave % BOSS_WAVE === 0;
}

function getZombieGroup() {
    if (match.plannedWave === match.currentWave && match.zombiePlan.length)
        return match.zombiePlan[Math.min(match.zombiesSpawned, match.zombiePlan.length - 1)];
    if (isBossWave()) return { type: 'boss', laneIndex: match.zombiesSpawned, continues: false };
    const index = match.zombiesSpawned;
    const type = match.currentWave < FAST_FIRST_WAVE ? 'normal'
        : match.currentWave < TOUGH_FIRST_WAVE ? (index % 4 === 3 ? 'fast' : 'normal')
            : ['normal', 'fast', 'normal', 'tough'][index % 4];
    return { type, laneIndex: index * 2, continues: false, paired: false };
    /* JG-88: distribución anterior en hordas, conservada para su reactivación.
    const size = getHordeSize();
    const index = match.zombiesSpawned;
    if (isBossWave()) return { type: 'boss', laneIndex: match.zombiesSpawned, continues: false };
    if (match.currentWave >= FAST_FIRST_WAVE && match.currentWave < MIXED_HORDE_FIRST_WAVE) {
        const cycle = Math.floor(index / (size + 1));
        const slot = index % (size + 1);
        let special = 'fast';
        if (match.currentWave === FAST_FIRST_WAVE && cycle % 2 === 0) special = 'normal';
        if (match.currentWave >= TOUGH_FIRST_WAVE && cycle % 2) special = 'tough';
        return slot === size
            ? { type: special, laneIndex: cycle * 2 + 1, continues: false }
            : { type: 'normal', laneIndex: cycle * 2, continues: slot + 1 < size };
    }

    const laneIndex = Math.floor(index / size);
    const type = match.currentWave < FAST_FIRST_WAVE ? 'normal' : ['fast', 'tough', 'normal'][laneIndex % 3];
    return { type, laneIndex, continues: (index + 1) % size !== 0 };
    */
}

function getConcentratedZombieLane() {
    // JG-88: desactivada la reserva de un carril para hordas.
    return null;
    /* Reactivar con las cartas horde y el plan de grupos.
    if (match.plannedWave === match.currentWave) return match.concentratedLane;
    const offset = match.currentWave - PAIRED_ZOMBIE_FIRST_WAVE;
    return offset >= 0 && offset % CONCENTRATED_WAVE_INTERVAL === 0
        ? Math.floor(offset / CONCENTRATED_WAVE_INTERVAL) % ZOMBIE_SPAWN_LANES : null;
    */
}

function getNextZombiePositions(group = getZombieGroup()) {
    const { width, height, speed } = ZOMBIE_TYPES[group.type];
    const boss = group.type === 'boss';
    const entry = { y: -height, width, height,
        speed: match.zombiesSpeed * speed, queues: !boss, zombie: true };
    const traffic = getDescendingTraffic();
    // Los flancos quedan ocultos por la roca hasta la boca inferior del túnel.
    // Introducirlos allí haría visible al zombi demasiado cerca del jugador.
    const fits = x => (roadSection?.kind !== 'tunnel' ||
        (x - width / 2 >= roadSection.left && x + width / 2 <= roadSection.right)) &&
        !roadBlocksEntry({ ...entry, x }) && canEnterTraffic({ ...entry, x }, traffic);
    if (boss) {
        const index = match.zombiesSpawned;
        const x = GAME_WIDTH * (index + 1) / (match.zombiesPerWave + 1);
        return fits(x) ? [x] : [];
    }

    // JG-88: const reservedLane = getConcentratedZombieLane();
    const layout = match.waveObjects.find(event => event.offeredWave === match.currentWave && event.layout)?.layout;
    const tacticalLane = layout && (group.laneIndex % 3 === 2 ? layout.rewardLane : layout.pressureLane);
    const attracted = match.decoyUntil > simulationTime() ? match.decoyLane : null;
    const preferred = attracted ?? tacticalLane ?? (match.currentWave - 1 + group.laneIndex * 2) % ZOMBIE_SPAWN_LANES;
    // JG-88: un zombi por entrada, sin centro compartido ni pareja simultánea.
    const fixedCenter = null;
    const laneCount = ZOMBIE_SPAWN_LANES;
    /* Reactivar junto con getHordeSize y el plan de grupos.
    const fixedCenter = attracted === null && roadSection?.kind !== 'tunnel'
        ? (reservedLane === null ? match.hordeX : getLaneCenter(reservedLane)) : null;
    const laneCount = fixedCenter === null ? ZOMBIE_SPAWN_LANES : 1;
    const separation = GAME_WIDTH / ZOMBIE_SPAWN_LANES / 2;
    const canPair = match.currentWave >= PAIRED_ZOMBIE_FIRST_WAVE &&
        (match.plannedWave === match.currentWave ? group.paired : match.currentWave % 2 === 1) &&
        group.continues && match.zombiesSpawned + 1 < match.zombiesPerWave && width + TRAFFIC_GAP <= separation;
    */

    for (let offset = 0; offset < laneCount; offset++) {
        const center = fixedCenter ?? getLaneCenter((preferred + offset) % ZOMBIE_SPAWN_LANES);
        // JG-88: if (canPair) {
        //     const positions = [center - separation / 2, center + separation / 2];
        //     if (positions.every(fits)) return positions;
        // }
        if (fits(center)) return [center];
    }
    return [];
}

function getNextZombieX() {
    if (isBossWave()) return GAME_WIDTH * (match.zombiesSpawned + 1) / (match.zombiesPerWave + 1);
    // JG-88: la advertencia usa la próxima entrada individual real.
    // Antes: if (reservedLane !== null) return getLaneCenter(reservedLane);
    // Antes: if (match.hordeX !== null) return match.hordeX;
    const positions = getNextZombiePositions();
    return positions.length ? (positions[0] + positions.at(-1)) / 2 : null;
}

function handleZombieSpawning(time) {
    if (match.zombiesSpawned >= match.zombiesPerWave || time <= match.lastSpawn) return;

    const group = getZombieGroup();
    const positions = getNextZombiePositions(group);
    if (!positions.length) {
        match.lastSpawn = time + TRAFFIC_RETRY_MS;
        return;
    }

    spawnZombie.call(this, group.type, positions[0]);
    match.zombiesSpawned++;
    const interval = match.spawnInterval;
    /* JG-88: cadencia corta y centro compartido de la horda, inactivos.
    const moreInHorde = match.zombiesSpawned < match.zombiesPerWave &&
        (positions.length === 1 ? group.continues : match.zombiesSpawned % getHordeSize() !== 0);
    match.hordeX = moreInHorde ? (positions[0] + positions.at(-1)) / 2 : null;
    const memberInterval = match.currentWave < BOSS_WAVE ? EARLY_HORDE_MEMBER_INTERVAL : HORDE_MEMBER_INTERVAL;
    const interval = moreInHorde
        ? Math.min(memberInterval, Math.round(match.spawnInterval * 0.75)) : match.spawnInterval;
    */
    match.lastSpawn = time + (isBossWave() ? Math.max(interval, BOSS_ENTRY_WARNING_MS) : interval);
    match.entryWarningLead = getEntryWarningLead(interval);
}

function getDescendingTraffic() {
    const traffic = [];
    for (const zombie of zombies.children.entries) {
        if (!zombie.active) continue;
        traffic.push({
            x: zombie.x, y: zombie.y, height: zombie.height,
            width: zombie.width,
            speed: match.zombiesSpeed * zombie.speedMultiplier, queues: zombie.type !== 'boss', zombie: true
        });
    }
    const add = (shape, speed, extra = {}) => traffic.push({
        x: shape.x, y: shape.y, width: shape.width, height: shape.height, speed, ...extra
    });
    for (const gate of soldierPowerups) add(gate.circle, SOLDIER_POWERUP_SPEED, { gate: true });
    for (const powerup of powerups.children.entries) {
        if (powerup.active) add(powerup, POWERUP_FALL_SPEED, { queues: true });
    }
    if (spikeStrip) add(spikeStrip.shape, SPIKE_SPEED);
    if (barricade) add(barricade.shape, BARRICADE_SPEED,
        { barrier: match.currentWave >= TACTICAL_FIRST_WAVE });
    return traffic;
}

function canEnterTraffic(entry, traffic = getDescendingTraffic()) {
    return traffic.every(other => {
        if (Math.abs(entry.x - other.x) >= (entry.width + other.width) / 2 + TRAFFIC_GAP) return true;
        if (match.currentWave >= TACTICAL_FIRST_WAVE &&
            ((entry.gate && other.zombie) || (entry.zombie && other.gate))) return false;
        const [front, rear] = entry.y > other.y ? [entry, other] : [other, entry];
        const gap = front.y - rear.y - (front.height + rear.height) / 2;
        // Estos objetos harán cola tras el tronco, sin atravesarlo.
        if (front.barrier && rear.queues) return gap >= TRAFFIC_GAP;
        const framesToExit = Math.max(0, (GAME_HEIGHT + 50 - front.y) / front.speed);
        return gap >= TRAFFIC_GAP + Math.max(0, rear.speed - front.speed) * framesToExit;
    });
}

function findTrafficLane(entry, preferredLane, strict = false) {
    const traffic = getDescendingTraffic();
    const reservedLane = getConcentratedZombieLane();
    for (let offset = 0; offset < (strict ? 1 : ZOMBIE_SPAWN_LANES); offset++) {
        const lane = (preferredLane + offset) % ZOMBIE_SPAWN_LANES;
        if (lane === reservedLane || (entryMarker?.visible &&
            lane === getCollisionLane(entryMarker.x))) continue;
        const x = getLaneCenter(lane);
        if (!roadBlocksEntry({ ...entry, x }) && canEnterTraffic({ ...entry, x }, traffic)) return x;
    }
    return null;
}

function getEntryWarningLead(interval) {
    if (isBossWave()) return BOSS_ENTRY_WARNING_MS;
    return Phaser.Math.Clamp(Math.round(interval / 2), MIN_ENTRY_WARNING_MS, ENTRY_WARNING_MS);
}

function updateEntryWarning(time) {
    const visible = !match.gameOver && match.zombiesSpawned < match.zombiesPerWave &&
        match.lastSpawn > time && match.lastSpawn - time <= match.entryWarningLead;
    const x = visible ? getNextZombieX() : null;
    if (x !== null) {
        entryMarker.x = x;
        const boss = isBossWave();
        const label = boss ? 'BOSS INCOMING' : 'ZOMBIES';
        if (entryMarker.text !== label) {
            entryMarker.setText(label)
                .setColor(boss ? '#fff1c6' : '#d7fbff')
                .setBackgroundColor(boss ? '#5b3d16' : '#165368');
        }
    }
    entryMarker.setVisible(x !== null);
}

function updateEntities() {
    updateSpikeStrip.call(this);
    if (match.gameOver) return;
    updateBarricade.call(this);
    if (match.gameOver) return;
    updateBarrel();
    const traffic = getTrafficShapes();
    // La copia permite destruir zombis sin alterar el recorrido.
    for (const zombie of [...zombies.children.entries]) {
        if (!zombie.active) continue;
        zombie.y = getQueuedY(zombie, match.zombiesSpeed * zombie.speedMultiplier, traffic);
        if (zombie.type === 'boss') moveBoss.call(this, zombie);
        if (!zombie.seen && zombie.y + zombie.height / 2 >= 0 && zombie.y < GAME_HEIGHT) {
            zombie.seen = true;
            match.encounterExposure[zombie.type] = (match.encounterExposure[zombie.type] ?? 0) + 1;
        }
        if (zombie.healthBar) {
            zombie.healthBar.x = zombie.x;
            zombie.healthBar.y = zombie.y - zombie.height / 2 - 8;
        }
        if (zombie.y > GAME_OVER_THRESHOLD) {
            if (zombie.type === 'boss' && match.zombiesPerWave === 1) match.zombiesSpawned--;
            removeZombie(zombie);
            loseLife.call(this);
            if (match.gameOver) return;
        }
    }
    checkWaveComplete.call(this);
    
    // Actualizar power-ups normales
    [...powerups.children.entries].forEach(powerup => {
        if (powerup.active) {
            powerup.y = getQueuedY(powerup, POWERUP_FALL_SPEED, traffic);
            if (powerup.powerupType === PICKUP_TYPES.MEDKIT &&
                powerup.y >= PICKUP_ENTRY_Y + MEDKIT_MARKER_DISTANCE) medkitMarker.setVisible(false);
            if (powerup.y > GAME_HEIGHT + 50) powerup.destroy();
        }
    });
    
    for (const gate of [...soldierPowerups]) {
        gate.circle.y += SOLDIER_POWERUP_SPEED;
        gate.text.y = gate.circle.y;
        gate.frame?.setPosition(gate.circle.x, gate.circle.y);
        if (gate.circle.y > GAME_HEIGHT + 50) destroySoldierPowerup(gate);
    }
    collectTouchedGate.call(this);
    soldierPowerups.forEach(updateGateFade);
}

// El tronco frena al perseguidor y la cola conserva sus separaciones.
// Al romperlo, cada objeto recupera inmediatamente su velocidad habitual.
function getTrafficShapes() {
    return [...zombies.children.entries, ...soldierPowerups.map(gate => gate.circle),
        ...powerups.children.entries, spikeStrip?.shape, barricade?.shape]
        .filter(shape => shape?.active);
}

function getQueuedY(object, speed, traffic = getTrafficShapes()) {
    let nextY = object.y + speed;
    if (match.currentWave < TACTICAL_FIRST_WAVE || object.type === 'boss') return nextY;
    for (const front of traffic) {
        if (!front.active || front.y <= object.y || Math.abs(front.x - object.x) >=
            ((front.type === 'boss' ? GAME_WIDTH * 2 : front.width) + object.width) / 2 + TRAFFIC_GAP) continue;
        const limit = front.y - (front.height + object.height) / 2 - TRAFFIC_GAP;
        nextY = Math.min(nextY, Math.max(object.y, limit));
    }
    return nextY;
}

function collectTouchedGate(movement = 0) {
    const soldiers = players.children.entries.filter(soldier => soldier.active);
    const frontTop = Math.min(...soldiers.map(soldier => soldier.y - soldier.height / 2));
    const gate = soldierPowerups.find(candidate => {
        if (candidate.passedFront) return false;
        const bottom = candidate.circle.y + candidate.circle.height / 2;
        if (bottom <= frontTop) return false;

        // Resolver primero la caída frontal; después ninguna fila puede recogerla.
        candidate.passedFront = true;
        candidate.fadeStartY = frontTop - candidate.circle.height / 2;
        return movement === 0 && bottom - SOLDIER_POWERUP_SPEED <= frontTop &&
            soldiers.some(soldier => soldier.y - soldier.height / 2 === frontTop &&
                checkGateCollision(soldier, candidate));
    });
    if (gate) collectSoldierPowerup.call(this, gate);
}

function updateGateFade(gate) {
    if (!gate.passedFront) return;
    const alpha = Math.max(0, 1 - (gate.circle.y - gate.fadeStartY) / GATE_FADE_DISTANCE);
    gate.circle.setAlpha(alpha);
    gate.frame?.setAlpha(alpha);
    gate.text.setAlpha(alpha);
}

function spawnSpikeStrip(preferredLane, size) {
    if (spikeStrip || match.currentWave < SPIKE_FIRST_WAVE || match.currentWave === BOSS_WAVE) return;
    const lane = preferredLane ?? (match.currentWave - SPIKE_FIRST_WAVE) % ZOMBIE_SPAWN_LANES;
    const index = match.currentWave - SPIKE_FIRST_WAVE;
    const width = size ? size.columns * ROAD_DAMAGE_CELL_WIDTH : SPIKE_WIDTHS[index % SPIKE_WIDTHS.length];
    const rows = size ? size.rows : 1 + Math.floor(index / SPIKE_WIDTHS.length) % ROAD_DAMAGE_MAX_ROWS;
    if (!SPIKE_WIDTHS.includes(width) || !Number.isInteger(rows) || rows < 1 || rows > ROAD_DAMAGE_MAX_ROWS) return;
    const height = SPIKE_HEIGHT * rows;
    const y = -height / 2 - SPIKE_WARNING_DISTANCE;
    const x = findTrafficLane({ y, width, height, speed: SPIKE_SPEED }, lane, preferredLane !== undefined);
    if (x === null) return;
    const shape = this.add.image(x, y, 'spike-strip-' + width + (rows === 1 ? '' : '-' + rows)).setDepth(-7);
    const warning = this.add.text(x, y, '', {
        fontSize: '13px', fill: '#ffffff', fontStyle: 'bold'
    }).setOrigin(0.5).setDepth(6);
    const marker = this.add.text(x, 198, 'ROAD DAMAGE↓', {
        fontSize: '12px', fill: '#fff2cf', backgroundColor: '#7a2634', padding: { x: 4, y: 3 }
    }).setOrigin(0.5).setDepth(6);
    spikeStrip = { shape, warning, marker, hadLoss: false };
}

function clearSpikeStrip() {
    if (!spikeStrip) return;
    spikeStrip.shape.destroy();
    spikeStrip.warning.destroy();
    spikeStrip.marker.destroy();
    spikeStrip = null;
}

function updateSpikeStrip() {
    if (!spikeStrip) return;
    const { shape, warning, marker } = spikeStrip;
    shape.y += SPIKE_SPEED;
    warning.y = shape.y;
    marker.setVisible(shape.y + shape.height / 2 <= 0);

    applySpikeContact.call(this);
    if (match.gameOver) return;

    if (shape.y - shape.height / 2 > GAME_HEIGHT) {
        const regroup = spikeStrip.hadLoss;
        clearSpikeStrip();
        if (regroup) {
            updateSoldiersFormation.call(this);
            updateSoldierCountDisplay();
        }
    }
}

function applySpikeContact(movement = 0) {
    if (spikeStrip) applyObstacleContact.call(this, spikeStrip, 'spikeLosses', movement);
}

function applyBarricadeContact(movement = 0) {
    if (barricade) applyObstacleContact.call(this, barricade, 'barricadeLosses', movement);
}

function applyObstacleContact(obstacle, counter, movement) {
    const soldiers = [...players.children.entries];
    for (const soldier of soldiers) {
        if (sweepsObstacle(soldier, soldier.x - movement, soldier.x, obstacle.shape)) {
            soldier.destroy();
            match[counter]++;
            obstacle.hadLoss = true;
        }
    }
    if (match.numSoldiers !== players.children.entries.length) {
        match.numSoldiers = players.children.entries.length;
        updateSoldierCountDisplay();
        if (match.numSoldiers === 0) triggerGameOver.call(this);
    }
}

function sweepsSpike(soldier, fromX, toX) {
    return !!spikeStrip && sweepsObstacle(soldier, fromX, toX, spikeStrip.shape);
}

function sweepsObstacle(object, fromX, toX, shape) {
    if (shape.roundObstacle) {
        // Distancia del centro al rectángulo barrido: no hay impactos en esquinas vacías.
        const dx = Math.max(Math.min(fromX, toX) - object.width / 2 - shape.x,
            shape.x - Math.max(fromX, toX) - object.width / 2, 0);
        const dy = Math.max(Math.abs(object.y - shape.y) - object.height / 2, 0);
        return dx * dx + dy * dy < (shape.width / 2) ** 2;
    }
    const left = Math.min(fromX, toX) - object.width / 2;
    const right = Math.max(fromX, toX) + object.width / 2;
    return right > shape.x - shape.width / 2 && left < shape.x + shape.width / 2 &&
        Math.abs(object.y - shape.y) < (object.height + shape.height) / 2;
}

function spawnBarricade(preferredLane, kind = 'log') {
    if (barricade || (!LIGHT_OBSTACLE_ORDER.includes(kind) &&
        (match.currentWave < BARRICADE_FIRST_WAVE || match.currentWave === BOSS_WAVE))) return;
    const definition = ROAD_OBSTACLES[kind];
    const { width, height, texture } = definition;
    const y = -height / 2;
    const lane = preferredLane ?? (match.currentWave +
        (LIGHT_OBSTACLE_ORDER.includes(kind) ? lightObstacleIndex * 2 : 0)) % ZOMBIE_SPAWN_LANES;
    const x = findTrafficLane({ y, width, height,
        speed: BARRICADE_SPEED, barrier: match.currentWave >= TACTICAL_FIRST_WAVE }, lane, preferredLane !== undefined);
    if (x === null) return;
    const health = definition.health ?? BARRICADE_BASE_HEALTH + match.currentWave;
    const shape = this.add.image(x, y, texture).setDepth(5);
    shape.roundObstacle = !!definition.round;
    const label = health === 1 ? null : this.add.text(x, y, 'HP ' + health, {
        fontSize: '12px', fill: '#fff5dc', fontStyle: 'bold'
    }).setOrigin(0.5).setDepth(6);
    barricade = { shape, label, health, kind, hadLoss: false };
}

function clearBarricade(regroup = false) {
    if (!barricade) return;
    const { shape, label, hadLoss } = barricade;
    shape.destroy();
    label?.destroy();
    barricade = null;
    if (regroup && hadLoss) updateSoldiersFormation.call(this);
}

function updateBarricade() {
    if (!barricade) return;
    const { shape, label } = barricade;
    shape.y += BARRICADE_SPEED;
    if (label) label.y = shape.y;
    applyBarricadeContact.call(this);
    if (!match.gameOver && shape.y - shape.height / 2 > GAME_HEIGHT) clearBarricade.call(this, true);
}

function hitBarricade(bullet) {
    bullet.destroy();
    damageBarricade.call(this, bullet.damage);
}

function damageBarricade(damage) {
    if (!barricade?.shape.active) return;
    barricade.health = Math.max(0, barricade.health - damage);
    if (barricade.health) barricade.label?.setText('HP ' + barricade.health);
    else {
        const { kind, shape } = barricade;
        const { x, y } = shape;
        clearBarricade.call(this, true);
        // La recompensa nace donde estaba el coche, sin sortear ni ocupar otra entrada.
        if (kind === 'car') createPickup.call(this, x, y, PICKUP_TYPES.PIERCING);
    }
}

// El barril lateral no bloquea el tráfico ni causa bajas por contacto.
function spawnBarrel() {
    if (barrel || !barricade) return;
    const y = barricade.shape.y + BARREL_OFFSET_Y;
    const side = barricade.shape.x < GAME_WIDTH / 2 ? 1 : -1;
    const candidates = [side, -side].map(direction => barricade.shape.x + direction * BARREL_OFFSET_X);
    const x = candidates.find(candidate => candidate >= BARREL_SIZE / 2 &&
        candidate <= GAME_WIDTH - BARREL_SIZE / 2 && !roadBlocksEntry({
            x: candidate, y, width: BARREL_SIZE, height: BARREL_SIZE, speed: BARRICADE_SPEED
        }));
    if (x === undefined) return;
    const radius = this.add.circle(x, y, BARREL_RADIUS, 0xffc266, 0.04)
        .setStrokeStyle(2, 0xffc266, 0.65).setDepth(3);
    const shape = this.add.rectangle(x, y, BARREL_SIZE, BARREL_SIZE, 0xa94322)
        .setStrokeStyle(2, 0xffdf88).setDepth(5);
    const label = this.add.text(x, y, 'BOOM\n' + BARREL_HEALTH, {
        fontSize: '10px', fill: '#fff5dc', align: 'center'
    }).setOrigin(0.5).setDepth(6);
    barrel = { shape, radius, label, health: BARREL_HEALTH, anchor: barricade.shape };
}

function clearBarrel() {
    if (!barrel) return;
    barrel.shape.destroy(); barrel.radius.destroy(); barrel.label.destroy();
    barrel = null;
}

function updateBarrel() {
    if (!barrel) return;
    const { shape, anchor, radius, label } = barrel;
    shape.y = anchor.active ? anchor.y + BARREL_OFFSET_Y : shape.y + BARRICADE_SPEED;
    radius.setPosition(shape.x, shape.y);
    label.setPosition(shape.x, shape.y);
    if (shape.y - BARREL_SIZE / 2 > GAME_HEIGHT) clearBarrel();
}

function hitBarrel(bullet) {
    if (!barrel || !bullet.active) return;
    bullet.destroy();
    barrel.health -= bullet.damage;
    if (barrel.health > 0) {
        barrel.label.setText('BOOM\n' + barrel.health);
        return;
    }
    const { x, y } = barrel.shape;
    clearBarrel(); // Consumir antes de las bajas: ni otra bala ni un cambio de ronda lo repiten.
    const flash = this.add.circle(x, y, BARREL_RADIUS, 0xffc266, 0.2)
        .setStrokeStyle(3, 0xffdf88).setDepth(7);
    this.tweens.add({ targets: flash, alpha: 0, duration: 300, onComplete: () => flash.destroy() });
    // Resolver el tronco antes de las bajas y de cualquier cambio de oleada.
    // Puertas y recogibles no tienen vida y no reciben daño de explosión.
    if (barricade?.shape.active &&
        Math.hypot(barricade.shape.x - x, barricade.shape.y - y) <= BARREL_RADIUS) {
        damageBarricade.call(this, BARREL_DAMAGE);
    }
    for (const zombie of [...zombies.children.entries]) {
        if (zombie.active && Math.hypot(zombie.x - x, zombie.y - y) <= BARREL_RADIUS) {
            damageZombie.call(this, zombie, BARREL_DAMAGE, false);
        }
    }
    checkWaveComplete.call(this);
}

function moveBoss(zombie) {
    const edge = zombie.width / 2;
    const index = zombie.bossIndex;
    const slot = GAME_WIDTH / (match.zombiesPerWave + 1);
    const center = slot * (index + 1);
    const travel = Math.min(slot * 0.38, Math.max(0, (slot - zombie.width - TRAFFIC_GAP) / 2));
    const left = Math.max(edge, center - travel);
    const right = Math.min(GAME_WIDTH - edge, center + travel);
    const nextX = zombie.x + zombie.patrolVelocity;
    zombie.x = Phaser.Math.Clamp(nextX, left, right);
    if (zombie.x !== nextX) zombie.patrolVelocity *= -1;
    if (zombie.bossStyle === 'spitter' && zombie.y > 0 && simulationTime() >= zombie.nextShotAt) {
        const target = players.children.entries.find(soldier => soldier.active);
        const shot = this.add.circle(zombie.x, zombie.y + zombie.height / 2, 8, 0xf19169);
        const distance = Math.max(1, target?.y - shot.y || 1);
        shot.vx = Phaser.Math.Clamp(((target?.x ?? zombie.x) - shot.x) / distance * BOSS_SHOT_SPEED,
            -BOSS_SHOT_SPEED, BOSS_SHOT_SPEED);
        bossShots.push(shot);
        zombie.nextShotAt += BOSS_SHOT_INTERVAL_MS;
    }
}

function updateBossShots() {
    for (const shot of bossShots) {
        if (!shot.active) continue;
        shot.x += shot.vx;
        shot.y += BOSS_SHOT_SPEED;
        if (players.children.entries.some(soldier => soldier.active &&
            Math.abs(shot.x - soldier.x) < (shot.width + soldier.width) / 2 &&
            Math.abs(shot.y - soldier.y) < (shot.height + soldier.height) / 2)) {
            shot.destroy();
            match.numSoldiers = Math.max(0, match.numSoldiers - 1);
            updateSoldiersFormation.call(this);
            updateSoldierCountDisplay();
            if (match.numSoldiers === 0) triggerGameOver.call(this);
        } else if (shot.y > GAME_HEIGHT + 20) shot.destroy();
    }
    bossShots = bossShots.filter(shot => shot.active);
}

function getCollisionLane(x) {
    return Math.max(0, Math.min(ZOMBIE_SPAWN_LANES - 1,
        Math.floor(x * ZOMBIE_SPAWN_LANES / GAME_WIDTH)));
}

function bucketZombiesByLane(enemies) {
    const lanes = Array.from({ length: ZOMBIE_SPAWN_LANES }, () => []);
    for (const zombie of enemies) {
        if (!zombie.active) continue;
        const radius = (BULLET_WIDTH + (zombie.width || ZOMBIE_WIDTH)) / 2;
        const first = getCollisionLane(zombie.x - radius);
        const last = getCollisionLane(zombie.x + radius);
        for (let lane = first; lane <= last; lane++) lanes[lane].push(zombie);
    }
    return lanes;
}

function tunnelWallBlocksBullet(bullet, fromY = bullet.y) {
    const section = roadSection;
    if (section?.kind !== 'tunnel') return false;
    const outsideRoad = bullet.x - bullet.width / 2 < section.left ||
        bullet.x + bullet.width / 2 > section.right;
    if (!outsideRoad) return false;
    // Barrer el movimiento de la bala y el del túnel en el mismo paso.
    const top = Math.min(section.previousY ?? section.y, section.y) - section.height / 2;
    const bottom = Math.max(section.previousY ?? section.y, section.y) + section.height / 2;
    return Math.max(fromY, bullet.y) + bullet.height / 2 > top &&
        Math.min(fromY, bullet.y) - bullet.height / 2 < bottom;
}

function handleBulletCollisions() {
    const shots = [...bullets.children.entries];
    if (!shots.length) return;
    const enemies = [...zombies.children.entries];
    const lanes = enemies.length >= DENSE_COLLISION_MIN_ENEMIES && shots.length >= 8
        ? bucketZombiesByLane(enemies) : null;

    for (const bullet of shots) {
        if (!bullet.active) continue;
        const previousY = bullet.previousY ?? bullet.y;
        bullet.previousY = bullet.y;
        if (tunnelWallBlocksBullet(bullet, previousY)) {
            bullet.destroy();
            continue;
        }
        const candidates = lanes ? lanes[getCollisionLane(bullet.x)] : enemies;
        let hit = false;
        for (const zombie of candidates) {
            if (zombie.active && !bullet.hitZombies?.has(zombie) && checkCollision(bullet, zombie)) {
                processBulletZombieHit.call(this, bullet, zombie);
                hit = true;
                if (!bullet.active) break;
            }
        }
        if (hit || !bullet.active) continue;
        if (barrel && sweepsObstacle(bullet, bullet.x, bullet.x, barrel.shape)) {
            hitBarrel.call(this, bullet);
            continue;
        }
        if (barricade && sweepsObstacle(bullet, bullet.x, bullet.x, barricade.shape)) {
            hitBarricade.call(this, bullet);
            continue;
        }
        const bridgeTarget = getBridgeTarget();
        if (bridgeTarget && sweepsObstacle(bullet, bullet.x, bullet.x, bridgeTarget)) {
            hitBridge(bullet);
            continue;
        }
        if (decoy?.shape?.active && sweepsObstacle(bullet, bullet.x, bullet.x, decoy.shape)) {
            bullet.destroy();
            match.decoyLane = decoy.lane;
            match.decoyUntil = simulationTime() + DECOY_DURATION_MS;
            decoy.shape.destroy();
            decoy.shape = null;
            decoy.label.setText('HORDE -> ' + (decoy.lane + 1));
            continue;
        }
        const crate = powerups.children.entries.find(pickup => pickup.active && pickup.sealed &&
            sweepsObstacle(bullet, bullet.x, bullet.x, pickup));
        if (crate) {
            revealSupplyCrate(bullet, crate);
            continue;
        }
        const gate = soldierPowerups.find(candidate => checkGateCollision(bullet, candidate));
        if (gate) processBulletPowerupHit(bullet, gate);
    }
}

function revealSupplyCrate(bullet, crate) {
    if (!bullet.active || !crate.active || !crate.sealed) return;
    bullet.destroy();
    crate.sealed = false;
    crate.powerupType = crate.hiddenPickupType;
    delete crate.hiddenPickupType;
    crate.setTexture('powerup-' + crate.powerupType);
}

function cleanupOffscreenBullets() {
    [...bullets.children.entries].forEach(bullet => {
        if (bullet.active && bullet.y < -10) bullet.destroy();
    });
}

// ============ FUNCIONES DE JUEGO ============

function shootBulletFrom(soldier) {
    const bullet = this.add.image(soldier.x, soldier.y - PLAYER_HEIGHT / 2 - 10, 'bullet');
    bullet.previousY = bullet.y;
    this.physics.add.existing(bullet);
    bullets.add(bullet);
    bullet.body.setVelocityY(-BULLET_SPEED);
    bullet.damage = match.bulletDamage;
    bullet.remainingTargets = simulationTime() < match.piercingUntil ? PIERCING_TARGETS : 1;
    if (bullet.remainingTargets > 1) bullet.hitZombies = new Set();
    playSound.call(this, 'shot');
}

function spawnZombie(type = 'normal', laneX = GAME_WIDTH / 2) {
    const { width, height, speed, bonusHealth } = ZOMBIE_TYPES[type];
    const x = laneX;
    const zombie = this.add.image(x, -height, 'zombie-' + type);
    if (!reducedMotion) {
        zombie.setAlpha(0.45);
        this.tweens.add({ targets: zombie, alpha: 1, duration: 220, ease: 'Sine.Out' });
    }
    this.physics.add.existing(zombie);

    zombie.health = match.currentZombieHealth + bonusHealth;
    zombie.maxHealth = zombie.health;
    zombie.speedMultiplier = speed;
    zombie.type = type;
    if (type === 'boss') {
        const plan = match.zombiePlan[match.zombiesSpawned];
        zombie.bossIndex = match.zombiesSpawned;
        zombie.bossStyle = plan?.style ?? 'brute';
        zombie.patrolVelocity = (plan?.direction ?? 1) * BOSS_PATROL_SPEED *
            (zombie.bossStyle === 'spitter' ? 0.65 : 1);
        zombie.nextShotAt = simulationTime() + BOSS_SHOT_INTERVAL_MS;
        zombie.health += Math.floor(match.currentWave / BOSS_WAVE) * 3;
        zombie.maxHealth = zombie.health;
        zombie.setTexture('zombie-boss-' + zombie.bossStyle);
    }
    zombie.healthBar = this.add.rectangle(x, zombie.y - height / 2 - 8, width - 4, 4, 0x65dbc6);

    zombies.add(zombie);
    match.zombiesInWave++;
}

function spawnSoldierPowerup(preferredLane, plannedWidth) {
    clearSoldierPowerups();
    const width = plannedWidth ?? GATE_WIDTHS[(match.currentWave - 1) % GATE_WIDTHS.length];
    const y = -GATE_HEIGHT / 2;
    const lane = preferredLane ?? Math.floor(encounterRandom() * ZOMBIE_SPAWN_LANES);
    const x = findTrafficLane({ y, width, height: GATE_HEIGHT, speed: SOLDIER_POWERUP_SPEED, gate: true }, lane, preferredLane !== undefined);
    if (x === null) return;
    // Conserva la clave histórica para los consumidores de la puerta.
    const circle = this.add.rectangle(x, y, width, GATE_HEIGHT, 0xff0000);
    const frame = this.add.image(x, y, 'gate-frame-' + width);
    const text = this.add.text(x, y, '', {
        fontSize: width === GATE_WIDTHS[0] ? '10px' : '12px', fill: '#ffffff', fontStyle: 'bold', align: 'center'
    }).setOrigin(0.5);
    const value = getInitialGateValue(width);
    const gate = { circle, frame, text, value };
    updateGateDisplay(gate);
    soldierPowerups.push(gate);
}

function getInitialGateValue(width) {
    const slots = getFormationSlots(match.numSoldiers, GAME_WIDTH / 2);
    if (!slots.length) return -1;

    // Cuenta cuantos tiradores caben en la misma ventana horizontal de impacto.
    const firingWidth = width + BULLET_WIDTH;
    const firingXs = slots.map(slot => slot.x).sort((a, b) => a - b);
    const shooters = Math.max(...firingXs.map(left =>
        firingXs.filter(x => x >= left && x < left + firingWidth).length));
    const firingTime = (slots[0].y - PLAYER_HEIGHT / 2 - GATE_FIRING_CLEARANCE) /
        SOLDIER_POWERUP_SPEED * SIMULATION_STEP_MS;
    // El primer tirador necesita margen para entrar al carril cuando la puerta ya está bajando.
    const aimFraction = match.numSoldiers === 1 && match.currentWave <= EARLY_GATE_LAST_WAVE
        ? EARLY_GATE_AIM_FRACTION : 1;
    const shots = Math.floor(firingTime * aimFraction / getNormalFireRate());
    const thirdRowResistance = match.numSoldiers > SOLDIERS_PER_ROW * 2 ? GATE_THIRD_ROW_RESISTANCE : 0;
    return -Math.max(1, shooters * shots - GATE_IDEAL_NET_RECRUITS + thirdRowResistance);
}

function getSoldierCountAfterGate(gate) {
    return Phaser.Math.Clamp(match.numSoldiers + gate.value, 0, match.soldierLimit);
}

function updateSoldierCountDisplay() {
    soldiersText.setText('Soldiers: ' + match.numSoldiers + ' / ' + match.soldierLimit);
    soldierPowerups.forEach(updateGateDisplay);
}

function updateGateDisplay(gate) {
    const value = gate.value > 0 ? '+' + gate.value : String(gate.value);
    const remaining = getSoldierCountAfterGate(gate);
    const change = remaining - match.numSoldiers;
    const effective = change > 0 ? '+' + change : String(change);
    const effect = remaining === 0 ? 'GAME OVER' : change === 0 ? 'NO CHANGE' : 'GET ' + effective;
    gate.text.setText(value + '\n' + effect);
    const color = gate.value < 0 ? 0x8d2d43 : gate.value === 0 ? 0x625130 : 0x145b54;
    gate.circle.setFillStyle(remaining === 0 ? 0x761d35 : change === 0 ? 0x435261 : color)
        .setStrokeStyle(2, remaining === 0 ? 0xff718a : change === 0 ? 0xb8c7d1 : 0xffdfb4);
}

function destroySoldierPowerup(gate) {
    soldierPowerups.splice(soldierPowerups.indexOf(gate), 1);
    gate.circle.destroy();
    gate.frame?.destroy();
    gate.text.destroy();
}

function clearSoldierPowerups() {
    for (const gate of [...soldierPowerups]) destroySoldierPowerup(gate);
}

function checkGateCollision(object, gate, movement = 0) {
    const { circle } = gate;
    const left = object.x - Math.max(0, movement) - object.width / 2;
    const right = object.x - Math.min(0, movement) + object.width / 2;
    return left < circle.x + circle.width / 2 && right > circle.x - circle.width / 2 &&
        Math.abs(object.y - circle.y) < (object.height + circle.height) / 2;
}

function checkCollision(obj1, obj2) {
    let distance = Phaser.Math.Distance.Between(obj1.x, obj1.y, obj2.x, obj2.y);
    let minDistance = ((obj1.width || PLAYER_WIDTH) + (obj2.width || ZOMBIE_WIDTH)) / 2;
    return distance < minDistance;
}

function removeZombie(zombie) {
    if (!zombie.active) return;
    zombie.healthBar?.destroy();
    zombie.destroy();
    match.zombiesInWave--;
}

function loseLife() {
    if (match.gameOver) return;
    match.lives = Math.max(0, match.lives - 1);
    match.livesLost++;
    livesText.setText('Lives: ' + match.lives);
    if (!reducedMotion) {
        this.cameras.main.shake(HIT_FEEDBACK_DURATION, 0.006);
        this.tweens.add({ targets: livesText, alpha: { from: 0.2, to: 1 }, duration: 300 });
    }
    playSound.call(this, 'life');
    if (match.lives === 0) triggerGameOver.call(this);
}

function spawnDeathParticles(x, y) {
    if (reducedMotion) return;
    for (let i = 0; i < PARTICLE_COUNT; i++) {
        const particle = this.add.circle(x, y, 3, 0xff9f81);
        this.tweens.add({
            targets: particle,
            x: x + Phaser.Math.Between(-35, 35),
            y: y + Phaser.Math.Between(-35, 35),
            alpha: 0,
            duration: 230,
            ease: 'Quad.Out',
            onComplete: () => particle.destroy()
        });
    }
}

function processBulletZombieHit(bullet, zombie) {
    if (!bullet.active || !zombie.active || bullet.hitZombies?.has(zombie)) return;
    bullet.hitZombies?.add(zombie);
    bullet.remainingTargets = (bullet.remainingTargets ?? 1) - 1;
    if (bullet.remainingTargets <= 0) bullet.destroy();
    damageZombie.call(this, zombie, bullet.damage);
}

function damageZombie(zombie, damage, completeWave = true) {
    if (!zombie.active) return;
    const { x: zombieX, y: zombieY } = zombie;
    zombie.health -= damage;
    
    updateHealthBar(zombie);
    
    if (zombie.health <= 0) {
        removeZombie(zombie);
        spawnDeathParticles.call(this, zombieX, zombieY);
        playSound.call(this, 'kill');
        
        match.score += zombie.type === 'boss' ? BOSS_REWARD : ZOMBIE_REWARD;
        updateScoreDisplay();
        if (zombie.type === 'boss' && isBossWave()) {
            match.bossesDefeatedInWave++;
            if (match.bossesDefeatedInWave === match.zombiesPerWave) {
                match.soldierLimit = Math.min(MAX_SOLDIERS,
                    match.soldierLimit + BOSS_SOLDIER_LIMIT_INCREASE);
                updateSoldierCountDisplay();
            }
        }
        
        // Las mejoras se deciden al planificar la oleada, nunca por bajas fortuitas.
        
        if (completeWave) checkWaveComplete.call(this);
    }
}

function processBulletPowerupHit(bullet, gate) {
    bullet.destroy();
    gate.value++;
    updateGateDisplay(gate);
}

function collectSoldierPowerup(gate) {
    animateCollection.call(this, gate.circle.x, gate.circle.y);
    const newSoldiers = getSoldierCountAfterGate(gate);
    clearSoldierPowerups();

    if (newSoldiers === 0) {
        match.numSoldiers = 0;
        players.clear(true, true);
        updateSoldierCountDisplay();
        triggerGameOver.call(this);
        return;
    }

    // Mensajes según resultado
    if (newSoldiers === match.numSoldiers) {
        if (match.numSoldiers === match.soldierLimit && gate.value > 0) {
            showUpgradeText.call(this, 'MAX SOLDIERS REACHED!');
        } else {
            showUpgradeText.call(this, 'NO CHANGE');
        }
    } else {
        let diff = newSoldiers - match.numSoldiers;
        showUpgradeText.call(this, `${diff > 0 ? '+' : ''}${diff} SOLDIERS!`);
    }
    
    if (newSoldiers !== match.numSoldiers) {
        match.numSoldiers = newSoldiers;
        updateSoldiersFormation.call(this);
        updateSoldierCountDisplay();
    }
    playSound.call(this, 'powerup');
}

function clearScout() {
    scout?.destroy();
    scoutWarning?.destroy();
    scout = null;
    scoutWarning = null;
}

function updateScout(time) {
    const offer = match.waveObjects.find(event => event.type === 'scout' && event.done && !event.cancelled);
    if (!offer) return;
    if (!scoutEnteredThisWave && roadSection) {
        offer.enteredAt = time + SCOUT_WARNING_MS;
        return;
    }
    const direction = match.currentWave % 2 ? 1 : -1;
    const entryX = direction === 1 ? 0 : GAME_WIDTH;
    const elapsed = time - offer.enteredAt + SCOUT_ENTRY_MS;

    if (!scoutEnteredThisWave) {
        if (elapsed < SCOUT_ENTRY_MS - SCOUT_WARNING_MS) return;
        if (elapsed < SCOUT_ENTRY_MS) {
            scoutWarning ??= this.add.text(entryX + direction * 12, SCOUT_EDGE_Y,
                direction === 1 ? 'SCOUT >' : '< SCOUT', {
                    fontSize: '14px', color: '#ffffff', backgroundColor: '#173952'
                }).setOrigin(direction === 1 ? 0 : 1, 0.5).setDepth(6);
            return;
        }
        clearScout();
        scoutEnteredThisWave = true;
        scout = this.add.image(entryX - direction * PLAYER_WIDTH / 2, SCOUT_EDGE_Y, 'soldier').setDepth(5);
        scout.nextShotAt = 0;
    }
    if (!scout) return;

    scout.x += direction * SCOUT_SPEED;
    if (scout.x < -PLAYER_WIDTH / 2 || scout.x > GAME_WIDTH + PLAYER_WIDTH / 2) {
        clearScout();
        return;
    }
    const crossing = Phaser.Math.Clamp(scout.x / GAME_WIDTH, 0, 1);
    scout.y = SCOUT_EDGE_Y + (SCOUT_Y - SCOUT_EDGE_Y) * Math.sin(Math.PI * crossing);
    const touched = players.children.entries.some(soldier => soldier.active &&
        Math.abs(soldier.x - scout.x) < (soldier.width + scout.width) / 2 &&
        Math.abs(soldier.y - scout.y) < (soldier.height + scout.height) / 2);
    if (!touched) {
        if (scout.x >= 0 && scout.x <= GAME_WIDTH) shootWhenReady.call(this, scout, time);
        return;
    }

    animateCollection.call(this, scout.x, scout.y);
    clearScout();
    if (match.numSoldiers < match.soldierLimit) {
        match.numSoldiers++;
        updateSoldiersFormation.call(this);
        updateSoldierCountDisplay();
        showUpgradeText.call(this, '+1 SOLDIER!');
    } else {
        showUpgradeText.call(this, 'MAX SOLDIERS REACHED!');
    }
    playSound.call(this, 'powerup');
}

function pickPowerupType(roll = encounterRandom()) {
    if (roll < POWERUP_DAMAGE_CHANCE) return PICKUP_TYPES.DAMAGE;
    if (roll < POWERUP_DAMAGE_CHANCE + POWERUP_SPEED_CHANCE) return PICKUP_TYPES.SPEED;
    return PICKUP_TYPES.RAPID_FIRE;
}

function getWavePowerupType() {
    match.wavePowerupType ??= pickPowerupType();
    return match.wavePowerupType;
}

function hasPickup(type) {
    return powerups.children.entries.some(pickup => pickup.active && pickup.powerupType === type);
}

function spawnLanePickup(type, preferredLane, behindBarrier = false) {
    const preferred = preferredLane ?? (match.currentWave + type) % ZOMBIE_SPAWN_LANES;
    const y = behindBarrier ? -POWERUP_SIZE : PICKUP_ENTRY_Y;
    const entry = { y, width: POWERUP_SIZE, height: POWERUP_SIZE, speed: POWERUP_FALL_SPEED, queues: true };
    const x = findTrafficLane(entry, preferred, preferredLane !== undefined);
    return x !== null && spawnPowerup.call(this, x, entry.y, type);
}

// Cada entrada espera por separado: una puerta ocupada no retiene otros tipos.
function planWaveObjects(carry = []) {
    const wave = match.currentWave;
    const duration = Math.max(WAVE_OBJECT_MIN_DURATION_MS,
        match.zombiesPerWave * match.spawnInterval);
    // JG-88: antes se estimaba con Math.min(match.spawnInterval, HORDE_MEMBER_INTERVAL).
    const progress = Math.min(1, (wave - 1) / ENCOUNTER_THREAT_RAMP_WAVES);
    // El crecimiento de salud, velocidad y cantidad ya consume parte del presupuesto.
    const pressure = Math.min(4, (wave - 1) * 0.08 + Math.max(0, match.zombiesSpeed - 2));
    const earlyRamp = wave >= 6 ? Math.min(2, (wave - 5) * 0.35) : 0;
    let budget = Math.max(wave >= SPIKE_FIRST_WAVE ? 2 : 1,
        duration / 60000 * (ENCOUNTER_THREAT_START + Math.sqrt(progress) *
        (ENCOUNTER_THREAT_MAX - ENCOUNTER_THREAT_START)) - pressure + earlyRamp);
    match.waveObjects = carry;
    budget -= carry.filter(event => !event.done).reduce((sum, event) => sum + event.cost, 0);
    match.waveNovelty = null;
    match.concentratedLane = null;
    match.zombiePlan = [];
    match.plannedWave = wave;
    if (isBossWave(wave)) {
        const styles = ['brute'];
        if (wave >= 10) styles.push('weaver');
        if (wave >= 15) styles.push('spitter');
        match.zombiePlan = Array.from({ length: match.zombiesPerWave }, (_, index) => ({
            type: 'boss', laneIndex: index, continues: false,
            style: wave === BOSS_WAVE ? 'brute' : styles[Math.floor(encounterRandom() * styles.length)],
            direction: wave === BOSS_WAVE ? 1 : encounterRandom() < 0.5 ? -1 : 1
        }));
        return;
    }
    // Tres ventanas iniciales, y más oportunidades espaciadas en las oleadas largas.
    const windows = Math.max(3, Math.floor(duration / ENCOUNTER_WINDOW_MS));
    const occupied = new Set(carry.filter(event => !event.cancelled).map(event => event.type));
    let previous = null;
    for (let i = 0; i < windows; i++) {
        const options = ENCOUNTER_CATALOG.filter(card => {
            if (wave === 1) return card.id === 'rest';
            if (wave < card.minWave || card.cost > budget ||
                duration / windows < card.lead || card.space > GAME_WIDTH / 2) return false;
            if (card.restWaves &&
                wave - (match.encounterLastSeen[card.id] ?? -100) <= card.restWaves) return false;
            if (match.waveObjects.some(event => card.incompatible.includes(event.card) ||
                (ENCOUNTER_CATALOG.find(other => other.id === event.card)?.incompatible ?? [])
                    .includes(card.id))) return false;
            if (card.pieces.some(piece => occupied.has(piece) &&
                ['upgrade', 'road', 'medkit', 'scout', 'decoy'].includes(piece))) return false;
            if (card.id === 'aid' && (occupied.has('scout') || match.lives >= STARTING_LIVES ||
                wave - match.lastAidWave <= ENCOUNTER_AID_REST_WAVES)) return false;
            if (card.id === 'scout' && (occupied.has('medkit') ||
                wave - match.lastAidWave <= ENCOUNTER_AID_REST_WAVES)) return false;
            if (card.needs.some(piece => (match.encounterExposure[piece] ?? 0) < 2)) return false;
            const unknown = card.pieces.filter(piece => !match.encounterExposure[piece]);
            return !unknown.length || (unknown.length === 1 && !match.waveNovelty &&
                i <= 1 && card.pieces.length === 1);
        });
        if (!options.length) continue;
        const card = encounterChoice(options, item => {
            const repeated = match.encounterLastSeen[item.id] === wave - 1 ? 0.3
                : match.waveObjects.some(event => event.card === item.id) ? 0.6 : 1;
            const affinity = previous && item.id !== previous.id &&
                item.pieces.length && previous.pieces.length ? 1.3 : 1;
            const novelty = item.pieces.some(piece => !match.encounterExposure[piece])
                ? 1 + Math.min(3, (wave - item.minWave) * 0.2) : 1;
            return ((1 - progress) * item.early + progress * item.late) * repeated * affinity * novelty;
        });
        if (!card.pieces.length) continue;
        const lane = Math.floor(encounterRandom() * ZOMBIE_SPAWN_LANES);
        const rewardLane = (lane + 2 + Math.floor(encounterRandom() * 2)) % ZOMBIE_SPAWN_LANES;
        const layout = { pressureLane: lane, rewardLane, barrel: !!card.barrel };
        const fraction = (i + 0.25 + encounterRandom() * 0.45) / windows;
        for (const type of card.pieces) {
            const event = { type, card: card.id, cost: card.cost,
                progress: fraction, due: match.waveStartedAt + duration * fraction,
                retryAt: 0, done: false, lane: type === 'spikes' || type === 'decoy' ? lane : rewardLane,
                layout, expires: match.waveStartedAt + duration * fraction + ENCOUNTER_RETRY_LIMIT_MS,
                offeredWave: wave };
            if (type === 'gate') event.gateWidth = GATE_WIDTHS[Math.floor(encounterRandom() * GATE_WIDTHS.length)];
            if (type === 'spikes') event.spikeSize = {
                columns: SPIKE_WIDTHS[Math.floor(encounterRandom() * SPIKE_WIDTHS.length)] / ROAD_DAMAGE_CELL_WIDTH,
                rows: 1 + Math.floor(encounterRandom() * Math.min(ROAD_DAMAGE_MAX_ROWS, 1 + Math.floor(wave / 10)))
            };
            if (type === 'barricade') event.obstacleKind = card.barrel ? 'log'
                : ROAD_OBSTACLE_ORDER[Math.floor(encounterRandom() * ROAD_OBSTACLE_ORDER.length)];
            if (type === 'road') event.roadKind = ROAD_SECTION_KINDS[
                Math.floor(encounterRandom() * ROAD_SECTION_KINDS.length)];
            match.waveObjects.push(event);
            occupied.add(type);
            if (!match.encounterExposure[type]) match.waveNovelty = type;
        }
        // JG-88: if (card.horde) match.concentratedLane = lane;
        budget -= card.cost;
        previous = card;
    }
    const randomState = match.encounterRandomState;
    // Oferta adicional: independiente del presupuesto y de otras recompensas.
    const lanes = Array.from({ length: ZOMBIE_SPAWN_LANES }, (_, lane) => lane)
        .filter(lane => lane !== getConcentratedZombieLane());
    match.waveObjects.unshift({
        type: 'supply', card: 'supply', cost: 0, guaranteed: true,
        lane: lanes[Math.floor(encounterRandom() * lanes.length)],
        pickupType: pickPowerupType(),
        due: match.waveStartedAt + Math.min(duration * SUPPLY_ENTRY_DURATION_FRACTION,
            SUPPLY_ENTRY_MIN_MS + encounterRandom() * SUPPLY_ENTRY_SPREAD_MS),
        progress: Infinity, retryAt: 0, done: false, offeredWave: wave
    });
    match.encounterRandomState = randomState;
    for (let index = 0; index < match.zombiesPerWave; index++) {
        // JG-88: const groupSize = 1 + Math.floor(encounterRandom() * getHordeSize());
        const variants = [{ type: 'normal', weight: 8 },
            { type: 'fast', weight: wave >= FAST_FIRST_WAVE ? 1 + progress * 4 : 0 },
            { type: 'tough', weight: wave >= TOUGH_FIRST_WAVE ? 1 + progress * 3 : 0 }]
            .filter(option => option.weight > 0 && (option.type === 'normal' ||
                match.encounterExposure[option.type] || !match.waveNovelty));
        const type = encounterChoice(variants, option => option.weight).type;
        if (type !== 'normal' && !match.encounterExposure[type]) match.waveNovelty = type;
        // JG-88: const paired = wave >= PAIRED_ZOMBIE_FIRST_WAVE && encounterRandom() < progress * 0.6;
        // for (let member = 0; member < groupSize && index < match.zombiesPerWave; member++, index++)
        //     match.zombiePlan.push({ type, laneIndex: groupIndex * 2,
        //         continues: member + 1 < groupSize && index + 1 < match.zombiesPerWave, paired });
        match.zombiePlan.push({ type, laneIndex: Math.floor(encounterRandom() * ZOMBIE_SPAWN_LANES),
            continues: false, paired: false });
    }
}

function updateDecoy(time) {
    if (decoy && time >= decoy.expires && time >= match.decoyUntil) {
        decoy.shape?.destroy();
        decoy.label.destroy();
        decoy = null;
    }
    if (time >= match.decoyUntil) match.decoyLane = null;
}

function updateWaveObjects(time) {
    for (const event of match.waveObjects) {
        if (event.done || time < event.retryAt) continue;
        if (event.expires && time > event.expires) { event.done = true; event.cancelled = true; continue; }
        if (time < event.due && match.zombiesSpawned / match.zombiesPerWave < event.progress) continue;
        if (event.afterBarrier) {
            const barrier = match.waveObjects.find(candidate => candidate.type === 'barricade');
            if (!barrier.done || time < barrier.enteredAt + TACTICAL_REWARD_DELAY_MS) continue;
        }
        let entered = false;
        if (event.type === 'supply') {
            // Carril fijo: esperar tráfico/terreno sin caducar ni volver a sortear.
            const entry = { x: getLaneCenter(event.lane), y: -POWERUP_SIZE,
                width: POWERUP_SIZE, height: POWERUP_SIZE, speed: POWERUP_FALL_SPEED, queues: true };
            if (!roadBlocksEntry(entry) && canEnterTraffic(entry)) {
                createPickup.call(this, entry.x, entry.y, event.pickupType, true);
                entered = true;
            }
        } else if (event.type === 'gate' && !soldierPowerups.length) {
            spawnSoldierPowerup.call(this, event.lane, event.gateWidth);
            entered = soldierPowerups.length > 0;
        } else if (event.type === 'spikes' && !spikeStrip) {
            spawnSpikeStrip.call(this, event.lane, event.spikeSize);
            entered = !!spikeStrip;
        } else if (event.type === 'barricade' && !barricade) {
            // El tronco conserva la escena del barril; las demás entradas varían sin añadir tráfico.
            const kind = event.obstacleKind ?? (event.layout?.barrel ? 'log'
                : ROAD_OBSTACLE_ORDER[(match.currentWave - BARRICADE_FIRST_WAVE) % ROAD_OBSTACLE_ORDER.length]);
            spawnBarricade.call(this, event.lane, kind);
            entered = !!barricade;
            if (entered && event.layout?.barrel) spawnBarrel.call(this);
        } else if (event.type === 'medkit') {
            entered = match.medkitSpawnedThisWave;
            if (!entered && match.lives < STARTING_LIVES && !hasPickup(PICKUP_TYPES.MEDKIT)) {
                entered = spawnLanePickup.call(this, PICKUP_TYPES.MEDKIT, undefined, true);
                match.medkitSpawnedThisWave = entered;
            }
        } else if (event.type === 'road') {
            if (!roadSection) {
                event.roadKind ??= ROAD_SECTION_KINDS[Math.floor(encounterRandom() * ROAD_SECTION_KINDS.length)];
                const lane = Math.min(2, event.lane);
                const unit = GAME_WIDTH / ZOMBIE_SPAWN_LANES;
                const section = { kind: event.roadKind, left: lane * unit,
                    right: (lane + (isRoadGap(event.roadKind) ? 1 : 3)) * unit,
                    y: -ROAD_SECTION_HEIGHT / 2, height: ROAD_SECTION_HEIGHT };
                if (!getDescendingTraffic().some(other => roadBlocksEntry(other, section)))
                    entered = spawnRoadSection.call(this, event.roadKind, lane, 3);
            }
        } else if (event.type === 'scout') {
            entered = true;
        } else if (event.type === 'decoy' && !decoy) {
            const x = getLaneCenter(event.lane);
            if (canEnterTraffic({ x, y: 235, width: DECOY_SIZE, height: DECOY_SIZE,
                speed: 0 }, getDescendingTraffic())) {
                const shape = this.add.circle(x, 235, DECOY_SIZE / 2, 0xffbd62).setDepth(7);
                const label = this.add.text(x, 203, 'SHOOT -> ' + (event.lane + 1),
                    { fontSize: '12px', fill: '#ffe8b8', backgroundColor: '#473325' })
                    .setOrigin(0.5).setDepth(7);
                decoy = { shape, label, lane: event.lane, expires: time + DECOY_TARGET_MS };
                entered = true;
            }
        }
        event.done = entered;
        if (entered) {
            event.enteredAt = time + (event.type === 'scout' ? SCOUT_WARNING_MS : 0);
            const shape = event.type === 'gate' ? soldierPowerups.at(-1)?.circle
                : event.type === 'upgrade' || event.type === 'medkit' || event.type === 'supply'
                    ? powerups.children.entries.at(-1)
                    : event.type === 'spikes' ? spikeStrip?.shape
                    : event.type === 'barricade' ? barricade?.shape
                    : event.type === 'road' ? roadSection
                    : event.type === 'decoy' ? decoy?.shape : null;
            if (shape) Object.defineProperty(event, 'entity', { value: shape, configurable: true });
        }
        event.retryAt = time + TRAFFIC_RETRY_MS;
    }
}

// Rellena los huecos del calendario sin ocupar otra plaza ni sortear encuentros.
function updateLightObstacles(time) {
    if (barricade || time < nextLightObstacleAt || match.gameOver) return;
    // Un encuentro pendiente tiene prioridad incluso si espera un carril libre.
    if (match.waveObjects.some(event => event.type === 'barricade' && !event.done &&
        (time + LIGHT_OBSTACLE_INTERVAL_MS >= event.due ||
            match.zombiesSpawned / match.zombiesPerWave >= event.progress))) return;
    const kind = LIGHT_OBSTACLE_ORDER[lightObstacleIndex % LIGHT_OBSTACLE_ORDER.length];
    spawnBarricade.call(this, undefined, kind);
    nextLightObstacleAt = time + (barricade ? LIGHT_OBSTACLE_INTERVAL_MS : TRAFFIC_RETRY_MS);
    if (barricade) lightObstacleIndex++;
}

function recordVisibleEncounters() {
    for (const event of match.waveObjects) {
        if (!event.done || event.cancelled || event.seen) continue;
        let shape = event.entity ?? null;
        if (!shape && event.type === 'gate') shape = soldierPowerups[0]?.circle;
        else if (!shape && event.type === 'upgrade') shape = powerups.children.entries.find(p => p.active &&
            p.powerupType !== PICKUP_TYPES.MEDKIT);
        else if (!shape && event.type === 'medkit') shape = powerups.children.entries.find(p => p.active &&
            p.powerupType === PICKUP_TYPES.MEDKIT);
        else if (!shape && event.type === 'spikes') shape = spikeStrip?.shape;
        else if (!shape && event.type === 'barricade') shape = barricade?.shape;
        else if (!shape && event.type === 'road') shape = roadSection;
        else if (!shape && event.type === 'decoy') shape = decoy?.shape;
        else if (!shape && event.type === 'scout') shape = scout;
        if (event.entity && (shape.active === false || shape.y - shape.height / 2 > GAME_HEIGHT)) {
            event.cancelled = true;
            continue;
        }
        if (!shape || shape.active === false || shape.y + shape.height / 2 < 0 || shape.y > GAME_HEIGHT) continue;
        event.seen = true;
        match.encounterExposure[event.type] = (match.encounterExposure[event.type] ?? 0) + 1;
        match.encounterLastSeen[event.card] = match.currentWave;
        if (event.type === 'medkit' || event.type === 'scout') match.lastAidWave = match.currentWave;
    }
}

function spawnPowerup(x, y, type) {
    const entry = { y, width: POWERUP_SIZE, height: POWERUP_SIZE, speed: POWERUP_FALL_SPEED, queues: true };
    const lane = getCollisionLane(x);
    if (lane === getConcentratedZombieLane()) x = findTrafficLane(entry, lane);
    if (x === null || roadBlocksEntry({ ...entry, x }) || !canEnterTraffic({ ...entry, x })) return false;
    type ??= pickPowerupType();
    return createPickup.call(this, x, y, type);
}

function createPickup(x, y, type, sealed = false) {
    const powerup = this.add.image(x, y, sealed ? 'supply-crate' : 'powerup-' + type);
    powerup.sealed = sealed;
    powerup.guaranteedSupply = sealed;
    if (sealed) powerup.hiddenPickupType = type;
    if (!reducedMotion) {
        powerup.setAlpha(0.55);
        this.tweens.add({ targets: powerup, alpha: 1, duration: 180, ease: 'Sine.Out' });
    }
    this.physics.add.existing(powerup);
    powerup.powerupType = sealed ? null : type;
    powerups.add(powerup);
    if (type === PICKUP_TYPES.MEDKIT) {
        medkitMarker.x = powerup.x;
        medkitMarker.setVisible(true);
    }
    return true;
}

function animateCollection(x, y) {
    if (reducedMotion) return;
    const ring = this.add.circle(x, y, 12, 0xffffff, 0)
        .setStrokeStyle(2, 0xb9fff2).setDepth(6);
    this.tweens.add({
        targets: ring, scaleX: 2, scaleY: 2, alpha: 0, duration: 180, ease: 'Quad.Out',
        onComplete: () => ring.destroy()
    });
}

function collectPowerup(player, powerup) {
    if (match.gameOver || !powerup.active || powerup.sealed) return;
    const type = powerup.powerupType;
    animateCollection.call(this, powerup.x, powerup.y);
    powerup.destroy();

    if (type === PICKUP_TYPES.MEDKIT) {
        medkitMarker.setVisible(false);
        restoreLife.call(this);
    } else if (type === PICKUP_TYPES.PIERCING) {
        match.piercingUntil = simulationTime() + PIERCING_DURATION;
        updatePiercing(simulationTime());
    } else if (type === PICKUP_TYPES.RAPID_FIRE) activateRapidFire.call(this);
    else applyPermanentUpgrade.call(this, type === PICKUP_TYPES.DAMAGE ? 'damage' : 'speed');
    playSound.call(this, 'powerup');
}

function restoreLife() {
    if (match.gameOver || match.lives >= STARTING_LIVES) return;
    match.lives++;
    match.livesRecovered++;
    livesText.setText('Lives: ' + match.lives);
    showUpgradeText.call(this, '+1 LIFE');
}

function updatePiercing(time) {
    const remaining = Math.max(0, match.piercingUntil - time);
    if (!remaining) match.piercingUntil = 0;
    piercingText.setText(remaining ? 'PIERCING x2: ' + (remaining / 1000).toFixed(1) + 's' : '');
}

function getNormalFireRate() {
    return Math.max(MIN_FIRE_RATE, BASE_FIRE_RATE - match.permanentFireRateBonus);
}

function toggleSound() {
    match.soundEnabled = !match.soundEnabled;
    if (match.soundEnabled && !getAudioContext()) match.soundEnabled = false;
    soundText.setText(match.soundEnabled ? 'Sound: ON (M)' : 'Sound: OFF (M)');
}

function setupMotionPreference() {
    if (!motionPreference) return;
    const onChange = event => {
        if (motionMode === 'system') applyReducedMotion(event.matches);
    };
    if (motionMode === 'system') applyReducedMotion(motionPreference.matches);
    motionPreference.addEventListener?.('change', onChange);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
        motionPreference.removeEventListener?.('change', onChange);
    });
}

function toggleReducedMotion() {
    motionMode = motionModes[(motionModes.indexOf(motionMode) + 1) % motionModes.length];
    const useReducedMotion = motionMode === 'system' ? motionPreference?.matches ?? false
        : motionMode === 'reduced';
    applyReducedMotion(useReducedMotion);
}

function applyReducedMotion(value) {
    reducedMotion = value;
    if (reducedMotion) {
        for (const soldier of players.children.entries) soldier.setAlpha(1).setTexture('soldier');
    }
    updateMotionDisplay();
}

function updateMotionDisplay() {
    const effect = reducedMotion ? 'reduced' : 'full';
    const modeLabel = motionMode === 'system' ? 'system (' + effect + ')' : effect;
    const label = 'Motion: ' + modeLabel + ' [R]';
    motionText.setText(label);
    if (menuMotionText) {
        const explanation = motionMode === 'system' ? 'Follows your device setting'
            : reducedMotion ? 'Less animation and shake' : 'All animations and shake';
        menuMotionText.setText(label + '\n' + explanation);
    }
}

function readEffectVolumeIndex() {
    try {
        const level = Number(window.localStorage.getItem(EFFECT_VOLUME_KEY));
        return Math.max(0, EFFECT_VOLUME_LEVELS.indexOf(level));
    } catch {
        return 0;
    }
}

function cycleEffectVolume() {
    effectVolumeIndex = (effectVolumeIndex + 1) % EFFECT_VOLUME_LEVELS.length;
    try {
        window.localStorage.setItem(EFFECT_VOLUME_KEY, String(EFFECT_VOLUME_LEVELS[effectVolumeIndex]));
    } catch {
        // Con almacenamiento bloqueado, el selector sigue funcionando en memoria.
    }
    updateVolumeDisplay();
}

function updateVolumeDisplay() {
    const label = 'FX: ' + EFFECT_VOLUME_LEVELS[effectVolumeIndex] * 100 + '% [V]';
    volumeText.setText(label);
    menuVolumeText?.setText(label);
}

function getAudioContext() {
    if (typeof window === 'undefined') return null;
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return null;
    if (!audioContext) audioContext = new AudioContextClass();
    if (audioContext.state === 'suspended') audioContext.resume().catch(() => {});
    return audioContext;
}

function playSound(type) {
    if (!match.soundEnabled) return;
    if (type === 'shot') {
        const now = simulationTime();
        if (now - match.lastShotSound < AUDIO_SHOT_COOLDOWN) return;
        match.lastShotSound = now;
    }
    const context = getAudioContext();
    if (!context || context.state !== 'running') return;
    const specs = {
        shot: [290, 110, 0.045, 0.015],
        kill: [175, 65, 0.12, 0.055],
        powerup: [460, 850, 0.15, 0.045],
        life: [150, 55, 0.25, 0.08]
    };
    const [start, end, duration, volume] = specs[type];
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = 'triangle';
    oscillator.frequency.setValueAtTime(start, context.currentTime);
    oscillator.frequency.exponentialRampToValueAtTime(end, context.currentTime + duration);
    gain.gain.setValueAtTime(volume * EFFECT_VOLUME_LEVELS[effectVolumeIndex], context.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, context.currentTime + duration);
    oscillator.connect(gain);
    gain.connect(context.destination);
    oscillator.start();
    oscillator.stop(context.currentTime + duration);
}

function activateRapidFire() {
    if (match.rapidFireActive) return;
    
    match.rapidFireActive = true;
    match.currentFireRate = Math.max(MIN_FIRE_RATE, getNormalFireRate() / RAPID_FIRE_MULTIPLIER);
    rapidFireText.setText('RAPID FIRE! (5s)');
    
    match.rapidFireUntil = simulationTime() + RAPID_FIRE_DURATION;
}

function updateRapidFire(time) {
    if (!match.rapidFireActive || time < match.rapidFireUntil) return;
    match.rapidFireActive = false;
    match.rapidFireUntil = 0;
    match.currentFireRate = getNormalFireRate();
    rapidFireText.setText('');
}

function applyPermanentUpgrade(type) {
    const upgrades = {
        damage: { value: 1, text: '+1 DAMAGE!', points: 50 },
        speed: { value: 15, text: '+ATTACK SPEED!', points: 50 }
    };
    
    let upgrade = upgrades[type];
    
    if (type === 'damage') {
        match.bulletDamage += upgrade.value;
    } else if (type === 'speed') {
        match.permanentFireRateBonus += upgrade.value;
        match.currentFireRate = match.rapidFireActive
            ? Math.max(MIN_FIRE_RATE, getNormalFireRate() / RAPID_FIRE_MULTIPLIER)
            : getNormalFireRate();
    }

    match.score += upgrade.points;
    updateScoreDisplay();
    showUpgradeText.call(this, `${upgrade.text} (+${upgrade.points} pts)`);
    updateStatsDisplay();
}

function showUpgradeText(text) {
    this.tweens.killTweensOf(powerupText);
    this.tweens.add({
        targets: powerupText,
        alpha: { from: 1, to: 0 },
        duration: 2000,
        onStart: () => {
            powerupText.setText(text);
            powerupText.alpha = 1;
        }
    });
}

function updateScoreDisplay() {
    scoreText.setText('Score: ' + match.score);
    const remaining = bestScore + 1 - match.score;
    recordProgressText.setText(remaining > 0 ? remaining + ' TO BEAT BEST' : 'BEST BEATEN!');
}

function updateStatsDisplay() {
    let text = `DMG: ${match.bulletDamage}`;
    if (match.permanentFireRateBonus > 0) text += ` | SPD: +${match.permanentFireRateBonus}`;
    statsText.setText(text);
}

function updateHealthBar(zombie) {
    let healthPercent = Math.max(0, zombie.health / zombie.maxHealth);
    let color = healthPercent > 0.66 ? 0x65dbc6 : healthPercent > 0.33 ? 0xffd086 : 0xff826e;
    zombie.healthBar.setFillStyle(color);
    zombie.healthBar.scaleX = healthPercent;
}

function hitPlayer() {
    if (match.gameStarted && !match.gameOver) triggerGameOver.call(this);
}

function checkWaveComplete() {
    if (match.gameStarted && !match.gameOver && match.zombiesInWave <= 0 && match.zombiesSpawned >= match.zombiesPerWave &&
        !match.waveObjects.some(event => event.guaranteed && !event.seen)) {
        advanceWave.call(this);
    }
}

function advanceWave() {
    decoy?.shape?.destroy();
    decoy?.label.destroy();
    decoy = null;
    match.decoyLane = null;
    match.decoyUntil = 0;
    for (const shot of bossShots) shot.destroy();
    bossShots = [];
    const carry = match.waveObjects.filter(event => !event.guaranteed && !event.cancelled &&
        (!event.done || !event.seen));
    clearScout();
    scoutEnteredThisWave = false;
    match.currentWave++;
    if (isBossWave()) {
        for (const pickup of [...powerups.children.entries]) {
            if (pickup.guaranteedSupply) pickup.destroy();
        }
        match.deferredEncounters.push(...carry.filter(event => !event.done));
    } else if (match.deferredEncounters.length) {
        const lead = simulationTime() + ENTRY_WARNING_MS;
        for (const event of match.deferredEncounters) {
            const shift = Math.max(0, lead - event.due);
            event.due += shift;
            event.expires += shift;
        }
        carry.push(...match.deferredEncounters);
        match.deferredEncounters = [];
    }
    if (!isBossWave()) {
        const lead = simulationTime() + ENTRY_WARNING_MS;
        for (const event of carry) {
            if (event.done) continue;
            const shift = Math.max(0, lead - event.due);
            event.due += shift;
            event.expires += shift;
            event.retryAt = 0;
        }
    }
    match.zombiesPerWave = isBossWave() ? Math.min(BOSS_MAX_SIMULTANEOUS,
        1 + Math.floor((match.currentWave - BOSS_WAVE) / 10))
        : INITIAL_ZOMBIES_PER_WAVE + (match.currentWave - 1) * ZOMBIES_PER_WAVE_INCREASE;
    match.zombiesSpeed += ZOMBIE_SPEED_PER_WAVE;
    match.currentZombieHealth = ZOMBIE_BASE_HEALTH + (match.currentWave - 1) * ZOMBIE_HEALTH_PER_WAVE;
    match.spawnInterval = Math.max(MIN_SPAWN_INTERVAL, BASE_SPAWN_INTERVAL - (match.currentWave - 1) * SPAWN_INTERVAL_REDUCTION);
    
    match.zombiesSpawned = 0;
    match.bossesDefeatedInWave = 0;
    match.hordeX = null;
    const warningLead = isBossWave() ? BOSS_ENTRY_WARNING_MS : ENTRY_WARNING_MS;
    match.lastSpawn = Math.max(match.lastSpawn, simulationTime() + warningLead);
    match.entryWarningLead = warningLead;
    match.waveStartedAt = simulationTime();
    match.powerupSpawnedThisWave = false;
    match.wavePowerupType = null;
    match.medkitSpawnedThisWave = false;
    waveText.setText('Wave: ' + match.currentWave);

    planWaveObjects(isBossWave() ? [] : carry);
    updateWaveObjects.call(this, simulationTime());
    updateEntryWarning(simulationTime());
}

function triggerGameOver() {
    if (match.gameOver) return;
    match.gameOver = true;
    clearScout();
    
    pauseButton.setVisible(false);
    entryMarker.setVisible(false);
    medkitMarker.setVisible(false);
    if (formationHint?.active) formationHint.destroy();
    gameOverText.setVisible(true);
    restartText.setVisible(true);
    recordProgressText.setVisible(false);
    scoreText.setText('Final Score: ' + match.score);
    showWorldRecords('finished', match.score, () => this.scene.restart());

    bestScore = Math.max(bestScore, readBestScore());
    const difference = match.score - bestScore;
    const newRecord = difference > 0;
    if (newRecord) {
        bestScore = match.score;
        saveBestScore(bestScore);
    }
    finalBestScoreText.setText((newRecord ? 'NEW BEST: ' : 'Best: ') + bestScore).setVisible(true);
    finalStatsText.setText('Wave: ' + match.currentWave + '  |  Lives lost: ' + match.livesLost +
        '  |  Recovered: ' + match.livesRecovered + '\nSpike losses: ' + match.spikeLosses +
        (match.barricadeLosses ? '  |  Barrier: ' + match.barricadeLosses : '') +
        (match.roadLosses ? '  |  Road: ' + match.roadLosses : '')).setVisible(true);
    recordDifferenceText.setText(difference === 0 ? 'TIED BEST'
        : Math.abs(difference) + (difference > 0 ? ' ABOVE PREVIOUS BEST' : ' BELOW BEST')).setVisible(true);
    
    [zombies, bullets].forEach(group => {
        group.children.entries.forEach(obj => {
            if (obj.active && obj.body) obj.body.setVelocity(0, 0);
        });
    });
    
    powerups.clear(true, true);
    clearSoldierPowerups();
    clearSpikeStrip();
    clearBarricade.call(this);
}
