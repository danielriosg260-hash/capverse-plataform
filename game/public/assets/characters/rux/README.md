# RUX — producción de arte

Esta carpeta define el personaje original RUX y el contrato de entrega para los sprites prerenderizados. El commit `f883298` es la referencia de la base optimizada de CAP DASH. Esta etapa solo prepara arte y metadatos: no cambia código del juego.

## Archivos

- `PRODUCTION-SPEC.md`: modelo visual, vistas, medidas, materiales, pivotes, animaciones y exportación.
- `GENERATOR-PROMPTS.md`: prompts base y plantillas para generar vistas y fotogramas con una herramienta externa.
- `metadata/rux-atlas.template.json`: manifiesto editable para los atlas y clips.
- `references/`: referencias aprobadas, hojas de vistas y muestras de color. Guardar aquí solo material con derechos de uso confirmados.
- `source/`: fuente maestra opcional del modelo o proyecto de ilustración.
- `renders/`: fotogramas originales por vista y animación antes del empaquetado.
- `atlases/side/` y `atlases/rear/`: paquetes listos para cargar en el juego; side se usa en CAP RUN y rear en CAP RUSH.

Los directorios de producción se crean cuando reciban archivos. No se distribuyen placeholders vacíos ni recursos remotos. No generar ni cargar una hoja de contacto como si fuera el atlas final: cada celda de animación debe exportarse por separado, validarse y empaquetarse con el manifiesto.

## Entrega mínima para revisión

1. Turnaround frontal, lateral derecha, tres cuartos y posterior, con la misma escala y anatomía.
2. Prueba de silueta en negro y prueba de lectura a 64 px de alto.
3. Fotogramas CAP RUN laterales y CAP RUSH posteriores en PNG RGBA.
4. Manifiesto JSON actualizado y capturas del atlas con el pivote marcado en una copia de revisión, nunca pintado sobre los sprites de runtime.
5. Confirmación de autoría/licencia de los renders y permiso para uso comercial en CAPVERSE.

Ver `PRODUCTION-SPEC.md` antes de generar. La forma del personaje queda aprobada como dirección, mientras que las imágenes siguen pendientes de revisión del propietario.
