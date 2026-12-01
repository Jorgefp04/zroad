// Devuelve decisiones geométricas; la escena mueve y dibuja los soldados.
(function (root) {
    function getFormationBounds(soldiers, playerWidth) {
        return {
            left: Math.min(...soldiers.map(soldier => soldier.x)) - playerWidth / 2,
            right: Math.max(...soldiers.map(soldier => soldier.x)) + playerWidth / 2
        };
    }

    function getFormationRows(count, step, perRow) {
        if (!count) return [];
        if (count < perRow * 2) {
            const front = Math.max(Math.ceil(count / 2), Math.min(count, perRow) - step);
            return count === front ? [front] : [front, count - front];
        }
        let front = perRow;
        let middle = perRow;
        const targetFront = Math.ceil(count / 3);
        const targetMiddle = Math.ceil((count - targetFront) / 2);
        while (step > 0 && (front > targetFront || middle > targetMiddle)) {
            if (front > targetFront && front > middle) front--;
            else middle--;
            step--;
        }
        const rear = count - front - middle;
        return rear ? [front, middle, rear] : [front, middle];
    }

    function getFormationSlots(count, center, edge, step, config, boundsFor) {
        const { perRow, spacing: soldierSpacing, playerWidth, playerHeight, gameHeight,
            singleRowBottom, multiRowBottom, compactRowGap, rowGap: soldierRowGap,
            maxRows } = config;
        const rows = getFormationRows(count, step, perRow);
        if (!rows.length) return [];
        const frontCount = rows[0];
        const halfWidth = ((frontCount - 1) * soldierSpacing + playerWidth) / 2;
        const gap = rows.length === maxRows ? compactRowGap : soldierRowGap;
        const frontY = rows.length === 1 ? gameHeight - singleRowBottom
            : gameHeight - multiRowBottom - (rows.length - 1) * gap;
        const bounds = boundsFor((frontY + gameHeight - multiRowBottom) / 2,
            gameHeight - multiRowBottom - frontY + playerHeight);
        if (edge) center = edge < 0 ? bounds.left + halfWidth : bounds.right - halfWidth;
        else center = Math.min(Math.max(center, bounds.left + halfWidth), bounds.right - halfWidth);

        return rows.flatMap((rowCount, row) => {
            const staggeredMiddle = rows[1] === frontCount && frontCount > 2;
            let spacing = soldierSpacing;
            if (row === 1 && staggeredMiddle && (rows.length === maxRows || !step))
                spacing *= (rowCount - 2) / (rowCount - 1);
            if (row === 2 && staggeredMiddle && rowCount === frontCount)
                spacing *= (rowCount - 2) / (rowCount - 1);
            const inset = ((frontCount - 1) * soldierSpacing - (rowCount - 1) * spacing) / 2;
            const shift = edge ? edge * inset
                : row === 1 && rowCount < frontCount && rowCount % 2 === 0
                    ? Math.min(inset, soldierSpacing / 2) : 0;
            return Array.from({ length: rowCount }, (_, index) => ({
                x: center + (index - (rowCount - 1) / 2) * spacing + shift,
                y: frontY + row * gap
            }));
        });
    }

    function movementDelta(soldiers, requested, gameWidth, playerWidth, boundsFor) {
        const { left, right } = getFormationBounds(soldiers, playerWidth);
        let minimum = -left;
        let maximum = gameWidth - right;
        for (const soldier of soldiers) {
            const bounds = boundsFor(soldier.y, soldier.height);
            minimum = Math.max(minimum, bounds.left - soldier.x + soldier.width / 2);
            maximum = Math.min(maximum, bounds.right - soldier.x - soldier.width / 2);
        }
        return Math.min(Math.max(requested, minimum), maximum);
    }

    function edgeDirection(soldiers, direction, boundsFor) {
        return soldiers.some(soldier => {
            const bounds = boundsFor(soldier.y, soldier.height);
            return direction < 0 ? soldier.x - soldier.width / 2 <= bounds.left + 1e-6
                : soldier.x + soldier.width / 2 >= bounds.right - 1e-6;
        }) ? direction : 0;
    }

    const rules = { getFormationBounds, getFormationRows, getFormationSlots,
        movementDelta, edgeDirection };
    if (typeof module === 'object' && module.exports) module.exports = rules;
    else root.ZDFormationRules = rules;
})(globalThis);
