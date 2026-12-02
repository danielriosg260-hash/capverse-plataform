# Cierre funcional y conexion

## Estado actual

Proyecto oficial: `C:\Users\Tecnoparque\proyectos\CAPVERSE-PLATFORM`, aplicacion en `web`, rama `feat/web-completion`. Conserva el vuelo corregido en f25ad67, bienvenida, portada, GLB, datos locales y redirecciones historicas. No se modifica main.

El archivo `web/.env.local` contiene la configuracion publica y esta ignorado por Git. El build rechaza configuracion incompleta y claves secret/service_role en NEXT_PUBLIC_. La consulta real a Auth devolvio 200: email habilitado, registro permitido y confirmacion de correo requerida. El preflight ejecutado por el usuario devolvio tablas, columnas, funciones y politicas CAPVERSE vacias. Las consultas posteriores ya confirmaron catalogo publico con seis productos, dieciocho variantes, stock cero y acceso anonimo denegado a inventario y preferencias. La web consumio el snapshot real sin errores de consola. Falta confirmar la prueba SQL y validar usuarios/correo antes de declarar el backend operativo. No existe URL Vercel verificada.

## Migraciones y comprobacion PostgreSQL

Ejecutar cada archivo en SQL Editor del proyecto de PRUEBAS configurado, en este orden, sin repetir los que ya pasaron:

1. `supabase/migrations/202612010001_capverse.sql`: inventario, pedidos, disenos, RLS y RPC de pedidos.
2. `supabase/migrations/202612020001_accounts.sql`: perfiles, preferencias y estado de pedido.
3. `supabase/migrations/202612020002_catalogue.sql`: seis productos y dieciocho variantes, lectura publica.
4. `supabase/migrations/202612020003_safe_sync.sql`: respaldo atomico y revisiones de diseno; preserva documentos y retira permisos de las escrituras antiguas inseguras.
5. `supabase/migrations/202612020004_public_catalogue.sql`: snapshot publico de documentos, variantes, precios por SKU y stock.
6. `supabase/migrations/202612020005_repair_seed_encoding.sql`: correccion ASCII de los documentos iniciales si se transfirieron con acentos corruptos. Solo actualiza coincidencias exactas; no cambia inventario/precios ni documentos personalizados. Es inocua sobre las semillas UTF-8 correctas.

Antes de migrar un proyecto existente usar `supabase/tests/preflight.sql`, que devuelve un unico objeto. Despues ejecutar `supabase/tests/backend-contract.sql` COMPLETO. Crea fixtures temporales, comprueba RLS con anonimo y dos propietarios, pedidos sin stock, cantidades invalidas, precio cambiado, idempotencia y conflicto de revision. Termina con ROLLBACK; ante error, cancelar la transaccion antes de continuar. No reemplazar tablas ni desactivar RLS. Para copiar SQL con PowerShell usar `Get-Content -Raw -Encoding UTF8`; la vista predeterminada de Windows PowerShell puede corromper los acentos al pegarlos. SQL Editor no registra automaticamente el historial de la CLI: conservar evidencia de cada archivo aplicado.

El stock inicial sigue en cero. El test SQL modifica stock solo dentro de su transaccion. Para pruebas de pedidos por HTTP se necesitan existencias de prueba asignadas por el administrador y autorizadas por SKU. No modificar stock comercial para acomodar un test.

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
5. Opcionalmente, SOLO con datos de prueba, configurar `CAPVERSE_ALLOW_TEST_ORDERS=true` y `CAPVERSE_TEST_ORDER_SKU` en el archivo privado. La prueba reserva una unidad una sola vez con solicitudes concurrentes y comprueba el precio. Deja un pedido registrado sin cobro en la cuenta de prueba; no ejecuta limpieza destructiva.

## Vercel: Preview gratuita sin publicar main

Usar el plan gratuito personal disponible; no contratar complementos. Importar el repositorio oficial `danielriosg260-hash/capverse-plataform`. Root Directory `web`, framework Next.js, Install Command `npm ci`. Antes del primer Deploy, activar el override de Build Command y pegar EXACTAMENTE:

```sh
if [ "$VERCEL_GIT_COMMIT_REF" != "feat/web-completion" ]; then echo "Rama no autorizada"; exit 1; fi; npm run build
```

Esta guarda tambien esta en `web/vercel.json`, pero la version antigua de main no contiene ese archivo: el override del PANEL es imprescindible para impedir que main se publique durante la importacion. Si la importacion inicial apunta a main, esa compilacion debe fallar por la guarda, sin publicar la aplicacion antigua. Con el proyecto creado, ir a Deployments > Create Deployment e indicar `feat/web-completion` o el SHA verificado de esta rama. No cambiar ni fusionar main. La rama seguira siendo Preview si main permanece como Production Branch. Mantener disponible la variable de sistema VERCEL_GIT_COMMIT_REF; si falta, la guarda falla de forma segura.

En Environment Variables de Preview agregar `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` con los mismos valores de `.env.local`. CAPVERSE_DROP_AT solo si hay fecha real. Nunca service_role ni contrasenas de pruebas. Un cambio de variables requiere un nuevo despliegue.

Tras recibir la URL exacta de Preview, agregar `https://HOST-REAL/cuenta` a Supabase Redirect URLs y ajustar Site URL si esa sera la entrada de pruebas. Verificar en esa URL registro/retorno, login, recuperacion, sesiones, catalogo y carrito antes de promover a produccion. No afirmar que una Preview protegida sea publica anonima sin comprobarla.

Referencias oficiales: [directorio raiz](https://vercel.com/docs/builds/configure-a-build), [desplegar una referencia Git](https://vercel.com/docs/git), [variables por entorno](https://vercel.com/docs/environment-variables).

## Pruebas y limites

Desde web: `node scripts/check-preferences.mjs`, `node scripts/check-catalogue.mjs`, `node scripts/check-checkout.mjs`, `npm.cmd run lint`, `npm.cmd run build`, `node node_modules/typescript/bin/tsc --noEmit --incremental false`.

Las tres primeras son pruebas de adaptadores con servicios simulados; no acreditan RLS ni concurrencia PostgreSQL. Pasaron los casos de almacenamiento corrupto, recuperacion conservadora, stock cero, precios distintos por SKU, catalogo incompleto, caida de red, respuesta de pedido perdida y cotizacion rechazada. La regresion Edge existente se ejecuta con `node scripts/check-visual-corrections.mjs URL_APP URL_DEVTOOLS`.

En produccion local 3196 se verificaron formulario de Cuenta, seis productos, bloqueo comercial con esquema incompleto y carrito conservado con dos unidades. Sin errores de consola o red en esas superficies. Capturas en CreatorTemp con prefijo `capverse-floating-3196-backend-`. Despues de la migracion tambien se comprobo en Edge el catalogo real y la ausencia de acciones de compra para stock cero. La comprobacion publica real solo leyo configuracion Auth, catalogo y disponibilidad del esquema; no se crearon usuarios, pedidos ni cambios remotos desde el agente. Pruebas remotas completas, correo, Vercel, Safari y dispositivos fisicos siguen pendientes.

## Continuidad multiplataforma

Reutilizar contratos Cap, SKU, LabDesign, reglas del RPC y RLS en CAPVERSE Mobile. Separar adaptadores nativos de almacenamiento y enlaces de autenticacion. No se instalo Expo ni Phaser, no se cambio Supabase para pagos y no se tocaron GLB. Cerrar la validacion remota antes de declarar terminada la web y comenzar Mobile.
