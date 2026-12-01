function checkAidWaves(scene, assert) {
    const observations = [];
    loseLife.call(scene);
    moveSoldiers.call(scene, -GAME_WIDTH, true);
    for (let wave = 1; wave <= 10; wave++) {
        if (wave > 1) advanceWave.call(scene);
        const entry = match.waveStartedAt + SCOUT_ENTRY_MS;
        const event = match.waveObjects.find(event => event.type === 'medkit');
        if (event) updateWaveObjects.call(scene, event.due);
        const medkit = powerups.children.entries.find(p => p.powerupType === PICKUP_TYPES.MEDKIT);
        updateScout.call(scene, entry - SCOUT_WARNING_MS);
        const warned = Boolean(scoutWarning);
        updateScout.call(scene, entry);
        const entered = Boolean(scout);
        assert(warned === entered, 'Aviso incorrecto en la oleada ' + wave);
        assert(entered === [1, 4, 7, 10].includes(wave), 'Explorador inesperado o ausente en la oleada ' + wave);
        assert(Boolean(medkit) === [3, 5, 7, 9].includes(wave), 'Botiquín inesperado o ausente en la oleada ' + wave);
        observations.push(wave + ' · ' + ([entered && 'explorador', medkit && 'botiquín'].filter(Boolean).join(' y ') || 'ninguna'));
        if (medkit) medkit.y = GAME_HEIGHT + 51;
        updateEntities.call(scene);
        for (let step = 1; scout && step <= Math.ceil((GAME_WIDTH + PLAYER_WIDTH) / SCOUT_SPEED); step++) {
            updateScout.call(scene, entry + step * SIMULATION_STEP_MS);
        }
        assert(!scout && !hasPickup(PICKUP_TYPES.MEDKIT) && match.lives === STARTING_LIVES - 1 &&
            match.numSoldiers === 1, 'Ambas ayudas deben poder dejarse pasar en la oleada ' + wave);
    }
    return observations.join('\n');
}
