# JG-96: ranking mundial

## Qué revisar

Tras configurar Cloudflare como indica [CLOUDFLARE_RECORDS.md](CLOUDFLARE_RECORDS.md),
abre el juego publicado, comprueba el top 5 en el menú, juega una partida y
termina para escribir el nombre y consultar el puesto confirmado. Repite
con otra partida y comprueba que el récord personal local sigue apareciendo.
El final muestra siempre el panel mundial, incluso si la puntuación queda
fuera del top 5. Si la consulta falla, el panel enseña un aviso y un botón
para reintentar; «Jugar otra vez» reinicia la escena.
En PowerShell, `python tools/run_tests.py` ejecuta la regresión completa;
`node --test tests/records.test.cjs tests/records-client.test.cjs` comprueba
la API y el cliente de forma aislada.

El juego habitual permite comprobar de forma jugable el menú, el fin de partida
y el reinicio. Las pruebas existentes que terminan la partida cubren ese ciclo;
no se añade otro escenario estático o duplicado. Sin binding, el formulario
se oculta y se indica que el ranking no está disponible.

## Comprobaciones realizadas

- API simulada: base vacía, cinco resultados ordenados, empate, sexto puesto,
  reintento sin duplicado, dos envíos concurrentes, nombres y puntuaciones
  inválidos, cuerpo grande y ausencia de binding.
- Cliente simulado: ninguna petición con servidor HTTP local y fallo de red
  con el formulario oculto. Consultas SQL de la migración comprobadas con
  SQLite real en memoria, incluidos cero puntos.
- Suite general: 135 pruebas superadas de 136. Sigue fallando el caso previo
  `JG-85 obstáculos ligeros alternan, esperan su cadencia y reinician`, que
  obtiene `barricade = null` en `tests/game.test.cjs:3103`; no afecta al código
  de records. Validación visual con Phaser real y servicio D1 público pendiente
  de la configuración y revisión del despliegue por la persona.

## Archivos y funciones

- `migrations/0001_records.sql`: tabla y orden estable.
- `functions/api/records.js`: `onRequestGet`, `onRequestPost`.
- `src/records.js`: `showMenu`, `showGameOver`, `hide`, `refresh` y envío seguro.
- `src/game.js`: `createStartMenu`, `startGame`, `triggerGameOver`.
- `index.html`: panel, formulario y script; `tools/run_tests.py`: regresión.

Los puntos se calculan en el navegador. El ranking es informal y permite
resultados manipulados; todavía no hay sistema antitrampas.
