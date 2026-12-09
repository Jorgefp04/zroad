function prepareAdvancedEncounterReview(scene) {
    match.numSoldiers = Math.min(match.soldierLimit, match.currentWave >= 50 ? 16 : 8);
    match.bulletDamage = Math.max(3, Math.ceil(match.currentZombieHealth / 2));
    match.zombiesSpeed = Math.min(match.zombiesSpeed, 2.5);
    updateSoldiersFormation.call(scene);
    updateSoldierCountDisplay();
    updateStatsDisplay();
}

const cases = {
    'JG-140'(scene) {
        const detail = cases['JG-74'](scene);
        const event = match.waveObjects.find(entry => entry.tunnelReward);
        assert(event, 'Usa una semilla con premio de túnel (7, 16 o 72 en ronda 16).');
        const rewardLane = event.tunnelReward.lane;
        const roadStart = Math.min(2, event.lane);
        assert(rewardLane < roadStart || rewardLane > roadStart + 2,
            'El premio debe estar delante de una futura pared lateral.');
        match.lives = Math.max(match.lives, 16);
        livesText.setText('Lives: ' + match.lives);
        match.soldierLimit = Math.max(match.soldierLimit, 24);
        match.numSoldiers = 16;
        match.bulletDamage = Math.max(4, Math.ceil(match.currentZombieHealth / 2));
        match.zombiesSpeed = Math.min(match.zombiesSpeed, 1.8);
        updateSoldiersFormation.call(scene);
        updateSoldierCountDisplay();
        updateStatsDisplay();
        const status = document.createElement('p');
        document.getElementById('replay').after(status);
        const startingDamage = match.bulletDamage;
        scene.events.on('postupdate', () => {
            const reward = roadSection?.tunnelReward?.pickup;
            const wall = roadSection?.kind === 'tunnel'
                ? Math.round(roadSection.y + roadSection.height / 2) : null;
            status.textContent = `Semilla ${match.encounterSeed}; túnel ${event.done ?
                event.seen ? 'visible' : 'entrando' : 'previsto'}; ` +
                `carril del premio ${rewardLane + 1} (futura pared), borde ${wall ?? '-'}; ` +
                `premio ${reward?.active ? 'fijo en ' + Math.round(reward.y) :
                    event.done ? 'recogido o superado' : 'pendiente'}; ` +
                `pinchos ${roadSection?.rewardSpikes ? 'en pantalla' : 'pendientes'}; ` +
                `soldados ${match.numSoldiers}; bajas ${match.spikeLosses}; ` +
                `daño ${match.bulletDamage} (antes ${startingDamage}).`;
        });
        return detail + ` Ve a por el premio de daño en el carril ${rewardLane + 1}, ` +
            'que tapará la pared. Los dos tramos de pinchos dejan paso a una sola columna. ' +
            'Después de recogerlo desplázate enseguida al túnel o chocarás contra la pared. ' +
            'Prueba 16 soldados, pausa y repite.';
    },
    'JG-137'(scene) {
        const detail = cases['JG-74'](scene);
        match.zombiesPerWave = Math.min(BOSS_MAX_SIMULTANEOUS,
            1 + Math.floor((match.currentWave - BOSS_WAVE) / 10));
        match.encounterRandomState = match.encounterSeed;
        planWaveObjects();
        match.warnedZombieIndex = -1;
        match.warnedZombieX = null;
        assert(isBossWave() && match.zombiePlan.some(entry => entry.style === 'generator'),
            'Usa una semilla de jefe generador (por ejemplo, semilla 1).');
        match.lives = Math.max(match.lives, 15);
        livesText.setText('Lives: ' + match.lives);
        match.soldierLimit = Math.max(match.soldierLimit, 8);
        match.numSoldiers = 8;
        match.zombiesSpeed = Math.min(match.zombiesSpeed, 2.5);
        const health = match.currentZombieHealth + ZOMBIE_TYPES.boss.bonusHealth +
            (Math.floor(match.currentWave / BOSS_WAVE) - 1) * BOSS_HEALTH_PER_TIER;
        match.bulletDamage = Math.max(1, Math.ceil(health / 320));
        updateSoldiersFormation.call(scene);
        updateSoldierCountDisplay();
        updateStatsDisplay();
        const close = document.createElement('button');
        close.textContent = 'Cerrar lateral izquierdo';
        document.getElementById('replay').after(close);
        close.onclick = () => {
            activateClosedLane.call(scene, 0);
            close.disabled = true;
        };
        const status = document.createElement('p');
        close.after(status);
        scene.events.on('postupdate', () => {
            const generator = zombies.children.entries.find(zombie => zombie.active &&
                zombie.bossStyle === 'generator');
            status.textContent = `Jefes planificados ${match.zombiesPerWave}; ` +
                `jefe generador ${generator ? 'vivo en X=' +
                Math.round(generator.x) : 'derrotado'}; invocados en pantalla ` +
                zombies.children.entries.filter(zombie => zombie.active && zombie.summoned)
                    .map(zombie => zombie.type).join(', ') +
                `; zombis en ronda ${match.zombiesInWave}; soldados ${match.numSoldiers}; ` +
                `daño ${match.bulletDamage}.`;
        });
        return detail + ' El jefe verde permanece en el centro y convoca zombis normales, ' +
            'rápidos, anchos, furgonetas y médicos por ' +
            'los extremos. Cierra un lateral y comprueba la espera y el otro extremo; ' +
            'observa cómo lo adelantan; derrota al jefe y luego a sus invocados para abrir ' +
            'la recompensa. Pausa y repite.';
    },
    'JG-136'(scene) {
        const detail = cases['JG-74'](scene);
        const wave = match.currentWave;
        match.lives = Math.max(match.lives, 12);
        livesText.setText('Lives: ' + match.lives);
        match.soldierLimit = Math.max(match.soldierLimit, 8);
        match.numSoldiers = 8;
        match.bulletDamage = Math.max(2, Math.ceil((match.currentZombieHealth + 4) / 5));
        updateSoldiersFormation.call(scene);
        updateSoldierCountDisplay();
        updateStatsDisplay();
        spawnZombie.call(scene, 'medic', getLaneCenter(2));
        spawnZombie.call(scene, 'normal', getLaneCenter(3));
        const [medic, patient] = zombies.children.entries.slice(-2);
        medic.y = 125;
        patient.y = 155;
        patient.health = Math.max(1, patient.maxHealth - 2);
        const expected = (match.currentZombieHealth + ZOMBIE_TYPES.medic.bonusHealth) * 20;
        assert(medic.maxHealth === expected && medic.speedMultiplier === 0.11,
            'El medico debe tener veinte veces su vida previa y media velocidad.');
        const status = document.createElement('p');
        document.getElementById('replay').after(status);
        scene.events.on('postupdate', () => {
            status.textContent = `Ronda ${wave}; medico ${medic.active ?
                medic.health + '/' + expected : 'abatido'}; paciente ${patient.active ?
                patient.health + '/' + patient.maxHealth : 'abatido'}; ` +
                `botiquines ${powerups.children.entries.filter(p => p.active &&
                    p.powerupType === PICKUP_TYPES.MEDKIT).length}; velocidad medico ${medic.speedMultiplier}.`;
        });
        return detail + ' Medico resistente y lento: dispara hasta abatirlo y observa ' +
            'si cura al zombi vecino o deja botiquin. Cuentas con ocho soldados, dano y vidas ' +
            'de asistencia. Muevete, pausa y repite; prueba las rondas 3 y 25.';
    },
    'JG-139'(scene) {
        const detail = cases['JG-74'](scene);
        match.lives = Math.max(match.lives, 12);
        livesText.setText('Lives: ' + match.lives);
        match.soldierLimit = Math.max(match.soldierLimit, 8);
        prepareAdvancedEncounterReview(scene);
        const status = document.createElement('p');
        document.getElementById('replay').after(status);
        const earlyFinish = document.createElement('button');
        earlyFinish.textContent = 'Terminar pronto la ronda';
        status.after(earlyFinish);
        earlyFinish.onclick = () => {
            if (match.gameOver || isBossWave()) return;
            const pending = match.waveObjects.filter(event => !event.done && !event.guaranteed);
            const wave = match.currentWave;
            advanceWave.call(scene);
            assert(pending.every(event => match.waveObjects.includes(event) ||
                match.deferredEncounters.includes(event)),
                'Los encuentros tardios deben seguir pendientes tras avanzar.');
            status.dataset.carry = `${pending.length} encuentros conservados de la ronda ${wave}. `;
        };
        scene.events.on('postupdate', () => {
            const duration = Math.max(WAVE_OBJECT_MIN_DURATION_MS,
                match.zombiesPerWave * match.spawnInterval);
            const planned = match.waveObjects.filter(event =>
                ['supply', 'medkit', 'road'].includes(event.type));
            status.textContent = (status.dataset.carry || '') +
                `Ronda ${match.currentWave}; zombis ${match.zombiesSpawned}/${match.zombiesPerWave}; ` +
                planned.map(event => `${event.type === 'road' ? event.roadKind : event.type} ` +
                    `${event.offeredWave === match.currentWave ?
                        Math.round((event.due - match.waveStartedAt) / duration * 100) + '%' : 'pendiente'} ` +
                    `${event.seen ? 'visible' : event.done ? 'entrando' : 'esperando'}`).join('; ');
        });
        return detail + ' Observa que las cajas, botiquines y tramos entran en momentos ' +
            'distintos despues de los primeros zombis. Cambia la semilla y usa Terminar pronto ' +
            'para comprobar que los tramos pendientes pasan a la ronda siguiente. ' +
            'Tienes soldados, dano y vidas extra; mueve, pausa y repite.';
    },
    'JG-135'(scene) {
        const detail = cases['JG-106'](scene);
        match.entryWarningLead = BOSS_ENTRY_WARNING_MS;
        match.lastSpawn = simulationTime() + BOSS_ENTRY_WARNING_MS;
        match.warnedZombieIndex = -1;
        match.warnedZombieX = null;
        updateEntryWarning(simulationTime());
        const tier = Math.floor(match.currentWave / BOSS_WAVE) - 1;
        const health = match.currentZombieHealth + ZOMBIE_TYPES.boss.bonusHealth +
            tier * BOSS_HEALTH_PER_TIER;
        match.bulletDamage = Math.max(3, Math.ceil(health / 60));
        match.lives = Math.max(match.lives, 12);
        livesText.setText('Lives: ' + match.lives);
        updateStatsDisplay();
        const status = document.createElement('p');
        document.getElementById('replay').after(status);
        scene.events.on('postupdate', () => {
            const bosses = zombies.children.entries.filter(z => z.type === 'boss' && z.active);
            status.textContent = `Aviso ${entryMarker.visible ? 'en el centro' : 'oculto'}; ` +
                `jefes visibles ${bosses.filter(z => z.y + z.height / 2 > 0).length}; ` +
                `fuego ${bossShots.length}; vida inicial ${health}; ` +
                `entradas ${match.zombiesSpawned}/${match.zombiesPerWave}.`;
        });
        return detail + ' El aviso es central, pero los jefes entran por posiciones variables. ' +
            'Desde la ronda 15 todos lanzan fuego; observa su separación y vida, ' +
            'prueba cerrar un lateral antes de que entren y cambia la semilla. Pausa y repite.';
    },
    'JG-134'(scene) {
        const detail = cases['JG-74'](scene);
        clearSoldierPowerups();
        match.lives = 9; livesText.setText('Lives: ' + match.lives);
        if (match.currentWave > 1) {
            match.soldierLimit = Math.max(match.soldierLimit, 8);
            prepareAdvancedEncounterReview(scene);
        } else {
            match.numSoldiers = Math.min(4, match.soldierLimit);
            updateSoldiersFormation.call(scene);
            updateSoldierCountDisplay();
        }
        const status = document.createElement('p');
        document.getElementById('replay').after(status);
        scene.events.on('postupdate', () => {
            status.textContent = `Ronda ${match.currentWave}: ` +
                `${match.zombiesSpawned}/${match.zombiesPerWave} entradas; ` +
                `intervalo ${match.spawnInterval} ms; ` +
                `aviso ${entryMarker.visible ? 'visible' : 'oculto'}.`;
        });
        return detail + ' Comprueba las seis entradas iniciales y la cadencia; ' +
            'al cambiar a presión avanzada observa una ronda más compacta. ' +
            'Muévete, dispara, pausa y repite.';
    },
    'ES-05'(scene) {
        cases['JG-74'](scene);
        clearRoadSection(); clearSoldierPowerups(); clearSpikeStrip();
        match.waveObjects = [];
        match.zombiesPerWave = 7; match.zombiesSpawned = 0;
        match.zombiePlan = Array.from({ length: 7 }, (_, index) => ({
            type: 'normal', laneIndex: index % 3 === 0 ? 2 : index % 3 === 1 ? 4 : 0 }));
        match.plannedWave = match.currentWave;
        match.warnedZombieIndex = -1;
        match.warnedZombieX = null;
        match.warnedZombieBlocked = false;
        match.lastSpawn = simulationTime() + 1500;
        match.entryWarningLead = ENTRY_WARNING_MS;
        match.spawnInterval = 1900;
        match.soldierLimit = Math.max(match.soldierLimit, 8);
        prepareAdvancedEncounterReview(scene);
        match.zombiesSpeed = 1.4;
        match.lives = 9; livesText.setText('Lives: ' + match.lives);
        nextLightObstacleAt = Infinity;
        const status = document.createElement('p');
        const interfere = document.createElement('button');
        interfere.textContent = 'Cruzar caja por carril izquierdo';
        document.getElementById('replay').after(interfere, status);
        interfere.onclick = () => {
            createPickup.call(scene, getLaneCenter(0), -POWERUP_SIZE,
                PICKUP_TYPES.DAMAGE, true);
        };
        let announced = null;
        let spawned = 0;
        let verified = 0;
        scene.events.on('postupdate', () => {
            if (match.zombiesSpawned > spawned) {
                const entrant = zombies.children.entries.at(-1);
                if (announced?.index === spawned) {
                    assert(entrant.x === announced.x,
                        'El zombi debe entrar por el mismo carril anunciado.');
                    verified++;
                }
                spawned = match.zombiesSpawned;
            }
            announced = entryMarker.visible
                ? { index: match.zombiesSpawned, x: entryMarker.x } : null;
            status.textContent = `Aviso ${entryMarker.visible ? Math.round(entryMarker.x) :
                match.warnedZombieBlocked ? 'esperando carril libre' : 'oculto'}; ` +
                `entradas ${match.zombiesSpawned}/7; correspondencias ${verified}.`;
        });
        return 'Semilla fija: observa los avisos izquierdos y sus entradas reales. ' +
            'Pulsa «Cruzar caja» durante el aviso izquierdo para retrasarlo: ' +
            'se ocultará mientras el carril esté ocupado y volverá antes de la entrada. ' +
            'Muévete, pausa y repite.';
    },
    'JG-128'(scene) {
        return cases['JG-127'](scene) + ' Mantén izquierda/derecha contra ambos bordes: ' +
            'el número de filas no debe variar. Solo Arriba/Abajo o deslizar verticalmente ' +
            'compacta y despliega la formación.';
    },
    'JG-122'(scene) {
        cases['JG-74'](scene);
        clearRoadSection(); clearSoldierPowerups(); clearSpikeStrip();
        match.waveObjects = []; match.zombiesPerWave = 8; match.zombiesSpawned = 0;
        match.zombiePlan = Array.from({ length: 8 }, (_, index) => ({
            type: index % 3 === 2 ? 'normal' : 'smart', laneIndex: index % 2 ? 3 : 1 }));
        match.plannedWave = match.currentWave;
        match.lastSpawn = simulationTime() + 1200;
        match.soldierLimit = Math.max(match.soldierLimit, 8);
        prepareAdvancedEncounterReview(scene);
        match.lives = 9; livesText.setText('Lives: ' + match.lives);
        nextLightObstacleAt = Infinity;
        const status = document.createElement('p');
        document.getElementById('replay').after(status);
        scene.events.on('postupdate', () => {
            const active = zombies.children.entries.filter(z => z.type === 'smart');
            status.textContent = `Inteligentes activos: ${active.length}; ` +
                `posiciones ${active.map(z => Math.round(z.x)).join(', ')}; ` +
                `entradas ${match.zombiesSpawned}/${match.zombiesPerWave}.`;
        });
        return 'El zombi de visor azul huye rápidamente de las líneas de disparo. ' +
            'Muévete entre ambos lados y observa si reacciona al momento; dispara para comprobar el impacto; ' +
            'pausa y repite.';
    },
    'JG-123'(scene) {
        const detail = cases['JG-93'](scene);
        const params = new URLSearchParams(location.search);
        const obstacle = ['bridge', 'rail'].includes(params.get('obstacle'))
            ? params.get('obstacle') : 'tunnel';
        const maxWidth = obstacle === 'rail'
            ? 3 * GAME_WIDTH / ZOMBIE_SPAWN_LANES - PLAYER_WIDTH - 4 : 290;
        for (let i = 0; i < 10 && getFormationBounds(players.children.entries).right -
            getFormationBounds(players.children.entries).left > maxWidth; i++)
            changeFormationStep.call(scene, 1);
        const lane = obstacle === 'rail' && params.get('lane') === '2' ? 2
            : Number(params.get('lane')) === 0 ? 0 : 1;
        if (lane === 0 || lane === 2) {
            const bounds = getFormationBounds(players.children.entries);
            const shift = GAME_WIDTH * (lane === 0 ? 1.5 : 3.5) / ZOMBIE_SPAWN_LANES -
                (bounds.left + bounds.right) / 2;
            players.children.entries.forEach(soldier => { soldier.x += shift; });
        }
        assert(spawnRoadSection.call(scene, obstacle, lane, 3),
            'No se pudo crear el tramo de prueba.');
        roadSection.y = 100;
        drawRoadSection();
        const status = document.createElement('p');
        document.getElementById('replay').after(status);
        let lastStep = match.edgeFormationStep;
        scene.events.on('postupdate', () => {
            if (roadSection) lastStep = match.edgeFormationStep;
            status.textContent = `${{ bridge: 'Puente', tunnel: 'Túnel', rail: 'Guardarraíl' }[obstacle]}: ` +
                `${roadSection ? 'en pantalla' : 'terminado'}; ` +
                `etapa anterior ${lastStep}, actual ${match.edgeFormationStep}; ` +
                `soldados ${match.numSoldiers}.`;
        });
        return detail + ` Cruza el ${{ bridge: 'puente', tunnel: 'túnel', rail: 'guardarraíl' }[obstacle]} ` +
            'y observa que al salir se conservan las filas; ' +
            'cámbialas voluntariamente con Arriba/Abajo o deslizando. Pausa y repite.';
    },
    'JG-132'(scene) {
        return cases['JG-123'](scene);
    },
    'JG-124'(scene) {
        cases['JG-74'](scene);
        clearRoadSection(); clearSoldierPowerups(); clearSpikeStrip();
        match.waveObjects = []; match.zombiesPerWave = 8; match.zombiesSpawned = 0;
        match.zombiePlan = Array.from({ length: 8 }, (_, index) => ({
            type: index % 3 === 2 ? 'normal' : 'mini', laneIndex: index % 2 ? 4 : 0 }));
        match.plannedWave = match.currentWave;
        match.lastSpawn = simulationTime() + 1800;
        match.soldierLimit = Math.max(match.soldierLimit, 8);
        prepareAdvancedEncounterReview(scene);
        match.lives = 9; livesText.setText('Lives: ' + match.lives);
        nextLightObstacleAt = Infinity;
        const status = document.createElement('p');
        document.getElementById('replay').after(status);
        scene.events.on('postupdate', () => {
            const next = getZombieGroup();
            status.textContent = `Siguiente: ${next.type}, arcén ${next.laneIndex === 4 ? 'derecho' : 'izquierdo'}; ` +
                `aviso: ${entryMarker.visible ? 'sí' : 'no'}; ${match.zombiesSpawned}/8.`;
        });
        return 'Los minis pequeños llegan pegados al borde exterior de ambos andenes sin aviso; ' +
            'los zombis normales conservan su aviso. Muévete para dispararles, pausa y repite.';
    },
    'JG-125'(scene) {
        const detail = cases['JG-76'](scene);
        const requested = Number(new URLSearchParams(location.search).get('limit')) || 4;
        assert([4, 22, 24].includes(requested), 'Usa límite 4, 22 o 24.');
        match.soldierLimit = requested;
        match.numSoldiers = requested;
        updateSoldiersFormation.call(scene);
        updateSoldierCountDisplay();
        match.bulletDamage = Math.max(3, Math.ceil(match.currentZombieHealth / 4));
        match.zombiesSpeed = Math.min(match.zombiesSpeed, 1.3);
        match.lives = 12; livesText.setText('Lives: ' + match.lives);
        match.waveObjects = []; nextLightObstacleAt = Infinity;
        if (requested < MAX_SOLDIERS) {
            // BACK UP solo entra en el sorteo al subir la capacidad tras vencer al jefe.
            match.soldierLimit = Math.min(MAX_SOLDIERS, requested + BOSS_SOLDIER_LIMIT_INCREASE);
            const firstSeed = match.encounterSeed;
            for (let seed = firstSeed; seed < firstSeed + 100 &&
                !drawBossRewards().includes('backup'); seed++) match.encounterSeed = seed + 1;
            assert(drawBossRewards().includes('backup'), 'Se necesita una semilla que ofrezca BACK UP.');
            match.soldierLimit = requested;
        }
        const status = document.createElement('p');
        document.getElementById('replay').after(status);
        scene.events.on('postupdate', () => {
            status.textContent = `Soldados ${match.numSoldiers} / ${match.soldierLimit}; ` +
                `jefes eliminados ${match.bossesDefeatedInWave}/${match.zombiesPerWave}; ` +
                (match.bossRewardPending ? 'elige BACK UP si aparece' : 'mira el HUD tras la recompensa');
        });
        return detail + ' Derrota todos los jefes y elige BACK UP; comprueba el aumento de ' +
            'dos soldados sobre el máximo anterior. Con límite 24 no debe ofrecerse BACK UP. ' +
            'Muévete, pausa y repite.';
    },
    'JG-126'(scene) {
        clearRoadSection(); clearSpikeStrip(); clearSoldierPowerups();
        clearBarricade.call(scene); clearBarrel();
        match.waveObjects = []; match.zombiesPerWave = 99; match.zombiesSpawned = 0;
        match.lastSpawn = Infinity; nextLightObstacleAt = Infinity;
        match.lives = 12; livesText.setText('Lives: ' + match.lives);
        const controls = document.createElement('div');
        const status = document.createElement('p');
        document.getElementById('replay').after(controls, status);
        for (const [label, cargo, x] of [['Furgoneta con 2 zombis', 2, getLaneCenter(1)],
            ['Furgoneta con 4 zombis', 4, getLaneCenter(3)]]) {
            const button = document.createElement('button');
            button.textContent = label;
            button.onclick = () => {
                spawnZombie.call(scene, 'van', x, cargo);
                const van = zombies.children.entries.at(-1);
                van.y = 90; van.health = van.maxHealth = 8;
                van.healthBar.y = van.y - van.height / 2 - 8;
                status.textContent = `Transporta ${cargo}. Dispárale para liberar los zombis ` +
                    'o deja que escape y comprueba las vidas.';
            };
            controls.append(button);
        }
        controls.firstChild.click();
        return 'Furgoneta: dos cabezas asoman por las ventanillas delanteras; ' +
            'si lleva cuatro, otras dos asoman por las traseras. ' +
            'Dispárale para abrirla y elimina ' +
            'a sus zombis o déjala escapar para perder tantas vidas como indica. ' +
            'Usa los botones para repetir, muévete, pausa y reinicia.';
    },
    'JG-127'(scene) {
        return cases['JG-93'](scene) + ' Mantén pulsada Arriba o Abajo para pasar varias ' +
            'etapas con una sola pulsación. En móvil, sigue deslizando el dedo verticalmente ' +
            'para cambiar más etapas y vuelve en sentido contrario sin levantarlo. ' +
            'Si dejas el dedo quieto no cambia; en los bordes no debe saltar dos etapas a la vez.';
    },
    'JG-121'(scene) {
        clearRoadSection(); clearSpikeStrip(); clearSoldierPowerups();
        clearBarricade.call(scene); clearBarrel();
        powerups.clear(true, true);
        match.waveObjects = [];
        match.lastSpawn = Infinity;
        match.zombiesPerWave = 1;
        match.zombiesSpawned = 0;
        nextLightObstacleAt = Infinity;
        const soldier = players.children.entries[0];
        const choices = [
            ['Vidas completas (+100)', true, false],
            ['Curar una vida (+0)', false, false],
            ['Vidas completas + reserva (+100)', true, true]
        ];
        const controls = document.createElement('div');
        const status = document.createElement('p');
        const replay = document.getElementById('replay');
        replay.hidden = false;
        replay.onclick = () => location.reload();
        replay.after(controls, status);
        let pending = null;
        function prepare(full, reserve, collectNow = false) {
            powerups.clear(true, true);
            match.lives = full ? STARTING_LIVES : STARTING_LIVES - 1;
            match.reserveMedkit = false;
            match.bossUpgrades.reserve = reserve ? 1 : 0;
            livesText.setText('Lives: ' + match.lives);
            medkitMarker.setVisible(false);
            const before = match.score;
            assert(createPickup.call(scene, getLaneCenter(2), soldier.y - 160,
                PICKUP_TYPES.MEDKIT), 'No se pudo crear el botiquín.');
            const pickup = powerups.children.entries.at(-1);
            if (collectNow) collectPowerup.call(scene, soldier, pickup);
            pending = { pickup, before, full, reserve };
            status.textContent = 'Botiquín visible: espera a recogerlo; puntos antes: ' + before;
            return pickup;
        }
        scene.events.on('postupdate', () => {
            if (!pending || pending.pickup.active) return;
            const { before, full, reserve } = pending;
            if (pending.pickup.y > GAME_HEIGHT) {
                assert(match.score === before, 'Un botiquín no recogido no da puntos.');
                status.textContent = 'El botiquín salió de pantalla sin sumar puntos. Elige otro caso.';
                pending = null;
                return;
            }
            assert(match.score === before + (full ? 100 : 0) &&
                match.lives === STARTING_LIVES && match.reserveMedkit === reserve,
                'Puntuación, curación o reserva incorrecta al recoger el botiquín.');
            assert(scoreText.text === 'Score: ' + match.score,
                'La puntuación debe actualizarse en el HUD.');
            status.textContent = `Recogido: ${full ? '+100 puntos' : '+1 vida'}, ` +
                `reserva: ${reserve ? 'sí' : 'no'}; total ${match.score}.`;
            pending = null;
        });
        choices.forEach(([label, full, reserve]) => {
            const button = document.createElement('button');
            button.textContent = label;
            button.onclick = () => prepare(full, reserve);
            controls.append(button);
        });
        if (new URLSearchParams(location.search).get('auto') === '1') {
            for (const [, full, reserve] of choices) {
                const before = match.score;
                const pickup = prepare(full, reserve, true);
                const score = match.score;
                assert(score === before + (full ? 100 : 0) &&
                    scoreText.text === 'Score: ' + score &&
                    match.lives === STARTING_LIVES && match.reserveMedkit === reserve,
                    'La recogida debe dar puntos solo con vidas completas y actualizar HUD, vidas y reserva.');
                collectPowerup.call(scene, soldier, pickup);
                assert(match.score === score, 'Un botiquín recogido solo puede puntuar una vez.');
            }
            prepare(true, false);
        } else prepare(true, false);
        return 'Recoge el botiquín y comprueba el HUD. Usa los botones para probar ' +
            'vidas completas, curación y reserva; muévete, pausa y repite.';
    },
    'PO-38'(scene) {
        const children = menuOverlay.list;
        const modeTitle = children.find(child => child.text === 'CHOOSE MODE');
        const start = children.find(child => child.text?.startsWith('START'));
        const story = children.find(child => child.text?.startsWith('STORY'));
        assert(modeTitle && start && story && rankingMenuView?.title.visible,
            'El menú inicial debe reunir los modos y el ranking en la pantalla de START.');
        assert(start.input?.enabled && !story.input,
            'Solo el modo normal debe poder iniciar una partida.');
        const items = [rankingMenuView.retry, modeTitle, start, story,
            menuMotionText, menuVolumeText];
        for (const item of items) {
            const bounds = item.getBounds();
            assert(bounds.left >= 0 && bounds.right <= GAME_WIDTH &&
                bounds.top >= 0 && bounds.bottom <= GAME_HEIGHT,
                'Los controles y textos deben caber dentro de la pantalla en móvil.');
        }
        assert(start.getBounds().bottom < story.getBounds().top &&
            story.getBounds().bottom < menuMotionText.getBounds().top &&
            menuMotionText.getBounds().bottom < menuVolumeText.getBounds().top,
            'Las opciones y los ajustes deben estar separados para tocarlos sin errores.');
        const previousMotion = menuMotionText.text;
        menuMotionText.emit('pointerdown');
        assert(menuMotionText.text !== previousMotion && !match.gameStarted,
            'El ajuste de movimiento debe seguir accesible desde el menú.');
        const previousVolume = menuVolumeText.text;
        menuVolumeText.emit('pointerdown');
        assert(menuVolumeText.text !== previousVolume && !match.gameStarted,
            'El volumen debe seguir accesible desde el menú.');
        const replay = document.getElementById('replay');
        replay.hidden = false;
        replay.onclick = () => location.reload();
        if (new URLSearchParams(location.search).get('autostart') === '1') {
            start.emit('pointerdown');
            assert(match.gameStarted && !start.active && !menuOverlay && !rankingMenuView,
                'Tocar el modo normal debe iniciar el juego y cerrar el menú y ranking.');
            return 'Partida normal iniciada desde START. Muévete con flechas o arrastre, ' +
                'pausa y usa Repetir para volver al menú.';
        }
        return 'Menú visible: observa el ranking, los dos modos y los ajustes. ' +
            'Pulsa START en la pantalla para jugar; muévete, pausa y usa Repetir para volver.';
    },
    'JG-116'(scene) {
        clearRoadSection(); clearSpikeStrip(); clearSoldierPowerups();
        match.currentWave = 12;
        match.waveObjects = [];
        match.lastSpawn = Infinity;
        match.zombiesPerWave = 1;
        match.zombiesSpawned = 0;
        nextLightObstacleAt = Infinity;
        match.bulletDamage = 8;
        match.numSoldiers = Math.min(match.soldierLimit, 4);
        updateSoldiersFormation.call(scene);
        updateSoldierCountDisplay();
        updateStatsDisplay();
        const kinds = ['cone', 'tire', 'log', 'barrel', 'car'];
        let next = 0;
        const button = document.createElement('button');
        const status = document.createElement('p');
        const replay = document.getElementById('replay');
        replay.hidden = false;
        replay.onclick = () => location.reload();
        replay.after(button, status);
        button.onclick = () => {
            if (barricade || barrel) return;
            const kind = kinds[next % kinds.length];
            const previousScore = match.score;
            if (kind === 'barrel') {
                spawnBarricade.call(scene, 2, 'log');
                assert(barricade, 'No se pudo colocar el tronco del barril.');
                barricade.shape.y = 265;
                barricade.label?.setPosition(barricade.shape.x, barricade.shape.y);
                spawnBarrel.call(scene);
                assert(barrel, 'No se pudo colocar el barril.');
            } else {
                spawnBarricade.call(scene, 2, kind);
                assert(barricade, 'No se pudo colocar ' + kind);
                barricade.shape.y = 265;
                barricade.label?.setPosition(barricade.shape.x, barricade.shape.y);
            }
            assert(match.score === previousScore, 'Aparecer no debe dar puntos.');
            next++;
            button.disabled = true;
            status.textContent = `Dispara al ${kind}; puntuación inicial ${previousScore}.`;
        };
        button.textContent = 'Mostrar cono';
        scene.events.on('postupdate', () => {
            button.disabled = !!(barricade || barrel);
            button.textContent = 'Mostrar ' + kinds[next % kinds.length];
            status.textContent = `Puntos: ${match.score} (HUD: ${scoreText.text}). ` +
                `Obstáculo: ${barricade?.kind || (barrel ? 'barril' : 'ninguno')}. ` +
                'Cono +2, rueda +3, tronco +8, coche +12 y barril +5.';
        });
        button.click();
        return 'Dispara a cada obstáculo, comprueba los puntos en el HUD y que no se suman ' +
            'por cada impacto ni cuando se va fuera de pantalla. El barril puede destruir ' +
            'también el tronco. Pulsa Mostrar para el siguiente; flechas, pausa y Repetir.';
    },
    'JG-91'(scene) {
        cases['JG-74'](scene);
        const params = new URLSearchParams(location.search);
        const count = Number(params.get('soldiers')) || 8;
        assert([4, 8, 24].includes(count), 'Prueba con 4, 8 o 24 soldados.');
        clearRoadSection(); clearSpikeStrip(); clearSoldierPowerups();
        match.waveObjects = [];
        match.lastSpawn = Infinity;
        match.zombiesSpawned = 0;
        match.zombiesPerWave = 1;
        nextLightObstacleAt = Infinity;
        match.soldierLimit = 24;
        match.numSoldiers = count;
        match.lives = Math.max(8, match.lives);
        livesText.setText('Lives: ' + match.lives);
        updateSoldiersFormation.call(scene);
        updateSoldierCountDisplay();
        const descriptor = { laneOffset: 1, columns: 3, rows: 3, offsetY: -50 };
        assert(spawnRoadSection.call(scene, 'tunnel', 1, 3, descriptor), 'Túnel no disponible.');
        roadSection.y = 100;
        roadSection.tunnelSpike.shape.y = roadSection.y + descriptor.offsetY;
        drawRoadSection();
        const status = document.createElement('p');
        document.getElementById('replay').after(status);
        scene.events.on('postupdate', () => {
            status.textContent = `Soldados ${match.numSoldiers}/24; bajas por pinchos ${match.spikeLosses}; ` +
                `carril peligroso ${roadSection?.tunnelSpike?.lane + 1 || 'superado'}.`;
        });
        game.loop.wake();
        return `Túnel con pinchos en el carril 3: ${count} soldados y capacidad máxima de 24. ` +
            'Mantén la formación fuera del asfalto rojo; puedes atravesarlo para perder solo ' +
            'los soldados tocados. Flechas o arrastre; Esc para pausar y Repetir para reiniciar. ' +
            'Prueba también ?soldiers=4, ?soldiers=8 o ?soldiers=24 y ?formation=compact/wide.';
    },
    'JG-113'(scene) {
        const detail = cases['JG-94'](scene);
        let offered = false;
        scene.events.on('postupdate', () => {
            if (!offered && match.bossRewardPending && bossRewardOverlay) {
                offered = true;
                match.bossRewardOptions = ['turret', 'damage'];
                bossRewardOverlay.destroy();
                bossRewardOverlay = createBossRewardOverlay.call(scene, match.bossRewardOptions);
            }
        });
        return detail + ' Tras derrotar al jefe elige TORRETA, toca uno de los cinco carriles ' +
            '(o pulsa 1-5), esquiva obstaculos con la formacion y observa que la torreta sigue fija. ' +
            'Los pinchos no la dañan; las paredes del tunel y los cortes si. Repite la semilla.';
    },
    'JG-105'(scene) {
        const detail = cases['JG-74'](scene);
        match.currentWave = Number(new URLSearchParams(location.search).get('wave')) || 12;
        match.soldierLimit = Math.max(match.soldierLimit, 8);
        match.numSoldiers = Math.max(match.numSoldiers, 8);
        updateSoldiersFormation.call(scene);
        match.bulletDamage = Math.max(match.bulletDamage, 3);
        match.zombiesSpeed = Math.min(match.zombiesSpeed, 2);
        spawnZombie.call(scene, 'medic', getLaneCenter(2));
        spawnZombie.call(scene, 'tough', getLaneCenter(2));
        const [medic, patient] = zombies.children.entries.slice(-2);
        medic.y = 120; patient.y = 145; patient.health = patient.maxHealth - 2;
        const expectedDrop = ZDWavePlanner.medicDropRoll(match.encounterSeed,
            match.currentWave, match.medicKills + 1) < 0.25 +
            (match.bossUpgrades.magnet ? 0.15 : 0);
        const replay = document.getElementById('replay');
        replay.hidden = false;
        replay.onclick = () => location.reload();
        const status = document.createElement('p');
        replay.after(status);
        scene.events.on('postupdate', () => {
            status.textContent = `Médicos abatidos: ${match.medicKills}; botiquines visibles: ` +
                powerups.children.entries.filter(p => p.active && p.powerupType === PICKUP_TYPES.MEDKIT).length;
        });
        return detail + ' El zombi verde lento cura al zombi cercano: prioriza dispararle. ' +
            (expectedDrop ? 'Esta semilla deja un botiquín al matarlo. ' :
                'Esta semilla no deja botiquín al matarlo. ') +
            'Muévete con flechas o arrastra, pausa y repite.';
    },
    'JG-106'(scene) {
        const detail = cases['JG-94'](scene);
        const controls = document.createElement('div');
        for (const [label, lane] of [['Cerrar lateral izquierdo', 0],
            ['Cerrar lateral derecho', ZOMBIE_SPAWN_LANES - 1]]) {
            const button = document.createElement('button');
            button.textContent = label;
            button.onclick = () => {
                activateClosedLane.call(scene, lane);
                controls.querySelectorAll('button').forEach(control => { control.disabled = true; });
            };
            controls.append(button);
        }
        document.getElementById('replay').after(controls);
        return detail + ' Cada jefe cambia de dirección y ritmo por separado. ' +
            'Cierra un lateral y comprueba que ninguno invade el carril cerrado; repite la semilla.';
    },
    'JG-107'(scene) {
        const detail = cases['JG-74'](scene);
        const wave = Number(new URLSearchParams(location.search).get('wave')) || 1;
        match.currentWave = wave;
        match.medkitSpawnedThisWave = false;
        let seed = 1;
        for (; seed <= 2000; seed++) {
            match.encounterRandomState = seed;
            planWaveObjects();
            if (match.waveObjects.some(event => event.card === 'medkit_roll')) break;
        }
        assert(seed <= 2000, 'Debe haber una semilla que ofrece botiquín.');
        const medkit = match.waveObjects.find(event => event.card === 'medkit_roll');
        updateWaveObjects.call(scene, Math.max(simulationTime(), medkit.due));
        assert(medkit.done && hasPickup(PICKUP_TYPES.MEDKIT), 'Debe aparecer el botiquín.');
        const replay = document.getElementById('replay');
        replay.hidden = false;
        replay.onclick = () => location.reload();
        return detail + ` Ronda ${wave}, semilla ${seed}: botiquín visible desde el comienzo. ` +
            'Muévete para recogerlo; pierde vida y repite. Imán añade 15 puntos a la probabilidad.';
    },
    'JG-108'(scene) {
        assert(!Object.hasOwn(BOSS_REWARDS, 'escort'), 'Escolta no debe existir.');
        return cases['JG-94'](scene) + ' Comprueba las recompensas sin Escolta.';
    },
    'JG-95'(scene) {
        const detail = cases['JG-94'](scene);
        const params = new URLSearchParams(location.search);
        const effect = params.get('effect');
        if (effect === 'shoulder') {
            const controls = document.createElement('div');
            for (const [label, lane] of [['Cerrar izquierda', 0],
                ['Cerrar derecha', ZOMBIE_SPAWN_LANES - 1]]) {
                const button = document.createElement('button');
                button.type = 'button';
                button.textContent = label;
                button.onclick = () => {
                    match.bossUpgrades.shoulder = 1;
                    activateClosedLane.call(scene, lane);
                    controls.querySelectorAll('button').forEach(control => control.disabled = true);
                };
                controls.append(button);
            }
            document.getElementById('replay').after(controls);
        }
        if (effect && BOSS_REWARDS[effect] && !['damage', 'speed', 'shoulder'].includes(effect)) {
            const button = document.createElement('button');
            button.type = 'button';
            button.textContent = 'Activar ' + BOSS_REWARDS[effect].label.replace('\n', ' ');
            button.onclick = () => {
                match.bossUpgrades[effect] = Math.min(1, (match.bossUpgrades[effect] || 0) + 1);
                if (effect === 'reinforcement') match.soldierLimit = Math.min(MAX_SOLDIERS,
                    match.soldierLimit + 1);
                updateSoldierCountDisplay();
                button.disabled = true;
            };
            document.getElementById('replay').after(button);
        }
        return detail + (effect === 'magnet'
            ? ' Activa el imán y termina la ronda jefe: con esta semilla la ronda 26 ' +
                'planifica dos cajas de loot. A lo largo de más rondas aumentan también ' +
                'las entradas de botiquines y exploradores reclutables. '
            : '') + (effect === 'shoulder'
            ? ' Pulsa Cerrar izquierda o Cerrar derecha: aparece el guardarraíl de inmediato. '
            : ' ') + 'Las dos opciones dependen de la semilla. Usa ?effect=poison ' +
            'o el nombre inglés de otra mejora para activarla y probar su efecto; ' +
            'repite con la misma semilla para comparar.';
    },
    async 'PO-37'(scene) {
        clearSoldierPowerups(); clearRoadSection(); clearBarricade.call(scene);
        match.waveObjects = [];
        match.lastSpawn = Infinity;
        nextLightObstacleAt = Infinity;
        match.numSoldiers = Math.min(match.soldierLimit, 4);
        match.bulletDamage = 3;
        updateSoldiersFormation.call(scene);
        updateSoldierCountDisplay();
        updateStatsDisplay();
        spawnZombie.call(scene, 'normal', GAME_WIDTH / 2);

        const simulated = !(location.protocol === 'https:' ||
            (location.hostname === 'localhost' && location.port === '8788'));
        if (simulated) {
            let sample = [{ name: 'Ana', score: 100 }, { name: 'Luis', score: 90 }];
            window.zroadRecordsReviewApi = async (_url, options = {}) => {
                if (options.method === 'POST') {
                    const { name, score } = JSON.parse(options.body);
                    sample = [...sample, { name, score }].sort((a, b) => b.score - a.score).slice(0, 5);
                    const position = sample.findIndex(row => row.name === name && row.score === score) + 1;
                    return { ok: true, json: async () => ({ records: sample,
                        listed: position > 0, position }) };
                }
                return { ok: true, json: async () => ({ records: sample }) };
            };
        }

        await new Promise((resolve, reject) => {
            const script = document.createElement('script');
            script.src = '../src/records.js';
            script.onload = resolve;
            script.onerror = () => reject(Error('No se pudo cargar el ranking.'));
            document.head.append(script);
        });
        window.zroadRecords.subscribe(renderRanking);
        const replay = document.getElementById('replay');
        replay.hidden = false;
        replay.textContent = 'Repetir revisión';
        replay.onclick = () => location.reload();
        const finish = document.createElement('button');
        finish.type = 'button';
        finish.textContent = 'Mostrar menú de fin de partida';
        replay.after(finish);
        finish.onclick = () => {
            if (match.gameOver) return;
            const score = Math.max(0, Math.min(1_000_000,
                Number(new URLSearchParams(location.search).get('score')) || 120));
            match.score = score;
            updateScoreDisplay();
            triggerGameOver.call(scene);
            finish.hidden = true;
        };
        game.loop.wake();
        return 'Mueve los soldados y dispara. Pulsa «Mostrar menú de fin de partida»; ' +
            'escribe un nombre de 2 a 20 caracteres en el resumen y pulsa Guardar marca. ' +
            (simulated ? 'Esta prueba local simula la publicación: no envía datos al ranking mundial. ' :
                'Esta prueba usa la API de ranking del servidor. ') +
            'Puedes reiniciar con ESPACIO o pulsando el botón del juego.';
    },
    'JG-101'(scene) {
        const detail = cases['JG-93'](scene);
        const replay = document.getElementById('replay');
        const lose = document.createElement('button');
        lose.textContent = 'Perder un soldado';
        replay.after(lose);
        lose.onclick = () => {
            if (match.numSoldiers <= 1) return;
            match.numSoldiers--;
            updateSoldiersFormation.call(scene);
            updateSoldierCountDisplay();
        };
        return detail + ' Compacta antes de llegar al borde, compacta allí otra etapa ' +
            'y aléjate: debe conservar la etapa anterior. Pierde un soldado con el botón ' +
            'y comprueba que no vuelve a la formación abierta.';
    },
    'JG-93'(scene) {
        const count = Number(new URLSearchParams(location.search).get('soldiers')) || 16;
        assert([4, 8, 16, 24].includes(count), 'Prueba con 4, 8, 16 o 24 soldados.');
        clearSoldierPowerups(); clearRoadSection(); clearBarricade.call(scene);
        match.waveObjects = [];
        match.lastSpawn = Infinity;
        nextLightObstacleAt = Infinity;
        match.soldierLimit = MAX_SOLDIERS;
        match.numSoldiers = count;
        updateSoldiersFormation.call(scene);
        updateSoldierCountDisplay();
        const replay = document.getElementById('replay');
        replay.hidden = false;
        replay.textContent = 'Repetir formación';
        replay.onclick = () => location.reload();
        const next = document.createElement('button');
        next.textContent = 'Probar otro tamaño';
        replay.after(next);
        next.onclick = () => {
            const url = new URL(location.href);
            url.searchParams.set('soldiers', String(({ 4: 8, 8: 16, 16: 24, 24: 4 })[count]));
            location.href = url.href;
        };
        const status = document.createElement('p');
        next.after(status);
        scene.events.on('postupdate', () => {
            status.textContent = `${match.numSoldiers} soldados · ` +
                `filas ${getFormationRows(match.numSoldiers, match.edgeFormationStep).join('-')} · ` +
                `etapa ${match.edgeFormationStep}`;
        });
        game.loop.wake();
        return 'Flecha arriba o deslizamiento hacia arriba: compacta una etapa. ' +
            'Flecha abajo o deslizamiento hacia abajo: deshace una etapa. ' +
            'Arrastra horizontalmente para mover la formación; también funcionan las reglas de los bordes. ' +
            'Cambia entre 4, 8, 16 y 24 soldados, pausa con Esc y repite.';
    },
    'JG-99'(scene) {
        cases['JG-86'](scene);
        // Mismo túnel y semilla que JG-86, sin enemigos para seguir los disparos.
        match.lastSpawn = Infinity;
        roadSection.y = 90;
        roadSection.previousY = roadSection.y;
        drawRoadSection();
        document.getElementById('replay').textContent = 'Repetir disparos';
        game.loop.wake();
        return 'Disparo automático: mueve la formación con flechas o arrastre hacia la pared ' +
            'lateral del túnel y observa que las balas desaparecen al tocar la roca. ' +
            'Apunta por el carril abierto para comprobar que siguen avanzando. ' +
            'Prueba ambos lados con el botón, pausa con Esc y repite la misma semilla.';
    },
    'JG-86'(scene) {
        const params = new URLSearchParams(location.search);
        const lane = params.get('side') === 'right' ? 2 : 0;
        const obstacle = ['tunnel', 'rail', 'gate'].includes(params.get('obstacle'))
            ? params.get('obstacle') : 'tunnel';
        clearSoldierPowerups(); clearRoadSection(); clearBarricade.call(scene);
        match.currentWave = 8;
        match.zombiesPerWave = 24;
        match.currentZombieHealth = ZOMBIE_BASE_HEALTH + 7 * ZOMBIE_HEALTH_PER_WAVE;
        match.encounterRandomState = Number(params.get('seed')) || 86;
        match.waveStartedAt = simulationTime();
        planWaveObjects();
        match.waveObjects = [];
        match.lastSpawn = simulationTime() + ENTRY_WARNING_MS;
        nextLightObstacleAt = Infinity;
        if (obstacle === 'gate') {
            spawnSoldierPowerup.call(scene, lane ? 4 : 0, GATE_WIDTHS[0]);
            assert(soldierPowerups.length, 'No se pudo crear la puerta.');
        } else {
            assert(spawnRoadSection.call(scene, obstacle, lane, 3), 'No se pudo crear el tramo.');
        }
        prepareAdvancedEncounterReview(scene);
        waveText.setText('Wave: 8');
        const replay = document.getElementById('replay');
        replay.hidden = false; replay.textContent = 'Repetir tunel'; replay.onclick = () => location.reload();
        const opposite = document.createElement('button');
        opposite.textContent = lane ? 'Tunel a la izquierda' : 'Tunel a la derecha';
        replay.after(opposite);
        opposite.onclick = () => {
            const next = new URL(location.href);
            next.searchParams.set('side', lane ? 'left' : 'right');
            location.href = next.href;
        };
        const nextObstacle = document.createElement('button');
        nextObstacle.textContent = 'Cambiar obstáculo';
        opposite.after(nextObstacle);
        nextObstacle.onclick = () => {
            const next = new URL(location.href);
            next.searchParams.set('obstacle', { tunnel: 'rail', rail: 'gate', gate: 'tunnel' }[obstacle]);
            location.href = next.href;
        };
        const status = document.createElement('p');
        nextObstacle.after(status);
        scene.events.on('postupdate', () => {
            const nextX = getNextZombieX();
            status.textContent = (match.lastSpawn === Infinity ? 'Sin enemigos; dispara a ambas paredes. ' :
                `Entradas ${match.zombiesSpawned}/${match.zombiesPerWave}; `) +
                `aviso ${nextX === null ? 'esperando hueco' : Math.round(nextX)}; ` +
                `${{ tunnel: 'túnel', rail: 'guardarraíl', gate: 'puerta' }[obstacle]} ${lane ? 'derecha' : 'izquierda'}`;
        });
        game.loop.wake();
        return 'Ronda 8 asistida: apunta con flechas o arrastre al carril anunciado. ' +
            'Alterna túnel, guardarraíl y puerta: los zombis entran por arriba sin quedar ocultos. ' +
            'Cambia de lado, pausa con Esc y repite la misma semilla.';
    },
    'JG-88'(scene) {
        const detail = cases['JG-74'](scene);
        if (isBossWave()) {
            match.zombiesPerWave = Math.min(BOSS_MAX_SIMULTANEOUS,
                1 + Math.floor((match.currentWave - BOSS_WAVE) / 10));
            match.encounterRandomState = match.encounterSeed;
            planWaveObjects();
        }
        prepareAdvancedEncounterReview(scene);
        const status = document.createElement('p');
        document.getElementById('replay').after(status);
        scene.events.on('postupdate', () => {
            status.textContent = `Ronda ${match.currentWave}; entradas ${match.zombiesSpawned}/${match.zombiesPerWave}; ` +
                `proximo intervalo ${match.spawnInterval} ms; cartas ` +
                match.waveObjects.map(event => event.card).join(', ');
        });
        return detail + ' Observa entradas de un zombi cada vez, sin parejas ni cartas de horda. ' +
            'Las variantes, objetos y el jefe siguen en el plan de la semilla. ' +
            'Para rondas avanzadas se ajustan dano, velocidad enemiga y soldados.';
    },
    'JG-94'(scene) {
        const detail = cases['JG-76'](scene);
        match.soldierLimit = Math.max(match.soldierLimit, 8);
        prepareAdvancedEncounterReview(scene);
        match.bulletDamage = Math.max(1,
            Math.ceil((match.currentZombieHealth +
                ZOMBIE_TYPES.boss.bonusHealth * (match.currentWave / BOSS_WAVE)) / 80));
        match.zombiesSpeed = Math.min(match.zombiesSpeed, 1.5);
        match.lives = Math.max(match.lives, 8);
        livesText.setText('Lives: ' + match.lives);
        match.waveObjects = [];
        nextLightObstacleAt = Infinity;
        updateStatsDisplay();
        const status = document.createElement('p');
        document.getElementById('replay').after(status);
        scene.events.on('postupdate', () => {
            status.textContent = match.bossRewardPending
                ? 'Juego detenido: toca una mejora o pulsa 1 / 2.'
                : `Ronda ${match.currentWave} · Daño ${match.bulletDamage} · ` +
                    `Cadencia +${match.permanentFireRateBonus} · Soldados ${match.numSoldiers}`;
        });
        return detail + ' Al derrotar a todos los jefes se detiene el juego: elige una sola mejora ' +
            'con toque o teclas 1/2 y continúa en la siguiente ronda. Repite para elegir la otra; ' +
            'la asistencia ajusta daño, velocidad y soldados para sobrevivir mientras apuntas.';
    },
    'JG-89'(scene) {
        const limit = Number(new URLSearchParams(location.search).get('limit')) || 4;
        assert([4, 22, 24].includes(limit), 'Límites de revisión: 4, 22 o 24.');
        match.soldierLimit = limit;
        const detail = cases['JG-76'](scene);
        const status = document.createElement('p');
        document.getElementById('replay').after(status);
        scene.events.on('postupdate', () => {
            status.textContent = `Soldados ${match.numSoldiers} / ${match.soldierLimit} · ` +
                `Jefes derrotados en esta ronda: ${match.bossesDefeatedInWave}. ` +
                'La capacidad sube al derrotarlos a todos; no concede reclutas.';
        });
        return detail + ` Capacidad inicial de este escenario: ${limit}. ` +
            'Derrota la ronda de jefes para ganar 2 plazas (tope 24). ' +
            'Las variantes 22 y 24 simulan capacidad desbloqueada en rondas anteriores. ' +
            'Flechas o arrastre para apuntar, Esc/PAUSE para pausar y Repetir para restaurar el escenario.';
    },
    'JG-90'(scene) {
        const lethal = new URLSearchParams(location.search).get('gate') === 'lethal';
        clearSoldierPowerups();
        match.waveObjects = [];
        match.lastSpawn = Infinity;
        match.soldierLimit = 4;
        match.numSoldiers = lethal ? 4 : 2;
        updateSoldiersFormation.call(scene);
        updateSoldierCountDisplay();
        spawnSoldierPowerup.call(scene, 2, GATE_WIDTHS[0]);
        const gate = soldierPowerups[0];
        assert(gate, 'No se pudo crear la puerta de prueba.');
        gate.value = lethal ? -match.numSoldiers - 2 : 2;
        updateGateDisplay(gate);
        if (lethal) players.children.entries.forEach(soldier => { soldier.nextShotAt = Infinity; });
        const replay = document.getElementById('replay');
        replay.hidden = false;
        replay.textContent = 'Repetir puerta';
        replay.onclick = () => location.reload();
        game.loop.wake();
        return lethal
            ? 'La puerta muestra el valor negativo y GET -4, sin GAME OVER escrito en ella. Colocate debajo para recogerla: la partida termina. Los disparos se detienen en este escenario para conservar el valor mostrado. Flechas o arrastre, pausa y Repetir.'
            : 'La puerta muestra el valor positivo y los soldados que puedes ganar. Cruza para aumentar de 2 a un maximo de 4. Flechas o arrastre, pausa y Repetir.';
    },
    'JG-87'(scene) {
        const params = new URLSearchParams(location.search);
        const wave = Math.max(1, Number(params.get('wave')) || 12);
        clearSoldierPowerups(); clearBarricade.call(scene); clearRoadSection();
        powerups.clear(true, true);
        match.currentWave = wave;
        match.zombiesPerWave = INITIAL_ZOMBIES_PER_WAVE + (wave - 1) * ZOMBIES_PER_WAVE_INCREASE;
        match.currentZombieHealth = ZOMBIE_BASE_HEALTH + (wave - 1) * ZOMBIE_HEALTH_PER_WAVE;
        match.spawnInterval = Math.max(MIN_SPAWN_INTERVAL, BASE_SPAWN_INTERVAL - (wave - 1) * SPAWN_INTERVAL_REDUCTION);
        prepareAdvancedEncounterReview(scene);
        // Tres soldados permiten apuntar o dejar pasar la caja deliberadamente.
        match.numSoldiers = 3;
        updateSoldiersFormation.call(scene); updateSoldierCountDisplay();
        match.encounterRandomState = Number(params.get('seed')) || 87;
        match.waveStartedAt = simulationTime();
        planWaveObjects();
        match.waveObjects = match.waveObjects.filter(event => event.guaranteed);
        match.lastSpawn = Infinity;
        nextLightObstacleAt = Infinity;
        waveText.setText('Wave: ' + wave);
        const replay = document.getElementById('replay');
        replay.hidden = false; replay.textContent = 'Repetir caja y semilla';
        replay.onclick = () => location.reload();
        game.loop.wake();
        return 'Caja aislada de la ronda ' + wave + ': flechas o arrastre para apuntar. '
            + 'Disparo automático: abre la caja gris y revela su mejora; colócate debajo para recogerla. '
            + 'También puedes esquivarla y perderla; no se repone. Pausa con Esc o el botón del HUD. '
            + 'Repetir conserva carril, momento y contenido. Sin enemigos ni otros obstáculos en esta muestra. '
            + 'Añade ?wave=49&seed=87 para otra ronda; cada quinta ronda es de jefe y no ofrece caja. '
            + 'Pendientes revisión visual y móvil físico.';
    },
    'PO-36'(scene) {
        clearSoldierPowerups();
        match.waveObjects = [];
        match.lastSpawn = Infinity;
        const replay = document.getElementById('replay');
        replay.hidden = false;
        replay.textContent = 'Repetir arrastre';
        replay.onclick = () => location.reload();
        game.loop.wake();
        return 'Inicia el arrastre en la carretera, baja al espacio oscuro o al borde inferior '
            + 'y mueve a ambos lados. Suelta fuera y vuelve a tocar. Flechas, disparos y pausa activos; '
            + 'sin enemigos para repetir sin límite. Prueba vertical, horizontal y las barras del navegador. '
            + 'Pendientes revisión visual y móvil físico.';
    },
    'JG-85'(scene) {
        clearSoldierPowerups(); clearBarricade.call(scene);
        match.waveObjects = [];
        // Aísla la cadencia natural, sin enemigos: no modifica el generador de obstáculos.
        match.lastSpawn = Infinity;
        nextLightObstacleAt = simulationTime() + LIGHT_OBSTACLE_INTERVAL_MS;
        lightObstacleIndex = 0;
        const replay = document.getElementById('replay');
        replay.hidden = false;
        replay.textContent = 'Repetir obstáculos';
        replay.onclick = () => location.reload();
        game.loop.wake();
        return 'Conos y ruedas alternan desde la primera oleada. Apunta con flechas o arrastre: '
            + 'un disparo los rompe; si los esquivas, salen y aparece el siguiente. '
            + 'Esc pausa, Repetir reinicia. Muestra sin enemigos para observar la reposición; '
            + 'conservan colisiones por contacto. Pendientes aspecto visual y móvil físico.';
    },
    'JG-78'(scene) {
        clearSoldierPowerups();
        match.waveObjects = [];
        // Tramo aislado para observar todo el ciclo; las semillas se verifican en lógica.
        match.lastSpawn = simulationTime() + 20000;
        spawnRoadSection.call(scene, 'bridge', 2);
        roadSection.y = 100;
        drawRoadSection();
        const replay = document.getElementById('replay');
        replay.hidden = false;
        replay.textContent = 'Repetir puente';
        replay.onclick = () => location.reload();
        game.loop.wake();
        return 'Dispara al mecanismo gris para abrir el puente 4 s. Cruza o cambia de carril antes del cierre. Flechas o arrastre; pausa y Repetir. Los otros cuatro carriles siguen transitables.';
    },
    'JG-111'(scene) {
        cases['JG-78'](scene);
        match.lastSpawn = Infinity;
        // La barra de apertura y su vida son visibles desde el primer fotograma.
        roadSection.y = 0;
        roadSection.previousY = roadSection.y;
        drawRoadSection();
        const next = document.createElement('button');
        next.textContent = 'Siguiente puente';
        document.getElementById('replay').after(next);
        next.onclick = () => {
            if (match.gameOver) return;
            clearRoadSection();
            bullets.clear(true, true);
            spawnRoadSection.call(scene, 'bridge', 2);
            roadSection.y = 0;
            roadSection.previousY = roadSection.y;
            drawRoadSection();
        };
        return 'El puente avanza con la carretera. La barra delantera muestra 5/5 impactos; Siguiente puente muestra 6/6, 7/7... en la misma partida. Una vez abierto, cada disparo al interruptor posterior suma 0,2 s, sin superar 4 s restantes. Dispara varias veces para prolongar el paso; cambia de carril para dejarlo cerrar. Flechas o arrastre; pausa y Repetir.';
    },
    'JG-74'(scene) {
        const params = new URLSearchParams(location.search);
        const seed = Number(params.get('seed')) || match.encounterSeed;
        const advanced = params.get('stage') === 'advanced';
        match.encounterSeed = seed;
        match.encounterRandomState = seed;
        if (advanced) {
            match.currentWave = Number(params.get('wave')) || 12;
            match.zombiesPerWave = INITIAL_ZOMBIES_PER_WAVE +
                (match.currentWave - 1) * ZOMBIES_PER_WAVE_INCREASE;
            match.currentZombieHealth = ZOMBIE_BASE_HEALTH +
                (match.currentWave - 1) * ZOMBIE_HEALTH_PER_WAVE;
            match.zombiesSpeed = 2 + (match.currentWave - 1) * ZOMBIE_SPEED_PER_WAVE;
            match.spawnInterval = Math.max(MIN_SPAWN_INTERVAL,
                BASE_SPAWN_INTERVAL - (match.currentWave - 1) * SPAWN_INTERVAL_REDUCTION);
            match.encounterExposure = { gate: 2, upgrade: 2, spikes: 2,
                barricade: 2, road: 2, medkit: 2, scout: 2, fast: 2, tough: 2 };
            match.waveStartedAt = simulationTime();
            match.lastSpawn = simulationTime() + ENTRY_WARNING_MS;
            planWaveObjects();
            waveText.setText('Wave: ' + match.currentWave);
            updateEntryWarning(simulationTime());
        }
        const replay = document.getElementById('replay');
        replay.hidden = false;
        replay.textContent = 'Repetir semilla ' + seed;
        replay.onclick = () => location.reload();
        const another = document.createElement('button');
        another.textContent = 'Probar otra semilla';
        replay.after(another);
        another.onclick = () => {
            const next = new URL(location.href);
            next.searchParams.set('seed', String((seed + 1) >>> 0));
            location.href = next.href;
        };
        const stage = document.createElement('button');
        stage.textContent = advanced ? 'Jugar introducción' : 'Jugar presión avanzada';
        another.after(stage);
        stage.onclick = () => {
            const next = new URL(location.href);
            next.searchParams.set('stage', advanced ? 'intro' : 'advanced');
            next.searchParams.set('seed', String(seed));
            location.href = next.href;
        };
        const telemetry = document.createElement('p');
        stage.after(telemetry);
        scene.events.on('postupdate', () => {
            telemetry.textContent = `Semilla ${seed} · Oleada ${match.currentWave} · ` +
                `Entradas ${match.waveObjects.map(event => event.card +
                    (event.done ? event.cancelled ? ' (cancelada)' : ' ✓' : ' …')).join(', ') || 'respiro'}`;
        });
        game.loop.wake();
        return `Semilla ${seed}; ${advanced ? 'presión avanzada' : 'introducción'}. ` +
            'Flechas o arrastre para moverte, Esc para pausar. Repite o cambia la semilla para comparar encuentros.';
    },
    'JG-77'(scene) {
        return cases['JG-88'](scene); // JG-88: el señuelo se desactivó con las hordas.
    },
    'JG-76'(scene) {
        const detail = cases['JG-74'](scene);
        const wave = match.currentWave;
        assert(isBossWave(wave), 'Elige una oleada múltiplo de cinco.');
        clearSoldierPowerups();
        match.zombiesPerWave = Math.min(BOSS_MAX_SIMULTANEOUS,
            1 + Math.floor((wave - BOSS_WAVE) / 10));
        match.encounterRandomState = match.encounterSeed;
        planWaveObjects();
        prepareAdvancedEncounterReview(scene);
        const status = document.createElement('p');
        document.getElementById('replay').after(status);
        scene.events.on('postupdate', () => {
            status.textContent = `Oleada ${match.currentWave} · Semilla ${match.encounterSeed} · ` +
                `Jefes ${match.zombiesPerWave} (${match.zombiePlan.map(e => e.style).join(', ')}) · ` +
                `Proyectiles ${bossShots.length} · Soldados ${match.numSoldiers} · DMG ${match.bulletDamage}`;
        });
        return detail + ' Esquiva los disparos, observa los patrones y repite la misma semilla.';
    },
    'JG-79'(scene) {
        const detail = cases['JG-74'](scene);
        prepareAdvancedEncounterReview(scene);
        if ([1, 2].includes(match.encounterSeed) && match.currentWave >= 74 && !isBossWave())
            assert(match.waveObjects.length > 6,
                'Esta oleada larga debe ofrecer más de seis objetos con la semilla indicada.');
        const telemetry = document.createElement('p');
        document.getElementById('replay').after(telemetry);
        scene.events.on('postupdate', () => {
            const events = match.waveObjects;
            telemetry.textContent = `Objetos previstos: ${events.length} · Visibles: ${events.filter(e => e.seen).length} · ` +
                events.map(e => `${e.type}${e.obstacleKind ? ':' + e.obstacleKind : ''}` +
                    `${e.roadKind ? ':' + e.roadKind : ''}`).join(', ');
        });
        return detail + ` Asistencia: ${match.numSoldiers} soldados, DMG ${match.bulletDamage}, ` +
            `velocidad zombi ${match.zombiesSpeed}. Observa las variantes y repite la semilla.`;
    },
    'JG-81'(scene) {
        const detail = cases['JG-74'](scene);
        const seed = Number(new URLSearchParams(location.search).get('seed')) || 54;
        match.encounterExposure = {};
        match.encounterLastSeen = {};
        match.encounterRandomState = seed;
        planWaveObjects();
        prepareAdvancedEncounterReview(scene);
        const expected = { 3: 'spikes', 4: 'barrier', 6: 'road' }[match.currentWave];
        if (expected && ({ 3: 48, 4: 51, 6: 54 })[match.currentWave] === seed)
            assert(match.waveObjects.some(event => event.card === expected),
                `La semilla ${seed} debe ofrecer ${expected} desde la oleada ${match.currentWave}.`);
        const panel = document.createElement('p');
        document.getElementById('replay').after(panel);
        const carry = document.createElement('button');
        carry.textContent = 'Terminar pronto esta oleada';
        panel.after(carry);
        carry.onclick = () => {
            const oldWave = match.currentWave;
            const pending = match.waveObjects.find(e => !e.done) || {
                type: 'road', card: 'road', cost: 2, progress: 0.8,
                due: simulationTime() + 9000, expires: simulationTime() + 16000,
                retryAt: 0, done: false, lane: 1, roadKind: 'tunnel',
                offeredWave: oldWave, layout: { pressureLane: 1, rewardLane: 1 }
            };
            pending.due = simulationTime() + 9000;
            pending.expires = pending.due + ENCOUNTER_RETRY_LIMIT_MS;
            if (!match.waveObjects.includes(pending)) match.waveObjects.push(pending);
            advanceWave.call(scene);
            assert(match.waveObjects.includes(pending) && !pending.cancelled,
                'La entrada pendiente debe conservarse al adelantar la oleada.');
            panel.dataset.carry = `Entrada ${pending.type} pendiente de la oleada ${oldWave} conservada en ${match.currentWave}. `;
        };
        scene.events.on('postupdate', () => {
            panel.textContent = (panel.dataset.carry || '') + `Oleada ${match.currentWave} · ` +
                match.waveObjects.map(e => `${e.type}: ${e.seen ? 'visible' : e.done ? 'entró' : 'pendiente'}`).join(', ');
        });
        return detail + ` Asistencia: ${match.numSoldiers} soldados, DMG ${match.bulletDamage}, ` +
            `velocidad zombi ${match.zombiesSpeed}. Termina una oleada pronto para ver la entrada pendiente.`;
    },
    'JG-75'(scene) {
        match.currentWave = 8;
        match.zombiesPerWave = 28;
        match.waveObjects = [];
        match.lastSpawn = simulationTime() + ENTRY_WARNING_MS;
        waveText.setText('Wave: 8');
        const kind = new URLSearchParams(location.search).get('section') === 'tunnel' ? 'tunnel' : 'cut';
        spawnRoadSection.call(scene, kind, kind === 'cut' ? 2 : 1, 3);
        spawnSoldierPowerup.call(scene);
        const gate = soldierPowerups[0];
        assert(gate && !roadBlocksEntry({ x: gate.circle.x, y: gate.circle.y,
            width: gate.circle.width, height: gate.circle.height, speed: SOLDIER_POWERUP_SPEED }),
            'La puerta aparece sobre asfalto libre.');
        const replay = document.getElementById('replay');
        replay.hidden = false;
        replay.textContent = 'Repetir tramo ' + kind;
        replay.onclick = () => location.reload();
        const switchRoad = document.createElement('button');
        switchRoad.textContent = kind === 'cut' ? 'Probar túnel' : 'Probar corte';
        replay.after(switchRoad);
        switchRoad.onclick = () => {
            const next = new URL(location.href);
            next.searchParams.set('section', kind === 'cut' ? 'tunnel' : 'cut');
            location.href = next.href;
        };
        game.loop.wake();
        return 'Mueve la formación y recoge la puerta mientras bajan zombis. ' +
            'Comprueba que las entradas y los nuevos soldados respetan el asfalto y las paredes.';
    },
    'JG-73'(scene) {
        assert(BULLET_SPEED === 900 && BULLET_HEIGHT > BULLET_SPEED / SIMULATION_HZ,
            'La estela debe cubrir el salto entre fotogramas.');
        assert(match.currentFireRate === BASE_FIRE_RATE, 'La cadencia inicial ha cambiado.');
        assert(players.children.entries.length === 1, 'La prueba debe comenzar con un solo tirador.');
        clearSoldierPowerups();
        match.waveObjects = [];
        const replay = document.getElementById('replay');
        replay.hidden = false;
        replay.textContent = 'Reiniciar prueba de un soldado';
        replay.onclick = () => location.reload();
        const counter = document.createElement('p');
        counter.setAttribute('role', 'status');
        replay.after(counter);
        const refresh = () => {
            if (!counter.isConnected) return;
            counter.textContent = `Tiradores: ${players.children.entries.length} · Balas en pantalla: ${bullets.children.entries.filter(bullet => bullet.active).length}`;
            requestAnimationFrame(refresh);
        };
        refresh();
        game.loop.wake();
        return 'Prueba jugable con un solo soldado y sin puerta de refuerzo. Muévete entre carriles, pausa y reinicia para comparar balas. La cadencia inicial es de 250 ms y la velocidad 900 px/s.';
    },
    'JG-69'(scene) {
        result.style.whiteSpace = 'pre-wrap';
        result.style.overflowWrap = 'anywhere';
        return prepareCarAmmoReview(scene);
    },
    'PO-33'(scene) {
        result.style.whiteSpace = 'pre-wrap';
        result.style.overflowWrap = 'anywhere';
        return prepareRoadSectionsReview(scene);
    },
    'JG-68'(scene) { return prepareMedkitReview(scene); },
    'PO-32'(scene) {
        result.style.whiteSpace = 'pre-wrap';
        result.style.overflowWrap = 'anywhere';
        return prepareRoadObstaclesReview(scene);
    },
    'PO-31'(scene) {
        result.style.whiteSpace = 'pre-wrap';
        result.style.overflowWrap = 'anywhere';
        return prepareRoadReview(scene);
    },
    'JG-66'(scene) {
        result.style.whiteSpace = 'pre-wrap';
        result.style.overflowWrap = 'anywhere';
        game.loop.sleep();
        const report = checkBarrels(scene, assert);
        const replay = document.getElementById('replay');
        replay.hidden = false;
        replay.textContent = 'Repetir situación del barril';
        const telemetry = document.createElement('p');
        telemetry.id = 'barrelTelemetry';
        replay.after(telemetry);
        const prepare = () => {
            prepareBarrelReview(scene);
            game.loop.wake();
        };
        replay.onclick = prepare;
        scene.events.on('postupdate', () => {
            telemetry.textContent = 'Paso ' + match.simulationTick + ' · barril ' +
                (barrel?.health ?? 'detonado / fuera') + ' · zombis ' + match.zombiesInWave +
                ' · puntos ' + match.score + (match.gameOver ? ' · Game Over: repite' : '');
        });
        prepare();
        result.scrollIntoView();
        return report + '\nEscenario jugable activo. Flechas o arrastre para apuntar al barril lateral BOOM. ' +
            'Dos impactos lo detonan: espera a que se agrupe la cola dentro del círculo. ' +
            'La explosión rompe este tronco y libera al zombi superviviente; las puertas quedan intactas. ' +
            'Esc / PAUSE para pausar; usa Repetir para reiniciar.';
    },
    'JG-64'(scene) {
        game.loop.sleep();
        const reports = checkTacticalLayout(scene, assert);
        const replay = document.getElementById('replay');
        replay.hidden = false;
        replay.textContent = 'Jugar / repetir tesitura JG-64';
        const natural = document.createElement('button');
        natural.textContent = 'Jugar oleada 12 completa';
        replay.after(natural);
        const telemetry = document.createElement('p');
        natural.after(telemetry);
        const instructions = 'Flechas o arrastre para moverte; Esc pausa. Apunta al tronco para abrir la mejora o consérvalo para frenar al zombi. La puerta está en otro carril. Los pinchos van delante de la horda: dispara antes de tener que esquivarlos. Repite con el botón.';
        const prepare = (fullWave, paused) => {
            clearSoldierPowerups(); clearSpikeStrip(); clearBarricade.call(scene); clearScout();
            for (const zombie of [...zombies.children.entries]) removeZombie(zombie);
            bullets.clear(true, true); powerups.clear(true, true); players.clear(true, true);
            const rapidLabel = rapidFireText, soundLabel = soundText;
            resetGameState();
            rapidFireText = rapidLabel; soundText = soundLabel;
            match.gameStarted = true; match.numSoldiers = 8;
            updateSoldiersFormation.call(scene);
            updateSoldierCountDisplay(); updateScoreDisplay(); updateStatsDisplay();
            livesText.setText('Lives: 3'); rapidFireText.setText('');
            [gameOverText, restartText, finalBestScoreText, recordDifferenceText, finalStatsText, pauseLabel]
                .forEach(label => label.setVisible(false));
            recordProgressText.setVisible(true); pauseButton.setVisible(true).setText('PAUSE');
            entryMarker.setVisible(false); medkitMarker.setVisible(false);
            scene.physics.resume(); scene.tweens.resumeAll();
            if (fullWave) {
                match.currentWave = 11;
                match.zombiesSpeed = 2 + 10 * ZOMBIE_SPEED_PER_WAVE;
                advanceWave.call(scene);
            } else {
                match.currentWave = 6;
                match.currentZombieHealth = 6;
                match.zombiesSpeed = 2 + 5 * ZOMBIE_SPEED_PER_WAVE;
                match.zombiesPerWave = 2; match.zombiesSpawned = 2;
                match.lastSpawn = Infinity;
                waveText.setText('Wave: 6');
                moveSoldiers.call(scene, getLaneCenter(0) - GAME_WIDTH / 2);
                spawnSoldierPowerup.call(scene, 4);
                const gate = soldierPowerups[0];
                gate.circle.y = 430; gate.frame.y = 430; gate.text.y = 430;
                gate.value = -6; updateGateDisplay(gate);
                spawnBarricade.call(scene, 3);
                assert(barricade, 'Falta el tronco jugable');
                barricade.shape.y = 25;
                assert(spawnPowerup.call(scene, getLaneCenter(3), -15, PICKUP_TYPES.DAMAGE),
                    'Falta la mejora jugable');
                spawnZombie.call(scene, 'normal', getLaneCenter(3));
                zombies.children.entries.at(-1).y = -65;
                spawnSpikeStrip.call(scene, 0);
                assert(spikeStrip, 'Faltan pinchos en el carril de presión');
                spikeStrip.shape.y = 250;
                spawnZombie.call(scene, 'normal', getLaneCenter(0));
                zombies.children.entries.at(-1).y = 100;
            }
            if (paused) togglePause.call(scene);
            scene.update = update;
            game.loop.wake();
            result.textContent = 'PASS: JG-64 · Phaser ' + Phaser.VERSION +
                '\nPlanes 1–50; tráfico y mejoras tras troncos: ' + reports.join(', ') +
                '\n' + instructions + (paused ? '\nPreparado en pausa: pulsa Esc o Jugar.' : '');
        };
        replay.onclick = () => prepare(false, false);
        natural.onclick = () => prepare(true, false);
        scene.events.on('postupdate', () => {
            telemetry.textContent = 'Paso ' + match.simulationTick + ' · centro X ' +
                Math.round(players.children.entries[0]?.x ?? 0) + ' · soldados ' + match.numSoldiers +
                ' · daño ' + match.bulletDamage + ' · tronco ' + (barricade?.health ?? 'roto') +
                ' · ' + (match.gameOver ? 'Game Over: repite' : match.pausedAt !== null ? 'Pausa' : 'Jugando');
        });
        prepare(false, false);
        result.scrollIntoView();
        return instructions + '\nEscenario jugable activo. Pulsa Repetir para empezar de nuevo.';
    },
    'JG-65'(scene) {
        game.loop.sleep();
        const reports = checkWaveObjects(scene, assert);
        const lines = reports.map(report => 'Oleada ' + report.wave +
            (report.roll < 0.5 ? ' agrupada: ' : ' espaciada: ') +
            report.entries.map(entry => entry.type + '@' + (entry.at / 1000).toFixed(1) + 's').join(', ') +
            '; zombis: ' + report.zombies + '; simultáneos: ' + report.maxTogether);
        const replay = document.getElementById('replay');
        replay.hidden = false;
        replay.textContent = 'Ver oleada 15 (alternar reparto)';
        let grouped = true;
        replay.onclick = () => {
            clearSoldierPowerups(); clearSpikeStrip(); clearBarricade.call(scene);
            powerups.clear(true, true);
            for (const zombie of [...zombies.children.entries]) removeZombie(zombie);
            match.currentWave = 14; match.simulationTick = 0; match.lastSpawn = 0;
            const original = Math.random;
            try { Math.random = () => grouped ? 0.2 : 0.8; advanceWave.call(scene); }
            finally { Math.random = original; }
            grouped = !grouped;
            match.zombiesInWave = 1;
            const plan = match.waveObjects;
            const target = match.zombiesPerWave;
            let accumulator = 0;
            let finished = false;
            result.textContent = 'PASS: JG-65 · Phaser ' + Phaser.VERSION + '\n' + lines.join('\n') +
                '\nDemostración en curso. Enemigos retirados a media pantalla; soldados fuera del tablero para observar trayectorias.';
            scene.update = (_time, delta) => {
                if (finished) return;
                accumulator += Math.min(delta, MAX_FRAME_DELTA_MS);
                while (accumulator >= SIMULATION_STEP_MS && !finished) {
                    accumulator -= SIMULATION_STEP_MS;
                    match.simulationTick++;
                    updateWaveObjects.call(scene, simulationTime());
                    handleZombieSpawning.call(scene, simulationTime());
                    updateEntryWarning(simulationTime());
                    updateEntities.call(scene);
                    for (const zombie of [...zombies.children.entries]) if (zombie.y > 400) removeZombie(zombie);
                    if (plan.every(event => event.done) && match.zombiesSpawned === target) {
                        finished = true;
                        result.textContent += '\nDemostración terminada: seis entradas y generador completo.';
                    }
                }
            };
            game.loop.wake();
        };
        return lines.join('\n') + '\nBanco sin combate humano; usa el botón para ver las trayectorias en tiempo real.';
    },
    'JG-63'(scene) {
        game.loop.sleep();
        for (const count of [1, 9, 17, 24]) for (const value of [-30, 0, 3]) {
            match.numSoldiers = count;
            updateSoldiersFormation.call(scene);
            spawnSoldierPowerup.call(scene);
            const gate = soldierPowerups[0];
            gate.value = value;
            const front = players.children.entries[0];
            const top = Math.min(...players.children.entries.map(s => s.y - s.height / 2));
            gate.circle.setPosition(20, top - gate.circle.height / 2 - 2);
            updateEntities.call(scene);
            assert(gate.circle.alpha === 1, 'Debe seguir visible antes de superar la primera fila.');
            updateEntities.call(scene);
            assert(gate.passedFront && gate.circle.alpha < 1 && gate.circle.alpha > 0,
                'El desvanecimiento debe empezar en la primera fila.');
            assert(gate.frame.alpha === gate.circle.alpha && gate.text.alpha === gate.circle.alpha,
                'Fondo, marco y texto deben desvanecerse juntos.');
            for (const direction of [-1, 1]) {
                const back = players.children.entries.at(-1);
                gate.circle.setPosition(back.x + direction * 80, back.y);
                moveSoldiers.call(scene, direction * 160);
                assert(match.numSoldiers === count && !match.gameOver && soldierPowerups[0] === gate,
                    'Ninguna fila puede recoger por el lateral una puerta pasada.');
            }
            for (let tick = 0; tick < 90; tick++) updateEntities.call(scene);
            assert(match.numSoldiers === count && !match.gameOver,
                'La caída sobre filas posteriores tampoco debe recoger la puerta.');
            assert(gate.circle.alpha === 0 && gate.frame.alpha === 0 && gate.text.alpha === 0,
                'La puerta debe quedar invisible.');
            gate.circle.y = GAME_HEIGHT + 51;
            updateEntities.call(scene);
            assert(!gate.circle.active && !gate.frame.active && !gate.text.active,
                'La salida debe limpiar los tres objetos.');
        }
        for (const value of [-1, 0, 2]) {
            match.numSoldiers = 17;
            updateSoldiersFormation.call(scene);
            spawnSoldierPowerup.call(scene);
            const gate = soldierPowerups[0];
            const front = players.children.entries[0];
            gate.value = value;
            gate.circle.setPosition(front.x, front.y - front.height / 2 - gate.circle.height / 2 - 1);
            updateEntities.call(scene);
            assert(match.numSoldiers === 17 + value && !gate.circle.active,
                'La recogida frontal debe conservar el efecto de todos los valores.');
        }
        match.numSoldiers = 17;
        updateSoldiersFormation.call(scene);
        spawnSoldierPowerup.call(scene);
        const sample = soldierPowerups[0];
        const front = players.children.entries[0];
        sample.value = 3;
        updateGateDisplay(sample);
        sample.circle.setPosition(60, front.y - front.height / 2 - sample.circle.height / 2 - 1);
        for (let tick = 0; tick < 20; tick++) updateEntities.call(scene);
        assert(sample.circle.alpha > 0 && sample.circle.alpha < 1, 'Muestra a medio desvanecer.');
        match.pausedAt = 0;
        game.loop.wake();
        document.getElementById('game').scrollIntoView();
        return 'Primera fila: cierre y alpha progresiva sincronizada. Valores negativos/cero/positivos; 1/9/17/24 soldados; cruce lateral en ambos sentidos y caída por filas posteriores sin recogida; recogida frontal y limpieza correctas. Muestra a medio desvanecer. No certifica gestos táctiles reales.';
    },
    'JG-59'(scene) {
        game.loop.sleep();
        for (let wave = 1; wave <= 50; wave++) {
            match.currentWave = wave;
            const previous = soldierPowerups[0];
            spawnSoldierPowerup.call(scene);
            assert(soldierPowerups.length === 1, 'Debe haber una sola puerta, también cada tercera oleada.');
            if (previous) assert(!previous.circle.active && !previous.frame.active && !previous.text.active,
                'La puerta anterior debe limpiarse por completo.');
            const gate = soldierPowerups[0];
            assert(gate.circle.type === 'Rectangle' && gate.circle.height === 32 && gate.frame.height === 32,
                'Cuerpo y marco deben ser rectangulares y finos.');
            gate.circle.setPosition(260, 300);
            const value = gate.value;
            const miss = addBullet(scene, 260, 323);
            handleBulletCollisions.call(scene);
            assert(miss.active && gate.value === value, 'No debe impactar fuera de la altura visible.');
            miss.destroy();
            addBullet(scene, 260 + gate.circle.width / 2 + 2, 321);
            handleBulletCollisions.call(scene);
            handleBulletCollisions.call(scene);
            assert(gate.value === value + 1, 'La esquina rectangular debe aceptar exactamente un impacto.');
        }
        for (const count of [1, 17]) for (const direction of [-1, 1]) for (const drag of [false, true]) {
            match.numSoldiers = count;
            updateSoldiersFormation.call(scene);
            moveSoldiers.call(scene, 260 - (getFormationBounds(players.children.entries).left + getFormationBounds(players.children.entries).right) / 2);
            spawnSoldierPowerup.call(scene);
            const negative = soldierPowerups[0];
            const back = players.children.entries.reduce((last, item) => item.y > last.y ? item : last);
            negative.value = -30;
            negative.circle.setPosition(back.x + direction * 80, back.y);
            const steps = drag ? [direction * 160] : Array(32).fill(direction * 5);
            for (const step of steps) {
                moveSoldiers.call(scene, step);
                updateEntities.call(scene);
                assert(!match.gameOver && match.numSoldiers === count && soldierPowerups[0] === negative,
                    'Cruzar lateralmente una puerta negativa debe conservar la formación y la partida.');
            }
        }
        match.numSoldiers = 3;
        updateSoldiersFormation.call(scene);
        spawnSoldierPowerup.call(scene);
        const frontal = soldierPowerups[0];
        const front = players.children.entries[0];
        frontal.value = -1;
        frontal.circle.setPosition(front.x, front.y - front.height / 2 - frontal.circle.height / 2 - 1);
        updateEntities.call(scene);
        assert(match.numSoldiers === 2 && !frontal.circle.active,
            'La caída frontal de una puerta negativa debe seguir restando soldados.');
        match.numSoldiers = 1;
        updateSoldiersFormation.call(scene);
        spawnSoldierPowerup.call(scene);
        const gate = soldierPowerups[0];
        const soldier = players.children.entries[0];
        gate.value = 2;
        gate.circle.setPosition(soldier.x, soldier.y - soldier.height / 2 - gate.circle.height / 2 - 1);
        updateEntities.call(scene);
        assert(match.numSoldiers === 3 && soldierPowerups.length === 0 && !gate.frame.active,
            'La recogida debe sumar los refuerzos y limpiar la puerta.');
        match.currentWave = 1;
        spawnSoldierPowerup.call(scene);
        const sample = soldierPowerups[0];
        sample.circle.setPosition(260, 350);
        sample.frame.setPosition(260, 350);
        sample.text.setPosition(260, 350);
        sample.value = 2;
        updateGateDisplay(sample);
        const label = sample.text.getBounds();
        assert(label.width <= sample.circle.width && label.height <= sample.circle.height,
            'El valor y el efecto deben caber en la puerta estrecha.');
        match.pausedAt = 0;
        game.loop.wake();
        document.getElementById('game').scrollIntoView();
        return 'Oleadas 1–50: una puerta; altura 32 px; esquinas, impactos únicos y recogida correctos. Cruce lateral negativo seguro en ambos sentidos con 1/17 soldados; caída frontal conserva penalización. Muestra +2 visible.';
    },
    'JG-58'(scene) {
        game.loop.sleep();
        const measurements = [];
        for (let wave = 1; wave <= 50; wave++) {
            if (wave > 1) advanceWave.call(scene);
            assert(Math.abs(match.zombiesSpeed - (2 + (wave - 1) * 0.3 / 7)) < 1e-9,
                'La velocidad debe crecer suavemente en cada oleada.');
            if (![1, 8, 50].includes(wave)) continue;
            clearSoldierPowerups(); clearSpikeStrip(); clearBarricade.call(scene);
            for (const [type, multiplier] of [['normal', 1], ['fast', 1.65], ['tough', 0.7], ['boss', 0.35]]) {
                spawnZombie.call(scene, type);
                const zombie = zombies.children.entries.at(-1);
                const y = zombie.y;
                updateEntities.call(scene);
                assert(Math.abs(zombie.y - y - match.zombiesSpeed * multiplier) < 1e-9,
                    'Cada variante debe conservar su multiplicador de movimiento.');
                removeZombie(zombie);
            }
            measurements.push('Oleada ' + wave + ': ' + match.zombiesSpeed.toFixed(2) + ' px/paso');
        }
        resetGameState();
        assert(match.currentWave === 1 && match.zombiesSpeed === 2, 'Reiniciar debe recuperar la velocidad inicial.');
        return measurements.join('\n') + '\nVariantes y reinicio comprobados. Falta valorar la dificultad jugando.';
    },
    'JG-49': compareFormationHold,
    'JG-55': compareFormationHold,
    'JG-50'(scene) {
        const measurements = compareDragOpening(scene, assert);
        match.numSoldiers = 8;
        updateSoldiersFormation.call(scene);
        moveSoldiers.call(scene, -GAME_WIDTH, true);
        for (let i = 1; i < 4; i++) repositionFormationAtEdge.call(scene, -1, true);
        const group = players.children.entries;
        const rear = group.filter(s => s.y === group.at(-1).y);
        assert(rear.every((s, i) => !i || s.x - rear[i - 1].x >= SOLDIER_SPACING - 1e-6),
            'La segunda fila debe conservar la separación de los soldados.');
        scene.add.text(20, 270,
            'Comparación anterior por distancia\n20 px: 20 · 40 · 60 · 80\n15 px: 15 · 30 · 45 · 60\nDiferencia total: 20 px\n\nAhora JG-57 abre por tiempo\nmientras mantienes hacia dentro.',
            { fontSize: '18px', fill: '#ffffff', backgroundColor: '#152734' }).setDepth(20);
        return measurements + '. La formación 4-4 conserva su separación. JG-57 sustituye la apertura por distancia.';
    },
    'JG-53'(scene) {
        return checkAidWaves(scene, assert);
    },
    'JG-51'(scene) {
        clearSoldierPowerups();
        match.lastSpawn = Infinity;
        const runCrossing = (wave, count, moveToEdge = false) => {
            match.currentWave = wave - 1;
            advanceWave.call(scene);
            clearSoldierPowerups();
            match.numSoldiers = count;
            updateSoldiersFormation.call(scene);
            if (moveToEdge) moveSoldiers.call(scene, -GAME_WIDTH, true);
            const formationBefore = [...players.children.entries];
            const bulletsBefore = bullets.children.entries.length;
            const entry = match.waveStartedAt + SCOUT_ENTRY_MS;
            updateScout.call(scene, entry - SCOUT_WARNING_MS);
            if (wave === BOSS_WAVE) {
                updateScout.call(scene, entry);
                assert(!scoutWarning && !scout, 'La oleada del jefe excluye al explorador.');
                return;
            }
            const warning = scoutWarning;
            assert(warning?.active && !scout, 'El aviso debe aparecer antes del explorador.');
            updateScout.call(scene, entry);
            const actor = scout;
            assert(!warning.active && actor?.active, 'El explorador debe sustituir al aviso.');
            assert(wave % 2 ? actor.x < 0 : actor.x > GAME_WIDTH, 'Entrada por el lateral incorrecto.');
            assert(actor.texture === formationBefore[0].texture, 'Debe usar el aspecto de un soldado.');
            assert(actor.y < SCOUT_Y - 140, 'Debe entrar más arriba que antes.');
            let checkedShot = false;
            for (let frame = 1; scout && frame <= Math.ceil((GAME_WIDTH + PLAYER_WIDTH) / SCOUT_SPEED); frame++) {
                const beforeX = actor.x;
                const shotCount = bullets.children.entries.length;
                updateScout.call(scene, entry + frame * SIMULATION_STEP_MS);
                assert(Math.abs(actor.x - beforeX) < 3, 'Debe cruzar más despacio que antes.');
                if (bullets.children.entries.length > shotCount) {
                    const shot = bullets.children.entries.at(-1);
                    assert(scout === actor && shot.x === actor.x && shot.body.velocity.y === -BULLET_SPEED &&
                        shot.damage === match.bulletDamage, 'Debe disparar como soldado antes de incorporarse.');
                    if (!checkedShot) {
                        const countAfterShot = bullets.children.entries.length;
                        updateScout.call(scene, entry + (frame + 1) * SIMULATION_STEP_MS);
                        assert(bullets.children.entries.length === countAfterShot, 'Debe respetar la cadencia de disparo.');
                        frame++;
                        checkedShot = true;
                    }
                }
            }
            assert(!scout && !actor.active, 'El explorador debe desaparecer tras el rescate o la salida.');
            assert(checkedShot && bullets.children.entries.length > bulletsBefore, 'Debe disparar durante el cruce.');
            const shotsAfterCrossing = bullets.children.entries.length;
            updateScout.call(scene, entry + 10000);
            assert(!scout && !scoutWarning && bullets.children.entries.length === shotsAfterCrossing,
                'No debe reaparecer ni disparar tras el cruce.');
            const expected = moveToEdge ? count : Math.min(MAX_SOLDIERS, count + 1);
            assert(match.numSoldiers === expected && players.children.entries.length === expected,
                'La cantidad de soldados no coincide con el resultado del cruce.');
            if (moveToEdge) {
                assert(actor.x > GAME_WIDTH, 'El explorador debe haber salido por el lateral opuesto.');
            } else if (count === MAX_SOLDIERS) {
                assert(actor.x > 0 && actor.x < GAME_WIDTH, 'La formación completa debe recoger al explorador.');
                assert(formationBefore.every((soldier, index) => soldier === players.children.entries[index]),
                    'La formación completa debe conservar los mismos soldados.');
            }
        };
        runCrossing(1, 1);
        runCrossing(7, 1, true);
        runCrossing(4, MAX_SOLDIERS);
        runCrossing(BOSS_WAVE, MAX_SOLDIERS);
        return 'Entrada más alta, cruce más lento, aspecto de soldado y fuego durante el cruce. Aviso, rescate único, salida sin premio, formación completa y exclusión del jefe.';
    },
    async 'PO-21'(scene) {
        match.pausedAt = 0;
        match.powerupSpawnedThisWave = true;
        const soldier = players.children.entries[0];
        const gate = soldierPowerups[0];

        for (const reduced of [false, true]) {
            applyReducedMotion(reduced);
            const mode = reduced ? 'reducido' : 'completo';
            result.textContent = 'Movimiento ' + mode + ' · observa la barra de salud, la baja y la recogida';
            await new Promise(resolve => setTimeout(resolve, 700));

            const survivor = addZombie(scene, 100, 300);
            const defeated = addZombie(scene, 290, 360);
            survivor.health = survivor.maxHealth = 3;
            defeated.health = defeated.maxHealth = 1;
            survivor.healthBar.setPosition(survivor.x, survivor.y - survivor.height / 2 - 8);
            for (const part of [gate.circle, gate.frame, gate.text]) {
                part.setPosition(290 - gate.circle.width / 2 - 5, 360);
            }
            addBullet(scene, survivor.x, survivor.y).damage = 1;
            addBullet(scene, defeated.x, defeated.y).damage = 1;
            for (let i = 0; i < 6; i++) addBullet(scene, 55 + 56 * i, 480);
            const existing = new Set(scene.children.list);
            handleBulletCollisions.call(scene);
            assert(survivor.health === 2 && !defeated.active && bullets.children.entries.length === 6,
                'Deben quedar seis disparos, un zombi herido y otro eliminado.');

            const pickup = scene.add.image(soldier.x, soldier.y, 'powerup-' + PICKUP_TYPES.DAMAGE);
            pickup.powerupType = PICKUP_TYPES.DAMAGE;
            collectPowerup.call(scene, soldier, pickup);
            const effects = scene.children.list.filter(obj => !existing.has(obj) && obj.type === 'Arc');
            assert(survivor.healthBar.scaleX === 2 / 3 && !pickup.active,
                'La barra debe reflejar el impacto y la mejora debe recogerse.');
            assert(effects.length === (reduced ? 0 : 6),
                'Solo el modo completo debe mostrar cinco partículas y un anillo.');
            await waitFor(() => effects.every(effect => !effect.active), 'Los efectos deben desaparecer solos.');
            removeZombie(survivor);
            bullets.clear(true, true);
        }
        return 'Impacto en la barra de salud. Partículas de baja y anillo de recogida solo en modo completo. Recarga para repetir.';
    },
    'JG-28'(scene) {
        clearSoldierPowerups();
        match.currentWave = BOSS_WAVE - 1;
        match.lastSpawn = simulationTime();
        advanceWave.call(scene);
        assert(match.entryWarningLead === 2000 && entryMarker.visible &&
            entryMarker.text === 'BOSS INCOMING', 'El jefe debe anunciarse durante dos segundos.');
        const replay = document.getElementById('replay');
        replay.hidden = false;
        replay.textContent = 'Repetir aviso del jefe';
        replay.onclick = () => location.reload();
        game.loop.wake();
        return 'PO-35: aviso de 2 segundos de juego antes del jefe (antes 550 ms). ' +
            'Muévete con flechas o arrastre durante el aviso; Esc pausa también la cuenta atrás. ' +
            'El jefe entra, desciende y patrulla. Repite para comparar; sin asistencia de combate.';
    },
    'JG-40'(scene) {
        clearSoldierPowerups();
        match.currentWave = SPIKE_FIRST_WAVE;
        const center = GAME_WIDTH / 2;
        const warningY = 198;
        const profile = document.getElementById('game').dataset.formation;
        const outcomes = [];
        for (const count of [16, 24]) {
            const runRoute = delay => {
                clearSpikeStrip();
                match.numSoldiers = count;
                updateSoldiersFormation.call(scene);
                const start = getFormationBounds(players.children.entries);
                moveSoldiers.call(scene, center - (start.left + start.right) / 2);
                spawnSpikeStrip.call(scene);
                const strip = spikeStrip.shape;
                assert(strip.width === 48, 'La franja debe medir 48 px.');
                strip.setPosition(center, warningY);
                const losses = match.spikeLosses;
                const clearanceX = strip.x + strip.width / 2;
                let steps = 0;
                let tick = 0;
                for (; spikeStrip && match.spikeLosses === losses; tick++) {
                    if (tick >= delay && getFormationBounds(players.children.entries).left < clearanceX) {
                        moveSoldiers.call(scene, PLAYER_SPEED);
                        steps++;
                    }
                    updateSpikeStrip.call(scene);
                }
                return { saved: match.spikeLosses === losses, steps,
                    clearance: getFormationBounds(players.children.entries).left - clearanceX };
            };
            let safe = 0;
            let unsafe = Math.ceil((GAME_HEIGHT - warningY) / SPIKE_SPEED);
            assert(runRoute(safe).saved && !runRoute(unsafe).saved, 'Deben existir un inicio seguro y otro tardío.');
            while (unsafe - safe > 1) {
                const delay = Math.floor((safe + unsafe) / 2);
                if (runRoute(delay).saved) safe = delay;
                else unsafe = delay;
            }
            const { saved, steps, clearance } = runRoute(safe);
            assert(saved && clearance >= 0 && clearance < PLAYER_SPEED, 'La ruta debe terminar justo al lado de los pinchos.');
            outcomes.push(count + ' soldados: ' + (steps * PLAYER_SPEED) + ' px de desplazamiento, ' +
                clearance.toFixed(1) + ' px libres; maniobra ' + Math.round(steps * SIMULATION_STEP_MS) +
                ' ms, inicio como máximo ' + Math.round(safe * SIMULATION_STEP_MS) + ' ms tras el aviso simulado.');
        }
        return profile + '\n' + outcomes.join('\n');
    },
    'JG-29'(scene) {
        clearSoldierPowerups();
        match.currentWave = SPIKE_FIRST_WAVE;
        const profile = document.getElementById('game').dataset.formation;
        const outcomes = [];
        for (const count of [16, 24]) {
            clearSpikeStrip();
            match.numSoldiers = count;
            updateSoldiersFormation.call(scene);
            const group = players.children.entries;
            const { left, right } = getFormationBounds(group);
            const columns = new Set(group.map(s => s.x.toFixed(2))).size;
            const originalWidth = Math.round(right - left);
            moveSoldiers.call(scene, 130 - (left + right) / 2);
            spawnSpikeStrip.call(scene);
            assert(spikeStrip?.shape.width === 48, 'La franja debe tener el mismo ancho para ambas formaciones.');
            spikeStrip.shape.setPosition(260, 640);
            const losses = match.spikeLosses;
            moveSoldiers.call(scene, 260);
            assert(match.spikeLosses - losses === 8 && match.numSoldiers === count - 8,
                'La franja a la misma altura debe alcanzar una fila de ocho.');
            outcomes.push(count + ' soldados · ' + originalWidth + ' px de ancho · ' + columns +
                ' columnas de tiro · ' + match.numSoldiers + ' supervivientes');
        }
        clearSpikeStrip();
        return profile + ' · ' + outcomes.join(' / ');
    },
    'JG-36'(scene) {
        applyReducedMotion(true);
        match.numSoldiers = 4;
        updateSoldiersFormation.call(scene);
        moveSoldiers.call(scene, -GAME_WIDTH);
        const cue = formationHint;
        assert(cue?.active && cue.y === players.children.entries[3].y && !scene.tweens.isTweening(cue),
            'El contorno debe aparecer fijo alrededor de la fila recolocada.');
        moveSoldiers.call(scene, -10);
        assert(formationHint === cue, 'Un intento sin recolocación no debe activar otro contorno.');
        const clock = scene.time;
        clock.preUpdate();
        clock.update(clock.now + FORMATION_HINT_MS + 1, FORMATION_HINT_MS + 1);
        assert(!cue.active && !formationHint, 'El contorno debe desaparecer sin animación.');
        const current = players.children.entries[2];
        const target = getFormationSlots(4, 0, -1, 2)[2];
        const circle = scene.add.circle((current.x + target.x) / 2, (current.y + target.y) / 2, 3);
        soldierPowerups.push({ circle });
        repositionFormationAtEdge.call(scene, -1, true, false);
        assert(!formationHint && match.edgeFormationStep === 1, 'Una recolocación bloqueada no debe mostrar el contorno.');
        soldierPowerups.pop();
        circle.destroy();
        repositionFormationAtEdge.call(scene, -1, true, false);
        assert(formationHint?.width === PLAYER_WIDTH + SOLDIER_SPACING, 'El nuevo contorno debe rodear toda la segunda fila.');
    },
    'JG-37'(scene) {
        applyReducedMotion(true);
        match.currentWave = MEDKIT_FIRST_WAVE;
        spawnSpikeStrip.call(scene);
        loseLife.call(scene);
        spawnLanePickup.call(scene, PICKUP_TYPES.MEDKIT, undefined, true);
        const medkit = powerups.children.entries.find(p => p.powerupType === PICKUP_TYPES.MEDKIT);
        assert(medkit && medkitMarker.visible && medkitMarker.x === medkit.x && medkitMarker.text === '+ MEDKIT',
            'Debe mostrar la cruz en el carril real del botiquín en modo reducido.');
        match.currentWave = BOSS_WAVE;
        match.lastSpawn = ENTRY_WARNING_MS;
        match.entryWarningLead = ENTRY_WARNING_MS;
        updateEntryWarning(0);
        assert(entryMarker.visible && entryMarker.text === 'BOSS INCOMING' && spikeStrip.marker.visible &&
            medkitMarker.style.backgroundColor !== entryMarker.style.backgroundColor &&
            medkitMarker.style.backgroundColor !== spikeStrip.marker.style.backgroundColor,
            'La señal debe distinguirse de los avisos simultáneos del jefe y los pinchos.');
        medkit.y = PICKUP_ENTRY_Y + MEDKIT_MARKER_DISTANCE;
        updateEntities.call(scene);
        assert(!medkitMarker.visible && medkit.active, 'Al bajar el botiquín, su aviso debe desaparecer.');
    },
    'JG-38'(scene) {
        const types = PICKUP_TYPES;
        const counts = Array(3).fill(0);
        for (let i = 0; i < 100; i++) counts[pickPowerupType((i + 0.5) / 100)]++;
        assert(counts[types.DAMAGE] === 45 && counts[types.SPEED] === 45 && counts[types.RAPID_FIRE] === 10,
            'Daño y cadencia permanente deben tener prioridad.');
        const previous = Math.random;
        try {
            Math.random = () => 0.2;
            clearSoldierPowerups();
            const zombie = addZombie(scene, 100, 300);
            processBulletZombieHit.call(scene, addBullet(scene, zombie.x, zombie.y), zombie);
            assert(hasPickup(types.DAMAGE) && match.wavePowerupType === types.DAMAGE,
                'Una caída al matar debe usar el tipo elegido para la oleada.');
            advanceWave.call(scene);
            Math.random = () => 0.6;
            updateWaveObjects.call(scene, match.waveStartedAt + POWERUP_FALLBACK_MS);
            assert(hasPickup(types.SPEED) && match.wavePowerupType === types.SPEED,
                'El respaldo debe usar el mismo reparto ponderado.');
        } finally {
            Math.random = previous;
        }
        return '45% daño permanente · 45% cadencia permanente · 10% fuego rápido temporal.';
    },
    'JG-23'(scene) {
        match.numSoldiers = 4;
        updateSoldiersFormation.call(scene);
        if (reducedMotion) applyReducedMotion(false);
        const existing = new Set(scene.children.list);
        moveSoldiers.call(scene, -GAME_WIDTH);
        const rear = players.children.entries[3];
        const signal = scene.children.list.find(child => !existing.has(child));
        assert(signal && signal.x === rear.x && signal.y === rear.y && scene.tweens.isTweening(signal),
            'El destello debe aparecer donde se recoloca la fila trasera.');
        moveSoldiers.call(scene, 100);
        applyReducedMotion(true);
        moveSoldiers.call(scene, GAME_WIDTH);
        assert(match.edgeFormationStep === 1 && formationHint?.active && !scene.tweens.isTweening(formationHint),
            'Movimiento reducido debe conservar una señal fija en la fila trasera.');
    },
    'JG-30'(scene) {
        match.lastSpawn = Infinity;
        match.numSoldiers = 4;
        updateSoldiersFormation.call(scene);
        const rect = game.canvas.getBoundingClientRect();
        const mouse = (event, fraction) => game.canvas.dispatchEvent(new MouseEvent(event, {
            bubbles: true, button: 0, buttons: event === 'mouseup' ? 0 : 1,
            clientX: rect.left + fraction * rect.width, clientY: rect.top + rect.height * 0.8
        }));
        const advance = frames => {
            for (let i = 0; i < frames; i++) update.call(scene, 0, SIMULATION_STEP_MS);
        };
        const rows = () => {
            const soldiers = players.children.entries;
            const front = Math.min(...soldiers.map(soldier => soldier.y));
            return soldiers.filter(soldier => soldier.y === front).length;
        };
        for (const [edge, inside] of [[0.015, 0.25], [0.985, 0.75]]) {
            mouse('mousedown', 0.5);
            mouse('mousemove', edge);
            assert(rows() === 3, 'El arrastre real del ratón debe llevar la formación al borde en 3–1.');
            advance(10);
            mouse('mouseup', edge);
            advance(30);
            assert(rows() === 3, 'Soltar antes del plazo debe cancelar el 2–2.');
            mouse('mousedown', edge);
            mouse('mousemove', inside);
            assert(rows() === 4, 'Al arrastrar hacia dentro la formación debe volver a una fila.');
            mouse('mousemove', edge);
            assert(rows() === 3, 'Debe volver a 3–1 antes de pasar a 2–2.');
            if (edge < 0.5) {
                const current = players.children.entries[2];
                const target = getFormationSlots(4, 0, -1, 2)[2];
                const circle = scene.add.circle((current.x + target.x) / 2, (current.y + target.y) / 2, 3);
                soldierPowerups.push({ circle });
                match.simulationTick += 23;
                handlePlayersMovement.call(scene);
                assert(rows() === 3, 'Mantener el botón no debe recolocar por encima de una puerta.');
                soldierPowerups.pop();
                circle.destroy();
            } else {
                advance(23);
            }
            handlePlayersMovement.call(scene);
            assert(rows() === 2, 'Mantener el botón con el puntero quieto debe pasar a 2–2.');
            advance(25);
            assert(rows() === 2, 'La formación debe permanecer en 2–2.');
            mouse('mousemove', inside);
            advance(24);
            mouse('mouseup', inside);
            assert(rows() === 4, 'Al salir de 2–2 debe volver a una fila.');
            moveSoldiers.call(scene, GAME_WIDTH / 2 - players.children.entries.reduce((sum, s) => sum + s.x, 0) / 4);
        }
    },
    'JG-31'(scene) {
        assert(PLAYER_WIDTH === 16 && SOLDIER_SPACING === 20 && SOLDIER_ROW_GAP === 42,
            'Debe cargar la variante compacta de 16 px, separación de 20 px y 42 px entre filas.');
        for (const [count, rowCount] of [[16, 3], [24, 3]]) {
            match.numSoldiers = count;
            updateSoldiersFormation.call(scene);
            const group = players.children.entries;
            for (const delta of [-GAME_WIDTH, GAME_WIDTH]) {
                moveSoldiers.call(scene, delta);
                const { left, right } = getFormationBounds(group);
                const rows = [...new Set(group.map(s => s.y))];
                const rowGap = rowCount === 2 ? 42 : 40;
                assert(left >= -1e-6 && right <= GAME_WIDTH + 1e-6 &&
                    Math.abs(right - left - 156) < 1e-6 && rows.length === rowCount &&
                    rows.slice(1).every((y, index) => y - rows[index] === rowGap),
                    'El perfil debe mantener filas, separación y ancho de 156 px en ambos bordes.');
            }
        }
    },
    'JG-32'(scene) {
        for (let wave = 1; wave <= 6; wave++) {
            clearSoldierPowerups();
            clearSpikeStrip();
            clearBarricade.call(scene);
            const types = [];
            let firstX;
            while (match.zombiesSpawned < match.zombiesPerWave) {
                handleZombieSpawning.call(scene, match.lastSpawn + 1);
                const zombie = zombies.children.entries[0];
                assert(zombie, 'Debe aparecer el siguiente enemigo con carriles libres.');
                if (types.length === 0) firstX = zombie.x;
                if (types.length === 1) assert(zombie.x === firstX, 'La minihorda normal debe compartir carril.');
                types.push(zombie.type);
                removeZombie(zombie);
            }
            if (wave <= 3) assert(types.every(type => type === 'normal'), 'Las primeras tres oleadas deben ser normales.');
            if (wave === 4) assert(types.filter(type => type === 'fast').length === 2 && !types.includes('tough'),
                'La oleada 4 debe introducir solo dos rápidos.');
            if (wave === 5) assert(types.length === 1 && types[0] === 'boss', 'La oleada 5 debe reservarse para el jefe.');
            if (wave === 6) assert(types.includes('fast') && types.includes('tough'), 'Los resistentes llegan en la oleada 6.');
            if (wave === 4 || wave === 6) {
                assert(types.every((type, index) => type === 'normal' || types[index - 1] === 'normal'),
                    'Los especiales deben estar separados por normales.');
            }
            if (wave < 6) advanceWave.call(scene);
        }
    },
    'JG-33'(scene) {
        const types = [PICKUP_TYPES.DAMAGE, PICKUP_TYPES.SPEED, PICKUP_TYPES.RAPID_FIRE];
        for (const type of types) {
            advanceWave.call(scene);
            match.wavePowerupType = type;
            const due = match.waveStartedAt + POWERUP_FALLBACK_MS;
            updateWaveObjects.call(scene, due - TRAFFIC_RETRY_MS);
            assert(!hasPickup(type), 'El respaldo debe esperar su plazo.');
            updateWaveObjects.call(scene, due);
            const pickup = powerups.children.entries.find(p => p.powerupType === type);
            assert(pickup?.y === PICKUP_ENTRY_Y, 'Debe aparecer una mejora en la oleada ' + match.currentWave + '.');
            const traffic = getDescendingTraffic();
            const index = traffic.findIndex(t => t.x === pickup.x && t.y === pickup.y);
            assert(index !== -1 && canEnterTraffic(traffic[index], traffic.filter((_, i) => i !== index)),
                'La mejora debe respetar el tráfico del carril.');
            const soldier = players.children.entries[0];
            pickup.body.reset(soldier.x, soldier.y);
            scene.physics.world.singleStep();
            assert(!pickup.active, 'La mejora debe ser recogible al tocarla.');
            updateWaveObjects.call(scene, due + TRAFFIC_RETRY_MS);
            assert(!hasPickup(type), 'No debe repetirse el respaldo en esa oleada.');
        }
        assert(match.bulletDamage > 1 && match.permanentFireRateBonus > 0 && match.rapidFireActive,
            'Daño, cadencia permanente y fuego rápido deben aplicar sus efectos.');
    },
    async 'JG-43'(scene) {
        applyReducedMotion(true);
        while (match.currentWave < PAIRED_ZOMBIE_FIRST_WAVE) {
            clearSpikeStrip();
            clearBarricade.call(scene);
            advanceWave.call(scene);
        }
        const lane = getConcentratedZombieLane();
        assert(entryMarker.visible && getCollisionLane(entryMarker.x) === lane, 'El aviso debe señalar el carril reservado.');
        loseLife.call(scene);
        const due = match.waveStartedAt + POWERUP_FALLBACK_MS;
        updateWaveObjects.call(scene, due - TRAFFIC_RETRY_MS);
        assert(powerups.children.entries.length === 1 &&
            hasPickup(PICKUP_TYPES.MEDKIT), 'Debe aparecer el botiquín cuando falta una vida.');
        updateWaveObjects.call(scene, due);
        assert(powerups.children.entries.length === 2 && hasPickup(match.wavePowerupType),
            'La oleada concentrada debe generar una mejora de respaldo sin bajas de zombis.');
        const objects = [...soldierPowerups.map(gate => gate.circle), ...powerups.children.entries,
            spikeStrip?.shape, barricade?.shape].filter(Boolean);
        assert(objects.length >= 4 && objects.every(object => getCollisionLane(object.x) !== lane),
            'Los objetos deben quedar fuera del carril de zombis.');

        handleZombieSpawning.call(scene, match.lastSpawn + 1);
        const [left, right] = zombies.children.entries;
        assert(left && right && left.y === right.y && right.x - left.x >= (left.width + right.width) / 2,
            'Deben entrar dos zombis en paralelo sin solaparse.');
        // Avanzar las entidades con el movimiento del juego hasta que se vean bajo el HUD.
        for (let frame = 0; frame < 180 && left.y < GAME_HEIGHT / 3; frame++) updateEntities.call(scene);
        assert([left, right].every(zombie => zombie.active && getCollisionLane(zombie.x) === lane) &&
            left.y >= GAME_HEIGHT / 3 && left.y === right.y &&
            objects.every(object => object.active && object.y > 0 && object.y < GAME_HEIGHT),
            'La pareja y los objetos de los otros carriles deben estar visibles a la vez.');
        updateEntryWarning(match.lastSpawn);
        scene.scene.pause();
        const button = document.getElementById('replay');
        result.textContent = 'Oleada 7 en pausa. Busca los dos zombis a la misma altura en el carril ' +
            (lane + 1) + ' (desde la izquierda) y la mejora y el botiquín en otros carriles.';
        button.textContent = 'Comprobar impactos y completar las oleadas 7 y 8';
        button.hidden = false;
        result.scrollIntoView();
        await new Promise(resolve => button.addEventListener('click', resolve, { once: true }));
        const leftHealth = left.health;
        const rightHealth = right.health;
        shootBulletFrom.call(scene, { x: left.x, y: left.y + PLAYER_HEIGHT / 2 + 10 });
        handleBulletCollisions.call(scene);
        assert(left.health < leftHealth && right.health === rightHealth, 'Cada zombi recibe sus propios impactos.');
        const afterLeftHit = left.health;
        addBullet(scene, right.x, right.y);
        handleBulletCollisions.call(scene);
        assert(right.health < rightHealth && left.health === afterLeftHit, 'El impacto derecho debe dejar intacto al izquierdo.');
        for (let attempt = 0; attempt < match.zombiesPerWave && match.zombiesSpawned < match.zombiesPerWave; attempt++) {
            for (const zombie of [...zombies.children.entries]) {
                assert(getCollisionLane(zombie.x) === lane, 'Un zombi salió del carril reservado.');
                removeZombie(zombie);
            }
            handleZombieSpawning.call(scene, match.lastSpawn + 1);
        }
        assert(match.zombiesSpawned === match.zombiesPerWave &&
            zombies.children.entries.every(zombie => getCollisionLane(zombie.x) === lane), 'Oleada concentrada incompleta.');
        for (const zombie of [...zombies.children.entries]) removeZombie(zombie);
        advanceWave.call(scene);
        const normalLanes = new Set();
        for (let attempt = 0; attempt < match.zombiesPerWave && match.zombiesSpawned < match.zombiesPerWave; attempt++) {
            handleZombieSpawning.call(scene, match.lastSpawn + 1);
            for (const zombie of [...zombies.children.entries]) {
                normalLanes.add(getCollisionLane(zombie.x));
                removeZombie(zombie);
            }
        }
        assert(match.zombiesSpawned === match.zombiesPerWave && normalLanes.size > 1, 'El reparto normal debe usar varios carriles.');
        button.textContent = 'Volver a ver la pareja';
        button.onclick = () => location.reload();
        return 'Oleadas 7 y 8 comprobadas. Entrada en paralelo, impactos separados y mejora de respaldo y botiquín fuera del carril de zombis.';
    },
    'JG-48'(scene) { return cases['JG-57'](scene); },
    'JG-57'(scene) {
        clearSoldierPowerups();
        match.lastSpawn = Infinity;
        for (const count of [8, 16]) {
            for (const side of [-1, 1]) {
                for (const keyboard of [true, false]) {
                    match.numSoldiers = count;
                    updateSoldiersFormation.call(scene);
                    moveSoldiers.call(scene, side * GAME_WIDTH, true);
                    const stages = count === 8 ? 4 : 5;
                    for (let i = 1; i < stages; i++) repositionFormationAtEdge.call(scene, side, true);
                    const arrow = side < 0 ? cursors.right : cursors.left;
                    const pointer = { id: 1, x: 260, button: 0, isDown: true };
                    if (keyboard) arrow.isDown = true;
                    else {
                        scene.input.emit('pointerdown', pointer);
                        pointer.x -= side * 50;
                        scene.input.emit('pointermove', pointer);
                    }
                    for (let i = 0; i < 100; i++) {
                        const before = match.edgeFormationStep;
                        update.call(scene, 0, SIMULATION_STEP_MS);
                        if (before > 1) {
                            const bounds = getFormationBounds(players.children.entries);
                            assert(Math.abs(side < 0 ? bounds.left : bounds.right - GAME_WIDTH) < 1e-6,
                                'La formación debe abrirse pegada al borde.');
                        }
                    }
                    arrow.isDown = false;
                    if (!keyboard) scene.input.emit('pointerup', pointer);
                    assert(!match.edgeFormationStep, 'Debe completar todas las etapas.');
                }
            }
        }
        return 'Apertura anclada en ambos bordes, con 8 y 16 soldados y los dos controles.';
    },
    'JG-42'(scene) {
        clearSoldierPowerups();
        match.lastSpawn = Infinity;
        for (const [count, expected] of [[8, '4-4'], [16, '6-5-5'], [18, '6-6-6']]) {
            for (const side of ['left', 'right']) {
                match.numSoldiers = count;
                updateSoldiersFormation.call(scene);
                cursors[side].isDown = true;
                for (let i = 0; i < 220; i++) { match.simulationTick++; handlePlayersMovement.call(scene); }
                cursors[side].isDown = false;
                const soldiers = players.children.entries;
                const rows = [...new Set(soldiers.map(soldier => soldier.y))]
                    .map(y => soldiers.filter(soldier => soldier.y === y));
                const widths = rows.map(row => row.at(-1).x - row[0].x);
                assert(rows.map(row => row.length).join('-') === expected,
                    'Reparto incorrecto para ' + count + ' soldados en ' + side);
                assert(widths.length < 3 || widths[2] <= Math.min(widths[0], widths[1]) + 1e-6,
                    'La tercera fila sobresale.');
            }
        }
        return '4-4, 6-5-5 y 6-6-6 comprobados en ambos bordes.';
    },
    'JG-41'(scene) {
        return cases.playEarlyGateReview(scene, location.search === '?aim=perfect' ? 0 : 90);
    },
};

// Los escenarios históricos basados en compactar automáticamente al tocar pared
// se comprueban ahora con la regla vigente de JG-128.
for (const id of ['JG-42', 'JG-48', 'JG-49', 'JG-50', 'JG-55', 'JG-57', 'JG-101'])
    cases[id] = scene => cases['JG-128'](scene);
