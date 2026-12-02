# Correcciones visuales

Base de trabajo `b7651ef`, rama `fix/visual-corrections`. Desarrollo con Next en 3141 y producción en 3171. Edge aislado con SwiftShader.

## Decisiones

- **Colecciones**. El enlace del menú y la pantalla duplicada se retiraron. `/colecciones` devuelve 308 a `/catalogo#colecciones-catalogo`. Los enlaces rápidos conservan la búsqueda y el orden, y los filtros avanzados mantienen la selección múltiple. Se mantienen las asociaciones de productos.
- **Bienvenida**. Con las solicitudes de imágenes demoradas, la versión previa abrió el diálogo con cero fotos decodificadas durante varios fotogramas. Se fuerza la carga al preparar la entrada y se comprueba la decodificación. La cinta solo anima fotos listas. Hay 1,8 s para prepararlas sin bloquear Inicio. Si ninguna está lista, la marca se muestra de inmediato en una entrada breve. Las fotos fallidas se omiten si otras están disponibles.
- **Probador**. El GLB mide 198 mm de ancho en la corona y 206 mm de profundidad alrededor del anclaje `[0, 0, -0.014]` m. La visera llega a 193 mm hacia delante del pivote. El anillo del busto mide 192 × 200 mm en su plano de apoyo, con 3 mm nominales de holgura por lado en los ejes. El perfil se esculpe con anillos interpolados y las dos orientaciones comparten el anclaje. Las poses restablecen la cámara frontal y giran el busto. El pedestal, los materiales grafito, la luz de contorno y las sombras hacen visible el volumen. Es un maniquí conceptual fijo, sin seguimiento ni validación de talla o ajuste físico.

## Comprobaciones

- Escaneo en desarrollo de la bienvenida a 390 px, con fotos visibles y movimiento, recarga, navegación desde Catálogo, Omitir, Escape y movimiento reducido. Con recursos demorados 600 ms se reprodujo la cinta; con 4,9 s apareció la marca estática y volvió a Inicio.
- Redirección 308 y filtros validados en desarrollo y producción. Captura de la bienvenida en producción mediante fotogramas de Edge codificados a WebM.
- En producción se seleccionó un diseño guardado desde Custom Lab, se observaron cambios de material en el probador, se verificaron PNG y JSON, las cuatro poses o configuraciones capturadas, movimiento suave, preferencia reducida y alternativa sin WebGL. Las poses previas usaban una cámara de tres cuartos, mientras que la nueva cámara centra las tres vistas.
- Se recorrieron las rutas válidas, fichas y estados 404 a 320, 390, 768, 1024 y 1440 px. No se observaron imágenes rotas ni desbordamiento en las superficies recorridas. No se realizaron pedidos ni se accedió a Supabase.
- TypeScript, ESLint y build aprobados. Un pase registró un aviso de precarga CSS. SwiftShader puede tardar más al abrir visores después de un barrido de rutas; se comprueban en un pase independiente. Falta comprobar GPU física y Safari.

## Regresión reproducible

Con la app local y Edge iniciado con un perfil aislado y `--remote-debugging-port=9352`, ejecutar desde `web`:

```sh
node scripts/check-visual-corrections.mjs http://localhost:3171 http://localhost:9352
```

La prueba verifica una fotografía decodificada dentro del viewport con una animación activa, la salida visible ante un fallo de fotos y el flujo de filtros. Usa Node 22 o superior y las APIs integradas de Chromium.
