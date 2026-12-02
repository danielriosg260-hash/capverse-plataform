# CAPVERSE — Beyond the Cap

Catálogo editorial interactivo de seis gorras. Urban Cap Classic incluye Estudio 3D y acceso a Custom Lab. El proyecto funciona localmente con Next.js y guarda favoritos y diseños en el navegador.

## Abrir en Windows

1. Extrae el ZIP completo y abre en VS Code la carpeta `CAPVERSE/catalogo`, donde está `package.json`.
2. Abre una terminal PowerShell. Usa Node.js 22 o 24 LTS con npm. Si PowerShell bloquea la ejecución de `npm.ps1`, usa `npm.cmd` con los mismos argumentos.
3. Ejecuta:

   ```powershell
   npm ci
   npm run dev
   ```

4. Abre [http://localhost:3000](http://localhost:3000). Si el puerto está ocupado, usa la dirección que indique la terminal. Presiona **Ctrl+C** para detener el servidor.

Los mismos comandos funcionan en Linux y macOS. La instalación de dependencias requiere conexión a internet. CAPVERSE arranca sin claves de API, Ollama, Blender ni un servidor de base de datos.

## Qué probar

| Pantalla | Prueba |
| --- | --- |
| Inicio | Avanza el carrusel con los controles o el teclado. |
| Catálogo | Busca `Midnight`, limpia la búsqueda, filtra, ordena por precio y añade una gorra a Favoritos. |
| Ficha Urban Cap Classic | Cambia la variante y abre **Explorar en 3D**. Gira, acerca y cambia el encuadre. |
| Custom Lab | Prueba colores de corona y visera, acabados, texto o un parche. Usa **Deshacer** y **Rehacer**. |
| Mis diseños | Guarda, abre el archivo, edita, duplica y recarga. La miniatura muestra la gorra completa. |
| Archivos | Descarga el PNG de la vista actual. Exporta el JSON, vuelve a importarlo y guarda una copia. |
| WebGL | El visor requiere WebGL 2. Si no está disponible, la galería muestra una imagen editorial y el Lab permite guardar o exportar JSON. |
| Rutas inválidas | Abre `/producto/no-existe` o `/personalizar/luxury-mesh-pro`. Deben devolver HTTP 404. |

Los diseños de **Mis diseños** se guardan por navegador, perfil y dirección. Para llevar un diseño a otro equipo, o abrirlo con otro puerto, exporta e importa el JSON.

## Comprobar antes de publicar

Con el servidor de desarrollo detenido:

```bash
npm run lint
npm run build
npx tsc --noEmit
npm run start
```

La compilación incluye los recursos locales. El catálogo presenta precios de referencia, imágenes conceptuales y variantes provisionales. El GLB incluido corresponde a Urban Cap Classic.

## Etapas 7 y 8

- **Probador 3D**. Abre `/probador`, selecciona un diseño guardado y cambia la pose o la orientación de la visera. Usa el maniquí conceptual incluido con el modelo de Urban Cap Classic. La geometría que requiere Blender queda aplazada.
- **Comparador y carrito**. Desde las fichas agrega hasta tres gorras al comparador y selecciona una variante para el carrito. Las selecciones y cantidades se conservan en el navegador.
- **Cuenta y pedidos**. Supabase permite crear una cuenta, respaldar y recuperar diseños y registrar pedidos con existencias y cotización verificadas en Postgres. El pedido registra las líneas y sus precios en COP. El flujo comercial de esta entrega registra el pedido sin procesar un pago.
- **Lookbook y lanzamientos**. Incluye un recorrido editorial por las seis gorras y una campaña con fecha configurable. Con la fecha vacía se muestra el estado sin anuncio.

## Activar cuentas, respaldo y pedidos

1. En tu proyecto de Supabase, aplica `supabase/migrations/202612010001_capverse.sql` desde SQL Editor. Es una migración inicial y se ejecuta una vez.
2. Copia `.env.example` a `.env.local`. Completa `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` con la URL del proyecto y la clave publicable.
3. En Supabase Auth, activa el proveedor de correo y agrega `http://localhost:3000/cuenta` a los redirect URLs. Para producción, configura también la URL HTTPS de tu sitio.
4. La migración carga 18 SKU con el precio de referencia del catálogo y stock inicial de cero. Actualiza las existencias desde Supabase con los valores efectivamente disponibles. Si cambias precios, actualiza también `data/caps.ts` para que coincida la cotización que el visitante ve.
5. Reinicia `npm run dev`. En un build de producción, configura estas variables antes de compilar.

En **Mi cuenta**, usa **Respaldar diseños** para subir los diseños locales y **Recuperar diseños** para traer a otro dispositivo las versiones más recientes. La cuenta solo puede leer sus propios pedidos y diseños. Prueba con dos cuentas y un SKU de prueba antes de habilitar ventas.

Para publicar una fecha, completa `CAPVERSE_DROP_AT` con una fecha y hora reales en ISO 8601, incluyendo zona horaria, y vuelve a compilar. La web muestra la hora de Colombia.

## Verificación de esta entrega

Se volvieron a probar el catálogo, el Estudio 3D y el Custom Lab junto con el probador, el comparador, el carrito y el lookbook. En Chromium se verificaron las rutas a 320, 390, 768, 1024 y 1440 px, la interfaz sin WebGL, el formulario de cuenta y el pedido con una API simulada, y la cuenta regresiva con y sin fecha. La migración se probó en un Postgres local con dos cuentas simuladas a nivel de rol. Se verificaron aislamiento, cálculo de precios, rechazo de existencias insuficientes, reversión del pedido fallido y reintento sin doble descuento. La conexión al proyecto Supabase de destino y la entrega de correos dependen de la configuración de ese proyecto.

## Bienvenida cinematográfica

Abre la ruta principal directamente o recárgala para ver la introducción de aproximadamente 4,5 segundos. Puedes cerrarla con **Omitir intro** o **Escape**. Cuando el sistema prefiere movimiento reducido, se abre el inicio directamente. Si vuelves al inicio desde el catálogo, la introducción no se repite.

La bienvenida usa las imágenes editoriales existentes. Sus componentes y estilos viven en `components/welcome/`. El contenido principal se renderiza detrás de la capa. La introducción tiene un límite de seguridad de 4,9 segundos que devuelve el acceso y el scroll si el navegador no termina de inicializarla.
