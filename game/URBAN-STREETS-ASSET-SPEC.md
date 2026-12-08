# Urban Streets — contrato de recursos visuales

**Estado:** especificación de producción; no contiene arte final.  
**Destino:** `game/public/assets/worlds/urban-streets/`, con manifiesto local y variantes precalculadas.  
**Principio:** producir imágenes originales aprobadas, cargarlas como texturas y reutilizar objetos. No descargar arte con licencia no confirmada ni reconstruir fondos complejos en cada frame.

## Reglas comunes de entrega

- PNG RGBA sRGB para sprites y elementos con transparencia; WebP lossless con alfa solo tras comprobar bordes; WebP/JPEG de calidad alta para fondos sin alfa. No usar GIF.
- Las dimensiones de la tabla son tamaños fuente de referencia. El arte debe entregar las variantes solicitadas, no pedir al runtime reescalado >1.25×.
- Alpha limpio, sin fondo pintado, halos negros o sombras de suelo en sprites. Sombras dinámicas se separan como capa si afectan colisión/perspectiva.
- Texturas tileables deben coincidir en los bordes izquierdo/derecho y declarar su escala física de repetición. No hornear texto, logotipos o marcas comerciales.
- Sprites animados mantienen pivote idéntico entre cuadros. Objetos situados en el mundo usan pivote indicado y escala según distancia; los fondos usan origen superior izquierdo.
- Entregar PNG de revisión con caja y pivote marcados aparte, licencia/autorización, variante clara/oscura y contacto del autor.

## Contrato por recurso

| Nombre lógico / archivos sugeridos | Formato y tamaño fuente | Alfa | Perspectiva y pivote | Repetición y variantes | Uso y presupuesto |
|---|---|---|---|---|---|
| `sky-dusk.webp` | WebP/JPEG 4096×1536 | No | Cielo panorámico, horizonte a 68 % de alto; origen arriba-izquierda | Repetible horizontal solo en transición de loop; 2 variantes de clima | Fondo lejano estático; una textura ≤8 MiB decodificada cuando se reduce al perfil. |
| `sky-clouds-00..03.png` | PNG 2048×512 | Sí | Nubes suaves en plano ortográfico; origen superior izquierdo | Tile horizontal; 4 variantes | Parallax muy lento, baja opacidad; una capa visible a la vez. |
| `skyline-distant-00..03.png` | PNG 3072×1024 | Sí | Edificios lejanos sobre línea base común en y=820; origen abajo-izquierda | Seamless horizontal; 4 segmentos | Parallax lento; consolidar en un único sprite ancho por variante. |
| `skyline-mid-00..03.png` | PNG 3072×1024 | Sí | Bloques intermedios, base y=900 | Seamless horizontal; 4 segmentos | Parallax medio; evitar ventanas individuales animadas. |
| `skyline-near-00..03.png` | PNG 3072×1280 | Sí | Tejados y marquesinas, base y=1100 | Seamless horizontal; 4 segmentos | Parallax cercano; atlas de edificios, 1–2 sprites simultáneos. |
| `facade-market-00..05.png` | PNG 1024×1536 cada módulo | Sí | Fachada frontal ortográfica; pivote inferior-centro `(512,1536)` | Módulos de 6 m de ancho; 6 variantes | Terrazas/mercados; no superponer piezas a menos que las capas lo indiquen. |
| `facade-neon-00..05.png` | PNG 1024×1536 | Sí | Igual a fachadas de mercado | Reutilización modular; 6 paletas/señales | Transiciones de sector; luces horneadas estáticas, no glow de pantalla completa. |
| `graffiti-00..11.png` | PNG 768×512 | Sí | Calcomanía frontal, plano sin perspectiva; pivote centro | No repetir junto a sí misma; 12 diseños | Fachadas y muros; detalles deben leerse a 64 px, sin texto ilegible generado. |
| `streetlamp-00..03.png` | PNG 512×1280 | Sí | Vista lateral ortográfica; pivote en base `(256,1240)` | Colocar con separación ≥320 px; 4 variantes | Decoración cercana; una farola visible principal; halo de luz independiente opcional. |
| `street-sign-00..05.png` | PNG 512×384 | Sí | Frente ortográfico; pivote colgante `(256,32)` | No tilear; 6 siluetas | Referencia de sector/obstáculo suspendido; sin texto legible obligatorio. |
| `road-side-tile.png` | PNG 2048×512 | No o alfa completo | Vista lateral con fuga reducida; borde inferior es superficie de carrera | Tile horizontal obligatorio | Pavimento CAP RUN; seam revisado; usar TileSprite con velocidad por distancia. |
| `road-rush-tile.png` | PNG 2048×2048 | Alfa en arcén opcional | Textura de superficie superior; punto de fuga al centro del borde superior | Tile vertical por distancia; 2 variantes | Piso CAP RUSH; carriles los compone la escena con geometría simple y estática. |
| `sidewalk-tile.png` | PNG 1024×384 | Sí | Perfil lateral; cara de acera en tercio inferior | Tile horizontal obligatorio | Bordillo acentuado y módulos; sustituye franjas repetitivas dibujadas. |
| `platform-short-00..03.png` | PNG 1024×512 | Sí | Vista lateral, borde de apoyo nivelado; pivote `(512,448)` | No tilear; 4 materiales | Plataformas de tejado/pasarela; escala según profundidad/zoom, colisión por datos del nivel. |
| `platform-wide-00..02.png` | PNG 1536×512 | Sí | Vista lateral; pivote `(768,448)` | No tilear; 3 variantes | Saltos largos y terrazas; dimensiones no definen por sí solas la colisión. |
| `ramp-00..03.png` | PNG 1024×512 | Sí | Vista lateral; punto de contacto inicial `(64,448)` y final `(960,240)` | No tilear; 4 variantes | Rampas; indicar desnivel y longitud en el manifiesto de nivel. |
| `gap-edge.png` | PNG 1024×256 | Sí | Vista lateral; pivote en borde inicial `(0,0)` | No tilear | Terminación de plataformas y abismo; relleno del fondo va en una capa debajo. |
| `vehicle-bus-00..03.png` | PNG 1536×768 | Sí | Tres cuartos lateral, ruedas apoyadas; pivote medio entre ruedas `(768,700)` | 4 carrocerías/luces | Vehículos CAP RUN/RUSH; sprite estático reutilizable, animación de ruedas opcional separada. |
| `vehicle-van-00..03.png` | PNG 1024×640 | Sí | Lateral/trasera coherente con modalidad; pivote de suelo `(512,592)` | 4 variantes | Obstáculo/escenografía; hitbox en datos, no derivada del alfa. |
| `container-00..03.png` | PNG 768×768 | Sí | Tres cuartos fijo; pivote base-centro `(384,730)` | 4 colores/texturas | Obstáculo de mercado/obra; silhouette clara, evitar apilar variantes no validadas. |
| `cone-00..03.png` | PNG 384×512 | Sí | Vista lateral 3/4; pivote de suelo `(192,488)` | 4 diseños | Obstáculo bajo; un atlas comparte las 4 variantes. |
| `barrier-00..03.png` | PNG 1024×512 | Sí | Tres cuartos frontal; pivote medio del apoyo `(512,488)` | 4 variantes | Barrera de CAP RUN/RUSH; franjas anchas, alfa limpio, hitbox independiente. |
| `mud-patch-00..03.png` | PNG 1024×384 | Sí | Vista desde arriba; pivote centro `(512,192)` | No repetir en patrón obvio; 4 siluetas | Peligro/deslizamiento; shader no requerido, combinación por atlas. |
| `water-puddle-00..03.png` | PNG 1024×384 | Sí | Vista desde arriba, reflejo pintado | No tilear; 4 tamaños | Agua/splash; reflejo estático y baja opacidad, ripple opcional en sprites 3 cuadros. |
| `paint-spill-00..03.png` | PNG 1024×384 | Sí | Vista desde arriba, gota irregular | No tilear; 4 siluetas | Pintura/suciedad; paleta local sin degradado complejo. |
| `oil-spill-00..03.png` | PNG 1024×384 | Sí | Vista desde arriba; brillo ancho controlado | No tilear; 4 siluetas | Riesgo de resbalón; reflejos horneados y sin postproceso. |
| `coin-00..07.png` | PNG 256×256 por cuadro o atlas 1024×512 | Sí | Frente 3/4; pivote centro `(128,128)` | 8 cuadros de giro, loop 12 FPS | Pickup; animación barata de sprites, un solo atlas y reutilización de imágenes. |
| `power-shield/magnet/clean/repair.png` | PNG 256×256 cada icono | Sí | Frente; pivote centro `(128,128)` | No tilear; 4 diseños | Pickup e inventario; variantes pulsantes opcionales como overlay separado. |
| `coin-trail-00..03.png` | PNG 256×256 por cuadro | Sí | Centro; pivote `(128,128)` | Repetición vertical de secuencia de monedas, no del arte | Rastro coleccionable; glow no supera borde de celda, mantener contraste de gameplay. |

## Sectores de Urban Streets

| Rango | Nombre | Suelo y geometría principal | Decoración dominante |
|---:|---|---|---|
| 0–95 m | Mercado de noche | Acera, rampas bajas y toldos | Fachadas de mercado, letreros, cajas y monedas en curva. |
| 95–190 m | Tejados escalonados | Plataformas cortas a dos alturas y un salto de gap ancho | Silueta media de edificios, ventiladores, antenas. |
| 190–285 m | Galería de neón | Pasillo estrecho con rampas/techo bajo | Graffiti, farolas, señal suspendida. |
| 285–380 m | Terminal de buses | Plataforma amplia con vehículos estacionados | Bus lateral, barreras, contenedores de parada. |
| 380–475 m | Canal elevado | Saltos entre terrazas y puente angosto | Agua abajo, edificios lejanos, reflejos cálidos. |
| 475–570 m | Calle de toldos | Tramos bajos con zona de slide y plataforma elevada | Tendedero/toldos, carteles, fachadas densas. |
| 570–665 m | Obras del distrito | Rampas, huecos y barreras en patrones alternados | Conos, vallas, barro/agua/pintura. |
| 665–750 m | Último tejado | Ascenso por plataformas y aceleración señalizada | Línea de monedas al horizonte, entrada al bus/portal de CAP RUSH. |

Los rangos definen cambios legibles de arte y recorrido; la física de cada plataforma, hueco y obstáculo se declara en el nivel jugable, no en estos PNGs. No colocar dos segmentos de colisión incompatibles en el mismo tiempo de reacción.

## Límites de carga y memoria

- Preparar atlas separados por capa y modalidad. Como referencia, una textura 2048² RGBA decodificada ocupa 16 MiB; no cargar todos los fondos de todos los sectores simultáneamente.
- Usar 1 textura de cielo, hasta 3 planos urbanos, 1 textura de superficie y un atlas de objetos por escena activa. Mantener plataformas visibles en pool acotado.
- Variantes de color deben ser archivos atlas explícitos si requieren alfa/material distinto; no generar filtros Canvas por frame.
- Conservar copia fuente sin compresión con pérdida. En la build distribuir solo las páginas necesarias, locales y sin CDN.
