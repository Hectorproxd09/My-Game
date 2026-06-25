import Player, { SWORDS } from './Player.js';
import LevelManager from './LevelManager.js';
import UIManager from './UIManager.js';
import World, { TILE_SIZE } from './World.js';
import DamageEffects from './DamageEffects.js';

const coinImg = new Image();
coinImg.src = './assets/coin.png';

const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');
const ui = new UIManager();
const levelManager = new LevelManager();

const state = {
  world: null,
  player: null,
  enemies: [],
  coins: [],
  floatingTexts: [],
  damageEffects: new DamageEffects(),
  score: 0,
  paused: false,
  gameOver: false,
  gameOverReason: '',
  lastTime: 0,
  camera: { x: 0, y: 0 },
  input: {
    up: false,
    down: false,
    left: false,
    right: false
  }
};

const shopPanel = document.getElementById('shop-panel');
const shopCoinsText = document.getElementById('shop-coins-text');
const shopItemsContainer = document.getElementById('shop-items');
const closeShopBtn = document.getElementById('close-shop-btn');
let isPostWave = false;

function resizeCanvas() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  if (state.world && state.player) {
    state.world = World.fromCanvas(canvas.width, canvas.height);
    const centerCol = Math.floor(state.world.cols / 2);
    const centerRow = Math.floor(state.world.rows / 2);
    state.player.col = centerCol;
    state.player.row = centerRow;
    state.player.x = centerCol * TILE_SIZE + TILE_SIZE / 2;
    state.player.y = centerRow * TILE_SIZE + TILE_SIZE / 2;
    state.player.fromX = state.player.x;
    state.player.fromY = state.player.y;
    state.player.toX = state.player.x;
    state.player.toY = state.player.y;
    state.player.isMoving = false;
  }
}

// Eliminada la función spawnInitialEnemies, ahora se spawnearán por oleadas gradualmente.

function updateCamera() {
  const targetX = state.player.x - canvas.width / 2;
  const targetY = state.player.y - canvas.height / 2;
  state.camera = state.world.clampCamera(targetX, targetY, canvas.width, canvas.height);
}

function handleAttack(event) {
  if (!state.player || state.paused || state.gameOver) {
    return;
  }

  if (event && typeof event.clientX === 'number') {
    const rect = canvas.getBoundingClientRect();
    const pointerX = event.clientX - rect.left + state.camera.x;
    const pointerY = event.clientY - rect.top + state.camera.y;
    state.player.faceToward(pointerX, pointerY);
  }

  const attack = state.player.tryAttack();
  if (!attack) {
    return;
  }

  for (let i = state.enemies.length - 1; i >= 0; i -= 1) {
    const enemy = state.enemies[i];
    if (!enemy.intersectsAttack(attack)) {
      continue;
    }

    enemy.takeDamage(attack.damage);
    state.damageEffects.spawn(enemy.x, enemy.y - 4);

    if (enemy.health <= 0) {
      state.enemies.splice(i, 1);
      state.score += enemy.type === 'lance' ? 22 : 14;
      levelManager.registerEnemyDeath();

      // Drop de monedas
      const dropVal = enemy.type === 'lance' ?
        Math.floor(Math.random() * 3) + 3 : // 3-5 monedas
        Math.floor(Math.random() * 2) + 1;  // 1-2 monedas

      state.coins.push({
        col: enemy.col,
        row: enemy.row,
        x: enemy.x,
        y: enemy.y,
        value: dropVal,
        bounceTimer: Math.random() * Math.PI * 2
      });
    }
  }
}

function resetGame() {
  state.world = World.fromCanvas(canvas.width, canvas.height);
  const startCol = Math.floor(state.world.cols / 2);
  const startRow = Math.floor(state.world.rows / 2);
  state.player = new Player(startCol, startRow);
  state.enemies = [];
  state.coins = [];
  state.floatingTexts = [];
  state.damageEffects = new DamageEffects();
  state.score = 0;
  state.paused = false;
  state.gameOver = false;
  state.gameOverReason = '';
  levelManager.reset();
  updateCamera();
  ui.update(state.player, levelManager, state.score);
  ui.showGameOver(false);

  // Cerrar tienda en reinicio
  shopPanel.classList.remove('active');
  shopPanel.classList.add('hidden');
  isPostWave = false;
}

function endGame(reason) {
  state.paused = true;
  state.gameOver = true;
  state.gameOverReason = reason;
  ui.showGameOver(true, reason);
}

function updateEntities(delta) {
  state.player.update(delta, state.input, state.world, state.enemies);

  state.enemies.forEach((enemy) => {
    const damage = enemy.update(delta, state.player, state.world, state.enemies);
    if (damage > 0) {
      state.player.takeDamage(damage);
      state.damageEffects.spawn(state.player.x, state.player.y - 4);
    }
  });

  state.damageEffects.update(delta);

  // Spawneo controlado por oleadas
  if (levelManager.canSpawnEnemy(state.enemies.length)) {
    state.enemies.push(levelManager.spawnEnemy(state.world));
    levelManager.registerEnemySpawn();
  }

  // Actualizar monedas (animación de bote)
  state.coins.forEach((coin) => {
    coin.bounceTimer += delta * 6;
  });

  // Colisión y recolección de monedas
  for (let i = state.coins.length - 1; i >= 0; i -= 1) {
    const coin = state.coins[i];
    if (coin.col === state.player.col && coin.row === state.player.row) {
      state.player.coins += coin.value;
      state.floatingTexts.push({
        x: coin.x,
        y: coin.y - 12,
        text: `+${coin.value}`,
        color: '#ffd700',
        timer: 0,
        duration: 0.8
      });
      state.coins.splice(i, 1);
    }
  }

  // Actualizar textos flotantes
  state.floatingTexts.forEach((ft) => {
    ft.timer += delta;
    ft.y -= delta * 24; // Flota hacia arriba
  });
  state.floatingTexts = state.floatingTexts.filter((ft) => ft.timer < ft.duration);

  updateCamera();

  if (state.player.health <= 0) {
    endGame('Has caído en batalla. Pulsa R para reintentar.');
  }
}

function drawScene() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#5bc44a';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.save();
  ctx.translate(-state.camera.x, -state.camera.y);

  state.world.draw(ctx, state.camera.x, state.camera.y, canvas.width, canvas.height);
  
  // Dibujar monedas
  state.coins.forEach((coin) => {
    if (coinImg.complete && coinImg.width > 0) {
      const bounceY = Math.sin(coin.bounceTimer) * 4;
      ctx.drawImage(coinImg, coin.x - 16, coin.y - 16 + bounceY, 32, 32);
    } else {
      ctx.fillStyle = '#ffd700';
      ctx.beginPath();
      ctx.arc(coin.x, coin.y, 8, 0, Math.PI * 2);
      ctx.fill();
    }
  });

  state.enemies.forEach((enemy) => enemy.draw(ctx));
  state.player.draw(ctx);
  state.damageEffects.draw(ctx);

  // Dibujar textos flotantes
  state.floatingTexts.forEach((ft) => {
    ctx.save();
    ctx.fillStyle = ft.color;
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 3;
    ctx.font = '10px "Press Start 2P"';
    ctx.textAlign = 'center';
    ctx.globalAlpha = 1 - (ft.timer / ft.duration);
    ctx.strokeText(ft.text, ft.x, ft.y);
    ctx.fillText(ft.text, ft.x, ft.y);
    ctx.restore();
  });

  ctx.restore();
}

function gameLoop(timestamp) {
  if (!state.lastTime) {
    state.lastTime = timestamp;
  }

  const delta = Math.min(0.05, (timestamp - state.lastTime) / 1000);
  state.lastTime = timestamp;

  if (!state.paused) {
    updateEntities(delta);
    levelManager.update(delta, () => {
      // Oleada Completada!
      const bonus = 15 + levelManager.level * 5;
      state.player.coins += bonus;
      state.floatingTexts.push({
        x: state.player.x,
        y: state.player.y - 20,
        text: `¡OLEADA ${levelManager.level} COMPLETADA!`,
        color: '#ffd700',
        timer: 0,
        duration: 1.8
      });
      state.floatingTexts.push({
        x: state.player.x,
        y: state.player.y,
        text: `+${bonus} Monedas`,
        color: '#ffd700',
        timer: 0,
        duration: 1.8
      });

      state.paused = true;
      setTimeout(() => {
        openShop(true);
      }, 1000);
    });
    ui.update(state.player, levelManager, state.score);
  }

  drawScene();
  requestAnimationFrame(gameLoop);
}

window.addEventListener('resize', resizeCanvas);
window.addEventListener('mousedown', handleAttack);
window.addEventListener('keydown', (event) => {
  switch (event.code) {
    case 'KeyW':
    case 'ArrowUp':
      state.input.up = true;
      break;
    case 'KeyS':
    case 'ArrowDown':
      state.input.down = true;
      break;
    case 'KeyA':
    case 'ArrowLeft':
      state.input.left = true;
      break;
    case 'KeyD':
    case 'ArrowRight':
      state.input.right = true;
      break;
    case 'Space':
      event.preventDefault();
      handleAttack();
      break;
    case 'KeyR':
      if (state.gameOver) {
        resetGame();
      }
      break;
    default:
      break;
  }
});
window.addEventListener('keyup', (event) => {
  switch (event.code) {
    case 'KeyW':
    case 'ArrowUp':
      state.input.up = false;
      break;
    case 'KeyS':
    case 'ArrowDown':
      state.input.down = false;
      break;
    case 'KeyA':
    case 'ArrowLeft':
      state.input.left = false;
      break;
    case 'KeyD':
    case 'ArrowRight':
      state.input.right = false;
      break;
    default:
      break;
  }
});

// Funciones de la tienda de espadas
function openShop(postWave = false) {
  isPostWave = postWave;
  state.paused = true;
  shopPanel.classList.add('active');
  shopPanel.classList.remove('hidden');

  if (isPostWave) {
    closeShopBtn.textContent = 'Siguiente Oleada';
  } else {
    closeShopBtn.textContent = 'Cerrar';
  }

  renderShop();
}

function closeShop() {
  shopPanel.classList.remove('active');
  shopPanel.classList.add('hidden');

  if (isPostWave) {
    // Autocobrar monedas en el suelo al pasar de oleada
    state.coins.forEach((coin) => {
      state.player.coins += coin.value;
    });
    state.coins = [];

    levelManager.level += 1;
    levelManager.startWave();
    isPostWave = false;
  }

  state.paused = false;
  state.lastTime = 0; // Reiniciar timer para evitar saltos bruscos
}

function renderShop() {
  shopCoinsText.textContent = state.player.coins;
  shopItemsContainer.innerHTML = '';

  Object.keys(SWORDS).forEach((key) => {
    const sword = SWORDS[key];
    const isPurchased = state.player.purchasedSwords.includes(key);
    const isEquipped = state.player.equippedSword === key;

    const card = document.createElement('div');
    card.className = 'shop-item-card';

    // Preview
    const previewDiv = document.createElement('div');
    previewDiv.className = 'shop-item-preview';
    const canvasPreview = document.createElement('canvas');
    canvasPreview.width = 52;
    canvasPreview.height = 52;
    previewDiv.appendChild(canvasPreview);

    const previewCtx = canvasPreview.getContext('2d');
    const drawPreview = () => {
      previewCtx.clearRect(0, 0, 52, 52);
      const img = state.player.images.down;
      if (img && img.complete && img.width > 0) {
        previewCtx.save();
        if (sword.filter && sword.filter !== 'none') {
          previewCtx.filter = sword.filter;
        }
        previewCtx.drawImage(img, 0, 0, 52, 52);
        previewCtx.restore();
      } else {
        previewCtx.fillStyle = sword.color || '#fff';
        previewCtx.fillRect(16, 16, 20, 20);
      }
    };

    if (state.player.images.down.complete) {
      drawPreview();
    } else {
      state.player.images.down.onload = drawPreview;
    }

    const detailsDiv = document.createElement('div');
    detailsDiv.className = 'shop-item-details';

    const nameP = document.createElement('h3');
    nameP.className = 'shop-item-name';
    nameP.textContent = sword.name;

    const statsP = document.createElement('p');
    statsP.className = 'shop-item-stats';
    statsP.textContent = `Daño: ${sword.damage} ${sword.price > 0 && !isPurchased ? `| Costo: ${sword.price}` : ''}`;

    detailsDiv.appendChild(nameP);
    detailsDiv.appendChild(statsP);

    const actionsDiv = document.createElement('div');
    actionsDiv.className = 'shop-item-actions';

    const actionBtn = document.createElement('button');
    actionBtn.className = 'shop-btn';

    if (isEquipped) {
      actionBtn.classList.add('equipped');
      actionBtn.textContent = 'Equipado';
      actionBtn.disabled = true;
    } else if (isPurchased) {
      actionBtn.classList.add('equip');
      actionBtn.textContent = 'Equipar';
      actionBtn.onclick = () => {
        state.player.equippedSword = key;
        state.player.swordDamage = sword.damage;
        renderShop();
      };
    } else {
      actionBtn.classList.add('buy');
      actionBtn.textContent = `Comprar (${sword.price})`;
      if (state.player.coins < sword.price) {
        actionBtn.disabled = true;
        actionBtn.style.opacity = '0.5';
        actionBtn.style.cursor = 'not-allowed';
      } else {
        actionBtn.onclick = () => {
          state.player.coins -= sword.price;
          state.player.purchasedSwords.push(key);
          state.player.equippedSword = key;
          state.player.swordDamage = sword.damage;
          renderShop();
          ui.update(state.player, levelManager, state.score);
        };
      }
    }

    actionsDiv.appendChild(actionBtn);

    card.appendChild(previewDiv);
    card.appendChild(detailsDiv);
    card.appendChild(actionsDiv);

    shopItemsContainer.appendChild(card);
  });
}

document.addEventListener('DOMContentLoaded', () => {
  resizeCanvas();

  // Setup de botones de tienda
  document.getElementById('open-shop-btn').addEventListener('click', () => {
    if (!state.paused && !state.gameOver) {
      openShop(false);
    }
  });

  closeShopBtn.addEventListener('click', () => {
    closeShop();
  });

  resetGame();
  requestAnimationFrame(gameLoop);
});
