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
- La UI de Auth tuvo pruebas simuladas; una solicitud de registro y un intento de login reales se documentan abajo. Los demás flujos remotos siguen sin validar.

### Continuidad: development build Android local — 4 dic 2026

#### Estado inicial y entorno comprobado

- Rama `feat/mobile-foundation`, commit `7b7534c`. Al iniciar, el único cambio local era el init script móvil sin seguimiento; `web/` y `game/` no tenían cambios. No se cambió de rama, no se revirtió nada y no se hizo commit ni push.
- La unidad `W:` ya existía y apuntaba al repositorio; no se usó para esta compilación. AVD `Pixel_9_pro_xl`, Android API 37 x86_64, conectado como `emulator-5554`; `sys.boot_completed=1`.
- Java 17.0.21, Gradle 9.4.1, Android SDK bajo `%ANDROID_HOME%`, NDK 27.1.12297006, CMake 3.22.1, Ninja 1.10.2 y Build Tools 36.0.0/37.0.0.
- `app.json` conserva `scheme: "capverse"` y package `com.capverse.mobile`. El manifiesto de prebuild contiene el intent-filter `VIEW`/`DEFAULT`/`BROWSABLE` para `capverse`.
- La copia de build usó solo `EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` y `EXPO_PUBLIC_DROP_AT`; no se copió `service_role`. No se usó EAS ni un servicio de pago.

#### Errores, causa y solución que sí compiló

- Error original de Worklets: `ninja: error: mkdir(CMakeFiles/worklets.dir/C_/Users/Tecnoparque/proyectos/CAPVERSE-PLATFORM/mobile/node_modules/react-native-worklets/Common/cpp/worklets): No such file or directory`. Cambiar toda la raíz a `W:\mobile` mezcló rutas de codegen en `W:` y `C:`. `CMAKE_OBJECT_PATH_MAX=220` no resolvió el límite.
- El intento con el init script que redirigía Worklets/Reanimated a `W:` permitió compilar ambos módulos, pero falló en Reanimated: `ninja: error: mkdir(CMakeFiles/reanimated.dir/W_/mobile/node_modules/react-native-reanimated/Common/cpp/reanimated/CSS/interpolation/transforms/operations): No such file or directory`.
- Una copia física aislada en `C:\cv\mobile` acortó la ruta de Worklets y Reanimated, pero Gesture Handler todavía falló: `ninja: error: Stat(rngesturehandler_codegen_autolinked_build/CMakeFiles/react_codegen_rngesturehandler_codegen.dir/C_/cv/mobile/node_modules/react-native-gesture-handler/shared/shadowNodes/react/renderer/components/rngesturehandler_codegen/RNGestureHandlerDetectorShadowNode.cpp.o): Filename longer than 260 characters`. La ruta medida alcanzaba 313 caracteres.
- **Solución verificada:** segunda copia física en `C:\m`, prebuild desde esa raíz y `Cmake.buildStagingDirectory` redirigido por el init script a directorios únicos cortos `C:\q0`–`C:\q4`, fuera de los directorios temporales de Gradle. Con ello `app:assembleDebug` finalizó con código 0; no se deshabilitó la nueva arquitectura ni se quitaron módulos o animaciones.

Comandos reproducibles usados en la copia aislada:

```powershell
Set-Location C:\m
npm ci --no-audit --fund=false
npx expo prebuild --clean --platform android
Set-Location C:\m\android
.\gradlew.bat app:assembleDebug -x lint -x test --configure-on-demand --build-cache -PreactNativeDevServerPort=8081 -PreactNativeArchitectures=x86_64 -I ..\devbuild-short-worklets.init.gradle
```

#### APK, instalación y estado de ejecución

- APK debug development build: `C:\m\android\app\build\outputs\apk\debug\app-debug.apk` (95,957,841 bytes). SHA-256: `DB51F9E957856BB748531E948423EDE623ABBA85D61289709D75C3AAF3ACEA13`.
- `adb install -r` terminó con `Success`; el package `com.capverse.mobile` está instalado. `adb reverse tcp:8081 tcp:8081` está activo.
- Metro está corriendo desde `C:\m` con `npx expo start --dev-client --port 8081 --localhost`; `curl http://127.0.0.1:8081/status` respondió `packager-status:running`. El usuario conectó manualmente el Development Client a Metro y confirmó que CAPVERSE Mobile carga correctamente en el AVD; no se recompiló ni reinició Metro.
- El deep link del sistema `capverse://cuenta` abrió el Development Client y se verificó el intent-filter. La pantalla de cuenta y el callback Auth todavía requieren prueba independiente.
- Esta APK es una build local de desarrollo, no una release firmada ni una APK de distribución.

#### Validaciones de esta reanudación

| Comprobación | Resultado |
| --- | --- |
| `npm run validate` en el proyecto `mobile/` original | TypeScript y ESLint correctos; Expo Doctor `20/20` |
| `npm run test:auth` | 7/7 pruebas correctas |
| Build nativo `app:assembleDebug` | Correcto, exit code 0; APK comprobada en disco |
| Instalación Android | Correcta; package visible en el AVD |
| Metro y arranque de CAPVERSE Mobile | El usuario conectó el Development Client; confirmó que CAPVERSE carga en el AVD |
| RPC real `capverse_catalogue` | 6 productos, 18 SKU únicos, 18 precios numéricos; las 18 variantes informaron stock 0 y `disponible: false` (consulta 2026-12-04 09:27 -05) |
| `git diff --check` | Correcto tras la actualización de esta documentación |
| Cambios en `web/` y `game/` | Ninguno |

#### Estado de las pruebas reales de Auth

- **Aprobado:** Supabase aceptó una solicitud real de registro y el usuario confirmó que recibió el correo. La cuenta no llegó a confirmarse porque el enlace no se abrió en el dispositivo.
- **No aprobado:** el intento de login con otra cuenta devolvió «Correo o contraseña incorrectos». No permite distinguir credenciales erróneas de una cuenta no confirmada.
- **Pendiente por decisión del usuario:** confirmación de correo, login exitoso, logout, restauración/persistencia y recuperación. No se envió un correo de recuperación ni se cambió una contraseña. Las 7 pruebas automatizadas anteriores solo cubren parsing/clasificación de errores.

#### Matriz de auditoría del código móvil

Categorías: **A** implementada y comprobada; **B** implementada sin comprobar en entorno nativo; **C** parcial; **D** local/simulada; **E** no implementada.

| Funcionalidad | Estado y evidencia |
| --- | --- |
| RPC del catálogo, contrato de 6 productos/18 variantes e inventario | **A.** RPC real consultada en esta sesión; devolvió 6/18, todos sin stock y no disponibles. El código valida contrato e imágenes y distingue respuesta remota/fallback. |
| Fallback local para navegar sin conexión | **D.** Los datos empaquetados permiten explorar; no habilitan compras. El comportamiento nativo sin red no se volvió a ejecutar en esta sesión. |
| Gate de compra basado en inventario | **A.** `hasConfirmedStock` exige fuente remota, disponibilidad `true` y stock entero positivo/suficiente. La fase 2.1 fue validada previamente; el RPC real de esta sesión confirma stock 0 en las 18 variantes. La interacción visual en este APK sigue pendiente porque Metro aún no está conectado. |
| Imágenes empaquetadas y selección visual de variantes | **B.** Seis productos y 18 variantes definidos; imports estáticos comprobados previamente. No se pudo comprobar el cambio visual en Android durante esta sesión. |
| Favoritos | **D.** Persistencia local con AsyncStorage; Mobile no llama al respaldo remoto de preferencias. |
| Carrito | **D.** Persistencia local con AsyncStorage; Mobile no sincroniza ni registra pedidos. |
| Mis diseños | **B.** CRUD local más respaldo/recuperación explícitos para el subconjunto compatible; faltan pruebas reales con sesión Supabase. |
| Perfil | **B.** Consulta y actualiza `display_name` en `capverse_profiles`, filtrando por el ID autenticado; RLS sigue aplicando. Falta prueba real con una sesión confirmada. |
| Aislamiento local por cuenta | **B.** Stores separados por `userId` e hidratados al cambiar sesión; pruebas previas de navegador fueron simuladas. El cambio entre cuentas no se ha validado con SecureStore nativo. |
| Inventario | **A.** Lectura remota por `capverse_catalogue`; no hay escrituras móviles de stock. La consulta real devolvió stock cero para todos los SKU. |
| Member Hub y Auth móvil | **B.** Formularios, acciones Auth, callbacks y renovación están implementados; 7 pruebas automatizadas de parsing/clasificación pasan. Login/registro/correo/restablecimiento reales y SecureStore en Android siguen pendientes. |
| Deep link Android `capverse://cuenta` | **B.** Esquema e intent-filter confirmados y el enlace abrió el development client; la pantalla de cuenta aún no se cargó desde Metro. Tokens PKCE/OTP reales no probados. |
| Respaldo de favoritos/carrito Web/Mobile | **B.** Sincronización explícita vía `capverse_merge_preferences` y recuperación por propietario; sin pruebas Supabase reales desde Mobile. Diseños se describen abajo. |
| Checkout y reserva | **E.** No implementados; el carrito solo muestra el aviso de fase posterior. No hubo compras ni cambios de inventario. |
| Pedidos e historial | **E.** Mobile no llama `capverse_place_order` ni consulta `capverse_orders`. |
| CAP DASH jugable | **D.** Presentación/concepto local; no es un juego implementado. |

#### Contratos Web reutilizables (lectura, sin cambios)

- Catálogo/inventario: RPC público `capverse_catalogue`, ya consumido por Mobile.
- Perfil: `capverse_profiles` con RLS por `owner`; Web lee y hace upsert del nombre visible.
- Favoritos/carrito: `capverse_preferences` y RPC autenticado `capverse_merge_preferences`; Web lo invoca explícitamente. Combina favoritos por unión y cantidades por máximo; no replica eliminaciones.
- Diseños: tabla `capverse_designs` y RPC `capverse_save_design_versioned` con `expected_revision`; el conflicto devuelve `40001`.
- Checkout/pedidos: RPC `capverse_place_order(request_id, lines)` reserva stock y registra un pedido de forma transaccional/idempotente; historial en `capverse_orders` con RLS por propietario. No incluye cobro.
- Fuentes revisadas: `web/components/commerce/supabase.ts`, `preferences.ts`, `Account.tsx`, `Cart.tsx`, `web/components/customizer/storage.ts`, `SavedDesigns.tsx`, `web/components/catalogo/favorites.tsx` y las migraciones `202612010001_capverse.sql`, `202612020001_accounts.sql`, `202612020003_safe_sync.sql`. Auditoría de código/documentación; no se repitieron pruebas remotas de Web.

#### Archivos y pendientes

- La solución de compilación conserva el init script local [`devbuild-short-worklets.init.gradle`](devbuild-short-worklets.init.gradle). La integración de perfil modifica `src/app/(tabs)/cuenta.tsx`, `src/features/profile/profile-service.ts` y su prueba dirigida; solo dentro de `mobile/`, además de esta documentación y `LESSONS.md`. No se tocó `web/`, `game/`, `main`, Vercel ni Supabase remoto.
- Las carpetas de build aisladas `C:\cv\mobile`, `C:\m` y staging `C:\q0`–`C:\q4` están fuera del repositorio; conservarlas mientras se usa la APK/Metro.
- Las pruebas manuales de Auth quedan temporalmente pausadas por decisión del usuario. Para reanudarlas, confirmar el correo en el mismo emulador y probar login/logout/restauración/recuperación; nunca compartir credenciales, tokens ni enlaces. La URL `capverse://cuenta` debe permanecer autorizada en Supabase Redirect URLs.
- No crear usuarios de prueba, no modificar configuración remota, no hacer commit/push. No se probaron iOS, release firmada, sincronización, checkout ni juego.
- **Nota de seguridad:** un mensaje anterior dejó visibles credenciales de prueba y un enlace de confirmación en una selección del IDE. No se usaron. El propietario debe rotar esas contraseñas y revocar/reemitir el enlace expuesto.

### Perfil móvil con Supabase — 4 dic 2026

- Mobile consulta `capverse_profiles.display_name` con `eq("owner", user.id)` y guarda únicamente `{ owner, display_name }`, igual que Web; no añade campos ni altera RLS. La consulta puede devolver perfil inexistente para completar el nombre al guardarlo por primera vez.
- El Member Hub muestra carga, errores seguros, reintento y estado sin conexión. La sección solo aparece con sesión autenticada; el modo invitado y sus stores AsyncStorage quedan intactos. Estado y respuestas se vinculan al ID activo para no mostrar el perfil de otra cuenta.
- Validación: `npm run typecheck`, `npm run lint` y `npm run test:profile` correctos (4/4). Los mocks cubren lectura por propietario, perfil ausente, upsert, validación y mensajes seguros; no prueban RLS ni una sesión real.
- Se sincronizaron los dos archivos ejecutables con la copia activa `C:\m` sin reiniciar Metro ni compilar Android; el virtual entry bundle respondió HTTP 200 (11.18 MB). No se confirmó visualmente el formulario autenticado en el emulador.
- No se probaron credenciales ni se contactó Supabase real; las pruebas reales de autenticación siguen pausadas.

### Favoritos y carrito con Supabase — 4 dic 2026

- Se añadieron acciones explícitas **Respaldar** y **Recuperar** en Cuenta. El respaldo llama únicamente a `capverse_merge_preferences`; la recuperación lee `capverse_preferences` del usuario actual y combina en local. Favoritos usan unión; cantidades por SKU usan máximo, no suma. Las eliminaciones siguen locales y no se envían.
- La operación queda bloqueada frente a doble toque. Recuperación comprueba que la sesión siga lista y corresponda al mismo usuario después de la lectura; un fallo no modifica el estado local. Un reintento de respaldo repite el merge idempotente y no reemplaza datos remotos.
- Validación: TypeScript y ESLint correctos; `npm run test:preferences` 7/7 (combinación, orden de dos escritores, reintento idéntico, sanitización, propietario, cambio de sesión y errores seguros). La prueba de concurrencia verifica el modelo de merge, no el advisory lock/RLS real de PostgreSQL.
- Pendiente: ejecutar respaldo y recuperación contra Supabase con una sesión confirmada; no se modificaron datos remotos durante esta implementación.

### Respaldo de Mis diseños — implementación móvil

- Se añadieron acciones explícitas **Respaldar** y **Recuperar** en el Member Hub usando `capverse_designs` y `capverse_save_design_versioned`, filtrando por el usuario autenticado. No se propagan eliminaciones ni se borra información remota.
- La conversión es deliberadamente limitada al modelo `urban-001` / `urban-pilot-v1`, color uniforme admitido, sin parche/materiales por pieza y texto sencillo centrado. Los diseños incompatibles permanecen intactos y se informan; conflictos de revisión bloquean la aplicación para evitar sobrescrituras.
- La identidad UUID se conserva antes del RPC para permitir reintentos sin crear duplicados. La recuperación conserva IDs locales y rechaza conflictos o importaciones que excedan el límite de 40 diseños.
- Validación automatizada: TypeScript, ESLint y `npm run test:designs` correctos (10 pruebas de compatibilidad, revisiones, concurrencia, conflictos, reintentos, aislamiento y límite local; mocks, no llamadas remotas).
- Los cinco archivos de ejecución se copiaron a `C:\m` y sus SHA-256 coincidieron; el bundle virtual Android de Metro respondió HTTP 200 (11,219,875 bytes) con el código nuevo. No se recompiló ni reinició Metro.
- Pendiente: autenticación manual aún pausada; no se probó RLS ni lectura/escritura real en Supabase. Confirmar una sesión y ejecutar respaldo/recuperación en el development client antes de considerar aprobada la sincronización remota.

## Fase 2.3 — checkout, reservas y pedidos móviles

Base: `origin/integration/capverse-platform` (`8915632`), rama `feat/mobile-commerce-completion`, worktree aislado. Todos los cambios están en `mobile/`; `web/`, `game/`, `main`, Vercel, `.env` y Supabase remoto no se modificaron. No se recompiló Android.

### Implementado

- **Checkout autenticado.** La bolsa muestra “Registrar pedido”; el invitado recibe un aviso para iniciar sesión y conserva la bolsa. Sin Supabase configurado se informa que no se puede registrar el pedido, sin simular una reserva.
- **Resumen y precios por SKU.** Las líneas se construyen desde el carrito y el catálogo (`sku`, `quantity`, `quote`), con orden estable, máximo 18 líneas y cantidades 1–10. Los precios mostrados provienen de la variante remota cuando existe.
- **Disponibilidad previa.** Antes del RPC se refresca `capverse_catalogue` y se exige fuente remota confirmada, `disponible === true`, stock entero suficiente y cotización igual a la mostrada. Sin confirmación no se crea una solicitud pendiente ni se llama al RPC.
- **Idempotencia y reintentos.** La solicitud pendiente se guarda en AsyncStorage por propietario con `request_id` UUID v4 y la huella exacta del carrito. Un reintento del mismo usuario/carrito reutiliza el UUID sin repetir la validación de stock; un carrito distinto genera otro UUID. Los rechazos definitivos (`P0001`, `P0002`, `22023`, `42501`) liberan la solicitud; los errores de red, servicio o confirmación incierta la conservan para reintentar.
- **Actualización segura del carrito.** Solo se descuentan las cantidades reservadas después de que el RPC devuelve un UUID de pedido. Cualquier fallo conserva la bolsa completa y muestra un mensaje en español.
- **Aislamiento por cuenta.** La solicitud pendiente se indexa por `owner`; antes de aplicar el resultado se comprueba que la sesión siga siendo la misma. El historial consulta `capverse_orders` filtrando por `owner` y depende además de las políticas RLS existentes.
- **Member Hub.** Nueva sección de pedidos en Cuenta (3 recientes), pantalla `pedidos` con historial completo y detalle `pedido/[id]` con ítems, cantidades, precios, total y aviso de “sin cobro”. Enlace “Mis pedidos” en el menú. Las pantallas refrescan al recuperar el foco para mostrar un pedido recién registrado.
- **Errores explícitos.** Mensajes diferenciados para stock insuficiente, precio cambiado, sesión inválida, contrato inválido, almacenamiento local, red/servicio y confirmación incierta. La app nunca declara éxito sin un UUID devuelto por el RPC.

### Comprobaciones ejecutadas

| Comprobación | Resultado real |
| --- | --- |
| `npx tsc --noEmit` | Sin salida; 0 errores |
| `npx expo lint` | Sin salida; 0 errores y 0 advertencias |
| `npm run test:commerce` | 22/22 pruebas correctas |
| `npm run test:auth`, `test:profile`, `test:preferences`, `test:designs` | 28/28 pruebas correctas (7 + 4 + 7 + 10) |
| Total de pruebas móviles | 50/50 correctas |

Las 22 pruebas nuevas cubren construcción y límites de líneas, stock/quote, checkout confirmado, reutilización del `request_id`, descarte de pendientes de otra cuenta o carrito, payloads manipulados, inventario no confirmado, datos cambiados, rechazos definitivos, errores de red/servicio/almacenamiento, resta del carrito, parsing y aritmética de pedidos, consultas filtradas por propietario, contrato inválido y aislamiento por cuenta. Usan dobles de prueba; no contactan Supabase.

### Pruebas remotas pendientes

- No se ejecutó un checkout real: el entorno de trabajo no tiene `.env` con credenciales y el inventario remoto observado previamente tenía stock 0 y `disponible: false` en las 18 variantes. No se alteró inventario ni se crearon pedidos.
- Falta validar con una sesión confirmada y stock real: reserva, descuento de stock, idempotencia del advisory lock, RLS de `capverse_orders` y los códigos `P0001`/`P0002` del servidor.
- No se recompiló Android ni se probó en dispositivo; la verificación fue TypeScript, ESLint y pruebas Node.

Esta sección actualiza el estado de checkout y pedidos de la matriz anterior (que los marcaba como no implementados).
