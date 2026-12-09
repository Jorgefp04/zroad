// Reglas de circulacion. Los objetos son datos con posicion, volumen y velocidad.
(function (root) {
    function descendingTraffic(enemies, gates, pickups, spike, barricade, settings) {
        const traffic = [];
        for (const zombie of enemies) {
            if (!zombie.active) continue;
            traffic.push({
                x: zombie.x, y: zombie.y, height: zombie.height,
                width: zombie.width,
                speed: settings.zombiesSpeed * zombie.speedMultiplier,
                queues: zombie.type !== 'boss', zombie: true
            });
        }
        const add = (shape, speed, extra = {}) => traffic.push({
            x: shape.x, y: shape.y, width: shape.width, height: shape.height, speed, ...extra
        });
        for (const gate of gates) add(gate.circle, settings.gateSpeed, { gate: true });
        for (const powerup of pickups) {
            if (powerup.active) add(powerup, settings.pickupSpeed, { queues: true });
        }
        if (spike) add(spike.shape, settings.spikeSpeed);
        if (barricade) add(barricade.shape, settings.barricadeSpeed,
            { barrier: settings.wave >= settings.tacticalFirstWave });
        return traffic;
    }

    function canEnterTraffic(entry, traffic, gap, gameHeight) {
        return traffic.every(other => {
            if (Math.abs(entry.x - other.x) >= (entry.width + other.width) / 2 + gap) return true;
            if ((entry.gate && other.zombie) || (entry.zombie && other.gate)) return false;
            const [front, rear] = entry.y > other.y ? [entry, other] : [other, entry];
            const separation = front.y - rear.y - (front.height + rear.height) / 2;
            if (front.barrier && rear.queues) return separation >= gap;
            const framesToExit = Math.max(0, (gameHeight + 50 - front.y) / front.speed);
            return separation >= gap + Math.max(0, rear.speed - front.speed) * framesToExit;
        });
    }

    function getTrafficShapes(enemies, gates, pickups, spike, barricade) {
        return [...enemies, ...gates.map(gate => gate.circle), ...pickups, spike?.shape,
            barricade?.shape].filter(shape => shape?.active);
    }

    function getQueuedY(object, speed, traffic, wave, tacticalFirstWave, gameWidth, gap) {
        let nextY = object.y + speed;
        if (wave < tacticalFirstWave || object.type === 'boss') return nextY;
        for (const front of traffic) {
            const bossBlocksRoad = front.type === 'boss' &&
                !(object.summoned && front.bossStyle === 'generator');
            if (!front.active || front.y <= object.y || Math.abs(front.x - object.x) >=
                ((bossBlocksRoad ? gameWidth * 2 : front.width) + object.width) / 2 + gap) continue;
            const limit = front.y - (front.height + object.height) / 2 - gap;
            nextY = Math.min(nextY, Math.max(object.y, limit));
        }
        return nextY;
    }

    const rules = { descendingTraffic, canEnterTraffic, getTrafficShapes, getQueuedY };
    if (typeof module === 'object' && module.exports) module.exports = rules;
    else root.ZDTrafficRules = rules;
})(globalThis);
