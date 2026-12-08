# CAPVERSE Mobile

Aplicación nativa de CAPVERSE para iOS y Android, construida con Expo SDK 58, React Native, Expo Router y TypeScript estricto. Conserva la identidad visual de la web —negro profundo, lima ácido, Archivo Black y Space Grotesk— y traslada la experiencia de catálogo, personalización y probador a gestos táctiles reales.

> **Fase 1.** Esta entrega cubre la fundación nativa, el catálogo local/remoto de solo lectura, la cuenta Supabase, el carrito local, el Custom Lab, favoritos, Mis diseños, probador 2D, Editorial y una vista previa de CAP DASH. No incluye pagos, pedidos, escrituras de perfil ni la jugabilidad de CAP DASH.

![Inicio](docs/screenshots/home.webp)

## Estado verificado

| Comprobación | Resultado |
| --- | --- |
| `npx tsc --noEmit` | Sin errores |
| `npx expo lint` | Sin errores ni advertencias |
| `npx expo-doctor` | 20/20 comprobaciones |
| `npx expo export --platform android` | Correcto · 1.859 módulos · bundle 5,2 MB |
| `npx expo export --platform web` | Correcto · 1.567 módulos |
| Rutas en Chrome headless (390 × 844) | 13 rutas renderizadas sin excepciones ni errores de consola |
| Interacciones | Favorito, variante, carrito, total, diseño guardado, menú y filtro verificados contra el almacenamiento local |

La validación de navegador se ejecutó sobre el export web servido localmente, con emulación móvil de 390 × 844. Las capturas reales están en [`docs/screenshots/`](docs/screenshots) y el detalle está en [`MOBILE-COMPLETION.md`](MOBILE-COMPLETION.md). No se ejecutó en un teléfono físico desde este entorno; las instrucciones para Expo Go están abajo.

## Arranque

Requisitos: Node 20 o superior, npm y la app **Expo Go** compatible con SDK 58 en el teléfono.

```bash
cd mobile
npm install
cp .env.example .env        # PowerShell: Copy-Item .env.example .env
npx expo start
```

Escanea el QR con Expo Go. Si el teléfono y el equipo no comparten red:

```bash
npx expo start --tunnel
```

Para ver la app en el navegador durante el desarrollo:

```bash
npx expo start --web
```

### Variables públicas

`.env` está ignorado por git. Solo se aceptan valores públicos:

```dotenv
EXPO_PUBLIC_SUPABASE_URL=https://<proyecto>.supabase.co
EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=<publishable-o-anon-key>
EXPO_PUBLIC_DROP_AT=2026-12-12T18:00:00-05:00
```

- Sin variables, la app arranca en **modo local**: catálogo incluido, favoritos, carrito y diseños en el dispositivo.
- Con variables, el catálogo consulta la RPC pública `capverse_catalogue`. Si falla o el contrato no coincide, conserva el catálogo e imágenes locales únicamente para explorar; nunca confirma ni autoriza compras sin stock remoto válido.
- Nunca uses `service_role`, claves secretas ni credenciales privadas en la app.
- La confirmación de registro y la recuperación usan el deep link nativo `capverse://cuenta`; debe estar permitido en Supabase Authentication → URL Configuration → Redirect URLs. No se cambia la configuración remota desde esta app.
- Expo Go permite probar inicio de sesión, pero no puede completar de forma fiable los enlaces con esquema `capverse`; confirmación y recuperación requieren development build o APK independiente.
- Se instaló `expo-dev-client` para la build local Android. El progreso, el error de CMake/Worklets en Windows y los comandos para retomarla están en [`MOBILE-COMPLETION.md`](MOBILE-COMPLETION.md); la build aún no está instalada.

## Rutas

| Ruta | Pantalla |
| --- | --- |
| `/` | Inicio cinematográfico con hero parallax, marquee, rail de producto, manifiesto y teaser CAP DASH |
| `/catalogo` | Catálogo con búsqueda, filtros por silueta, orden y favoritos |
| `/producto/[slug]` | Ficha con imagen por variante, stock remoto y añadir a la bolsa solo con inventario confirmado |
| `/lab` | Entrada al Custom Lab, último diseño y selección de silueta |
| `/personalizar/[slug]` | Estudio táctil: acabado, bordado, hilo, parche, giro y pinch |
| `/favoritos` | Favoritos locales |
| `/cuenta` | Member Hub, login, registro, confirmación, recuperación y cambio de contraseña Supabase |
| `/carrito` | Bolsa local con cantidades, subtotal y aviso de fase 2 |
| `/mis-disenos` | Diseños guardados: editar, duplicar, compartir y eliminar |
| `/probador` | Probador 2D con maniquí, selección de gorra, pan, pinch y doble toque |
| `/editorial` | Editorial con parallax, galería de siluetas y detalle de costura |
| `/cap-dash` | Vista previa conceptual; no contiene jugabilidad |
| `+not-found` | 404 de marca |

La navegación principal usa cinco pestañas animadas: **Inicio, Catálogo, Lab, Favoritos y Cuenta**. El menú complementario —hoja arrastrable— reúne **Bolsa, Mis diseños, Probador, Editorial, CAP DASH y Mi cuenta**, además de repetir la bienvenida y alternar la háptica.

## Arquitectura

```text
mobile/
├─ assets/                 íconos, splash, hero, costura y seis recortes WebP
├─ docs/screenshots/       evidencia visual del export web
├─ src/
│  ├─ app/                 rutas Expo Router (src/app es la raíz)
│  ├─ components/          UI, layout, home, producto, diseños y bienvenida
│  ├─ features/
│  │  ├─ auth/             sesión Supabase, errores y provider
│  │  ├─ catalogue/        catálogo local, parser remoto y provider
│  │  └─ designs/          paletas de acabados e hilos
│  ├─ lib/                 env, Supabase, SecureStore, háptica y formato
│  ├─ store/               Zustand + AsyncStorage (app, comercio, diseños)
│  ├─ theme/               tokens y hook de movimiento reducido
│  └─ types/               contratos de catálogo, diseño y entorno
└─ app.json                configuración Expo, iconos, splash y scheme
```

### Datos y persistencia

- **Catálogo:** seis productos y dieciocho variantes, espejo del contrato web. Las imágenes viven en `assets/images/` para que Expo Go no dependa de la web.
- **Stock remoto:** una variante solo se puede añadir a la bolsa cuando la RPC responde con `disponible === true` y un entero de stock positivo suficiente. Stock cero, desconocido/inválido, desconexión o catálogo local bloquean esa acción.
- **Carrito, favoritos y diseños:** Zustand con AsyncStorage, sanitización y separación por usuario Supabase; el espacio anterior sin sesión se conserva como invitado. No se sincronizan entre dispositivos.
- **Sesión:** Supabase Auth con SecureStore fragmentado en Android/iOS y `localStorage` solo para Expo Web. El flujo PKCE y la renovación de sesión se procesan explícitamente. No se escriben perfiles, pedidos ni diseños en la base de datos.
- **Movimiento reducido:** los efectos de entrada y ambientación respetan la preferencia del sistema.
- **Accesibilidad:** etiquetas en español, roles y estados en controles, áreas táctiles de al menos 42–46 px y textos con contraste alto.

## Guion de prueba en Expo Go

1. Abre la app y deja correr la bienvenida; verifica las gorras flotantes y usa **OMITIR**.
2. En Inicio, desplázate: hero con parallax, marquee, rail horizontal y teaser CAP DASH.
3. Toca **Explorar colección**; filtra por **Corona alta** y ordena por precio.
4. Abre **Luxury Mesh Pro**, cambia de variante, marca el corazón y añade a la bolsa.
5. Abre la bolsa desde el ícono superior: sube/baja cantidad, revisa el subtotal y el aviso de checkout fase 2.
6. Ve a **Lab**, elige una silueta, gira y pellizca la vista previa, cambia acabado, escribe un bordado, elige hilo y guarda.
7. En **Mis diseños**, edita, duplica, comparte o elimina el diseño.
8. En **Probador**, arrastra y pellizca la gorra, usa doble toque para centrar y aplica un diseño guardado.
9. Abre el menú superior: prueba **Editorial**, **CAP DASH**, la háptica y **Repetir bienvenida**.
10. En **Cuenta**, prueba inicio de sesión en Expo Go. Para terminar confirmación de correo o recuperación, usa una development build/APK con `capverse://cuenta` permitido en Supabase.

## Límites de la fase 1

- No hay checkout, pagos, reservas de stock ni creación de pedidos.
- No se sincronizan diseños, favoritos ni carrito con la cuenta.
- CAP DASH es solo una portada conceptual; no se implementó el juego.
- El probador es una composición táctil 2D, no un maniquí 3D.
- La autenticación real depende de las variables públicas y de la configuración de correo/RLS del proyecto.
- `npm install` reportó 3 vulnerabilidades moderadas en dependencias de desarrollo. No se aplicó `npm audit fix --force` para no romper las versiones compatibles con SDK 58.

## Fase 2.2 — autenticación móvil

- La app usa el mismo `EXPO_PUBLIC_SUPABASE_URL` y publishable/anon key públicos que CAPVERSE Web; no contiene `service_role`.
- Login, registro con confirmación, recuperación, cambio de contraseña, cierre local, restauración y renovación de sesión están implementados. Los enlaces PKCE se intercambian manualmente; se aceptan callbacks `code`, `token_hash` y sesiones de fragmento, y se limpia la URL al volver a `/cuenta`.
- Los mensajes de Auth se clasifican en español sin presentar textos del proveedor. Los formularios validan correo, longitud/coincidencia de contraseñas y bloquean solicitudes mientras hay una operación activa.
- Carrito, favoritos y diseños se guardan por ID de usuario en el dispositivo; el estado no asociado a una sesión se conserva en un espacio de invitado. No hay sincronización remota ni escrituras personales a Supabase.
- La validación de esta entrega es local/simulada; no se usó una cuenta real ni se envió correo. Para prueba real, Supabase debe permitir exactamente `capverse://cuenta` en Redirect URLs: es el destino de confirmación y recuperación de Mobile. Esa configuración y la prueba con un buzón propio quedan pendientes de la intervención del usuario.
- Expo Go puede validar login, pero no demuestra la apertura del esquema `capverse`. Se requiere development build o APK independiente para validar confirmación, recuperación y enlaces en dispositivo.
- El export Android produce el bundle JS/activos de Expo, no un APK firmado. Firma, instalación en teléfono y prueba física siguen pendientes.

## Comandos de validación

```bash
cd mobile
npm run typecheck
npm run lint
npm run doctor
npm run export:android
npm run export:web
```

Para revisar el export web con un servidor local:

```bash
npx serve dist-web-check
# o cualquier servidor estático que redirija rutas desconocidas a index.html
```

## Documentación relacionada

- [`AGENTS.md`](AGENTS.md): reglas para agentes y convenciones del proyecto.
- [`LESSONS.md`](LESSONS.md): decisiones técnicas y errores resueltos.
- [`MOBILE-COMPLETION.md`](MOBILE-COMPLETION.md): resultados reales, alcance y pendientes.
- [`../web/WEB-COMPLETION.md`](../web/WEB-COMPLETION.md): contexto de la web y de la fase 2.
