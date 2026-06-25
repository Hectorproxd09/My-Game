import { TILE_SIZE } from './World.js';

const SPRITES = {
  down: './assets/warrior-down.png',
  up: './assets/warrior-up.png',
  right: './assets/warrior-right.png',
  left: './assets/warrior-left.png'
};

const DIRECTIONS = {
  up: { col: 0, row: -1 },
  down: { col: 0, row: 1 },
  left: { col: -1, row: 0 },
  right: { col: 1, row: 0 }
};

export default class Player {
  constructor(col, row) {
    this.col = col;
    this.row = row;
    this.x = col * TILE_SIZE + TILE_SIZE / 2;
    this.y = row * TILE_SIZE + TILE_SIZE / 2;
    this.size = 40;
    this.moveDuration = 0.24;
    this.moveTimer = 0;
    this.fromX = this.x;
    this.fromY = this.y;
    this.toX = this.x;
    this.toY = this.y;
    this.isMoving = false;
    this.queuedDirection = null;

    this.maxHealth = 100;
    this.health = this.maxHealth;
    this.swordDamage = 14;
    this.attackCooldown = 0;
    this.attackCooldownMax = 0.38;

    this.coins = 0;
    this.purchasedSwords = ['initial'];
    this.equippedSword = 'initial';
    this.timeSinceLastDamage = 5.0;

    this.images = {};
    Object.keys(SPRITES).forEach((key) => {
      this.images[key] = new Image();
      this.images[key].src = SPRITES[key];
    });

    this.spriteWidth = 52;
    this.spriteHeight = 52;
    this.currentDirection = 'down';
    this.animationTimer = 0;
  }

  canMove() {
    return !this.isMoving;
  }

  tryMove(direction, world, enemies) {
    if (!this.canMove()) {
      this.queuedDirection = direction;
      return;
    }

    this.currentDirection = direction;
    const delta = DIRECTIONS[direction];
    const nextCol = this.col + delta.col;
    const nextRow = this.row + delta.row;

    if (!world.isWalkable(nextCol, nextRow)) {
      return;
    }

    if (enemies.some((enemy) => enemy.occupiesTile(nextCol, nextRow))) {
      return;
    }

    this.startMove(nextCol, nextRow);
  }

  startMove(nextCol, nextRow) {
    this.fromX = this.x;
    this.fromY = this.y;
    this.toX = nextCol * TILE_SIZE + TILE_SIZE / 2;
    this.toY = nextRow * TILE_SIZE + TILE_SIZE / 2;
    this.col = nextCol;
    this.row = nextRow;
    this.moveTimer = 0;
    this.isMoving = true;
  }

  update(delta, input, world, enemies) {
    this.attackCooldown = Math.max(0, this.attackCooldown - delta);
    this.timeSinceLastDamage += delta;

    // Regeneración pasiva lenta fuera de combate (5s sin recibir daño)
    if (this.timeSinceLastDamage >= 5.0 && this.health < this.maxHealth) {
      this.health = Math.min(this.maxHealth, this.health + 2.5 * delta);
    }

    if (this.isMoving) {
      this.moveTimer += delta;
      const t = Math.min(1, this.moveTimer / this.moveDuration);
      const eased = t * t * (3 - 2 * t);
      this.x = this.fromX + (this.toX - this.fromX) * eased;
      this.y = this.fromY + (this.toY - this.fromY) * eased;

      if (t >= 1) {
        this.x = this.toX;
        this.y = this.toY;
        this.isMoving = false;
        this.animationTimer = 0;

        if (this.queuedDirection) {
          const next = this.queuedDirection;
          this.queuedDirection = null;
          this.tryMove(next, world, enemies);
        } else if (input.up || input.down || input.left || input.right) {
          if (input.up) this.tryMove('up', world, enemies);
          else if (input.down) this.tryMove('down', world, enemies);
          else if (input.left) this.tryMove('left', world, enemies);
          else if (input.right) this.tryMove('right', world, enemies);
        }
      } else {
        this.animationTimer += delta;
      }
      return;
    }

    if (input.up) this.tryMove('up', world, enemies);
    else if (input.down) this.tryMove('down', world, enemies);
    else if (input.left) this.tryMove('left', world, enemies);
    else if (input.right) this.tryMove('right', world, enemies);
  }

  faceToward(targetX, targetY) {
    const dx = targetX - this.x;
    const dy = targetY - this.y;
    if (Math.abs(dx) > Math.abs(dy)) {
      this.currentDirection = dx > 0 ? 'right' : 'left';
    } else if (Math.abs(dy) > 0) {
      this.currentDirection = dy > 0 ? 'down' : 'up';
    }
  }

  tryAttack() {
    if (this.attackCooldown > 0) {
      return null;
    }

    this.attackCooldown = this.attackCooldownMax;
    const delta = DIRECTIONS[this.currentDirection];
    return {
      col: this.col + delta.col,
      row: this.row + delta.row,
      direction: this.currentDirection,
      x: (this.col + delta.col) * TILE_SIZE + TILE_SIZE / 2,
      y: (this.row + delta.row) * TILE_SIZE + TILE_SIZE / 2,
      damage: this.swordDamage
    };
  }

  takeDamage(amount) {
    this.health = Math.max(0, this.health - amount);
    this.timeSinceLastDamage = 0; // Reiniciar contador de fuera de combate al recibir daño
  }

  getAttackReadiness() {
    return 1 - this.attackCooldown / this.attackCooldownMax;
  }

  draw(ctx) {
    ctx.save();
    ctx.translate(this.x, this.y);

    ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
    ctx.beginPath();
    ctx.ellipse(0, 22, 18, 7, 0, 0, Math.PI * 2);
    ctx.fill();

    const img = this.images[this.currentDirection] || this.images.down;
    if (!img.complete || img.width === 0) {
      ctx.fillStyle = '#8b4513';
      ctx.fillRect(-16, -24, 32, 40);
      ctx.restore();
      return;
    }

    let bounceY = 0;
    if (this.isMoving) {
      bounceY = Math.abs(Math.sin(this.animationTimer * 14)) * 2;
    }

    const currentSword = SWORDS[this.equippedSword] || SWORDS.initial;
    if (currentSword.filter && currentSword.filter !== 'none') {
      ctx.filter = currentSword.filter;
    }

    ctx.drawImage(
      img,
      -this.spriteWidth / 2,
      -this.spriteHeight / 2 - bounceY,
      this.spriteWidth,
      this.spriteHeight
    );

    ctx.filter = 'none';

    ctx.restore();
  }
}

export const SWORDS = {
  initial: { id: 'initial', name: 'Espada Madera', damage: 14, price: 0, filter: 'none', color: '#8b5a2b' },
  copper: { id: 'copper', name: 'Espada Cobre', damage: 22, price: 40, filter: 'hue-rotate(35deg) saturate(1.6)', color: '#d46a3b' },
  iron: { id: 'iron', name: 'Espada Hierro', damage: 32, price: 100, filter: 'hue-rotate(200deg) saturate(1.2)', color: '#4a90d9' },
  mithril: { id: 'mithril', name: 'Espada Mithril', damage: 48, price: 250, filter: 'hue-rotate(100deg) saturate(1.8)', color: '#4caf50' },
  ruby: { id: 'ruby', name: 'Espada Rubí', damage: 70, price: 600, filter: 'hue-rotate(340deg) saturate(2)', color: '#e91e63' },
  obsidian: { id: 'obsidian', name: 'Espada Obsidiana', damage: 100, price: 1200, filter: 'hue-rotate(280deg) brightness(0.7) saturate(1.5)', color: '#9c27b0' }
};
