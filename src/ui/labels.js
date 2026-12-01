// Texto de la interfaz: decisiones independientes de Phaser y del DOM.
(function (root) {
    function rankingRow(record, index) {
        return {
            name: record ? `${index + 1}. ${Array.from(record.name).slice(0, 20).join('')}`
                : index === 0 ? 'Sin puntuaciones' : '',
            score: record ? String(record.score) : ''
        };
    }

    function scoreProgress(score, bestScore) {
        const remaining = bestScore + 1 - score;
        return remaining > 0 ? remaining + ' TO BEAT BEST' : 'BEST BEATEN!';
    }

    function stats(match) {
        let text = `DMG: ${match.bulletDamage}`;
        if (match.permanentFireRateBonus > 0)
            text += ` | SPD: +${match.permanentFireRateBonus}`;
        return text;
    }

    function finalStats(match) {
        return 'Wave: ' + match.currentWave + '  |  Lives lost: ' + match.livesLost +
            '  |  Recovered: ' + match.livesRecovered + '\nSpike losses: ' + match.spikeLosses +
            (match.barricadeLosses ? '  |  Barrier: ' + match.barricadeLosses : '') +
            (match.roadLosses ? '  |  Road: ' + match.roadLosses : '');
    }

    function recordDifference(difference) {
        return difference === 0 ? 'TIED BEST'
            : Math.abs(difference) + (difference > 0 ? ' ABOVE PREVIOUS BEST' : ' BELOW BEST');
    }

    function motion(mode, reduced) {
        const effect = reduced ? 'reduced' : 'full';
        const label = 'Motion: ' + (mode === 'system' ? 'system (' + effect + ')' : effect) + ' [R]';
        const explanation = mode === 'system' ? 'Follows your device setting'
            : reduced ? 'Less animation and shake' : 'All animations and shake';
        return { label, explanation };
    }

    function volume(level) {
        return 'FX: ' + level * 100 + '% [V]';
    }

    const labels = { rankingRow, scoreProgress, stats, finalStats, recordDifference,
        motion, volume };
    if (typeof module === 'object' && module.exports) module.exports = labels;
    else root.ZDGameLabels = labels;
})(globalThis);
