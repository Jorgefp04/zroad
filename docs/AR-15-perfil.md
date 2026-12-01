# AR-15: tráfico y colisiones en el escenario denso

Chrome local, 1 de diciembre de 2026. Perfil de `tests/frame-profile.html`:
24 soldados, 128 balas y 60 zombis, oleada 32. Se mide el mismo escenario
antes y después de separar las reglas, con 120 fotogramas de calentamiento
y 1080 muestras (tres repeticiones de 360). La emulación móvil usa 390 × 844,
escala 3 y entrada táctil; es el mismo equipo de escritorio, no un móvil real.
Los cinco perfiles mantuvieron los recuentos y no registraron errores.

| Entorno | p95 CPU antes → después (ms) | p99 CPU antes → después (ms) | p95 simulación (ms) | p99 colisiones antes → después (ms) |
|---|---:|---:|---:|---:|
| Escritorio 1280 × 800 | 0,9 → 0,9 | 1,1 → 1,0 | 0,5 → 0,5 | 0,2 → 0,2 |
| Emulación móvil 390 × 844 | 0,9 → 0,8 | 1,0 → 1,0 | 0,5 → 0,5 | 0,2 → 0,1 |

Por fotograma hay una vista de tráfico (p95) y 1536 parejas candidatas de
bala y zombi (p95) en ambos casos. El descarte por ejes evita calcular la
distancia para las parejas alejadas y conserva la comparación circular en
las próximas. No se reciclaron arrays de balas o zombis: sus copias estabilizan
la iteración cuando se destruyen objetos, y este perfil no demuestra una
mejora adicional de p95/p99 que justifique cambiar esa semántica.

Una primera medida de escritorio tras la extracción dio p95/p99 de CPU de
1,1/1,3 ms. La repetición del mismo código dio 0,9/1,0 ms; esa diferencia
entre ejecuciones impide atribuir una mejora estable de CPU en escritorio.
Las cifras de móvil reflejan emulación del navegador, sin capacidad para
predecir la CPU de un dispositivo físico.

Para repetir el perfil actual: `python tools/profile_ar15.py --label nueva`.
Los resultados completos de después y de la repetición están en
`docs/AR-15-after.json` y `docs/AR-15-desktop-repeat.json`. Las pruebas
independientes se ejecutan con `node --test tests/traffic-collision.test.cjs`;
`python tools/run_tests.py` incluye estas y las regresiones de la escena.
