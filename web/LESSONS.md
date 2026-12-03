# Lessons Learned
- React Hooks: Never return early before useState/useEffect/useMemo.
- Next.js 15/16: Always `await params` and `await searchParams`.
- Windows Configs: Always write JSON/TOML in UTF-8 without BOM.
- Keep editorial entry and catalog links in the initial render so timed effects cannot block navigation.
- Use the individual CSS translate property for entrance animations on layers whose transform is driven by Motion.
- When a touch drag transfers pointer capture from a child, handle lostpointercapture only on the element that owns the gesture.
- App Router can retain hidden pages after client navigation; a shared skip link must focus the visible main landmark.
- Key uncontrolled GET forms by their applied query so client navigation resets checked values when filters are removed.
- Remove WebGL context-loss listeners on canvas unmount so a disposed renderer cannot invalidate a successful retry.
- Keep glTF UV orientation on dynamic CanvasTextures using flipY=false. Compensate the front panels' UV aspect before laying out graphics.
- Use a single es-CO/COP Intl formatter for every public product price.
- With Next.js 16 Cache Components, dynamic route params belong inside a Suspense boundary; `dynamicParams=false` is incompatible and must not be used.
- Public product imagery should use the editorial WebP/PNG variants; provisional abstract SVGs remain historical only.
- Generated variants must stay as static assets. Do not apply global color filters to live product images.
- Classify locally generated recolors as provisional variants and never imply that they are definitive commercial renders.
- Framer motion hooks that depend on browser preferences need an SSR-safe external-store wrapper to avoid reduced-motion hydration mismatches.
- Use the product and Custom Lab static slug lists with `dynamicParams = false` when unknown slugs must return HTTP 404. Keep Cache Components disabled for this route configuration.
- Capture saved thumbnails with a separate overview camera, then redraw the live camera. PNG export should keep the user's current framing.
- Reserve stock and persist the confirmed order in one database transaction. Lock inventory by SKU order and store request IDs per buyer for safe retries.
- Keep the avatar and studio on the same CapModel so finishes, colors and graphics render from the same document.
- Keep the welcome layer's CSS names prefixed. The Tailwind/Turbopack pipeline can emit unscoped CSS from a module alongside class names mapped by Next, and shared names such as `wordmark` can affect the underlying page.
- Open the welcome dialog after hydration, with a cleanup deadline and reduced-motion bypass.
- Identify preset swatches by the cap part, since several parts can share the same hex value.

- Start welcome timelines only after at least one image has decoded, and keep a visible fallback for slow or unavailable images.
- When Next hides a WebGL route with Activity, give its restored canvas a new identity so asynchronous R3F teardown cannot dispose the active renderer.

- Un reintento de pedido con respuesta perdida debe llegar al RPC con su UUID y cotizacion originales, aunque la primera reserva haya agotado el stock. Rechazos definitivos liberan ese UUID.
- Los respaldos read/merge/upsert pierden escrituras entre dispositivos: combinar preferencias en una transaccion del servidor y usar revisiones esperadas para disenos.
- Al transferir semillas SQL desde Windows PowerShell usar Get-Content -Raw -Encoding UTF8; comprobar acentos tambien contra el catalogo remoto. Reparar solo coincidencias exactas sin sobrescribir contenido editado.

- Auth: clasificar error.code/status, sin mostrar message crudo. Un límite de correo no debe bloquear login; el temporizador local no implica que se haya repuesto la cuota remota.
- Los formularios con contraseñas deben usar method=post y las pruebas de navegador deben esperar a su hidratación antes de enviarlos. La longitud mínima de registro no debe impedir login de cuentas ya existentes.
- En Cuenta, importar CSS con clases prefijadas desde la ruta. Tailwind/Turbopack emitió selectores de un módulo sin sus nombres exportados, aunque build pasó. Verificar CSS computado y capturas en el build de producción.
- La bienvenida ya usa WebP con transparencia alfa. Conservar su proporción con `object-fit: contain`, aplicar sombras a la silueta y dejar el vidrio en el fondo. Comprobar que cada gorra cruza completa entre ambos bordes.
- La disponibilidad remota indica stock. La galería debe mostrar la imagen del SKU seleccionado aunque esté agotado y compartir la selección con el estudio y el carrito.
- Si el catálogo devuelve texto de semilla mal codificado, corregir al leer solo las coincidencias exactas con la semilla conocida. Conservar textos editados, precios y existencias remotos.
- En el archivo editorial, iniciar el trazado al cargar la lámina. La ampliación debe superar el tamaño de la vista en móvil y devolver el foco al botón al cerrar con Escape.
- Probar el cierre del visor con clic y toque reales. Usar el formulario nativo `method="dialog"` y ligar el bloqueo de scroll al atributo `open`.
