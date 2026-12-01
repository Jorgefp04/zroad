// Escenario aislado: bucle, física, controles y disparos normales de Phaser.
function prepareCarAmmoReview(scene) {
    clearSoldierPowerups(); clearSpikeStrip(); clearBarricade.call(scene); clearBarrel();
    match.currentWave = 10;
    match.waveObjects = [];
    match.lastSpawn = Infinity;
    match.zombiesPerWave = 99; match.zombiesSpawned = 0;
    scoutEnteredThisWave = true;
    spawnBarricade.call(scene, 1, 'car');
    barricade.shape.y = 240;
    barricade.health = 3; barricade.label.setText('HP 3');
    barricade.label.y = 240;
    for (let i = 0; i < 3; i++) {
        spawnZombie.call(scene, 'normal', barricade.shape.x);
        const zombie = zombies.children.entries.at(-1);
        zombie.y = 140 - i * 65;
        zombie.health = zombie.maxHealth = 6;
    }
    waveText.setText('Wave: 10');
    const replay = document.getElementById('replay');
    replay.hidden = false; replay.onclick = () => location.reload();
    game.loop.wake(); result.scrollIntoView();
    return 'Apunta al coche del carril 2 con flechas o arrastre: tres impactos lo rompen y liberan la cola. '
        + 'Recoge su caja azul para perforar dos zombis por bala durante 3 s; el HUD muestra el tiempo. '
        + 'También puedes apartarte y dejar pasar el coche sin recompensa. Esc pausa y Repetir reinicia. '
        + 'Muestra aislada con coche de 3 HP y tres zombis de 6 HP; pendiente valorar aspecto, móvil físico y balance.';
}
