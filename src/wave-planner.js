// Planificacion reproducible: estado, configuracion y semilla entran por parametro.
(function (root) {
const ENCOUNTER_CATALOG = [
    { id: 'rest', pieces: [], cost: 0, early: 3, late: 2, needs: [], minWave: 1, space: 0, lead: 0 },
    { id: 'gate', pieces: ['gate'], cost: 1, early: 5, late: 2, needs: [], minWave: 2, space: 88, lead: 1200 },
    { id: 'spikes', pieces: ['spikes'], cost: 2, early: 3, late: 2, needs: [], minWave: 3, space: 96, lead: 1600 },
    { id: 'barrier', pieces: ['barricade'], cost: 2, early: 3, late: 2, needs: [], minWave: 4, space: 66, lead: 1400 },
    { id: 'road', pieces: ['road'], cost: 2, early: 2, late: 2, needs: [], minWave: 6,
        space: 208, lead: 2200, restWaves: 1, incompatible: ['spike_horde'] },
    { id: 'van', pieces: ['van'], cost: 2, early: 0, late: 2, needs: [], minWave: 9,
        space: 64, lead: 1800, restWaves: 2 },
    { id: 'tunnel_spikes', pieces: ['road'], cost: 4, early: 0, late: 4,
        needs: ['road'], minWave: 11, space: 208, lead: 3000,
        restWaves: 2, incompatible: ['spikes', 'spike_horde'] },
    // JG-107: botiquines con probabilidad por ronda, independientes del presupuesto.
    // { id: 'aid', pieces: ['medkit'], cost: 1, early: 2, late: 2, needs: [], minWave: 3, space: 25, lead: 1200, restWaves: 2 },
    { id: 'scout', pieces: ['scout'], cost: 1, early: 2, late: 2, needs: [], minWave: 3, space: 20, lead: 1200, restWaves: 2 },
    // JG-88: el señuelo asociado a la horda queda inactivo junto con las hordas.
    // { id: 'decoy', pieces: ['decoy'], cost: 2, early: 2, late: 3, needs: [], minWave: 7, space: 32, lead: 1800, restWaves: 1 },
    // JG-88: { id: 'spike_horde', pieces: ['spikes'], cost: 3, early: 0, late: 5, needs: ['spikes'], minWave: 7,
    //     space: 96, lead: 2200, horde: true, incompatible: ['road'] },
    { id: 'log_barrel', pieces: ['barricade'], cost: 4, early: 0, late: 4, needs: ['barricade'], minWave: 8, space: 120, lead: 2200, barrel: true },
    // JG-88: { id: 'horde_reward', pieces: ['gate'], cost: 3, early: 0, late: 5, needs: ['gate'], minWave: 8,
    //     space: 88, lead: 2200, horde: true }
].map(card => ({ incompatible: [], restWaves: 0, ...card }));

function encounterRandom(match) {
    let state = match.encounterRandomState;
    state ^= state << 13; state ^= state >>> 17; state ^= state << 5;
    match.encounterRandomState = state >>> 0;
    return match.encounterRandomState / 0x100000000;
}

function medkitChance(wave, magnet = false) {
    return Math.max(0.10, 0.25 - Math.max(0, wave - 4) * 0.01) + (magnet ? 0.15 : 0);
}

function medicDropRoll(seed, wave, killIndex) {
    let value = (seed ^ Math.imul(wave, 0x9e3779b9) ^ Math.imul(killIndex, 0x85ebca6b)) >>> 0;
    value ^= value >>> 16;
    value = Math.imul(value, 0x7feb352d);
    value ^= value >>> 15;
    value = Math.imul(value, 0x846ca68b);
    value ^= value >>> 16;
    return (value >>> 0) / 0x100000000;
}

function medicOffer(match, chance) {
    // Evita el sesgo del primer valor xorshift en semillas enteras pequeñas.
    encounterRandom(match);
    return encounterRandom(match) < chance;
}

function variedEntryFraction(match, settings) {
    return settings.OBJECT_ENTRY_START_FRACTION +
        encounterRandom(match) * settings.OBJECT_ENTRY_SPREAD_FRACTION;
}

function offerMedkit(match, wave, duration, lanes, settings) {
    if (match.waveObjects.some(event => event.type === 'medkit' && !event.cancelled)) return;
    // La primera salida xorshift de semillas pequeñas está sesgada hacia cero.
    encounterRandom(match);
    if (encounterRandom(match) >= medkitChance(wave, !!match.bossUpgrades.magnet)) return;
    const fraction = Math.max(variedEntryFraction(match, settings),
        isBossWave(wave, settings.BOSS_WAVE) ? 0.32 : 0);
    match.waveObjects.push({ type: 'medkit', card: 'medkit_roll', cost: 0,
        lane: Math.floor(encounterRandom(match) * lanes),
        due: match.waveStartedAt + duration * fraction, progress: Infinity, retryAt: 0, done: false,
        offeredWave: wave, expires: match.waveStartedAt + duration * fraction +
            settings.ENCOUNTER_RETRY_LIMIT_MS });
}

function encounterChoice(match, items, weight) {
    let roll = encounterRandom(match) * items.reduce((sum, item) => sum + weight(item), 0);
    return items.find(item => (roll -= weight(item)) < 0) ?? items.at(-1);
}

function pickPowerupType(roll, settings) {
    if (roll < settings.POWERUP_DAMAGE_CHANCE) return settings.PICKUP_TYPES.DAMAGE;
    if (roll < settings.POWERUP_DAMAGE_CHANCE + settings.POWERUP_SPEED_CHANCE)
        return settings.PICKUP_TYPES.SPEED;
    return settings.PICKUP_TYPES.RAPID_FIRE;
}

function isBossWave(wave, interval) {
    return wave >= interval && wave % interval === 0;
}

function planWaveObjects(match, settings, carry = []) {
    const { WAVE_OBJECT_MIN_DURATION_MS, ENCOUNTER_THREAT_RAMP_WAVES, SPIKE_FIRST_WAVE, ENCOUNTER_THREAT_START, ENCOUNTER_THREAT_MAX,
        ENCOUNTER_WINDOW_MS, GAME_WIDTH, STARTING_LIVES, ENCOUNTER_AID_REST_WAVES, ZOMBIE_SPAWN_LANES,
        ENCOUNTER_RETRY_LIMIT_MS, GATE_WIDTHS, SPIKE_WIDTHS, ROAD_DAMAGE_CELL_WIDTH, ROAD_DAMAGE_MAX_ROWS,
        ROAD_OBSTACLE_ORDER, ROAD_SECTION_KINDS,
        FAST_FIRST_WAVE, TOUGH_FIRST_WAVE, BOSS_WAVE, BOSS_WIDTH, TRAFFIC_GAP,
        PICKUP_TYPES, POWERUP_DAMAGE_CHANCE, POWERUP_SPEED_CHANCE } = settings;
    const wave = match.currentWave;
    const duration = Math.max(WAVE_OBJECT_MIN_DURATION_MS,
        match.zombiesPerWave * match.spawnInterval);
    // JG-88: antes se estimaba con Math.min(match.spawnInterval, HORDE_MEMBER_INTERVAL).
    const progress = Math.min(1, (wave - 1) / ENCOUNTER_THREAT_RAMP_WAVES);
    // El crecimiento de salud, velocidad y cantidad ya consume parte del presupuesto.
    const pressure = Math.min(4, (wave - 1) * 0.08 + Math.max(0, match.zombiesSpeed - 2));
    const earlyRamp = wave >= 6 ? Math.min(2, (wave - 5) * 0.35) : 0;
    let budget = Math.max(wave >= SPIKE_FIRST_WAVE ? 2 : 1,
        duration / 60000 * (ENCOUNTER_THREAT_START + Math.sqrt(progress) *
        (ENCOUNTER_THREAT_MAX - ENCOUNTER_THREAT_START)) - pressure + earlyRamp);
    match.waveObjects = carry;
    budget -= carry.filter(event => !event.done).reduce((sum, event) => sum + event.cost, 0);
    match.waveNovelty = null;
    match.concentratedLane = null;
    match.zombiePlan = [];
    match.plannedWave = wave;
    offerMedkit(match, wave, duration, ZOMBIE_SPAWN_LANES, settings);
    if (isBossWave(wave, BOSS_WAVE)) {
        const styles = ['brute'];
        if (wave >= 10) styles.push('weaver');
        if (wave >= 15) styles.push('spitter');
        const laneWidth = GAME_WIDTH / ZOMBIE_SPAWN_LANES;
        const span = (match.zombiesPerWave - 1) * (BOSS_WIDTH + TRAFFIC_GAP);
        const left = match.closedLane === 0 ? laneWidth : 0;
        const right = match.closedLane === ZOMBIE_SPAWN_LANES - 1 ? GAME_WIDTH - laneWidth : GAME_WIDTH;
        const minShift = left + BOSS_WIDTH / 2 - (GAME_WIDTH - span) / 2;
        const maxShift = right - BOSS_WIDTH / 2 - (GAME_WIDTH + span) / 2;
        const direction = encounterRandom(match) < 0.5 ? -1 : 1;
        const distance = laneWidth * (0.6 + encounterRandom(match) * 0.8);
        const entryShift = Math.max(minShift, Math.min(maxShift, direction * distance));
        const generatorIndex = wave >= 10 && encounterRandom(match) < 0.35 ? 0 : -1;
        match.zombiePlan = Array.from({ length: match.zombiesPerWave }, (_, index) => ({
            type: 'boss', laneIndex: index, continues: false,
            entryShift,
            style: index === generatorIndex ? 'generator' : wave === BOSS_WAVE ? 'brute'
                : styles[Math.floor(encounterRandom(match) * styles.length)],
            direction: wave === BOSS_WAVE ? 1 : encounterRandom(match) < 0.5 ? -1 : 1
        }));
        if (wave >= 25 && medicOffer(match, 0.35)) match.waveObjects.push({ type: 'medic', card: 'medic', cost: 0,
            lane: Math.floor(encounterRandom(match) * ZOMBIE_SPAWN_LANES),
            due: match.waveStartedAt + 1500, progress: Infinity, retryAt: 0,
            done: false, offeredWave: wave });
        return;
    }
    // Tres ventanas iniciales, y más oportunidades espaciadas en las oleadas largas.
    const windows = Math.max(3, Math.floor(duration / ENCOUNTER_WINDOW_MS));
    const occupied = new Set(carry.filter(event => !event.cancelled).map(event => event.type));
    let previous = null;
    for (let i = 0; i < windows; i++) {
        const options = ENCOUNTER_CATALOG.filter(card => {
            if (wave === 1) return card.id === 'rest';
            if (wave < card.minWave || card.cost > budget ||
                duration / windows < card.lead || card.space > GAME_WIDTH / 2) return false;
            if (card.restWaves &&
                wave - (match.encounterLastSeen[card.id] ?? -100) <= card.restWaves) return false;
            if (match.waveObjects.some(event => card.incompatible.includes(event.card) ||
                (ENCOUNTER_CATALOG.find(other => other.id === event.card)?.incompatible ?? [])
                    .includes(card.id))) return false;
            if (card.pieces.some(piece => occupied.has(piece) &&
                ['upgrade', 'road', 'medkit', 'scout', 'decoy'].includes(piece))) return false;
            if (card.id === 'aid' && (occupied.has('scout') || match.lives >= STARTING_LIVES ||
                wave - match.lastAidWave <= ENCOUNTER_AID_REST_WAVES)) return false;
            if (card.id === 'scout' && (occupied.has('medkit') ||
                wave - match.lastAidWave <= ENCOUNTER_AID_REST_WAVES)) return false;
            if (card.needs.some(piece => (match.encounterExposure[piece] ?? 0) < 2)) return false;
            const unknown = card.pieces.filter(piece => !match.encounterExposure[piece]);
            return !unknown.length || (unknown.length === 1 && !match.waveNovelty &&
                i <= 1 && card.pieces.length === 1);
        });
        if (!options.length) continue;
        const card = encounterChoice(match, options, item => {
            const repeated = match.encounterLastSeen[item.id] === wave - 1 ? 0.3
                : match.waveObjects.some(event => event.card === item.id) ? 0.6 : 1;
            const affinity = previous && item.id !== previous.id &&
                item.pieces.length && previous.pieces.length ? 1.3 : 1;
            const novelty = item.pieces.some(piece => !match.encounterExposure[piece])
                ? 1 + Math.min(3, (wave - item.minWave) * 0.2) : 1;
            const positive = ['aid', 'scout'].includes(item.id);
            const magnetBonus = positive && match.bossUpgrades.magnet ? 1.15 : 1;
            return ((1 - progress) * item.early + progress * item.late) * repeated * affinity *
                novelty * magnetBonus;
        });
        if (!card.pieces.length) continue;
        const lane = Math.floor(encounterRandom(match) * ZOMBIE_SPAWN_LANES);
        const rewardLane = (lane + 2 + Math.floor(encounterRandom(match) * 2)) % ZOMBIE_SPAWN_LANES;
        const layout = { pressureLane: lane, rewardLane, barrel: !!card.barrel };
        const fraction = card.pieces.includes('road') ? variedEntryFraction(match, settings)
            : (i + 0.25 + encounterRandom(match) * 0.45) / windows;
        for (const type of card.pieces) {
            const event = { type, card: card.id, cost: card.cost,
                progress: type === 'road' ? Infinity : fraction,
                due: match.waveStartedAt + duration * fraction,
                retryAt: 0, done: false, lane: type === 'spikes' || type === 'decoy' ? lane : rewardLane,
                layout, expires: match.waveStartedAt + duration * fraction + ENCOUNTER_RETRY_LIMIT_MS,
                offeredWave: wave };
            if (type === 'gate') event.gateWidth = GATE_WIDTHS[Math.floor(encounterRandom(match) * GATE_WIDTHS.length)];
            if (type === 'spikes') event.spikeSize = {
                columns: SPIKE_WIDTHS[Math.floor(encounterRandom(match) * SPIKE_WIDTHS.length)] / ROAD_DAMAGE_CELL_WIDTH,
                rows: 1 + Math.floor(encounterRandom(match) * Math.min(ROAD_DAMAGE_MAX_ROWS, 1 + Math.floor(wave / 10)))
            };
            if (type === 'barricade') event.obstacleKind = card.barrel ? 'log'
                : ROAD_OBSTACLE_ORDER[Math.floor(encounterRandom(match) * ROAD_OBSTACLE_ORDER.length)];
            if (type === 'road') event.roadKind = ROAD_SECTION_KINDS[
                Math.floor(encounterRandom(match) * ROAD_SECTION_KINDS.length)];
            if (type === 'van') event.cargo = 2 + Math.floor(encounterRandom(match) * 3);
            if (card.id === 'tunnel_spikes') {
                event.roadKind = 'tunnel';
                const startLane = Math.min(2, event.lane);
                const possible = [0, 1, 2].filter(offset => startLane + offset !== match.closedLane);
                event.tunnelSpikes = {
                    laneOffset: possible[Math.floor(encounterRandom(match) * possible.length)],
                    columns: SPIKE_WIDTHS[Math.floor(encounterRandom(match) * SPIKE_WIDTHS.length)] /
                        ROAD_DAMAGE_CELL_WIDTH,
                    rows: 1 + Math.floor(encounterRandom(match) * Math.min(3, ROAD_DAMAGE_MAX_ROWS)),
                    offsetY: Math.floor(encounterRandom(match) * 3) * 50 - 50
                };
            }
            if (type === 'road' && event.roadKind === 'tunnel') {
                const first = Math.min(2, event.lane);
                const outside = [first - 1, first + 3]
                    .filter(lane => lane >= 0 && lane < ZOMBIE_SPAWN_LANES &&
                        lane !== match.closedLane);
                if (outside.length && encounterRandom(match) < 0.25) {
                    event.tunnelReward = {
                        lane: outside[Math.floor(encounterRandom(match) * outside.length)],
                        offsetY: 245, spikeOffsetY: 290
                    };
                }
            }
            match.waveObjects.push(event);
            occupied.add(type);
            if (!match.encounterExposure[type]) match.waveNovelty = type;
        }
        // JG-88: if (card.horde) match.concentratedLane = lane;
        budget -= card.cost;
        previous = card;
    }
    const randomState = match.encounterRandomState;
    // Oferta adicional: independiente del presupuesto y de otras recompensas.
    const lanes = Array.from({ length: ZOMBIE_SPAWN_LANES }, (_, lane) => lane)
        .filter(lane => lane !== match.concentratedLane);
    const supplyFraction = variedEntryFraction(match, settings);
    const medkit = match.waveObjects.find(event => event.type === 'medkit' &&
        event.offeredWave === wave && !event.cancelled);
    let supplyDue = match.waveStartedAt + duration * supplyFraction;
    if (medkit && Math.abs(supplyDue - medkit.due) < Math.min(1200, duration * 0.15)) {
        const minDue = match.waveStartedAt + duration * settings.OBJECT_ENTRY_START_FRACTION;
        const maxDue = minDue + duration * settings.OBJECT_ENTRY_SPREAD_FRACTION;
        supplyDue = supplyDue < medkit.due
            ? medkit.due - 1200 >= minDue ? medkit.due - 1200 : medkit.due + 1200
            : medkit.due + 1200 <= maxDue ? medkit.due + 1200 : medkit.due - 1200;
    }
    const supply = {
        type: 'supply', card: 'supply', cost: 0, guaranteed: true,
        lane: lanes[Math.floor(encounterRandom(match) * lanes.length)],
        pickupType: pickPowerupType(encounterRandom(match), settings),
        due: supplyDue,
        progress: Infinity, retryAt: 0, done: false, offeredWave: wave
    };
    match.waveObjects.unshift(supply);
    if (match.bossUpgrades.magnet && encounterRandom(match) < 0.15) {
        match.waveObjects.push({ ...supply,
            lane: lanes[(lanes.indexOf(supply.lane) + 1) % lanes.length],
            pickupType: pickPowerupType(encounterRandom(match), settings),
            due: Math.max(supply.due + 2000, match.waveStartedAt + duration * 0.55),
            retryAt: 0, done: false, seen: false });
    }
    match.encounterRandomState = randomState;
    const medicIndex = wave >= 10 && medicOffer(match, 0.15)
        ? Math.floor(encounterRandom(match) * match.zombiesPerWave) : -1;
    for (let index = 0; index < match.zombiesPerWave; index++) {
        // JG-88: const groupSize = 1 + Math.floor(encounterRandom(match) * getHordeSize());
        const variants = [{ type: 'normal', weight: 8 },
            { type: 'fast', weight: wave >= FAST_FIRST_WAVE ? 1 + progress * 4 : 0 },
            { type: 'tough', weight: wave >= TOUGH_FIRST_WAVE ? 1 + progress * 3 : 0 }]
            .filter(option => option.weight > 0 && (option.type === 'normal' ||
                match.encounterExposure[option.type] || !match.waveNovelty));
        const type = index === medicIndex ? 'medic' : encounterChoice(match, variants, option => option.weight).type;
        if (type !== 'medic' && type !== 'normal' && !match.encounterExposure[type]) match.waveNovelty = type;
        // JG-88: const paired = wave >= PAIRED_ZOMBIE_FIRST_WAVE && encounterRandom(match) < progress * 0.6;
        // for (let member = 0; member < groupSize && index < match.zombiesPerWave; member++, index++)
        //     match.zombiePlan.push({ type, laneIndex: groupIndex * 2,
        //         continues: member + 1 < groupSize && index + 1 < match.zombiesPerWave, paired });
        match.zombiePlan.push({ type, laneIndex: Math.floor(encounterRandom(match) * ZOMBIE_SPAWN_LANES),
            continues: false, paired: false });
    }
    // Un explorador pequeño ocasional en un arcén: selección y lado fijos por semilla.
    if (wave >= 8 && encounterRandom(match) < 0.22) {
        const index = Math.floor(encounterRandom(match) * match.zombiePlan.length);
        if (match.zombiePlan[index]?.type !== 'medic')
            match.zombiePlan[index] = { ...match.zombiePlan[index], type: 'mini',
                laneIndex: encounterRandom(match) < 0.5 ? 0 : ZOMBIE_SPAWN_LANES - 1 };
    }
    if (wave >= 12 && encounterRandom(match) < 0.28) {
        const index = Math.floor(encounterRandom(match) * match.zombiePlan.length);
        if (match.zombiePlan[index] && !['medic', 'mini'].includes(match.zombiePlan[index].type))
            match.zombiePlan[index] = { ...match.zombiePlan[index], type: 'smart' };
    }
}

// El plan decide cuando toca intentar una entrada; la escena comprueba el trafico.
function isEventDue(event, match, time, rewardDelay) {
    if (time < event.due && match.zombiesSpawned / match.zombiesPerWave < event.progress)
        return false;
    if (event.afterBarrier) {
        const barrier = match.waveObjects.find(candidate => candidate.type === 'barricade');
        if (!barrier.done || time < barrier.enteredAt + rewardDelay) return false;
    }
    return true;
}

function recordEncounterSeen(match, event) {
    match.encounterExposure[event.type] = (match.encounterExposure[event.type] ?? 0) + 1;
    match.encounterLastSeen[event.card] = match.currentWave;
    if (event.type === 'medkit' || event.type === 'scout') match.lastAidWave = match.currentWave;
}

function prepareCarriedEncounters(match, bossWave, time, warningLead) {
    const carry = match.waveObjects.filter(event => !event.guaranteed && !event.cancelled &&
        (!event.done || !event.seen));
    if (bossWave) {
        match.deferredEncounters.push(...carry.filter(event => !event.done));
        return [];
    }
    if (match.deferredEncounters.length) {
        const lead = time + warningLead;
        for (const event of match.deferredEncounters) {
            const shift = Math.max(0, lead - event.due);
            event.due += shift;
            event.expires += shift;
        }
        carry.push(...match.deferredEncounters);
        match.deferredEncounters = [];
    }
    const lead = time + warningLead;
    for (const event of carry) {
        if (event.done) continue;
        const shift = Math.max(0, lead - event.due);
        event.due += shift;
        event.expires += shift;
        event.retryAt = 0;
    }
    return carry;
}

const rules = { ENCOUNTER_CATALOG, encounterRandom, encounterChoice, pickPowerupType,
    medkitChance, medicDropRoll,
    planWaveObjects, isEventDue, recordEncounterSeen, prepareCarriedEncounters };
if (typeof module === 'object' && module.exports) module.exports = rules;
else root.ZDWavePlanner = rules;
})(globalThis);
