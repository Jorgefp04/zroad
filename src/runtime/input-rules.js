// Clasificacion del gesto independiente del puntero, de Phaser y del DOM.
(function (root) {
    function classifySwipe(dx, dy, horizontalLocked, threshold, ratio) {
        if (!horizontalLocked && Math.abs(dy) >= threshold &&
            Math.abs(dy) > Math.abs(dx) * ratio)
            return { direction: dy < 0 ? 1 : -1, horizontal: false };
        if (Math.abs(dx) >= threshold && Math.abs(dx) > Math.abs(dy) * ratio)
            return { direction: 0, horizontal: true };
        return { direction: 0, horizontal: false };
    }

    const rules = { classifySwipe };
    if (typeof module === 'object' && module.exports) module.exports = rules;
    else root.ZDInputRules = rules;
})(globalThis);
