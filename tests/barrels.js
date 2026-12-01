// Mismas comprobaciones en Node (dobles) y Phaser real.
function checkBarrels(scene, assert) {
    clearSoldierPowerups(); clearSpikeStrip(); clearBarricade.call(scene); clearBarrel();
    powerups.clear(true, true); bullets.clear(true, true);
    for (const zombie of [...zombies.children.entries]) removeZombie(zombie);
    match.currentWave = 6;
    match.zombiesPerWave = 20; match.zombiesSpawned = 4;
    match.powerupSpawnedThisWave = true;
    spawnBarricade.call(scene, 2);
    barricade.shape.y = 360;
    spawnBarrel.call(scene);
    const { x, y } = barrel.shape;
    const targets = [[x, y - 40, 4], [x + BARREL_RADIUS, y, 15],
        [x + BARREL_RADIUS + 0.01, y, 15], [x, y - 60, 4]].map(([zx, zy, hp]) => {
        spawnZombie.call(scene, 'normal', zx);
        const zombie = zombies.children.entries.at(-1);
        zombie.y = zy; zombie.health = zombie.maxHealth = hp;
        return zombie;
    });
    const originalScore = match.score, lives = match.lives, soldiers = match.numSoldiers;
    const shot = () => {
        shootBulletFrom.call(scene, players.children.entries[0]);
        const bullet = bullets.children.entries.at(-1);
        bullet.setPosition(x, y); bullet.damage = 1;
        return bullet;
    };
    const first = shot();
    hitBarrel.call(scene, first);
    assert(barrel.health === 1 && targets[0].active && !first.active, 'Primer impacto sin explosión');
    const second = shot(), third = shot();
    handleBulletCollisions.call(scene);
    assert(!barrel && !second.active && third.active, 'Explosión única y bala consumida una vez');
    assert(!targets[0].active && !targets[3].active && targets[1].health === 5 &&
        targets[2].health === 15, 'Daño dentro del radio, incluido borde; exterior intacto');
    hitBarrel.call(scene, third);
    assert(targets[1].health === 5 && match.score === originalScore + 2 * ZOMBIE_REWARD,
        'Sin daño ni recompensa repetidos');
    assert(match.numSoldiers === soldiers && match.lives === lives && barricade.health === 1 &&
        barricade.label.text === 'HP 1', 'Soldados y vidas intactos; tronco dañado una sola vez');
    for (const zombie of [...zombies.children.entries]) removeZombie(zombie);
    bullets.clear(true, true);
    clearBarricade.call(scene);
    for (const [distance, health, remaining] of [[BARREL_RADIUS, 15, 5],
        [BARREL_RADIUS + 0.01, 15, 15], [0, BARREL_DAMAGE, 0]]) {
        spawnBarricade.call(scene, 2);
        barricade.shape.y = 360;
        spawnBarrel.call(scene);
        const log = barricade, origin = { x: barrel.shape.x, y: barrel.shape.y };
        log.shape.setPosition(origin.x + distance, origin.y);
        log.health = health; log.label.setText('HP ' + health);
        spawnSoldierPowerup.call(scene, 0);
        const gate = soldierPowerups[0], value = gate.value;
        gate.circle.setPosition(origin.x, origin.y);
        const bullet = shot();
        bullet.setPosition(origin.x, origin.y); bullet.damage = BARREL_HEALTH;
        hitBarrel.call(scene, bullet);
        assert(remaining ? barricade === log && log.health === remaining &&
            log.label.text === 'HP ' + remaining : !barricade && !log.shape.active && !log.label.active,
            'Tronco: borde incluido, exterior intacto y destrucción con limpieza');
        assert(gate.circle.active && gate.value === value && match.numSoldiers === soldiers &&
            match.lives === lives, 'La explosión excluye puertas y soldados');
        clearSoldierPowerups(); clearBarricade.call(scene);
    }
    let seenBarrel = false;
    for (let wave = 1; wave <= 50; wave++) {
        match.currentWave = wave;
        match.zombiesPerWave = INITIAL_ZOMBIES_PER_WAVE + (wave - 1) * ZOMBIES_PER_WAVE_INCREASE;
        match.encounterExposure = { gate: 2, upgrade: 2, spikes: 2, barricade: 2,
            road: 2, medkit: 2, scout: 2, fast: 2, tough: 2 };
        planWaveObjects();
        const hasBarrel = match.waveObjects.some(event => event.layout?.barrel);
        if (wave < ENCOUNTER_CATALOG.find(card => card.id === 'log_barrel').minWave)
            assert(!hasBarrel, 'El barril respeta su oleada mínima');
        seenBarrel ||= hasBarrel;
    }
    assert(seenBarrel, 'La semilla debe ofrecer un barril en las oleadas avanzadas');
    return 'Radio, daño a zombis y troncos, puertas intactas, impacto único y progresión por semilla correctos.';
}

function prepareBarrelReview(scene) {
    clearSoldierPowerups(); clearSpikeStrip(); clearBarricade.call(scene); clearBarrel(); clearScout();
    for (const zombie of [...zombies.children.entries]) removeZombie(zombie);
    bullets.clear(true, true); powerups.clear(true, true); players.clear(true, true);
    const rapidLabel = rapidFireText, soundLabel = soundText;
    resetGameState();
    rapidFireText = rapidLabel; soundText = soundLabel;
    match.gameStarted = true; match.currentWave = 6;
    match.currentZombieHealth = 10;
    match.zombiesPerWave = 4; match.zombiesSpawned = 4;
    match.lastSpawn = Infinity;
    match.powerupSpawnedThisWave = true;
    scoutEnteredThisWave = true;
    updateSoldiersFormation.call(scene);
    moveSoldiers.call(scene, getLaneCenter(0) - GAME_WIDTH / 2);
    spawnBarricade.call(scene, 2);
    barricade.shape.y = 360;
    barricade.health = BARREL_DAMAGE; barricade.label.setText('HP ' + barricade.health);
    spawnBarrel.call(scene);
    for (const y of [316, 265, 214]) {
        spawnZombie.call(scene, 'normal', getLaneCenter(2));
        zombies.children.entries.at(-1).y = y;
        if (y === 214) {
            zombies.children.entries.at(-1).health = 15;
            zombies.children.entries.at(-1).maxHealth = 15;
        }
    }
    spawnZombie.call(scene, 'normal', getLaneCenter(4));
    zombies.children.entries.at(-1).y = 270;
    updateSoldierCountDisplay(); updateScoreDisplay(); updateStatsDisplay();
    livesText.setText('Lives: 3'); waveText.setText('Wave: 6'); rapidFireText.setText('');
    [gameOverText, restartText, finalBestScoreText, recordDifferenceText, finalStatsText, pauseLabel]
        .forEach(label => label.setVisible(false));
    recordProgressText.setVisible(true); pauseButton.setVisible(true).setText('PAUSE');
    entryMarker.setVisible(false); medkitMarker.setVisible(false);
    scene.physics.resume(); scene.tweens.resumeAll();
    scene.update = update;
}
