// Compartido por los dobles de Node y la escena Phaser real.
function checkTacticalLayout(scene, assert) {
    const originalRandom = Math.random;
    const reports = [];
    try {
        for (let wave = 1; wave <= 50; wave++) {
            match.currentWave = wave;
            for (const roll of [0.2, 0.8]) {
                Math.random = () => roll;
                planWaveObjects();
                const layout = match.waveObjects[0].layout;
                assert(!!layout === (wave >= TACTICAL_FIRST_WAVE), 'Umbral de aprendizaje');
                if (!layout) continue;
                assert(Math.abs(layout.rewardLane - layout.pressureLane) >= 2,
                    'La recompensa debe desviar el fuego de la presión');
                assert(match.waveObjects.filter(event => event.type !== 'medkit').every(event => event.layout === layout &&
                    event.lane !== getConcentratedZombieLane()), 'Reparto y carril reservado');
                const spikes = match.waveObjects.find(event => event.type === 'spikes');
                if (getConcentratedZombieLane() === null) assert(spikes.lane === layout.pressureLane,
                    'Los pinchos deben compartir el carril de presión');
                const upgrade = match.waveObjects.find(event => event.type === 'upgrade');
                const barrier = match.waveObjects.find(event => event.type === 'barricade');
                assert(upgrade.afterBarrier && upgrade.lane === barrier.lane,
                    'El tronco debe tapar la mejora');
            }
        }
        Math.random = originalRandom;
        for (const wave of [6, 7, 12, 15, 50]) {
            clearSoldierPowerups(); clearSpikeStrip(); clearBarricade.call(scene); clearScout();
            powerups.clear(true, true); bullets.clear(true, true);
            for (const zombie of [...zombies.children.entries]) removeZombie(zombie);
            match.currentWave = wave - 1;
            match.simulationTick = 0; match.lastSpawn = 0;
            match.zombiesSpeed = 2 + (wave - 2) * ZOMBIE_SPEED_PER_WAVE;
            let seed = wave;
            Math.random = () => {
                seed = (seed * 1664525 + 1013904223) >>> 0;
                return seed / 4294967296;
            };
            advanceWave.call(scene);
            match.zombiesInWave = 1;
            players.children.entries.forEach(soldier => { soldier.y = GAME_HEIGHT + 2000; });
            let hidden = false;
            let spikesBeforeZombies = false;
            for (let tick = 1; tick <= 240 * SIMULATION_HZ; tick++) {
                match.simulationTick = tick;
                updateWaveObjects.call(scene, simulationTime());
                handleZombieSpawning.call(scene, simulationTime());
                updateEntryWarning(simulationTime());
                updateEntities.call(scene);
                const traffic = getDescendingTraffic();
                for (let i = 0; i < traffic.length; i++) for (let j = i + 1; j < traffic.length; j++) {
                    const a = traffic[i], b = traffic[j];
                    if ((a.gate && b.zombie) || (a.zombie && b.gate)) {
                        assert(Math.abs(a.x - b.x) >= (a.width + b.width) / 2 + TRAFFIC_GAP,
                            'Puerta en la trayectoria de un zombi en ronda ' + wave);
                    }
                    assert(Math.abs(a.x - b.x) >= (a.width + b.width) / 2 ||
                        Math.abs(a.y - b.y) >= (a.height + b.height) / 2,
                    'Solapamiento en ronda ' + wave);
                }
                if (spikeStrip) spikesBeforeZombies ||= zombies.children.entries.some(zombie =>
                    getCollisionLane(zombie.x) === getCollisionLane(spikeStrip.shape.x) &&
                    zombie.y < spikeStrip.shape.y);
                if (barricade) hidden ||= powerups.children.entries.some(pickup =>
                    pickup.x === barricade.shape.x && pickup.y < barricade.shape.y);
                for (const zombie of [...zombies.children.entries]) {
                    if (zombie.y > 400) removeZombie(zombie);
                }
                if (match.waveObjects.filter(event => event.type !== 'medkit').every(event => event.done) &&
                    match.zombiesSpawned === match.zombiesPerWave) break;
            }
            assert(match.waveObjects.filter(event => event.type !== 'medkit').every(event => event.done), 'Entrada bloqueada: ' + wave +
                JSON.stringify(match.waveObjects.filter(event => !event.done)));
            assert(match.zombiesSpawned === match.zombiesPerWave, 'Horda bloqueada: ' + wave);
            assert(hidden, 'No apareció la mejora detrás del tronco: ' + wave);
            if (getConcentratedZombieLane() === null) assert(spikesBeforeZombies,
                'Faltan pinchos por delante de zombis en ronda ' + wave);
            reports.push(wave);
        }
        return reports;
    } finally { Math.random = originalRandom; }
}
