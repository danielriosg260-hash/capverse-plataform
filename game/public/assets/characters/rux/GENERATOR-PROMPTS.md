# RUX — prompts para generador externo

Usar estos prompts con el generador elegido por el propietario. Esta especificación no llama APIs ni presupone una herramienta o suscripción. Generar cada vista y cada fotograma como imagen individual usando la referencia aprobada; no pedir al modelo que componga el atlas final.

## Bloque fijo de identidad

Pegar este bloque al inicio de cada solicitud y adjuntar la última hoja aprobada de turnaround como referencia visual:

> Diseña exactamente al mismo personaje original RUX de la referencia adjunta para el videojuego arcade CAP DASH. RUX es una criatura urbana no humana, compacta y atlética, con proporción erguida de 4.05 alturas de cabeza. Mantén sin rediseñar su cabeza integrada, visor envolvente grafito con ojos blancos y pupilas verde lima, dos aletas flexibles asimétricas que nacen de las sienes y apuntan hacia atrás (la aleta anatómica derecha es más larga), traje técnico negro carbón/grafito, símbolo pectoral abstracto de pulso angular, guantes claros, zapatillas grandes de suela blanca y talón lima y cola corta flexible desde la pelvis. No es humano realista, no lleva gorra, casco de gorra, armas, capa ni mochila; no añadas orejas animales, cuernos o alas. Conserva exactamente la anatomía, materiales, paleta, tamaño relativo de ojos, lado de la asimetría y accesorios de la referencia. Acabado de mascota profesional de videojuego 3D: volúmenes esculpidos suaves, materiales PBR estilizados, iluminación limpia de estudio, formas robustas legibles a 64 px, detalles amplios aptos para animación.

## Prompt de turnaround

> [BLOQUE FIJO DE IDENTIDAD] Produce una hoja de referencia de personaje con cuatro vistas de cuerpo completo: frontal, lateral derecha mirando a la derecha de la imagen, tres cuartos frontal a 45 grados y posterior mirando fuera de cámara. Es el mismo modelo y la misma pose A relajada en las cuatro vistas, repetido a escala idéntica y alineado a la misma altura de coronilla y suelas. Cámara ortográfica de estudio a nivel del torso, proporciones idénticas, iluminación idéntica. Fondo gris neutro uniforme únicamente para facilitar revisión; sin suelo, sombras proyectadas, accesorios ni efectos. Separar las cuatro figuras con espacio amplio. Sin texto, letras, logotipos, marcas de agua, paneles ni marcos. No recortar aletas, cola, manos o suelas.

La hoja debe revisarse y aprobarse antes de hacer sprites. Si el generador no puede respetar cuatro vistas en una sola imagen, producir cuatro imágenes individuales usando la misma referencia de RUX y repetir el mismo bloque de cámara/pose.

## Plantillas para vistas individuales

Adjuntar la referencia frontal y turnaround aprobados. Reemplazar `{VIEW}` por una sola de estas instrucciones:

- `FRONTAL: cámara ortográfica a 0 grados; cara y pecho orientados al observador.`
- `LATERAL DERECHA: cámara ortográfica a +90 grados; perfil anatómico derecho, RUX mirando a la derecha de la imagen; mostrar la aleta derecha larga.`
- `POSTERIOR: cámara ortográfica a 180 grados; RUX mira hacia fuera de cámara; cola centrada sobre pelvis, talones lima y aletas claramente visibles.`
- `TRES CUARTOS FRONTAL: cámara ortográfica a +45 grados; RUX orientado al lado derecho de pantalla y ligeramente hacia cámara.`

> [BLOQUE FIJO DE IDENTIDAD] Renderiza una única figura de cuerpo completo en vista `{VIEW}`, pose A relajada, manos y suelas enteras dentro del encuadre. Usa modelo, escala, cámara ortográfica, materiales y luz de estudio de la referencia aprobada. Fondo transparente real con alfa limpio, sin plano de suelo, texto, logotipos, sombras externas, bloom, encuadre cortado ni objeto secundario. Composición centrada respecto al punto medio entre suelas. El personaje debe ocupar el 83 % de la altura útil. Exporta una sola imagen 384×384 RGBA sRGB; no dibujes cuadrícula ni varias poses.

## Plantilla de fotograma

Generar un archivo individual por índice. Cambiar `{VIEW}`, `{CLIP}`, `{POSE}`, `{INDEX}` y adjuntar el fotograma anterior y el siguiente como referencias cuando la herramienta lo permita. El primer cuadro se ancla al turnaround; no encadenar todo el clip desde una única generación para evitar deriva de identidad.

> [BLOQUE FIJO DE IDENTIDAD] Produce el fotograma `{INDEX}` del clip `{CLIP}` para RUX en vista `{VIEW}`. Acción exacta de este cuadro: `{POSE}`. Conserva la cámara fija, orientación, escala, iluminación y materiales de los otros cuadros del mismo clip. Mantén el punto medio entre las suelas proyectado en el pivote común (x=192, y=352 dentro de una celda 384×384), incluso si el cuerpo despega, cae o se desliza. No recentres por caja visible. Personaje completo dentro de la celda, margen transparente mínimo de 24 px. Una sola pose, un solo personaje. Fondo transparente real RGBA, sin sombra de suelo, textos, líneas de movimiento pintadas fuera del alfa, viñeta, marco ni cuadrícula.

La estela de dash, escudo y efectos se renderizan como capas/recursos independientes. No hacer que el generador invente o reubique el símbolo pectoral entre cuadros.

## Acciones por cuadro

Usar la lista correspondiente de `PRODUCTION-SPEC.md`. Para evitar ambigüedad, secuencia de `run` de ocho cuadros:

| Índice | Acción que debe mostrar |
|---:|---|
| 00 | Apoyo del pie delantero, rodilla contraria elevada, brazos en oposición. |
| 01 | Compresión breve sobre el apoyo; cola reacciona hacia atrás. |
| 02 | Empuje del pie de apoyo; talón opuesto pasa debajo de la pelvis. |
| 03 | Suspensión baja, no más de 0.12 H por encima del ciclo. |
| 04 | Apoyo alterno; intercambiar brazos y piernas con anatomía idéntica. |
| 05 | Compresión del segundo apoyo. |
| 06 | Empuje alterno y aletas siguiendo el flujo. |
| 07 | Suspensión y retorno exacto a la silueta del cuadro 00. |

CAP RUN lateral se genera mirando a la derecha. CAP RUSH posterior usa el mismo movimiento de piernas pero la carrera avanza hacia el fondo; no espejar el sprite lateral.

## Negativos comunes

> Evitar: gorra o sombrero, parecido a producto comercial, cuerpo humano realista, proporciones adolescentes realistas, chibi infantil, estética de juguete plástico barato, aspecto de mascota genérica, ojos de color distinto a blanco y lima, aletas simétricas, aletas con puntas afiladas, visor opaco sin ojos, símbolo pectoral como letra, equipo táctico militar, armas, armadura pesada, mochila, capa, orejas de zorro/gato, cuernos, alas, dedos extra, dedos finos, suelas diferentes, cambio de lado de la asimetría, cambio de paleta, cambio de escala, perspectiva gran angular, desenfoque, motion blur, sombras fuera de la silueta, fondo, escenario, texto, números, letras, logotipo, watermark, collage, hoja de contacto, marcos, celdas, múltiples personajes o fotogramas en una imagen.

## Nota de consistencia

Los generadores pueden desviarse entre imágenes. Comparar cada render con el turnaround aprobado; corregir primero proporción, visor, aletas y suelas. Si una pose contradice la identidad, regenerarla individualmente con las imágenes aprobadas. No reparar una contradicción mediante espejado automático: la aleta asimétrica hace que el espejo cambie el lado anatómico.
