// Adaptador Phaser: usa el estado compartido de la escena.

function createGroups() {
    bullets = this.physics.add.group();
    zombies = this.physics.add.group();
    powerups = this.physics.add.group();
}

function setupCollisions() {
    this.physics.add.overlap(players, powerups, collectPowerup, null, this);
    this.physics.add.overlap(players, zombies, hitPlayer, null, this);
}

function handlePlayersShooting(time) {
    for (const soldier of players.children.entries) {
        shootWhenReady.call(this, soldier, time);
    }
}

function updateTurrets(time) {
    for (const turret of turrets) {
        if (!turret.active) continue;
        if (roadBlocksSweep(turret) || zombies.children.entries.some(zombie => zombie.active &&
            checkCollision(turret, zombie))) {
            turret.destroy();
            continue;
        }
        if (time <= turret.nextShotAt) continue;
        shootBulletFrom.call(this, turret);
        turret.nextShotAt = time + match.currentFireRate * TURRET_FIRE_MULTIPLIER;
    }
    turrets = turrets.filter(turret => turret.active);
}

function shootWhenReady(soldier, time) {
    if (time <= soldier.nextShotAt) return;
    shootBulletFrom.call(this, soldier);
    soldier.nextShotAt = time + match.currentFireRate /
        (time < match.adrenalineUntil ? 1.5 : 1);
}

function healNearMedics(time) {
    for (const medic of zombies.children.entries) {
        if (!medic.active || medic.type !== 'medic' || medic.y < 0 ||
            time < (medic.nextHealAt ?? 0)) continue;
        medic.nextHealAt = time + 900;
        for (const target of zombies.children.entries) {
            if (!target.active || target === medic || target.health >= target.maxHealth ||
                Math.hypot(target.x - medic.x, target.y - medic.y) > 125) continue;
            target.health = Math.min(target.maxHealth, target.health + 1);
            updateHealthBar(target);
        }
    }
}

function bossPatrolRandom(zombie) {
    let state = zombie.patrolRandomState;
    state ^= state << 13; state ^= state >>> 17; state ^= state << 5;
    zombie.patrolRandomState = state >>> 0 || 1;
    return zombie.patrolRandomState / 0x100000000;
}

function moveBoss(zombie) {
    // Conservar el carril de entrada hasta que el jefe sea visible.
    if (zombie.y + zombie.height / 2 <= 0) return;
    if (zombie.bossStyle !== 'generator') {
    if (simulationTime() >= zombie.patrolTurnAt) {
        if (bossPatrolRandom(zombie) < 0.7) zombie.patrolVelocity *= -1;
        zombie.patrolPace = 0.65 + bossPatrolRandom(zombie) * 0.8;
        zombie.patrolTurnAt = simulationTime() + 550 + Math.floor(bossPatrolRandom(zombie) * 1100);
    }
    const bounds = getRoadBounds(zombie.y, zombie.height);
    const left = bounds.left + zombie.width / 2;
    const right = bounds.right - zombie.width / 2;
    const next = zombie.x + zombie.patrolVelocity * zombie.patrolPace;
    let x = Phaser.Math.Clamp(next, left, right);
    // Los jefes se desplazan por separado; cuando comparten altura se ceden el paso.
    for (const other of zombies.children.entries) {
        if (!other.active || other === zombie || other.type !== 'boss' ||
            Math.abs(zombie.y - other.y) >= (zombie.height + other.height) / 2 + TRAFFIC_GAP) continue;
        const clearance = (zombie.width + other.width) / 2 + TRAFFIC_GAP;
        if (zombie.patrolVelocity > 0 && other.x >= zombie.x)
            x = Math.min(x, other.x - clearance);
        else if (zombie.patrolVelocity < 0 && other.x <= zombie.x)
            x = Math.max(x, other.x + clearance);
    }
    x = Phaser.Math.Clamp(x, left, right);
    if (Math.abs(x - zombie.x) < 1e-6 && next !== zombie.x)
        zombie.patrolVelocity *= -1;
    zombie.x = x;
    }
    if (zombie.bossShootsFire && zombie.y > 0 && simulationTime() >= zombie.nextShotAt) {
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
    return ZDCollisionRules.getCollisionLane(x, GAME_WIDTH, ZOMBIE_SPAWN_LANES);
}

function bucketZombiesByLane(enemies) {
    return ZDCollisionRules.bucketZombiesByLane(enemies, ZOMBIE_SPAWN_LANES,
        GAME_WIDTH, BULLET_WIDTH, ZOMBIE_WIDTH);
}

function tunnelWallBlocksBullet(bullet, fromY = bullet.y) {
    return ZDCollisionRules.tunnelWallBlocksBullet(bullet, roadSection, fromY);
}

function handleBulletCollisions() {
    const shots = [...bullets.children.entries];
    if (!shots.length) return;
    const enemies = [...zombies.children.entries];
    const lanes = enemies.length >= DENSE_COLLISION_MIN_ENEMIES && shots.length >= 8
        ? bucketZombiesByLane(enemies) : null;

    for (const bullet of shots) {
        if (match.bossRewardPending) return;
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
            if (match.bossRewardPending) return;
            if (zombie.active && (zombie.type !== 'boss' || zombie.y + zombie.height / 2 > 0) &&
                !bullet.hitZombies?.has(zombie) && checkCollision(bullet, zombie)) {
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

function shootBulletFrom(soldier) {
    const bullet = this.add.image(soldier.x, soldier.y - PLAYER_HEIGHT / 2 - 10, 'bullet');
    bullet.previousY = bullet.y;
    this.physics.add.existing(bullet);
    bullets.add(bullet);
    bullet.body.setVelocityY(-BULLET_SPEED);
    bullet.damage = match.bulletDamage;
    const caliber = match.bossUpgrades.caliber || 0;
    if (caliber) {
        bullet.setScale(1 + caliber * 0.25);
        bullet.body.setSize(bullet.width * bullet.scaleX, bullet.height * bullet.scaleY);
    }
    if (match.bossUpgrades.cold) {
        soldier.coldShots = (soldier.coldShots || 0) + 1;
        bullet.cold = soldier.coldShots % 4 === 0;
        if (bullet.cold) bullet.setTint(0x9feaff);
    }
    bullet.permanentPiercing = !!match.bossUpgrades.piercing;
    bullet.remainingTargets = bullet.permanentPiercing || simulationTime() < match.piercingUntil
        ? PIERCING_TARGETS : 1;
    if (bullet.remainingTargets > 1) bullet.hitZombies = new Set();
    playSound.call(this, 'shot');
}

function checkCollision(obj1, obj2) {
    return ZDCollisionRules.checkCollision(obj1, obj2, PLAYER_WIDTH, ZOMBIE_WIDTH);
}

function removeZombie(zombie) {
    if (!zombie.active) return;
    zombie.healthBar?.destroy();
    zombie.cargoHeads?.destroy();
    zombie.cargoWindowFrame?.destroy();
    zombie.destroy();
    match.zombiesInWave--;
}

function loseLife() {
    if (match.gameOver) return;
    match.lives = Math.max(0, match.lives - 1);
    match.livesLost++;
    if (match.reserveMedkit && match.lives > 0) {
        match.reserveMedkit = false;
        match.lives++;
        match.livesRecovered++;
    }
    livesText.setText('Lives: ' + match.lives + (match.reserveMedkit ? ' [+]' : ''));
    if (!reducedMotion) {
        this.cameras.main.shake(HIT_FEEDBACK_DURATION, 0.006);
        this.tweens.add({ targets: livesText, alpha: { from: 0.2, to: 1 }, duration: 300 });
    }
    playSound.call(this, 'life');
    if (match.lives === 0) triggerGameOver.call(this);
}

function processBulletZombieHit(bullet, zombie) {
    if (match.bossRewardPending || !bullet.active || !zombie.active || bullet.hitZombies?.has(zombie)) return;
    bullet.hitZombies?.add(zombie);
    bullet.remainingTargets = (bullet.remainingTargets ?? 1) - 1;
    if (bullet.cold) {
        zombie.slowUntil = simulationTime() + 1200;
        zombie.slowFactor = zombie.type === 'boss' ? 0.9 : 0.75;
        zombie.setTint(0x9feaff);
    }
    if (match.bossUpgrades.opening && zombie.type !== 'boss' &&
        zombie.health === zombie.maxHealth && !zombie.openingHit) {
        zombie.y -= zombie.height / 2;
        zombie.openingHit = true;
        zombie.setTint(0xffffff);
        this.time.delayedCall(150, () => { if (zombie.active) zombie.clearTint(); });
    }
    if (match.bossUpgrades.poison && zombie.health > bullet.damage) {
        zombie.poisonUntil = simulationTime() + 3000;
        zombie.poisonNext ||= simulationTime() + 1000;
        zombie.setTint(0x81ed90);
    }
    const killed = zombie.health <= bullet.damage;
    if (bullet.remainingTargets <= 0) bullet.destroy();
    damageZombie.call(this, zombie, bullet.damage);
    if (killed && match.bossUpgrades.ricochet && zombie.type !== 'boss') {
        const target = zombies.children.entries.find(other => other.active && other !== zombie &&
            Math.abs(other.x - zombie.x) <= GAME_WIDTH / ZOMBIE_SPAWN_LANES &&
            Math.abs(other.y - zombie.y) <= 140 &&
            (!roadSection || !roadBlocksSweep({ x: (other.x + zombie.x) / 2,
                y: (other.y + zombie.y) / 2, width: Math.abs(other.x - zombie.x), height: 8 })));
        if (target) {
            const arc = this.add.line(0, 0, zombie.x, zombie.y, target.x, target.y, 0x9feaff)
                .setOrigin(0).setDepth(7);
            this.time.delayedCall(150, () => arc.destroy());
            damageZombie.call(this, target, match.bulletDamage * 0.3);
        }
    }
    if (bullet.active && bullet.permanentPiercing) {
        bullet.damage = match.bulletDamage * 0.25;
        bullet.setTint(0xffe087);
    }
}

function damageZombie(zombie, damage, completeWave = true) {
    if (!zombie.active) return;
    const { x: zombieX, y: zombieY } = zombie;
    zombie.health -= damage;
    
    updateHealthBar(zombie);
    
    if (zombie.health <= 0) {
        if (match.bossUpgrades.shockwave && zombie.type === 'normal' &&
            ++match.normalKills % 8 === 0) {
            if (!reducedMotion) {
                const ring = this.add.circle(zombie.x, zombie.y, zombie.width / 2, 0x9feaff, 0)
                    .setStrokeStyle(2, 0x9feaff).setDepth(7);
                this.tweens.add({ targets: ring, scale: 2, alpha: 0, duration: 200,
                    onComplete: () => ring.destroy() });
            }
            for (const other of zombies.children.entries) {
                if (!other.active || other === zombie || other.type !== 'normal' ||
                    getCollisionLane(other.x) !== getCollisionLane(zombie.x) ||
                    Math.abs(other.y - zombie.y) > zombie.height * 2) continue;
                other.y -= other.height;
                other.setTint(0xb5eaff);
            }
        }
        removeZombie(zombie);
        if (zombie.type === 'van') releaseVanCargo.call(this, zombie);
        if (zombie.type === 'medic') {
            const roll = ZDWavePlanner.medicDropRoll(match.encounterSeed,
                match.currentWave, ++match.medicKills);
            if (roll < 0.25 + (match.bossUpgrades.magnet ? 0.15 : 0))
                createPickup.call(this, zombieX, Math.min(zombieY, GAME_HEIGHT - POWERUP_SIZE),
                    PICKUP_TYPES.MEDKIT);
        }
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

function releaseVanCargo(van) {
    const cargo = van.cargo || 0;
    const width = ZOMBIE_TYPES.normal.width;
    const landingY = Math.min(van.y - 160, GAME_HEIGHT - 360);
    const available = Array.from({ length: ZOMBIE_SPAWN_LANES }, (_, lane) => getLaneCenter(lane))
        .filter(x => !closedLaneBlocks(x, width) &&
            !roadBlocksEntry({ x, y: landingY, width, height: ZOMBIE_TYPES.normal.height }) &&
            (!['tunnel', 'rail'].includes(roadSection?.kind) ||
                (x - width / 2 >= roadSection.left && x + width / 2 <= roadSection.right)));
    if (!available.length) available.push(GAME_WIDTH / 2);
    available.sort((a, b) => Math.abs(a - van.x) - Math.abs(b - van.x));
    for (let i = 0; i < cargo; i++) {
        const x = available[i % available.length];
        spawnZombie.call(this, 'normal', x);
        const passenger = zombies.children.entries.at(-1);
        passenger.y = landingY - Math.floor(i / available.length) * 68;
        passenger.healthBar.y = passenger.y - passenger.height / 2 - 8;
    }
}

function processBulletPowerupHit(bullet, gate) {
    bullet.destroy();
    gate.value++;
    updateGateDisplay(gate);
}

function collectPowerup(player, powerup) {
    if (match.gameOver || !powerup.active || powerup.sealed) return;
    const type = powerup.powerupType;
    animateCollection.call(this, powerup.x, powerup.y);
    powerup.destroy();

    if (type === PICKUP_TYPES.MEDKIT) {
        medkitMarker.setVisible(false);
        const fullLives = match.lives >= STARTING_LIVES;
        if (fullLives) {
            match.score += MEDKIT_FULL_LIVES_REWARD;
            updateScoreDisplay();
        }
        if (match.bossUpgrades.reserve && fullLives &&
            !match.reserveMedkit) {
            match.reserveMedkit = true;
            livesText.setText('Lives: ' + match.lives + ' [+]');
            showUpgradeText.call(this, 'BOTIQUÍN EN RESERVA\n+100 PUNTOS');
        } else if (fullLives) showUpgradeText.call(this, '+100 PUNTOS');
        else restoreLife.call(this);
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
    livesText.setText('Lives: ' + match.lives + (match.reserveMedkit ? ' [+]' : ''));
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

function activateRapidFire() {
    if (match.rapidFireActive) return;
    
    match.rapidFireActive = true;
    match.currentFireRate = Math.max(MIN_FIRE_RATE, getNormalFireRate() / RAPID_FIRE_MULTIPLIER);
    rapidFireText.setText('RAPID FIRE!');
    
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
        speed: { value: 15, text: '+15 ATTACK SPEED!', points: 50 }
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

function hitPlayer(_soldier, zombie) {
    if (!match.gameStarted || match.gameOver) return;
    if (simulationTime() < (match.shieldUntil || 0)) return;
    if (match.bossUpgrades.shield && match.lives > 1) {
        loseLife.call(this);
        match.shieldUntil = simulationTime() + 1200;
        players.children.entries.forEach(soldier => {
            soldier.setAlpha(0.4);
            this.time.delayedCall(1200, () => { if (soldier.active) soldier.setAlpha(1); });
        });
        return;
    }
    triggerGameOver.call(this);
}
