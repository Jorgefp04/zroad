// ============ CONFIGURACIÓN GLOBAL ============
const BEST_SCORE_KEY = 'zombie-defense.best-score';
const EFFECT_VOLUME_KEY = 'zombie-defense.effect-volume';
const GAME_WIDTH = 520;
const gameContainer = typeof document === 'object' ? document.getElementById('game-surface') : null;
const GAME_HEIGHT = typeof ZDViewportRules === 'object'
    ? ZDViewportRules.logicalHeight(gameContainer?.clientWidth,
        gameContainer?.clientHeight, GAME_WIDTH) : 700;
const SIMULATION_HZ = 60;
const SIMULATION_STEP_MS = 1000 / SIMULATION_HZ;
const MAX_FRAME_DELTA_MS = 250;
const PLAYER_SPEED = 5;
const FORMATION_SWIPE_THRESHOLD = 34;
const FORMATION_SWIPE_DIRECTION_RATIO = 1.25;
const FORMATION_KEY_HOLD_DELAY_MS = 250;
const FORMATION_KEY_REPEAT_MS = 160;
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
const MEDKIT_FULL_LIVES_REWARD = 100;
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
const TURRET_FIRE_MULTIPLIER = 2;
const TURRET_Y = GAME_HEIGHT - 132;
const BOSS_MAX_SIMULTANEOUS = 3;
const BOSS_HEALTH_PER_TIER = 150;
const BOSS_GROUP_ENTRY_INTERVAL_MS = 1100;
const BOSS_SUMMON_INTERVAL_MS = 1500;
const BOSS_SHOT_INTERVAL_MS = 1500;
const BOSS_SHOT_SPEED = 3.2;
const BOSS_PATROL_SPEED = 2.4;
const BOSS_REWARD = 200;
const ZOMBIE_REWARD = 10;
const ZOMBIE_TYPES = {
    normal: { width: ZOMBIE_WIDTH, height: ZOMBIE_HEIGHT, color: 0xff0000, speed: 1, bonusHealth: 0 },
    fast: { width: 28, height: 48, color: 0xff8844, speed: 1.65, bonusHealth: 0 },
    tough: { width: 42, height: 38, color: 0xaa44ff, speed: 0.7, bonusHealth: 2 },
    medic: { width: 38, height: 46, color: 0x40db99, speed: 0.11, bonusHealth: 4 },
    mini: { width: 20, height: 28, color: 0xd5a36d, speed: 1.25, bonusHealth: 0 },
    smart: { width: 34, height: 46, color: 0x66b8d4, speed: 1.05, bonusHealth: 1 },
    van: { width: 64, height: 82, color: 0x7d9bb0, speed: 0.52, bonusHealth: 7 },
    boss: { width: 80, height: 70, color: 0x9955dd, speed: 0.35, bonusHealth: 100 }
};
const INITIAL_ZOMBIES_PER_WAVE = 6;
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
const OBSTACLE_SCORE = { cone: 2, tire: 3, log: 8, car: 12, barrel: 5 };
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
const BASE_SPAWN_INTERVAL = 1600;
const SPAWN_INTERVAL_REDUCTION = 90;
const MIN_SPAWN_INTERVAL = 400;
const POWERUP_SIZE = 25;
const OBJECT_ENTRY_START_FRACTION = 0.25;
const OBJECT_ENTRY_SPREAD_FRACTION = 0.55;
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
const BRIDGE_HEALTH = 5;
const BRIDGE_OPEN_MS = 4000;
const BRIDGE_HIT_EXTENSION_MS = 200;
const BRIDGE_WARNING_MS = 1800;
const BRIDGE_TARGET_HEIGHT = 28;
const BRIDGE_RENEW_TARGET_WIDTH = 18;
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

// ============ CONFIG PHASER ============
const config = {
    type: Phaser.AUTO,
    width: GAME_WIDTH,
    height: GAME_HEIGHT,
    parent: 'game-surface',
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
let turrets = [];
let bossRewardOverlay = null;
let decoy = null;
let scoutEnteredThisWave = false;
let effectVolumeIndex = readEffectVolumeIndex();
let volumeText, recordDifferenceText, finalStatsText;
let motionText, menuMotionText, entryMarker, medkitMarker;
let menuVolumeText;
let rankingMenuView, rankingFinalView;
let rankingUnsubscribe = null;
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
    if (match.gameOver || !match.gameStarted || match.pausedAt !== null || match.bossRewardPending) return;

    match.pendingTime += Math.max(0, Math.min(delta, MAX_FRAME_DELTA_MS));
    while (match.pendingTime + 1e-8 >= SIMULATION_STEP_MS && !match.gameOver && !match.bossRewardPending) {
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
    updateTurrets.call(this, time);
    updateWaveObjects.call(this, time);
    updateDecoy(time);
    handleZombieSpawning.call(this, time);
    updateBossSummons.call(this, time);
    updateLightObstacles.call(this, time);
    updateEntryWarning(time);
    updateEntities.call(this);
    healNearMedics(time);
    updateBossShots.call(this, time);
    recordVisibleEncounters();
    checkWaveComplete.call(this);
    if (match.gameOver || match.bossRewardPending) return;
    updateScout.call(this, time);
    handleBulletCollisions.call(this);
    cleanupOffscreenBullets();
}

// ============ FUNCIONES DE INICIALIZACIÓN ============

function resetGameState() {
    rankingUnsubscribe?.();
    rankingUnsubscribe = null;
    match?.closedLaneShape?.destroy();
    match?.closedLaneLabel?.destroy();
    rankingFinalView?.objects.forEach(object => object.destroy());
    menuOverlay?.destroy();
    rankingMenuView?.objects.forEach(object => object.destroy());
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
    turrets.forEach(turret => turret.destroy());
    turrets = [];
    bossRewardOverlay = null;
    decoy = null;
    scoutEnteredThisWave = false;
    menuOverlay = null;
    menuMotionText = null;
    menuVolumeText = null;
    rankingMenuView = null;
    rankingFinalView = null;
    soundText = null;
    rapidFireText = null;
    piercingText = null;
}

function encounterRandom() {
    return ZDWavePlanner.encounterRandom(match);
}



function startGame() {
    if (match.gameStarted || match.gameOver) return;
    match.gameStarted = true;
    showWorldRecords('playing');
    recordProgressText.setVisible(true);
    pauseButton.setVisible(true);
    menuOverlay?.destroy();
    menuOverlay = null;
    rankingMenuView = null;
    menuMotionText = null;
    menuVolumeText = null;
    getAudioContext();
    planWaveObjects();
    updateWaveObjects.call(this, simulationTime());
}








function planWaveObjects(carry = []) {
    return ZDWavePlanner.planWaveObjects(match, {
        WAVE_OBJECT_MIN_DURATION_MS, ENCOUNTER_THREAT_RAMP_WAVES, SPIKE_FIRST_WAVE, ENCOUNTER_THREAT_START, ENCOUNTER_THREAT_MAX,
        ENCOUNTER_WINDOW_MS, GAME_WIDTH, STARTING_LIVES, ENCOUNTER_AID_REST_WAVES, ZOMBIE_SPAWN_LANES,
        ENCOUNTER_RETRY_LIMIT_MS, GATE_WIDTHS, SPIKE_WIDTHS, ROAD_DAMAGE_CELL_WIDTH, ROAD_DAMAGE_MAX_ROWS,
        ROAD_OBSTACLE_ORDER, ROAD_SECTION_KINDS, OBJECT_ENTRY_START_FRACTION, OBJECT_ENTRY_SPREAD_FRACTION,
        FAST_FIRST_WAVE, TOUGH_FIRST_WAVE, BOSS_WAVE, BOSS_WIDTH: ZOMBIE_TYPES.boss.width,
        TRAFFIC_GAP, PICKUP_TYPES, POWERUP_DAMAGE_CHANCE, POWERUP_SPEED_CHANCE}, carry);
}



function checkWaveComplete() {
    if (match.gameStarted && !match.gameOver && match.pausedAt === null && !match.bossRewardPending &&
        match.zombiesInWave <= 0 && match.zombiesSpawned >= match.zombiesPerWave &&
        !match.waveObjects.some(event => event.guaranteed && !event.seen)) {
        if (isBossWave() && match.bossesDefeatedInWave === match.zombiesPerWave)
            openBossReward.call(this);
        else {
            if (!isBossWave() && match.bossUpgrades.recruit && !match.reserveRecruitUsed &&
                match.numSoldiers === 1 && match.soldierLimit > 1) {
                match.numSoldiers++;
                match.reserveRecruitUsed = true;
                updateSoldiersFormation.call(this);
                updateSoldierCountDisplay();
                showUpgradeText.call(this, '+1 RECLUTA DE RESERVA');
            }
            advanceWave.call(this);
        }
    }
}

function openBossReward() {
    if (match.bossRewardPending || match.gameOver) return;
    match.bossRewardOptions = drawBossRewards();
    match.bossRewardPending = true;
    match.pendingTime = 0;
    match.dragPointerId = null;
    match.dragDirection = 0;
    this.physics.pause();
    this.time.paused = true;
    this.tweens.pauseAll();

    bossRewardOverlay = createBossRewardOverlay.call(this, match.bossRewardOptions);
}

function chooseBossReward(type) {
    if (!match.bossRewardPending || match.gameOver || !match.bossRewardOptions.includes(type)) return false;
    if (match.turretPlacementPending) return false;
    if (match.shoulderChoicePending && match.closedLanePending === undefined)
        return finishShoulderChoice.call(this,
            type === match.bossRewardOptions[0] ? 0 : ZOMBIE_SPAWN_LANES - 1);
    if (type === 'turret') {
        match.turretPlacementPending = true;
        showTurretLaneChoice.call(this);
        return false;
    }
    if (type === 'shoulder' && !match.shoulderChoicePending) {
        match.shoulderChoicePending = true;
        const [left, right] = bossRewardOverlay.list.slice(-2);
        left.setText('CERRAR\nIZQUIERDA').removeAllListeners('pointerdown')
            .on('pointerdown', () => finishShoulderChoice.call(this, 0));
        right.setText('CERRAR\nDERECHA').removeAllListeners('pointerdown')
            .on('pointerdown', () => finishShoulderChoice.call(this, ZOMBIE_SPAWN_LANES - 1));
        return false;
    }
    match.bossRewardPending = false;
    bossRewardOverlay?.destroy();
    bossRewardOverlay = null;
    this.physics.resume();
    this.time.paused = false;
    this.tweens.resumeAll();
    if (type === 'damage' || type === 'speed') applyPermanentUpgrade.call(this, type);
    else {
        match.bossUpgrades[type] = (match.bossUpgrades[type] || 0) + 1;
        if (type === 'reinforcement') {
            match.soldierLimit = Math.min(MAX_SOLDIERS, match.soldierLimit + 2);
            updateSoldierCountDisplay();
        } else if (type === 'backup') {
            match.numSoldiers = Math.min(match.soldierLimit, match.numSoldiers + 2);
            updateSoldiersFormation.call(this);
            updateSoldierCountDisplay();
        }
        showUpgradeText.call(this, BOSS_REWARDS[type].label.replace('\n', ' '));
    }
    match.bossRewardOptions = [];
    match.shoulderChoicePending = false;
    advanceWave.call(this);
    return true;
}

function finishTurretChoice(lane) {
    if (!match.bossRewardPending || !match.turretPlacementPending ||
        !canPlaceTurret(lane)) return false;
    const shape = this.add.image(getLaneCenter(lane), TURRET_Y, 'turret').setDepth(5);
    shape.nextShotAt = simulationTime();
    turrets.push(shape);
    match.bossUpgrades.turret = 1;
    match.turretPlacementPending = false;
    match.bossRewardPending = false;
    bossRewardOverlay?.destroy();
    bossRewardOverlay = null;
    this.physics.resume();
    this.time.paused = false;
    this.tweens.resumeAll();
    match.bossRewardOptions = [];
    showUpgradeText.call(this, 'TORRETA CARRIL ' + (lane + 1));
    advanceWave.call(this);
    return true;
}

function canPlaceTurret(lane) {
    return Number.isInteger(lane) && lane >= 0 && lane < ZOMBIE_SPAWN_LANES &&
        !roadBlocksSweep({ x: getLaneCenter(lane), y: TURRET_Y, width: 36, height: 38 });
}

function finishShoulderChoice(lane) {
    if (!match.bossRewardPending || !match.shoulderChoicePending) return false;
    match.closedLanePending = lane;
    return chooseBossReward.call(this, 'shoulder');
}

const BOSS_REWARDS = {
    damage: { label: '+1\nDAMAGE' }, speed: { label: '+15 ATTACK\nSPEED' },
    piercing: { label: 'PERFORACIÓN\n2º IMPACTO 25%' }, cold: { label: 'MUNICIÓN FRÍA\nCADA 4º TIRO' },
    reinforcement: { label: '+2 SLOT\nSOLDADOS' }, caliber: { label: 'CALIBRE ANCHO\n+25% BALA' },
    poison: { label: 'VENENO\n3 PULSOS' }, shoulder: { label: 'CIERRE DE\n1 CARRIL' },
    adrenaline: { label: 'ADRENALINA\n+50% CADENCIA\nTRAS PÉRDIDA' },
    magnet: { label: 'IMÁN\n+15% SUMINISTROS' }, reserve: { label: 'BOTIQUÍN\nDE RESERVA' },
    shockwave: { label: 'ONDA DE CHOQUE\nCADA 8 BAJAS' }, ricochet: { label: 'REBOTE\nAL MATAR' },
    opening: { label: 'TIRO INICIAL\nEMPUJA ZOMBI' }, recruit: { label: 'RECLUTA\nCUANDO\nHAYA 1 SOLDADO' },
    shield: { label: 'ESCUDO\nEVITA MUERTE\nPOR CONTACTO' }, backup: {label: 'BACK UP\n+2 SOLDADOS'},
    turret: { label: 'TORRETA FIJA\nELIGE CARRIL' }
};

function drawBossRewards() {
    const defeated = Math.floor(match.currentWave / BOSS_WAVE);
    const levels = match.bossUpgrades;
    const available = Object.keys(BOSS_REWARDS).filter(type => {
        if (type === 'damage') return true;
        if (type === 'speed') return getNormalFireRate() > MIN_FIRE_RATE;
        if (['shockwave', 'ricochet', 'reserve'].includes(type) && defeated < 2) return false;
        if (type === 'shoulder' && defeated < 3) return false;
        if (type === 'reinforcement') return (levels[type] || 0) < 2 && match.soldierLimit < MAX_SOLDIERS;
        if (type === 'backup') return match.numSoldiers < match.soldierLimit;
        if (type === 'turret') return defeated >= 2 && !levels.turret &&
            Array.from({ length: ZOMBIE_SPAWN_LANES }, (_, lane) => lane)
                .some(canPlaceTurret);
        if (type === 'shield' && match.lives <= 1) return false;
        return (levels[type] || 0) < (type === 'caliber' ? 2 : 1);
    });
    let state = (match.encounterSeed ^ Math.imul(defeated, 0x9e3779b9)) >>> 0;
    for (let i = available.length - 1; i > 0; i--) {
        state ^= state << 13;
        state ^= state >>> 17;
        state ^= state << 5;
        const index = (state >>> 0) % (i + 1);
        [available[i], available[index]] = [available[index], available[i]];
    }
    return available.slice(0, 2);
}

function advanceWave() {
    decoy?.shape?.destroy();
    decoy?.label.destroy();
    decoy = null;
    match.decoyLane = null;
    match.decoyUntil = 0;
    for (const shot of bossShots) shot.destroy();
    bossShots = [];
    clearScout();
    scoutEnteredThisWave = false;
    match.currentWave++;
    if (isBossWave()) match.reserveRecruitUsed = false;
    updateSoldierCountDisplay();
    if (!isBossWave() && match.closedLanePending !== undefined) {
        activateClosedLane.call(this, match.closedLanePending);
        match.closedLanePending = undefined;
    }
    if (isBossWave()) {
        for (const pickup of [...powerups.children.entries]) {
            if (pickup.guaranteedSupply) pickup.destroy();
        }
    }
    const carry = ZDWavePlanner.prepareCarriedEncounters(match, isBossWave(),
        simulationTime(), ENTRY_WARNING_MS);
    match.zombiesPerWave = isBossWave() ? Math.min(BOSS_MAX_SIMULTANEOUS,
        1 + Math.floor((match.currentWave - BOSS_WAVE) / 10))
        : INITIAL_ZOMBIES_PER_WAVE + (match.currentWave - 1) * ZOMBIES_PER_WAVE_INCREASE;
    match.zombiesSpeed += ZOMBIE_SPEED_PER_WAVE;
    match.currentZombieHealth = ZOMBIE_BASE_HEALTH + (match.currentWave - 1) * ZOMBIE_HEALTH_PER_WAVE;
    match.spawnInterval = Math.max(MIN_SPAWN_INTERVAL, BASE_SPAWN_INTERVAL - (match.currentWave - 1) * SPAWN_INTERVAL_REDUCTION);
    
    match.zombiesSpawned = 0;
    match.warnedZombieIndex = -1;
    match.warnedZombieX = null;
    match.warnedZombieBlocked = false;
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
    if (match.bossRewardPending) {
        match.bossRewardPending = false;
        bossRewardOverlay?.destroy();
        bossRewardOverlay = null;
        this.physics.resume();
        this.time.paused = false;
        this.tweens.resumeAll();
    }
    match.gameOver = true;
    clearScout();
    
    bestScore = Math.max(bestScore, readBestScore());
    const difference = match.score - bestScore;
    const newRecord = difference > 0;
    if (newRecord) {
        bestScore = match.score;
        saveBestScore(bestScore);
    }
    showGameOverSummary.call(this, difference, newRecord);
    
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
