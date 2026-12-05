const allowedOrigins = new Set(['https://localhost', 'capacitor://localhost']);

function corsHeaders(request) {
    const headers = new Headers({ 'Cache-Control': 'no-store', 'Vary': 'Origin' });
    const origin = request?.headers?.get('Origin');
    if (allowedOrigins.has(origin)) {
        headers.set('Access-Control-Allow-Origin', origin);
        headers.set('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
        headers.set('Access-Control-Allow-Headers', 'Content-Type');
    }
    return headers;
}

function reply(data, status = 200, request) {
    return Response.json(data, { status, headers: corsHeaders(request) });
}

export function onRequestOptions({ request }) {
    if (!allowedOrigins.has(request.headers.get('Origin')))
        return reply({ error: 'Origen no permitido' }, 403, request);
    if (!['GET', 'POST'].includes(request.headers.get('Access-Control-Request-Method')))
        return reply({ error: 'Metodo no permitido' }, 405, request);
    return new Response(null, { status: 204, headers: corsHeaders(request) });
}

async function topFive(db) {
    const { results } = await db.prepare(
        'SELECT name, score FROM records ORDER BY score DESC, id ASC LIMIT 5'
    ).all();
    return results;
}

export async function onRequestGet({ env, request }) {
    const reply = (data, status = 200) => Response.json(data,
        { status, headers: corsHeaders(request) });
    if (!env.LEADERBOARD_DB) return reply({ error: 'Ranking no configurado' }, 503);
    try {
        return reply({ records: await topFive(env.LEADERBOARD_DB) });
    } catch (error) {
        console.error('GET /api/records:', error);
        return reply({ error: 'Ranking temporalmente no disponible' }, 503);
    }
}

export async function onRequestPost({ env, request }) {
    const reply = (data, status = 200) => Response.json(data,
        { status, headers: corsHeaders(request) });
    if (!env.LEADERBOARD_DB) return reply({ error: 'Ranking no configurado' }, 503);
    if (!request.headers.get('content-type')?.startsWith('application/json')) {
        return reply({ error: 'Se espera JSON' }, 415);
    }
    let submission;
    try {
        if (Number(request.headers.get('content-length')) > 1024) return reply({ error: 'Envío demasiado grande' }, 413);
        const raw = await request.text();
        if (new TextEncoder().encode(raw).length > 1024) return reply({ error: 'Envío demasiado grande' }, 413);
        submission = JSON.parse(raw);
    } catch {
        return reply({ error: 'Datos incorrectos' }, 400);
    }
    const name = typeof submission?.name === 'string'
        ? submission.name.normalize('NFC').trim().replace(/\s+/gu, ' ') : '';
    const { score, submissionId } = submission ?? {};
    if (Array.from(name).length < 2 || Array.from(name).length > 20 ||
        /[\p{Cc}\p{Cf}]/u.test(name) || !Number.isSafeInteger(score) || score < 0 ||
        score > 1000000000 || typeof submissionId !== 'string' ||
        !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(submissionId)) {
        return reply({ error: 'Nombre, puntos o identificador incorrectos' }, 400);
    }
    const db = env.LEADERBOARD_DB;
    try {
        // Una única sentencia decide la admisión. D1 serializa las escrituras en esta base.
        await db.prepare(`INSERT OR IGNORE INTO records (submission_id, name, score)
            SELECT ?, ?, ? WHERE (SELECT COUNT(*) FROM records WHERE score >= ?) < 5`)
            .bind(submissionId, name, score, score).run();
        const saved = await db.prepare(
            'SELECT id, name, score FROM records WHERE submission_id = ?'
        ).bind(submissionId).first();
        if (saved && (saved.name !== name || saved.score !== score)) {
            return reply({ error: 'Identificador utilizado para otro resultado' }, 409);
        }
        const records = await topFive(db);
        // Los empates se desambiguan con el id del servidor.
        const rank = saved ? await db.prepare(
            'SELECT COUNT(*) + 1 AS position FROM records WHERE score > ? OR (score = ? AND id < ?)'
        ).bind(score, score, saved.id).first() : null;
        return reply({ records, position: rank?.position <= 5 ? rank.position : null,
            accepted: Boolean(saved), listed: Boolean(saved && rank?.position <= 5) });
    } catch (error) {
        console.error('POST /api/records:', error);
        return reply({ error: 'No se pudo guardar el resultado' }, 503);
    }
}
