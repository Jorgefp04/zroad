// Adaptador Phaser: usa el estado compartido de la escena.

function createUI() {
    const summaryOffset = Math.max(0, (GAME_HEIGHT - 700) / 2);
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

    
    gameOverText = this.add.text(GAME_WIDTH / 2, 78 + summaryOffset, 'GAME OVER', {
        fontSize: '48px', fill: '#ff0000', fontStyle: 'bold'
    }).setOrigin(0.5).setDepth(50).setVisible(false);
    
    finalBestScoreText = this.add.text(GAME_WIDTH / 2, 166 + summaryOffset, '', {
        fontSize: '20px', fill: '#ffff00'
    }).setOrigin(0.5).setDepth(50).setVisible(false);
    recordDifferenceText = this.add.text(GAME_WIDTH / 2, 193 + summaryOffset, '', {
        fontSize: '16px', fill: '#e5f2f5'
    }).setOrigin(0.5).setDepth(50).setVisible(false);
    finalStatsText = this.add.text(GAME_WIDTH / 2, 238 + summaryOffset, '', {
        fontSize: '14px', fill: '#b9e2e7'
    }).setOrigin(0.5).setDepth(50).setVisible(false);
    restartText = this.add.text(GAME_WIDTH / 2, 639 + Math.max(0, (GAME_HEIGHT - 700) / 2), 'SPACE: RESTART', {
        fontSize: '20px', fill: '#ffffff', backgroundColor: '#253e50', padding: { x: 16, y: 12 }
    }).setOrigin(0.5).setDepth(50).setVisible(false).setInteractive({ useHandCursor: true });
    restartText.on('pointerdown', () => {
        if (match.gameOver && !window.zroadRecords?.restart?.()) this.scene.restart();
    });

    rankingFinalView = createRankingView.call(this, 'finished');
    updateStatsDisplay();
}

function createRankingView(mode) {
    const menu = mode === 'menu';
    const depth = menu ? 0 : 50;
    const offset = menu ? 0 : Math.max(0, (GAME_HEIGHT - 700) / 2);
    const titleY = (menu ? 36 : 300) + offset;
    const firstRowY = (menu ? 68 : 332) + offset;
    const title = this.add.text(GAME_WIDTH / 2, titleY, 'TOP 5 MUNDIAL', {
        fontSize: '18px', fill: '#81f0da', fontStyle: 'bold'
    }).setOrigin(0.5).setDepth(depth);
    const rows = Array.from({ length: 5 }, (_, index) => {
        const y = firstRowY + index * 24;
        return {
            name: this.add.text(75, y, '', { fontSize: '15px', fill: '#e5f2f5' }).setDepth(depth),
            score: this.add.text(GAME_WIDTH - 75, y, '', { fontSize: '15px', fill: '#ffe087' })
                .setOrigin(1, 0).setDepth(depth)
        };
    });
    const status = this.add.text(GAME_WIDTH / 2, (menu ? 190 : 465) + offset, '', {
        fontSize: '13px', fill: '#b9e2e7', align: 'center', wordWrap: { width: GAME_WIDTH - 72 }
    }).setOrigin(0.5, 0).setDepth(depth);
    const retry = this.add.text(GAME_WIDTH / 2, (menu ? 227 : 502) + offset, 'RETRY RANKING', {
        fontSize: '16px', fill: '#ffffff', backgroundColor: '#253e50',
        padding: { x: 14, y: 10 }
    }).setOrigin(0.5).setDepth(depth).setInteractive({ useHandCursor: true }).setVisible(false);
    retry.on('pointerdown', () => window.zroadRecords?.refresh?.());
    const objects = [title, ...rows.flatMap(row => [row.name, row.score]), status, retry];
    if (!menu) objects.forEach(object => object.setVisible(false));
    return { title, rows, status, retry, objects };
}

function renderRanking(state) {
    if (state.mode !== 'menu') rankingMenuView?.objects.forEach(object => object.setVisible(false));
    if (state.mode !== 'finished') rankingFinalView?.objects.forEach(object => object.setVisible(false));
    const view = state.mode === 'menu' ? rankingMenuView :
        state.mode === 'finished' ? rankingFinalView : null;
    if (!view?.title.active) return;
    view.title.setVisible(true);
    for (const [index, row] of view.rows.entries()) {
        const record = state.records[index];
        const { name, score } = ZDGameLabels.rankingRow(record, index);
        row.name.setText(name).setVisible(!!name);
        row.score.setText(score).setVisible(!!record);
    }
    view.status.setText(state.status).setVisible(!!state.status);
    view.retry.setVisible(!!state.retry);
}

function showWorldRecords(mode, score, restart, summary) {
    if (typeof window === 'undefined') return false;
    if (window.zroadRecords) {
        if (mode === 'menu') window.zroadRecords.showMenu();
        else if (mode === 'finished') window.zroadRecords.showGameOver(score, restart, summary);
        else window.zroadRecords.hide();
        return mode === 'finished';
    }
    // Si no carga el script del ranking, el final de partida sigue mostrando
    // una explicación visible en vez de dejar el panel oculto sin aviso.
    const panel = document.getElementById('records');
    if (!panel) return false;
    panel.hidden = mode === 'playing';
    panel.dataset.mode = mode;
    if (mode !== 'playing') {
        document.getElementById('records-status').textContent =
            'No se ha cargado el ranking. Comprueba /src/records.js';
    }
    return false;
}

function createStartMenu() {
    const offset = Math.max(0, (GAME_HEIGHT - 700) / 2);
    const background = this.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2,
        GAME_WIDTH, GAME_HEIGHT, 0x0c1620).setAlpha(0.9);
    background.y -= offset;
    const title = this.add.text(GAME_WIDTH / 2, 279, 'ZOMBIE DEFENSE', {
        fontSize: '34px', fill: '#81f0da', fontStyle: 'bold'
    }).setOrigin(0.5);
    const instructions = this.add.text(GAME_WIDTH / 2, 340,
        'Move: arrows / drag\nShoot: automatic  ·  3 lives', {
            fontSize: '18px', fill: '#ffffff', align: 'center', lineSpacing: 6
        }).setOrigin(0.5);
    const record = this.add.text(GAME_WIDTH / 2, 394, 'Best: ' + bestScore, {
        fontSize: '20px', fill: '#ffff00'
    }).setOrigin(0.5);
    const modeTitle = this.add.text(GAME_WIDTH / 2, 426, 'CHOOSE MODE', {
        fontSize: '17px', fill: '#81f0da', fontStyle: 'bold'
    }).setOrigin(0.5);
    const startButton = this.add.text(GAME_WIDTH / 2, 473, 'START · NORMAL  (ENTER / SPACE)', {
        fontSize: '18px', fill: '#ffff00', backgroundColor: '#253e50', align: 'center',
        fixedWidth: 322, fixedHeight: 48, padding: { x: 8, y: 11 }
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    startButton.on('pointerdown', () => startGame.call(this));
    const storyMode = this.add.text(GAME_WIDTH / 2, 527, 'STORY · COMING LATER', {
        fontSize: '17px', fill: '#b9c9cc', backgroundColor: '#1b2a34', align: 'center',
        fixedWidth: 322, fixedHeight: 44, padding: { x: 8, y: 10 }
    }).setOrigin(0.5);
    menuMotionText = this.add.text(GAME_WIDTH / 2, 595, '', {
        fontSize: '16px', fill: '#e5f2f5', align: 'center', lineSpacing: 3,
        backgroundColor: '#253e50', padding: { x: 8, y: 6 }
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    menuMotionText.on('pointerdown', toggleReducedMotion);
    updateMotionDisplay();
    menuVolumeText = this.add.text(GAME_WIDTH / 2, 661, '', {
        fontSize: '16px', fill: '#e5f2f5', backgroundColor: '#253e50', padding: { x: 8, y: 6 }
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    menuVolumeText.on('pointerdown', cycleEffectVolume);
    updateVolumeDisplay();
    rankingMenuView = createRankingView.call(this, 'menu');
    menuOverlay = this.add.container(0, offset, [
        background, title, instructions, record, modeTitle, startButton, storyMode,
        menuMotionText, menuVolumeText,
        ...rankingMenuView.objects
    ]);
    menuOverlay.setDepth(100);
    const unsubscribe = window.zroadRecords?.subscribe?.(state => renderRanking(state));
    rankingUnsubscribe = typeof unsubscribe === 'function' ? unsubscribe : null;
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
        if (rankingUnsubscribe !== unsubscribe) return;
        unsubscribe?.();
        rankingUnsubscribe = null;
    });
    showWorldRecords('menu');
    if (!window.zroadRecords?.subscribe) renderRanking({ mode: 'menu', records: [],
        status: 'Ranking no disponible', retry: false });
}

function createBossRewardOverlay(options) {
    const offset = Math.max(0, (GAME_HEIGHT - 700) / 2);
    const backdrop = this.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2,
        GAME_WIDTH, GAME_HEIGHT, 0x09131d).setAlpha(0.9).setInteractive();
    backdrop.y -= offset;
    backdrop.on('pointerdown', (_pointer, _x, _y, event) => event?.stopPropagation());
    const panel = this.add.rectangle(GAME_WIDTH / 2, 350, 400, 280, 0x233d48)
        .setStrokeStyle(3, 0x8be4c8);
    const title = this.add.text(GAME_WIDTH / 2, 271, 'BOSS DEFEATED', {
        fontSize: '27px', fill: '#eaffd8', fontStyle: 'bold'
    }).setOrigin(0.5);
    const prompt = this.add.text(GAME_WIDTH / 2, 321, 'Choose one permanent upgrade', {
        fontSize: '17px', fill: '#d3ebed'
    }).setOrigin(0.5);
    const option = (x, label, type) => this.add.text(x, 395, label, {
        fontSize: '17px', fill: '#ffffff', backgroundColor: '#236259',
        align: 'center', fixedWidth: 170, fixedHeight: 72,
        padding: { x: 8, y: 11 }
    }).setOrigin(0.5).setInteractive({ useHandCursor: true })
        .on('pointerdown', (_pointer, _x, _y, event) => {
            event?.stopPropagation();
            chooseBossReward.call(this, type);
        });
    const left = option(GAME_WIDTH / 2 - 95, BOSS_REWARDS[options[0]].label, options[0]);
    const right = option(GAME_WIDTH / 2 + 95, BOSS_REWARDS[options[1]].label, options[1]);
    return this.add.container(0, offset, [backdrop, panel, title, prompt, left, right]).setDepth(200);
}

function showTurretLaneChoice() {
    const title = bossRewardOverlay.list[3];
    title.setText('Elige carril para colocar la torreta');
    for (const choice of bossRewardOverlay.list.slice(-2)) choice.setVisible(false);
    for (let lane = 0; lane < ZOMBIE_SPAWN_LANES; lane++) {
        const available = canPlaceTurret(lane);
        const button = this.add.text(getLaneCenter(lane), 390, String(lane + 1), {
            fontSize: '22px', fill: available ? '#fff' : '#899a9b',
            backgroundColor: available ? '#236259' : '#384448',
            padding: { x: 13, y: 11 }
        }).setOrigin(0.5).setInteractive({ useHandCursor: available });
        if (available) button.on('pointerdown', (_pointer, _x, _y, event) => {
            event?.stopPropagation();
            finishTurretChoice.call(this, lane);
        });
        bossRewardOverlay.add(button);
    }
}

function showGameOverSummary(difference, newRecord) {
    const offset = Math.max(0, (GAME_HEIGHT - 700) / 2);
    pauseButton.setVisible(false);
    entryMarker.setVisible(false);
    medkitMarker.setVisible(false);
    if (formationHint?.active) formationHint.destroy();
    gameOverText.setVisible(true);
    restartText.setVisible(true);
    recordProgressText.setVisible(false);
    scoreText.setPosition(GAME_WIDTH / 2, 132 + offset).setOrigin(0.5).setDepth(50)
        .setText('Final Score: ' + match.score);
    finalBestScoreText.setText((newRecord ? 'NEW BEST: ' : 'Best: ') + bestScore).setVisible(true);
    finalStatsText.setText(ZDGameLabels.finalStats(match)).setVisible(true);
    recordDifferenceText.setText(ZDGameLabels.recordDifference(difference)).setVisible(true);
    showWorldRecords('finished', match.score, () => this.scene.restart(), {
        wave: match.currentWave,
        bestText: finalBestScoreText.text,
        statsText: finalStatsText.text,
        differenceText: recordDifferenceText.text
    });
    if (!window.zroadRecords?.subscribe) renderRanking({ mode: 'finished', records: [],
        status: 'Ranking no disponible', retry: false });
}

function updateSoldierCountDisplay() {
    if (match.numSoldiers < match.previousSoldiers && match.bossUpgrades.adrenaline &&
        simulationTime() >= match.adrenalineReadyAt) {
        match.adrenalineUntil = simulationTime() + 3000;
        match.adrenalineReadyAt = simulationTime() + 6000;
        powerupText?.setText('ADRENALINA +50%');
    }
    match.previousSoldiers = match.numSoldiers;
    soldiersText.setText('Soldiers: ' + match.numSoldiers + ' / ' + match.soldierLimit);
    soldierPowerups.forEach(updateGateDisplay);
}

function updateGateDisplay(gate) {
    const value = gate.value > 0 ? '+' + gate.value : String(gate.value);
    const remaining = getSoldierCountAfterGate(gate);
    const change = remaining - match.numSoldiers;
    const effective = change > 0 ? '+' + change : String(change);
    const effect = change === 0 ? 'NO CHANGE' : 'GET ' + effective;
    gate.text.setText(value + '\n' + effect);
    const color = gate.value < 0 ? 0x8d2d43 : gate.value === 0 ? 0x625130 : 0x145b54;
    gate.circle.setFillStyle(remaining === 0 ? 0x761d35 : change === 0 ? 0x435261 : color)
        .setStrokeStyle(2, remaining === 0 ? 0xff718a : change === 0 ? 0xb8c7d1 : 0xffdfb4);
}

function updateScoreDisplay() {
    scoreText.setText('Score: ' + match.score);
    recordProgressText.setText(ZDGameLabels.scoreProgress(match.score, bestScore));
}

function updateStatsDisplay() {
    statsText.setText(ZDGameLabels.stats(match));
}
