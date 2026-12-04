# Entrega de arte para DASH

El personaje actual es un rig vectorial procedural y provisional dibujado en `src/scenes/RunScene.ts`. No representa arte final y se sustituirá cuando llegue el diseño original. Mantener los recursos definitivos dentro de `game/`.

## Paquete solicitado

- Atlas PNG o WebP con canal alfa, sRGB, 1024×1024 px como mínimo. Celdas uniformes de 256×256 o 384×384 px, margen transparente mínimo de 8 px y pivote inferior centrado en todas las poses.
- Entregar vista **lateral** para CAP RUN y vista **posterior** para CAP RUSH. Evitar cambios bruscos de escala/proporción entre vistas.
- Clips nombrados: `idle` (incluye blink), `run` (6–8 cuadros), `jump` o `takeoff`, `fall`, `land`, `slide`, `dash`, `hit`, `power`, `victory` y `defeat`. Ciclos recomendados a 12 o 24 fps; indicar FPS y orden de cuadros.
- Capas opcionales separadas: suciedad/barro/pintura y daño, más una pose neutral sin efectos. No tapar ojos, boca ni silueta reconocible.
- Adjuntar una imagen de referencia con pivote y paleta, y metadatos de clips. Se acepta TexturePacker JSON + PNG siempre que el atlas sea local y no incorpore texto de marca comercial.

El anclaje y la interfaz de estado del rig se reemplazan desde la capa de presentación; no modificar las reglas de movimiento ni las colisiones al integrar sprites.
