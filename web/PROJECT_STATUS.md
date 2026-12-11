# Estado del proyecto CAPVERSE

## Entrega de continuación
- Probador virtual para Urban Cap Classic con un maniquí conceptual, orientaciones de visera, tres poses y carga de diseños locales.
- Carrito persistente. La ruta anterior del Comparador redirige a Catálogo. Supabase Auth, migración de inventario, pedidos y respaldo de diseños. Los pedidos se registran con controles de precio, stock, permisos y reintentos.
- Lookbook y campaña con fecha configurable y cuenta regresiva.
- Pendientes de recursos y puesta en servicio: geometría en Blender, configuración del proyecto Supabase de destino, correo de Auth, existencias reales y fecha de lanzamiento.
- Las notas siguientes recogen la línea base y la evolución anterior a esta entrega.

## Identidad y objetivo
- CAPVERSE — Beyond the Cap.
- Comercio editorial de gorras con estética streetwear premium, personalización 3D y dirección cinematográfica.
- La fase actual no incluye pagos, carrito, Supabase, avatar ni nuevas geometrías.

## Arquitectura resumida
- Next.js App Router, React 19, TypeScript y Tailwind CSS.
- React Three Fiber, Drei y Three.js para el estudio 3D.
- Datos comerciales centralizados en `data/caps.ts`.
- Formato de precios centralizado en `data/catalogo.ts`.
- Custom Lab e IndexedDB en `components/customizer/`.
- Modelo GLB: `public/models/caps/pilot.glb`.

## Tecnologías principales
- Next.js 16.4.6, React 19.3.0, TypeScript 5.
- Three.js 0.181.2, React Three Fiber 9.4.0, Drei 10.7.7.
- Framer Motion 14.14.0.

## Estado y etapas
- Completadas: Etapas 0–6.
- Recuperación Etapa 6: commit `bcb9b1b`.
- Recuperación Etapa 6.1 A: commit `d2c1666`.
- Recuperación Etapa 6.1 B/B.1: commit `076ca72`.
- Etapa 6.1 B completada parcialmente con variantes provisionales clasificadas.
- Etapa 6.1 C implementada en código para revisión.
- Próxima fase: 6.1 D o posterior autorización.

## Funcionalidades preservadas
- Portada cinematográfica, navegación flotante, Coverflow y catálogo.
- Búsqueda, filtros, ordenamiento, favoritos y colecciones.
- Fichas, Estudio 3D, nueve cámaras, rotación, zoom y materiales.
- Textos, iniciales, parches e imágenes en Custom Lab.
- Deshacer, rehacer, IndexedDB, `LabDesign`, PNG y JSON.
- Movimiento reducido y manejo de errores WebGL.

## Rutas existentes
- `/`
- `/catalogo`
- `/colecciones`
- `/favoritos`
- `/producto/[slug]`
- `/personalizar/[slug]`
- `/mis-disenos`

## Archivos importantes
- `data/caps.ts`
- `data/catalogo.ts`
- `components/SiteNavigation.tsx`
- `components/customizer/`
- `components/studio/`
- `app/globals.css`
- `scripts/PILOT.md`
- `scripts/CUSTOM-LAB.md`

## Commits de recuperación
- `008e449`: identidad visual.
- `9924b79`: introducción cinematográfica.
- `801e2e3`: Coverflow.
- `e4ba108`: catálogo editorial.
- `1ff5061`: Estudio 3D.
- `bcb9b1b`: recuperación Etapa 6, Custom Lab y Mis diseños.
- `d2c1666`: recuperación Etapa 6.1 A.
- `076ca72`: preparación de recursos y arquitectura de variantes.

## Problemas pendientes fuera de 6.1 A
- Imágenes reales y variantes visuales.
- Mezcla visual entre estilos 3D y bocetos SVG.
- Rediseño cinematográfico y movimiento de secciones.
- Visera, corona y apariencia de materiales 3D.
- Miniaturas de diseños guardados.
- Avatar y probador virtual.
- Carrito, Supabase y pagos.

## Validación y limitaciones
- Base: `npx tsc --noEmit`, ESLint y build productivo superados antes de la recuperación.
- Etapa 6.1 A: `npx tsc --noEmit`, ESLint y build productivo superados.
- Validación correctiva: TypeScript, ESLint y build superados después de las correcciones dirigidas.
- Los seis precios fueron comprobados en el código y en el catálogo renderizado.
- Ordenamiento numérico conservado en `readCatalogQuery`.
- Navegación probada por presencia de Catálogo, Colecciones, Favoritos, Custom Lab y Mis diseños.
- Mis diseños comprobado con enlaces a nuevo diseño, volver al Custom Lab y explorar catálogo.
- En navegador real: el GLB fue cargado, el panel 3D mostró controles y WebGL2/WebGL estuvieron disponibles.
- Prueba real: se creó un diseño de prueba, se recuperó al editar, se cambió su corona y visera, se creó un segundo diseño y ambos persistieron tras recargar; después se eliminaron mediante la UI.
- IndexedDB conserva el identificador al editar y genera UUID nuevo al crear.
- Rutas incompatibles muestran interfaz Next.js 404, pero en desarrollo y producción siguen respondiendo HTTP 200 por streaming dinámico de Next.js 16 Cache Components.
- Pendiente estructural: cambiar el mecanismo de streaming o middleware para asignar HTTP 404 real sin afectar páginas válidas.
- Prueba visual manual pendiente en 1440, 1024, 768, 390 y 320 px.
- No se modifica la geometría GLB ni el generador Python.
- Estado Git al finalizar: cambios de 6.1 A y correcciones pendientes de revisión; no se creó el commit final de esta fase.

## Cambios de la etapa 6.1 A
- Idioma principal configurado como `es-CO`.
- Precios oficiales establecidos como números en `data/caps.ts`.
- Formato monetario COP centralizado con `Intl.NumberFormat`.
- Custom Lab y Mis diseños agregados a la navegación flotante.
- Mis diseños incluye acciones para volver al Lab, crear diseño y explorar el catálogo.
- Contraste del estado activo y ajuste móvil de navegación implementados.
- Corregidos límites de Suspense para `params` en personalización y ficha de producto.
- Añadido `data-scroll-behavior="smooth"` para evitar el aviso de Next.js.

## Cambios de la etapa 6.1 B
- Los seis recursos principales siguen reutilizando WebP editoriales locales.
- Los SVG geométricos dejaron de usarse en superficies públicas.
- Se añadió `ProductVariant` con identificador, nombre, hexadecimal, imagen, disponibilidad y configuración 3D.
- Urban Cap Classic conserva variantes 3D mediante el GLB existente.
- Las cinco gorras restantes tienen variantes estáticas generadas desde sus recursos editoriales existentes.
- La ficha elimina el control público de «Boceto original».
- Las variantes muestran visualmente una imagen distinta y mantienen su nombre activo.
- La tarjeta indica cuándo un producto dispone de Estudio 3D.

## Recursos y procedencia visual
- Las seis imágenes principales son recursos WebP locales preexistentes en `public/editorial/coverflow/`.
- Las doce imágenes alternativas son PNG generados localmente a partir de esas imágenes editoriales.
- No se descargaron imágenes externas ni se verificaron licencias de terceros.
- Los archivos SVG históricos permanecen en `public/svgs/` pero ya no tienen referencias públicas.
- Las variantes de los cinco productos sin GLB son representaciones estilizadas locales, no fotografías certificadas ni máscaras técnicas de fabricación.

## Pruebas reales de la etapa 6.1 B
- TypeScript, ESLint y build superados.
- Las seis fichas mostraron tres variantes y cambiaron la URL de imagen al seleccionar una alternativa.
- Urban Cap Classic transfirió `#aab5ba` al enlace de Custom Lab y mostró el canvas 3D.
- El Custom Lab recibió la variante inicial `#aab5ba`.
- Capturas realizadas en 1440, 1024, 768, 390 y 320 px.
- Capturas de las seis fichas individuales guardadas en la carpeta temporal de la sesión.
- Pendiente: validar las tres variantes de cada producto con inspección visual humana y contrastes WCAG medidos.

## Etapa 6.1 B.1
- Las variantes PNG actuales se clasifican como `estado: "provisional"`.
- Ya no se presentan como imágenes comerciales definitivas.
- El contrato conserva `vistas` opcionales para frontal, lateral, posterior y detalle.
- No se crean referencias a vistas inexistentes.
- Las imágenes originales continúan disponibles mientras llegan recursos definitivos.

## Recursos originales observados
| Producto | Slug | ID | Archivo | Dimensiones | Peso | Relación |
|---|---|---|---|---:|---:|---:|
| Urban Cap Classic | `urban-cap-classic` | `urban-001` | `public/editorial/coverflow/urban-001.webp` | 781 × 720 px | 170.502 KB | 1.085 |
| Luxury Mesh Pro | `luxury-mesh-pro` | `urban-002` | `public/editorial/coverflow/urban-002.webp` | 870 × 720 px | 160.202 KB | 1.208 |
| Midnight Shadow | `midnight-shadow` | `urban-003` | `public/editorial/coverflow/urban-003.webp` | 1071 × 720 px | 178.244 KB | 1.488 |
| Gold Label Premium | `gold-label-premium` | `urban-004` | `public/editorial/coverflow/urban-004.webp` | 917 × 720 px | 163.202 KB | 1.274 |
| Street Weaver | `street-weaver` | `urban-005` | `public/editorial/coverflow/urban-005.webp` | 822 × 720 px | 199.576 KB | 1.142 |
| Obsidian Elite | `obsidian-elite` | `urban-006` | `public/editorial/coverflow/urban-006.webp` | 739 × 720 px | 120.648 KB | 1.026 |

Observación visual:
- Los seis recursos muestran la gorra completa de frente sobre fondo azul oscuro sólido.
- Los bordes, costuras y bordados son visibles con iluminación editorial.
- No se observa transparencia en los archivos de portada.
- Correspondencia de datos: cada archivo coincide con su nombre comercial e ID existentes.

## Convención preparada para recursos definitivos
`public/editorial/products/[slug]/[variant-id]/front.webp`

Vistas adicionales opcionales:
- `side.webp`
- `back.webp`
- `detail.webp`

Especificación recomendada:
- Resolución: 1200 × 1200 px o superior para frontal y detalle.
- Formato: WebP.
- Fondo transparente preferido; alternativa sólida homogénea solo si se entrega toda la serie igual.
- Encuadre centrado, gorra completa, margen interno mínimo de 8 %.
- Orientación: frente recto, una vista lateral por lado y posterior solo si existe correspondencia real.
- Peso objetivo: máximo 350 KB por vista.
- Nombre de archivos en minúsculas, con guiones y IDs existentes.
- Mantener proporción 1:1 en recursos futuros para evitar saltos de contenido.

## Pruebas pendientes completadas en 6.1 B.1
- Coverflow: avanza y muestra `Luxury Mesh Pro, 2 de 6`.
- Colecciones: dos colecciones y enlaces de filtro válidos.
- Favoritos: alta y estado vacío probados sin persistir datos adicionales.
- Búsqueda: `Midnight` devuelve Midnight Shadow.
- Filtro: Negro profundo devuelve cuatro resultados.
- Orden descendente: Obsidian Elite, Gold Label Premium, Street Weaver, Midnight Shadow, Luxury Mesh Pro y Urban Cap Classic.
- Navegación entre fichas comprobada.
- Se verificó que no existen imágenes rotas en las superficies probadas.
- Diseños anteriores conservan compatibilidad mediante el contrato `LabDesign`; no se alteró IndexedDB.

## Etapa 6.1 C
- Se amplió «Carácter en cada costura» con capas de textura, construcción e identidad vinculadas al scroll.
- Se añadió una campaña «La ciudad es tu pasarela» con producto flotante, anillos orbitales y profundidad.
- La galería horizontal usa revelación escalonada.
- Se incorporó una señal de movimiento reducido compatible con SSR.
- Se añadieron márgenes de scroll para secciones principales.
- Capturas reales disponibles en la carpeta temporal de sesión bajo nombres `6-1c-*`.
- TypeScript, ESLint y build superados después de corregir el componente SSR.
- Movimiento reducido probado con Playwright y sin contenido bloqueado.
- Superficie móvil probada a 390 px sin desplazamiento horizontal accidental.
- Pendiente revisión visual humana de los momentos de costuras y posible ajuste fino de la superposición del Coverflow con la navegación sticky.
- No se modificaron GLB, Python, precios, IndexedDB ni variantes comerciales definitivas.

## Continuidad
1. Trabajar únicamente dentro de `catalogo/`.
2. Preservar cambios pendientes y no ejecutar reset, clean, push ni descartes.
3. Leer `AGENTS.md` y `LESSONS.md`.
4. Aplicar únicamente la fase 6.1 autorizada.
5. Ejecutar `npx tsc --noEmit`, `npm run lint` y `npm run build`.

## Cierre de la fase 6.1
- Las miniaturas nuevas usan una vista general de la gorra, con encuadre uniforme. La captura PNG conserva la vista elegida.
- Mis diseños identifica las entradas sin captura y muestra la imagen base del producto como referencia.
- El editor espera a que IndexedDB resuelva el diseño solicitado antes de mostrar sus controles.
- Las rutas de fichas y personalización aceptan únicamente los slugs de sus listas estáticas. Se desactivó Cache Components y el prefetch parcial para evitar el HTTP 200 de rutas inválidas.
- El modelo conceptual sigue siendo el GLB piloto. La mejora de geometría para Blender y los recursos comerciales definitivos quedan pendientes.
- Verificación de esta entrega: ESLint, TypeScript y compilación de producción aprobados.
- Chromium: rutas, búsqueda, visor 3D, colores, deshacer y rehacer, PNG, JSON, miniaturas y persistencia tras recarga. Sin WebGL 2 se comprobó la imagen alternativa y el guardado local.
- Comprobado que no hay desbordamiento horizontal a 1440, 1024, 768, 390 y 320 px en las rutas principales. axe-core no detectó infracciones en las cinco pantallas auditadas con las reglas WCAG 2.0 y 2.1 A/AA seleccionadas.
- Verificado HTTP 404 en desarrollo y producción para slugs inexistentes y personalización de modelos incompatibles.

## Validación de integración de la plataforma
- Fecha: 2026-12-11. Rama `integration/capverse-platform` (base `ed1aafe`).
- Entorno aislado: Supabase local con las seis migraciones de `web/supabase/migrations/`; `web/supabase/tests/backend-contract.sql` aprobado.
- Catálogo remoto (solo lectura): 6 productos, 18 variantes, precios entre 30.000 y 110.000 COP. Las 18 variantes tienen stock 0 y `disponible: false`. Auth mantiene registro y recuperación con confirmación de correo; pedidos e inventario anónimos responden 401.
- Contrato REST local (`web/supabase/tests/local-integration.mjs`): 33/33. Cubre registro y confirmación por Mailpit, login, logout, refresco, recuperación, redirect no autorizado, deep link `capverse://cuenta`, CORS, token manipulado, RLS de perfil, preferencias, diseños y pedidos, combinación concurrente de preferencias, revisiones de diseños, catálogo y precios, bloqueo de agotados, cotización manipulada, cantidades inválidas, reserva con snapshot, idempotencia y reintentos concurrentes, última unidad entre dos cuentas, historial aislado y carrito conservado tras un fallo.
- Navegador real (Chrome headless contra el stack local, sin editar `.env`): 12/12. Registro y confirmación, login, perfil persistido tras recarga, alta en carrito, pedido real, carrito descontado, historial con importe y snapshot verificado en PostgreSQL (1 pedido, 30.000 COP, stock 8→7), sin excepciones ni solicitudes fallidas.
- Móvil (entrega anterior): 50/50 (`test:commerce` 22 más las suites existentes 28), TypeScript y ESLint limpios.
- Observaciones de contrato no bloqueantes: PostgREST responde HTTP 500 para los SQLSTATE personalizados `P0002` y `40001`; web y móvil clasifican por `error.code`, así que la interfaz reacciona correctamente. Un `id` o `updated` inválido en diseños se rechaza con `22P02` o `22007` en lugar de `22023`.
- Limitación conocida: el respaldo de favoritos y carrito combina cantidades con máximo y no puede reducirlas. Tras comprar, el carrito local sí se descuenta, pero una restauración en otro dispositivo puede recuperar la cantidad anterior; es el comportamiento deliberado del merge para no perder ediciones concurrentes.
- Bloqueos humanos: el checkout remoto no puede completarse porque las 18 variantes tienen stock 0 y modificar el inventario de producción no está autorizado; la confirmación y recuperación remotas requieren el buzón del propietario y acceso al panel para verificar redirects; la validación Android requiere SDK, emulador o un development build; los pagos reales están fuera de alcance.
- Reproducción local: `web/supabase/tests/README.md`.
