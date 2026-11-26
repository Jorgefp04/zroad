// Estado de una partida. El motor, el almacenamiento y la interfaz viven aparte.
function createMatchState({
    initialZombies, initialZombieHealth, initialSpawnInterval, baseFireRate, startingLives, shotSoundCooldown
}) {
    return {
        pausedAt: null,
        simulationTick: 0,
        pendingTime: 0,
        rapidFireUntil: 0,
        lastSpawn: 0,
        waveStartedAt: 0,
        nextWavePickupCheck: 0,
        waveObjects: [],
        entryWarningLead: 0,
        score: 0,
        currentWave: 1,
        zombiesInWave: 0,
        zombiesSpawned: 0,
        hordeX: null,
        zombiesPerWave: initialZombies,
        zombiesSpeed: 2,
        currentZombieHealth: initialZombieHealth,
        spawnInterval: initialSpawnInterval,
        gameOver: false,
        bulletDamage: 1,
        permanentFireRateBonus: 0,
        currentFireRate: baseFireRate,
        rapidFireActive: false,
        powerupSpawnedThisWave: false,
        wavePowerupType: null,
        medkitSpawnedThisWave: false,
        numSoldiers: 1,
        formationEdge: 0,
        edgeFormationStep: 0,
        edgeOpeningStep: 0,
        edgeFormationCenter: null,
        edgeHoldStartedAt: null,
        keyboardVelocity: 0,
        lives: startingLives,
        livesLost: 0,
        livesRecovered: 0,
        spikeLosses: 0,
        barricadeLosses: 0,
        gameStarted: false,
        dragPointerId: null,
        dragLastX: 0,
        dragDirection: 0,
        dragFresh: false,
        soundEnabled: false,
        lastShotSound: -shotSoundCooldown
    };
}

if (typeof module === 'object' && module.exports) module.exports = { createMatchState };
