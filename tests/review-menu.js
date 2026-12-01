// Solo navegación del catálogo: conserva los enlaces, escenarios y fechas originales.
(() => {
    const browser = document.getElementById('caseBrowser');
    const search = document.getElementById('caseSearch');
    const group = document.getElementById('caseGroup');
    const items = [...document.querySelectorAll('#reviewCases > li')];
    const normalize = text => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    function filterCases() {
        const terms = normalize(search.value).trim().split(/\s+/);
        let visible = 0;
        for (const item of items) {
            const text = normalize(item.textContent);
            const prefix = item.textContent.match(/\b(JG|PO|ES|AR)-\d+/)?.[1] || 'other';
            item.hidden = !terms.every(term => text.includes(term)) || (!!group.value && group.value !== prefix);
            if (!item.hidden) visible++;
        }
        document.getElementById('caseCount').textContent = `(${items.length})`;
        document.getElementById('filterStatus').textContent = visible
            ? `${visible} de ${items.length} casos` : 'Sin resultados. Prueba otro término o limpia los filtros.';
    }
    search.addEventListener('input', filterCases);
    group.addEventListener('change', filterCases);
    document.getElementById('clearFilters').addEventListener('click', () => {
        search.value = ''; group.value = ''; filterCases(); search.focus();
    });
    // Escribir y usar flechas en los filtros no envía atajos al juego.
    for (const type of ['keydown', 'keyup']) {
        browser.addEventListener(type, event => {
            if (event.target.matches('input, select, button')) event.stopPropagation();
        });
    }
    const current = location.hash.toUpperCase();
    if (current) {
        const links = [...document.querySelectorAll('#reviewCases a')].filter(link => {
            const url = new URL(link.href);
            return url.pathname === location.pathname && url.hash.toUpperCase() === current;
        });
        const selected = links.find(link => new URL(link.href).search === location.search) || links[0];
        if (selected) {
            selected.setAttribute('aria-current', 'page');
            const label = selected.textContent.trim();
            document.getElementById('selectedCase').textContent = label.toUpperCase().includes(current.slice(1))
                ? label : `${current.slice(1)} · ${label}`;
            document.title = `${current.slice(1)} · Pruebas de Zombie Defense`;
        }
    }
    const narrow = window.matchMedia('(max-width: 760px)');
    browser.open = !narrow.matches;
    narrow.addEventListener('change', event => { browser.open = !event.matches; });
    filterCases();
    // Los resultados y controles pueden cambiar de altura sin redimensionar la ventana.
    window.addEventListener('load', () => {
        let resizeFrame;
        new ResizeObserver(() => {
            cancelAnimationFrame(resizeFrame);
            resizeFrame = requestAnimationFrame(() => {
                game.scale.getParentBounds();
                game.scale.refresh();
            });
        }).observe(document.getElementById('game'));
    }, { once: true });
})();
