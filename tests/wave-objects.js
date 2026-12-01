// Banco común para Node y Phaser real. Retira enemigos a mitad del tablero;
// no simula una partida humana ni mide su dificultad.
function checkWaveObjects(scene, assert) {
    const reports = [];
    const originalRandom = Math.random;
    try {
        for (const wave of [3, 12, 15]) for (const roll of [0.2, 0.8]) {
            clearSoldierPowerups(); clearSpikeStrip(); clearBarricade.call(scene);
            powerups.clear(true, true);
            for (const zombie of [...zombies.children.entries]) removeZombie(zombie);
            Math.random = () => roll;
            match.currentWave = wave - 1;
            match.zombiesSpeed = 2 + (wave - 2) * ZOMBIE_SPEED_PER_WAVE;
            match.simulationTick = 0;
            match.lastSpawn = 0;
            advanceWave.call(scene);
            // Phaser crea claves UUID para sus textos: un random constante durante
            // toda la simulación provocaría claves duplicadas. Solo fija el plan.
            let seed = wave * 100 + Math.round(roll * 10);
            Math.random = () => {
                seed = (seed * 1664525 + 1013904223) >>> 0;
                return seed / 4294967296;
            };
            match.zombiesInWave = 1; // Mantiene abierta la ronda mientras se observa el plan.
            players.children.entries.forEach(soldier => { soldier.y = GAME_HEIGHT + 2000; });
            const expectedZombies = match.zombiesPerWave;
            const entries = [{ type: 'gate', at: 0 }];
            const plan = match.waveObjects.filter(event => event.type !== 'medkit');
            const timeline = plan.map(event => event.due);
            let maxTogether = 0;
            for (let tick = 1; tick <= 120 * SIMULATION_HZ; tick++) {
                match.simulationTick = tick;
                const time = simulationTime();
                const done = plan.map(event => event.done);
                updateWaveObjects.call(scene, time);
                plan.forEach((event, i) => {
                    if (event.done && !done[i]) entries.push({ type: event.type, at: time });
                });
                handleZombieSpawning.call(scene, time);
                updateEntryWarning(time);
                updateEntities.call(scene);
                const traffic = getDescendingTraffic();
                maxTogether = Math.max(maxTogether, traffic.length - zombies.children.entries.length);
                for (let i = 0; i < traffic.length; i++) for (let j = i + 1; j < traffic.length; j++) {
                    const a = traffic[i], b = traffic[j];
                    assert(Math.abs(a.x - b.x) >= (a.width + b.width) / 2 ||
                        Math.abs(a.y - b.y) >= (a.height + b.height) / 2,
                    'Solapamiento de tráfico en oleada ' + wave);
                }
                const reserved = getConcentratedZombieLane();
                if (reserved !== null) {
                    for (const object of traffic.slice(zombies.children.entries.length)) {
                        assert(getCollisionLane(object.x) !== reserved, 'Objeto en carril reservado');
                    }
                }
                for (const zombie of [...zombies.children.entries]) {
                    if (zombie.y > 400) removeZombie(zombie);
                }
                assert(!match.gameOver && match.currentWave === wave, 'El banco perdió la ronda');
                if (plan.every(event => event.done) && match.zombiesSpawned === expectedZombies) break;
            }
            assert(plan.every(event => event.done), 'Hay entradas bloqueadas en oleada ' + wave);
            assert(match.zombiesSpawned === expectedZombies, 'Generador de zombis bloqueado');
            assert(maxTogether >= 2, 'Falta coexistencia de objetos');
            if (wave >= 12) {
                assert(entries.length >= 2, 'La ronda avanzada necesita entradas observables');
                assert(entries.some(entry => entry.at > 0 && entry.at < timeline.at(-1)), 'Falta tramo intermedio');
                assert(entries.at(-1).at >= timeline.at(-1) || match.zombiesSpawned > expectedZombies * 0.7,
                    'Falta tramo final');
            }
            reports.push({ wave, roll, entries, timeline, maxTogether, zombies: match.zombiesSpawned });
        }
        assert(JSON.stringify(reports[2].timeline) !== JSON.stringify(reports[3].timeline),
            'Los repartos temporales deben variar');
        return reports;
    } finally {
        Math.random = originalRandom;
    }
}
