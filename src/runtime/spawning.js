// Adaptador Phaser: usa el estado compartido de la escena

function getLaneCenter(lane) {
    return (lane + 0.5) * GAME_WIDTH / ZOMBIE_SPAWN_LANES;
}

function isBossWave(wave = match.currentWave) {
    return wave >= BOSS_WAVE && wave % BOSS_WAVE === 0;
}

// JG-88: reactivar junto con el plan de grupos, las parejas y su cadencia.
// function getHordeSize() {
//     return match.currentWave >= 8 ? 4 : match.currentWave >= 4 ? 3 : 2;
// }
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
    const { width } = ZOMBIE_TYPES[group.type];
    const boss = group.type === 'boss';
    const traffic = getDescendingTraffic();
    const fits = x => canSpawnZombieAt(group, x, traffic);
    if (group.type === 'mini') {
        // El andén gris mide 12 px; el cuerpo sobresale hacia el asfalto,
        // pero deja sólo 2 px de margen con el borde de la pantalla.
        const edge = width / 2 + 2;
        const shoulders = group.laneIndex === 0
            ? [edge, GAME_WIDTH - edge] : [GAME_WIDTH - edge, edge];
        return shoulders.filter(fits).slice(0, 1);
    }
    if (boss) {
        if (group.style === 'generator') {
            const center = getLaneCenter(Math.floor(ZOMBIE_SPAWN_LANES / 2));
            return fits(center) ? [center] : [];
        }
        const index = match.zombiesSpawned;
        const spacing = width + TRAFFIC_GAP;
        const x = GAME_WIDTH / 2 + (group.entryShift ?? 0) +
            (index - (match.zombiesPerWave - 1) / 2) * spacing;
        if (fits(x)) return [x];
        const bounds = getRoadBounds(-ZOMBIE_TYPES.boss.height, ZOMBIE_TYPES.boss.height);
        const left = bounds.left + width / 2;
        const right = bounds.right - width / 2;
        const clamp = candidate => Math.max(left, Math.min(right, candidate));
        const occupied = zombies.children.entries.filter(zombie => zombie.active && zombie.type === 'boss');
        const alternatives = [left, right,
            ...occupied.flatMap(zombie => [clamp(zombie.x - spacing), clamp(zombie.x + spacing)]),
            ...Array.from({ length: ZOMBIE_SPAWN_LANES }, (_, lane) =>
                clamp(getLaneCenter(lane)))].sort((a, b) => Math.abs(a - x) - Math.abs(b - x));
        return alternatives.filter(fits).slice(0, 1);
    }

    // JG-88: const reservedLane = getConcentratedZombieLane();
    const layout = match.waveObjects.find(event => event.offeredWave === match.currentWave && event.layout)?.layout;
    const tacticalLane = layout && (group.laneIndex % 3 === 2 ? layout.rewardLane : layout.pressureLane);
    const attracted = match.decoyUntil > simulationTime() ? match.decoyLane : null;
    const preferred = attracted ?? (group.type === 'smart' ? group.laneIndex : tacticalLane) ??
        (match.currentWave - 1 + group.laneIndex * 2) % ZOMBIE_SPAWN_LANES;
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

function canSpawnZombieAt(group, x, traffic = getDescendingTraffic()) {
    const { width, height, speed } = ZOMBIE_TYPES[group.type];
    const entry = { x, y: -height, width, height,
        speed: match.zombiesSpeed * speed, queues: group.type !== 'boss', zombie: true };
    // Los flancos del túnel y del guardarraíl ocultan entradas hasta su salida inferior.
    return !closedLaneBlocks(x, width) &&
        (!['tunnel', 'rail'].includes(roadSection?.kind) ||
            (x - width / 2 >= roadSection.left && x + width / 2 <= roadSection.right)) &&
        !roadBlocksEntry(entry) && canEnterTraffic(entry, traffic);
}

function getNextZombieX() {
    if (getZombieGroup().type === 'mini') return null;
    if (match.warnedZombieIndex === match.zombiesSpawned)
        return canSpawnZombieAt(getZombieGroup(), match.warnedZombieX) ? match.warnedZombieX : null;
    if (isBossWave()) return getNextZombiePositions()[0] ?? null;
    // JG-88: la advertencia usa la próxima entrada individual real.
    // Antes: if (reservedLane !== null) return getLaneCenter(reservedLane);
    // Antes: if (match.hordeX !== null) return match.hordeX;
    const positions = getNextZombiePositions();
    return positions.length ? (positions[0] + positions.at(-1)) / 2 : null;
}

function handleZombieSpawning(time) {
    if (match.zombiesSpawned >= match.zombiesPerWave || time <= match.lastSpawn) return;

    const group = getZombieGroup();
    const announced = match.warnedZombieIndex === match.zombiesSpawned &&
        match.warnedZombieX !== null;
    if (announced && closedLaneBlocks(match.warnedZombieX, ZOMBIE_TYPES[group.type].width)) {
        // Un cierre permanente invalida el carril: buscar otro con aviso completo.
        match.warnedZombieIndex = -1;
        match.warnedZombieX = null;
        match.warnedZombieBlocked = false;
        match.lastSpawn = time + match.entryWarningLead;
        return;
    }
    const positions = announced
        ? (canSpawnZombieAt(group, match.warnedZombieX) ? [match.warnedZombieX] : [])
        : getNextZombiePositions(group);
    if (!positions.length) {
        if (announced) match.warnedZombieBlocked = true;
        match.lastSpawn = time + TRAFFIC_RETRY_MS;
        return;
    }
    if (announced && match.warnedZombieBlocked) {
        // Tras una espera por terreno o tráfico, vuelve a dar el aviso íntegro.
        match.warnedZombieBlocked = false;
        match.lastSpawn = time + match.entryWarningLead;
        return;
    }

    spawnZombie.call(this, group.type, positions[0]);
    match.zombiesSpawned++;
    match.warnedZombieIndex = -1;
    match.warnedZombieX = null;
    match.warnedZombieBlocked = false;
    const interval = match.spawnInterval;
    /* JG-88: cadencia corta y centro compartido de la horda, inactivos.
    const moreInHorde = match.zombiesSpawned < match.zombiesPerWave &&
        (positions.length === 1 ? group.continues : match.zombiesSpawned % getHordeSize() !== 0);
    match.hordeX = moreInHorde ? (positions[0] + positions.at(-1)) / 2 : null;
    const memberInterval = match.currentWave < BOSS_WAVE ? EARLY_HORDE_MEMBER_INTERVAL : HORDE_MEMBER_INTERVAL;
    const interval = moreInHorde
        ? Math.min(memberInterval, Math.round(match.spawnInterval * 0.75)) : match.spawnInterval;
    */
    const nextInterval = isBossWave()
        ? match.zombiesPerWave > 1 ? BOSS_GROUP_ENTRY_INTERVAL_MS :
            Math.max(interval, BOSS_ENTRY_WARNING_MS)
        : interval;
    match.lastSpawn = time + nextInterval;
    match.entryWarningLead = isBossWave()
        ? Math.min(BOSS_ENTRY_WARNING_MS, nextInterval) : getEntryWarningLead(interval);
}

function getDescendingTraffic() {
    return ZDTrafficRules.descendingTraffic(zombies.children.entries, soldierPowerups,
        powerups.children.entries, spikeStrip, barricade, {
            zombiesSpeed: match.zombiesSpeed, gateSpeed: SOLDIER_POWERUP_SPEED,
            pickupSpeed: POWERUP_FALL_SPEED, spikeSpeed: SPIKE_SPEED,
            barricadeSpeed: BARRICADE_SPEED, wave: match.currentWave,
            tacticalFirstWave: TACTICAL_FIRST_WAVE
        });
}

function canEnterTraffic(entry, traffic = getDescendingTraffic()) {
    return ZDTrafficRules.canEnterTraffic(entry, traffic, TRAFFIC_GAP, GAME_HEIGHT);
}

function findTrafficLane(entry, preferredLane, strict = false) {
    if (preferredLane === match.closedLane)
        preferredLane += match.closedLane === 0 ? 1 : -1;
    const traffic = getDescendingTraffic();
    const reservedLane = getConcentratedZombieLane();
    for (let offset = 0; offset < (strict ? 1 : ZOMBIE_SPAWN_LANES); offset++) {
        const lane = (preferredLane + offset) % ZOMBIE_SPAWN_LANES;
        if (lane === reservedLane || (entryMarker?.visible &&
            lane === getCollisionLane(entryMarker.x))) continue;
        const x = getLaneCenter(lane);
        if (!closedLaneBlocks(x, entry.width) && !roadBlocksEntry({ ...entry, x }) &&
            canEnterTraffic({ ...entry, x }, traffic)) return x;
    }
    return null;
}

function getEntryWarningLead(interval) {
    if (isBossWave()) return BOSS_ENTRY_WARNING_MS;
    return Phaser.Math.Clamp(Math.round(interval / 2), MIN_ENTRY_WARNING_MS, ENTRY_WARNING_MS);
}

function updateEntities() {
    if (match.adrenalineUntil && simulationTime() >= match.adrenalineUntil) {
        match.adrenalineUntil = 0;
        powerupText.setText('');
    }
    updateSpikeStrip.call(this);
    if (match.gameOver) return;
    updateBarricade.call(this);
    if (match.gameOver) return;
    updateBarrel();
    const traffic = getTrafficShapes();
    // La copia permite destruir zombis sin alterar el recorrido.
    for (const zombie of [...zombies.children.entries]) {
        if (!zombie.active) continue;
        const slow = simulationTime() < (zombie.slowUntil || 0) ? zombie.slowFactor : 1;
        zombie.y = getQueuedY(zombie, match.zombiesSpeed * zombie.speedMultiplier * slow, traffic);
        if (zombie.poisonUntil && simulationTime() >= zombie.poisonNext) {
            damageZombie.call(this, zombie, match.bulletDamage * 0.1);
            zombie.poisonNext += 1000;
            if (!zombie.active) continue;
        }
        if (zombie.poisonUntil && simulationTime() >= zombie.poisonUntil) zombie.poisonUntil = 0;
        if (!zombie.poisonUntil && zombie.slowUntil && simulationTime() >= zombie.slowUntil)
            zombie.clearTint();
        if (zombie.type === 'boss') moveBoss.call(this, zombie);
        if (zombie.type === 'smart') moveSmartZombie(zombie);
        if (!zombie.seen && zombie.y + zombie.height / 2 >= 0 && zombie.y < GAME_HEIGHT) {
            zombie.seen = true;
            match.encounterExposure[zombie.type] = (match.encounterExposure[zombie.type] ?? 0) + 1;
        }
        if (zombie.healthBar) {
            zombie.healthBar.x = zombie.x;
            zombie.healthBar.y = zombie.y - zombie.height / 2 - 8;
        }
        if (zombie.cargoHeads?.active)
            zombie.cargoHeads.setPosition(zombie.x, zombie.y - zombie.height / 2);
        if (zombie.cargoWindowFrame?.active)
            zombie.cargoWindowFrame.setPosition(zombie.x, zombie.y);
        if (zombie.y > GAME_OVER_THRESHOLD) {
            if (zombie.type === 'boss' && match.zombiesPerWave === 1) match.zombiesSpawned--;
            const cargo = zombie.type === 'van' ? zombie.cargo : 1;
            removeZombie(zombie);
            for (let i = 0; i < cargo && !match.gameOver; i++) loseLife.call(this);
            if (match.gameOver) return;
        }
    }
    checkWaveComplete.call(this);
    
    // Actualizar power-ups normales
    [...powerups.children.entries].forEach(powerup => {
        if (powerup.active) {
            if (!powerup.tunnelReward)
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
    return ZDTrafficRules.getTrafficShapes(zombies.children.entries, soldierPowerups,
        powerups.children.entries, spikeStrip, barricade);
}

function getQueuedY(object, speed, traffic = getTrafficShapes()) {
    return ZDTrafficRules.getQueuedY(object, speed, traffic, match.currentWave,
        TACTICAL_FIRST_WAVE, GAME_WIDTH, TRAFFIC_GAP);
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

function spawnZombie(type = 'normal', laneX = GAME_WIDTH / 2, cargo = 0) {
    const { width, height, speed, bonusHealth } = ZOMBIE_TYPES[type];
    const laneWidth = GAME_WIDTH / ZOMBIE_SPAWN_LANES;
    const x = closedLaneBlocks(laneX, width)
        ? match.closedLane === 0 ? laneWidth + width / 2 : GAME_WIDTH - laneWidth - width / 2
        : laneX;
    const zombie = this.add.image(x, -height, 'zombie-' + type);
    if (!reducedMotion) {
        zombie.setAlpha(0.45);
        this.tweens.add({ targets: zombie, alpha: 1, duration: 220, ease: 'Sine.Out' });
    }
    this.physics.add.existing(zombie);

    zombie.health = (match.currentZombieHealth + bonusHealth) * (type === 'medic' ? 20 : 1);
    zombie.maxHealth = zombie.health;
    zombie.speedMultiplier = speed;
    zombie.type = type;
    if (type === 'smart') zombie.smartTieBreak = (match.encounterSeed ^
        Math.imul(match.zombiesSpawned + 1, 0x9e3779b9)) >>> 0;
    if (type === 'van') {
        zombie.cargo = cargo || 2;
        const heads = Array.from({ length: zombie.cargo }, (_, index) => {
            // El frontal está abajo: los primeros pasajeros van junto al parabrisas.
            // Cada cabeza sobresale por el costado de la carrocería.
            const side = index % 2 === 0 ? -1 : 1;
            return this.add.image(side * (width / 2 - 5), index < 2 ? 49 : 23,
                'zombie-van-head');
        });
        zombie.cargoHeads = this.add.container(x, zombie.y - height / 2, heads)
            .setDepth(6);
        zombie.cargoWindowFrame = this.add.image(x, zombie.y,
            'zombie-van-window-frame').setDepth(7);
    }
    if (type === 'boss') {
        const plan = match.zombiePlan[match.zombiesSpawned];
        zombie.bossIndex = match.zombiesSpawned;
        zombie.bossStyle = plan?.style ?? 'brute';
        if (zombie.bossStyle === 'generator') {
            zombie.speedMultiplier *= 0.55;
            zombie.nextSummonAt = simulationTime() + BOSS_SUMMON_INTERVAL_MS;
            zombie.summonLane = 0;
            zombie.summonRandomState = (match.encounterSeed ^
                Math.imul(match.currentWave, 0x9e3779b9) ^
                Math.imul(zombie.bossIndex + 1, 0x85ebca6b)) >>> 0 || 1;
        }
        zombie.bossShootsFire = match.currentWave >= 15 || zombie.bossStyle === 'spitter';
        zombie.patrolVelocity = (plan?.direction ?? 1) * BOSS_PATROL_SPEED *
            (1 + Math.max(0, Math.floor(match.currentWave / BOSS_WAVE) - 1) * 0.15) *
            (zombie.bossStyle === 'spitter' ? 0.65 : 1);
        zombie.patrolRandomState = (match.encounterSeed ^
            Math.imul(match.currentWave, 0x9e3779b9) ^
            Math.imul(zombie.bossIndex + 1, 0x85ebca6b)) >>> 0 || 1;
        zombie.patrolTurnAt = simulationTime() + 700 + Math.floor(bossPatrolRandom(zombie) * 900);
        zombie.patrolPace = 0.8 + bossPatrolRandom(zombie) * 0.4;
        zombie.nextShotAt = simulationTime() + BOSS_SHOT_INTERVAL_MS;
        zombie.health += (Math.floor(match.currentWave / BOSS_WAVE) - 1) * BOSS_HEALTH_PER_TIER;
        zombie.maxHealth = zombie.health;
        zombie.setTexture('zombie-boss-' + zombie.bossStyle);
    }
    zombie.healthBar = this.add.rectangle(x, zombie.y - height / 2 - 8, width - 4, 4, 0x65dbc6);

    zombies.add(zombie);
    match.zombiesInWave++;
}

function nextBossSummonType(boss) {
    let state = boss.summonRandomState;
    state ^= state << 13; state ^= state >>> 17; state ^= state << 5;
    boss.summonRandomState = state >>> 0;
    let roll = boss.summonRandomState / 0x100000000 * 100;
    for (const [type, weight] of [['normal', 45], ['fast', 30], ['tough', 17],
        ['van', 6], ['medic', 2]]) {
        roll -= weight;
        if (roll < 0) return type === 'medic' && boss.summonedMedic ? 'normal' : type;
    }
    return 'normal';
}

function updateBossSummons(time) {
    for (const boss of [...zombies.children.entries]) {
        if (!boss.active || boss.type !== 'boss' || boss.bossStyle !== 'generator' ||
            boss.y + boss.height / 2 <= 0 || boss.y >= GAME_HEIGHT ||
            time < boss.nextSummonAt) continue;
        const lane = boss.summonLane;
        const x = getLaneCenter(lane);
        if (closedLaneBlocks(x, ZOMBIE_TYPES.normal.width)) {
            boss.summonLane = lane === 0 ? ZOMBIE_SPAWN_LANES - 1 : 0;
            boss.nextSummonAt = time + BOSS_SUMMON_INTERVAL_MS;
            continue;
        }
        boss.pendingSummonType ??= nextBossSummonType(boss);
        if (!canSpawnZombieAt({ type: boss.pendingSummonType }, x)) {
            boss.nextSummonAt = time + TRAFFIC_RETRY_MS;
            continue;
        }
        spawnZombie.call(this, boss.pendingSummonType, x);
        const summoned = zombies.children.entries.at(-1);
        summoned.summoned = true;
        // Incluso médicos y furgonetas deben poder alcanzar y adelantar al generador.
        summoned.speedMultiplier = Math.max(summoned.speedMultiplier, 1.25);
        if (boss.pendingSummonType === 'medic') boss.summonedMedic = true;
        boss.pendingSummonType = null;
        boss.summonLane = lane === 0 ? ZOMBIE_SPAWN_LANES - 1 : 0;
        boss.nextSummonAt = time + BOSS_SUMMON_INTERVAL_MS;
    }
}

function moveSmartZombie(zombie) {
    if (zombie.y < 0 || zombie.y >= GAME_HEIGHT - 170) return;
    const width = zombie.width;
    const laneWidth = GAME_WIDTH / ZOMBIE_SPAWN_LANES;
    const soldiers = players.children.entries.filter(soldier => soldier.active);
    if (!soldiers.length) return;
    const candidates = Array.from({ length: ZOMBIE_SPAWN_LANES }, (_, lane) => ({
        lane, x: getLaneCenter(lane) })).filter(({ x }) => {
        if (closedLaneBlocks(x, width)) return false;
        const corridor = { x: (x + zombie.x) / 2, y: zombie.y,
            width: Math.abs(x - zombie.x) + width, height: zombie.height };
        return !roadBlocksSweep(corridor) &&
            !roadBlocksSweep({ ...corridor, y: zombie.y + 55 });
    });
    if (!candidates.length) return;
    // Los disparos siguen la X de cada soldado: incluso un carril vecino sigue
    // siendo peligroso si el jugador corrige la puntería mientras descendemos.
    const exposed = x => soldiers.reduce((sum, soldier) => {
        const distance = Math.abs(soldier.x - x) / laneWidth;
        return sum + 1 / (1 + distance * distance);
    }, 0);
    candidates.sort((a, b) => exposed(a.x) - exposed(b.x) ||
        Math.abs(b.x - zombie.x) - Math.abs(a.x - zombie.x) ||
        ((a.lane + zombie.smartTieBreak) % ZOMBIE_SPAWN_LANES) -
            ((b.lane + zombie.smartTieBreak) % ZOMBIE_SPAWN_LANES));
    const target = candidates[0].x;
    const delta = Math.sign(target - zombie.x) * Math.min(4.2, Math.abs(target - zombie.x));
    if (!delta || roadBlocksSweep({ x: zombie.x + delta / 2, y: zombie.y,
        width: width + Math.abs(delta), height: zombie.height })) return;
    zombie.x += delta;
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
    return ZDWavePlanner.pickPowerupType(roll, {
        POWERUP_DAMAGE_CHANCE, POWERUP_SPEED_CHANCE, PICKUP_TYPES
    });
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

function updateDecoy(time) {
    if (decoy && time >= decoy.expires && time >= match.decoyUntil) {
        decoy.shape?.destroy();
        decoy.label.destroy();
        decoy = null;
    }
    if (time >= match.decoyUntil) match.decoyLane = null;
}

// Cada entrada espera por separado: una puerta ocupada no retiene otros tipos.
function updateWaveObjects(time) {
    for (const event of match.waveObjects) {
        if (event.done || time < event.retryAt) continue;
        // JG-88: descartar señuelos de planes anteriores mientras las hordas estén inactivas.
        if (event.type === 'decoy') { event.done = true; event.cancelled = true; continue; }
        if (event.expires && time > event.expires) { event.done = true; event.cancelled = true; continue; }
        if (!ZDWavePlanner.isEventDue(event, match, time, TACTICAL_REWARD_DELAY_MS)) continue;
        let entered = false;
        if (event.type === 'supply') {
            // Carril fijo: esperar tráfico/terreno sin caducar ni volver a sortear.
            const entry = { x: getLaneCenter(event.lane), y: -POWERUP_SIZE,
                width: POWERUP_SIZE, height: POWERUP_SIZE, speed: POWERUP_FALL_SPEED, queues: true };
            const x = closedLaneBlocks(entry.x, entry.width)
                ? findTrafficLane(entry, event.lane) : entry.x;
            if (x !== null && !roadBlocksEntry({ ...entry, x }) &&
                canEnterTraffic({ ...entry, x }))
                entered = !!createPickup.call(this, x, entry.y, event.pickupType, true);
        } else if (event.type === 'gate' && !soldierPowerups.length) {
            spawnSoldierPowerup.call(this, event.lane, event.gateWidth);
            entered = soldierPowerups.length > 0;
        } else if (event.type === 'spikes' && !spikeStrip && !roadSection?.tunnelSpike) {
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
            if (!entered && !hasPickup(PICKUP_TYPES.MEDKIT)) {
                entered = spawnLanePickup.call(this, PICKUP_TYPES.MEDKIT, event.lane, true);
                match.medkitSpawnedThisWave = entered;
            }
        } else if (event.type === 'medic') {
            const x = getLaneCenter(event.lane);
            const kind = ZOMBIE_TYPES.medic;
            if (canEnterTraffic({ x, y: -kind.height, width: kind.width,
                height: kind.height, speed: match.zombiesSpeed * kind.speed, zombie: true },
            getDescendingTraffic()) && !closedLaneBlocks(x, kind.width)) {
                spawnZombie.call(this, 'medic', x);
                entered = true;
            }
        } else if (event.type === 'van') {
            const kind = ZOMBIE_TYPES.van;
            const entry = { y: -kind.height, width: kind.width, height: kind.height,
                speed: match.zombiesSpeed * kind.speed, queues: true, zombie: true };
            const x = findTrafficLane(entry, event.lane);
            if (x !== null && (!['tunnel', 'rail'].includes(roadSection?.kind) ||
                (x - kind.width / 2 >= roadSection.left && x + kind.width / 2 <= roadSection.right))) {
                spawnZombie.call(this, 'van', x, event.cargo);
                entered = true;
            }
        } else if (event.type === 'road') {
            if (!roadSection && (!event.tunnelSpikes || !spikeStrip)) {
                event.roadKind ??= ROAD_SECTION_KINDS[Math.floor(encounterRandom() * ROAD_SECTION_KINDS.length)];
                const lane = Math.min(2, event.lane);
                const unit = GAME_WIDTH / ZOMBIE_SPAWN_LANES;
                const section = { kind: event.roadKind, left: lane * unit,
                    right: (lane + (isRoadGap(event.roadKind) ? 1 : 3)) * unit,
                    y: -ROAD_SECTION_HEIGHT / 2, height: ROAD_SECTION_HEIGHT };
                if (event.tunnelSpikes) {
                    const spikeLane = lane + event.tunnelSpikes.laneOffset;
                    section.tunnelSpike = { shape: {
                        x: getLaneCenter(spikeLane),
                        y: section.y + event.tunnelSpikes.offsetY,
                        width: event.tunnelSpikes.columns * ROAD_DAMAGE_CELL_WIDTH,
                        height: event.tunnelSpikes.rows * SPIKE_HEIGHT
                    } };
                }
                if (!getDescendingTraffic().some(other => roadBlocksEntry(other, section)))
                    entered = spawnRoadSection.call(this, event.roadKind, lane, 3,
                        event.tunnelSpikes, event.tunnelReward);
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
                    : event.type === 'van' ? zombies.children.entries.at(-1)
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
        else if (!shape && event.type === 'van') shape = zombies.children.entries.find(z => z.type === 'van');
        else if (!shape && event.type === 'decoy') shape = decoy?.shape;
        else if (!shape && event.type === 'scout') shape = scout;
        if (event.entity && (shape.active === false || shape.y - shape.height / 2 > GAME_HEIGHT)) {
            event.cancelled = true;
            continue;
        }
        if (!shape || shape.active === false || shape.y + shape.height / 2 < 0 || shape.y > GAME_HEIGHT) continue;
        event.seen = true;
        ZDWavePlanner.recordEncounterSeen(match, event);
    }
}

function spawnPowerup(x, y, type) {
    const entry = { y, width: POWERUP_SIZE, height: POWERUP_SIZE, speed: POWERUP_FALL_SPEED, queues: true };
    const lane = getCollisionLane(x);
    if (closedLaneBlocks(x, POWERUP_SIZE) || lane === getConcentratedZombieLane())
        x = findTrafficLane(entry, lane);
    if (x === null || roadBlocksEntry({ ...entry, x }) || !canEnterTraffic({ ...entry, x })) return false;
    type ??= pickPowerupType();
    return createPickup.call(this, x, y, type);
}

function createPickup(x, y, type, sealed = false) {
    if (closedLaneBlocks(x, POWERUP_SIZE)) {
        x = findTrafficLane({ y, width: POWERUP_SIZE, height: POWERUP_SIZE,
            speed: POWERUP_FALL_SPEED, queues: true }, getCollisionLane(x));
        if (x === null) return false;
    }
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
