# Proposal

## Why

El detalle de producto en web (ruta `/producto/[slug]`) usa un layout editorial distinto al de móvil, lo que genera una experiencia inconsistente entre dispositivos. Además, el usuario no puede cambiar el color de la gorra directamente desde la ficha de producto; solo ve la variante seleccionada al cargar. Unificar el detalle web con la versión móvil y agregar un selector de color mejora la coherencia de la marca y permite al comprador elegir el acabado antes de personalizar o comprar.

## What Changes

- Unificar el layout del detalle de producto en web para que coincida con la presentación y el comportamiento de la versión móvil (jerarquía de contenidos, galería, acciones y sección de diseño).
- Agregar un selector de color de gorra en el detalle de producto que permita elegir entre las variantes definidas en `data/caps.ts` y reflejar la elección en la imagen, el estudio 3D y el enlace de personalización.
- Mantener la navegación, metadatos y rutas existentes sin modificaciones (rutas, slugs y `dynamicParams` se conservan).

## Capabilities

### New Capabilities

- `detalle-producto-movil`: Paridad del detalle de producto entre web desktop y móvil; define cómo se renderizan galería, información, acciones de compra y sección de diseño en la ruta `/producto/[slug]`.
- `seleccion-color-gorra`: Selección de color/variante de gorra desde el detalle de producto; actualiza la imagen mostrada, el color del estudio 3D y la URL de personalización según la variante elegida.

### Modified Capabilities

- (none)

## Impact

- `app/producto/[slug]/page.tsx` y componentes de detalle (`ProductExperience`, `ProductSelection`, `ProductGallery`, `ProductActions`).
- `data/caps.ts` (variantes y colores de cada gorra) y `data/catalogo.ts` (`productImage`, `colorName`).
- No se tocan rutas, slugs, `generateStaticParams`, `dynamicParams` ni el modelo GLB.
