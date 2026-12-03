# Lessons Learned — CAPVERSE Mobile

- Expo SDK 58 usa `src/app` como raíz de rutas; `expo-router/entry` resuelve las pantallas desde ahí sin configuración extra.
- La barra de pestañas personalizada recibe `navigateToTab` en `BottomTabBarProps` de `expo-router/js-tabs`. No asumir la API de `navigation.emit` de otras versiones.
- React Native 0.88 eliminó `StyleSheet.absoluteFillObject` de sus tipos; usar `StyleSheet.absoluteFill`.
- `expo-image` tipa `contentPosition` como objeto o palabras clave; `"62% center"` no compila. Usar `"center"` u objeto `{ left: "62%" }` si hace falta.
- En SDK 58, `app.json` rechaza `newArchEnabled`, `edgeToEdgeEnabled` y `splash` de nivel superior. El splash va en el plugin `expo-splash-screen`.
- Desde `src/features/catalogue`, un activo en `assets/images` requiere `../../../assets/images/...`; Metro falla en el export si la ruta queda corta.
- Mantener las imágenes de producto empaquetadas evita depender de la web y funciona en Expo Go sin red externa.
- El proveedor de catálogo debe alimentar también el rail de Inicio; de lo contrario el stock/texto remoto no se refleja en la portada.
- Las rutas `imagen` de variantes deben construirse con el id de producto (`urban-001`) y el slug del PNG provisional, no con el prefijo del SKU (`urban`).
- Zustand + AsyncStorage persiste como JSON en `localStorage` en web; sirve para verificar carrito, favoritos y diseños con Chrome headless sin mocks.
- Reanimated muta `sharedValue.value` dentro de worklets; la regla `react-hooks/immutability` y `set-state-in-effect` producen falsos positivos en este patrón. Se desactivaron en `eslint.config.js` con comentario, no de forma global al monorepo.
- Los temporizadores anidados de un toast deben guardarse en una variable externa al callback; devolver `clearTimeout` desde dentro de `setTimeout` no limpia nada.
- Chrome headless en Windows impone un ancho mínimo de ventana (~500 px). Para probar móvil hay que usar `Emulation.setDeviceMetricsOverride` (390 × 844) por CDP.
- Al probar rutas del export web, el servidor estático debe devolver `index.html` para rutas desconocidas; así Expo Router resuelve el 404 de marca y las rutas profundas.
- No ejecutar `npm audit fix --force` en un proyecto Expo: puede romper el conjunto de versiones que `expo install` mantiene compatible.
- Mantener `.env` en `.gitignore`; solo `.env.example` se versiona. Nunca incluir `service_role` ni claves privadas en una app cliente.
- La recuperación de contraseña con `capverse://cuenta` necesita un development build; en Expo Go se pueden probar login y registro, pero el retorno del deep link no es representativo.
