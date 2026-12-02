// Adaptador Phaser: usa el estado compartido de la escena.

function createPlayers() {
    players = this.physics.add.group();
    updateSoldiersFormation.call(this);
}

function getFormationBounds(soldiers) {
    return ZDFormationRules.getFormationBounds(soldiers, PLAYER_WIDTH);
}

function getFormationRows(count, step) {
    return ZDFormationRules.getFormationRows(count, step, SOLDIERS_PER_ROW);
}

function getFormationSlots(count, center, edge = 0, step = 0) {
    return ZDFormationRules.getFormationSlots(count, center, edge, step, {
        perRow: SOLDIERS_PER_ROW, spacing: SOLDIER_SPACING, playerWidth: PLAYER_WIDTH,
        playerHeight: PLAYER_HEIGHT, gameHeight: GAME_HEIGHT,
        singleRowBottom: SINGLE_ROW_BOTTOM_MARGIN, multiRowBottom: MULTI_ROW_BOTTOM_MARGIN,
        compactRowGap: COMPACT_ROW_GAP, rowGap: SOLDIER_ROW_GAP,
        maxRows: MAX_SOLDIER_ROWS
    }, getRoadBounds);
}

function updateSoldiersFormation() {
    match.numSoldiers = Phaser.Math.Clamp(match.numSoldiers, 0, match.soldierLimit);
    const oldSoldiers = [...players.children.entries];
    const previousStep = match.edgeFormationStep;
    const previousEdge = match.formationEdge;
    const previousEntryStep = match.edgeEntryStep;
    let center = GAME_WIDTH / 2;
    if (oldSoldiers.length) {
        const { left, right } = getFormationBounds(oldSoldiers);
        center = (left + right) / 2;
    }
    match.formationEdge = previousEdge;
    match.edgeFormationStep = previousStep;
    match.edgeEntryStep = Math.min(previousEntryStep, previousStep);
    match.edgeOpeningStep = 0;
    match.edgeFormationCenter = null;
    match.edgeHoldStartedAt = null;
    while (match.edgeFormationStep > 0 &&
        JSON.stringify(getFormationRows(match.numSoldiers, match.edgeFormationStep)) ===
        JSON.stringify(getFormationRows(match.numSoldiers, match.edgeFormationStep - 1)))
        match.edgeFormationStep--;
    match.edgeEntryStep = Math.min(match.edgeEntryStep, match.edgeFormationStep);
    if (!match.edgeFormationStep) match.formationEdge = 0;
    for (const soldier of oldSoldiers.slice(match.numSoldiers)) soldier.destroy();

    let slots = getFormationSlots(match.numSoldiers, center, match.formationEdge, match.edgeFormationStep);
    if (roadSection && slots.some(slot => roadBlocksSweep({ ...slot,
        width: PLAYER_WIDTH, height: PLAYER_HEIGHT }))) {
        const candidates = Array.from({ length: GAME_WIDTH + 1 }, (_, x) => x)
            .sort((a, b) => Math.abs(a - center) - Math.abs(b - center));
        for (const candidate of candidates) {
            const alternative = getFormationSlots(match.numSoldiers, candidate,
                match.formationEdge, match.edgeFormationStep);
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
    if (match.edgeFormationStep) {
        const bounds = getFormationBounds(players.children.entries);
        match.edgeFormationCenter = (bounds.left + bounds.right) / 2;
    }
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
