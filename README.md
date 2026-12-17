# Lights Out Web

Puzzle Lights Out hecho con Angular 18. Al tocar una celda cambian ella y sus vecinas; el objetivo es apagar todas las luces con la menor cantidad de toques.

## Características

- **Tableros siempre resolubles** de 3×3 a 7×7, en dos modos:
  - *Classic*: cambia la celda y las de arriba, abajo, izquierda y derecha.
  - *Variant*: cambia toda la fila y la columna.
- **Mínimo de movimientos** calculado con eliminación gaussiana en GF(2), y **estrellas** según qué tan cerca quedaste.
- **Pista** (marca una celda de la solución óptima desde el estado actual), **deshacer** y **reiniciar**.
- **Cronómetro**, récords de movimientos y de tiempo por tamaño y modo, e historial de partidas (por usuario, en `localStorage`).
- **Desafío diario**: el mismo 5×5 para todos los jugadores en cada fecha.
- **Compartir resultado** como texto con emojis.
- Responsive, navegable con teclado (flechas, Enter/Espacio, Ctrl+Z) y con vibración en el celular.
- **PWA**: se puede instalar y jugar sin conexión.

## Desarrollo

```bash
npm install
npm start          # http://localhost:4200
```

## Tests

```bash
npm test                                                  # abre Chrome en modo watch
npx ng test --watch=false --browsers=ChromeHeadlessCI     # una sola corrida, sin ventana
```

La lógica del juego está en `src/app/game/engine.ts` (sin Angular) y se testea en `engine.spec.ts`.

## Build y deploy

```bash
npm run build      # genera dist/lights-out-web/browser
```

El workflow `.github/workflows/deploy.yml` corre los tests en cada push y PR, y publica en GitHub Pages cada push a `main`.
Para activarlo: **Settings → Pages → Source: GitHub Actions**.

## Estructura

```
src/app/
├── game/engine.ts                 # reglas, solver, generador, desafío diario, estrellas
├── services/record-service.service.ts  # récords e historial (signals + localStorage)
└── components/
    ├── config-form/               # usuario, tamaño, modo, desafío diario
    ├── board/                     # tablero, cronómetro, deshacer, pista, teclado
    └── records-panel/             # tabla de récords e historial
```
