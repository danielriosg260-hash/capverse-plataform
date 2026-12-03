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

1. Completar la prueba real de Auth con correo propio en development build/APK y Redirect URL autorizada.
2. Definir el esquema de sincronización de diseños y favoritos con resolución de conflictos.
3. Implementar checkout con cotización, reserva de stock y creación de pedido en una transacción del servidor.
4. Evaluar el probador 3D nativo reutilizando el `CapModel` de la web.
5. Diseñar la jugabilidad de CAP DASH y sus recompensas antes de conectar la economía de la colección.
6. Generar un development build/EAS para verificar deep links, splash nativo y firma.

## Fase 2.2 — autenticación móvil

### Implementado

- Login y registro de cuentas del mismo proyecto Supabase que usa Web, con confirmación por correo.
- Recuperación y cambio de contraseña, cierre de sesión local, restauración de sesión y renovación automática de tokens de Supabase.
- Persistencia con SecureStore nativo (fragmentada para respetar el límite de tamaño) y `localStorage` únicamente en Expo Web.
- Manejo explícito de callbacks PKCE, `token_hash` y fragmentos de sesión; la URL de callback se limita a `/cuenta` y al origen web actual o al esquema nativo `capverse`.
- Datos locales separados por ID de usuario y espacio invitado, conservando el estado existente sin asignarlo a otra cuenta.
- Validaciones, mensajes en español, estados de solicitud, bloqueo de envíos simultáneos y mensajes seguros para sesión inválida, enlace vencido y errores del proveedor.
- El Member Hub, navegación, animaciones y funcionalidades existentes permanecen disponibles. Los cambios se limitaron a `mobile/`; `web/` y configuración remota de Supabase no se tocaron.

### Comprobaciones automatizadas y simuladas

| Comprobación | Resultado |
| --- | --- |
| `npm run typecheck` | Correcto; sin errores |
| `npm run lint` | Correcto; sin errores ni advertencias |
| `npm run doctor` | Correcto; Expo Doctor `20/20` |
| `npm run test:auth` | Correcto; 7 pruebas de parser y clasificación de errores |
| `npm run export:android` | Correcto; 1.875 módulos, bundle Hermes Android de 5,3 MB. Es un export, no un APK firmado |
| `npm run export:web` | Correcto; 1.583 módulos y 18 bundles web |
| Navegador con Auth interceptado | Registro, recuperación, cambio de contraseña, manejo de formularios, callback PKCE de recuperación y aislamiento entre cuentas y espacio invitado comprobados con respuestas ficticias; no se contactó Auth real para estas pruebas |

El callback de recuperación simulado se probó después de generar un verifier en el mismo navegador: se observó una solicitud ficticia a `/auth/v1/token` y la pantalla de cambio de contraseña. El callback no valida la configuración real de Supabase, el envío del correo, SecureStore en un teléfono ni la apertura de enlaces del sistema operativo.

### Pruebas reales pendientes

- Autorizar la URL exacta `capverse://cuenta` en **Supabase Dashboard → Authentication → URL Configuration → Redirect URLs**. Es el retorno nativo para confirmación de registro y recuperación; no se requiere wildcard ni cambiar `Site URL`. Mobile no modificó esta configuración.
- Probar login con una cuenta Web existente, correo de confirmación y recuperación usando un buzón propio en development build/APK. No compartir contraseñas, tokens ni enlaces en el chat.
- Verificar apertura de deep links, renovación/restauración con SecureStore y sesión expirada en Android/iOS. Expo Go y el export Android no sustituyen esa prueba nativa.
- Probar el flujo contra el proyecto Supabase real. Las llamadas del navegador durante las pruebas de Auth fueron simuladas, por lo que la integración remota no se declara validada.

### Continuidad: development build Android local — 3 dic 2026

- `app.json` mantiene `scheme: "capverse"` y el package Android `com.capverse.mobile`. La configuración resuelta confirma esos valores; el `AndroidManifest.xml` generado tiene un filtro `VIEW` con categorías `DEFAULT` y `BROWSABLE` para `capverse` (además del esquema de desarrollo Expo).
- Se añadió `expo-dev-client@58.0.22`, compatible con SDK 58. `npx expo prebuild --clean --platform android` generó el proyecto nativo local ignorado por Git. No se usó EAS ni un servicio de pago. Expo Doctor pasó `20/20`.
- El AVD existente `Pixel_9_pro_xl` (Android API 37, `emulator-5554`) inició, pero actualmente `adb devices` no muestra un dispositivo conectado.
- Primer build: `npx expo run:android --device emulator-5554` descargó Gradle, NDK, Build Tools y CMake, pero falló en `:react-native-worklets:buildCMakeDebug[x86_64][worklets]` con: `ninja: error: mkdir(CMakeFiles/worklets.dir/C_/Users/Tecnoparque/proyectos/CAPVERSE-PLATFORM/mobile/node_modules/react-native-worklets/Common/cpp/worklets): No such file or directory`.
- El directorio de objetos calculado llegó a 260 caracteres. La causa probable es el límite de ruta de Windows en Ninja/CMake; no es un error de Auth ni de `app.json`.
- Intentar ejecutar todo desde el alias `W:\mobile` evitó la ruta larga, pero falló el codegen porque mezcló raíces: `W:\mobile\node_modules\@react-native\codegen\...` y `C:\Users\Tecnoparque\proyectos\CAPVERSE-PLATFORM\mobile\node_modules\@react-native-async-storage\async-storage\android`. No repetir esa variante sin mantener una sola raíz de codegen.
- `CMAKE_OBJECT_PATH_MAX=220` no acortó la ruta del objeto: CMake advirtió que el objeto no cabía bajo el límite y Ninja volvió a fallar con el mismo `mkdir`.
- **Solución en curso, no verificada:** conservar Gradle/codegen en `C:\...` y redirigir solo el `CMakeLists.txt` de `react-native-worklets` al alias corto `W:\mobile\node_modules\react-native-worklets\android\CMakeLists.txt` mediante el init script local [`devbuild-short-worklets.init.gradle`](devbuild-short-worklets.init.gradle). La compilación que debía probar este ajuste fue interrumpida por el usuario; no se inició otra. No afirmar que el APK está listo.

Para retomar, confirmar o recrear el alias y arrancar el mismo AVD:

```powershell
if (-not (Test-Path W:\)) { subst W: C:\Users\Tecnoparque\proyectos\CAPVERSE-PLATFORM }
emulator -avd Pixel_9_pro_xl -no-boot-anim -no-audio
adb wait-for-device
adb devices -l
```

Cuando el AVD esté listo, probar la solución pendiente con este comando local (sin EAS):

```powershell
Set-Location C:\Users\Tecnoparque\proyectos\CAPVERSE-PLATFORM\mobile\android
.\gradlew.bat clean app:installDebug -x lint -x test --configure-on-demand --build-cache -PreactNativeDevServerPort=8081 -PreactNativeArchitectures=x86_64 -I ..\devbuild-short-worklets.init.gradle
```

Si instala correctamente, arrancar el servidor Metro para el dev client y abrir CAPVERSE en el emulador:

```powershell
Set-Location C:\Users\Tecnoparque\proyectos\CAPVERSE-PLATFORM\mobile
npx expo start --dev-client
```

La autenticación real sigue pendiente: el usuario configura `capverse://cuenta` en Supabase y debe probar login, confirmación y recuperación en el emulador, con el correo abierto en el mismo dispositivo. No compartir contraseñas, tokens ni enlaces. No se hicieron cambios remotos, y siguen prohibidos commit y push hasta revisión.
