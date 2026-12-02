# Piloto Urban Cap Classic

Modelo conceptual original de CAPVERSE, generado sin mallas, fuentes ni texturas de terceros. Python 3.12 y su biblioteca estándar bastan para reproducirlo con `python scripts/generate_cap.py`. El script escribe `public/models/caps/pilot.glb`.

## Convenciones

| Aspecto | Convención glTF y Three.js |
|---|---|
| Unidades | Metros, con escala de escena 1. |
| Ejes | Y arriba, Z frontal hacia la visera y X transversal. |
| Origen | Plano aproximado de apoyo de la corona. El nodo vacío `avatar_anchor` centra el ajuste en `[0, 0, -0.014]`. |
| Uso hacia atrás | Girar 180° sobre Y alrededor del anclaje. La posición final se calibra sobre la cabeza del avatar cuando exista. |
| Geometría | Seis paneles, visera con dos caras y canto, botón, correa, hebilla, banda interior, costuras, ojales y chevrón bordado. |
| Materiales editables | `mat_crown`, `mat_brim`, `mat_button`, `mat_strap` y `mat_stitching`. Herrajes, bordado y banda mantienen materiales independientes. |
| UV | La U de corona recorre el perímetro y sitúa el frente en U 0.5. V va de la parte superior al borde inferior. La visera tiene U de izquierda a derecha y V desde la unión al canto frontal. |
| Textura | Mapa normal de sarga de 128 × 128 incrustado. Los colores son valores PBR conceptuales. |

Para editar en Blender, usar **File → Import → glTF 2.0** y conservar nombres de piezas y materiales. Blender usa Z arriba en su escena. Su importador y exportador convierten los ejes de glTF. Comprobar orientación, UV, escala y anclaje tras reexportar. El piloto tiene una superficie de tela conceptual y un anclaje de referencia, sin una prueba de ajuste físico sobre un avatar.

## Presupuesto del piloto

El GLB ocupa 647 452 bytes e incluye 14 mallas, 22 980 triángulos y 8 materiales. Las dimensiones aproximadas son 21,6 × 15,4 × 29,8 cm (ancho × alto × fondo). Mantener la siguiente revisión del piloto por debajo de 700 KiB y 25 000 triángulos permite comparar futuras versiones con este recurso medido. El visor limita el DPR a 1,5 y usa un solo mapa de sombras de 1024 × 1024. El GLB se solicita al abrir el Studio y la escena estática dibuja bajo demanda.

La distancia mínima de cámara es 0,315 m. El punto de encuadre más alejado de la malla queda a 0,2822 m del vértice más distante; se reserva espacio para el plano cercano de 0,025 m.
