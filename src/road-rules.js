// Reglas de suelo independientes de Phaser y del estado global de la escena.
(function (root) {
    function isRoadGap(kind) {
        return kind === 'cut' || kind === 'bridge';
    }

    function roadOverlaps(road, y, height) {
        return !!road && Math.abs(y - road.y) < (height + road.height) / 2;
    }

    function closedLaneBlocks(x, width, closedLane, gameWidth, lanes) {
        if (closedLane === undefined) return false;
        const edge = gameWidth / lanes;
        return closedLane === 0 ? x - width / 2 < edge
            : x + width / 2 > gameWidth - edge;
    }

    function getRoadBounds(y, height, road, closedLane, gameWidth, lanes) {
        const bounds = !isRoadGap(road?.kind) && roadOverlaps(road, y, height)
            ? { left: road.left, right: road.right }
            : { left: 0, right: gameWidth };
        const edge = gameWidth / lanes;
        if (closedLane === 0) bounds.left = Math.max(bounds.left, edge);
        if (closedLane === lanes - 1) bounds.right = Math.min(bounds.right, gameWidth - edge);
        return bounds;
    }

    function roadBlocksSweep(swept, road, closedLane, gameWidth, lanes) {
        if (closedLaneBlocks(swept.x, swept.width, closedLane, gameWidth, lanes)) return true;
        if (!roadOverlaps(road, swept.y, swept.height)) return false;
        if (road.kind === 'bridge' && road.bridgeState === 'open') return false;
        if (isRoadGap(road.kind)) {
            const width = swept.displayWidth || swept.width;
            return swept.x + width / 2 > road.left &&
                swept.x - width / 2 < road.right &&
                Math.abs(swept.y - road.y) < (swept.height + road.height) / 2;
        }
        return swept.x - swept.width / 2 < road.left - 1e-6 ||
            swept.x + swept.width / 2 > road.right + 1e-6;
    }

    function roadBlocksEntry(entry, road, gameWidth, gameHeight, roadSpeed) {
        if (!road || entry.width > gameWidth) return false;
        const { x, y, width, height, speed } = entry;
        const horizontal = isRoadGap(road.kind)
            ? x + width / 2 > road.left && x - width / 2 < road.right
            : x - width / 2 < road.left || x + width / 2 > road.right;
        if (!horizontal) return false;
        const relativeY = y - road.y;
        const relativeSpeed = speed - roadSpeed;
        const radius = (height + road.height) / 2;
        const frames = Math.max(0, Math.min(900,
            (gameHeight + height - y) / Math.max(speed, 0.1),
            (gameHeight + road.height / 2 - road.y) / roadSpeed));
        const last = relativeY + relativeSpeed * frames;
        return Math.min(relativeY, last) < radius && Math.max(relativeY, last) > -radius;
    }

    const rules = { isRoadGap, roadOverlaps, closedLaneBlocks, getRoadBounds,
        roadBlocksSweep, roadBlocksEntry };
    if (typeof module === 'object' && module.exports) module.exports = rules;
    else root.ZDRoadRules = rules;
})(globalThis);
