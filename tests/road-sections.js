// Escenarios jugables aislados: bucle, controles y disparos normales de Phaser.
function prepareRoadSectionsReview(scene) {
    const kind = new URLSearchParams(location.search).get('section') || 'tunnel';
    assert(['cut', 'tunnel', 'rail', 'damage'].includes(kind), 'Tramo desconocido');
    clearSoldierPowerups(); clearSpikeStrip(); clearBarricade.call(scene); clearBarrel(); clearScout();
    clearRoadSection();
    match.currentWave = 6;
    match.numSoldiers = 8;
    updateSoldiersFormation.call(scene);
    match.waveObjects = [];
    match.lastSpawn = Infinity;
    match.zombiesPerWave = 1;
    match.zombiesSpawned = 0;
    scoutEnteredThisWave = true;
    if (kind === 'damage') {
        const params = new URLSearchParams(location.search);
        const columns = Number(params.get('columns') || 3);
        const rows = Number(params.get('rows') || 5);
        spawnSpikeStrip.call(scene, 2, { columns, rows });
        assert(spikeStrip, 'Falta el asfalto dañado');
        spikeStrip.shape.y = 340;
    } else {
        spawnRoadSection.call(scene, kind, kind === 'cut' ? 2 : 1, 3);
        if (kind === 'rail') moveSoldiers.call(scene, 104);
        // Tramo más largo que en partida para ensayar ambas paredes sin prisas.
        roadSection.height = 900;
        roadSection.y = -110;
        drawRoadSection();
    }
    waveText.setText('Wave: 6'); updateSoldierCountDisplay();
    const replay = document.getElementById('replay');
    replay.hidden = false; replay.onclick = () => location.reload();
    const telemetry = document.createElement('p');
    telemetry.id = 'roadSectionTelemetry'; replay.after(telemetry);
    scene.events.on('postupdate', () => {
        telemetry.textContent = (spikeStrip ? `Asfalto ${spikeStrip.shape.width / ROAD_DAMAGE_CELL_WIDTH}×${spikeStrip.shape.height / SPIKE_HEIGHT} · ` : '') + `Paso ${match.simulationTick} · Soldados ${match.numSoldiers} · ` +
            `Caídas ${match.roadLosses} · Asfalto ${match.spikeLosses}` +
            (match.gameOver ? ' · Game Over: Repetir para volver a jugar' : '');
    });
    game.loop.wake(); result.scrollIntoView();
    return 'Escenario jugable activo, sin enemigos para aislar el terreno. Flechas o arrastre; disparo automático. ' +
        'El tramo baja desde arriba: aparta el grupo antes de su llegada. En el corte y el asfalto dañado, ' +
        'cruzar el área peligrosa elimina solo a los soldados que la pisan. En túnel/barandilla, ' +
        'los que entren fuera del paso caen; dentro las paredes bloquean salir lateralmente. ' +
        'Insiste en ambas paredes para acoplar filas; al salir recuperas todo el ancho. ' +
        'Esc pausa y Repetir reinicia. Cambia de variante en el catálogo. ' +
        'PASS confirma la preparación; las cifras en vivo permiten observar la evolución. ' +
        'Pendiente revisar aspecto, legibilidad y móvil físico.';
}
