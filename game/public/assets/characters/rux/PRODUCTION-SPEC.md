# RUX — especificación artística de producción

**Estado:** dirección creativa inicial aprobada; diseño visual final pendiente de revisión del propietario.  
**Juego de referencia:** CAP DASH, base optimizada `f883298`.  
**Destino:** personaje 3D estilizado, exportado como sprites transparentes prerenderizados.  
**Ámbito:** arte y contrato de recursos únicamente; no modificar motor, físicas ni integración en esta etapa.

## 1. Identidad visual bloqueada

RUX es una criatura urbana original, compacta y atlética. Comunica velocidad, resistencia y atrevimiento. Mantener los elementos ya aprobados: aletas aerodinámicas asimétricas, visor expresivo, ojos blancos con pupilas lima, traje urbano técnico, pulso angular en el pecho, zapatillas grandes y cola corta de equilibrio.

RUX no es una persona realista, no lleva gorra, casco con forma de gorra ni silueta derivada de un producto comercial. No añadir cuernos, alas, orejas animales, armas, capa, mochila ni apéndices nuevos. El pulso del pecho es un símbolo abstracto abierto, nunca una letra o logotipo ajeno. La silueta debe leerse como un héroe de plataformas arcade incluso en negro sólido y a 64 px de alto.

### Lenguaje de forma

- Cabeza grande y continua con el cuello, con máscara/visor integrado; evitar apariencia de casco intercambiable.
- Dos aletas blandas nacen a los lados de la coronilla y se proyectan hacia atrás. La aleta anatómica derecha es la larga: longitud visible aproximada `0.90 H`; la izquierda `0.65 H`, donde `H` es la altura de la cabeza. Base ancha y raíz claramente anatómica; puntas redondeadas, no cuchillas.
- Visor envolvente, ancho y ligeramente ascendente hacia las sienes. Dejar espacio facial suficiente para cejas, ojos y boca.
- Torso en forma de gota invertida, hombros móviles, cintura estrecha y piernas elásticas. Manos y pies algo grandes para que las acciones se lean a tamaño reducido.
- Cola flexible de equilibrio de longitud `0.45 H`, con perfil de cinta gruesa y punta redondeada. Debe nacer de la zona lumbar, no de la ropa.
- Pulso pectoral: dos trazos angulares gruesos y separados, como una onda comprimida. Su centro ocupa como máximo el 30 % del ancho del torso.
- Asimetría secundaria controlada: una placa de hombro ligeramente distinta y una franja de talón. No alterar la lectura frontal ni convertir la asimetría en ruido.

## 2. Proporciones de modelo

Usar `H = 1.00` como altura de cabeza, desde la coronilla anatómica hasta la barbilla. Valores objetivo de la pose neutral; tolerancia de producción ±5 %:

| Medida | Proporción objetivo |
|---|---:|
| Altura cabeza | `1.00 H` |
| Ancho máximo de cabeza, sin aletas | `1.08 H` |
| Visor, ancho × alto | `0.78 H × 0.31 H` |
| Cuello visible | `0.12 H` |
| Torso, hombro a pelvis | `1.05 H` |
| Pelvis | `0.35 H` |
| Ancho de hombros | `1.02 H` |
| Ancho de cadera | `0.72 H` |
| Brazo, hombro a muñeca | `0.92 H` |
| Pierna, pelvis a tobillo | `1.08 H` |
| Zapatilla, talón a punta | `0.60 H` |
| Cola desde la raíz | `0.45 H` |
| Altura total erguida, con suela | `4.05 H` |
| Altura máxima con aleta alta | `4.40 H` |

El peso visual se reparte en cabeza 25 %, torso y pelvis 34 %, extremidades 29 %, calzado/guantes 12 %. Mantener el centro de masa bajo; RUX se siente rápido y estable, no frágil. Las articulaciones deben soportar flexión profunda de rodilla, zancada larga y giro de hombros.

## 3. Vistas y cámaras

Todas las vistas se generan desde el mismo modelo maestro, con idénticos materiales, proporciones, luces y escala. Cámara ortográfica para las hojas de referencia y para los renders de sprites. No rediseñar accesorios entre vistas.

| Vista | Convención | Uso |
|---|---|---|
| Frontal | Cámara a azimut `0°`; RUX mira al observador; brazos separados `15°` del torso en pose A relajada. | Identidad, expresiones, poderes de frente y validación de simetría/asimetría. |
| Lateral derecha | Cámara a azimut `+90°`; nariz y pecho orientados a la derecha de pantalla. Mostrar lado anatómico derecho y las dos aletas superpuestas sin ocultar la larga. | Vista jugable principal de CAP RUN. |
| Posterior | Cámara a azimut `180°`; RUX mira hacia fuera de cámara. Mostrar talones, espalda, raíz de cola y aletas. | Vista jugable principal de CAP RUSH. |
| Tres cuartos frontal | Cámara a azimut `+45°`; RUX mira hacia el lado derecho de pantalla y ligeramente hacia cámara. | Retrato, selección de personaje y referencia de volumen; no sustituye las vistas jugables. |

Para cada turnaround: figura completa, misma altura de coronilla a suela, cámara nivelada a la mitad del torso, lente ortográfica, pose A neutral, sin perspectiva de gran angular. Entregar una lámina de revisión 2048×2048 con las cuatro vistas separadas por igual; sin rótulos generados, texto, logotipos ni suelo visible. La lámina sirve como referencia y nunca se carga en runtime.

En renders jugables usar cámara ortográfica equivalente a lente de 50 mm, focal y distancia constantes. Lateral derecha: no espejar la imagen para obtener el otro lado, ya que eso invierte la asimetría y el pulso del pecho. CAP RUN se renderiza mirando a la derecha. CAP RUSH se renderiza desde atrás, con el eje del cuerpo alineado a cámara.

## 4. Rostro y expresiones

El visor es grafito casi negro, con borde de material mate. Los ojos se mantienen blancos, con pupila lima pequeña y una luz especular blanca. La pupila puede mirar a los lados y reducirse al concentrarse; no cambiar tamaño, separación ni altura anatómica entre expresiones. La boca es pequeña y sencilla, integrada debajo del visor; evitar dientes detallados.

Expresiones a producir como hoja facial y, cuando sea posible, como una capa de rostro reutilizable:

1. **Neutral confiado:** párpados abiertos, cejas relajadas y sonrisa cerrada leve.
2. **Atención:** cejas algo bajas, pupilas centradas y boca neutra.
3. **Competitivo:** una ceja elevada y sonrisa asimétrica corta.
4. **Esfuerzo:** ojos estrechos, boca abierta pequeña, sin deformar el visor.
5. **Impacto:** ojos abiertos, pupilas contraídas; conservar la forma normal del rostro.
6. **Victoria:** ojos alegres y sonrisa amplia, sin dientes realistas.
7. **Parpadeo:** párpados completos sobre la misma ubicación de ojos, 2–3 cuadros; sin mover el visor.

Preparar expresión neutral, concentración y esfuerzo para la animación. Impacto y victoria pueden ser fotogramas dedicados. No variar la especie o la edad percibida de RUX entre estados.

## 5. Materiales y acabado 3D

- **Traje:** tejido técnico de punto cerrado, negro carbón mate, roughness `0.72–0.82`; paneles de grafito con roughness `0.48–0.60`. Costuras anchas y escasas, visibles a escala de juego.
- **Protecciones:** polímero satinado en rodillas, codos y hombros, roughness `0.35–0.48`; bordes suaves y grosor legible. Sin apariencia de armadura pesada.
- **Visor:** vidrio ahumado con reflejo amplio y controlado, roughness `0.20–0.30`; evitar reflejo espejo que tape ojos o exija fondos pintados.
- **Aletas y cola:** material flexible engomado, acabado satinado; degradado lima limitado a la punta y al borde posterior, nunca toda la pieza luminosa.
- **Guantes:** polímero/tejido blanco cálido, paneles oscuros en palma y nudillos, sin dedos excesivamente finos.
- **Zapatillas:** malla técnica y caucho. Suela blanca de perfil grueso, talón lima y una marca lateral en forma de pulso; cordones reducidos a dos o tres trazos anchos.
- **Emisión:** el lima emite luz solo en ojos, pulso del pecho, acentos de aletas y talón. El bloom es pequeño y no altera el alfa de la silueta.
- **Iluminación:** key suave arriba a la izquierda de cámara, fill frontal neutro y rim tenue frío desde atrás. Sombra de contacto separada; no hornear sombra de suelo, destello ni fondo en el sprite.

El acabado debe sentirse como una figura premium de videojuego con volúmenes suaves, sombreado limpio y silueta gráfica. Evitar poros, microtexturas, ruido, ray scratches finos, reflejos complejos, metal cromado, desenfoque, grano o estilo fotográfico. Preferir detalles pintados amplios que sobrevivan a una salida de 320 px.

## 6. Paleta cromática de producción

Valores sRGB de referencia. Para los renders conservarlos visualmente; se permite iluminación física, pero no desplazar la base a azul, púrpura o amarillo.

| Nombre | Hex | Aplicación |
|---|---|---|
| Void | `#090C0F` | Visor, pupila y huecos de articulación. |
| Carbon | `#171C21` | Masa principal del traje. |
| Graphite | `#303840` | Paneles, rodilleras y costuras anchas. |
| Warm white | `#E9EAE2` | Ojos, guantes y parte superior de la suela. |
| Pulse lime | `#C7F23B` | Iris/pupila, pecho, puntas y talón. |
| Lime shadow | `#7CA91F` | Volumen sombreado de los acentos, nunca sustituto del lima. |
| Signal mint | `#69E7C5` | Segundo nivel de energía: escudo y estela de dash. |
| Impact coral | `#FF715F` | Indicador breve de golpe/daño solamente. |
| Dust umber | `#76523C` | Barro y polvo superpuestos. |

Regla de área aproximada: 62 % negros/grafitos, 20 % blanco cálido, 12 % lima, 4 % menta y 2 % estado/daño. El lima es el acento principal y debe conservar contraste WCAG visual respecto al traje; no usarlo como sombra.

## 7. Pose neutral, acción y animación

La pose neutral de turnaround es una A relajada: pies separados al ancho de cadera, rodillas flexionadas, brazos a 15° del torso, manos visibles, cabeza al frente y cola en curva suave. No usar T-pose, pose de combate ni salto. Las aletas muestran caída natural y asimetría.

| Clip | Cuadros | FPS | Reproducción | Lectura de pose |
|---|---:|---:|---|---|
| `idle` | 4 | 6 | Loop | Respiración corta, balance de cola y aletas; un cuadro incluye blink. |
| `run` | 8 | 12 | Loop | Contacto, compresión, paso, extensión alternada; ciclo sin salto vertical exagerado. |
| `jump` | 5 | 12 | Una vez | Anticipación, despegue, ascenso, ápice, descenso. |
| `fall` | 3 | 10 | Loop corto | Brazos corrigen balance; piernas preparan el aterrizaje. |
| `land` | 3 | 12 | Una vez | Impacto, compresión y retorno a carrera. |
| `slide` | 4 | 12 | Loop corto | Deslizamiento bajo, una zapatilla guía, cabeza y visor despejados. |
| `dash` | 5 | 15 | Una vez | Carga compacta, extensión veloz, estela y recuperación. |
| `hit` | 4 | 12 | Una vez | Anticipación mínima, compresión/recoil, paso de recuperación. |
| `power` | 6 | 12 | Una vez | Pulso del pecho, gesto de activación, retorno; sin tapar el rostro. |
| `victory` | 8 | 12 | Una vez | Aterrizaje seguro, incorporación, puño arriba y sonrisa sostenida. |
| `defeat` | 6 | 10 | Una vez | Pierde impulso, se sienta/cae de lado con cuidado y mira al jugador. |

La hoja facial `blink` puede ser un overlay reutilizable de 3 cuadros a 18 FPS en lugar de duplicar todo el cuerpo. Renders laterales se hacen a la derecha; renders posteriores no cambian de cámara ni de orientación durante un clip. Los cuadros deben preservar volumen y masa, no interpolar la silueta como goma.

## 8. Suciedad y daño por capas

Entregar máscaras transparentes independientes, en la misma celda y con el mismo pivote que el sprite base. No fusionarlas permanentemente con los sprites limpios:

- `dirt_01`: polvo cálido en suela, espinilla y borde inferior del traje.
- `dirt_02`: salpicaduras de barro en una rodilla, cadera baja y lateral de torso.
- `damage_flash`: destello blanco cálido/coral breve, máscara completa del personaje al 20–35 % de opacidad; no dibujar grietas permanentes.
- `impact_marks`: dos o tres marcas anchas y temporales cerca del área golpeada; nunca sobre pupilas o visor.

La suciedad es acumulativa visualmente, no cambia el volumen ni destruye la lectura de color. Cada overlay incluye mapa alfa limpio y puede activarse por separado. El material base debe seguir visible a través de las manchas.

## 9. Efectos de poderes

Exportar VFX como recursos separados del personaje, idealmente en RGBA y con su propio pivote/centro. No pintar monedas, obstáculos, texto ni UI dentro del atlas de RUX.

- **Escudo:** anillo menta translúcido detrás del cuerpo, segmentos amplios; deja rostro y manos despejados.
- **Imán:** dos arcos cortos de puntos lima/menta alrededor de torso y mano extendida; sin cubrir la silueta.
- **Limpieza:** nube breve de gotas claras desde hombros y suelas, dispersión hacia fuera.
- **Reparación:** pulso lima que recorre el símbolo pectoral y una onda radial pequeña.
- **Dash:** estela menta/lima de 3–5 cuadros desde aletas y talones, alargada en el eje de movimiento; desaparece sin flash a pantalla completa.
- **Daño:** flash coral de máximo 2 cuadros y vibración visual del torso; conservar forma, color de ojos y dirección.

Toda emisión debe soportar fondos claros y oscuros, tener centro transparente y no depender de bloom del navegador. Versión base sin VFX permanece utilizable y ligera.

## 10. Consistencia entre perspectivas

Antes de renderizar animación, aprobar una hoja maestra con frontal, lateral derecha, tres cuartos y posterior. Las cuatro comparten altura, anchura de cabeza, posición del visor, distancia de ojos, grosor de suela, raíz de cola y volumen de torso. Las puntas asimétricas permanecen en el mismo lado anatómico en las cuatro vistas.

Reglas de continuidad:

1. La aleta derecha larga nunca cambia de lado anatómico; las vistas no se espejan.
2. El pulso del pecho ocupa el mismo lugar; desde atrás solo aparece el relieve/placa posterior correspondiente, no una copia del símbolo.
3. La cola nace sobre el centro de la pelvis y mide lo mismo en reposo; su curvatura sí cambia por movimiento.
4. El visor conserva anchura, ángulo y nivel respecto a los ojos. No se convierte en gafas separadas.
5. Las zapatillas tienen el mismo volumen y altura de suela. Su talón lima debe ser visible desde atrás.
6. El cuerpo conserva proporción total `4.05 H` erguido y escala aparente constante en todos los clips.
7. Comprobar la silueta en negro, en escala de grises, a 64 px y en fondo crema, gris medio y negro.

## 11. Exportación, pivotes y dimensiones

### Fotogramas fuente

- Un archivo por cuadro, renderizado individualmente desde el modelo aprobado; no generar una cuadrícula para separarla automáticamente.
- `384×384 px`, RGBA PNG, 8 bits por canal, sRGB, alfa recto (straight alpha), fondo completamente transparente.
- El personaje ocupa como máximo `320×340 px` de la celda. Mantener al menos 24 px libres alrededor de la silueta y 8 px adicionales de seguridad para filtrado.
- Sin sombra de suelo ni fondo. El rim light debe quedar dentro del contorno alfa; sin halo semitransparente externo.
- Guardar el master editable y los PNG fuente en `renders/`. El paquete runtime puede ser WebP lossless con alfa solo después de verificar que el pipeline conserva el canal y los bordes.

### Pivote y anclaje

- Celda de 384 px: pivote lógico común `x=192, y=352` (normalizado `0.500, 0.917`) para las vistas jugables.
- `y=352` representa la proyección del punto medio entre ambas suelas en la línea de suelo, no el píxel visible más bajo de cada pose. Saltos, dash, hit y celebración conservan esta coordenada aunque los pies queden en el aire.
- CAP RUN y CAP RUSH usan el mismo pivote normalizado. Cada cuadro se compone respecto al pivote antes de exportarse; no desplazar el cuerpo para centrar su caja visible.
- Para retratos frontales/tres cuartos no jugables, anotar un pivote de retrato separado y no reutilizarlo en el gameplay.
- Incluir un PNG auxiliar de revisión con cruz de pivote y caja de contenido; nunca incluir esa cruz en los recursos runtime.

### Atlas y nombres

Empaquetar los PNG transparentes en páginas fijas `2048×2048 px`, RGBA, 5 columnas × 5 filas de celdas `384×384`, margen exterior transparente de 56 px y canaleta transparente de 4 px entre celdas. Máximo 25 cuadros por página. No escalar ni recortar las celdas al empaquetar. Coordenada de celda: `x=56 + columna×388`, `y=56 + fila×388`; así la última celda termina a 56 px del borde.

Separar por vista y uso para que el juego cargue el lado o la espalda según la modalidad:

```text
rux/
├── README.md
├── PRODUCTION-SPEC.md
├── GENERATOR-PROMPTS.md
├── references/
│   ├── rux_turnaround_v001.png
│   ├── rux_palette_v001.png
│   └── rux_silhouette_v001.png
├── source/
│   └── [archivo maestro aprobado, opcional]
├── renders/
│   ├── side/run/rux_side_run_00.png ... _07.png
│   ├── side/[clip]/rux_side_[clip]_00.png ...
│   ├── rear/run/rux_rear_run_00.png ... _07.png
│   ├── rear/[clip]/rux_rear_[clip]_00.png ...
│   ├── expressions/rux_face_[expression]_00.png
│   ├── overlays/rux_overlay_[layer]_00.png
│   └── vfx/rux_vfx_[power]_00.png
├── atlases/
│   ├── side/rux_side_runner_00.webp
│   ├── side/rux_side_runner_01.webp
│   ├── side/rux_side_emotes_00.webp
│   ├── rear/rux_rear_runner_00.webp
│   ├── rear/rux_rear_runner_01.webp
│   ├── rear/rux_rear_emotes_00.webp
│   └── vfx/rux_vfx_[power]_00.webp
└── metadata/
    ├── rux-atlas.template.json
    └── rux-atlas.json
```

Clips `idle`–`hit` (36 cuadros) ocupan páginas `runner_00` (25 cuadros) y `runner_01` (11 cuadros). `power`, `victory` y `defeat` (20 cuadros) ocupan `emotes_00`. El atlas se ordena exactamente por el orden de clips de la tabla y por índice ascendente. Si los conteos cambian, regenerar páginas/manifiesto; no sobrescribir un atlas aprobado silenciosamente.

Convención de nombres de cuadro: `rux_{view}_{clip}_{index:00}`; vistas `side` y `rear`; índices base cero, dos dígitos. Ejemplo: `rux_side_run_00`. Expresiones: `rux_face_{expression}_{index:00}`. Overlays: `rux_overlay_{layer}_{index:00}`. Poderes: `rux_vfx_{power}_{index:00}`. Los metadatos registran dimensiones, coordenadas de atlas, pivote, FPS, loop y orden de cuadros. Mantener atlas y manifiesto juntos con el mismo `assetVersion`.

### Validación previa a integración

- Verificar alfa, perfil sRGB, dimensiones, márgenes, pivotes y nombres mediante un validador local.
- Reproducir clips sin suavizado temporal a 12/15 FPS y revisar silueta a 64, 128 y 256 px.
- Comparar turnaround y renders en una hoja de diferencias para detectar cambios de escala, asimetría invertida o accesorios que desaparecen.
- Confirmar memoria decoded aproximada por página: `2048×2048×4 ≈ 16 MiB`. Cargar solo las páginas de la vista activa y liberar referencias al cambiar de modalidad; no aumentar la resolución de celda sin medición en el hardware objetivo.
- Validar pérdida WebP con alfa contra PNG; si aparecen halos o ringing, conservar PNG o usar WebP lossless.

## 12. Aprobación artística

Primero revisar turnaround, silueta, ojos, aletas y paleta. Después aprobar una tira corta de `idle`, `run` y `dash` en las dos vistas jugables. Solo entonces producir el resto de cuadros, capas y atlas. No considerar definitivo el diseño ni reemplazar el placeholder del juego hasta obtener la aprobación explícita del propietario.
