# Spec Delta

## Purpose

Garantiza que el detalle de producto en web desktop presente la misma jerarquía de contenidos, galería, acciones y sección de diseño que la versión móvil, para una experiencia consistente entre dispositivos.

## ADDED Requirements

### Requirement: Layout del detalle igual al móvil en web

El sistema SHALL renderizar el detalle de producto en la ruta `/producto/[slug]` de web usando el mismo orden y agrupación de secciones que en móvil: encabezado de edición y nombre, galería principal, acciones del producto y favoritos, sección de diseño con frase editorial y descripción, y atributos de silueta y colección.

#### Scenario: Usuario abre la ficha de producto en desktop

- **WHEN** el usuario navega a `/producto/urban-cap-classic` desde un viewport de escritorio
- **THEN** el sistema muestra el encabezado con edición y nombre, seguido de la galería de producto, las acciones de producto y el botón de favorito, y luego la sección de diseño con frase editorial, descripción, silueta y colección

### Requirement: Galería y estudio 3D conservan su comportamiento

El sistema SHALL mantener el alternar entre galería editorial y estudio 3D, y el enlace "Personalizar mi gorra", tal como existen actualmente en el detalle de producto.

#### Scenario: Usuario alterna galería y estudio 3D

- **WHEN** el usuario hace clic en "Explorar en 3D" en la ficha de un producto con estudio
- **THEN** el sistema oculta la galería editorial y muestra el estudio 3D con el color de la variante seleccionada
