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
const BULLET_SPEED = 450;
const BULLET_WIDTH = 5;
const BULLET_HEIGHT = 12;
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
const BOSS_PATROL_SPEED = 2.4;
const BOSS_REWARD = 150;
const ZOMBIE_REWARD = 10;
const ZOMBIE_TYPES = {
    normal: { width: ZOMBIE_WIDTH, height: ZOMBIE_HEIGHT, color: 0xff0000, speed: 1, bonusHealth: 0 },
    fast: { width: 28, height: 48, color: 0xff8844, speed: 1.65, bonusHealth: 0 },
    tough: { width: 42, height: 38, color: 0xaa44ff, speed: 0.7, bonusHealth: 2 },
    boss: { width: 80, height: 70, color: 0x9955dd, speed: 0.35, bonusHealth: 12 }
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
const WAVE_OBJECT_MAX = 6;
const WAVE_OBJECT_EXTRA_EVERY = 4;
const WAVE_OBJECT_MIN_DURATION_MS = 8000;
const TACTICAL_FIRST_WAVE = 6;
const TACTICAL_REWARD_DELAY_MS = 1300;
const DENSE_COLLISION_MIN_ENEMIES = 8;
const ENTRY_WARNING_MS = 550;
const MIN_ENTRY_WARNING_MS = 250;
const SPIKE_FIRST_WAVE = 3;
const BARRICADE_FIRST_WAVE = 4;
const BARRICADE_WIDTH = 66;
const BARRICADE_HEIGHT = 30;
const BARRICADE_SPEED = 1.8;
const BARRICADE_BASE_HEALTH = 5;
const SPIKE_WIDTHS = [48, 72, 96];
const SPIKE_HEIGHT = 30;
const SPIKE_SPEED = 2.4;
const SPIKE_WARNING_DISTANCE = 96;
const BASE_SPAWN_INTERVAL = 2000;
const SPAWN_INTERVAL_REDUCTION = 100;
const MIN_SPAWN_INTERVAL = 500;
const POWERUP_SIZE = 25;
const POWERUP_FALL_SPEED = 3;
const POWERUP_SPAWN_CHANCE = 0.25;
const PICKUP_TYPES = { RAPID_FIRE: 0, DAMAGE: 1, SPEED: 2, MEDKIT: 3 };
const EARLY_POWERUP_FIRST_WAVE = 2;
const POWERUP_FALLBACK_MS = 3500;
const POWERUP_DAMAGE_CHANCE = 0.45;
const POWERUP_SPEED_CHANCE = 0.45;
const MEDKIT_FIRST_WAVE = 3;
const MEDKIT_WAVE_INTERVAL = 2;
const MEDKIT_MARKER_Y = 340;
const MEDKIT_MARKER_DISTANCE = 135;
const PICKUP_ENTRY_Y = 190;
const RAPID_FIRE_DURATION = 5000;
const RAPID_FIRE_MULTIPLIER = 3;
const GAME_OVER_THRESHOLD = GAME_HEIGHT - 80;
const SOLDIERS_PER_ROW = 8;
const MAX_FORMATION_WIDTH = GAME_WIDTH / 3;
const SOLDIER_SPACING = Math.min(formation.spacing,
    Math.floor((MAX_FORMATION_WIDTH - PLAYER_WIDTH) / (SOLDIERS_PER_ROW - 1)));
const MAX_SOLDIER_ROWS = 3;
const MAX_SOLDIERS = SOLDIERS_PER_ROW * MAX_SOLDIER_ROWS;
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
const GATE_IDEAL_NET_RECRUITS = 2;
const GATE_THIRD_ROW_RESISTANCE = 2;
const GATE_FIRING_CLEARANCE = 10;
const EARLY_GATE_LAST_WAVE = 3;
const EARLY_GATE_AIM_FRACTION = 0.76;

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
let menuOverlay, soundText, rapidFireText, pauseButton, pauseLabel;
let match;
let bestScore = 0;
let finalBestScoreText, recordProgressText;
let soldierPowerups = [];
let spikeStrip = null;
let barricade = null;
let scout = null;
let scoutWarning = null;
let scoutEnteredThisWave = false;
let effectVolumeIndex = readEffectVolumeIndex();
let volumeText, recordDifferenceText, finalStatsText;
let motionText, menuMotionText, entryMarker, medkitMarker;
let menuVolumeText;
let formationHint;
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
    updateSoldierMotionVisuals();
    handlePlayersMovement.call(this);
    if (match.gameOver) return;
    handlePlayersShooting.call(this, time);
    updateWaveObjects.call(this, time);
    updateWavePickups.call(this, time);
    handleZombieSpawning.call(this, time);
    updateEntryWarning(time);
    updateEntities.call(this);
    if (match.gameOver) return; // No procesar impactos después de perder la última vida.
    updateScout.call(this, time);
    handleBulletCollisions.call(this);
    cleanupOffscreenBullets();
}

// ============ FUNCIONES DE INICIALIZACIÓN ============

function resetGameState() {
    formationHint = null;
    match = createMatchState({
        initialZombies: INITIAL_ZOMBIES_PER_WAVE,
        initialZombieHealth: ZOMBIE_BASE_HEALTH,
        initialSpawnInterval: BASE_SPAWN_INTERVAL,
        baseFireRate: BASE_FIRE_RATE,
        startingLives: STARTING_LIVES,
        shotSoundCooldown: AUDIO_SHOT_COOLDOWN
    });
    bestScore = Math.max(bestScore, readBestScore());
    soldierPowerups = [];
    spikeStrip = null;
    barricade = null;
    scout = null;
    scoutWarning = null;
    scoutEnteredThisWave = false;
    menuOverlay = null;
    menuMotionText = null;
    menuVolumeText = null;
    soundText = null;
    rapidFireText = null;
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
    art.fillStyle(0x172a2c).fillRoundedRect(2, 13, PLAYER_WIDTH - 4, 20, 3);
    art.fillRect(center - 5, 27, 4, 9).fillRect(center + 1, 28, 4, 8);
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
    art.generateTexture('soldier', PLAYER_WIDTH, PLAYER_HEIGHT);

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

    art.clear().fillStyle(0xffb751).fillRoundedRect(1, 2, BULLET_WIDTH - 2, BULLET_HEIGHT - 4, 1);
    art.fillStyle(0xfff3bb).fillRect(2, 3, 1, 5);
    art.generateTexture('bullet', BULLET_WIDTH, BULLET_HEIGHT);

    for (const width of GATE_WIDTHS) {
        const middle = width / 2;
        art.clear().fillStyle(0x101923).fillRect(4, 4, width - 8, GATE_HEIGHT - 8);
        art.fillStyle(0x97abb4).fillRect(2, 7, 2, 18).fillRect(width - 4, 7, 2, 18);
        art.fillStyle(0xf5cd8e).fillRect(middle - 7, 2, 14, 2).fillRect(middle - 7, GATE_HEIGHT - 4, 14, 2);
        art.generateTexture('gate-frame-' + width, width, GATE_HEIGHT);
    }

    for (const width of SPIKE_WIDTHS) {
        art.clear().fillStyle(0x371823).fillRoundedRect(0, 5, width, SPIKE_HEIGHT - 5, 3);
        art.fillStyle(0x99485a).fillRect(0, 10, width, 13);
        for (let x = 0; x < width; x += 12) {
            art.fillStyle(0xe5d1bc).fillTriangle(x + 1, 13, x + 6, 1, x + 11, 13);
            art.fillStyle(0x8d7680).fillTriangle(x + 6, 1, x + 11, 13, x + 7, 13);
            art.fillStyle(0xefbe79).fillTriangle(x, SPIKE_HEIGHT - 5, x + 6, SPIKE_HEIGHT - 5, x + 4, SPIKE_HEIGHT - 10);
        }
        art.generateTexture('spike-strip-' + width, width, SPIKE_HEIGHT);
    }

    art.clear().fillStyle(0x32291f).fillRoundedRect(0, 0, BARRICADE_WIDTH, BARRICADE_HEIGHT, 3);
    art.fillStyle(0xb58354).fillRoundedRect(1, 2, BARRICADE_WIDTH - 2, 7, 2);
    art.fillRoundedRect(2, BARRICADE_HEIGHT - 9, BARRICADE_WIDTH - 4, 7, 2);
    art.fillStyle(0x624932).fillRoundedRect(7, 1, 7, BARRICADE_HEIGHT - 2, 2);
    art.fillRoundedRect(BARRICADE_WIDTH - 14, 1, 7, BARRICADE_HEIGHT - 2, 2);
    art.fillStyle(0xe0c297);
    for (const x of [10, BARRICADE_WIDTH - 11]) art.fillCircle(x, 6, 1.5).fillCircle(x, BARRICADE_HEIGHT - 6, 1.5);
    art.generateTexture('barricade', BARRICADE_WIDTH, BARRICADE_HEIGHT);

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
    art.destroy();
}

function createBackdrop() {
    const art = this.add.graphics().setDepth(-10);
    art.fillStyle(0x151e27).fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
    const laneWidth = GAME_WIDTH / ZOMBIE_SPAWN_LANES;
    for (let lane = 1; lane < ZOMBIE_SPAWN_LANES; lane++) {
        art.fillStyle(0x354755).fillRect(lane * laneWidth - 1, 0, 2, GAME_OVER_THRESHOLD);
    }
    art.fillStyle(0x241e23).fillRect(0, GAME_OVER_THRESHOLD, GAME_WIDTH, GAME_HEIGHT - GAME_OVER_THRESHOLD);
    art.fillStyle(0x9b6857).fillRect(0, GAME_OVER_THRESHOLD, GAME_WIDTH, 3);
    art.fillStyle(0x0d1820, 0.75).fillRect(0, 0, GAME_WIDTH, 182);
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
    if (edge) center = edge < 0 ? halfWidth : GAME_WIDTH - halfWidth;
    else center = Phaser.Math.Clamp(center, halfWidth, GAME_WIDTH - halfWidth);

    const rowGap = rows.length === MAX_SOLDIER_ROWS ? COMPACT_ROW_GAP : SOLDIER_ROW_GAP;
    const frontY = rows.length === 1 ? GAME_HEIGHT - SINGLE_ROW_BOTTOM_MARGIN
        : GAME_HEIGHT - MULTI_ROW_BOTTOM_MARGIN - (rows.length - 1) * rowGap;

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

    const slots = getFormationSlots(match.numSoldiers, center);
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
    soldiersText = this.add.text(10, 108, 'Soldiers: 1', { fontSize: '16px', fill: '#9de6b5' });
    powerupText = this.add.text(10, 145, '', { fontSize: '16px', fill: '#fff39b' });
    rapidFireText = this.add.text(10, 168, '', { fontSize: '16px', fill: '#ff9ded' });
    soundText = this.add.text(GAME_WIDTH - 10, 10, 'Sound: OFF (M)', {
        fontSize: '14px', fill: '#bbbbbb'
    }).setOrigin(1, 0).setInteractive({ useHandCursor: true });
    soundText.on('pointerdown', () => toggleSound.call(this));
    volumeText = this.add.text(GAME_WIDTH - 10, 102, '', {
        fontSize: '14px', fill: '#bbbbbb'
    }).setOrigin(1, 0).setInteractive({ useHandCursor: true });
    volumeText.on('pointerdown', cycleEffectVolume);
    updateVolumeDisplay();
    motionText = this.add.text(GAME_WIDTH - 10, 125, '', {
        fontSize: '14px', fill: '#bbbbbb'
    }).setOrigin(1, 0).setInteractive({ useHandCursor: true });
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

function createStartMenu() {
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
    recordProgressText.setVisible(true);
    pauseButton.setVisible(true);
    menuOverlay?.destroy();
    menuOverlay = null;
    menuMotionText = null;
    menuVolumeText = null;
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
    for (const soldier of players.children.entries) {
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
    const clampedDelta = Phaser.Math.Clamp(deltaX, -left, GAME_WIDTH - right);
    if (clampedDelta !== 0) {
        if (formationHint?.active) formationHint.destroy();
        for (const soldier of soldiers) {
            soldier.x += clampedDelta;
            if (!reducedMotion) soldier.setAlpha(0.85);
        }
        applySpikeContact.call(this, clampedDelta);
        if (!match.gameOver) applyBarricadeContact.call(this, clampedDelta);
        if (!match.gameOver) collectTouchedGate.call(this, clampedDelta);
    }
    if (!match.gameOver) repositionFormationAtEdge.call(this, Math.sign(deltaX), freshAttempt, allowHold);
}

function repositionFormationAtEdge(direction, freshAttempt, allowHold, holdMs) {
    const soldiers = players.children.entries;
    if (!soldiers.length) return;
    const { left, right } = getFormationBounds(soldiers);
    const atEdge = direction < 0 && left <= 1e-6 ? -1
        : direction > 0 && right >= GAME_WIDTH - 1e-6 ? 1 : 0;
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
        if (center - halfWidth < 0 || center + halfWidth > GAME_WIDTH) return;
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
        return sweepsSpike(swept, swept.x, swept.x) ||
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

function getHordeSize() {
    return match.currentWave >= 8 ? 4 : match.currentWave >= 4 ? 3 : 2;
}

function getLaneCenter(lane) {
    return (lane + 0.5) * GAME_WIDTH / ZOMBIE_SPAWN_LANES;
}

function getZombieGroup() {
    const size = getHordeSize();
    const index = match.zombiesSpawned;
    if (match.currentWave === BOSS_WAVE) return { type: 'boss', laneIndex: 0, continues: false };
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
}

function getConcentratedZombieLane() {
    const offset = match.currentWave - PAIRED_ZOMBIE_FIRST_WAVE;
    return offset >= 0 && offset % CONCENTRATED_WAVE_INTERVAL === 0
        ? Math.floor(offset / CONCENTRATED_WAVE_INTERVAL) % ZOMBIE_SPAWN_LANES : null;
}

function getNextZombiePositions(group = getZombieGroup()) {
    const { width, height, speed } = ZOMBIE_TYPES[group.type];
    const boss = group.type === 'boss';
    const entry = { y: -height, width: boss ? GAME_WIDTH * 2 : width, height,
        speed: match.zombiesSpeed * speed, queues: !boss, zombie: true };
    const traffic = getDescendingTraffic();
    const fits = x => canEnterTraffic({ ...entry, x }, traffic);
    if (boss) return fits(GAME_WIDTH / 2) ? [GAME_WIDTH / 2] : [];

    const reservedLane = getConcentratedZombieLane();
    const layout = match.waveObjects.find(event => event.layout)?.layout;
    const tacticalLane = layout && (group.laneIndex % 3 === 2 ? layout.rewardLane : layout.pressureLane);
    const preferred = reservedLane ?? tacticalLane ?? (match.currentWave - 1 + group.laneIndex * 2) % ZOMBIE_SPAWN_LANES;
    const fixedCenter = reservedLane === null ? match.hordeX : getLaneCenter(reservedLane);
    const laneCount = fixedCenter === null ? ZOMBIE_SPAWN_LANES : 1;
    const separation = GAME_WIDTH / ZOMBIE_SPAWN_LANES / 2;
    const canPair = match.currentWave >= PAIRED_ZOMBIE_FIRST_WAVE && match.currentWave % 2 === 1 &&
        group.continues && match.zombiesSpawned + 1 < match.zombiesPerWave && width + TRAFFIC_GAP <= separation;

    for (let offset = 0; offset < laneCount; offset++) {
        const center = fixedCenter ?? getLaneCenter((preferred + offset) % ZOMBIE_SPAWN_LANES);
        if (canPair) {
            const positions = [center - separation / 2, center + separation / 2];
            if (positions.every(fits)) return positions;
        }
        if (fits(center)) return [center];
    }
    return [];
}

function getNextZombieX() {
    if (match.currentWave === BOSS_WAVE) return GAME_WIDTH / 2;
    const reservedLane = getConcentratedZombieLane();
    if (reservedLane !== null) return getLaneCenter(reservedLane);
    if (match.hordeX !== null) return match.hordeX;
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

    for (const x of positions) spawnZombie.call(this, group.type, x);
    match.zombiesSpawned += positions.length;
    const moreInHorde = match.zombiesSpawned < match.zombiesPerWave &&
        (positions.length === 1 ? group.continues : match.zombiesSpawned % getHordeSize() !== 0);
    match.hordeX = moreInHorde ? (positions[0] + positions.at(-1)) / 2 : null;
    const memberInterval = match.currentWave < BOSS_WAVE ? EARLY_HORDE_MEMBER_INTERVAL : HORDE_MEMBER_INTERVAL;
    const interval = moreInHorde
        ? Math.min(memberInterval, Math.round(match.spawnInterval * 0.75)) : match.spawnInterval;
    match.lastSpawn = time + interval;
    match.entryWarningLead = getEntryWarningLead(interval);
}

function getDescendingTraffic() {
    const traffic = [];
    for (const zombie of zombies.children.entries) {
        if (!zombie.active) continue;
        traffic.push({
            x: zombie.x, y: zombie.y, height: zombie.height,
            width: zombie.type === 'boss' ? GAME_WIDTH * 2 : zombie.width,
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
        if (canEnterTraffic({ ...entry, x }, traffic)) return x;
    }
    return null;
}

function getEntryWarningLead(interval) {
    return Phaser.Math.Clamp(Math.round(interval / 2), MIN_ENTRY_WARNING_MS, ENTRY_WARNING_MS);
}

function updateEntryWarning(time) {
    const visible = !match.gameOver && match.zombiesSpawned < match.zombiesPerWave &&
        match.lastSpawn > time && match.lastSpawn - time <= match.entryWarningLead;
    const x = visible ? getNextZombieX() : null;
    if (x !== null) {
        entryMarker.x = x;
        const boss = match.currentWave === BOSS_WAVE;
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
    // La copia permite destruir zombis sin alterar el recorrido.
    for (const zombie of [...zombies.children.entries]) {
        if (!zombie.active) continue;
        zombie.y = getQueuedY(zombie, match.zombiesSpeed * zombie.speedMultiplier);
        if (zombie.type === 'boss') moveBoss(zombie);
        if (zombie.healthBar) {
            zombie.healthBar.x = zombie.x;
            zombie.healthBar.y = zombie.y - zombie.height / 2 - 8;
        }
        if (zombie.y > GAME_OVER_THRESHOLD) {
            if (zombie.type === 'boss') match.zombiesSpawned--;
            removeZombie(zombie);
            loseLife.call(this);
            if (match.gameOver) return;
        }
    }
    checkWaveComplete.call(this);
    
    // Actualizar power-ups normales
    [...powerups.children.entries].forEach(powerup => {
        if (powerup.active) {
            powerup.y = getQueuedY(powerup, POWERUP_FALL_SPEED);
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
function getQueuedY(object, speed) {
    let nextY = object.y + speed;
    if (match.currentWave < TACTICAL_FIRST_WAVE || object.type === 'boss') return nextY;
    for (const front of getDescendingTraffic()) {
        if (front.y <= object.y || Math.abs(front.x - object.x) >=
            (front.width + object.width) / 2 + TRAFFIC_GAP) continue;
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

function spawnSpikeStrip(preferredLane) {
    if (spikeStrip || match.currentWave < SPIKE_FIRST_WAVE || match.currentWave === BOSS_WAVE) return;
    const lane = preferredLane ?? (match.currentWave - SPIKE_FIRST_WAVE) % ZOMBIE_SPAWN_LANES;
    const y = -SPIKE_HEIGHT / 2 - SPIKE_WARNING_DISTANCE;
    const width = SPIKE_WIDTHS[(match.currentWave - SPIKE_FIRST_WAVE) % SPIKE_WIDTHS.length];
    const x = findTrafficLane({ y, width, height: SPIKE_HEIGHT, speed: SPIKE_SPEED }, lane, preferredLane !== undefined);
    if (x === null) return;
    const shape = this.add.image(x, y, 'spike-strip-' + width).setDepth(5);
    const warning = this.add.text(x, y, 'SPIKES', {
        fontSize: '13px', fill: '#ffffff', fontStyle: 'bold'
    }).setOrigin(0.5).setDepth(6);
    const marker = this.add.text(x, 198, 'SPIKES↓', {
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
    const left = Math.min(fromX, toX) - object.width / 2;
    const right = Math.max(fromX, toX) + object.width / 2;
    return right > shape.x - shape.width / 2 && left < shape.x + shape.width / 2 &&
        Math.abs(object.y - shape.y) < (object.height + shape.height) / 2;
}

function spawnBarricade(preferredLane) {
    if (barricade || match.currentWave < BARRICADE_FIRST_WAVE || match.currentWave === BOSS_WAVE) return;
    const y = -BARRICADE_HEIGHT / 2;
    const lane = preferredLane ?? match.currentWave % ZOMBIE_SPAWN_LANES;
    const x = findTrafficLane({ y, width: BARRICADE_WIDTH, height: BARRICADE_HEIGHT,
        speed: BARRICADE_SPEED, barrier: match.currentWave >= TACTICAL_FIRST_WAVE }, lane, preferredLane !== undefined);
    if (x === null) return;
    const health = BARRICADE_BASE_HEALTH + match.currentWave;
    const shape = this.add.image(x, y, 'barricade').setDepth(5);
    const label = this.add.text(x, y, 'HP ' + health, {
        fontSize: '12px', fill: '#fff5dc', fontStyle: 'bold'
    }).setOrigin(0.5).setDepth(6);
    barricade = { shape, label, health, hadLoss: false };
}

function clearBarricade(regroup = false) {
    if (!barricade) return;
    const { shape, label, hadLoss } = barricade;
    shape.destroy();
    label.destroy();
    barricade = null;
    if (regroup && hadLoss) updateSoldiersFormation.call(this);
}

function updateBarricade() {
    if (!barricade) return;
    const { shape, label } = barricade;
    shape.y += BARRICADE_SPEED;
    label.y = shape.y;
    applyBarricadeContact.call(this);
    if (!match.gameOver && shape.y - shape.height / 2 > GAME_HEIGHT) clearBarricade.call(this, true);
}

function hitBarricade(bullet) {
    bullet.destroy();
    barricade.health = Math.max(0, barricade.health - bullet.damage);
    if (barricade.health) barricade.label.setText('HP ' + barricade.health);
    else clearBarricade.call(this, true);
}

function moveBoss(zombie) {
    const edge = zombie.width / 2;
    const nextX = zombie.x + zombie.patrolVelocity;
    zombie.x = Phaser.Math.Clamp(nextX, edge, GAME_WIDTH - edge);
    if (zombie.x !== nextX) zombie.patrolVelocity *= -1;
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

function handleBulletCollisions() {
    const shots = [...bullets.children.entries];
    if (!shots.length) return;
    const enemies = [...zombies.children.entries];
    const lanes = enemies.length >= DENSE_COLLISION_MIN_ENEMIES && shots.length >= 8
        ? bucketZombiesByLane(enemies) : null;

    for (const bullet of shots) {
        if (!bullet.active) continue;
        const candidates = lanes ? lanes[getCollisionLane(bullet.x)] : enemies;
        let hit = false;
        for (const zombie of candidates) {
            if (zombie.active && checkCollision(bullet, zombie)) {
                processBulletZombieHit.call(this, bullet, zombie);
                hit = true;
                break;
            }
        }
        if (hit || !bullet.active) continue;
        if (barricade && sweepsObstacle(bullet, bullet.x, bullet.x, barricade.shape)) {
            hitBarricade.call(this, bullet);
            continue;
        }
        const gate = soldierPowerups.find(candidate => checkGateCollision(bullet, candidate));
        if (gate) processBulletPowerupHit(bullet, gate);
    }
}

function cleanupOffscreenBullets() {
    [...bullets.children.entries].forEach(bullet => {
        if (bullet.active && bullet.y < -10) bullet.destroy();
    });
}

// ============ FUNCIONES DE JUEGO ============

function shootBulletFrom(soldier) {
    const bullet = this.add.image(soldier.x, soldier.y - PLAYER_HEIGHT / 2 - 10, 'bullet');
    this.physics.add.existing(bullet);
    bullets.add(bullet);
    bullet.body.setVelocityY(-BULLET_SPEED);
    bullet.damage = match.bulletDamage;
    playSound.call(this, 'shot');
}

function spawnZombie(type = 'normal', laneX = GAME_WIDTH / 2) {
    const { width, height, speed, bonusHealth } = ZOMBIE_TYPES[type];
    const x = type === 'boss' ? GAME_WIDTH / 2 : laneX;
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
    if (type === 'boss') zombie.patrolVelocity = BOSS_PATROL_SPEED;
    zombie.healthBar = this.add.rectangle(x, zombie.y - height / 2 - 8, width - 4, 4, 0x65dbc6);

    zombies.add(zombie);
    match.zombiesInWave++;
}

function spawnSoldierPowerup(preferredLane) {
    clearSoldierPowerups();
    const width = GATE_WIDTHS[(match.currentWave - 1) % GATE_WIDTHS.length];
    const y = -GATE_HEIGHT / 2;
    const lane = preferredLane ?? Phaser.Math.Between(0, ZOMBIE_SPAWN_LANES - 1);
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
    return Phaser.Math.Clamp(match.numSoldiers + gate.value, 0, MAX_SOLDIERS);
}

function updateSoldierCountDisplay() {
    soldiersText.setText('Soldiers: ' + match.numSoldiers);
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
    const { x: zombieX, y: zombieY } = zombie;
    
    bullet.destroy();
    zombie.health -= bullet.damage;
    
    updateHealthBar(zombie);
    
    if (zombie.health <= 0) {
        removeZombie(zombie);
        spawnDeathParticles.call(this, zombieX, zombieY);
        playSound.call(this, 'kill');
        
        match.score += zombie.type === 'boss' ? BOSS_REWARD : ZOMBIE_REWARD;
        updateScoreDisplay();
        
        const plannedUpgrade = match.waveObjects.some(event => event.afterBarrier && !event.done);
        if (!plannedUpgrade && !match.powerupSpawnedThisWave && Math.random() < POWERUP_SPAWN_CHANCE) {
            const type = getWavePowerupType();
            if (!hasPickup(type)) {
                match.powerupSpawnedThisWave = spawnPowerup.call(this, zombieX, zombieY, type);
            }
        }
        
        checkWaveComplete.call(this);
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
        if (match.numSoldiers === MAX_SOLDIERS && gate.value > 0) {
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
    if (match.currentWave === BOSS_WAVE || (match.currentWave - 1) % SCOUT_WAVE_INTERVAL !== 0) return;
    const direction = match.currentWave % 2 ? 1 : -1;
    const entryX = direction === 1 ? 0 : GAME_WIDTH;
    const elapsed = time - match.waveStartedAt;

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
    if (match.numSoldiers < MAX_SOLDIERS) {
        match.numSoldiers++;
        updateSoldiersFormation.call(this);
        updateSoldierCountDisplay();
        showUpgradeText.call(this, '+1 SOLDIER!');
    } else {
        showUpgradeText.call(this, 'MAX SOLDIERS REACHED!');
    }
    playSound.call(this, 'powerup');
}

function pickPowerupType(roll = Math.random()) {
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
function planWaveObjects() {
    const types = ['gate'];
    if (match.currentWave !== BOSS_WAVE) {
        types.push('upgrade');
        if (match.currentWave >= SPIKE_FIRST_WAVE) types.push('spikes');
        if (match.currentWave >= BARRICADE_FIRST_WAVE) types.push('barricade');
        const extras = Math.floor((match.currentWave - BARRICADE_FIRST_WAVE) / WAVE_OBJECT_EXTRA_EVERY);
        if (extras >= 1) types.push('gate');
        if (extras >= 2) types.push('spikes');
    }
    const duration = Math.max(WAVE_OBJECT_MIN_DURATION_MS,
        match.zombiesPerWave * Math.min(match.spawnInterval, HORDE_MEMBER_INTERVAL));
    const grouped = Math.random() < 0.5;
    const middle = 0.34 + Math.random() * 0.18;
    const late = 0.74 + Math.random() * 0.12;
    match.waveObjects = types.slice(0, WAVE_OBJECT_MAX).map((type, i) => {
        const progress = i === 0 ? 0 : grouped
            ? (i < 3 ? middle : i < 4 ? (middle + late) / 2 : late)
            : 0.12 + (i - 1) * 0.16 + Math.random() * 0.06;
        return { type, progress, due: match.waveStartedAt + duration * progress,
            retryAt: 0, done: false };
    });
    if (match.currentWave >= TACTICAL_FIRST_WAVE) planTacticalLayout(duration);
}

function planTacticalLayout(duration) {
    const reserved = getConcentratedZombieLane();
    const pressureLane = reserved ?? (match.currentWave - TACTICAL_FIRST_WAVE) % ZOMBIE_SPAWN_LANES;
    const side = Math.random() < 0.5 ? 2 : 3;
    const rewardLane = (pressureLane + side) % ZOMBIE_SPAWN_LANES;
    const layout = { pressureLane, rewardLane };
    // Primero se puede apuntar a la puerta, desviando fuego de la horda.
    // Más tarde el tronco tapa una mejora y protege a los perseguidores.
    const barrier = match.waveObjects.find(event => event.type === 'barricade');
    barrier.progress = 0.28;
    barrier.due = match.waveStartedAt + duration * barrier.progress;
    const upgrade = match.waveObjects.find(event => event.type === 'upgrade');
    upgrade.progress = barrier.progress;
    upgrade.due = barrier.due;
    upgrade.afterBarrier = true;
    for (const event of match.waveObjects) {
        event.layout = layout;
        event.lane = event.type === 'spikes'
            ? pressureLane
            : rewardLane;
        if (event.lane === reserved) event.lane = (rewardLane + 1) % ZOMBIE_SPAWN_LANES;
    }
}

function updateWaveObjects(time) {
    for (const event of match.waveObjects) {
        if (event.done || time < event.retryAt) continue;
        if (time < event.due && match.zombiesSpawned / match.zombiesPerWave < event.progress) continue;
        if (event.afterBarrier) {
            const barrier = match.waveObjects.find(candidate => candidate.type === 'barricade');
            if (!barrier.done || time < barrier.enteredAt + TACTICAL_REWARD_DELAY_MS) continue;
        }
        let entered = false;
        if (event.type === 'gate' && !soldierPowerups.length) {
            spawnSoldierPowerup.call(this, event.lane);
            entered = soldierPowerups.length > 0;
        } else if (event.type === 'spikes' && !spikeStrip) {
            spawnSpikeStrip.call(this, event.lane);
            entered = !!spikeStrip;
        } else if (event.type === 'barricade' && !barricade) {
            spawnBarricade.call(this, event.lane);
            entered = !!barricade;
        } else if (event.type === 'upgrade') {
            // Una mejora soltada por un zombi ya cubre esta entrada.
            entered = match.powerupSpawnedThisWave;
            if (!entered) {
                entered = spawnLanePickup.call(this, getWavePowerupType(), event.lane, event.afterBarrier);
                match.powerupSpawnedThisWave = entered;
            }
        }
        event.done = entered;
        if (entered) event.enteredAt = time;
        event.retryAt = time + TRAFFIC_RETRY_MS;
    }
}

function updateWavePickups(time) {
    if (time < match.nextWavePickupCheck) return;
    match.nextWavePickupCheck = time + TRAFFIC_RETRY_MS;
    const earlyWave = match.currentWave >= EARLY_POWERUP_FIRST_WAVE && match.currentWave < BOSS_WAVE;
    if (!match.waveObjects.some(event => event.type === 'upgrade') &&
        (earlyWave || getConcentratedZombieLane() !== null) &&
        !match.powerupSpawnedThisWave && time - match.waveStartedAt >= POWERUP_FALLBACK_MS) {
        const type = getWavePowerupType();
        if (!hasPickup(type)) match.powerupSpawnedThisWave = spawnLanePickup.call(this, type);
    }
    if (match.currentWave >= MEDKIT_FIRST_WAVE && (match.currentWave - MEDKIT_FIRST_WAVE) % MEDKIT_WAVE_INTERVAL === 0 &&
        match.lives < STARTING_LIVES &&
        !match.medkitSpawnedThisWave && !hasPickup(PICKUP_TYPES.MEDKIT)) {
        match.medkitSpawnedThisWave = spawnLanePickup.call(this, PICKUP_TYPES.MEDKIT);
    }
}

function spawnPowerup(x, y, type) {
    const entry = { y, width: POWERUP_SIZE, height: POWERUP_SIZE, speed: POWERUP_FALL_SPEED, queues: true };
    const lane = getCollisionLane(x);
    if (lane === getConcentratedZombieLane()) x = findTrafficLane(entry, lane);
    if (x === null || !canEnterTraffic({ ...entry, x })) return false;
    type ??= pickPowerupType();
    const powerup = this.add.image(x, y, 'powerup-' + type);
    if (!reducedMotion) {
        powerup.setAlpha(0.55);
        this.tweens.add({ targets: powerup, alpha: 1, duration: 180, ease: 'Sine.Out' });
    }
    this.physics.add.existing(powerup);
    powerup.powerupType = type;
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
    if (match.gameOver || !powerup.active) return;
    const type = powerup.powerupType;
    animateCollection.call(this, powerup.x, powerup.y);
    powerup.destroy();

    if (type === PICKUP_TYPES.MEDKIT) {
        medkitMarker.setVisible(false);
        restoreLife.call(this);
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
        for (const soldier of players.children.entries) soldier.setAlpha(1);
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
    if (match.gameStarted && !match.gameOver && match.zombiesInWave <= 0 && match.zombiesSpawned >= match.zombiesPerWave) {
        advanceWave.call(this);
    }
}

function advanceWave() {
    clearScout();
    scoutEnteredThisWave = false;
    match.currentWave++;
    match.zombiesPerWave = match.currentWave === BOSS_WAVE ? 1
        : INITIAL_ZOMBIES_PER_WAVE + (match.currentWave - 1) * ZOMBIES_PER_WAVE_INCREASE;
    match.zombiesSpeed += ZOMBIE_SPEED_PER_WAVE;
    match.currentZombieHealth = ZOMBIE_BASE_HEALTH + (match.currentWave - 1) * ZOMBIE_HEALTH_PER_WAVE;
    match.spawnInterval = Math.max(MIN_SPAWN_INTERVAL, BASE_SPAWN_INTERVAL - (match.currentWave - 1) * SPAWN_INTERVAL_REDUCTION);
    
    match.zombiesSpawned = 0;
    match.hordeX = null;
    match.lastSpawn = Math.max(match.lastSpawn, simulationTime() + ENTRY_WARNING_MS);
    match.entryWarningLead = ENTRY_WARNING_MS;
    updateEntryWarning(simulationTime());
    match.waveStartedAt = simulationTime();
    match.nextWavePickupCheck = match.waveStartedAt;
    match.powerupSpawnedThisWave = false;
    match.wavePowerupType = null;
    match.medkitSpawnedThisWave = false;
    waveText.setText('Wave: ' + match.currentWave);

    planWaveObjects();
    updateWaveObjects.call(this, simulationTime());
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
        (match.barricadeLosses ? '  |  Barrier: ' + match.barricadeLosses : '')).setVisible(true);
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
