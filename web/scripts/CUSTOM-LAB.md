# CAPVERSE Custom Lab

El Lab reutiliza la escena de Product Studio y el GLB `urban-pilot-v1`. La capacidad `uv-corona-v1` declara que el modelo tiene dos paneles frontales compatibles, `crown_panel_03` y `crown_panel_04`. El GLB y sus UV se conservan byte por byte.

## Diseño y superficie

- `LabDesign` es un documento JSON de esquema 1. Identifica el producto y la versión del modelo, conserva nombre y fechas, y describe colores, acabados y composición por separado. La miniatura es opcional.
- Las cinco piezas conservan su propio color. Sarga, mate liso y satén modifican rugosidad y fuerza del mapa normal en corona, visera, botón y cierre. Las costuras conservan su acabado original y comparten color con los ojales.
- Dos mallas de superposición reutilizan la geometría y las UV originales para colocar un atlas dinámico de 1024 × 1024. El atlas reserva una franja para texto, una para parche y una para imagen. Se compensan las proporciones de las UV frontales. El desplazamiento poligonal separa ambas superficies sin mover el gráfico fuera de la tela.
- La composición admite un elemento de cada tipo. El bordado original se oculta mientras haya gráficos personalizados para evitar solapamientos. Las líneas, contornos y brillos del texto y los parches representan el hilo visualmente. La simulación carece de datos de puntadas o archivos de fabricación.
- Los parches son trazados originales. Las fuentes son familias del sistema. Los acabados reutilizan el mapa normal original del piloto y evitan recursos externos.

## Archivos y persistencia

El navegador valida la cabecera, dimensiones y decodificación de archivos PNG, JPEG y WebP, con un límite de 4 MB, 4096 px por lado y 12 MP. Después los redibuja en un lienzo de hasta 512 px por lado. El resultado sanitizado se guarda o exporta como URI de datos raster. La importación valida el esquema, el producto, el modelo y los rangos, y vuelve a procesar la imagen antes de aplicarla. El JSON exportado incluye la imagen propia. Las miniaturas se regeneran al guardar.

IndexedDB guarda el documento y su miniatura en una transacción local. El historial conserva hasta 32 pasos y agrupa entradas continuas. Los pasos referencian la imagen ya normalizada. La captura fuerza un único render y obtiene el PNG desde el lienzo existente, sin conservar activado el búfer de WebGL, y se reduce a 360 px al crear una miniatura.

## Reutilización para el avatar

Resolver el producto con `productId`, comprobar `versionModelo` y aplicar colores, acabados y gráficos a la misma instancia lógica de `CapModel`. El núcleo de material clona materiales mutables por instancia. La geometría GLB se comparte y los lienzos y sus texturas se liberan al desmontar. Al colocar el modelo sobre la cabeza, usar `avatar_anchor` antes de aplicar la pose o el giro de 180°. El ajuste queda pendiente hasta disponer del avatar.

Para asociar un diseño con un pedido, conservar el documento versionado junto al ID de la variante y una captura de referencia. El documento describe una simulación visual local. Los materiales, colores y gráficos necesitan validación antes de producirse.
