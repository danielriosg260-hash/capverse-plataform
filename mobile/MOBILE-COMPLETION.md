# CAPVERSE Mobile — cierre de fase 1

Fecha de cierre: **3 de diciembre de 2026**

Rama: `feat/mobile-foundation`
Aplicación: `mobile/` (la web, `main`, Vercel y la base de datos no se modificaron)

## Resultado

La fase 1 deja una app Expo nativa, navegable y visualmente terminada para las rutas solicitadas. La experiencia se apoya en la identidad de la web: negro `#050505`, lima `#DBF88A`, Archivo Black, Space Grotesk, recortes de gorra con transparencia y textos editoriales en español.

Se implementaron:

- Bienvenida cinematográfica con seis gorras en cinta, polvo, progreso, omisión y repetición.
- Inicio con hero parallax, marquee, rail de colección, manifiesto arrastrable, editorial y teaser de CAP DASH.
- Barra inferior animada de cinco pestañas y menú complementario en hoja arrastrable.
- Catálogo con búsqueda, siluetas, orden, favoritos y ficha de producto con variantes.
- Custom Lab con gestos de giro/pinch, seis acabados, bordado, cuatro hilos, parche y guardado/edición.
- Mis diseños con editar, duplicar, compartir, eliminar con confirmación y estado vacío.
- Probador 2D con maniquí, raíl de siluetas, diseños aplicables, pan, pinch y doble toque.
- Carrito local con cantidades, subtotal, vaciado y aviso explícito de fase 2.
- Editorial con parallax, galería de seis siluetas, detalle de costura y CTA al Lab.
- Cuenta Supabase con login, registro, recuperación, cierre de sesión y modo local sin credenciales.
- Vista previa de CAP DASH y 404 de marca.
- Tokens de tema, componentes reutilizables, háptica protegida, movimiento reducido y etiquetas de accesibilidad.

## Validaciones ejecutadas

Todas se corrieron dentro de `mobile/` sobre el árbol final documentado.

| Comando / prueba | Resultado real |
| --- | --- |
| `npx tsc --noEmit` | Sin salida; 0 errores |
| `npx expo lint` | Sin salida; 0 errores y 0 advertencias |
| `npx expo-doctor` | `20/20 checks passed. No issues detected!` |
| `npx expo export --platform android --output-dir dist-android-check` | `Android Bundled 17793ms`; 1.859 módulos; bundle Hermes de 5,2 MB; 59 activos |
| `npx expo export --platform web --output-dir dist-web-check` | `Web Bundled 24108ms`; 1.567 módulos; 18 bundles web |
| Export web en Chrome headless | 13 rutas cargadas con viewport móvil 390 × 844, sin excepciones ni errores de consola |
| Interacciones automatizadas | Favorito persistido (`urban-001`), variante Carbón agregada (`urban-carbon`), bolsa con 1 pieza y total `COP 30.000`, diseño Oliva + “CV” guardado, listado de Mis diseños, menú y filtro Corona alta |
| `git status` de la raíz | Sólo cambios nuevos dentro de `mobile/`; `web/` intacto |

Rutas comprobadas en el navegador: `/`, `/catalogo`, `/lab`, `/favoritos`, `/cuenta`, `/producto/urban-cap-classic`, `/personalizar/urban-cap-classic`, `/carrito`, `/mis-disenos`, `/probador`, `/editorial`, `/cap-dash` y una ruta inexistente para el 404.

La evidencia visual está en `docs/screenshots/` (inicio, catálogo, Custom Lab, probador y editorial). Las capturas se generaron desde el export de producción, no desde maquetas.

## Decisiones técnicas

- **Expo SDK 58.1.1 / React Native 0.88.1 / React 19.3.0.** Versiones resueltas con `expo install` para mantener compatibilidad con Expo Go y el runtime nativo.
- **Expo Router con raíz en `src/app/`.** Las rutas se registran explícitamente en `src/app/_layout.tsx`; la barra personalizada usa `expo-router/js-tabs` y `navigateToTab`.
- **Catálogo remoto opcional.** La RPC pública `capverse_catalogue` se valida contra el contrato local de seis productos y dieciocho variantes. Cualquier fallo cae al catálogo incluido sin bloquear la app. El stock remoto condiciona la compra; el catálogo local permite probar el flujo de fase 1.
- **Imágenes empaquetadas.** Los seis recortes WebP, `hero.jpg` y `stitch-detail.webp` se copiaron desde los activos editoriales de la web. Los íconos, splash y favicon se generaron a partir del arte de gorra existente.
- **Persistencia local.** Zustand + AsyncStorage para carrito, favoritos, diseños y preferencias, con sanitización al rehidratar. La sesión Supabase usa SecureStore fragmentado; en web usa `localStorage`.
- **Sin escrituras de base de datos.** No hay perfiles, pedidos, diseños remotos ni reservas de stock en esta fase. `service_role` no se usa.
- **CAP DASH sólo como concepto.** La pantalla comunica la visión y la hoja de ruta, pero no contiene mecánicas de juego.
- **Accesibilidad y rendimiento.** Se respeta `prefers-reduced-motion`, se usan etiquetas/roles en español, áreas táctiles amplias y se evitó cargar el motor 3D de la web.

## Correcciones relevantes durante la validación

- Se corrigieron las rutas de importación de los WebP (`../../../assets/images/...`) que Metro resolvía desde `src/features/catalogue`.
- Se reemplazó `StyleSheet.absoluteFillObject`, eliminado en los tipos de RN 0.88, por `StyleSheet.absoluteFill`.
- Se ajustó `contentPosition` de `expo-image` a valores tipados (`center`) en lugar de cadenas porcentuales.
- Se limpiaron propiedades de `app.json` rechazadas por el esquema de SDK 58 (`newArchEnabled`, `edgeToEdgeEnabled`, `splash` de nivel superior); el splash quedó en el plugin `expo-splash-screen`.
- Se corrigió la limpieza del temporizador interno de `ToastHost`.
- Se conectó el rail de Inicio al catálogo del provider para que el inventario remoto también lo alimente.
- Se corrigió la ruta contractual `imagen` de cada variante para que coincida con los activos editoriales de la web, incluidos los PNG provisionales.
- Se ajustó el tipado de `FloatingCap`, `TabBar` y los assets locales para RN 0.88 / Expo Router 58.

## Pendientes conscientes

- **Prueba física en Expo Go.** No se ejecutó desde este entorno. El guion está en `README.md`; se recomienda validar háptica, gestos y safe areas en un iPhone y un Android reales.
- **Supabase real.** El flujo de autenticación no se probó contra un proyecto con credenciales porque no se usaron secretos. Falta verificar correo, recuperación y RLS con las variables públicas configuradas.
- **Checkout y pedidos.** Permanecen en fase 2, junto con la reserva transaccional de stock.
- **Sincronización de diseños/favoritos.** Permanecen locales por decisión de alcance.
- **CAP DASH.** Solo existe la portada y la hoja de ruta.
- **Dependencias.** `npm install` reportó 3 vulnerabilidades moderadas; no se aplicó una corrección forzada para no alterar versiones compatibles con Expo 58.
- **Firma y tiendas.** No se generaron builds EAS, credenciales de firma ni metadatos de App Store/Play Store.

## Fase 2.1 — catálogo e inventario móvil

- La app consulta `capverse_catalogue` en el mismo proyecto Supabase usando únicamente la URL y publishable key públicas existentes.
- La respuesta se valida contra los seis productos y dieciocho SKU; precios, colores, nombres y stock provienen del RPC. Los nombres que coinciden exactamente con las semillas se reparan si llegan con codificación histórica incorrecta.
- Las imágenes comerciales por variante permanecen empaquetadas desde los activos editoriales existentes; cambiar el swatch actualiza la imagen de la ficha.
- El catálogo incluido y sus imágenes permiten navegar sin conexión, pero no habilitan añadir a la bolsa. Se exige inventario remoto confirmado, `disponible === true` y stock entero suficiente.
- La pantalla comunica desconexión, error de servicio/contrato y configuración ausente, y ofrece reintento además de pull-to-refresh.
- En la consulta real usada para validar esta fase, el RPC devolvió 6 productos y 18 variantes; las 18 tenían stock 0 y `disponible: false`, por lo que todas permanecen no comprables. No se alteró el inventario.
- Checkout, creación de pedidos y reserva de stock siguen pendientes y no forman parte de esta fase.

## Continuidad para fase 2

1. Configurar variables públicas y probar el flujo completo de Supabase Auth en dispositivo.
2. Definir el esquema de sincronización de diseños y favoritos con resolución de conflictos.
3. Implementar checkout con cotización, reserva de stock y creación de pedido en una transacción del servidor.
4. Evaluar el probador 3D nativo reutilizando el `CapModel` de la web.
5. Diseñar la jugabilidad de CAP DASH y sus recompensas antes de conectar la economía de la colección.
6. Generar un development build/EAS para verificar deep links, splash nativo y firma.
