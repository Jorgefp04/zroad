// Escenario jugable: usa update normal, sin sustituir controles ni colisiones.
function prepareRoadReview(scene) {
    clearSoldierPowerups(); clearSpikeStrip();
    match.currentWave = 3;
    match.waveObjects = [];
    match.lastSpawn = Infinity;
    match.zombiesPerWave = 3; match.zombiesSpawned = 3;
    scoutEnteredThisWave = true;
    match.numSoldiers = 4;
    updateSoldiersFormation.call(scene);
    spawnSoldierPowerup.call(scene, 1);
    const gate = soldierPowerups[0];
    gate.circle.y = 250; gate.text.y = 250; gate.frame.y = 250;
    spawnSpikeStrip.call(scene, 4);
    spikeStrip.shape.y = 120;
    for (const [lane, y] of [[0, 100], [2, 180], [3, 260]]) {
        spawnZombie.call(scene, 'normal', getLaneCenter(lane));
        const zombie = zombies.children.entries.at(-1);
        zombie.y = y; zombie.health = 10; zombie.maxHealth = 10;
    }
    updateSoldierCountDisplay(); waveText.setText('Wave: 3');
    const replay = document.getElementById('replay');
    replay.hidden = false;
    replay.onclick = () => location.reload();
    game.loop.wake();
    result.scrollIntoView();
    return 'Carretera en avance y pasos continuos. Flechas o arrastre para apuntar, disparo automático. '
        + 'Esquiva el alambre del carril derecho; dispara a la puerta y a los zombis. '
        + 'Esc o botón para pausar; R cambia movimiento reducido; Repetir reinicia la situación. '
        + 'Pendiente revisión visual y comodidad en móvil físico.';
}
