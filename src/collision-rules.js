// Geometria y candidatos de impacto sin dependencias de Phaser.
(function (root) {
    function sweepsObstacle(object, fromX, toX, shape) {
        const width = object.displayWidth || object.width;
        if (shape.roundObstacle) {
            const dx = Math.max(Math.min(fromX, toX) - width / 2 - shape.x,
                shape.x - Math.max(fromX, toX) - width / 2, 0);
            const dy = Math.max(Math.abs(object.y - shape.y) - object.height / 2, 0);
            return dx * dx + dy * dy < (shape.width / 2) ** 2;
        }
        const left = Math.min(fromX, toX) - width / 2;
        const right = Math.max(fromX, toX) + width / 2;
        return right > shape.x - shape.width / 2 && left < shape.x + shape.width / 2 &&
            Math.abs(object.y - shape.y) < (object.height + shape.height) / 2;
    }

    function getCollisionLane(x, gameWidth, lanes) {
        return Math.max(0, Math.min(lanes - 1, Math.floor(x * lanes / gameWidth)));
    }

    function bucketZombiesByLane(enemies, lanes, gameWidth, bulletWidth, zombieWidth) {
        const buckets = Array.from({ length: lanes }, () => []);
        for (const zombie of enemies) {
            if (!zombie.active) continue;
            const radius = (bulletWidth + (zombie.width || zombieWidth)) / 2;
            const first = getCollisionLane(zombie.x - radius, gameWidth, lanes);
            const last = getCollisionLane(zombie.x + radius, gameWidth, lanes);
            for (let lane = first; lane <= last; lane++) buckets[lane].push(zombie);
        }
        return buckets;
    }

    function checkCollision(first, second, defaultFirstWidth, defaultSecondWidth) {
        const dx = first.x - second.x;
        const dy = first.y - second.y;
        const radius = ((first.displayWidth || first.width || defaultFirstWidth) +
            (second.displayWidth || second.width || defaultSecondWidth)) / 2;
        if (Math.abs(dx) >= radius || Math.abs(dy) >= radius) return false;
        return Math.sqrt(dx * dx + dy * dy) < radius;
    }

    function tunnelWallBlocksBullet(bullet, section, fromY = bullet.y) {
        if (section?.kind !== 'tunnel') return false;
        const width = bullet.displayWidth || bullet.width;
        const outsideRoad = bullet.x - width / 2 < section.left ||
            bullet.x + width / 2 > section.right;
        if (!outsideRoad) return false;
        const top = Math.min(section.previousY ?? section.y, section.y) - section.height / 2;
        const bottom = Math.max(section.previousY ?? section.y, section.y) + section.height / 2;
        return Math.max(fromY, bullet.y) + bullet.height / 2 > top &&
            Math.min(fromY, bullet.y) - bullet.height / 2 < bottom;
    }

    const rules = { sweepsObstacle, getCollisionLane, bucketZombiesByLane,
        checkCollision, tunnelWallBlocksBullet };
    if (typeof module === 'object' && module.exports) module.exports = rules;
    else root.ZDCollisionRules = rules;
})(globalThis);
