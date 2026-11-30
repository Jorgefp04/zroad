const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const source = fs.readFileSync(path.join(__dirname, '../functions/api/records.js'), 'utf8');
const api = import('data:text/javascript,' + encodeURIComponent(source));

function database() {
    const rows = [];
    return {
        rows,
        prepare(sql) {
            let values = [];
            return {
                bind(...args) { values = args; return this; },
                async all() {
                    assert.match(sql, /LIMIT 5/);
                    return { results: rows.slice().sort((a, b) => b.score - a.score || a.id - b.id)
                        .slice(0, 5).map(({ name, score }) => ({ name, score })) };
                },
                async first() {
                    if (sql.includes('submission_id = ?')) return rows.find(row => row.submission_id === values[0]) ?? null;
                    if (sql.includes('COUNT(*) + 1')) return { position: 1 + rows.filter(row =>
                        row.score > values[0] || (row.score === values[1] && row.id < values[2])).length };
                    throw Error('SQL inesperado');
                },
                async run() {
                    assert.match(sql, /INSERT OR IGNORE/);
                    const [submission_id, name, score] = values;
                    if (!rows.some(row => row.submission_id === submission_id) &&
                        rows.filter(row => row.score >= score).length < 5) {
                        rows.push({ id: rows.length + 1, submission_id, name, score });
                    }
                }
            };
        }
    };
}

function request(name, score, number, method = 'POST') {
    const submissionId = `00000000-0000-4000-8000-${String(number).padStart(12, '0')}`;
    return new Request('https://zroad.pages.dev/api/records', { method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, score, submissionId }) });
}

test('ranking vacío, cinco puestos, empate, sexto, reintento y carrera', async () => {
    const { onRequestGet, onRequestPost } = await api;
    const db = database();
    const env = { LEADERBOARD_DB: db };
    assert.deepEqual((await (await onRequestGet({ env })).json()).records, []);
    assert.equal((await (await onRequestPost({ env: { LEADERBOARD_DB: database() },
        request: request('Sin puntos', 0, 100) })).json()).position, 1);
    for (let number = 1; number <= 5; number++) {
        const data = await (await onRequestPost({ env, request: request('Jugador ' + number, 60 - number, number) })).json();
        assert.equal(data.position, number);
    }
    assert.equal((await (await onRequestPost({ env, request: request('Sexto', 55, 6) })).json()).listed, false);
    const tied = await (await onRequestPost({ env, request: request('Empate', 58, 7) })).json();
    assert.equal(tied.position, 3);
    assert.deepEqual(tied.records.map(row => row.score), [59, 58, 58, 57, 56]);
    assert.equal((await (await onRequestPost({ env, request: request('Empate', 58, 7) })).json()).position, 3);
    assert.equal(db.rows.filter(row => row.submission_id.endsWith('000000000007')).length, 1);
    assert.equal((await onRequestPost({ env, request: request('Cambiado', 58, 7) })).status, 409);
    const race = await Promise.all([request('Primero', 90, 8), request('Segundo', 85, 9)]
        .map(req => onRequestPost({ env, request: req }).then(response => response.json())));
    assert.deepEqual(race.map(row => row.position), [1, 2]);
    assert.equal(db.rows.length, 8);
});

test('rechaza entradas inválidas y servicio ausente', async () => {
    const { onRequestPost, onRequestGet } = await api;
    const env = { LEADERBOARD_DB: database() };
    for (const [name, score] of [['X', 3], ['Nombre\u0000', 3], ['Correcto', -1], ['Correcto', 1.5]]) {
        assert.equal((await onRequestPost({ env, request: request(name, score, 1) })).status, 400);
    }
    assert.equal((await onRequestGet({ env: {} })).status, 503);
    assert.equal((await onRequestPost({ env, request: new Request('https://zroad.pages.dev/api/records',
        { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: 'x'.repeat(1025) }) })).status, 413);
});
