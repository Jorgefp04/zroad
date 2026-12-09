// El ancho del mundo permanece fijo; solo se amplía la zona visible vertical.
(function (root) {
function logicalHeight(availableWidth, availableHeight, worldWidth = 520, minimum = 700) {
    if (!Number.isFinite(availableWidth) || !Number.isFinite(availableHeight) ||
        availableWidth <= 0 || availableHeight <= 0) return minimum;
    return Math.max(minimum, Math.round(availableHeight * worldWidth / availableWidth));
}
const rules = { logicalHeight };
if (typeof module === 'object' && module.exports) module.exports = rules;
else root.ZDViewportRules = rules;
})(globalThis);
