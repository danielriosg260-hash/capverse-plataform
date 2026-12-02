# Cierre funcional y conexión

## Estado de la entrega

La rama web-completion parte de 9c88731. Se añadió recuperación de contraseña en Cuenta mediante correo y sesión de recuperación, edición del nombre de perfil y respaldo explícito de favoritos y carrito. El invitado conserva su almacenamiento local y los diseños existentes. La interfaz de inicio y sus animaciones conservan la versión publicada.

La integración remota sigue pendiente de configurar y validar. En esta máquina solo hay .env.example, Docker no tiene daemon disponible y no hay psql o CLI Supabase disponibles. No se aplicaron migraciones remotas. Los flujos Auth y SQL nuevos requieren validación real con dos usuarios y correos de prueba antes de producción. El test de preferencias usa un servicio simulado y verifica la combinación por identificador. No certifica la base de datos.

## Migraciones en orden

1. supabase/migrations/202612010001_capverse.sql conserva inventario, pedidos y diseños existentes.
2. supabase/migrations/202612020001_accounts.sql añade perfiles, preferencias con RLS por propietario y estado registered en los pedidos antiguos y nuevos. El cliente no tiene permisos para cambiar precios, existencias ni estados del pedido.
3. supabase/migrations/202612020002_catalogue.sql prepara seis productos y dieciocho variantes usando los mismos IDs. Son tablas de lectura pública. La web sigue leyendo el catálogo TypeScript local, lo que permite preparar la API móvil sin alterar el catálogo en esta entrega. Antes de servir datos remotos, validar los documentos contra los contratos y elegir una única fuente editorial.

En un proyecto Supabase de pruebas, revisar las migraciones aplicadas y ejecutar únicamente las pendientes mediante su SQL Editor, en ese orden. Si existen tablas equivalentes, revisar el esquema antes de aplicar. Configurar stock real en capverse_inventory mediante una operación administrativa autorizada. El stock inicial es cero. El RPC transaccional existente usa precios del servidor, bloquea inventario e identifica reintentos por usuario y request_id.

## Configuración y puesta en servicio

Crear web/.env.local usando web/.env.example. Completar NEXT_PUBLIC_SUPABASE_URL y NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY con la URL y clave pública del proyecto. Nunca añadir service_role al navegador. CAPVERSE_DROP_AT es opcional. Reiniciar o recompilar después de cambiar variables públicas.

En Authentication, habilitar email/password, configurar confirmación de correo y un remitente adecuado. Site URL debe ser el origen web autorizado. Añadir http://localhost:3000/cuenta para desarrollo y https://DOMINIO-REAL/cuenta para el sitio publicado a la lista Redirect URLs. El formulario de recuperación usa resetPasswordForEmail con /cuenta y muestra el cambio de contraseña después del evento PASSWORD_RECOVERY.

Antes de habilitar acceso público, probar registro, confirmación, login, recarga de sesión, salida, recuperación y enlace caducado. Probar RLS con dos usuarios y anónimo, incluidos intentos de leer o escribir el owner ajeno, cambiar precio o modificar inventario. Probar stock insuficiente, cambio de precio, rollback y reintento de pedido sin doble reserva. Consultar el historial. Registrar pedido no produce un cobro. Pagos requieren pasarela autorizada.

El perfil se crea al guardar el nombre desde Cuenta y se recupera al iniciar sesión. Favoritos y carrito se sincronizan bajo demanda. Respaldar combina los IDs locales con la copia remota y conserva la cantidad máxima por SKU. Recuperar combina con el estado local actual. No es sincronización en tiempo real. Las eliminaciones locales no se propagan y dos respaldos simultáneos requieren una evolución transaccional antes de habilitar sincronización automática. Diseños conservan el respaldo por UUID y fecha ya existente. Los recursos permanecen estáticos y las imágenes de diseño permanecen en su documento, por lo que no se añadió un bucket sin uso.

## Preparación de Vercel

Importar el repositorio oficial y seleccionar esta rama para una Preview. Root Directory web, framework Next.js, instalación npm ci y build npm run build. Configurar las variables anteriores para Preview y Production según corresponda. Desplegar solo cuando exista acceso autorizado al proyecto. No hay URL pública verificada en esta entrega. Configurar el origen real en Supabase y validar los retornos desde ese dominio después de desplegar.

Desde web ejecutar npm.cmd ci si faltan dependencias, npm.cmd run dev y abrir la URL Local indicada. Para producción local, npm.cmd run build y npm.cmd run start. Las pruebas existentes se ejecutan con node scripts/check-visual-corrections.mjs URL_APP URL_DEVTOOLS en un perfil Edge aislado. El test de combinación local es node scripts/check-preferences.mjs.

## Arquitectura compartible

Reutilizar data/caps.ts, types/cap.ts, las reglas de SKU, precios y validación LabDesign en la futura aplicación móvil. Mantener adaptadores distintos para IndexedDB/localStorage y almacenamiento nativo. El cliente de Auth móvil necesitará persistencia nativa y enlaces profundos propios. No se trasladaron componentes DOM ni dependencias Three al contrato comercial. Los estados del pedido son datos de servidor y no deben permitir al cliente simular pago o entrega.

## Pendientes

Conectar y probar Supabase, validar las migraciones con PostgreSQL y RLS, pruebas reales de correo, decidir autoridad del catálogo y stock, concurrencia de respaldos y pasarela de pago. No declarar la web operativa con cuenta remota hasta completar estas comprobaciones. Quedan aplazados modelo maestro de gorra con licencia, geometría de visera, GPU física, Safari y dispositivos móviles reales. Después de la conexión y validación remota, comenzar CAPVERSE Mobile.

Validaci?n ejecutada en esta entrega: ESLint, TypeScript y build, test simulado de preferencias, y prueba Edge de bienvenida visible, vuelo reversible, redirecciones, filtros y limpieza selectiva de almacenamiento contra producci?n local en 3193. Las funciones remotas de Auth, perfiles y pedidos no se probaron por falta de proyecto y credenciales.
