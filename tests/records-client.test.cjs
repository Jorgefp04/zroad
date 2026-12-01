const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '../src/records.js'), 'utf8');

test('AR-16 la suscripcion del ranking se libera y no desactiva una nueva', () => {
    const { records } = client({ protocol: 'file:', hostname: '', port: '' },
        async () => ({ ok: true, json: async () => ({ records: [] }) }));
    let first = 0;
    let second = 0;
    const leave = records.subscribe(() => first++);
    assert.equal(first, 1);
    records.subscribe(() => second++);
    leave();
    records.hide();
    assert.equal(first, 1);
    assert.equal(second, 2);
});

function client(location, fetch, reviewApi) {
    const elements = new Map();
    function element() {
        return {
            hidden: false, dataset: {}, textContent: '', value: '', disabled: false,
            children: [], handlers: {}, replaceChildren() { this.children = []; },
            append(item) { this.children.push(item); },
            addEventListener(name, fn) { this.handlers[name] = fn; },
            querySelector() { return { disabled: false }; }
        };
    }
    const document = {
        getElementById(id) {
            if (!elements.has(id)) elements.set(id, element());
            return elements.get(id);
        },
        createElement: element
    };
    const window = { zroadRecordsReviewApi: reviewApi };
    vm.runInNewContext(source, { document, window, location, fetch,
        crypto: { randomUUID: () => '00000000-0000-4000-8000-000000000001' } });
    return { elements, records: window.zroadRecords };
}

test('servidor HTTP de pruebas no publica resultados ni impide jugar', async () => {
    let requests = 0;
    const { records, elements } = client({ protocol: 'http:', hostname: '127.0.0.1', port: '8000' },
        () => { requests++; throw Error('No debe llamar a la API'); });
    records.showMenu();
    records.showGameOver(0);
    assert.equal(requests, 0);
    assert.equal(elements.get('records-form').hidden, true);
    assert.equal(elements.get('records').hidden, false);
    records.hide();
    assert.equal(elements.get('records').hidden, true);
});

test('un fallo de red deja el juego operativo y oculta el formulario', async () => {
    const { records, elements } = client({ protocol: 'https:', hostname: 'zroad.com', port: '' },
        async () => { throw Error('sin conexión'); });
    records.showGameOver(12);
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(elements.get('records').hidden, false);
    assert.equal(elements.get('records').dataset.mode, 'finished');
    assert.equal(elements.get('records-list').children.length, 1);
    assert.equal(elements.get('records-retry').hidden, false);
    assert.equal(elements.get('records-form').hidden, true);
    assert.match(elements.get('records-status').textContent, /no disponible/);
});

test('el final enseña siempre el top 5, aunque la puntuación no entre', async () => {
    let restarts = 0;
    const { records, elements } = client({ protocol: 'https:', hostname: 'zroad.pages.dev', port: '' },
        async () => ({ ok: true, json: async () => ({ records: [
            { name: 'Ana', score: 100 }, { name: 'Luis', score: 90 },
            { name: 'Luz', score: 80 }, { name: 'Eva', score: 70 },
            { name: 'Sol', score: 60 }
        ] }) }));
    records.showGameOver(20, () => restarts++);
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(elements.get('records').hidden, false);
    assert.equal(elements.get('records-list').children.length, 5);
    assert.equal(elements.get('records-form').hidden, true);
    assert.match(elements.get('records-score').textContent, /20/);
    elements.get('records-replay').handlers.click();
    assert.equal(restarts, 1);
    records.showGameOver(110, () => restarts++);
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(elements.get('records-form').hidden, false);
});

test('PO-37 resumen integrado, reintento, envío y reinicio único', async () => {
    let queries = 0;
    let restarts = 0;
    let submitted;
    const fetch = async (_url, options) => {
        if (options?.method === 'POST') {
            submitted = JSON.parse(options.body);
            return { ok: true, json: async () => ({ listed: true, position: 1,
                records: [{ name: submitted.name, score: submitted.score }] }) };
        }
        if (++queries === 1) throw Error('sin conexión');
        return { ok: true, json: async () => ({ records: [] }) };
    };
    const { records, elements } = client({ protocol: 'https:', hostname: 'zroad.pages.dev', port: '' }, fetch);
    records.showGameOver(123, () => restarts++, {
        wave: 8, bestText: 'NEW BEST: 123', statsText: 'Lives lost: 1',
        differenceText: '23 ABOVE PREVIOUS BEST'
    });
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(elements.get('records-title').textContent, 'GAME OVER');
    assert.equal(elements.get('records-summary').hidden, false);
    assert.equal(elements.get('records-wave').textContent, 'Oleada 8');
    assert.match(elements.get('records-best').textContent, /123/);
    assert.equal(elements.get('records-retry').hidden, false);
    await elements.get('records-retry').handlers.click();
    assert.equal(elements.get('records-form').hidden, false);
    elements.get('records-name').value = 'Jorge';
    await elements.get('records-form').handlers.submit({ preventDefault() {} });
    assert.equal(submitted.name, 'Jorge');
    assert.equal(submitted.score, 123);
    assert.equal(elements.get('records-list').children.length, 1);
    assert.equal(elements.get('records-form').hidden, true);
    elements.get('records-replay').handlers.click();
    elements.get('records-replay').handlers.click();
    assert.equal(records.restart(), true);
    assert.equal(restarts, 1);
    records.showMenu();
    assert.equal(elements.get('records-summary').hidden, true);
    assert.equal(elements.get('records-title').textContent, 'Top 5 mundial');
});

test('PO-37 la prueba local permite escribir y simular envío sin afectar al juego real', async () => {
    let published;
    let remoteCalls = 0;
    const simulated = async (_url, options) => {
        if (options?.method === 'POST') published = JSON.parse(options.body);
        return { ok: true, json: async () => options?.method === 'POST'
            ? { listed: true, position: 1, records: [{ name: published.name, score: published.score }] }
            : { records: [{ name: 'Ana', score: 100 }] } };
    };
    const offline = { protocol: 'file:', pathname: '/C:/game/tests/review-regressions.html',
        hash: '#PO-37', hostname: '', port: '' };
    const { records, elements } = client(offline, () => { remoteCalls++; throw Error('sin red'); }, simulated);
    records.showGameOver(120);
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(elements.get('records-form').hidden, false);
    elements.get('records-name').value = 'Jorge';
    await elements.get('records-form').handlers.submit({ preventDefault() {} });
    assert.equal(published.name, 'Jorge');
    assert.equal(published.score, 120);
    assert.equal(remoteCalls, 0);

    const normal = client({ ...offline, pathname: '/C:/game/index.html' },
        () => { remoteCalls++; throw Error('sin red'); }, simulated);
    normal.records.showGameOver(120);
    assert.equal(normal.elements.get('records-form').hidden, true);
});
