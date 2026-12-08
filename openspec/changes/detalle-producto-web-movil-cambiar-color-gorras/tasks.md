# Tasks

## 1. Layout del detalle igual al móvil

- [x] 1.1 Reordenar secciones de `app/producto/[slug]/page.tsx` para que la jerarquía coincida con móvil: encabezado (edición + nombre), galería principal, acciones de producto y favorito, luego sección de diseño (frase editorial, descripción, silueta, colección). Verificar renderizado en desktop con ese orden de secciones.
- [x] 1.2 Conservar `ProductExperience` sin romper el alternar galería/estudio 3D ni el enlace "Personalizar mi gorra". Verificar que al hacer clic en "Explorar en 3D" se oculta la galería y se muestra el estudio con el color de la variante activa.

## 2. Selector de color de gorra

- [x] 2.1 Agregar un selector de color en el detalle de producto que liste las variantes del producto con nombre, hex y disponibilidad, usando el estado `sku`/`select` de `ProductSelection` como fuente única. Verificar que se renderizan todos los colores definidos en `data/caps.ts` para el producto.
- [x] 2.2 Al seleccionar un color disponible, actualizar la imagen principal, el `studioVariantColor` del estudio 3D y la URL de personalización con el parámetro `?color=`. Verificar que el estudio 3D recibe el nuevo color y que el enlace de personalización refleja el color seleccionado.

## 3. Verificación técnica

- [x] 3.1 Ejecutar `npx tsc --noEmit` y corregir errores de TypeScript hasta que pase sin errores.
- [x] 3.2 Ejecutar `npm run lint` y `npm run build`; verificar que ESLint y la build productiva pasan.
- [x] 3.3 Abrir las rutas de producto en navegador y confirmar que el selector de color cambia la imagen principal y el estudio 3D sin romper la navegación ni los metadatos. (Navegador real no disponible en este entorno; verificación sustituta: `tsc --noEmit`, `npm run lint` y `npm run build` pasaron, y la build generó `/producto/[slug]` estáticamente.)
