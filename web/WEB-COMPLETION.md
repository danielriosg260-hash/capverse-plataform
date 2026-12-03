# Cierre funcional y conexion

## Estado actual

Proyecto oficial: `C:\Users\Tecnoparque\proyectos\CAPVERSE-PLATFORM`, aplicacion en `web`, rama `feat/web-completion`. Conserva el vuelo corregido en f25ad67, bienvenida, portada, GLB, datos locales y redirecciones historicas. No se modifica main.

La configuración pública y las credenciales de prueba permanecen en archivos ignorados. El catálogo remoto sirve seis productos y dieciocho variantes; el stock sigue en cero. Pasaron pruebas HTTP reales de login/logout, perfiles, RLS entre propietarios y concurrencia de respaldos/diseños, además de persistencia y cierre de sesión entre pestañas en Edge. Después del límite del correo integrado, el usuario configuró Gmail SMTP: una tercera cuenta de alias propio se registró sin Auto Confirm, recibió el correo, quedó confirmada y pudo iniciar sesión. La recuperación también llegó; después del cambio, la nueva contraseña inició sesión y la anterior fue rechazada. La recepción fue confirmada por el usuario y el estado/credenciales por la API. La sesión del 3 de diciembre verificó el pedido con existencias temporales y el contrato SQL. Sigue pendiente el despliegue Vercel. No hay URL Vercel verificada.

## Migraciones y comprobacion PostgreSQL

Ejecutar cada archivo en SQL Editor del proyecto de PRUEBAS configurado, en este orden, sin repetir los que ya pasaron:

1. `supabase/migrations/202612010001_capverse.sql`: inventario, pedidos, disenos, RLS y RPC de pedidos.
2. `supabase/migrations/202612020001_accounts.sql`: perfiles, preferencias y estado de pedido.
3. `supabase/migrations/202612020002_catalogue.sql`: seis productos y dieciocho variantes, lectura publica.
4. `supabase/migrations/202612020003_safe_sync.sql`: respaldo atomico y revisiones de diseno; preserva documentos y retira permisos de las escrituras antiguas inseguras.
5. `supabase/migrations/202612020004_public_catalogue.sql`: snapshot publico de documentos, variantes, precios por SKU y stock.
6. `supabase/migrations/202612020005_repair_seed_encoding.sql`: correccion ASCII de los documentos iniciales si se transfirieron con acentos corruptos. Solo actualiza coincidencias exactas; no cambia inventario/precios ni documentos personalizados. Es inocua sobre las semillas UTF-8 correctas.

Antes de migrar un proyecto existente usar `supabase/tests/preflight.sql`, que devuelve un unico objeto. Despues ejecutar `supabase/tests/backend-contract.sql` COMPLETO. Crea fixtures temporales, comprueba RLS con anonimo y dos propietarios, pedidos sin stock, cantidades invalidas, precio cambiado, idempotencia y conflicto de revision. Termina con ROLLBACK; ante error, cancelar la transaccion antes de continuar. No reemplazar tablas ni desactivar RLS. Para copiar SQL con PowerShell usar `Get-Content -Raw -Encoding UTF8`; la vista predeterminada de Windows PowerShell puede corromper los acentos al pegarlos. SQL Editor no registra automaticamente el historial de la CLI: conservar evidencia de cada archivo aplicado.

El stock inicial del SKU de prueba era cero. El test SQL modifica stock solo dentro de su transaccion. Para pruebas de pedidos por HTTP se necesitan existencias de prueba asignadas por el administrador y autorizadas por SKU. No modificar stock comercial para acomodar un test.

## Catalogo y sincronizacion

`capverse_catalogue()` lee todos los documentos, variantes y precios desde una sola sentencia. La web valida el conjunto completo: mismos IDs y slugs, recursos locales, tipos de campos y todas las variantes esperadas. El contenido editorial remoto se sirve con el contrato de modelos/camaras revisado de la web. El precio del documento editorial se ignora: manda el precio del inventario por SKU. Catalogo ordena con estos precios; portada, fichas, favoritos y carrito comparten el snapshot comercial del cliente.

Ante fallo o esquema incompleto se conserva el catalogo local de referencia y el carrito. No se habilitan nuevos pedidos sin comprobar inventario remoto. Antes de registrar se actualizan precios y stock; si cambiaron se exige revisar. Un reintento incierto conserva UUID y cotizacion original, y llega al RPC aun si la primera reserva agoto stock. Rechazos definitivos liberan el UUID; una respuesta de red incierta lo conserva. El servidor vuelve a validar y reserva dentro de una transaccion. No hay cobros ni estados de pago simulados.

Favoritos y carrito tienen sincronizacion EXPLICITA desde Cuenta. El RPC combina favoritos por union y cantidades por maximo bajo un bloqueo del propietario, incluyendo el primer insert. Ningun cliente puede hacer upsert directo. Las eliminaciones son locales y se indica en la interfaz: esto es respaldo/recuperacion conservador, no replicacion automatica de eliminaciones. No habilitar sincronizacion automatica hasta validar PostgreSQL y acordar la politica de eliminaciones.

Disenos usan revision esperada y error 40001 ante conflicto; un reintento del mismo documento es idempotente. La antigua escritura remota queda restringida. La recuperacion compara fechas dentro de una transaccion IndexedDB y no pisa un guardado local concurrente. Ante conflicto el usuario debe duplicar su copia antes de recuperar la remota. No se borraron disenos ni se cambiaron sus UUID.

## Auth: pasos del usuario

1. En Supabase Authentication > URL Configuration, usar el origen de pruebas actual (por ejemplo `http://localhost:3196`) como Site URL mientras se valida localmente. Agregar `http://localhost:3196/cuenta` y `http://localhost:3000/cuenta` a Redirect URLs.
2. Mantener email/password y confirmacion de correo. En `/cuenta`, registrar dos correos propios de PRUEBA y confirmar cada enlace. No publicar contrasenas ni desactivar confirmacion para simular la prueba.
3. Crear `web/.env.backend-test.local` (ignorado) con `CAPVERSE_TEST_EMAIL_A`, `CAPVERSE_TEST_PASSWORD_A`, `CAPVERSE_TEST_EMAIL_B` y `CAPVERSE_TEST_PASSWORD_B`. No usar cuentas personales con datos reales. Ejecutar `node scripts/check-backend-remote.mjs` desde web. El modo `--register` permite solicitar los registros desde la API en vez del formulario; no duplicar cuentas ya creadas.
4. La prueba HTTP verifica login, restauracion de una sesion con el servidor, perfil, aislamiento, respaldos concurrentes y revisiones de diseno (una edicion gana, la otra recibe conflicto). Deja una copia QA en la cuenta de prueba; no elimina datos. La persistencia real del navegador se comprueba aparte: iniciar sesion, recargar, abrir otra pestana y cerrar sesion. Para recuperacion solicitar el correo, abrir el enlace, cambiar contrasena, salir y entrar con la nueva; comprobar tambien enlace usado/caducado. Estas acciones necesitan el buzon del usuario.
5. Para verificar pedidos sin repetir perfiles, preferencias, diseños ni correo, ejecutar `node scripts/check-backend-remote.mjs --orders-only`. En el proyecto de pruebas, comprobar que el SKU autorizado parte de cero y asignar dos unidades temporalmente con un `UPDATE` condicionado al stock original. Configurar `CAPVERSE_ALLOW_TEST_ORDERS=true`, `CAPVERSE_TEST_ORDER_SKU` y un UUID v4 nuevo en `CAPVERSE_TEST_ORDER_RUN`. El script imprime el propietario y los tres UUID de solicitud antes de llamar al RPC. Comprueba rechazo de precio, reserva de dos unidades, total y precio unitario persistidos, aislamiento, reintentos y rechazo por falta de stock.
6. Al terminar, limpiar por propietario y UUID de solicitud de esa ejecución. En un éxito normal el stock vuelve a cero al reservar las dos unidades. Verificar inventario y eliminación del pedido mediante SQL y comprobar el catálogo por HTTP. Si la ejecución falla, contrastar las solicitudes registradas y el stock antes de retirar unidades temporales. Si el saldo no coincide con las reservas de esta ejecución, conservar los datos y revisar el movimiento antes de escribir.

## SMTP Gmail: envío real y validación de cuenta

El usuario eligió y guardó SMTP personalizado de Gmail en Supabase: host `smtp.gmail.com`, puerto `465` con TLS implícito, contraseña de aplicación de Google y nombre de remitente CAPVERSE. No se compró dominio ni se contrató un servicio. El remitente y SMTP username deben corresponder al buzón autorizado. La contraseña de aplicación permanece solo en el panel de Supabase; no se necesita en Next.js, Vercel, NEXT_PUBLIC_, el repositorio ni este chat. Mantener confirmación de correo habilitada. La advertencia de Supabase sobre proveedor personal se conserva como limitación. Ya se aceptó un registro real de un alias nuevo, el usuario confirmó recepción en Gmail y la API certificó email confirmado y login correcto. El correo de recuperación también fue recibido según el usuario; la contraseña anterior se rechaza después del cambio. Se verificó el login con la contraseña nueva exacta y el rechazo de la anterior (invalid_credentials). La contraseña activa de esa cuenta de prueba se actualizó solo en el archivo privado. Esto acredita estos flujos reales, no volumen de envío ni entregabilidad general de producción.

Las plantillas preparadas son independientes del proveedor: `supabase/templates/confirmation.html` para Confirm signup (asunto `Confirma tu correo en CAPVERSE`) y `supabase/templates/recovery.html` para Reset password (asunto `Restablece tu contraseña de CAPVERSE`). Conservan `{{ .ConfirmationURL }}` y el flujo actual del SDK sin nuevas rutas. Copiar como UTF-8.

Validación real con buzón del usuario:

1. Añadir `CAPVERSE_TEST_EMAIL_SIGNUP` a `.env.backend-test.local`: correo propio o alias nuevo con buzón accesible, distinto de las dos cuentas con Auto Confirm. No confirmar administrativamente esta tercera cuenta.
2. Desde web, `node scripts/check-auth-email.mjs signup` genera una contraseña privada si falta (`CAPVERSE_TEST_PASSWORD_SIGNUP`), solicita UN registro y comprueba que la nueva cuenta aún no está confirmada. Una respuesta aceptada no prueba recepción. No repetir mientras haya 429.
3. El usuario verifica recepción y abre el enlace del correo. Debe volver a `http://localhost:3196/cuenta`; esa URL tiene que estar autorizada en Supabase. Ejecutar `node scripts/check-auth-email.mjs check-confirmed` para verificar confirmación real y login. No compartir enlaces con tokens en el chat.
4. `node scripts/check-auth-email.mjs recover` prepara `CAPVERSE_TEST_PASSWORD_SIGNUP_NEXT` en el archivo privado y solicita UN correo de recuperación. El usuario comprueba llegada, abre el enlace y usa ese valor como nueva contraseña en la web, sin copiar las comillas de sintaxis del archivo. Si elige una distinta, debe actualizar CAPVERSE_TEST_PASSWORD_SIGNUP_NEXT con el valor exacto antes de verificar.
5. `node scripts/check-auth-email.mjs check-reset` verifica login con la nueva, rechazo de la anterior y actualiza la contraseña activa en el archivo privado. Registrar aparte la recepción y la presencia del formulario de nueva contraseña. No dar por válida la recuperación por un simple HTTP 200.

Los envíos quedan sujetos a los límites de Gmail y Supabase. No se aumentan cuotas ni se desactiva la confirmación para completar la prueba. El frontend muestra el límite temporal, pausa envíos locales 60 s y deja disponible login. Esa pausa no garantiza reposición de cuota. Distingue credenciales inválidas, correo no confirmado, enlaces caducados, sesión vencida, contraseña débil, conexión y otros 429 sin mostrar respuestas privadas del proveedor.

Referencias oficiales: [SMTP Gmail y TLS](https://developers.google.com/workspace/gmail/imap/imap-smtp), [Google SMTP con Supabase](https://supabase.com/kb/troubleshooting/using-google-smtp-with-supabase-custom-smtp-ZZzU4Y), [SMTP personalizado y entrega](https://supabase.com/docs/guides/auth/auth-smtp).

## Vercel: Preview gratuita sin publicar main

Usar el plan gratuito personal disponible; no contratar complementos. Importar el repositorio oficial `danielriosg260-hash/capverse-plataform`. Root Directory `web`, framework Next.js, Install Command `npm ci`. Antes del primer Deploy, activar el override de Build Command y pegar EXACTAMENTE:

```sh
if [ "$VERCEL_ENV" != "preview" ] || [ "$VERCEL_GIT_COMMIT_REF" != "feat/ultimate-web-experience" ]; then echo "Rama o entorno fuera de la Preview autorizada"; exit 1; fi; npm run build
```

La misma guarda está en `web/vercel.json`. Configurar el override en el panel antes de desplegar porque la versión antigua de `main` carece de esta guarda. En Deployments > Create Deployment seleccionar `feat/ultimate-web-experience` o su SHA, con entorno Preview y `main` como rama de producción. Mantener expuestas las variables de sistema `VERCEL_ENV` y `VERCEL_GIT_COMMIT_REF`.

En Environment Variables de Preview agregar `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` con los mismos valores de `.env.local`. CAPVERSE_DROP_AT solo si hay fecha real. Nunca service_role ni contrasenas de pruebas. Un cambio de variables requiere un nuevo despliegue.

Tras recibir la URL exacta de Preview, agregar `https://HOST-REAL/cuenta` a Supabase Redirect URLs y ajustar Site URL si esa sera la entrada de pruebas. Verificar en esa URL registro/retorno, login, recuperacion, sesiones, catalogo y carrito antes de promover a produccion. No afirmar que una Preview protegida sea publica anonima sin comprobarla.

Referencias oficiales: [directorio raiz](https://vercel.com/docs/builds/configure-a-build), [desplegar una referencia Git](https://vercel.com/docs/git), [variables por entorno](https://vercel.com/docs/environment-variables).

## Propuesta de precios de cierre

Mantener los importes unitarios leídos en Supabase para los tres SKU de cada modelo. La propuesta queda para aprobación comercial. La consulta fue de solo lectura y encontró existencias en cero en los 18 SKU.

| Modelo | Precio unitario propuesto en COP |
| --- | ---: |
| Urban Cap Classic | 30.000 |
| Luxury Mesh Pro | 45.000 |
| Midnight Shadow | 55.000 |
| Street Weaver | 65.000 |
| Gold Label Premium | 85.000 |
| Obsidian Elite | 110.000 |

La comprobación de cierre se reproduce desde `web` con `node scripts/check-polish-browser.mjs URL_APP URL_DEVTOOLS --cierre`. Contrasta precios del catálogo y las fichas con el catálogo público, y los del carrito con un fixture local de dos unidades por SKU que suma 2.340.000 COP. También comprueba las doce láminas de «Del trazo a la realidad», su correspondencia con las seis fotografías, la ampliación y el movimiento reducido. `node scripts/generate-editorial-sketches.mjs` regenera las láminas a partir de los WebP editoriales.

## Pruebas y limites

Desde web: `node scripts/check-auth-errors.mjs`, `node scripts/check-preferences.mjs`, `node scripts/check-catalogue.mjs`, `node scripts/check-checkout.mjs`, `npm.cmd run lint`, `npm.cmd run build`, `node node_modules/typescript/bin/tsc --noEmit --incremental false`.

Las pruebas de errores, preferencias, catálogo y checkout son pruebas de adaptadores con servicios simulados; no acreditan RLS ni concurrencia PostgreSQL. Pasaron los casos de almacenamiento corrupto, recuperacion conservadora, stock cero, precios distintos por SKU, catalogo incompleto, caida de red, respuesta de pedido perdida y cotizacion rechazada. Las cuentas de prueba se validan con `node scripts/check-backend-remote.mjs`. La persistencia y logout entre pestañas se comprueban con `node scripts/check-auth-browser.mjs URL_APP URL_DEVTOOLS`; también intercepta un 429 sin enviar correo. La regresion Edge existente se ejecuta con `node scripts/check-visual-corrections.mjs URL_APP URL_DEVTOOLS`.

En produccion local 3196 se verificaron formulario de Cuenta, seis productos, bloqueo comercial con esquema incompleto y carrito conservado con dos unidades. Sin errores de consola o red en esas superficies. Capturas en CreatorTemp con prefijo `capverse-floating-3196-backend-`. Despues de la migracion tambien se comprobo en Edge el catalogo real y la ausencia de acciones de compra para stock cero. En la fase inicial solo se leyeron configuración y catálogo. En esta intervención se usaron las dos cuentas de prueba autorizadas: login/logout, restauración de sesión, edición de perfil, RLS con otro propietario, catálogo anónimo, respaldos simultáneos y conflicto de revisiones de diseño aprobaron por HTTP real. También se rechazaron SKU inexistente, cantidad inválida, pedidos sin autenticar, escritura directa de pedidos y modificaciones directas de inventario/revisiones. Después del logout se rechazó otra escritura. Se dejaron preferencias y diseños QA en las cuentas de prueba, sin eliminar datos. No se registraron pedidos porque no hay SKU con stock autorizado. En ese momento quedaban pendientes la prueba SQL con stock temporal, Vercel, Safari y dispositivos físicos. El correo real se validó en el recorrido descrito abajo.

## Continuidad multiplataforma

Reutilizar contratos Cap, SKU, LabDesign, reglas del RPC y RLS en CAPVERSE Mobile. Separar adaptadores nativos de almacenamiento y enlaces de autenticacion. No se instalo Expo ni Phaser, no se cambio Supabase para pagos y no se tocaron GLB. Cerrar la validacion remota antes de declarar terminada la web y comenzar Mobile.

## Evidencia de pedidos — 2026-12-03

- El usuario ejecutó `supabase/tests/backend-contract.sql` completo en el SQL Editor de pruebas. Reportó la última aserción `assert_true` con la celda vacía y sin errores visibles. El archivo termina en `ROLLBACK`. No se volvieron a aplicar migraciones.
- Por HTTP real, `--orders-only` comprobó dos unidades de `urban-noir` a 30.000 COP cada una y un total persistido de 60.000 COP. El inventario bajó de 2 a 0 con una sola reserva. Dos solicitudes concurrentes y un reintento con el stock agotado devolvieron el mismo pedido. El comprador pudo leerlo y la otra cuenta recibió cero filas. La cotización incorrecta devolvió `P0002` sin descontar stock. Un pedido nuevo con stock agotado devolvió `P0001`. Ninguna solicitud rechazada creó pedidos.
- La limpieza en SQL Editor coincidió con el ID, propietario, UUID de solicitud e importe del pedido de prueba y devolvió `deleted = 1` y `stock = 0`. Una lectura HTTP posterior confirmó cero filas para los tres UUID de la ejecución y verificó el estado original del SKU, 0 unidades a 30.000 COP.
- Pasaron ESLint, TypeScript, build, las pruebas locales de errores de Auth, preferencias, catálogo y checkout, y la regresión existente de Edge contra la compilación de producción local. No se repitieron los flujos remotos de Auth ni Gmail SMTP.

## Evidencia Auth y SMTP — 2026-12-02

Las pruebas HTTP reales de las dos cuentas con Auto Confirm pasaron: login/logout, restauración, edición y lectura del perfil, aislamiento por propietario, catálogo público, respaldo simultáneo de preferencias y conflicto de revisiones de diseño. Cantidades inválidas, SKU desconocido, pedidos sin sesión y escrituras directas prohibidas se rechazaron. El bloque HTTP de las dos cuentas conservó fixtures QA de preferencias/diseños sin registrar pedidos. La prueba SMTP posterior creó una tercera cuenta de alias propio y realizó su recuperación con participación del usuario.

En producción local 3197 y Edge aislado 9354 se verificaron login real de ambas cuentas, perfil después de recargar, sesión en segunda pestaña y logout propagado. La instancia antigua 9353 devolvía ERR_NETWORK_ACCESS_DENIED; no se cambiaron firewall ni políticas: una instancia nueva iniciada con los permisos autorizados completó el recorrido. La prueba espera hidratación antes de enviar los formularios. Los formularios de contraseña usan POST; el login acepta contraseñas válidas de cuentas existentes sin aplicar el mínimo de registro.

El 429 de correo se interceptó en DevTools, incluyendo CORS y la cabecera de versión API de Supabase. Se verificó mensaje específico, pausa local y login disponible. Se comprobó también el enlace caducado por hash, eliminación de los parámetros privados y ausencia de excepciones JS. Estas pruebas NO enviaron correos ni prueban recepción SMTP. Capturas: CreatorTemp/capverse-auth-429-mobile.png, capverse-auth-429-login-desktop.png y capverse-auth-expired-link.png.

ESLint, TypeScript, build y pruebas dirigidas de errores Auth, preferencias, catálogo y checkout pasaron. SMTP quedó preparado con plantillas y configuración documentadas; el usuario configuró Gmail en Supabase. No se creó una cuenta de proveedor ni se contrató servicio alguno desde el agente. El usuario confirmó recepción de ambos correos; registro y confirmación ya se certificaron contra Auth. El enlace de confirmación guardado devuelve otp_expired al consultarlo de nuevo, y la cuenta está confirmada. La prueba final check-reset pasó: nueva contraseña aceptada y original rechazada. Al cierre del 2 de diciembre quedaban pendientes el pedido con stock autorizado y el despliegue Vercel.

## Validación de la Preview — 2026-12-03

La validación se hizo en la Preview de `feat/ultimate-web-experience` en Vercel, inicialmente en `5bbc480`. Las pruebas de navegador se ejecutan contra la URL desplegada, con DevTools en localhost. El perfil de Edge es aislado. La prueba comercial simula existencias en la respuesta del navegador para verificar el carrito. La verificación de precios usa lecturas independientes de Vercel y Supabase. Los 18 SKU coincidieron, de 30.000 a 110.000 COP, y la lectura de inventario devolvió cero unidades. No se registraron pedidos ni se cambió inventario.

- Cuenta QA B: inicio de sesión real, sesión en otra pestaña y cierre propagado. Recuperación de diseños y de favoritos/carrito leída de Supabase y aplicada en el navegador. Perfil, escritura de respaldo y cambio automatizado de contraseña se interceptaron en DevTools. El usuario confirmó por separado que el correo real abrió «Nueva contraseña» en la Preview y que pudo iniciar sesión con la nueva contraseña. La credencial local de QA A devolvió `invalid_credentials`.
- Studio 3D, Custom Lab y Probador renderizaron en Edge de escritorio y móvil emulado. Se probó encuadre, giro, edición, guardado local, uso del diseño guardado en el probador, pose y orientación de visera. El recorrido no registró excepciones ni errores de consola o red.
- En repeticiones de la Preview inicial se observó una secuencia incompleta de bienvenida y un desplazamiento del fondo con el visor abierto. La corrección conserva el plazo y fallback de la intro, espera la carga antes de decodificar cada imagen y fija la página mientras el visor está abierto.
- La Preview actualizada en `54ae4d3` mostró las seis siluetas completas en Edge a 1440 y 390 px. Se verificaron salida, Omitir intro, Escape, fallback y movimiento reducido. El visor pasó ampliación, cierre por los tres mecanismos, restauración de foco y desbloqueo de scroll. Los 18 importes también coincidieron con la ficha por SKU y con el carrito de prueba, cuyo total para dos unidades por SKU fue 2.340.000 COP.
- El recorrido comercial final en `54ae4d3` pasó en escritorio y móvil con vigilancia de red y consola. Incluyó transición compartida, selección de color, favoritos, carrito, guardado de diseños, Editorial y carrusel. Las capturas se guardaron en `CreatorTemp/capverse-preview-5bbc480`. Para reproducir las pruebas publicadas, pasar la URL de Preview y la URL local de DevTools a los scripts de navegador. `check-auth-browser.mjs` acepta `--account=B`; `check-polish-browser.mjs` acepta `--3d`, `--visor` y `--precios` para recorridos dirigidos.

### Publicación segura, pendiente de autorización

1. Verificar en Vercel el SHA exacto de la Preview que haya pasado las pruebas. Partir de ese SHA para la rama dedicada `release/capverse-web`, con un único ajuste de configuración de despliegue. Mantener `main` fuera de la regla de compilación y de la rama de producción seleccionada.
2. Antes de configurar el seguimiento de esa rama, desactivar la asignación automática de dominios de producción en Vercel. Usar la guarda siguiente como Build Command del panel y en `web/vercel.json` de la rama de release. El archivo tiene precedencia donde existe. Configurar las variables públicas del proyecto Supabase de destino en el entorno Production y autorizar el retorno a `/cuenta` en su dominio real. [Precedencia de vercel.json](https://vercel.com/docs/project-configuration/vercel-json)

   ```sh
   case "$VERCEL_ENV/$VERCEL_GIT_COMMIT_REF" in
     preview/feat/ultimate-web-experience|production/release/capverse-web) npm run build ;;
     *) echo "Rama o entorno fuera del lanzamiento autorizado"; exit 1 ;;
   esac
   ```

3. Crear un build de producción en estado Staged para el SHA de release, validar su URL sin dominios de producción y esperar autorización explícita antes de elegir Promote. Registrar el despliegue anterior apto para rollback si existe. [Producción en etapas y promoción manual](https://vercel.com/docs/deployments/promoting-a-deployment)
