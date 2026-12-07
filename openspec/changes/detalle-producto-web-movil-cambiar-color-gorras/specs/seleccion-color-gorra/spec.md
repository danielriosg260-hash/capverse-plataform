# Spec Delta

## Purpose

Permite al comprador elegir el color de la gorra directamente desde el detalle de producto, actualizando la imagen, el estudio 3D y el enlace de personalización según la variante seleccionada.

## ADDED Requirements

### Requirement: Selector de color de gorra en el detalle

El sistema SHALL mostrar en el detalle de producto un control de selección de color con todas las variantes definidas para el producto, indicando cuál está activa y cuáles están disponibles.

#### Scenario: Usuario ve los colores disponibles

- **WHEN** el usuario abre la ficha de un producto que tiene varias variantes de color
- **THEN** el sistema muestra una opción seleccionable por cada variante de color con su nombre y estado de disponibilidad

### Requirement: Cambio de color actualiza imagen y estudio 3D

El sistema SHALL cambiar la imagen mostrada, el color del estudio 3D y la URL de personalización cuando el usuario selecciona una variante de color distinta.

#### Scenario: Usuario selecciona otro color de gorra

- **WHEN** el usuario selecciona una variante de color disponible en el selector de la ficha
- **THEN** el sistema actualiza la imagen principal al de esa variante, aplica su color de estudio 3D y construye el enlace de personalización con el color seleccionado
