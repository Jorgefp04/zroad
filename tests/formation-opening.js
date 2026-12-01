// Compara las distancias de la propuesta anterior al desacople anclado JG-57.
function compareDragOpening(scene, check) {
    clearSoldierPowerups();
    const results = [];
    for (const distance of [SOLDIER_SPACING, SOLDIER_SPACING * 0.75]) {
        for (const side of [-1, 1]) {
            match.numSoldiers = 8;
            updateSoldiersFormation.call(scene);
            moveSoldiers.call(scene, side * GAME_WIDTH, true);
            for (let i = 1; i < 4; i++) repositionFormationAtEdge.call(scene, side, true);
            const soldiers = players.children.entries;
            for (let stage = 3; stage >= 0; stage--) {
                const move = -side * distance;
                soldiers.forEach(soldier => soldier.body.reset(soldier.x + move, soldier.y));
                const bounds = getFormationBounds(soldiers);
                expandFormationAwayFromEdge(soldiers, (bounds.left + bounds.right) / 2, -side, distance);
                check(match.edgeFormationStep === stage, 'Etapa de comparación incorrecta.');
            }
        }
        results.push([1, 2, 3, 4].map(step => distance * step).join(', ') + ' px');
    }
    return results.join(' / ');
}
