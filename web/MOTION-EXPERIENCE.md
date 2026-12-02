# CAPVERSE Motion Experience

La rama parte de `b7651ef` y conserva, mediante cherry-pick, las correcciones verificadas de Colecciones, bienvenida y probador. GLB, almacenamiento, productos y Supabase siguen siendo los mismos.

## Movimiento y archivos

| Área | Implementación | Archivos |
| --- | --- | --- |
| Inicio | Foto, iluminación, polvo y marco se desplazan a ritmos distintos. La luz ambiental y la señal de scroll funcionan sin mover el cursor y se pausan fuera de pantalla. El titular empieza legible. | `components/CinematicStage.tsx`, `app/globals.css`, `app/motion.css` |
| Rutas | La entrada de un encabezado dura 290 ms y no remonta el contenido. React ViewTransition enlaza las fotos de un mismo SKU con una transición de 430 ms cuando la ficha llega en el mismo commit, la pestaña es visible y el usuario permite movimiento. Las demás navegaciones conservan la entrada breve o el flujo normal. | `app/layout.tsx`, `components/RouteArrival.tsx`, `components/ProductPhotoTransition.tsx`, `components/catalogo/ProductCards.tsx`, `components/catalogo/ProductGallery.tsx` |
| Tarjetas y controles | Inclinación de hasta 5° y desplazamiento de hasta 7 px. Un requestAnimationFrame por actualización de puntero activa y sin actualizaciones de estado React. Se conserva el botón magnético del hero y se añade feedback de pulsación, favoritos, comparación, carrito y filtros. | `components/DepthSurface.tsx`, `components/HorizontalGallery.tsx`, `app/motion.css` |
| Costuras | Textura, construcción e identidad llegan en tres momentos del scroll. Se preservan el título, la foto y las marcas. | `components/CollectionPreview.tsx` |
| Lab | Paneles, selección, mensajes y carga tienen transiciones breves. El material interpola el color durante 210 ms solo mientras el Lab está visible y el usuario permite movimiento. Antes de capturar PNG o miniatura se aplica el color final. | `components/studio/StudioCanvas.tsx`, `components/studio/StudioScene.tsx`, `app/motion.css` |
| Ciclo de vida | Al restaurar una ruta, el canvas usa una identidad nueva y vuelve a anunciar carga hasta que la escena está disponible. Los controles y el documento de diseño se conservan fuera del canvas. | `components/studio/useCanvasEpoch.ts`, `components/studio/ProductStudio.tsx`, `components/avatar/Avatar.tsx` |

## Verificación y rendimiento observado

- La composición se comprobó con ratón, Enter y toque emulado, historial atrás y adelante, recarga y movimiento reducido. Edge registró la animación compartida `cap-photo-urban-001`. Un intento desde pestaña oculta durante la investigación produjo `Document hidden`; se añadió la condición de visibilidad a la transición.
- Antes del arreglo, la segunda vuelta interna dejó Lab y Probador con un canvas visible y cero contextos conectados, aunque el GLB respondía. El App Router conserva rutas con Activity y R3F difiere la destrucción de un contexto 500 ms. Reutilizar el mismo nodo tras la limpieza dejaba renders sin un contexto válido. Después, Studio, Lab y Probador completaron dos vueltas de navegación real en producción. Había un canvas conectado visible al abrir cada visor y ninguno visible al volver a Catálogo. También se comprobó pérdida simulada y reintento.
- La instrumentación registró cero llamadas explícitas a `readPixels` y dos respuestas GLB 200 de 6 y 21 ms en ese recorrido. Son tiempos locales de red, no un benchmark de render. SwiftShader y Chromium pueden emitir avisos de lectura interna o precarga CSS. Faltan datos comparables de FPS, LCP y GPU física. La portada añade tres animaciones CSS ambientales acotadas, sin añadir canvas ni nuevas dependencias.
- En producción se recorrieron 17 URL válidas y dos estados 404 a 320, 390, 768, 1024 y 1440 px. Se verificaron aparte la redirección de Colecciones, la cinta visible, la galería alternativa de los tres visores con WebGL bloqueado, el guardado sin WebGL, el almacenamiento local, favoritos, comparación, carrito y exportaciones PNG y JSON. No se accedió a Supabase.
- TypeScript, ESLint y build superados. Safari y dispositivos físicos siguen pendientes.

## Floating Cinematic Experience

La revisión de fuentes confirmó dos composiciones distintas. La cinta de bienvenida ya recorría la pantalla de izquierda a derecha. La campaña `IdentityCampaign`, «La ciudad es tu pasarela», usaba dos gorras con desplazamiento vertical. El nuevo vuelo se añadió a la campaña, con el mismo sentido de izquierda a derecha como referencia. La bienvenida, el carrusel La selección, la portada, el Lookbook y Carácter en cada costura conservan sus componentes.

- Recursos existentes reutilizados: `public/editorial/coverflow/urban-003.webp`, `urban-006.webp` y `urban-004.webp`. Sharp verificó alfa 0–255 en los tres. Se inspeccionaron sobre fondos claro y oscuro. No se generaron otros archivos de producto ni se corrigieron los píxeles originales.
- El progreso de la sección mueve cada foto desde −82 hasta +82 vw, con ventanas distintas. La trayectoria controla altura, escala e inclinación. El cursor y la levitación actúan en capas internas independientes. Se conservan el texto y la acción del Lab debajo de la zona de vuelo. La versión reducida muestra las tres siluetas estáticas.
- Verificación en Edge a 320, 390, 768, 1024 y 1440 px. Las tres fotos decodificaron sin desbordamiento global. Se comprobó entrada desde la izquierda, salida por la derecha y reversión, con diferencia de 0 px por foto al volver al mismo punto en escritorio. El modo reducido conservó las siluetas. Se grabaron fotogramas reales del scroll.
- En la recuperación, con `ccb65eb`, se completaron tres vueltas por Studio, Lab y Probador en una pestaña. Cada visor listo mostró un canvas conectado visible. Catálogo mostró cero. Simulación de pérdida de contexto y reintento, PNG y JSON aprobaron. El GLB respondió 200. La instrumentación registró cero llamadas JS a `readPixels`; se mantiene la limitación de SwiftShader y un aviso puntual de precarga CSS.
- Producción final en 3190. El script `scripts/check-visual-corrections.mjs` comprobó la bienvenida móvil con fotos visibles, salida, fallback con imágenes bloqueadas, redirección de Colecciones, filtros y el vuelo móvil reversible. ESLint, TypeScript y build superados. La visera del GLB sigue siendo una limitación conocida y su sustitución requiere un modelo autorizado para web, móvil y distribución en GitHub.

Para desarrollo, desde `C:\Users\Tecnoparque\proyectos\CAPVERSE-PLATFORM\web`, ejecutar `npm.cmd run dev` y abrir el URL Local que muestre Next. Para validar con un perfil aislado de Edge, proporcionar al script las URL de la app y de DevTools. Por ejemplo, `node scripts/check-visual-corrections.mjs http://localhost:3000 http://localhost:9353`.

La misma regresión automatizada aprobó en desarrollo en 3191. En producción (3190), el barrido de 17 rutas no mostró errores de consola, imágenes rotas ni desbordamientos. Una prueba específica en una pestaña oculta abrió la ficha sin activar la transición nativa ni registrar errores. Se cerraron las instancias de Next de validación al terminar.

## Actualización del alcance

Se retiró el Comparador después de esta validación. La ruta anterior redirige a Catálogo con HTTP 308 y la aplicación elimina únicamente la clave local histórica de comparación. Las menciones anteriores registran las pruebas de esa fase.

## Correccion puntual del vuelo ? 2026-12-02

Se amplio la zona segura y se redujeron las siluetas; el recorrido conserva entrada izquierda, salida derecha y scroll reversible. Las capas independientes mantienen parallax y levitacion. Se retiraron los anillos visibles y los fondos, bordes y sombras de contenedor; la sombra sigue el alfa de cada foto. Luz lima difusa y volumen ambiental sustituyen el fondo anterior. Sin cambios en bienvenida, portada, GLB ni dependencias.

Validacion: Edge local a 320, 390, 768, 1024 y 1440 px; encuadre central completo, sin desbordamiento horizontal, recursos decodificados y sin errores de consola o red. Regresion existente de salida y reversion, fallback de imagenes y movimiento reducido. Capturas antes/despues y video en CreatorTemp, prefijo capverse-floating. No se verificaron Safari ni dispositivos fisicos.
