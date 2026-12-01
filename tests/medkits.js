// Escenario jugable con el reloj, controles y recogida reales del juego.
function prepareMedkitReview(scene) {
    clearSoldierPowerups(); clearSpikeStrip(); clearBarricade.call(scene);
    match.currentWave = Number(new URLSearchParams(location.search).get('wave')) === 7 ? 7 : 3;
    match.waveStartedAt = simulationTime();
    match.zombiesPerWave = INITIAL_ZOMBIES_PER_WAVE + (match.currentWave - 1) * ZOMBIES_PER_WAVE_INCREASE;
    match.zombiesSpawned = 0;
    match.lastSpawn = Infinity;
    scoutEnteredThisWave = true;
    loseLife.call(scene);
    planWaveObjects();
    // Aislar la ayuda sin adelantar su plazo ni sustituir el update de Phaser.
    for (const event of match.waveObjects) if (event.type !== 'medkit') event.done = true;
    waveText.setText('Wave: ' + match.currentWave);
    const replay = document.getElementById('replay');
    replay.hidden = false;
    replay.onclick = () => location.reload();
    game.loop.wake();
    result.style.whiteSpace = 'pre-wrap';
    result.scrollIntoView();
    return 'Escenario aislado: espera el botiquín del tramo intermedio; entra desde arriba. ' +
        'Flechas o arrastre para recogerlo y pasar de 2 a 3 vidas. Disparo automático activo. ' +
        'Esc / PAUSE para pausar; Repetir reinicia la espera. Sin enemigos para observar la ayuda. ' +
        'Pendiente revisión visual y comodidad en móvil físico.';
}
