// Adaptador Phaser: usa el estado compartido de la escena.

function setupControls() {
    cursors = this.input.keyboard.createCursorKeys();
    const onSpace = event => {
        if (match.gameOver) {
            if (event?.target?.closest?.('#records, #records-form')) return;
            if (!window.zroadRecords?.restart?.()) this.scene.restart();
        }
        else if (!match.gameStarted) startGame.call(this);
    };
    const onEnter = () => {
        if (!match.gameStarted && !match.gameOver) startGame.call(this);
    };
    const onEscape = event => {
        if (!event?.repeat) togglePause.call(this);
    };
    const onRewardOne = () => match.turretPlacementPending ? finishTurretChoice.call(this, 0)
        : chooseBossReward.call(this, match.bossRewardOptions[0]);
    const onRewardTwo = () => match.turretPlacementPending ? finishTurretChoice.call(this, 1)
        : chooseBossReward.call(this, match.bossRewardOptions[1]);
    const onTurretLane = lane => () => {
        if (match.turretPlacementPending) finishTurretChoice.call(this, lane);
    };
    const remainingLanes = [2, 3, 4].map(onTurretLane);
    this.input.keyboard.on('keydown-ESC', onEscape);
    this.input.keyboard.on('keydown-ONE', onRewardOne);
    this.input.keyboard.on('keydown-TWO', onRewardTwo);
    this.input.keyboard.on('keydown-NUMPAD_ONE', onRewardOne);
    this.input.keyboard.on('keydown-NUMPAD_TWO', onRewardTwo);
    for (let lane = 2; lane < ZOMBIE_SPAWN_LANES; lane++)
        this.input.keyboard.on('keydown-' + ['THREE', 'FOUR', 'FIVE'][lane - 2], remainingLanes[lane - 2]);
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
    const onFormationKey = (direction, event) => {
        if (event?.repeat || !match.gameStarted || match.gameOver ||
            match.pausedAt !== null || match.bossRewardPending) return;
        if (match.formationKeyDirection === direction) return;
        match.formationKeyDirection = direction;
        match.formationNextRepeatAt = simulationTime() + FORMATION_KEY_HOLD_DELAY_MS;
        changeFormationStep.call(this, direction);
    };
    const onFormationUp = event => onFormationKey(1, event);
    const onFormationDown = event => onFormationKey(-1, event);
    const releaseFormationKey = direction => {
        if (match.formationKeyDirection !== direction) return;
        match.formationKeyDirection = 0;
        match.formationNextRepeatAt = null;
    };
    const onFormationUpRelease = () => releaseFormationKey(1);
    const onFormationDownRelease = () => releaseFormationKey(-1);
    this.input.keyboard.on('keydown-UP', onFormationUp);
    this.input.keyboard.on('keydown-DOWN', onFormationDown);
    this.input.keyboard.on('keyup-UP', onFormationUpRelease);
    this.input.keyboard.on('keyup-DOWN', onFormationDownRelease);

    // Arrastre relativo: tocar en un punto no teletransporta la formación.
    const onPointerDown = pointer => {
        if (!match.gameStarted || match.gameOver || match.pausedAt !== null || match.bossRewardPending ||
            (pointer.button ?? 0) !== 0 || match.dragPointerId !== null) return;
        match.dragPointerId = pointer.id;
        match.dragDirection = 0;
        if (!match.keyboardVelocity) match.edgeHoldStartedAt = null;
        match.dragFresh = true;
        match.dragLastX = pointer.x;
        match.dragStartX = pointer.x;
        match.dragStartY = Number.isFinite(pointer.y) ? pointer.y : null;
        match.dragVerticalHandled = false;
        match.dragHorizontalLocked = false;
    };
    const onPointerMove = pointer => {
        if (!match.gameStarted || match.gameOver || match.pausedAt !== null || match.bossRewardPending || !pointer.isDown || pointer.id !== match.dragPointerId) return;
        if (match.dragStartY !== null && Number.isFinite(pointer.y) && !match.dragVerticalHandled) {
            const dx = pointer.x - match.dragStartX;
            const dy = pointer.y - match.dragStartY;
            const swipe = ZDInputRules.classifySwipe(dx, dy, match.dragHorizontalLocked,
                FORMATION_SWIPE_THRESHOLD, FORMATION_SWIPE_DIRECTION_RATIO);
            if (swipe.direction) {
                match.dragVerticalHandled = true;
                match.dragDirection = 0;
                match.edgeHoldStartedAt = null;
            } else if (swipe.horizontal)
                match.dragHorizontalLocked = true;
        }
        if (match.dragVerticalHandled && Number.isFinite(pointer.y)) {
            const distance = pointer.y - match.dragStartY;
            const direction = distance < 0 ? 1 : -1;
            const steps = Math.min(MAX_SOLDIERS,
                Math.floor(Math.abs(distance) / FORMATION_SWIPE_THRESHOLD));
            for (let i = 0; i < steps; i++) {
                match.dragStartY -= direction * FORMATION_SWIPE_THRESHOLD;
                changeFormationStep.call(this, direction);
            }
        }
        const delta = pointer.x - match.dragLastX;
        if (delta && !match.dragVerticalHandled) {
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
        match.dragStartY = null;
        match.dragVerticalHandled = false;
        match.dragHorizontalLocked = false;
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
        onPointerMove({ id: match.dragPointerId, isDown: true, x: game.scale.transformX(touch.pageX),
            y: game.scale.transformY?.(touch.pageY) });
    };
    const onTouchFinish = event => {
        if (draggedTouch(event)) onPointerUp({ id: match.dragPointerId });
    };
    const onWindowBlur = () => {
        onPointerUp({ id: match.dragPointerId });
        match.formationKeyDirection = 0;
        match.formationNextRepeatAt = null;
    };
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
        this.input.keyboard.off('keydown-ONE', onRewardOne);
        this.input.keyboard.off('keydown-TWO', onRewardTwo);
        this.input.keyboard.off('keydown-NUMPAD_ONE', onRewardOne);
        this.input.keyboard.off('keydown-NUMPAD_TWO', onRewardTwo);
        for (let lane = 2; lane < ZOMBIE_SPAWN_LANES; lane++)
            this.input.keyboard.off('keydown-' + ['THREE', 'FOUR', 'FIVE'][lane - 2], remainingLanes[lane - 2]);
        this.input.keyboard.off('keydown-UP', onFormationUp);
        this.input.keyboard.off('keydown-DOWN', onFormationDown);
        this.input.keyboard.off('keyup-UP', onFormationUpRelease);
        this.input.keyboard.off('keyup-DOWN', onFormationDownRelease);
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

function togglePause() {
    if (!match.gameStarted || match.gameOver || match.bossRewardPending) return;

    if (match.pausedAt === null) {
        match.pausedAt = simulationTime();
        match.dragPointerId = null;
        match.dragDirection = 0;
        match.dragStartY = null;
        match.dragVerticalHandled = false;
        match.dragHorizontalLocked = false;
        match.edgeHoldStartedAt = null;
        match.formationKeyDirection = 0;
        match.formationNextRepeatAt = null;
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
    repeatHeldFormation.call(this);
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

function repeatHeldFormation() {
    if (!match.formationKeyDirection || match.formationNextRepeatAt === null ||
        simulationTime() < match.formationNextRepeatAt) return;
    changeFormationStep.call(this, match.formationKeyDirection);
    match.formationNextRepeatAt = simulationTime() + FORMATION_KEY_REPEAT_MS;
}

function changeFormationStep(direction) {
    const soldiers = players.children.entries;
    if (!soldiers.length || !match.gameStarted || match.gameOver || match.pausedAt !== null) return false;
    const step = match.edgeFormationStep + direction;
    if (step < 0) return false;
    const before = getFormationRows(soldiers.length, match.edgeFormationStep);
    const after = getFormationRows(soldiers.length, step);
    if (before.length === after.length && before.every((count, row) => count === after[row])) return false;

    const { left, right } = getFormationBounds(soldiers);
    const slots = getFormationSlots(soldiers.length, (left + right) / 2, match.formationEdge, step);
    const frontY = slots[0].y;
    const rear = direction > 0 && slots.find(({ x, y }, index) =>
        y > frontY && (x !== soldiers[index].x || y !== soldiers[index].y));
    if (!applyFormationSlots(soldiers, slots)) return false;
    if (rear) showFormationHint.call(this, rear, slots);
    match.edgeFormationStep = step;
    match.edgeEntryStep = step; // Un cambio voluntario pasa a ser la nueva formación de base.
    match.edgeOpeningStep = 0;
    match.edgeHoldStartedAt = null;
    if (!step) match.formationEdge = 0;
    match.edgeFormationCenter = step ? (getFormationBounds(soldiers).left +
        getFormationBounds(soldiers).right) / 2 : null;
    return true;
}

function moveSoldiers(deltaX, freshAttempt = false, allowHold = false) {
    if (deltaX === 0) return;
    const soldiers = players.children.entries;
    if (!soldiers.length) return;
    if (!match.formationKeyDirection && !match.dragVerticalHandled &&
        match.edgeFormationStep > match.edgeEntryStep &&
        Math.sign(deltaX) === -match.formationEdge) {
        unfoldFormationAtEdge(soldiers, freshAttempt, allowHold);
        return;
    }
    match.edgeOpeningStep = 0;
    const clampedDelta = ZDFormationRules.movementDelta(soldiers, deltaX, GAME_WIDTH,
        PLAYER_WIDTH, getRoadBounds);
    if (clampedDelta !== 0) {
        if (formationHint?.active) formationHint.destroy();
        for (const soldier of soldiers) {
            soldier.x += clampedDelta;
            if (!reducedMotion) soldier.setAlpha(0.85);
        }
        applyRoadContact.call(this, clampedDelta);
        if (!match.gameOver) applySpikeContact.call(this, clampedDelta);
        if (!match.gameOver) applyTunnelSpikeContact.call(this, clampedDelta);
        if (!match.gameOver) applyBarricadeContact.call(this, clampedDelta);
        if (!match.gameOver) collectTouchedGate.call(this, clampedDelta);
    }
    if (!match.gameOver) repositionFormationAtEdge.call(this, Math.sign(deltaX), freshAttempt, allowHold);
}

function repositionFormationAtEdge(direction, freshAttempt, allowHold, holdMs) {
    const soldiers = players.children.entries;
    if (!soldiers.length) return;
    const { left, right } = getFormationBounds(soldiers);
    const atEdge = ZDFormationRules.edgeDirection(soldiers, direction, getRoadBounds);
    const center = (left + right) / 2;
    if (!match.formationKeyDirection && !match.dragVerticalHandled &&
        match.formationEdge === -direction) expandFormationAwayFromEdge(soldiers, center, direction);
    if (match.formationKeyDirection || match.dragVerticalHandled) {
        match.edgeHoldStartedAt = null;
        return;
    }
    if (!atEdge) {
        match.edgeHoldStartedAt = null;
        return;
    }

    if (atEdge !== match.formationEdge) {
        match.formationEdge = atEdge;
        match.edgeEntryStep = match.edgeFormationStep;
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
    const step = Math.max(match.edgeEntryStep, match.edgeFormationStep - 1);
    const slots = getFormationSlots(soldiers.length, 0, match.formationEdge, step);
    if (!applyFormationSlots(soldiers, slots)) return;
    match.edgeFormationStep = step;
    match.edgeOpeningStep++;
    match.edgeHoldStartedAt = allowHold ? simulationTime() : null;
    if (step <= match.edgeEntryStep) {
        match.formationEdge = 0;
        match.edgeFormationCenter = null;
        match.edgeOpeningStep = 0;
    }
}

function expandFormationAwayFromEdge(soldiers, center, direction, openingDistance = SOLDIER_SPACING) {
    const spacing = SOLDIER_SPACING;
    while (match.edgeFormationStep > match.edgeEntryStep &&
        (center - match.edgeFormationCenter) * direction >= openingDistance - 1e-6) {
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
    if (match.edgeFormationStep <= match.edgeEntryStep) {
        match.formationEdge = 0;
        match.edgeFormationCenter = null;
    }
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
    const { label, explanation } = ZDGameLabels.motion(motionMode, reducedMotion);
    motionText.setText(label);
    if (menuMotionText) {
        menuMotionText.setText(label + '\n' + explanation);
    }
}
