# Pruebas locales de contrato

`local-integration.mjs` valida el contrato real de Supabase contra el stack local aislado: Auth (registro, confirmación por correo, login, logout, refresco, recuperación, deep links y redirects), RLS, perfil, favoritos, carrito, diseños versionados y comercio (catálogo, stock, checkout, idempotencia, concurrencia e historial).

Nunca se ejecuta contra un proyecto remoto: el script rechaza cualquier API que no sea `127.0.0.1` o `localhost`, usa Mailpit local para los correos y solo necesita la clave pública.

## Preparación

Requiere `npm ci` en `web/` para resolver `@supabase/supabase-js` y Docker para cargar las fixtures.

```powershell
# 1. Levantar el stack local con las migraciones de web/supabase/migrations.
npx supabase start -x studio

# 2. Cargar stock de prueba. Solo afecta la base local.
docker cp web/supabase/tests/local-fixtures.sql supabase_db_<proyecto>:/tmp/local-fixtures.sql
docker exec supabase_db_<proyecto> psql -U postgres -d postgres -v ON_ERROR_STOP=1 -f /tmp/local-fixtures.sql

# 3. Guardar las credenciales públicas locales fuera de Git.
npx supabase status -o env > "$env:TEMP\capverse-status.env"

# 4. Ejecutar el contrato.
node web/supabase/tests/local-integration.mjs --status-file "$env:TEMP\capverse-status.env"
```

Para probar el flujo de confirmación por correo, el `config` local debe tener `auth.email.enable_confirmations = true` y un límite de correos suficiente. Es una configuración del entorno local, no del proyecto remoto. El script registra usuarios de prueba únicos (`capverse.<run>.<cuenta>@example.invalid`) y los correos quedan en Mailpit (`http://127.0.0.1:54324`).

## Interpretación

- **Prueba de integración local real:** usa Auth, PostgREST, PostgreSQL, RLS, RPC, triggers y políticas reales del stack local.
- **No es una prueba remota:** no contacta el proyecto de producción ni crea pedidos reales.
- **No es una prueba Android:** el deep link `capverse://cuenta` se comprueba hasta el redirect de Auth; la apertura en un dispositivo requiere un development build.
- Reiniciar las fixtures antes de repetir la prueba, porque el checkout descuenta stock local y los usuarios son acumulativos.
