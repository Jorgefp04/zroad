const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '../src/records.js'), 'utf8');

function client(location, fetch) {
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
    const window = {};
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
