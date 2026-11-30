# Ranking mundial: configuración de Cloudflare Pages y D1

Este repositorio incluye la API `functions/api/records.js`, la migración
`migrations/0001_records.sql` y el formulario del juego. La creación de la base y
la vinculación se realizan en la cuenta de Cloudflare donde está Zroad.

## 1. Base de datos

En el panel de Cloudflare, abre **Workers & Pages → D1 SQL Database → Create
database**, asígnale el nombre `zroad-records` y créala. En la base nueva, abre
**Console**, pega el contenido íntegro de `migrations/0001_records.sql` y pulsa
**Execute**. Puedes comprobar que existe la tabla con
`SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'records';`.
La migración se puede ejecutar más de una vez sin eliminar registros.

## 2. Binding de producción

En **Workers & Pages → [tu proyecto Pages] → Settings → Bindings → Add → D1
database**, elige `zroad-records` y escribe exactamente `LEADERBOARD_DB` como
nombre de variable. Guarda los cambios y **vuelve a desplegar** el proyecto:
los bindings añadidos no se aplican a despliegues anteriores. Si quieres
probar también los preview deployments, añade el mismo binding al entorno
**Preview**. La API responde 503 de manera explícita mientras falte el binding
o la migración; el juego seguirá funcionando.

## 3. Git Integration

En la configuración de compilación del proyecto Pages, usa como directorio de
salida `dist`. Si se usa el comando de copia estática de este repositorio,
actualízalo para incluir el nuevo script:

```sh
mkdir -p dist/lib dist/src && cp index.html dist/ && cp lib/phaser.js dist/lib/ && cp src/match-state.js src/records.js src/game.js dist/src/
```

Mantén `functions/api/records.js` **en la raíz del repositorio, fuera de
`dist`**: Cloudflare Pages detecta las Functions desde esa carpeta al construir
el proyecto conectado a GitHub. El comando copia los archivos que carga
`index.html`; no ejecutes `npm run build` si el proyecto sigue sin bundler.
Tras subir los cambios a GitHub, comprueba en el despliegue de Pages que
`GET https://TU-DOMINIO/api/records` devuelve `{"records":[]}` en una base
vacía, y que el menú muestra el ranking. Un 404 indica que Pages no detectó
`functions/`; un 503 suele indicar binding o migración pendientes.

## Desarrollo y alcance

Para probar la Function localmente con D1, utiliza `wrangler pages dev dist
--d1 LEADERBOARD_DB=ID_DE_LA_BASE` (el identificador D1 aparece en el panel)
y aplica la migración a la base local con `wrangler d1 execute zroad-records
--local --file migrations/0001_records.sql`.
El cliente solo llama a `/api/records` en HTTPS o en `localhost:8788`: abrir
`index.html` directamente, usar el servidor HTTP local o ejecutar los tests
de jugabilidad no publica resultados. El récord personal sigue almacenado
localmente.

La puntuación procede del navegador y se puede falsificar. El top 5 es un
ranking informal, sin protección antitrampas. Los empates conservan el orden
de llegada a la base de datos; se conservan los resultados anteriores aunque
ya no aparezcan entre los cinco primeros.
