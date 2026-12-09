// Adaptador Phaser: usa el estado compartido de la escena.

// Los tramos no usan cuerpos físicos; el mecanismo del puente recibe balas.
function spawnRoadSection(kind, lane = 1, lanes = 3, tunnelSpikes = null, tunnelReward = null) {
    if (roadSection || !ROAD_SECTION_KINDS.includes(kind)) return false;
    const laneWidth = GAME_WIDTH / ZOMBIE_SPAWN_LANES;
    lane = Phaser.Math.Clamp(lane, 0, ZOMBIE_SPAWN_LANES - (isRoadGap(kind) ? 1 : lanes));
    // La barandilla protege un único corte lateral; enfrente queda el borde original.
    if (kind === 'rail') lane = lane < 1 ? 0 : ZOMBIE_SPAWN_LANES - lanes;
    const bridgeMaxHealth = kind === 'bridge' ? BRIDGE_HEALTH + match.bridgesSpawned : 0;
    roadSection = { kind, bridgeHealth: bridgeMaxHealth, bridgeMaxHealth,
        bridgeState: kind === 'bridge' ? 'folded' : null, bridgeClosesAt: 0, left: lane * laneWidth,
        right: (lane + (isRoadGap(kind) ? 1 : lanes)) * laneWidth,
        y: -ROAD_SECTION_HEIGHT / 2, previousY: -ROAD_SECTION_HEIGHT / 2,
        height: ROAD_SECTION_HEIGHT,
        art: this.add.graphics().setDepth(-8),
        marker: this.add.text(GAME_WIDTH / 2, 202, kind === 'cut' ? 'ROAD GAP ↓' : 'NARROW ROAD ↓', {
            fontSize: '14px', fill: '#fff2cf', backgroundColor: '#6a3630', padding: { x: 5, y: 3 }
        }).setOrigin(0.5).setDepth(6) };
    if (kind === 'tunnel' && tunnelSpikes) {
        const { laneOffset, columns, rows, offsetY } = tunnelSpikes;
        const spikeLane = lane + laneOffset;
        const width = columns * ROAD_DAMAGE_CELL_WIDTH;
        if (Number.isInteger(laneOffset) && laneOffset >= 0 && laneOffset < lanes &&
            SPIKE_WIDTHS.includes(width) && Number.isInteger(rows) && rows >= 1 &&
            rows <= ROAD_DAMAGE_MAX_ROWS && [-50, 0, 50].includes(offsetY) &&
            !closedLaneBlocks(getLaneCenter(spikeLane), width)) {
            roadSection.tunnelSpike = { lane: spikeLane, offsetY, shape: {
                x: getLaneCenter(spikeLane), y: roadSection.y + offsetY,
                width, height: rows * SPIKE_HEIGHT
            }, hadLoss: false };
        } else {
            clearRoadSection();
            return false;
        }
    }
    if (kind === 'tunnel' && tunnelReward) {
        const { lane: rewardLane, offsetY, spikeOffsetY } = tunnelReward;
        const rewardX = getLaneCenter(rewardLane);
        const spikeWidth = 30;
        const spikeInset = 33;
        if (![lane - 1, lane + lanes].includes(rewardLane) ||
            rewardLane < 0 || rewardLane >= ZOMBIE_SPAWN_LANES ||
            offsetY !== ROAD_SECTION_HEIGHT / 2 + 55 ||
            spikeOffsetY !== ROAD_SECTION_HEIGHT / 2 + 100 ||
            closedLaneBlocks(rewardX, POWERUP_SIZE) ||
            [-1, 1].some(side => closedLaneBlocks(rewardX + side * spikeInset, spikeWidth)) ||
            !createPickup.call(this, rewardX,
                roadSection.y + offsetY, PICKUP_TYPES.DAMAGE)) {
            clearRoadSection();
            return false;
        }
        const pickup = powerups.children.entries.at(-1);
        pickup.tunnelReward = true;
        roadSection.tunnelReward = { pickup, offsetY };
        roadSection.rewardSpikes = [-1, 1].map(side => ({
            shape: { x: rewardX + side * spikeInset,
                y: roadSection.y + spikeOffsetY,
                width: spikeWidth, height: SPIKE_HEIGHT },
            offsetY: spikeOffsetY, hadLoss: false
        }));
    }
    if (kind === 'bridge') match.bridgesSpawned++;
    drawRoadSection();
    return true;
}

function clearRoadSection(preserveFormation = false) {
    if (!roadSection) return;
    if (roadSection.tunnelReward?.pickup.active)
        roadSection.tunnelReward.pickup.destroy();
    roadSection.art.destroy();
    roadSection.marker.destroy();
    roadSection = null;
    if (match && !preserveFormation) {
        match.formationEdge = 0;
        match.edgeHoldStartedAt = null;
        match.edgeFormationStep = 0;
        match.edgeOpeningStep = 0;
        match.edgeFormationCenter = null;
    }
}

function isRoadGap(kind) {
    return ZDRoadRules.isRoadGap(kind);
}

function getBridgeTarget() {
    if (roadSection?.kind !== 'bridge' || roadSection.bridgeState === 'closed' ||
        (roadSection.bridgeState === 'open' && simulationTime() >= roadSection.bridgeClosesAt)) return null;
    if (roadSection.bridgeState === 'open') return {
        x: roadSection.right - BRIDGE_RENEW_TARGET_WIDTH / 2 - 3,
        y: roadSection.y - roadSection.height / 2 + BRIDGE_TARGET_HEIGHT / 2,
        width: BRIDGE_RENEW_TARGET_WIDTH, height: BRIDGE_TARGET_HEIGHT
    };
    return { x: (roadSection.left + roadSection.right) / 2,
        y: roadSection.y + roadSection.height / 2,
        width: roadSection.right - roadSection.left, height: BRIDGE_TARGET_HEIGHT };
}

function hitBridge(bullet) {
    if (roadSection.bridgeState === 'folded')
        roadSection.bridgeHealth = Math.max(0, roadSection.bridgeHealth - bullet.damage);
    bullet.destroy();
    if (!roadSection.bridgeHealth && roadSection.bridgeState !== 'closed') {
        const time = simulationTime();
        if (roadSection.bridgeState === 'folded') {
            roadSection.bridgeState = 'open';
            roadSection.bridgeClosesAt = time + BRIDGE_OPEN_MS;
        } else {
            roadSection.bridgeClosesAt = Math.min(roadSection.bridgeClosesAt + BRIDGE_HIT_EXTENSION_MS,
                time + BRIDGE_OPEN_MS);
        }
    }
    drawRoadSection();
}

function roadOverlaps(y, height) {
    return ZDRoadRules.roadOverlaps(roadSection, y, height);
}

function closedLaneBlocks(x, width) {
    return ZDRoadRules.closedLaneBlocks(x, width, match.closedLane, GAME_WIDTH, ZOMBIE_SPAWN_LANES);
}

function getRoadBounds(y, height) {
    return ZDRoadRules.getRoadBounds(y, height, roadSection, match.closedLane,
        GAME_WIDTH, ZOMBIE_SPAWN_LANES);
}

function roadBlocksSweep(swept) {
    return ZDRoadRules.roadBlocksSweep(swept, roadSection, match.closedLane,
        GAME_WIDTH, ZOMBIE_SPAWN_LANES);
}

function roadBlocksEntry(entry, section = roadSection) {
    if (ZDRoadRules.roadBlocksEntry(entry, section, GAME_WIDTH, GAME_HEIGHT,
        SOLDIER_POWERUP_SPEED)) return true;
    return [section?.tunnelSpike?.shape,
        ...(section?.rewardSpikes ?? []).map(spike => spike.shape)]
        .filter(Boolean).some(spike => ZDRoadRules.roadBlocksEntry(entry, {
            kind: 'cut', left: spike.x - spike.width / 2, right: spike.x + spike.width / 2,
            y: spike.y, height: spike.height
        }, GAME_WIDTH, GAME_HEIGHT, SOLDIER_POWERUP_SPEED));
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
    const soldiersBefore = players.children.entries.length;
    if (roadSection.bridgeState === 'open' && time >= roadSection.bridgeClosesAt)
        roadSection.bridgeState = 'closed';
    roadSection.previousY = roadSection.y;
    roadSection.y += SOLDIER_POWERUP_SPEED;
    if (roadSection.tunnelSpike)
        roadSection.tunnelSpike.shape.y = roadSection.y + roadSection.tunnelSpike.offsetY;
    for (const spike of roadSection.rewardSpikes ?? [])
        spike.shape.y = roadSection.y + spike.offsetY;
    if (roadSection.tunnelReward?.pickup.active)
        roadSection.tunnelReward.pickup.y = roadSection.y + roadSection.tunnelReward.offsetY;
    drawRoadSection();
    applyRoadContact.call(this);
    if (!match.gameOver) applyTunnelSpikeContact.call(this);
    if (!match.gameOver && roadSection.y - roadSection.height / 2 > GAME_HEIGHT) {
            // Al terminar un estrechamiento no se abre la formación por sí sola.
            const keepFormation = ['tunnel', 'bridge', 'rail'].includes(roadSection.kind) &&
            soldiersBefore === players.children.entries.length;
        clearRoadSection(keepFormation);
        if (!keepFormation) updateSoldiersFormation.call(this);
    }
}

function applyTunnelSpikeContact(movement = 0) {
    if (roadSection?.tunnelSpike)
        applyObstacleContact.call(this, roadSection.tunnelSpike, 'spikeLosses', movement);
    for (const spike of roadSection?.rewardSpikes ?? []) {
        if (match.gameOver) break;
        applyObstacleContact.call(this, spike, 'spikeLosses', movement);
    }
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
    return ZDCollisionRules.sweepsObstacle(object, fromX, toX, shape);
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
        awardObstacleScore.call(this, kind);
        // La recompensa nace donde estaba el coche, sin sortear ni ocupar otra entrada.
        if (kind === 'car') createPickup.call(this, x, y, PICKUP_TYPES.PIERCING);
    }
}

function awardObstacleScore(kind) {
    const points = OBSTACLE_SCORE[kind];
    if (!points) return;
    match.score += points;
    updateScoreDisplay();
    showUpgradeText.call(this, '+' + points + ' ' + kind.toUpperCase());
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
    awardObstacleScore.call(this, 'barrel');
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

function activateClosedLane(lane) {
    match.closedLane = lane;
    updateSoldiersFormation.call(this);
    const safeX = width => lane === 0 ? GAME_WIDTH / ZOMBIE_SPAWN_LANES + width / 2
        : GAME_WIDTH - GAME_WIDTH / ZOMBIE_SPAWN_LANES - width / 2;
    for (const entity of [...zombies.children.entries, ...powerups.children.entries]) {
        if (!entity.active || !closedLaneBlocks(entity.x, entity.width)) continue;
        entity.body.reset(safeX(entity.width), entity.y);
    }
    const activeBosses = zombies.children.entries.filter(entity => entity.active && entity.type === 'boss')
        .sort((a, b) => a.bossIndex - b.bossIndex);
    if (activeBosses.length) {
        const bounds = getRoadBounds(activeBosses[0].y, activeBosses[0].height);
        const spacing = activeBosses[0].width + TRAFFIC_GAP + 8;
        const middle = (bounds.left + bounds.right) / 2;
        const generator = activeBosses.find(boss => boss.bossStyle === 'generator');
        if (generator) {
            generator.x = GAME_WIDTH / 2;
            const placed = [generator];
            for (const boss of activeBosses.filter(other => other !== generator)) {
                const candidates = [generator.x - spacing, generator.x + spacing];
                const valid = candidates.filter(x =>
                    x - boss.width / 2 >= bounds.left && x + boss.width / 2 <= bounds.right &&
                    placed.every(other => Math.abs(x - other.x) >=
                        (boss.width + other.width) / 2 + TRAFFIC_GAP));
                if (valid.length) boss.x = valid.sort((a, b) =>
                    Math.abs(a - boss.x) - Math.abs(b - boss.x))[0];
                placed.push(boss);
            }
        } else activeBosses.forEach((boss, index) => {
            boss.x = Phaser.Math.Clamp(middle + (index - (activeBosses.length - 1) / 2) * spacing,
                bounds.left + boss.width / 2, bounds.right - boss.width / 2);
        });
    }
    for (const gate of soldierPowerups) {
        if (!closedLaneBlocks(gate.circle.x, gate.circle.width)) continue;
        gate.circle.x = safeX(gate.circle.width);
        gate.frame.x = gate.text.x = gate.circle.x;
    }
    const laneWidth = GAME_WIDTH / ZOMBIE_SPAWN_LANES;
    const boundary = lane === 0 ? laneWidth : GAME_WIDTH - laneWidth;
    match.closedLaneShape?.destroy();
    match.closedLaneLabel?.destroy();
    const rail = this.add.graphics().setDepth(4);
    rail.fillStyle(0x9d694b, 0.45).fillRect(lane === 0 ? 0 : boundary,
        0, laneWidth, GAME_HEIGHT);
    rail.lineStyle(5, 0xadb9b9).lineBetween(boundary, 0, boundary, GAME_HEIGHT);
    for (let y = 0; y < GAME_HEIGHT; y += 28)
        rail.fillStyle(0x59686c).fillRect(boundary - 7, y, 14, 5);
    match.closedLaneShape = rail;
    match.closedLaneLabel = this.add.text(getLaneCenter(lane), 240,
        lane === 0 ? 'GUARDARRAÍL >' : '< GUARDARRAÍL', {
            fontSize: '13px', fill: '#fff2cf', backgroundColor: '#603d32'
        }).setOrigin(0.5).setDepth(6);
}
