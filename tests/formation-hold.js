// Escenario JG-49 con el perfil compacto empleado en JG-44.
function compareFormationHold(scene) {
    const gamePace = repositionFormationAtEdge;
    const current = caseId === 'JG-55';
    function fixed(direction, fresh, hold) {
        gamePace.call(this, direction, fresh, hold, 350);
    }
    function progressive(direction, fresh, hold) {
        const interval = Math.max(150, 350 - 50 * Math.max(0, match.edgeFormationStep - 1));
        gamePace.call(this, direction, fresh, hold, interval);
    }
    function tick() {
        match.simulationTick++;
        handlePlayersMovement.call(scene);
    }
    function measure(count, side, input, obstacle) {
        match.simulationTick = 0;
        match.numSoldiers = count;
        updateSoldiersFormation.call(scene);
        const key = side < 0 ? cursors.left : cursors.right;
        const pointer = { id: 1, x: side < 0 ? GAME_WIDTH : 0, isDown: true };
        if (input === 'teclado') key.isDown = true;
        else {
            scene.input.emit('pointerdown', pointer);
            pointer.x += side * GAME_WIDTH;
            scene.input.emit('pointermove', pointer);
        }
        try {
            for (let i = 0; i < 120 && !match.edgeFormationStep; i++) tick();
            assert(match.edgeFormationStep === 1, 'Debe comenzar por la primera etapa.');
            const start = simulationTime();
            const soldiers = players.children.entries;
            if (obstacle) {
                const slots = getFormationSlots(count, match.edgeFormationCenter, side, 2);
                const i = slots.findIndex((slot, index) => slot.y !== soldiers[index].y);
                const x = (slots[i].x + soldiers[i].x) / 2;
                const y = (slots[i].y + soldiers[i].y) / 2;
                const shape = scene.add.rectangle(x, y, 2, 2);
                const before = soldiers.map(s => [s.x, s.y]);
                if (obstacle === 'puerta') soldierPowerups.push({ circle: shape });
                if (obstacle === 'pinchos') spikeStrip = { shape };
                if (obstacle === 'barricada') barricade = { shape };
                try {
                    for (let i = 0; i < 30; i++) tick();
                    assert(match.edgeFormationStep === 1 && soldiers.every((s, i) =>
                        s.x === before[i][0] && s.y === before[i][1]), 'Falló el bloqueo por ' + obstacle);
                } finally {
                    if (obstacle === 'puerta') soldierPowerups.pop();
                    spikeStrip = barricade = null;
                    shape.destroy();
                }
                tick();
                assert(match.edgeFormationStep === 2, 'Debe reanudarse tras retirar ' + obstacle);
                return;
            }
            const stages = count === 16 ? 5 : 4;
            let last = start;
            for (let step = 2; step <= stages; step++) {
                for (let i = 0; i < 30 && match.edgeFormationStep < step; i++) tick();
                let interval = 350;
                if (repositionFormationAtEdge === progressive) interval = Math.max(150, 350 - (step - 2) * 50);
                if (repositionFormationAtEdge === gamePace) interval = [250, 175, 100, 75][step - 2];
                const elapsed = simulationTime() - last;
                assert(match.edgeFormationStep === step && elapsed >= interval - 0.001 &&
                    elapsed <= interval + SIMULATION_STEP_MS + 0.001, 'Intervalo incorrecto en etapa ' + step);
                const rows = [...new Set(soldiers.map(s => s.y))].sort((a, b) => a - b)
                    .map(y => soldiers.filter(s => s.y === y).length);
                assert(rows.join() === getFormationRows(count, step).join(), 'Reparto incorrecto en etapa ' + step);
                last = simulationTime();
            }
            return Math.round(last - start);
        } finally {
            key.isDown = false;
            scene.input.emit('pointerup', pointer);
            tick();
        }
    }
    const report = [];
    clearSoldierPowerups();
    const initialTick = match.simulationTick;
    try {
        for (const count of [16, 18]) {
            for (const side of [-1, 1]) {
                for (const input of ['teclado', 'arrastre']) {
                    repositionFormationAtEdge = current ? progressive : fixed;
                    const baseline = measure(count, side, input);
                    repositionFormationAtEdge = current ? gamePace : progressive;
                    const shorter = measure(count, side, input);
                    assert(shorter < baseline, 'El ritmo decreciente debe terminar antes.');
                    for (const obstacle of ['puerta', 'pinchos', 'barricada']) measure(count, side, input, obstacle);
                    report.push(count + ' · ' + (side < 0 ? 'izquierda' : 'derecha') + ' · ' + input +
                        ' · ' + baseline + ' → ' + shorter + ' ms');
                }
            }
        }
    } finally {
        repositionFormationAtEdge = gamePace;
        match.simulationTick = initialTick;
    }
    const options = new URLSearchParams(location.search);
    const variable = current || options.get('pace') === 'progressive';
    if (!current) repositionFormationAtEdge = variable ? progressive : fixed;
    match.numSoldiers = options.get('count') === '18' ? 18 : 16;
    for (const s of players.children.entries) s.x = GAME_WIDTH / 2;
    updateSoldiersFormation.call(scene);
    match.lastSpawn = Infinity;
    scoutEnteredThisWave = true;
    return report.join('\n') + '\nPrueba manual con ' + match.numSoldiers + ' soldados y espera ' +
        (variable ? 'decreciente' : 'fija') + '. Mantén la flecha o el arrastre contra el borde. ' +
        'Comprueba si distingues cada cambio de fila y repite en el borde opuesto.';
}
