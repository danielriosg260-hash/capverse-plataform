# Estabilización web

## Alcance

Rama `fix/web-stability` desde `v0.1.0-baseline`. Se conservan las rutas y composiciones, datos, esquema de diseños, exportaciones, servicios y GLB. Pruebas con Next.js 16.4.6, Node 26.13.1 y Edge aislado con SwiftShader. Producción local en 3150. Desarrollo de la rama en 3141 y copia temporal exacta de la etiqueta en 3151 para comparar el probador.

## Cambios y evidencia

| Área | Hallazgo y cambio | Verificación |
| --- | --- | --- |
| Presets | Urban Military aplica `#787c4d` tanto a la corona como al botón. Las muestras se identifican por la pieza; se conserva la tabla de presets. | Se abrieron y seleccionaron los cinco presets sin la clave duplicada. Guardado, reapertura y edición de color comprobados. |
| Bienvenida | El HTML con script dependía del parser de una carga directa y de un límite de hidratación de 1,1 s. El diálogo se inicia en un efecto cliente y conserva las imágenes, la cinta, la luz y el cierre animado. | Abre al primer acceso a Inicio del documento, tanto directo como interno. Se probó omitir, Escape, cierre automático, movimiento reducido y no repetición al volver a Inicio en el mismo documento. La portada se renderiza desde el servidor. |
| Probador | El asiento estaba 24 mm sobre el origen del anclaje y la cabeza elipsoidal se estrechaba demasiado en esa altura. El GLB registra `avatar_anchor` en (0, 0, -0,014) m. Se cambió el plano a -5 mm y se ajustó el perfil de la parte superior. | Misma cámara y poses desde la etiqueta y la rama. Frontal, lateral, posterior y visera invertida. El encaje es visual y se limita a Urban Cap Classic en el maniquí conceptual. |
| Imágenes | Las primeras tarjetas del catálogo y la imagen inicial del probador eran candidatas a LCP con carga diferida. | Se inicia carga temprana de las dos primeras tarjetas de Tienda y la imagen inicial del probador. Las tarjetas relacionadas siguen diferidas. Se conserva la precarga de la foto de ficha y la carga diferida de la imagen de costuras debajo del hero. |

## Visores y rendimiento

En un perfil aislado de Edge los visores alcanzaron el estado listo en desarrollo. Desde la acción o carga hasta el indicador de disponibilidad, Studio tardó 3,1 s, Lab 1,8 s y Probador 2,6 s en esa sesión. Cada ruta solicitó `pilot.glb` y obtuvo HTTP 200. La condición de espera fue el canvas con estado listo. Los tiempos son observaciones locales, no un objetivo de rendimiento. No se reprodujo el bloqueo previo con este perfil y no se atribuye a una única causa.

En producción se verificaron recargas y apertura repetida de Studio, giro y zoom por teclado, la alternativa tras un evento simulado de pérdida de contexto y el reintento. Con WebGL bloqueado, Lab y Probador conservaron su vista editorial. El código de inicialización y exportación permanece igual.

El controlador de software todavía registró avisos de espera interna `ReadPixels`. La instrumentación de `WebGLRenderingContext.readPixels` y `WebGL2RenderingContext.readPixels` contó cero llamadas JavaScript durante el uso del Lab, el guardado de miniatura y PNG. El navegador puede copiar píxeles internamente para `canvas.toBlob` y `drawImage`. La prueba no aisla la operación interna concreta ni mide GPU física.

## Regresión

- TypeScript, ESLint y build de producción aprobaron. Se cargaron 18 URL válidas, incluidas las seis fichas, y dos inválidas con HTTP 404.
- En las páginas recorridas a 320, 390, 768, 1024 y 1440 px no se detectaron imágenes rotas, imágenes visibles a altura cero ni desbordamiento global. Se verificó la composición de costuras a 390 y 1440 px, el carrusel, la navegación, búsqueda y persistencia local de favoritos, comparación, carrito y diseños. PNG y JSON se probaron en desarrollo. Se verificó el cambio de color tras reabrir y recargar un diseño en producción.
- En los recorridos no se reprodujeron fallos de React Client Manifest, hidratación o solicitudes fallidas inesperadas. Un pase registró un aviso de precarga CSS sin uso inmediato. Quedan pendientes mediciones LCP en dispositivos reales, incluida la imagen de costuras, y un pase con GPU física. Las pruebas no crearon pedidos ni contactaron Supabase.
- En la siguiente fase conviene usar las capturas de portada, costuras, carrusel y probador como referencia, y medir rendimiento antes de ampliar las animaciones o el 3D.
