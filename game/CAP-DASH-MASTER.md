# CAP DASH — documento maestro

## Arquitectura y límites

CAPVERSE-PLATFORM contiene tres aplicaciones independientes: `web/`, `mobile/` y `game/`. El juego existe solo en `game/` y mantiene su `package.json`, Vite, TypeScript, Phaser, pruebas, recursos y documentos. No importa código de Web/Mobile ni añade Phaser a esos paquetes. Las reglas reproducibles viven en `src/core/`; Phaser solo las presenta en `src/scenes/`. Vite genera un sitio estático autocontenido con rutas relativas.

Next.js podrá servir `dist/` bajo una ruta aislada. React Native podrá incluir esa misma build en una WebView propia para CAP DASH. El contrato `src/integrations/hostBridge.ts` usa mensajes versionados y valida el progreso; el host autenticado conserva su sesión y hace cualquier operación Supabase. No se comparten credenciales con el motor. Esas integraciones remotas siguen reservadas.

## Visión de campaña

10.000 metros virtuales, seis mundos, doce etapas, cuatro modalidades, tres jefes principales, checkpoints, dificultad progresiva y final con recompensas. El detalle executable de rangos y estado está en `src/core/campaign.ts`:

| Mundo | Rango | Etapa 1 | Etapa 2 | Estado actual |
|---|---:|---|---|---|
| Urban Streets | 0–1.500 m | 0–750 CAP RUN | 750–1.500 CAP RUSH | Jugable |
| Cap Factory | 1.500–3.000 m | CAP RUN | CAP BOSS | Planeado |
| Underground | 3.000–4.500 m | CAP RUSH | CAP FLY | Planeado |
| Gold District | 4.500–6.000 m | CAP RUN | CAP RUSH | Planeado |
| Cyberverse | 6.000–8.000 m | CAP FLY | CAP BOSS | Planeado |
| Obsidian Zone | 8.000–10.000 m | mixto | jefe final | Planeado |

Urban Streets conserva distancia, monedas, puntuación, resistencia y suciedad en el cambio real de etapa a los 750 m y da victoria real a los 1.500 m. No se presentan etapas futuras como jugables.

## Modalidades

- **CAP RUN:** cámara lateral, carrera automática, salto y deslizamiento con obstáculos y secuencias de monedas.
- **CAP RUSH:** cámara posterior en perspectiva, tres carriles y controles de carril, salto, slide y dash.
- **CAP FLY:** vuelo por impulsos con gravedad y huecos; contrato planeado.
- **CAP BOSS:** ataques anunciados, fases, ventanas de vulnerabilidad y vida de jefe; contrato planeado.

## Sistemas de la fase jugable

La simulación determinista soporta resistencia (0–100), suciedad (0–100), inmunidad temporal, daño diferenciado por tipo de obstáculo, monedas virtuales, racha, escudo, imán, limpieza, reparación y dash. Barro, turbo, salto potenciado, cámara lenta y multiplicador quedan para contratos/extensiones futuras. CAP Coins no tienen valor monetario. No hay compras reales ni tienda conectada.

Obstáculos urbanos dibujados localmente: conos, baches, pintura, aceite, agua, vallas altas/bajas, furgón y tendederos. La escena usa capas de ciudad con ventanas, letreros, alumbrado, cableado, acera, asfalto con reflejos, marcas y parallax de desplazamiento; CAP RUN y CAP RUSH componen la pista de manera distinta. Una paleta cálida de atardecer evita esconder los detalles en negro.

La interfaz contiene menú arcade, HUD de mundo/etapa/modo, distancia/progreso, puntuación/monedas/racha, resistencia/suciedad, poderes, pausa, derrota y victoria. El récord queda en almacenamiento local. Teclado, botones táctiles, swipe y música/efectos sintetizados usan recursos del navegador sin llamadas externas.

## DASH y arte

El rig vectorial por capas de `src/characters/DashRig.ts` es un recurso de juego **provisional**, no una ilustración final. Tiene gorra antropomórfica, rostro, torso, brazos/manos y piernas/zapatillas. El rig anima ciclo de carrera, salto, slide, dash, balanceo secundario, blink, manchas de suciedad y posturas de victoria/derrota; la recepción de daño todavía puede refinarse al sustituir el arte. Su punto de anclaje no está acoplado a las reglas.

Recursos definitivos solicitados al propietario: spritesheet PNG/WebP con transparencia sRGB, 1024×1024 o mayor; células uniformes de 256×256 o 384×384, pivote inferior centrado y margen transparente de 8 px. Enviar vistas lateral (CAP RUN) y posterior (CAP RUSH), cada una con `idle`/blink, run (6–8 cuadros), jump/takeoff, fall/land, slide, dash, hit, power y victory/defeat. Incluye capas limpias, barro/pintura y daño sin alterar silueta, muestra de paleta, guía de pivote, ciclo a 12/24 fps, nombres de clips y permiso/licencia. Puede entregarse como atlas TexturePacker JSON+PNG; no debe incrustar texto ni marca de producto comercial. Ver especificación detallada en `public/assets/characters/dash/README.md`.

## Offline, rendimiento y audio

No hay endpoints, analítica, cuentas, comercio, claves o CDN. Phaser, fuentes y arte provisional se empaquetan en `dist/`; una WebView offline requiere incluir todos los archivos de la carpeta compilada. La simulación avanza con pasos fijos de 1/60 s, conserva el delta fraccionario y limita el catch-up a 200 ms/12 pasos. Los fondos, el asfalto, el grano, los obstáculos y DASH se precalculan como texturas; la pista móvil solo actualiza marcas y offsets de TileSprite. HUD/DOM solo cambia al variar el valor.

Los perfiles adaptan el presupuesto a 640×360, 960×540 y 1280×720; Automática usa WebGL, GPU integrada, procesadores, memoria disponible, DPR y entrada táctil. F3 enseña FPS, promedio, frame ms/p95/pico, renderer, resolución/DPR, calidad, objetos, partículas, velocidad, delta y progreso. `npm run test:performance` compara los tres tamaños con ventana y navegador iguales. En Intel UHD de 8 hilos y 8 GB, Automática selecciona Medium por defecto: la prueba estable dio cerca de 17 ms/frame en los tres perfiles. Low queda para ausencia de WebGL, renderizador SwiftShader/llvmpipe o recursos de sistema inferiores; High sigue disponible manualmente.

El `AudioDirector` genera notas ambientales y efectos cortos con Web Audio tras una interacción del usuario; el control de audio persiste localmente. No hay muestras musicales externas.

## Entrega actual y validación

Fase 1 entrega únicamente Urban Streets. `npm test` cubre la campaña, los estados y la equivalencia de simulación a 10/30/60 FPS; `npm run typecheck` valida TypeScript; `npm run build` empaqueta la app; `npm run test:browser` juega con Chrome en escritorio y móvil emulado, recoge consola/red y guarda capturas en `test-artifacts/`; `npm run test:performance` mide Low/Medium/High. No se debe marcar un mundo como terminado con arte provisional o mecánicas incompletas.
