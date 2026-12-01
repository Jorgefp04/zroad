// Situación jugable con el update normal de Phaser y los controles del juego.
function prepareRoadObstaclesReview(scene) {
    const kind = new URLSearchParams(location.search).get('obstacle') || 'car';
    assert(Object.hasOwn(ROAD_OBSTACLES, kind), 'Tipo de obstáculo desconocido');
    clearSoldierPowerups(); clearSpikeStrip(); clearBarricade.call(scene); clearBarrel();
    match.currentWave = 10;
    match.bulletDamage = 3; updateStatsDisplay();
    match.waveObjects = [];
    match.lastSpawn = Infinity;
    match.zombiesPerWave = 2; match.zombiesSpawned = 2;
    scoutEnteredThisWave = true;
    spawnBarricade.call(scene, 1, kind);
    assert(barricade?.kind === kind, 'No se creó el obstáculo');
    barricade.shape.y = 330;
    if (barricade.label) barricade.label.y = 330;
    spawnZombie.call(scene, 'normal', barricade.shape.x);
    const follower = zombies.children.entries.at(-1);
    follower.y = barricade.shape.y - (barricade.shape.height + follower.height) / 2 - TRAFFIC_GAP;
    follower.health = follower.maxHealth = 30;
    spawnZombie.call(scene, 'normal', getLaneCenter(4));
    zombies.children.entries.at(-1).y = 200;
    updateSoldierCountDisplay(); waveText.setText('Wave: 10');
    const replay = document.getElementById('replay');
    replay.hidden = false; replay.onclick = () => location.reload();
    game.loop.wake(); result.scrollIntoView();
    return 'Flechas o arrastre para apuntar al carril 2 o esquivar. Disparo automático (DMG 3 en esta muestra). '
        + 'El objeto baja y retiene al zombi; al romperse libera la cola. '
        + 'Coche y tronco muestran HP; rueda y cono se rompen con un impacto y no llevan etiqueta. '
        + 'Esc pausa; Repetir reinicia. El selector permite probar las cuatro siluetas. '
        + 'Pendiente revisar su aspecto y jugar en móvil físico.';
}
