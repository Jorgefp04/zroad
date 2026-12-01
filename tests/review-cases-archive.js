Object.assign(cases, {
    'JG-34'(scene) {
        return cases.playEarlyGateReview(scene, 76);
    },
    async playEarlyGateReview(scene, delay) {
        game.loop.sleep();
        const replay = document.getElementById('replay');
        replay.hidden = false;
        replay.onclick = () => location.reload();
        result.scrollIntoView({ block: 'start' });
        match.lastSpawn = Infinity;
        const gate = soldierPowerups[0];
        const initial = gate.value;
        assert(initial < 0, 'La puerta debe empezar en negativo.');
        const render = () => game.step(performance.now(), 0);
        const playTicks = async (count, status) => {
            for (let i = 0; i < count && gate.circle.active; i++) {
                update.call(scene, 0, SIMULATION_STEP_MS);
                if (i % 4 === 0 || !gate.circle.active) {
                    result.textContent = status + ' · Puerta ' + gate.value + ' · Soldados ' + match.numSoldiers;
                    render();
                    await new Promise(resolve => setTimeout(resolve, 64));
                }
            }
        };
        const startAway = gate.circle.x < GAME_WIDTH / 2 ? GAME_WIDTH - 80 : 80;
        moveSoldiers.call(scene, startAway - players.children.entries[0].x);
        if (delay) await playTicks(delay, 'JG-34 · Esperando fuera del carril');
        assert(gate.value === initial && !match.rapidFireActive, 'Debe empezar a apuntar tarde con cadencia normal.');
        moveSoldiers.call(scene, gate.circle.x - players.children.entries[0].x);
        await playTicks(320, 'JG-34 · Disparando con cadencia normal');
        assert(!gate.circle.active && gate.value >= 1 && match.numSoldiers === gate.value + 1 && !match.gameOver,
            'Al cruzarla un soldado debe conseguir +1. Resultado de la puerta: ' + gate.value);
        render();
        return 'Puerta ' + initial + ' a +' + gate.value + ' tras ' +
            (delay * SIMULATION_STEP_MS / 1000).toFixed(2) + ' s fuera del carril. Soldados: ' + match.numSoldiers;
    },
    'JG-35'(scene) {
        advanceWave.call(scene);
        advanceWave.call(scene);
        const due = match.waveObjects.find(event => event.type === 'medkit').due;
        updateWaveObjects.call(scene, due);
        assert(!hasPickup(PICKUP_TYPES.MEDKIT), 'Con tres vidas no debe aparecer botiquín.');
        loseLife.call(scene);
        updateWaveObjects.call(scene, due + TRAFFIC_RETRY_MS);
        const medkit = powerups.children.entries.find(p => p.powerupType === PICKUP_TYPES.MEDKIT);
        assert(medkit?.texture.key === 'powerup-' + PICKUP_TYPES.MEDKIT, 'Debe aparecer un botiquín con su gráfico.');
        const soldier = players.children.entries[0];
        medkit.body.reset(soldier.x, soldier.y);
        scene.physics.world.singleStep();
        assert(!medkit.active && !medkitMarker.visible && match.lives === 3 && livesText.text === 'Lives: 3',
            'Al recogerlo recupera una sola vida y oculta su aviso.');
        loseLife.call(scene);
        updateWaveObjects.call(scene, due + 2 * TRAFFIC_RETRY_MS);
        assert(!hasPickup(PICKUP_TYPES.MEDKIT), 'Solo debe ofrecerse un botiquín por oleada.');
        triggerGameOver.call(scene);
        restoreLife.call(scene);
        assert(match.lives === 2 && finalStatsText.text.includes('Lives lost: 2  |  Recovered: 1'),
            'El fin de partida no debe recuperar vidas y el resumen debe distinguir pérdidas y recuperaciones.');
    },
    async 'PO-15'(scene) {
        const keyboard = scene.input.keyboard;
        const press = (repeat = false) => keyboard.emit('keydown-R', { repeat });
        press();
        assert(motionMode === 'reduced' && motionText.text.endsWith('[R]'), 'R debe cambiar el modo y figurar en el control.');
        press(true);
        assert(motionMode === 'reduced', 'Mantener R no debe repetir el cambio.');
        press();
        assert(motionMode === 'full', 'La segunda pulsación debe elegir modo completo.');
        triggerGameOver.call(scene);
        keyboard.emit('keydown-SPACE');
        await waitFor(() => menuOverlay && !match.gameOver, 'La escena no reinició.');
        press();
        assert(motionMode === 'system' && keyboard.listenerCount('keydown-R') === 1,
            'Tras reiniciar, R debe volver a sistema una sola vez.');
    },
    'HORDAS'(scene) {
        match.currentWave = 8;
        const positions = [];
        for (let i = 0; i < 5; i++) {
            handleZombieSpawning.call(scene, match.lastSpawn + 1);
            const zombie = zombies.children.entries.at(-1);
            positions.push(zombie.x);
            if (i < 4) assert(zombie.type === 'fast' && zombie.width === 28,
                'La horda debe reunir cuatro zombis rapidos con la nueva anchura.');
            removeZombie(zombie);
        }
        assert(positions.slice(0, 4).every(x => x === positions[0]) && positions[4] !== positions[0],
            'Los cuatro primeros deben compartir carril.');

        clearSoldierPowerups();
        match.currentWave = 3;
        match.zombiesSpawned = 0;
        const lane = getLaneCenter(0);
        match.hordeX = lane;
        spawnZombie.call(scene, 'tough', lane);
        const slow = zombies.children.entries[0];
        slow.y = 100;
        handleZombieSpawning.call(scene, match.lastSpawn + 1);
        assert(match.zombiesSpawned === 0, 'Un zombi rapido debe esperar si alcanzaria al lento.');
        slow.y = 575;
        handleZombieSpawning.call(scene, match.lastSpawn + 1);
        assert(match.zombiesSpawned === 1 && zombies.children.entries.at(-1).x === slow.x,
            'Debe retomar la entrada por el mismo carril cuando haya espacio.');
    },
    'BARRICADAS'(scene) {
        match.currentWave = 4;
        spawnBarricade.call(scene);
        const barrier = barricade;
        assert(barrier && barrier.label.text === 'HP 9', 'La primera barricada debe mostrar su resistencia.');
        const shot = addBullet(scene, barrier.shape.x, barrier.shape.y);
        shot.damage = 2;
        handleBulletCollisions.call(scene);
        assert(!shot.active && barrier.label.text === 'HP 7', 'El disparo debe reducir su resistencia.');
        const last = addBullet(scene, barrier.shape.x, barrier.shape.y);
        last.damage = 7;
        handleBulletCollisions.call(scene);
        assert(!barricade && !barrier.shape.active && !barrier.label.active, 'La barricada debe romperse al llegar a cero.');

        spawnBarricade.call(scene);
        const soldier = players.children.entries[0];
        barricade.shape.setPosition(soldier.x, soldier.y);
        applyBarricadeContact.call(scene);
        assert(match.gameOver && match.barricadeLosses === 1 && match.lives === STARTING_LIVES,
            'Perder el ultimo soldado por una barricada debe terminar la partida sin descontar vidas.');
    },
    'JG-20'(scene) {
        advanceWave.call(scene);
        const lane = getNextZombieX();
        assert(entryMarker.visible && entryMarker.x === lane, 'Debe anunciarse el carril correcto.');
        togglePause.call(scene);
        update.call(scene, 1000, 1000);
        assert(entryMarker.visible && match.zombiesSpawned === 0, 'La pausa debe congelar el aviso.');
        togglePause.call(scene);
        for (let tick = 0; tick < 40 && match.zombiesSpawned === 0; tick++) {
            update.call(scene, 0, SIMULATION_STEP_MS);
        }
        const enemy = zombies.children.entries[0];
        assert(!entryMarker.visible && enemy?.x === lane, 'El zombi debe aparecer en el carril anunciado.');
    },
    'JG-21'(scene) {
        match.numSoldiers = 4;
        updateSoldiersFormation.call(scene);
        const group = [...players.children.entries];
        group[3].nextShotAt = 700;
        const rows = () => {
            const frontY = Math.min(...group.map(soldier => soldier.y));
            return group.filter(soldier => soldier.y === frontY).length;
        };

        cursors.left.isDown = true;
        for (let tick = 0; tick < 100; tick++) handlePlayersMovement.call(scene);
        assert(rows() === 3 && group[3].x === group[0].x,
            'Al llegar al borde izquierdo debe quedar 3-1, alineado a la izquierda.');
        handlePlayersMovement.call(scene);
        assert(rows() === 3, 'Un solo paso sin que transcurra tiempo debe conservar 3-1.');
        cursors.left.isDown = false;
        handlePlayersMovement.call(scene);
        cursors.left.isDown = true;
        handlePlayersMovement.call(scene);
        assert(rows() === 2, 'Una segunda pulsacion debe pasar a 2-2.');
        cursors.left.isDown = false;
        moveSoldiers.call(scene, 60);
        assert(rows() === 4 && match.formationEdge === 0, 'Al alejarse del borde debe volver a 4-0.');

        const drag = (event, x) => scene.input.emit(event, { id: 1, x, isDown: event !== 'pointerup' });
        drag('pointerdown', 0);
        drag('pointermove', 1000);
        assert(rows() === 3 && group[3].x === group[2].x, 'El borde derecho debe tener su disposicion espejo.');
        drag('pointerup', 1000);
        drag('pointerdown', 0);
        drag('pointermove', 10);
        assert(rows() === 2 && group[3].nextShotAt === 700 &&
            group.every((soldier, index) => soldier === players.children.entries[index]),
            'El segundo arrastre debe conservar los mismos soldados y su cadencia.');
    },
    'JG-22'(scene) {
        match.currentWave = 20;
        match.spawnInterval = MIN_SPAWN_INTERVAL;
        handleZombieSpawning.call(scene, 1);
        const due = match.lastSpawn;
        assert(match.entryWarningLead === 250 && getEntryWarningLead(800) === 400 &&
            getEntryWarningLead(2000) === 550, 'El tiempo de aviso debe adaptarse a la cadencia.');
        updateEntryWarning(due - match.entryWarningLead - 1);
        assert(!entryMarker.visible, 'El aviso debe apagarse entre entradas.');
        updateEntryWarning(due - match.entryWarningLead);
        spawnSpikeStrip.call(scene);
        assert(entryMarker.visible && entryMarker.x === getNextZombieX() &&
            entryMarker.text === 'ZOMBIES' && spikeStrip.marker.text !== entryMarker.text,
            'El aviso de zombis debe identificar su carril y distinguirse de los pinchos.');
        togglePause.call(scene);
        update.call(scene, 2000, 2000);
        assert(entryMarker.visible && match.lastSpawn === due, 'La pausa debe conservar el aviso.');
        togglePause.call(scene);
        updateEntryWarning(due);
        assert(!entryMarker.visible, 'El aviso debe desaparecer a la hora de entrada.');
    },
    'PO-13'() {
        setSystemMotion(true);
        assert(reducedMotion && motionText.text === 'Motion: system (reduced) [R]', 'Debe seguir la preferencia del sistema.');
        motionText.emit('pointerdown');
        motionText.emit('pointerdown');
        setSystemMotion(false);
        setSystemMotion(true);
        assert(!reducedMotion && motionText.text === 'Motion: full [R]', 'La eleccion manual debe prevalecer.');
    },
    'PO-14'() {
        motionText.emit('pointerdown');
        assert(reducedMotion && motionText.text === 'Motion: reduced [R]', 'Debe poder elegir movimiento reducido.');
        motionText.emit('pointerdown');
        setSystemMotion(true);
        assert(!reducedMotion && motionText.text === 'Motion: full [R]', 'Debe conservar la preferencia manual.');
        motionText.emit('pointerdown');
        assert(reducedMotion && motionText.text === 'Motion: system (reduced) [R]', 'Sistema debe aplicar su valor actual.');
        setSystemMotion(false);
        assert(!reducedMotion && motionText.text === 'Motion: system (full) [R]', 'Sistema debe seguir los cambios posteriores.');
    },
    'JG-24'(scene) {
        if (!reducedMotion) toggleReducedMotion();
        match.currentWave = BOSS_WAVE - 1;
        spawnSpikeStrip.call(scene);
        advanceWave.call(scene);
        assert(entryMarker.visible && entryMarker.text === 'BOSS INCOMING' &&
            entryMarker.style.backgroundColor === '#5b3d16', 'El jefe debe mostrar texto y color propios.');
        assert(spikeStrip?.marker.text && spikeStrip.marker.text !== entryMarker.text,
            'El aviso del jefe debe distinguirse de los pinchos.');
        togglePause.call(scene);
        update.call(scene, 2000, 2000);
        assert(entryMarker.visible && entryMarker.text === 'BOSS INCOMING', 'La pausa debe conservar el aviso.');
        togglePause.call(scene);
        // El salto manual de oleada consume la espera pendiente del jefe.
        match.lastSpawn = simulationTime();
        advanceWave.call(scene);
        assert(entryMarker.visible && entryMarker.text === 'ZOMBIES', 'La oleada normal debe recuperar su aviso.');
    },
    'JG-25'(scene) {
        match.numSoldiers = 4;
        match.lastSpawn = Infinity;
        updateSoldiersFormation.call(scene);
        const group = [...players.children.entries];
        const frontCount = () => group.filter(s => s.y === Math.min(...group.map(member => member.y))).length;
        const tick = () => update.call(scene, 0, SIMULATION_STEP_MS);

        for (const [outward, inward] of [[cursors.left, cursors.right], [cursors.right, cursors.left]]) {
            outward.isDown = true;
            for (let i = 0; !match.formationEdge && i < 200; i++) tick();
            assert(frontCount() === 3, 'Al llegar al borde la formación debe quedar en 3-1.');
            for (let i = 0; i < Math.ceil(EDGE_HOLD_MS / SIMULATION_STEP_MS) + 2; i++) tick();
            assert(outward.isDown && frontCount() === 2, 'Mantener la misma flecha debe pasar a 2-2.');
            for (let i = 0; i < 40; i++) tick();
            assert(frontCount() === 2, 'La formación debe quedarse en 2-2 mientras se mantiene la tecla.');
            outward.isDown = false;
            inward.isDown = true;
            for (let i = 0; i < 20; i++) tick();
            assert(frontCount() === 4 && !match.formationEdge, 'Al alejarse del borde debe volver a una fila.');
            inward.isDown = false;
            tick();
        }
        assert(group.every((soldier, index) => soldier === players.children.entries[index]),
            'La recolocación debe conservar los mismos soldados.');
    },
    'AR-04'(scene) {
        const edge = GAME_WIDTH / ZOMBIE_SPAWN_LANES;
        const first = addZombie(scene, edge + 3, 240);
        const second = addZombie(scene, edge - 4, 240);
        const gate = soldierPowerups[0];
        gate.circle.setPosition(edge - 2, 240);
        const value = gate.value;
        for (let i = 0; i < 8; i++) {
            addZombie(scene, 450, 10);
            addBullet(scene, 450, 600);
        }
        const shot = addBullet(scene, edge - 2, 240);
        handleBulletCollisions.call(scene);
        assert(!shot.active && !first.active && second.active && second.health === 1 && gate.value === value,
            'Debe impactar una vez al primer zombi aunque el objetivo cruce un carril y haya una puerta.');
    },
    'AR-02'(scene) {
        activateRapidFire.call(scene);
        const start = match.simulationTick;
        update.call(scene, 0, 1000 / 30);
        assert(match.simulationTick === start + 2, 'Un fotograma a 30 Hz debe ejecutar dos pasos.');
        togglePause.call(scene);
        update.call(scene, 2000, 2000);
        assert(match.simulationTick === start + 2 && match.rapidFireActive, 'La pausa debe congelar ambos relojes.');
        togglePause.call(scene);
        update.call(scene, 2016, SIMULATION_STEP_MS);
        assert(match.simulationTick === start + 3, 'Reanudar debe ejecutar un solo paso.');
    },
    'AR-03'(scene) {
        const original = players.children.entries[0];
        original.nextShotAt = 700;
        match.numSoldiers = 16;
        updateSoldiersFormation.call(scene);
        const rear = players.children.entries[8];
        assert(rear.nextShotAt === 0, 'Un refuerzo debe partir de un plazo propio.');
        rear.nextShotAt = 900;
        match.currentWave = 3;
        spawnSpikeStrip.call(scene);
        spikeStrip.shape.setPosition(original.x, original.y);
        applySpikeContact.call(scene);
        assert(!original.active && rear.active && rear.nextShotAt === 900,
            'Una baja en la fila delantera no debe cambiar los plazos de la trasera.');
    },
    'JG-18'(scene) {
        match.currentWave = 3;
        spawnSpikeStrip.call(scene);
        const { marker, shape } = spikeStrip;
        assert(marker.visible && marker.x === shape.x && shape.y + shape.height / 2 < 0, 'El aviso debe preceder la franja.');
        togglePause.call(scene);
        const y = shape.y;
        update.call(scene, 1000, 1000);
        assert(shape.y === y && marker.visible, 'El aviso debe respetar la pausa.');
        togglePause.call(scene);
        shape.y = -shape.height / 2;
        updateSpikeStrip.call(scene);
        assert(!marker.visible, 'La marca debe retirarse al aparecer la franja.');
    },
    'JG-19'() {
        const gate = soldierPowerups[0];
        gate.value = 1;
        match.numSoldiers = MAX_SOLDIERS;
        updateSoldierCountDisplay();
        assert(gate.text.text.endsWith('NO CHANGE') && gate.circle.fillColor === 0x435261,
            'Una puerta sin cambio debe tener etiqueta y color propios.');
        match.numSoldiers--;
        updateSoldierCountDisplay();
        assert(gate.text.text.endsWith('GET +1') && gate.circle.fillColor !== 0x435261,
            'La vista previa debe volver a mostrar el refuerzo disponible.');
    },
    'PO-10'(scene) {
        match.currentWave = 3;
        spawnSpikeStrip.call(scene);
        const soldier = players.children.entries[0];
        spikeStrip.shape.setPosition(soldier.x, soldier.y);
        loseLife.call(scene);
        applySpikeContact.call(scene);
        assert(finalStatsText.text === 'Wave: 3  |  Lives lost: 1  |  Recovered: 0\nSpike losses: 1',
            'El resumen debe distinguir los tipos de perdida.');
    },
    'PO-11'(scene) {
        if (!reducedMotion) toggleReducedMotion();
        const soldier = players.children.entries[0];
        const x = soldier.x;
        moveSoldiers.call(scene, 10);
        assert(soldier.x === x + 10 && soldier.alpha === 1, 'El modo reducido debe conservar el movimiento jugable.');
        loseLife.call(scene);
        assert(match.lives === STARTING_LIVES - 1, 'La perdida de vida debe conservarse.');
        togglePause.call(scene);
        assert(match.pausedAt !== null, 'La pausa debe seguir funcionando.');
    },
    'JG-16'(scene) {
        for (const count of [1, 8, 9, 16, 10, 2]) {
            match.numSoldiers = count;
            updateSoldiersFormation.call(scene);
            for (const movement of [-1000, 1000]) {
                moveSoldiers.call(scene, movement);
                const allies = players.children.entries;
                const left = Math.min(...allies.map(s => s.x - s.width / 2));
                const right = Math.max(...allies.map(s => s.x + s.width / 2));
                assert(left >= 0 && right <= GAME_WIDTH && right - left <= GAME_WIDTH / 3,
                    'La formacion debe caber en un tercio entre ambos bordes.');
            }
        }
    },
    'PO-09'(scene) {
        const key = scene.input.keyboard;
        const muted = match.soundEnabled;
        const soldier = players.children.entries[0];
        const startX = soldier.x;
        cursors.right.isDown = true;
        key.emit('keydown-V', { repeat: false });
        key.emit('keydown-V', { repeat: true });
        handlePlayersMovement.call(scene);
        cursors.right.isDown = false;
        assert(volumeText.text === 'FX: 50% [V]' && soldier.x > startX, 'V debe cambiar el volumen sin frenar el movimiento.');
        key.emit('keydown-V', { repeat: false });
        assert(volumeText.text === 'FX: 25% [V]', 'Falta el nivel de 25%.');
        key.emit('keydown-V', { repeat: false });
        assert(volumeText.text === 'FX: 100% [V]' && match.soundEnabled === muted, 'V debe conservar el silencio.');
    },
    'PO-04'() {
        const original = effectVolumeIndex;
        const muted = match.soundEnabled;
        volumeText.emit('pointerdown');
        assert(volumeText.text === 'FX: 50% [V]' && match.soundEnabled === muted, 'El volumen debe cambiar sin desactivar el silencio.');
        volumeText.emit('pointerdown');
        assert(volumeText.text === 'FX: 25% [V]', 'Debe existir un nivel bajo.');
        volumeText.emit('pointerdown');
        assert(effectVolumeIndex === original, 'El selector debe volver al nivel completo.');
    },
    'PO-07'(scene) {
        match.score = 35;
        triggerGameOver.call(scene);
        assert(recordDifferenceText.text === '5 ABOVE PREVIOUS BEST', 'Debe comparar con la marca anterior.');
    },
    'PO-08'(scene) {
        const soldier = players.children.entries[0];
        const width = soldier.body.width;
        moveSoldiers.call(scene, 10);
        const alpha = soldier.alpha;
        togglePause.call(scene);
        update.call(scene, scene.time.now);
        assert(soldier.alpha === alpha && soldier.body.width === width, 'Pausar debe congelar el efecto sin cambiar el cuerpo.');
        togglePause.call(scene);
        updateSoldierMotionVisuals();
        assert(soldier.alpha > alpha, 'Al reanudar debe continuar la transicion.');
    },
    async 'AR-01'(scene) {
        const previous = match;
        previous.lives = 1;
        previous.lastSpawn = 9000;
        triggerGameOver.call(scene);
        scene.input.keyboard.emit('keydown-SPACE');
        await waitFor(() => menuOverlay && match !== previous, 'La escena no creo una partida nueva.');
        assert(match.lives === STARTING_LIVES && match.lastSpawn === 0 &&
            previous.lives === 1 && previous.lastSpawn === 9000,
            'Los dos estados deben ser independientes.');
    },
    'JG-11'(scene) {
        const lanes = [];
        for (let i = 0; i < 7; i++) {
            handleZombieSpawning.call(scene, match.lastSpawn + 1);
            const zombie = zombies.children.entries.at(-1);
            lanes.push(zombie.x);
            removeZombie(zombie);
        }
        handleZombieSpawning.call(scene, match.lastSpawn + 1);
        assert(match.zombiesSpawned === 7 && lanes[0] === lanes[1] &&
            lanes[2] === lanes[3] && lanes[4] === lanes[5],
            'Deben aparecer siete zombis y compartir carril dentro de cada grupo.');
        checkWaveComplete.call(scene);
        assert(match.currentWave === 2 && match.zombiesPerWave === 10, 'La oleada debe cerrar y la siguiente tener diez.');
    },
    'JG-12'(scene) {
        const widths = [];
        for (const wave of [3, 4, 8]) {
            match.currentWave = wave;
            spawnSpikeStrip.call(scene);
            widths.push(spikeStrip.shape.width);
            clearSpikeStrip();
        }
        assert(new Set(widths).size === 3, 'El ancho visible de los pinchos debe variar.');
        match.currentWave = 3;
        spawnSpikeStrip.call(scene);
        match.numSoldiers = 9;
        updateSoldiersFormation.call(scene);
        const { shape } = spikeStrip;
        const front = players.children.entries[3];
        const rear = players.children.entries[8];
        shape.x = rear.x;
        shape.y = front.y;
        updateSpikeStrip.call(scene);
        shape.y = rear.y;
        updateSpikeStrip.call(scene);
        assert(!front.active && !rear.active && match.numSoldiers > 0 && match.lives === 3,
            'Los pinchos deben causar bajas en ambas filas sin restar vidas.');
        match.numSoldiers = 1;
        updateSoldiersFormation.call(scene);
        const last = players.children.entries[0];
        shape.x = last.x;
        shape.y = last.y;
        updateSpikeStrip.call(scene);
        assert(match.numSoldiers === 0 && match.gameOver && gameOverText.visible,
            'Una baja total debe mostrar Game Over inmediatamente.');
        updateSpikeStrip.call(scene);
        assert(match.numSoldiers === 0 && !spikeStrip && match.lives === 3,
            'La franja debe retirarse y no debe llegar un refuerzo.');
    },
    'JG-14'(scene) {
        for (const [count, value, expected, label] of [[MAX_SOLDIERS - 1, 4, MAX_SOLDIERS, '+1'], [2, -1, 1, '-1']]) {
            match.numSoldiers = count;
            updateSoldiersFormation.call(scene);
            spawnSoldierPowerup.call(scene);
            const gate = soldierPowerups[0];
            gate.value = value;
            updateGateDisplay(gate);
            assert(gate.text.text.endsWith('GET ' + label), 'La puerta debe mostrar la diferencia efectiva.');
            collectSoldierPowerup.call(scene, gate);
            assert(match.numSoldiers === expected, 'La recogida debe coincidir con la vista previa.');
        }
    },
    'JG-15'(scene) {
        for (const count of [9, 16]) {
            match.numSoldiers = count;
            updateSoldiersFormation.call(scene);
            const front = players.children.entries.slice(0, SOLDIERS_PER_ROW);
            const rear = players.children.entries.slice(SOLDIERS_PER_ROW);
            assert(rear.every(soldier => soldier.x >= front[0].x && soldier.x <= front.at(-1).x),
                'La segunda fila no debe ampliar la anchura.');
            const target = addZombie(scene, count === 9 ? GAME_WIDTH / 2 : front[0].x + SOLDIER_SPACING / 2, 300);
            target.health = 10;
            const adjacent = count === 9 ? front[3] : front[0];
            // La primera oportunidad de impacto ocurre antes de igualar la altura del blanco.
            const radius = (target.width + BULLET_WIDTH) / 2;
            const y = target.y + Math.sqrt(radius ** 2 - (SOLDIER_SPACING / 4) ** 2);
            const frontShot = addBullet(scene, adjacent.x, y);
            const rearShot = addBullet(scene, rear[0].x, y);
            handleBulletCollisions.call(scene);
            assert(frontShot.active && !rearShot.active, 'La fila trasera debe cubrir un carril entre columnas.');
            frontShot.destroy();
            removeZombie(target);
        }
    },
    'PO-05'(scene) {
        assert(recordProgressText.text === '31 TO BEAT BEST', 'El HUD debe partir del record guardado.');
        const zombie = addZombie(scene, 100, 300);
        addBullet(scene, zombie.x, zombie.y);
        handleBulletCollisions.call(scene);
        assert(recordProgressText.text === '21 TO BEAT BEST', 'El HUD debe actualizarse al ganar puntos.');
        applyPermanentUpgrade.call(scene, 'damage');
        assert(recordProgressText.text === 'BEST BEATEN!', 'Debe avisar al superar el record.');
    },
    async 'PO-20'(scene) {
        match.currentWave = 8;
        match.numSoldiers = 16;
        updateSoldiersFormation.call(scene);
        waveText.setText('Wave: ' + match.currentWave);
        const gate = soldierPowerups[0];
        gate.circle.setPosition(getLaneCenter(0), 355);
        gate.text.setPosition(gate.circle.x, gate.circle.y);
        gate.value = 2;
        updateSoldierCountDisplay();
        assert(spawnPowerup.call(scene, getLaneCenter(4), 375, PICKUP_TYPES.MEDKIT),
            'Falta el botiquín en la muestra.');
        const pickup = powerups.children.entries.at(-1);
        const types = ['normal', 'fast', 'tough'];
        for (let lane = 0; lane < ZOMBIE_SPAWN_LANES; lane++) {
            for (const [row, y] of [200, 258, 316].entries()) {
                spawnZombie.call(scene, types[(lane + row) % types.length], getLaneCenter(lane));
                zombies.children.entries.at(-1).body.reset(getLaneCenter(lane), y);
            }
        }
        const firstY = zombies.children.entries[0].y;
        await waitFor(() => zombies.children.entries[0]?.y > firstY + 10 &&
            bullets.children.entries.length >= 8, 'No se vio avanzar la oleada con disparos activos.');
        assert(zombies.children.entries.length >= 12 && pickup.active && pickup.y > 375 &&
            gate.circle.active && gate.circle.y > 355, 'Faltan enemigos u objetos en movimiento.');
        togglePause.call(scene);
        pauseLabel.setVisible(false);
        document.getElementById('game').scrollIntoView();
        return ['Muestra congelada. Esc para continuar.', 'Revisa los carriles y la línea inferior.',
            'Distingue soldados, zombis y balas.', 'Localiza la puerta y el botiquín.'].join('\n');
    },
    'PO-22'(scene) {
        match.currentWave = 20;
        waveText.setText('Wave: ' + match.currentWave);
        loseLife.call(scene);
        powerupText.setText('Damage +1 (+25 pts)');
        powerupText.setAlpha(1);
        activateRapidFire.call(scene);
        entryMarker.setPosition(GAME_WIDTH / 2, entryMarker.y);
        entryMarker.setVisible(true);
        const labels = [livesText, waveText, scoreText, recordProgressText, powerupText, rapidFireText,
            statsText, soldiersText, soundText, volumeText, motionText, pauseButton, entryMarker];
        assert(livesText.text === 'Lives: 2' && livesText.y === waveText.y && livesText.y < scoreText.y,
            'Vidas y oleada deben encabezar el HUD.');
        for (const [index, label] of labels.entries()) {
            const bounds = label.getBounds();
            assert(bounds.left >= 0 && bounds.right <= GAME_WIDTH, 'Texto fuera del tablero: ' + label.text);
            for (const other of labels.slice(index + 1)) {
                assert(!Phaser.Geom.Intersects.RectangleToRectangle(bounds, other.getBounds()),
                    'Se superponen ' + label.text + ' y ' + other.text);
            }
        }
        togglePause.call(scene);
        pauseLabel.setVisible(false);
        document.getElementById('game').scrollIntoView();
        return 'Vidas y oleada destacan arriba; controles, avisos y estadísticas quedan separados.';
    },
    'PO-19'(scene) {
        match.currentWave = 4;
        const gate = soldierPowerups[0];
        gate.circle.setPosition(80, 225);
        gate.value = 2;
        updateGateDisplay(gate);
        assert(gate.frame.width === gate.circle.width && gate.text.text === '+2\nGET +2',
            'La puerta debe mostrar el valor sin cambiar su tamaño.');
        for (const type of Object.values(PICKUP_TYPES)) {
            assert(spawnPowerup.call(scene, 162 + 65 * type, 300, type), 'Falta un recogible en la muestra.');
        }
        spawnSpikeStrip.call(scene);
        spawnBarricade.call(scene);
        assert(spikeStrip?.shape.width === SPIKE_WIDTHS[1] && barricade?.shape.width === BARRICADE_WIDTH,
            'Los obstáculos deben conservar su ancho.');
        spikeStrip.shape.setPosition(130, 450);
        barricade.shape.setPosition(390, 450);
        updateEntities.call(scene);
        assert(gate.frame.y === gate.circle.y && gate.frame.x === gate.circle.x, 'El marco debe acompañar a la puerta.');
        togglePause.call(scene);
        pauseLabel.setVisible(false);
        document.getElementById('game').scrollIntoView();
        return 'Puerta, cuatro recogibles, barricada y pinchos en tamaño móvil.';
    },
    'PO-18'(scene) {
        const alpha = (x, y) => scene.textures.getPixelAlpha(x, y, 'bullet');
        assert(alpha(0, 6) === 0 && alpha(2, 1) === 0 && alpha(2, 10) === 0 && alpha(2, 6) === 255,
            'El dibujo debe ser compacto y tener un centro visible.');
        for (const [count, y] of [[4, 225], [16, 430]]) {
            match.numSoldiers = count;
            updateSoldiersFormation.call(scene);
            const firstShot = bullets.children.entries.length;
            for (const soldier of players.children.entries) shootBulletFrom.call(scene, soldier);
            const shots = bullets.children.entries.slice(firstShot);
            assert(shots.length === count && shots.every(shot => shot.width === BULLET_WIDTH &&
                shot.height === BULLET_HEIGHT && shot.body.width === BULLET_WIDTH && shot.damage === match.bulletDamage),
                'Cada disparo debe conservar su geometría y daño.');
            shots.forEach((shot, index) => shot.body.reset(shot.x, y + Math.floor(index / SOLDIERS_PER_ROW) * 40));
        }
        updateSoldiersFormation.call(scene);
        document.getElementById('game').scrollIntoView();
        return 'Balas de 3 × 8 px en grupos de 4 y 16; cuerpo de 5 × 12 px.';
    },
    'PO-17'(scene) {
        const detail = cases['PO-06'](scene);
        document.getElementById('game').scrollIntoView();
        return detail;
    },
    'PO-06'(scene) {
        const soldier = players.children.entries[0];
        assert(soldier.texture.key === 'soldier' && soldier.width === PLAYER_WIDTH &&
            soldier.height === PLAYER_HEIGHT, 'La textura del soldado debe conservar sus dimensiones.');
        match.currentWave = 3;
        spawnSpikeStrip.call(scene);
        assert(spikeStrip, 'La muestra necesita un carril libre para los pinchos.');
        for (const [index, [type, spec]] of Object.entries(ZOMBIE_TYPES).entries()) {
            spawnZombie.call(scene, type, 80 + index * 120);
            const zombie = zombies.children.entries.at(-1);
            assert(zombie.texture.key === 'zombie-' + type && zombie.width === spec.width &&
                zombie.height === spec.height, 'Las variantes deben usar texturas acordes a su zona de colision.');
            zombie.y = 230;
            zombie.healthBar.x = zombie.x;
            zombie.healthBar.y = zombie.y - zombie.height / 2 - 8;
        }
        spawnPowerup.call(scene, 260, 315);
        shootBulletFrom.call(scene, soldier);
        spikeStrip.shape.y = 435;
        updateSpikeStrip.call(scene);
        assert(scene.textures.exists('bullet') && scene.textures.exists('spike-strip-' + SPIKE_WIDTHS[0]) && scene.textures.exists('powerup-2'),
            'Deben existir las texturas de objetos.');
        togglePause.call(scene);
        pauseLabel.setVisible(false);
    },
    async 'PO-02'(scene) {
        assert(bestScore === 30, 'Debe cargar el record anterior.');
        match.score = 50;
        triggerGameOver.call(scene);
        assert(finalBestScoreText.visible && finalBestScoreText.text === 'NEW BEST: 50' &&
            testStorage.get(BEST_SCORE_KEY) === '50', 'Debe anunciar y guardar el nuevo record.');
        scene.input.keyboard.emit('keydown-SPACE');
        await waitFor(() => menuOverlay && !match.gameOver, 'La escena no reinicio con Espacio.');
        assert(menuOverlay.list.some(item => item.text === 'Best: 50'), 'El menu debe mostrar el nuevo record.');
        scene.input.keyboard.emit('keydown-ENTER');
        match.score = 20;
        triggerGameOver.call(scene);
        assert(finalBestScoreText.text === 'Best: 50' && testStorage.get(BEST_SCORE_KEY) === '50',
            'Una partida con menos puntos debe conservar el record.');
    },
    'JG-04'(scene) {
        const zombie = addZombie(scene, 100, 300);
        activateRapidFire.call(scene);
        scene.input.keyboard.emit('keydown-ESC');
        assert(scene.physics.world.isPaused && scene.time.paused && pauseLabel.visible,
            'Esc debe pausar la partida y el reloj.');
        update.call(scene, scene.time.now);
        assert(zombie.y === 300 && match.rapidFireActive, 'El estado de juego debe quedar congelado.');
        pauseButton.emit('pointerdown');
        assert(!scene.physics.world.isPaused && !scene.time.paused && !pauseLabel.visible,
            'El boton debe reanudar la partida.');
    },
    'JG-05'(scene) { return cases['JG-59'](scene); },
    'JG-06'(scene) {
        match.currentWave = 3;
        spawnZombie.call(scene, 'fast', 100);
        spawnZombie.call(scene, 'tough', 350);
        const [fast, tough] = zombies.children.entries;
        assert(fast.width === 28 && fast.width < tough.width &&
            fast.speedMultiplier > tough.speedMultiplier && tough.health > fast.health,
            'Las dos variantes deben tener atributos distintos.');
        match.zombiesSpawned = match.zombiesPerWave;
        fast.y = GAME_OVER_THRESHOLD + 1;
        tough.y = GAME_OVER_THRESHOLD + 1;
        updateEntities.call(scene);
        assert(match.lives === 1 && match.currentWave === 4, 'Las dos fugas deben contar para vidas y oleada.');
    },
    'JG-08'(scene) {
        match.currentWave = BOSS_WAVE - 1;
        advanceWave.call(scene);
        soldierPowerups[0].circle.y = 250;
        handleZombieSpawning.call(scene, match.lastSpawn + 1);
        const boss = zombies.children.entries[0];
        assert(match.zombiesPerWave === 1 && boss.type === 'boss' && boss.healthBar.active,
            'La oleada cinco debe mostrar un jefe con barra de vida.');
        const x = boss.x;
        updateEntities.call(scene);
        assert(boss.x !== x, 'El jefe debe patrullar horizontalmente.');
        const bullet = addBullet(scene, boss.x, boss.y);
        bullet.damage = boss.health;
        handleBulletCollisions.call(scene);
        handleBulletCollisions.call(scene);
        assert(match.score === BOSS_REWARD && match.currentWave === BOSS_WAVE + 1,
            'La derrota debe puntuar una vez y cerrar la oleada.');
    },
    'JG-10'(scene) {
        assert(game.scale.gameSize.width === 520 && game.scale.gameSize.height === 700,
            'El tablero debe medir 520 x 700.');
        const soldiers = players.children.entries;
        const first = soldiers[0];
        first.nextShotAt = 600;
        for (const count of [1, 8, 9, 16]) {
            match.numSoldiers = count;
            updateSoldiersFormation.call(scene);
            assert(soldiers.length === count && soldiers[0] === first && first.nextShotAt === 600,
                'La formacion debe conservar soldados y cadencia.');
            for (const delta of [-2000, 2000]) {
                moveSoldiers.call(scene, delta);
                assert(soldiers.every(s => s.x >= s.width / 2 && s.x <= GAME_WIDTH - s.width / 2),
                    'Ninguna fila debe salir del tablero.');
            }
        }

        const rear = soldiers[SOLDIERS_PER_ROW];
        assert(rear.y > first.y && rear.y + rear.height / 2 <= GAME_HEIGHT,
            'La segunda fila debe quedar dentro del tablero.');
        const zombie = addZombie(scene, 0, 0);
        for (const soldier of [first, rear]) {
            soldier.body.reset(soldier.x, soldier.y);
            zombie.body.reset(soldier.x, soldier.y);
            assert(scene.physics.overlap(soldier, zombie), 'Las dos filas deben detectar colisiones.');
        }
    },
    'JG-09'(scene) {
        const gate = soldierPowerups[0];
        const initial = gate.value;
        assert(initial < -1 && gate.text.text.endsWith('GAME OVER'),
            'La puerta debe empezar en negativo y mostrar el riesgo.');
        const shots = -initial + 5;
        for (let shot = 0; shot < shots; shot++) {
            const bullet = addBullet(scene, gate.circle.x, gate.circle.y);
            handleBulletCollisions.call(scene);
            assert(!bullet.active, 'Cada disparo debe contar incluso con valor positivo.');
        }
        assert(gate.value === 5, 'La puerta debe poder superar los topes antiguos.');
        collectSoldierPowerup.call(scene, gate);
        assert(match.numSoldiers === 6, 'La recogida debe aplicar los cinco refuerzos.');

        match.currentWave = 3;
        spawnSoldierPowerup.call(scene);
        const [first, second] = soldierPowerups;
        assert(first.circle.width !== second.circle.width && first.value < initial && second.value < 0,
            'El ancho y la potencia del grupo deben influir en la puerta.');
        const soldier = players.children.entries[0];
        first.circle.setPosition(soldier.x, soldier.y);
        updateEntities.call(scene);
        assert(match.numSoldiers === 0 && match.gameOver && match.lives === STARTING_LIVES,
            'Una puerta que deja cero soldados debe terminar la partida.');
    },
    'TRES-FILAS'(scene) {
        const first = players.children.entries[0];
        first.nextShotAt = 700;
        for (const [count, expected] of [[17, [8, 8, 1]], [24, [8, 8, 8]]]) {
            match.numSoldiers = count;
            updateSoldiersFormation.call(scene);
            const group = [...players.children.entries];
            const rows = new Map();
            for (const soldier of group) rows.set(soldier.y, (rows.get(soldier.y) ?? 0) + 1);
            assert([...rows.values()].every((size, index) => size === expected[index]) &&
                rows.size === 3, 'Con 17 y 24 soldados debe haber tres filas.');
            cursors.left.isDown = true;
            for (let tick = 0; tick < 160; tick++) handlePlayersMovement.call(scene);
            cursors.left.isDown = false;
            handlePlayersMovement.call(scene);
            const inspectBounds = () => {
                const { left, right } = getFormationBounds(group);
                assert(left >= -1e-6 && right <= GAME_WIDTH + 1e-6 &&
                    right - left <= MAX_FORMATION_WIDTH && group.every(s => s.y + s.height / 2 <= GAME_HEIGHT),
                    'Las tres filas deben caber entre ambos bordes.');
                assert(new Set(group.map(soldier => soldier.y)).size === 3, 'La recolocacion debe conservar las tres filas.');
                return { left, right };
            };
            assert(inspectBounds().left <= 1e-6, 'La flecha debe llevar las tres filas al borde izquierdo.');
            scene.input.emit('pointerdown', { id: 1, x: 0, isDown: true });
            scene.input.emit('pointermove', { id: 1, x: GAME_WIDTH, isDown: true });
            scene.input.emit('pointerup', { id: 1, x: GAME_WIDTH, isDown: false });
            assert(inspectBounds().right >= GAME_WIDTH - 1e-6, 'El arrastre debe llevar las tres filas al borde derecho.');
        }
        assert(first === players.children.entries[0] && first.nextShotAt === 700,
            'Los soldados conservados deben mantener su cadencia.');
    },
    'ES-02'(scene) {
        match.currentWave = 2;
        spawnSoldierPowerup.call(scene);
        const first = addZombie(scene, 200, 300);
        const second = addZombie(scene, 200, 300);
        const door = soldierPowerups[0];
        door.circle.setPosition(200, 300);
        const original = door.value;
        const bullet = addBullet(scene, 200, 300);
        handleBulletCollisions.call(scene);
        assert(!bullet.active && !first.active && second.active && second.health === 1,
            'Una bala debe consumirse al alcanzar al primer zombi.');
        assert(door.value === original && match.score === 10, 'Un impacto no debe afectar también a la puerta.');

        door.circle.setPosition(100, 200);
        const doorBullet = addBullet(scene, 100, 200);
        handleBulletCollisions.call(scene);
        handleBulletCollisions.call(scene);
        assert(!doorBullet.active && door.value === original + 1, 'La puerta debe sumar exactamente +1.');
    },
    async 'ES-03'(scene) {
        match.zombiesSpawned = match.zombiesPerWave;
        addZombie(scene, 200, 300);
        addBullet(scene, 200, 300);
        handleBulletCollisions.call(scene);
        checkWaveComplete.call(scene);
        assert(match.currentWave === 2 && match.zombiesSpawned === 0 && soldierPowerups[0],
            'Al eliminar el último zombi debe comenzar una sola oleada nueva.');

        for (let round = 1; round <= 2; round++) {
            match.lastSpawn = 30000;
            hitPlayer.call(scene);
            hitPlayer.call(scene);
            assert(match.gameOver && gameOverText.visible, 'Debe mostrarse Game Over.');
            scene.input.keyboard.emit('keydown-SPACE');
            await waitFor(() => menuOverlay && !match.gameOver, 'La escena no reinició con Espacio.');
            assert(!match.gameStarted && match.score === 0 && match.currentWave === 1 &&
                match.lives === 3 && match.numSoldiers === 1 && match.lastSpawn === 0,
                'El reinicio debe restaurar el estado inicial.');
            assert(scene.input.keyboard.listenerCount('keydown-SPACE') === 1,
                'El reinicio debe conservar un solo listener de Espacio.');
            if (round < 2) scene.input.keyboard.emit('keydown-ENTER');
        }
    },
    async 'JG-01'(scene) {
        assert(match.lives === 3 && livesText.text === 'Lives: 3', 'El contador debe empezar en tres vidas.');
        for (let remaining = 2; remaining >= 0; remaining--) {
            const zombie = addZombie(scene, 100, GAME_OVER_THRESHOLD + 1);
            const bar = zombie.healthBar;
            updateEntities.call(scene);
            assert(!zombie.active && !bar.active, 'Cada fuga debe eliminar al zombi y su barra.');
            assert(match.lives === remaining && livesText.text === 'Lives: ' + remaining,
                'Cada fuga debe restar exactamente una vida.');
            assert(match.gameOver === (remaining === 0), 'Game Over debe ocurrir al llegar a cero.');
        }
        scene.input.keyboard.emit('keydown-SPACE');
        await waitFor(() => menuOverlay && !match.gameOver, 'La escena no reinició con Espacio.');
        assert(match.lives === 3 && livesText.text === 'Lives: 3', 'El reinicio debe restaurar las tres vidas.');
    }});
