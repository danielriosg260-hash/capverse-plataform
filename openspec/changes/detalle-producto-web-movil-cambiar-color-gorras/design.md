# Design

## Context

El detalle de producto vive en `app/producto/[slug]/page.tsx` y se compone de `ProductSelection` (estado del SKU/color activo), `ProductExperience` (galería editorial o estudio 3D con enlace de personalización), `ProductActions` y `FavoriteButton`. Los datos de producto y sus variantes están en `data/caps.ts`, y los helpers de imagen/color en `data/catalogo.ts`. La ruta usa `dynamicParams = false` y `generateStaticParams` a partir de los slugs de `caps`, por lo que no se pueden agregar slugs dinámicos sin tocar ese archivo. La identidad visual y los existentes archivos de imagen no se modifican.

## Goals / Non-Goals

**Goals:**
- Que el detalle de producto en web desktop presente la misma jerarquía de contenidos que en móvil: encabezado, galería, acciones y sección de diseño.
- Agregar un selector de color de gorra que refleje la elección en la imagen principal, el estudio 3D y el enlace de personalización.
- Conservar rutas, slugs, metadatos y `dynamicParams = false` sin cambios.

**Non-Goals:**
- No se rediseña la identidad visual ni se crean nuevas imágenes de producto.
- No se modifica el modelo GLB ni la geometría del estudio 3D.
- No se agregan pagos, carrito ni Supabase.

## Decisions

- **Reutilizar `ProductSelection` para el color activo**: el contexto de selección ya expone `sku` y `select(sku)`, por lo que el selector de color usará ese mismo estado en lugar de crear uno nuevo. Alternativa considerada: un estado independiente de color, pero se descarta porque duplicaría la fuente de verdad con el estudio 3D y la personalización.
- **Derivar la imagen y el `studioColor` de la variante seleccionada**: `ProductExperience` ya lee `studioVariantColor` a partir del `sku` activo; el selector solo cambiará el `sku` y el resto se actualiza por derivación.
- **Mantener el layout actual como base y ajustar la jerarquía de secciones**: en lugar de reemplazar la página por un componente móvil, se reordena el contenido existente de `/producto/[slug]` para que coincida con la presentación móvil. Esto evita duplicar componentes y preserva los metadatos y la suspense boundary actuales.
- **No tocar `generateStaticParams` ni `dynamicParams`**: las rutas y slugs se conservan tal como están.

## Risks / Trade-offs

- [El selector de color podría entrar en conflicto con el estado inicial de `ProductSelection`, que elige la variante cuya imagen coincide con `productImage(product)`] → Mitigación: el selector inicia con el mismo `sku` que `ProductSelection` resuelve al cargar.
- [Algunas variantes tienen `estado: "provisional"` y sus imágenes son PNG generados localmente] → Mitigación: el selector muestra solo variantes `disponible: true` y se documenta que los colores provisionales no son renders comerciales definitivos (ver LESSONS.md).
