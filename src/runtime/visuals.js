// Adaptador Phaser: usa el estado compartido de la escena.

function createGameTextures() {
    if (this.textures.exists('soldier')) return;

    const art = this.add.graphics();
    const center = PLAYER_WIDTH / 2;
    for (const phase of [0, -1, 1]) {
        art.clear();
        art.fillStyle(0x172a2c).fillRoundedRect(2, 13, PLAYER_WIDTH - 4, 20, 3);
        // Sólo cambian los pies dentro de la misma textura y del mismo cuerpo.
        art.fillStyle(0x0c171b).fillRect(center - 5, 29 + phase * 2, 4, 6)
            .fillRect(center + 1, 29 - phase * 2, 4, 6);
        art.fillStyle(0x647d58).fillRoundedRect(1, 14, PLAYER_WIDTH - 2, 13, 4);
        art.fillStyle(0x344c41).fillRoundedRect(center - 5, 14, 10, 13, 2);
        art.fillStyle(0x97ad76).fillRect(center - 4, 20, 3, 4).fillRect(center + 1, 20, 3, 4);
        art.fillStyle(0xc49a73).fillCircle(center - 2, 12, 4);
        art.fillStyle(0x273a32).fillRoundedRect(center - 8, 4, 12, 10, 4);
        art.fillStyle(0xa5b87d).fillRoundedRect(center - 7, 4, 10, 7, 3);
        art.fillStyle(0x38544f).fillRect(center - 7, 10, 10, 2);
        art.fillStyle(0x101d23).fillRoundedRect(center + 3, 1, 4, 19, 1);
        art.fillStyle(0x9bafaf).fillRect(center + 4, 2, 1, 12);
        art.fillStyle(0xc49a73).fillRect(center + 3, 15, 4, 3);
        art.generateTexture(phase === 0 ? 'soldier' : 'soldier-step-' + phase, PLAYER_WIDTH, PLAYER_HEIGHT);
    }

    art.clear().fillStyle(0x203638).fillCircle(18, 19, 17);
    art.fillStyle(0x7b9568).fillCircle(18, 19, 13);
    art.fillStyle(0x293d3b).fillCircle(18, 19, 8);
    art.fillStyle(0xe4c580).fillRect(15, 2, 6, 16);
    art.fillStyle(0xa6c8c0).fillRect(17, 1, 2, 12);
    art.generateTexture('turret', 36, 38);

    {
        const { width, height } = ZOMBIE_TYPES.van;
        // Vista desde arriba: el frontal mira hacia abajo, en la dirección de avance.
        art.clear().fillStyle(0x131a20).fillRoundedRect(0, 15, 8, 17, 3)
            .fillRoundedRect(width - 8, 15, 8, 17, 3)
            .fillRoundedRect(0, 51, 8, 18, 3)
            .fillRoundedRect(width - 8, 51, 8, 18, 3);
        art.fillStyle(0x1b262f).fillRoundedRect(2, 3, width - 4, height - 5, 7);
        art.fillStyle(0x718c9b).fillRoundedRect(6, 7, width - 12, height - 13, 5);
        // Puertas traseras de carga y techo largo, propios de una furgoneta.
        art.fillStyle(0x9bb2ba).fillRoundedRect(17, 9, width - 34, 39, 3);
        art.fillStyle(0x485d69).fillRect(width / 2, 10, 2, 35);
        art.fillStyle(0xb7c9ca).fillRect(20, 12, 9, 2).fillRect(width - 29, 12, 9, 2);
        art.fillStyle(0x253945).fillRect(16, 48, width - 32, 2);
        art.fillStyle(0x8ea7b0).fillRoundedRect(17, 51, width - 34, 19, 3);
        // Las ventanillas delanteras están junto al parabrisas inferior.
        for (const x of [3, width - 16]) for (const y of [15, 41]) {
            art.fillStyle(0x111f26).fillRoundedRect(x, y, 13, 19, 2);
            art.fillStyle(0x3e7080).fillRect(x + 2, y + 2, 9, 15);
        }
        art.fillStyle(0x152a32).fillRoundedRect(18, 57, width - 36, 11, 2);
        art.fillStyle(0xb9d9db).fillRect(21, 59, width - 42, 3);
        art.fillStyle(0x425963).fillRect(19, 68, width - 38, 2);
        art.fillStyle(0x667f8b).fillRoundedRect(16, 71, width - 32, 5, 2);
        art.fillStyle(0x151f26).fillRect(19, 76, width - 38, 2);
        art.fillStyle(0xdf5c51).fillRect(7, 7, 9, 4).fillRect(width - 16, 7, 9, 4);
        art.fillStyle(0xffe6a1).fillRect(7, 73, 10, 5).fillRect(width - 17, 73, 10, 5);
        art.generateTexture('zombie-van', width, height);
        art.clear().fillStyle(0x243b39).fillRoundedRect(2, 11, 12, 7, 3);
        art.fillStyle(0x86b58b).fillCircle(8, 8, 7);
        art.fillStyle(0x35463c).fillRoundedRect(3, 2, 10, 4, 2);
        art.fillStyle(0xe4f0bb).fillRect(4, 7, 2, 2).fillRect(10, 7, 2, 2);
        art.fillStyle(0x263531).fillRect(6, 12, 5, 1);
        art.generateTexture('zombie-van-head', 16, 18);
        // El marco pasa por delante de los hombros y deja las cabezas sobresalir
        // del contorno lateral. Es independiente para conservar la colisión del vehículo.
        art.clear();
        for (const y of [29, 55]) {
            art.fillStyle(0x253945).fillRect(2, y, 14, 4).fillRect(width - 16, y, 14, 4);
            art.fillStyle(0xb0c3c4).fillRect(3, y, 12, 1).fillRect(width - 15, y, 12, 1);
        }
        art.generateTexture('zombie-van-window-frame', width, height);
    }
    {
        const { width, height } = ZOMBIE_TYPES.mini;
        art.clear().fillStyle(0x302a31).fillRoundedRect(4, 6, 12, 19, 3);
        art.fillStyle(0xd5a36d).fillRoundedRect(6, 8, 8, 12, 2);
        art.fillStyle(0x8dd3ad).fillCircle(10, 7, 6);
        art.fillStyle(0x121f25).fillRect(5, 6, 11, 3);
        art.fillStyle(0xececa7).fillRect(7, 7, 2, 2).fillRect(12, 7, 2, 2);
        art.fillStyle(0x282c33).fillRect(4, 22, 5, 5).fillRect(12, 22, 5, 5);
        art.generateTexture('zombie-mini', width, height);
    }
    {
        const { width, height } = ZOMBIE_TYPES.smart;
        art.clear().fillStyle(0x1b2b38).fillRoundedRect(6, 9, width - 12, height - 12, 4);
        art.fillStyle(0x66b8d4).fillRoundedRect(9, 15, width - 18, 19, 3);
        art.fillStyle(0x263b45).fillRect(5, 33, 8, 10).fillRect(width - 13, 33, 8, 10);
        art.fillStyle(0x28383d).fillCircle(width / 2, 12, 10);
        art.fillStyle(0xcef9f2).fillRect(7, 9, width - 14, 5);
        art.fillStyle(0x1a232a).fillRect(11, 10, 4, 3).fillRect(width - 15, 10, 4, 3);
        art.generateTexture('zombie-smart', width, height);
    }
    for (const [type, { width, height, color }] of Object.entries(ZOMBIE_TYPES)) {
        if (['van', 'mini', 'smart'].includes(type)) continue;
        const fast = type === 'fast';
        const boss = type === 'boss';
        const broad = type === 'tough' || boss;
        const headX = width * (fast ? 0.66 : 0.49);
        const headY = height * 0.61;
        const head = Math.min(boss ? 14 : 9, width * 0.23);
        const shoulder = width * (broad ? 0.17 : 0.24);
        const skin = fast ? 0xa5a969 : 0x8ba978;

        art.clear();
        art.fillStyle(0x241d29).fillRoundedRect(width * 0.26, height * 0.08, width * 0.19, height * 0.42, 3);
        art.fillRoundedRect(width * 0.55, height * 0.02, width * 0.18, height * 0.46, 3);
        art.fillStyle(0x32283a).fillRoundedRect(shoulder - 2, height * 0.22, width - 2 * shoulder + 4, height * 0.43, 5);
        art.fillStyle(color).fillRoundedRect(shoulder, height * 0.24, width - 2 * shoulder, height * 0.32, 4);
        art.fillTriangle(shoulder, height * 0.47, width * 0.45, height * 0.57, width * 0.24, height * 0.66);
        art.fillStyle(0x352336).fillTriangle(width * 0.41, height * 0.27, width * 0.54, height * 0.27,
            width * 0.47, height * 0.45);
        art.fillStyle(skin).fillRoundedRect(width * (fast ? 0.16 : 0.04), height * 0.48, width * 0.20,
            height * (fast ? 0.29 : 0.38), 4);
        art.fillRoundedRect(width * 0.78, height * 0.51, width * 0.20, height * 0.46, 4);
        if (broad) {
            art.fillStyle(0x503449).fillRoundedRect(1, height * 0.32, width * 0.25, height * 0.26, 4);
            art.fillRoundedRect(width * 0.74, height * 0.32, width * 0.25, height * 0.26, 4);
        }
        art.fillStyle(0x30372b).fillCircle(headX, headY, head + 1);
        art.fillStyle(skin).fillCircle(headX, headY + 1, head);
        art.fillStyle(0x2b292b).fillRect(headX - head * 0.60, headY, head * 1.20, 2);
        art.fillRect(headX - head * 0.24, headY + head * 0.55, head * 0.6, 2);
        art.fillStyle(0xfbe5ad).fillRect(headX - head * 0.52, headY, 2, 1);
        art.fillRect(headX + head * 0.36, headY, 2, 1);
        if (boss) {
            art.fillStyle(0xd4c492).fillTriangle(headX - 13, headY - 5, headX - 10, headY - 18, headX - 4, headY - 8);
            art.fillTriangle(headX + 4, headY - 8, headX + 10, headY - 18, headX + 13, headY - 5);
        }
        art.generateTexture('zombie-' + type, width, height);
    }
    for (const [style, color] of Object.entries({ brute: 0x9955dd, weaver: 0x56b5c7,
        spitter: 0xd7806b, generator: 0x78a947 })) {
        const { width, height } = ZOMBIE_TYPES.boss;
        art.clear().fillStyle(0x292331).fillRoundedRect(4, 5, width - 8, height - 10, 13);
        art.fillStyle(color).fillRoundedRect(10, 13, width - 20, height - 25, 12);
        art.fillStyle(0x242632).fillCircle(27, 32, 8).fillCircle(53, 32, 8);
        art.fillStyle(0xf7ebbd).fillCircle(27, 32, 3).fillCircle(53, 32, 3);
        if (style === 'generator') {
            art.lineStyle(4, 0xd4ed88).strokeCircle(40, 37, 17);
            art.fillStyle(0x283b25).fillCircle(40, 37, 9);
            art.fillStyle(0xf0ffb3).fillTriangle(37, 27, 47, 37, 37, 47);
        } else if (style === 'spitter') art.fillStyle(0x482329).fillCircle(40, 52, 10);
        else if (style === 'weaver') art.fillStyle(0xd5f3f2).fillTriangle(28, 3, 40, 19, 52, 3);
        else art.fillStyle(0xf2d99c).fillRect(16, 48, 48, 7);
        art.generateTexture('zombie-boss-' + style, width, height);
    }

    art.clear().fillStyle(0xffc86d, 0.45).fillRoundedRect(1, 8, BULLET_WIDTH - 2, 10, 1);
    art.fillStyle(0xffe5a4).fillRoundedRect(1, 0, BULLET_WIDTH - 2, 12, 1);
    art.generateTexture('bullet', BULLET_WIDTH, BULLET_HEIGHT);

    for (const width of GATE_WIDTHS) {
        const middle = width / 2;
        art.clear().fillStyle(0x101923).fillRect(4, 4, width - 8, GATE_HEIGHT - 8);
        art.fillStyle(0x97abb4).fillRect(2, 7, 2, 18).fillRect(width - 4, 7, 2, 18);
        art.fillStyle(0xf5cd8e).fillRect(middle - 7, 2, 14, 2).fillRect(middle - 7, GATE_HEIGHT - 4, 14, 2);
        art.generateTexture('gate-frame-' + width, width, GATE_HEIGHT);
    }

    for (const width of SPIKE_WIDTHS) for (let rows = 1; rows <= ROAD_DAMAGE_MAX_ROWS; rows++) {
        const height = SPIKE_HEIGHT * rows;
        // Parche de asfalto roto: forma parte del suelo, sin pinchos elevados.
        art.clear().fillStyle(0x333737).fillRect(0, 0, width, height);
        for (let y = 0; y < height; y += 15) for (let x = 0; x < width; x += 12) {
            const shift = (x * 7 + y * 3) % 7;
            art.fillStyle(0x121b1e).fillTriangle(x, y + 2, x + 12, y + 5, x + shift, y + 14);
            art.fillStyle(0x555953).fillTriangle(x + 2, y + 2, x + 10, y + 4, x + 6, y + 8);
            art.lineStyle(1, 0x929080).lineBetween(x + 2, y + 2, x + 10, y + 4);
            art.lineStyle(1, 0x080f13).lineBetween(x + 6, y + 8, x + 11, y + 14);
            art.fillStyle(0x777468).fillRect(x + shift, y + 11, 2, 2);
        }
        art.generateTexture('spike-strip-' + width + (rows === 1 ? '' : '-' + rows), width, height);
    }

    // Tronco tumbado: corteza longitudinal y secciones de madera, sin travesaños.
    art.clear().fillStyle(0x38271c).fillRoundedRect(0, 0, BARRICADE_WIDTH, BARRICADE_HEIGHT, 9);
    art.fillStyle(0x795035).fillRoundedRect(3, 2, BARRICADE_WIDTH - 6, BARRICADE_HEIGHT - 5, 8);
    art.fillStyle(0xa57549).fillRoundedRect(6, 3, BARRICADE_WIDTH - 12, 7, 3);
    for (const y of [8, 14, 21, 26]) {
        art.lineStyle(2, y === 8 ? 0xc09260 : 0x4d3325)
            .lineBetween(10, y, 25, y - 2).lineBetween(27, y - 2, 53, y);
    }
    art.lineStyle(2, 0x402c21).strokeEllipse(37, 14, 10, 5);
    art.lineStyle(1, 0xb18252).lineBetween(34, 13, 39, 14);
    for (const x of [6, BARRICADE_WIDTH - 6]) {
        art.fillStyle(0x503524).fillEllipse(x, 15, 12, 28);
        art.fillStyle(0xd2a36b).fillEllipse(x, 14, 9, 23);
        art.lineStyle(1, 0x94623c).strokeEllipse(x, 14, 5, 16);
        art.lineBetween(x, 5, x + 1, 13).lineBetween(x + 1, 13, x - 2, 19);
    }
    art.generateTexture('barricade', BARRICADE_WIDTH, BARRICADE_HEIGHT);

    const car = ROAD_OBSTACLES.car;
    art.clear().fillStyle(0x13191c).fillRoundedRect(0, 12, car.width, 70, 4);
    art.fillStyle(0x70594a).fillRoundedRect(3, 0, car.width - 6, car.height, 7);
    art.fillStyle(0xa08368).fillRoundedRect(7, 4, 40, 24, 4);
    art.fillStyle(0x253b43).fillRect(9, 29, 36, 14).fillRect(9, 65, 36, 12);
    art.fillStyle(0x887765).fillRect(8, 44, 38, 20);
    art.lineStyle(2, 0x292c2c).lineBetween(17, 30, 30, 42).lineBetween(30, 42, 38, 32);
    art.fillStyle(0xd8cba1).fillRect(7, 2, 8, 4).fillRect(39, 2, 8, 4);
    art.fillStyle(0x773c31).fillRect(7, 87, 8, 4).fillRect(39, 87, 8, 4);
    art.generateTexture(car.texture, car.width, car.height);
    // Neumático a ras del suelo: el centro queda transparente, no es un tapacubos.
    art.clear().lineStyle(8, 0x101416).strokeCircle(14, 14, 10);
    art.lineStyle(2, 0x586064).strokeCircle(14, 14, 10);
    for (let index = 0; index < 12; index++) {
        const angle = index * Math.PI / 6;
        art.lineStyle(2, 0x343c3f).lineBetween(
            14 + Math.cos(angle) * 11, 14 + Math.sin(angle) * 11,
            14 + Math.cos(angle + 0.12) * 13, 14 + Math.sin(angle + 0.12) * 13);
    }
    art.lineStyle(1, 0x89918d).strokeCircle(14, 14, 7);
    art.lineStyle(2, 0x080d0f).strokeCircle(14, 14, 5);
    art.generateTexture(ROAD_OBSTACLES.tire.texture, 28, 28);
    // Base circular conservada; luces y punta desplazada dan volumen cenital.
    art.clear().fillStyle(0x171b1c).fillCircle(12, 12, 12);
    art.fillStyle(0xa94b20).fillCircle(12, 11, 10);
    art.lineStyle(1, 0xf9a345).strokeCircle(12, 11, 9);
    art.fillStyle(0xf08025).fillCircle(11, 10, 8);
    art.fillStyle(0xffeee0).fillCircle(10.5, 9, 6);
    art.fillStyle(0xb7b8ae).fillEllipse(12.5, 11, 5, 7);
    art.fillStyle(0xf58b2c).fillCircle(10, 8, 4);
    art.fillStyle(0xffbd60).fillCircle(9, 7, 2);
    art.fillStyle(0x8e3a19).fillCircle(10, 8, 1);
    art.generateTexture(ROAD_OBSTACLES.cone.texture, 24, 24);

    const pickupColors = [0xdca4ff, 0xffa886, 0x88eafe];
    for (const [index, color] of pickupColors.entries()) {
        art.clear().fillStyle(0x13242e).fillRoundedRect(1, 1, POWERUP_SIZE - 2, POWERUP_SIZE - 2, 5);
        art.fillStyle(color).fillRect(6, 3, 13, 1).fillRect(6, POWERUP_SIZE - 4, 13, 1);
        if (index === PICKUP_TYPES.RAPID_FIRE) {
            art.fillTriangle(6, 13, 13, 5, 13, 13).fillTriangle(12, 20, 19, 11, 12, 11);
        } else if (index === PICKUP_TYPES.DAMAGE) {
            art.fillTriangle(12.5, 5, 18, 12, 7, 12);
            art.fillRoundedRect(8, 11, 9, 8, 1);
            art.fillStyle(0x713c34).fillRect(8, 16, 9, 2);
        } else {
            for (const y of [7, 13]) {
                art.fillTriangle(6, y + 4, 12, y - 1, 12, y + 2);
                art.fillTriangle(12, y - 1, 19, y + 4, 12, y + 2);
            }
        }
        art.generateTexture('powerup-' + index, POWERUP_SIZE, POWERUP_SIZE);
    }
    art.clear().fillStyle(0x385344).fillRoundedRect(8, 1, 9, 7, 2);
    art.fillStyle(0xe8fff4).fillRoundedRect(0, 5, POWERUP_SIZE, POWERUP_SIZE - 6, 4);
    art.fillStyle(0x19865d).fillRect(10, 8, 5, 13).fillRect(6, 12, 13, 5);
    art.generateTexture('powerup-' + PICKUP_TYPES.MEDKIT, POWERUP_SIZE, POWERUP_SIZE);
    art.clear().fillStyle(0x183d48).fillRoundedRect(0, 0, POWERUP_SIZE, POWERUP_SIZE, 3);
    art.fillStyle(0x83eeff).fillRect(3, 4, 19, 2).fillRect(3, 19, 19, 2);
    for (const x of [7, 15]) {
        art.fillTriangle(x, 7, x + 4, 7, x + 2, 3).fillRect(x, 7, 4, 11);
    }
    art.generateTexture('powerup-' + PICKUP_TYPES.PIERCING, POWERUP_SIZE, POWERUP_SIZE);
    art.clear().fillStyle(0x495448).fillRoundedRect(0, 0, POWERUP_SIZE, POWERUP_SIZE, 3);
    art.fillStyle(0xc3b78d).fillRect(3, 4, 19, 3).fillRect(3, 18, 19, 3);
    for (const x of [6, 11, 16]) art.fillRect(x, 10, 3, 6);
    art.generateTexture('supply-crate', POWERUP_SIZE, POWERUP_SIZE);
    art.destroy();
}

function createBackdrop() {
    const art = this.add.graphics();
    art.fillStyle(0x282d31).fillRect(0, 0, GAME_WIDTH, ROAD_TILE_HEIGHT);
    art.fillStyle(0x444744).fillRect(0, 0, 12, ROAD_TILE_HEIGHT)
        .fillRect(GAME_WIDTH - 12, 0, 12, ROAD_TILE_HEIGHT);
    art.fillStyle(0xc5bc99).fillRect(14, 0, 2, ROAD_TILE_HEIGHT)
        .fillRect(GAME_WIDTH - 16, 0, 2, ROAD_TILE_HEIGHT);
    const laneWidth = GAME_WIDTH / ZOMBIE_SPAWN_LANES;
    for (let lane = 1; lane < ZOMBIE_SPAWN_LANES; lane++) {
        art.fillStyle(0x9c9f91, 0.5).fillRect(lane * laneWidth - 1, 12, 2, 42)
            .fillRect(lane * laneWidth - 1, 76, 2, 42);
    }
    // Textura periódica: no se generan objetos ni números aleatorios por paso.
    for (let index = 0; index < 64; index++) {
        art.fillStyle(index % 2 ? 0x383d3e : 0x1f262a, 0.5)
            .fillRect(20 + index * 73 % (GAME_WIDTH - 40), index * 37 % ROAD_TILE_HEIGHT, 2, 2);
    }
    if (!this.textures.exists('road')) art.generateTexture('road', GAME_WIDTH, ROAD_TILE_HEIGHT);
    art.destroy();
    roadTiles = Array.from({ length: Math.ceil(GAME_HEIGHT / ROAD_TILE_HEIGHT) + 2 }, (_, index) =>
        this.add.image(GAME_WIDTH / 2, (index - 1) * ROAD_TILE_HEIGHT, 'road')
            .setOrigin(0.5, 0).setDepth(-10));
    const overlay = this.add.graphics().setDepth(-9);
    overlay.fillStyle(0x9b6857, 0.5).fillRect(0, GAME_OVER_THRESHOLD, GAME_WIDTH, 2);
    overlay.fillStyle(0x0d1820, 0.82).fillRect(0, 0, GAME_WIDTH, 182);
}

function updateRoadVisuals() {
    if (reducedMotion) return;
    // Referencia de avance compartida con las puertas. Enemigos conservan su velocidad relativa.
    roadOffset = (roadOffset + SOLDIER_POWERUP_SPEED) % ROAD_TILE_HEIGHT;
    roadTiles.forEach((tile, index) => { tile.y = (index - 1) * ROAD_TILE_HEIGHT + roadOffset; });
}

function drawRoadSection() {
    const { art, kind, left, right, y, height, marker } = roadSection;
    const top = y - height / 2;
    const bottom = y + height / 2;
    art.clear();
    const gap = (x, width) => {
        if (!width) return;
        art.fillStyle(0x080f14).fillRect(x, top, width, height);
        for (let offset = 0; offset < height; offset += 24) {
            art.fillStyle(0x4b4d46).fillTriangle(x, top + offset, x + 9, top + offset + 8, x, top + offset + 18);
            art.fillTriangle(x + width, top + offset, x + width - 9, top + offset + 8, x + width, top + offset + 18);
        }
        art.lineStyle(3, 0xe5b561).lineBetween(x, bottom, x + width, bottom);
    };
    if (isRoadGap(kind)) {
        gap(left, right - left);
        if (kind === 'bridge') {
            const open = roadSection.bridgeState === 'open';
            const warning = open && roadSection.bridgeClosesAt - simulationTime() <= BRIDGE_WARNING_MS;
            const color = warning ? 0xffaf40 : open ? 0x63bbaa : 0xa8a8ad;
            if (open) {
                art.fillStyle(0x526b69).fillRect(left + 3, top, right - left - 6, height);
                for (let offset = 0; offset < height; offset += 24)
                    art.lineStyle(2, color).lineBetween(left + 3, top + offset, right - 3, top + offset);
                // Interruptor estrecho en el extremo posterior; el centro queda libre.
                art.fillStyle(0x102e32).fillRect(right - BRIDGE_RENEW_TARGET_WIDTH - 5,
                    top + 2, BRIDGE_RENEW_TARGET_WIDTH + 4, BRIDGE_TARGET_HEIGHT + 4);
                art.fillStyle(color).fillRect(right - BRIDGE_RENEW_TARGET_WIDTH - 3,
                    top, BRIDGE_RENEW_TARGET_WIDTH, BRIDGE_TARGET_HEIGHT);
            } else if (roadSection.bridgeState === 'folded') {
                art.fillStyle(color).fillRect(left, bottom - BRIDGE_TARGET_HEIGHT / 2,
                    right - left, BRIDGE_TARGET_HEIGHT);
                const healthWidth = right - left - 12;
                art.fillStyle(0x383c41).fillRect(left + 6, bottom - 4, healthWidth, 5);
                art.fillStyle(0xffe6a3).fillRect(left + 6, bottom - 4,
                    healthWidth * roadSection.bridgeHealth / roadSection.bridgeMaxHealth, 5);
            }
        }
    }
    else {
        gap(0, left); gap(right, GAME_WIDTH - right);
        if (kind === 'tunnel') {
            // Macizo de roca, penumbra interior y boca abovedada vista desde arriba.
            art.fillStyle(0x424847).fillRect(0, top, left - 7, height)
                .fillRect(right + 7, top, GAME_WIDTH - right - 7, height);
            art.fillStyle(0x060e16, 0.48).fillRect(left, top, right - left, height);
            for (let inset = 0; inset < 24; inset += 6) {
                art.lineStyle(6, inset < 12 ? 0x8c938e : 0x343f43)
                    .lineBetween(left - 10 + inset, bottom - 32, left + 22, bottom - inset)
                    .lineBetween(left + 22, bottom - inset, right - 22, bottom - inset)
                    .lineBetween(right - 22, bottom - inset, right + 10 - inset, bottom - 32);
            }
        }
        for (const x of [left, right]) {
            if (kind === 'tunnel') {
                art.fillStyle(0x3c494f).fillRect(x - 7, top, 14, height);
                art.lineStyle(2, 0x94a5a8).lineBetween(x, top, x, bottom);
                for (let offset = 8; offset < height; offset += 48) {
                    art.fillStyle(0xffdc83).fillRect(x - 3, top + offset, 6, 12);
                }
            } else {
                if (x === 0 || x === GAME_WIDTH) continue;
                art.lineStyle(5, 0xadb9b9).lineBetween(x, top, x, bottom);
                for (let offset = 0; offset < height; offset += 28) {
                    art.fillStyle(0x59686c).fillRect(x - 7, top + offset, 14, 5);
                }
            }
        }
    }
    marker.setText(kind === 'cut' ? 'ROAD GAP ↓' : kind === 'tunnel' ? 'TUNNEL ↓' : 'GUARDRAIL ↓');
    if (roadSection.tunnelSpike) {
        const { shape } = roadSection.tunnelSpike;
        const x = shape.x - shape.width / 2;
        const y = shape.y - shape.height / 2;
        art.fillStyle(0x672c37).fillRect(x, y, shape.width, shape.height);
        for (let row = y; row < y + shape.height; row += 15)
            for (let col = x + 3; col < x + shape.width - 6; col += 12) {
                art.fillStyle(0x141b1d).fillTriangle(col, row + 12, col + 6, row + 2, col + 12, row + 12);
                art.lineStyle(1, 0xffae79).lineBetween(col + 6, row + 2, col + 12, row + 12);
            }
        marker.setText('TUNNEL: DAMAGE LANE ' + (roadSection.tunnelSpike.lane + 1));
    }
    if (roadSection.rewardSpikes) {
        for (const { shape } of roadSection.rewardSpikes) {
            const left = shape.x - shape.width / 2;
            const top = shape.y - shape.height / 2;
            art.fillStyle(0x7b2939).fillRect(left, top, shape.width, shape.height);
            for (let x = left + 2; x < left + shape.width - 6; x += 12)
                art.fillStyle(0x12191d).fillTriangle(x, top + shape.height - 2,
                    x + 6, top + 2, x + 12, top + shape.height - 2);
        }
        marker.setText('TUNNEL: DAMAGE + SPIKES');
    }
    if (kind === 'bridge') {
        const remaining = roadSection.bridgeClosesAt - simulationTime();
        marker.setText(roadSection.bridgeState === 'folded'
            ? `SHOOT BRIDGE: ${roadSection.bridgeHealth}/${roadSection.bridgeMaxHealth} ↓`
            : roadSection.bridgeState === 'closed' ? 'BRIDGE CLOSED ↓'
            : `${remaining <= BRIDGE_WARNING_MS ? 'CLOSING! SHOOT!' : 'BRIDGE OPEN'} ${Math.max(0, remaining / 1000).toFixed(1)}s ↓`);
        // Mantener el aviso de cierre dentro de la pantalla durante todo el cruce.
    }
    marker.setPosition((left + right) / 2,
        Math.max(202, kind === 'bridge' ? Math.min(GAME_HEIGHT - 100,
            roadSection.bridgeState === 'open' ? top + BRIDGE_TARGET_HEIGHT + 35
                : bottom + BRIDGE_TARGET_HEIGHT / 2 + 14) : bottom - 18));
    marker.setVisible(kind === 'bridge' || bottom < GAME_HEIGHT - SINGLE_ROW_BOTTOM_MARGIN - PLAYER_HEIGHT);
}

function updateSoldierMotionVisuals() {
    for (const [index, soldier] of players.children.entries.entries()) {
        const phase = Math.floor(match.simulationTick / SOLDIER_STEP_TICKS + index / 2) % 2 ? -1 : 1;
        soldier.setTexture(reducedMotion ? 'soldier' : 'soldier-step-' + phase);
        if (soldier.alpha < 1) soldier.setAlpha(Math.min(1, soldier.alpha + 0.045));
    }
}

function showFormationHint(rear, slots) {
    if (formationHint?.active) formationHint.destroy();
    const row = slots.filter(slot => slot.y === rear.y);
    const left = row[0].x - PLAYER_WIDTH / 2;
    const right = row.at(-1).x + PLAYER_WIDTH / 2;
    const outline = this.add.rectangle((left + right) / 2, rear.y, right - left, PLAYER_HEIGHT + 4, 0, 0)
        .setStrokeStyle(1, 0xb9fff2).setAlpha(0.55).setDepth(6);
    formationHint = outline;
    if (!reducedMotion) this.tweens.add({ targets: outline, alpha: 0, duration: FORMATION_HINT_MS });
    this.time.delayedCall(FORMATION_HINT_MS, () => {
        if (outline.active) outline.destroy();
        if (formationHint === outline) formationHint = null;
    });
}

function updateEntryWarning(time) {
    const visible = !match.gameOver && getZombieGroup().type !== 'mini' &&
        !match.warnedZombieBlocked &&
        match.zombiesSpawned < match.zombiesPerWave &&
        match.lastSpawn > time && match.lastSpawn - time <= match.entryWarningLead;
    const x = visible ? getNextZombieX() : null;
    if (x !== null) {
        if (match.warnedZombieIndex !== match.zombiesSpawned) {
            match.warnedZombieIndex = match.zombiesSpawned;
            match.warnedZombieX = x;
        }
        const boss = isBossWave();
        // El marcador anuncia el jefe sin delatar el carril de entrada reservado.
        entryMarker.x = boss ? GAME_WIDTH / 2 : x;
        const label = boss ? 'BOSS INCOMING' : 'ZOMBIES';
        if (entryMarker.text !== label) {
            entryMarker.setText(label)
                .setColor(boss ? '#fff1c6' : '#d7fbff')
                .setBackgroundColor(boss ? '#5b3d16' : '#165368');
        }
    }
    entryMarker.setVisible(x !== null);
}

function spawnDeathParticles(x, y) {
    if (reducedMotion) return;
    for (let i = 0; i < PARTICLE_COUNT; i++) {
        const particle = this.add.circle(x, y, 3, 0xff9f81);
        this.tweens.add({
            targets: particle,
            x: x + Phaser.Math.Between(-35, 35),
            y: y + Phaser.Math.Between(-35, 35),
            alpha: 0,
            duration: 230,
            ease: 'Quad.Out',
            onComplete: () => particle.destroy()
        });
    }
}

function animateCollection(x, y) {
    if (reducedMotion) return;
    const ring = this.add.circle(x, y, 12, 0xffffff, 0)
        .setStrokeStyle(2, 0xb9fff2).setDepth(6);
    this.tweens.add({
        targets: ring, scaleX: 2, scaleY: 2, alpha: 0, duration: 180, ease: 'Quad.Out',
        onComplete: () => ring.destroy()
    });
}

function showUpgradeText(text) {
    this.tweens.killTweensOf(powerupText);
    this.tweens.add({
        targets: powerupText,
        alpha: { from: 1, to: 0 },
        duration: 2000,
        onStart: () => {
            powerupText.setText(text);
            powerupText.alpha = 1;
        }
    });
}

function updateHealthBar(zombie) {
    let healthPercent = Math.max(0, zombie.health / zombie.maxHealth);
    let color = healthPercent > 0.66 ? 0x65dbc6 : healthPercent > 0.33 ? 0xffd086 : 0xff826e;
    zombie.healthBar.setFillStyle(color);
    zombie.healthBar.scaleX = healthPercent;
}
