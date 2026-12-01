// Instrumentación exclusiva de AR-05: no se carga en index.html.
const profileResult = document.getElementById('result');
const profileRows = [];
let profileFailure = null;
window.addEventListener('error', event => { profileFailure = event.message; });
window.addEventListener('unhandledrejection', event => { profileFailure = String(event.reason); });

function profilePercentiles(values) {
    const sorted = [...values].sort((a, b) => a - b);
    const at = p => sorted[Math.ceil(p * sorted.length) - 1];
    return { p50: at(0.5), p95: at(0.95), p99: at(0.99), max: sorted.at(-1) };
}

function beginFrameProfile() {
    if (!game.scene.scenes[0]?.sys.isActive() || !players) {
        setTimeout(beginFrameProfile, 20);
        return;
    }
    const scene = game.scene.scenes[0];
    startGame.call(scene);
    clearSoldierPowerups();
    match.waveObjects = [];
    nextLightObstacleAt = Infinity;
    match.soldierLimit = MAX_SOLDIERS;
    match.numSoldiers = MAX_SOLDIERS;
    updateSoldiersFormation.call(scene);
    match.currentWave = 32;
    match.zombiesPerWave = 100;
    match.lastSpawn = Number.MAX_SAFE_INTEGER;
    scoutEnteredThisWave = true;
    for (const soldier of players.children.entries) soldier.nextShotAt = Infinity;
    for (let index = 0; index < 60; index++) {
        spawnZombie.call(scene, ['normal', 'fast', 'tough'][index % 3], getLaneCenter(index % 5));
    }
    for (let index = 0; index < 128; index++) shootBulletFrom.call(scene, players.children.entries[index % 24]);
    const shots = [...bullets.children.entries];
    const enemies = [...zombies.children.entries];
    let collisions = 0;
    let trafficSnapshots = 0;
    let bulletChecks = 0;
    let simulation = 0;
    let frameStart = 0;
    let renderStart = 0;
    let previousFrame = null;
    let interval = 0;
    let frame = 0;
    const originalCollisions = handleBulletCollisions;
    const originalTraffic = getTrafficShapes;
    const originalCheckCollision = checkCollision;
    getTrafficShapes = function (...args) {
        trafficSnapshots++;
        return originalTraffic(...args);
    };
    checkCollision = function (...args) {
        bulletChecks++;
        return originalCheckCollision(...args);
    };
    handleBulletCollisions = function () {
        const start = performance.now();
        originalCollisions.call(this);
        collisions += performance.now() - start;
    };
    // Phaser Systems conserva sceneUpdate al arrancar la escena.
    const updateScene = scene.sys.sceneUpdate;
    scene.sys.sceneUpdate = function (time, delta) {
        // Reposición fuera del cronómetro de simulación; incluida en CPU total.
        shots.forEach((shot, index) => {
            shot.body.reset(getLaneCenter(index % 5), 45 + Math.floor(index / 5) * 3);
            shot.body.setVelocityY(-BULLET_SPEED);
        });
        enemies.forEach((enemy, index) => enemy.body.reset(getLaneCenter(index % 5), 250 + Math.floor(index / 5) * 16));
        const start = performance.now();
        updateScene.call(this, time, delta);
        simulation += performance.now() - start;
    };
    const before = () => {
        frameStart = performance.now();
        interval = previousFrame === null ? 0 : frameStart - previousFrame;
        previousFrame = frameStart;
        collisions = 0;
        trafficSnapshots = 0;
        bulletChecks = 0;
        simulation = 0;
    };
    const preRender = () => { renderStart = performance.now(); };
    const after = () => {
        const end = performance.now();
        const repetition = Math.floor(frame / 480);
        if (frame % 480 >= 120) profileRows.push({
            repetition: repetition + 1, interval, cpu: end - frameStart,
            simulation, collisions, render: end - renderStart,
            trafficSnapshots, bulletChecks,
            soldiers: players.countActive(), bullets: bullets.countActive(), zombies: zombies.countActive(),
            visible: document.visibilityState === 'visible'
        });
        frame++;
        if (frame < 1440) return;
        game.events.off(Phaser.Core.Events.PRE_STEP, before);
        game.events.off(Phaser.Core.Events.PRE_RENDER, preRender);
        game.events.off(Phaser.Core.Events.POST_RENDER, after);
        handleBulletCollisions = originalCollisions;
        getTrafficShapes = originalTraffic;
        checkCollision = originalCheckCollision;
        scene.sys.sceneUpdate = updateScene;
        const metrics = ['interval', 'cpu', 'simulation', 'collisions', 'render',
            'trafficSnapshots', 'bulletChecks'];
        window.frameProfile = {
            phaser: Phaser.VERSION, userAgent: navigator.userAgent,
            renderer: game.renderer.type === Phaser.WEBGL ? 'WebGL' : 'Canvas',
            viewport: { width: innerWidth, height: innerHeight, dpr: devicePixelRatio },
            hardwareConcurrency: navigator.hardwareConcurrency,
            error: profileFailure,
            countsValid: profileRows.every(row => row.soldiers === 24 && row.bullets === 128 && row.zombies === 60 && row.visible),
            summary: Object.fromEntries(metrics.map(key => [key, profilePercentiles(profileRows.map(row => row[key]))])),
            repetitions: [1, 2, 3].map(rep => Object.fromEntries(metrics.map(key =>
                [key, profilePercentiles(profileRows.filter(row => row.repetition === rep).map(row => row[key]))]))),
            overBudget: profileRows.filter(row => row.interval > 1000 / 60 + 1).length,
            samples: profileRows
        };
        profileResult.textContent = JSON.stringify({ ...window.frameProfile, samples: profileRows.length }, null, 2);
        fetch('/ar-05-results', {
            method: 'POST', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ profile: new URLSearchParams(location.search).get('profile') || 'desktop',
                recordedAt: new Date().toISOString(), ...window.frameProfile })
        }).then(response => {
            if (!response.ok) throw new Error('HTTP ' + response.status);
            profileResult.textContent += '\nMuestras guardadas en docs/.';
        }).catch(error => { profileResult.textContent += '\nGuardado no disponible: ' + error; });
        match.pausedAt = simulationTime();
    };
    game.events.on(Phaser.Core.Events.PRE_STEP, before);
    game.events.on(Phaser.Core.Events.PRE_RENDER, preRender);
    game.events.on(Phaser.Core.Events.POST_RENDER, after);
}
beginFrameProfile();
