# CAP DASH

Juego independiente de CAPVERSE ARCADE. Usa Phaser 4.2.1, TypeScript y Vite 8.4.1. Esta carpeta mantiene el único código fuente del motor; Web y Mobile no necesitan instalar Phaser.

## Requisitos y comandos

Node.js 22.12+ y npm. En PowerShell, desde la raíz del repositorio:

```powershell
cd game
npm ci
npm run dev
```

Abre `http://127.0.0.1:5173`. Para crear y revisar el paquete estático:

```powershell
npm run build
npm run preview
```

La vista previa de producción queda en `http://127.0.0.1:4173`.

Pruebas del motor, tipos y navegador:

```powershell
npm test
npm run typecheck
npm run test:browser
npm run test:performance
```

`npm run test:browser` crea la build y juega una sesión real en Chrome para escritorio y móvil emulado. Si Playwright no encuentra un navegador instalado: `npx playwright install chromium`.

## Controles

- Espacio / ↑: saltar. ↓: deslizar. Shift: dash. P / Escape: pausa.
- CAP RUSH: ← / → o A / D para cambiar entre tres carriles.
- Poderes: 1 escudo, 2 imán, 3 limpieza, 4 reparación.
- En móvil: botones en pantalla y gestos sobre la pista.

CAP RUN ignora el cambio de carril: es una ruta lateral automática. A 750 m cambia a CAP RUSH; la campaña Urban Streets termina en 1.500 m. La resistencia y suciedad son barras separadas. El progreso personal se guarda localmente.

## Alcance de campaña

La definición completa de 10.000 m, seis mundos, doce etapas, cuatro modalidades y tres jefes está en `src/core/campaign.ts` y `CAP-DASH-MASTER.md`. Solo las dos etapas de Urban Streets están marcadas jugables. Los demás mundos y CAP FLY/CAP BOSS son planes, no accesos falsos.

## Recursos offline

La build empaca Phaser y tipografías localmente, incluye el rig vectorial provisional y no hace peticiones externas. `dist/` se puede servir desde una ruta propia o empaquetar junto a una WebView local. DASH será reemplazado al recibir el arte; ver `public/assets/characters/dash/README.md`.

## Integración reservada

## Calidad y diagnóstico

El selector ofrece Automática, baja (640×360), media (960×540) y alta (1280×720). La selección automática usa WebGL, procesadores, memoria disponible, DPR, entrada táctil y GPU integrada. F3 abre FPS actual y promedio, tiempos de frame y p95, renderer, resolución, DPR, calidad, objetos, partículas y avance de simulación.

`npm run test:performance` reconstruye y mide los tres tamaños en Chrome con la misma ventana de 1280×720; también verifica el panel F3, la simulación activa y que los recursos se sirvan desde el paquete local.

- Next.js puede servir el contenido de `dist/` bajo una ruta aislada. No se copia el código del juego a `web/`.
- React Native puede abrir la misma build dentro de una WebView dedicada a CAP DASH.
- La interfaz versionada `src/integrations/hostBridge.ts` define mensajes de progreso. El host conserva autenticación y credenciales; el juego nunca recibe tokens ni claves. No hay sincronización remota implementada en esta fase.

No se ha hecho commit ni push. La integración definitiva a las portadas de Web/Mobile queda reservada.
