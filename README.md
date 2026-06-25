# Mystic Arena

Prototipo de un juego web tipo top-down arena survival con estética de calabozo mágico. Está diseñado como una base orientada a objetos para luego reemplazar figuras geométricas de prueba por sprites reales.

## Instalación

```bash
npm install
```

## Ejecución

```bash
npm start
```

## Estructura

- `main.js` — arranque de Electron.
- `src/index.html` — lienzo principal y HUD.
- `src/style.css` — estilos retro y mágicos.
- `src/game.js` — bucle principal y lógica de juego.
- `src/Player.js` — clase del jugador.
- `src/Enemy.js` — clase de enemigos.
- `src/Projectile.js` — clase de proyectiles.
- `src/LevelManager.js` — temporizador y generación de hordas.
- `src/UIManager.js` — actualización de HUD y menú.
