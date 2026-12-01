// Adaptador Phaser: usa el estado compartido de la escena.

function readBestScore() {
    try {
        const value = Number(window.localStorage.getItem(BEST_SCORE_KEY));
        return Number.isSafeInteger(value) && value > 0 ? value : 0;
    } catch {
        return 0;
    }
}

function saveBestScore(value) {
    try {
        window.localStorage.setItem(BEST_SCORE_KEY, String(value));
    } catch {
        // El record sigue disponible en memoria durante esta sesion.
    }
}

function toggleSound() {
    match.soundEnabled = !match.soundEnabled;
    if (match.soundEnabled && !getAudioContext()) match.soundEnabled = false;
    soundText.setText(match.soundEnabled ? 'Sound: ON (M)' : 'Sound: OFF (M)');
}

function readEffectVolumeIndex() {
    try {
        const level = Number(window.localStorage.getItem(EFFECT_VOLUME_KEY));
        return Math.max(0, EFFECT_VOLUME_LEVELS.indexOf(level));
    } catch {
        return 0;
    }
}

function cycleEffectVolume() {
    effectVolumeIndex = (effectVolumeIndex + 1) % EFFECT_VOLUME_LEVELS.length;
    try {
        window.localStorage.setItem(EFFECT_VOLUME_KEY, String(EFFECT_VOLUME_LEVELS[effectVolumeIndex]));
    } catch {
        // Con almacenamiento bloqueado, el selector sigue funcionando en memoria.
    }
    updateVolumeDisplay();
}

function updateVolumeDisplay() {
    const label = ZDGameLabels.volume(EFFECT_VOLUME_LEVELS[effectVolumeIndex]);
    volumeText.setText(label);
    menuVolumeText?.setText(label);
}

function getAudioContext() {
    if (typeof window === 'undefined') return null;
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return null;
    if (!audioContext) audioContext = new AudioContextClass();
    if (audioContext.state === 'suspended') audioContext.resume().catch(() => {});
    return audioContext;
}

function playSound(type) {
    if (!match.soundEnabled) return;
    if (type === 'shot') {
        const now = simulationTime();
        if (now - match.lastShotSound < AUDIO_SHOT_COOLDOWN) return;
        match.lastShotSound = now;
    }
    const context = getAudioContext();
    if (!context || context.state !== 'running') return;
    const specs = {
        shot: [290, 110, 0.045, 0.015],
        kill: [175, 65, 0.12, 0.055],
        powerup: [460, 850, 0.15, 0.045],
        life: [150, 55, 0.25, 0.08]
    };
    const [start, end, duration, volume] = specs[type];
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = 'triangle';
    oscillator.frequency.setValueAtTime(start, context.currentTime);
    oscillator.frequency.exponentialRampToValueAtTime(end, context.currentTime + duration);
    gain.gain.setValueAtTime(volume * EFFECT_VOLUME_LEVELS[effectVolumeIndex], context.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, context.currentTime + duration);
    oscillator.connect(gain);
    gain.connect(context.destination);
    oscillator.start();
    oscillator.stop(context.currentTime + duration);
}
