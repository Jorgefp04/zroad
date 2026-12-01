# Arquitectura modular propuesta para Zroad

## Presentación, controles y efectos (AR-16)

`src/game.js` compone la escena, avanza la simulación y coordina las oleadas,
las recompensas y el final. Las pantallas viven en `src/ui/screens.js`;
`src/ui/labels.js` formatea textos sin Phaser. `src/runtime/controls.js`
registra y retira controles al cerrar la escena; `src/runtime/input-rules.js`
decide la dirección de un gesto sin DOM. `src/runtime/audio.js`, `visuals.js`,
`terrain.js`, `formation.js`, `spawning.js` y `combat.js` alojan sus respectivos
efectos y objetos. El ranking cancela su suscripción al reiniciar. El runtime
sigue usando estado léxico compartido por scripts clásicos: esta extracción
no cambia el modelo de carga ni introduce un empaquetador.
`tests/runtime-ui.test.cjs` prueba etiquetas y gestos directamente;
`tests/records-client.test.cjs` comprueba la cancelación, y
`tests/game.test.cjs` conserva pruebas de integración jugable. Los scripts
se cargan en el mismo orden en el juego, en las páginas de regresión y en
el build web.

## Trafico y colisiones (AR-15)

`src/traffic-rules.js` decide colas, reservas de entrada y fotografias del
trafico. `src/collision-rules.js` decide carriles de candidatos, distancias,
barridos y paredes de tunel. Los dos reciben datos y configuracion explicitos;
`src/game.js` conserva el movimiento, los impactos, la destruccion y los sprites.
`tests/traffic-collision.test.cjs` compara indices densos y recorrido completo
en tres semillas sin evaluar la escena. El banco `tests/frame-profile.html`
conserva 24 soldados, 128 balas y 60 zombis y cuenta vistas del trafico y
consultas bala-zombi. Las mediciones comparadas se registran en
`docs/AR-15-perfil.md`.

## Planificador con semilla (AR-14)

`src/wave-planner.js` mantiene el catalogo, el sorteo reproducible, las ventanas
de entradas, los jefes, los suministros y los encuentros aplazados. Recibe el
estado de partida y la configuracion como parametros; no carga Phaser ni DOM.
`src/game.js` crea objetos y muestra la interfaz cuando el planificador decide
que toca intentarlo. `tests/wave-planner.test.cjs` comprueba el modulo aislado;
`tests/wave-planner.test.cjs` compara huellas de 50 oleadas para tres semillas
con las huellas registradas antes de extraerlo. `tools/run_tests.py` lo ejecuta.

## Reglas separadas (AR-13)

`src/formation-rules.js` calcula filas, huecos, compactacion y limites de
movimiento. `src/road-rules.js` calcula limites, colisiones y reservas de
entradas para tramos y carriles cerrados. Ambos reciben sus datos por parametro
y se prueban directamente en `tests/rules.test.cjs`, sin Phaser ni DOM.
`src/game.js` conecta esas decisiones con controles, sprites y fisica; las
pruebas de integracion siguen en `tests/game.test.cjs` y la revision jugable
en `tests/review-regressions.html`. `index.html` carga las reglas antes de la
escena y `tools/build_web.py` las incorpora a `dist/`.

## Diagnóstico previo a AR-16 (2026-12-01)

- `src/game.js`: más de 3.100 líneas y ~146 KB. Reúne arranque de Phaser,
  reglas, estado, oleadas, formación, suelo, colisiones, sprites, controles y
  pantallas. `src/match-state.js` ya separa la creación del estado.
- `tests/game.test.cjs`: casi 4.000 líneas y ~194 KB; evalúa `game.js` entero
  en una VM con dobles de Phaser. La comprobación de una regla pequeña arrastra
  la inicialización de todo el juego.
- `lib/phaser.js`: 7.856.290 bytes sin comprimir (~1.234.195 con gzip local).
  Es la distribución de desarrollo; hay que comparar con la distribución
  minificada de la **misma versión** antes de sustituirla.
- El paso de 60 Hz llama a `updateRoadVisuals`, movimiento, disparos,
  planificador, tráfico, entidades y colisiones. `getTrafficShapes` crea arrays
  nuevos por paso; `handleBulletCollisions` copia balas y zombis y busca ciertos
  objetivos linealmente por bala. Esas copias protegen iteraciones durante
  destrucciones: medir antes de quitar ninguna. AR-05 ya mide un caso denso;
  aprovechar sus resultados antes de optimizar.
- `src/records.js` usa `fetch('/api/records')`. Al empaquetar el juego en una
  app, el origen local de la WebView no será el dominio de Cloudflare. La URL
  del servicio y la autorización del origen requieren adaptación.

## Guía anterior para leer solo lo necesario

Antes de la extracción, el archivo todavía es único. Busca la función afectada
y lee ese tramo y sus llamadas; no vuelques `game.js` ni `tests/game.test.cjs`
enteros en el contexto. Este mapa usa nombres de funciones, no números de
línea, porque otras tareas modifican ambos archivos:

| Cambio | Fuente hoy | Pruebas a localizar |
|---|---|---|
| Formación/controles | `getFormationSlots`, `applyFormationSlots`, `updateSoldiersFormation`, `setupControls` | «formación», «borde», «táctil» |
| Tramos de suelo | `getRoadBounds`, `roadBlocksSweep`, `updateRoadSection` | «túnel», «suelo», «puente» |
| Oleadas, premios y ayudas | `planWaveObjects`, `updateWaveObjects`, `advanceWave` | «JG-74», «oleada», «ayuda» |
| Zombis y tráfico | `getNextZombiePositions`, `handleZombieSpawning`, `getDescendingTraffic` | «JG-81», «tráfico», «entrada» |
| Disparos y daños | `bucketZombiesByLane`, `handleBulletCollisions`, `processBulletZombieHit` | «colisión», «bala», «jefe» |
| Inicio/final y ranking | `createStartMenu`, `showWorldRecords`, `triggerGameOver`; `src/records.js`, `src/records.css` | `tests/records-client.test.cjs`, «ranking» |

PowerShell: `Select-String -Path src/game.js -Pattern '^function planWaveObjects'`
localiza el comienzo; `Get-Content src/game.js | Select-Object -Skip N -First 100`
lee solo el tramo. En los tests, filtra por el nombre del caso antes de
ejecutarlo: `node --test --test-name-pattern='JG-74' tests/game.test.cjs`.
Esta guía reduce la lectura mientras se completan AR-12 a AR-16; las pruebas
modulares eliminarán después la dependencia de cargar todo `game.js`.

## Build web único (AR-12)

Ejecuta `python tools/build_web.py` desde cualquier carpeta. En Cloudflare Pages
configura ese comando de build, raíz del proyecto y directorio de salida `dist`.
El script usa solo la biblioteca estándar de Python y reconstruye `dist/` con
`index.html`, `src/`, Phaser y los recursos locales enlazados desde HTML, CSS
e imports estáticos de JS. Si falta un recurso, detiene el build antes de tocar
la salida anterior. `functions/api/records.js` se conserva en la raíz para que
Pages sirva `/api/records` y permanece fuera de `dist/`. La misma carpeta
`dist/` será el `webDir` reutilizable al preparar la app móvil.

La raíz puede seguir sirviéndose directamente durante el desarrollo. Para
verificar el build ejecuta `python tests/build_web_test.py`; comprueba recursos,
errores sin perder la salida anterior, resultado idéntico en dos builds y
exclusión de `functions/`. Los tests del ranking se ejecutan con
`node --test tests/records-client.test.cjs tests/records.test.cjs`.

| Área | Archivos que se editan hoy | Pruebas que se ejecutan |
|---|---|---|
| Build y recursos | `tools/build_web.py`, `index.html`, `src/records.css`, `lib/phaser.js` | `tests/build_web_test.py`; comprobación del navegador desde `dist/` |
| Estado y ciclo de partida | `src/match-state.js`, `src/game.js` (`resetGameState`, `advanceWave`) | `tests/game.test.cjs` (estado, oleada, reinicio) |
| Formación, movimiento y táctil | `src/game.js` (`getFormationSlots`, `moveSoldiers`, `setupControls`) | `tests/game.test.cjs` (formación, borde, táctil); `tests/review-regressions.html` |
| Terreno y obstáculos | `src/game.js` (`roadBlocksSweep`, `updateRoadSection`, `applyObstacleContact`) | `tests/game.test.cjs` (túnel, suelo, JG-99); escenas de carretera del menú |
| Plan de oleadas, semilla y recompensas | `src/game.js` (`planWaveObjects`, `updateWaveObjects`, `drawBossRewards`) | `tests/game.test.cjs` (JG-74, JG-77, JG-95, semillas); `tests/review-cases-recent.js` |
| Tráfico, zombis y balas | `src/game.js` (`getQueuedY`, `getNextZombiePositions`, `handleBulletCollisions`) | `tests/game.test.cjs` (JG-81, entradas, colisiones) |
| Menús, ranking y API | `src/game.js` (`createStartMenu`, `renderRanking`, `triggerGameOver`), `src/records.js`, `src/records.css`, `functions/api/records.js` | `tests/records-client.test.cjs`, `tests/records.test.cjs`, casos PO-37 en `tests/review-regressions.html` |

Hasta que se separen los módulos, el nombre de la prueba filtra
`tests/game.test.cjs` sin requerir leerlo entero para cada cambio.

## Límite deseado

`src/main.js` debe limitarse a iniciar la escena y conectar módulos. Un módulo
de reglas recibe estado, configuración, entrada y un generador reproducible;
devuelve el estado o las decisiones de ese paso. **No** accede a Phaser, DOM,
`window`, almacenamiento ni red. El adaptador de Phaser mantiene los sprites,
física, audio y los objetos de escena. La UI representa datos y emite acciones,
sin decidir qué oleada toca. Las dependencias apuntan hacia las reglas:

```mermaid
flowchart TD
    WEB["Web y futura app"] --> BOOT["Arranque y escena Phaser"]
    BOOT --> CORE["Reglas puras y estado"]
    BOOT --> VIEW["Sprites, UI y entrada"]
    BOOT --> PORTS["Red, almacenamiento y ciclo de vida"]
    VIEW --> CORE
    PORTS --> CORE
```

| Área | Archivos objetivo | Estado y función pública | Lectura necesaria para un cambio |
|---|---|---|---|
| Configuración y estado | `core/config.js`, `core/match-state.js` | Constantes y `createMatchState(config)` | Configuración + módulo afectado |
| Formación y terreno | `core/formation.js`, `core/road.js` | `formationSlots(state, road)`, `roadAllows(entry, road)` | Formación o terreno + tests respectivos |
| Oleadas | `core/encounters.js`, `core/spawn.js` | `planWave(state, rng, catalog)`, `chooseEntry(plan, traffic)` | Planificador + catálogo + tests de semillas |
| Combate y tráfico | `core/combat.js`, `core/traffic.js` | `resolveHits(state, snapshot)`, `canEnter(entry, snapshot)` | Colisiones o tráfico + sus tests |
| Escena Phaser | `runtime/game-scene.js`, `runtime/textures.js`, `runtime/entities.js` | Construye y actualiza objetos visuales; aplica decisiones del core | Solo adaptador implicado |
| Pantallas | `ui/menu.js`, `ui/results.js`, `ui/records.js` | Renderiza menú, puntuación y ranking; recibe acciones | UI y tests del flujo |
| Plataformas | `platform/browser.js`, después `platform/mobile.js` | `recordsApi`, `scoresStore`, `lifecycle`, `audio` | Adaptador concreto y contrato |

Los nombres son una propuesta de destinos, no archivos ya existentes. No
conviene crear ficheros vacíos o fraccionar funciones que siguen compartiendo
variables globales: cada extracción debe reducir dependencias reales.

## Contratos de migración

1. Construir un `context` por partida: `{ state, config, rng, world, services }`.
   `state` guarda solo datos serializables; `world` guarda referencias Phaser.
   Reiniciar crea un contexto nuevo y cancela sus listeners, timers y solicitudes.
2. Separar primero funciones deterministas y pequeñas, pasando los valores que
   hoy leen de variables globales. Conservar la semilla y el orden de llamadas
   al RNG para no alterar partidas reproducibles. Para las reglas, probar las
   funciones exportadas directamente; para el cableado, mantener pocos tests
   de escena real y no leer `game.js` completo por cada regla.
3. Mientras `game.js` siga como script clásico, usar un **puente temporal** para
   exponer únicamente los módulos ya extraídos a la escena. El destino es usar
   módulos ES nativos en un único punto de entrada, con imports explícitos.
   Cambiar el cargador y las pruebas de la VM en un paso separado; no convertir
   toda la lógica a la vez ni exigir un bundler para conseguir módulos.
4. Una única orden de build debe copiar `index.html`, `src/`, recursos y la
   versión apropiada de Phaser a `dist/`. Ahora la copia manual puede olvidar
   recursos nuevos como `src/records.css`. Mantener `functions/` fuera de `dist`
   para Pages; para la app, usar el mismo `dist/` como `webDir`.
5. El cliente del ranking recibe una URL configurable: relativa en Pages,
   absoluta y HTTPS en la app. Si se usa WebView, probar CORS contra el origen
   real de Android/iOS y definir explícitamente los permitidos. El juego debe
   seguir sin red; el récord local utiliza el adaptador de almacenamiento.

## Orden de trabajo y control de regresiones

1. **Mapa y build**: script de build reproducible y mapa de módulos a pruebas;
   verificar que Pages sigue sirviendo juego, CSS, JS y `/api/records`.
2. **Formación y terreno**: primer corte vertical de reglas puras, entrada
   explícita y tests directos. Misma geometría con semillas y escenas existentes.
3. **Planificación y tráfico**: preservar secuencia de RNG, cronología y
   coexistencia de objetos; comparar trazas de oleadas antes/después.
4. **Combate y escena**: centralizar un snapshot de blancos por tick y la
   invalidez tras destrucciones. Reemplazar copias o introducir pools solo si
   AR-05 demuestra un ahorro y las pruebas de colisión pasan.
5. **UI, plataforma y app**: configurar URL del ranking, almacenamiento,
   pausa/reanudación, área segura y entrada táctil; paquete Android de prueba
   antes de una publicación. iOS exige su entorno de compilación propio.

Cada corte termina con la misma versión jugable en navegador, un test directo
del módulo, pruebas de integración que verifican el cableado y, si afecta al
tiempo de ejecución, una comparación con AR-05 sobre el mismo dispositivo.
Registrar p50/p95/p99 de simulación y render, memoria estable tras varias
oleadas y tamaño bruto/comprimido del paquete. No fijar una reducción de FPS
o cambiar el paso de 60 Hz antes de medir: puede alterar disparos y colisiones.

## Preparación móvil

Capacitor puede alojar los recursos web de `dist/` sin reescribir Phaser.
La primera prueba debe ser un paquete Android local con juego offline y ranking
online; el puerto iOS llega tras validar WebView, entrada y ciclo de vida.
No añadir plugins nativos a las reglas. Las llamadas nativas se confinan al
adaptador `platform/mobile.js`, de forma que navegador y móvil compartan la
misma simulación y sus pruebas.
