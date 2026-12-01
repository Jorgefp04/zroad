# Arquitectura

La arquitectura vigente se describe aquí; el plan de migración modular y
preparación móvil está en [MODULAR_ARCHITECTURE.md](MODULAR_ARCHITECTURE.md).

## Stack
- Phaser 3, Arcade Physics, gravedad 0. `Phaser.AUTO`.
- `src/game.js` compone la escena y el paso de simulación. Las pantallas están en `src/ui/`, los efectos y controles en `src/runtime/`, y las reglas puras en archivos propios. Se cargan mediante `<script>` sin bundler.
- Gráficos: `this.add.rectangle` / `this.add.circle` + `this.physics.add.existing`.

## Estilo del código
- Constantes de configuración en MAYÚSCULAS al inicio del archivo (tamaños, velocidades,
  probabilidades, límites). Los números mágicos deben ir ahí.
- Estado del juego en variables globales con `let` (score, oleada, daño, nº de soldados...).
- Funciones sueltas (no clases). Las que necesitan la escena se llaman con `fn.call(this)`.
- Se evita repetir lógica: una función por responsabilidad y datos en objetos/tablas
  (por ejemplo `powerupTypes`, `powerupActions`, `upgrades`).

## Ciclo de vida de Phaser
```
create()  -> resetGameState, createPlayers, createGroups, setupCollisions,
             setupControls, createUI, createStartMenu
update(t) -> si gameOver o !gameStarted, salir. Si no:
             handlePlayersMovement
             handlePlayersShooting(t)
             handleZombieSpawning(t)
             updateEntities            (mueve zombies, power-ups y la puerta; colisión soldado-puerta)
             si gameOver tras updateEntities, salir
             handleBulletCollisions    (balas vs zombies y balas vs puerta, en un solo recorrido)
             cleanupOffscreenBullets
```
El reinicio se hace con `this.scene.restart()`, que vuelve a llamar a `create()`.
Por eso `resetGameState()` debe reiniciar **todas** las variables globales.

## Mapa de funciones
**Inicialización:** `resetGameState`, `createPlayers`, `updateSoldiersFormation`,
`createGroups`, `setupCollisions`, `setupControls`, `createUI`, `createStartMenu`, `startGame`.

**Update:** `handlePlayersMovement`, `moveSoldiers`, `handlePlayersShooting`, `handleZombieSpawning`,
`updateEntities`, `handleBulletCollisions`, `cleanupOffscreenBullets`.

**Entidades:** `shootBulletFrom`, `spawnZombie`, `spawnPowerup`, `spawnSoldierPowerup`,
`destroySoldierPowerup`.

**Colisiones y efectos:** `checkCollision` (distancia entre centros < media de anchuras),
`processBulletZombieHit`, `processBulletPowerupHit`, `collectSoldierPowerup`,
`collectPowerup`, `activateRapidFire`, `applyPermanentUpgrade`, `removeZombie`,
`loseLife`, `hitPlayer`.

**Oleadas y fin:** `checkWaveComplete`, `advanceWave`, `triggerGameOver`.

**UI/feedback:** `showUpgradeText`, `updateStatsDisplay`, `updateHealthBar`,
`spawnDeathParticles`, `toggleSound`, `playSound`.

## Mecanismos de colisión (mezcla de dos)
1. **Overlap de Phaser** (`physics.add.overlap`): soldados vs power-ups normales
   (`collectPowerup`) y soldados vs zombies (`hitPlayer`).
2. **Comprobación manual** con `checkCollision` (distancia entre centros): balas vs zombies,
   balas vs puerta de soldados y soldados vs puerta. Se hace manual porque la puerta no está
   en un grupo de física, es un objeto `{ circle, text, value }` guardado en `soldierPowerup`.

## Estructuras de datos
- `players`: grupo de física con un rectángulo por soldado. `soldierFireTimers[i]` es el
  siguiente instante de disparo del soldado `i` (índice alineado con `players.children.entries`).
- `soldierPowerup`: `null` o `{ circle, text, value }`.
- Cada zombie: rectángulo con propiedades añadidas `health`, `maxHealth`, `healthBar`.
- Cada bala: rectángulo con propiedad `damage`.

## Estructura de carpetas propuesta si crece
La composición está en `src/game.js`; `src/runtime/` y `src/ui/` alojan la
presentación, los controles y los objetos del juego. No hay bundler.

**Pruebas:** `tests/game.test.cjs` integra la escena en una VM con dobles de
Phaser. `tests/runtime-ui.test.cjs` prueba reglas de interfaz directamente;
`docs/TEST_PLAN.md` añade aceptación manual.

## Terreno PO-33

`roadSection` es un tramo único de suelo con tipo, intervalo horizontal,
posición/altura, gráfico sin cuerpo físico y aviso. `roadSectionWave` limita
el calendario a una entrada por oleada. Ambos se reinician en `resetGameState`;
`match.roadLosses` registra las caídas. `updateRoadSection` avanza antes del
movimiento, resuelve bajas por filas y libera el ancho al salir. `getRoadBounds`
limita cada soldado mientras cruza un estrechamiento; `getFormationSlots` y
`applyFormationSlots` respetan paredes y barridos sobre huecos. No se modifica
ningún grupo mientras se recorre su lista original. El escenario y las pruebas
programáticas están descritos en [PO-33-review.md](PO-33-review.md).

La revisión de PO-33 ancla `rail` a un borde original para tener una sola
barandilla. `spawnSpikeStrip(preferredLane, size)` admite dimensiones de muestra
o el calendario normal de quince tamaños. `createGameTextures` genera las
quince texturas; tráfico y contacto toman `shape.width/height`, sin otra
implementación de colisiones ni estado global nuevo.
