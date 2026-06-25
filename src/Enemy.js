import { TILE_SIZE } from './World.js';
import { findNextStep, isAdjacent, DIRECTIONS } from './GridMovement.js';

const GOBLIN_SPRITES = {
  up: 'https://imgur.com/85wBnPn.png',
  down: 'https://imgur.com/tLeyOWE.png',
  left: 'https://imgur.com/TpYpmCL.png',
  right: 'https://imgur.com/wlAiBtf.png',
};

const MOVE_DELTA = {
  up: { col: 0, row: -1 },
  down: { col: 0, row: 1 },
  left: { col: -1, row: 0 },
  right: { col: 1, row: 0 }
};

export default class Enemy {
  constructor({ col, row, type = 'dagger' }) {
    this.col = col;
    this.row = row;
    this.x = col * TILE_SIZE + TILE_SIZE / 2;
    this.y = row * TILE_SIZE + TILE_SIZE / 2;
    this.type = type;
    this.maxHealth = type === 'lance' ? 56 : 42;
    this.health = this.maxHealth;
    this.damage = type === 'lance' ? 7 : 5;
    this.attackInterval = type === 'lance' ? 0.95 : 0.75;
    this.attackCooldown = 0.45;
    this.moveDuration = 0.28;
    this.moveTimer = 0;
    this.fromX = this.x;
    this.fromY = this.y;
    this.toX = this.x;
    this.toY = this.y;
    this.isMoving = false;
    this.thinkTimer = 0;
    this.thinkInterval = 0.35;
    this.animationTime = 0;
    this.currentDirection = 'down';

    this.images = {};
    Object.keys(GOBLIN_SPRITES).forEach((key) => {
      this.images[key] = new Image();
      this.images[key].src = GOBLIN_SPRITES[key];
    });
  }

  occupiesTile(col, row) {
    if (this.isMoving) {
      return this.col === col && this.row === row;
    }
    return this.col === col && this.row === row;
  }

  getBlockedTiles(otherEnemies) {
    const blocked = new Set();
    otherEnemies.forEach((other) => {
      if (other !== this) {
        blocked.add(`${other.col},${other.row}`);
      }
    });
    return blocked;
  }

  update(delta, player, world, otherEnemies) {
    this.animationTime += delta;
    this.attackCooldown = Math.max(0, this.attackCooldown - delta);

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
      }
    } else {
      this.thinkTimer += delta;
      if (this.thinkTimer >= this.thinkInterval) {
        this.thinkTimer = 0;
        this.decideMove(player, world, otherEnemies);
      }
    }

    let damageDealt = 0;
    const adjacent = isAdjacent(this.col, this.row, player.col, player.row);
    if (adjacent && this.attackCooldown <= 0) {
      damageDealt = this.damage;
      this.attackCooldown = this.attackInterval;
    } else if (!adjacent) {
      this.attackCooldown = Math.max(0.45, this.attackCooldown);
    }

    return damageDealt;
  }

  decideMove(player, world, otherEnemies) {
    const blocked = this.getBlockedTiles(otherEnemies);
    blocked.add(`${player.col},${player.row}`);

    if (isAdjacent(this.col, this.row, player.col, player.row)) {
      this.facePosition(player.col, player.row);
      return;
    }

    let direction = findNextStep(this.col, this.row, player.col, player.row, world, blocked);

    if (!direction) {
      direction = this.findAlternativeStep(player, world, otherEnemies);
    }

    if (!direction) {
      return;
    }

    this.tryMove(direction, world, otherEnemies);
  }

  findAlternativeStep(player, world, otherEnemies) {
    const options = DIRECTIONS.map((dir) => dir.name);
    const shuffled = options.sort(() => Math.random() - 0.5);
    let bestDir = null;
    let bestDist = Infinity;

    shuffled.forEach((dirName) => {
      const delta = MOVE_DELTA[dirName];
      const nextCol = this.col + delta.col;
      const nextRow = this.row + delta.row;

      if (!world.isWalkable(nextCol, nextRow)) {
        return;
      }

      if (otherEnemies.some((other) => other !== this && other.col === nextCol && other.row === nextRow)) {
        return;
      }

      const dist = Math.abs(player.col - nextCol) + Math.abs(player.row - nextRow);
      if (dist < bestDist) {
        bestDist = dist;
        bestDir = dirName;
      }
    });

    return bestDir;
  }

  tryMove(direction, world, otherEnemies) {
    if (this.isMoving) {
      return;
    }

    const delta = MOVE_DELTA[direction];
    const nextCol = this.col + delta.col;
    const nextRow = this.row + delta.row;

    if (!world.isWalkable(nextCol, nextRow)) {
      return;
    }

    if (otherEnemies.some((other) => other !== this && other.occupiesTile(nextCol, nextRow))) {
      return;
    }

    this.currentDirection = this.toCardinal(direction);
    this.fromX = this.x;
    this.fromY = this.y;
    this.toX = nextCol * TILE_SIZE + TILE_SIZE / 2;
    this.toY = nextRow * TILE_SIZE + TILE_SIZE / 2;
    this.col = nextCol;
    this.row = nextRow;
    this.moveTimer = 0;
    this.isMoving = true;
  }

  toCardinal(direction) {
    if (direction.includes('Left')) return 'left';
    if (direction.includes('Right')) return 'right';
    if (direction.includes('up')) return 'up';
    if (direction.includes('down')) return 'down';
    return direction;
  }

  facePosition(targetCol, targetRow) {
    const dx = targetCol - this.col;
    const dy = targetRow - this.row;
    if (Math.abs(dx) > Math.abs(dy)) {
      this.currentDirection = dx > 0 ? 'right' : 'left';
    } else {
      this.currentDirection = dy > 0 ? 'down' : 'up';
    }
  }

  intersectsAttack(attack) {
    return this.col === attack.col && this.row === attack.row;
  }

  takeDamage(amount) {
    this.health = Math.max(0, this.health - amount);
  }

  draw(ctx) {
    ctx.save();
    ctx.translate(this.x, this.y);

    ctx.fillStyle = 'rgba(0, 0, 0, 0.2)';
    ctx.beginPath();
    ctx.ellipse(0, 22, 18, 7, 0, 0, Math.PI * 2);
    ctx.fill();

    const img = this.images[this.currentDirection] || this.images.down;
    if (!img.complete || img.width === 0) {
      ctx.fillStyle = '#6ba64d';
      ctx.fillRect(-16, -24, 32, 40);
      ctx.restore();
      return;
    }

    const bounceY = this.isMoving ? Math.abs(Math.sin(this.animationTime * 14)) * 1.5 : 0;
    const w = 52;
    const h = 52;
    const splitY = 0.6;
    const cropBottom = 0.05;

    ctx.drawImage(
      img,
      0, 0, img.width, img.height * splitY,
      -w / 2, -h / 2 - bounceY, w, h * splitY
    );
    ctx.drawImage(
      img, 0, img.height * splitY, img.width * 0.5, img.height * (1 - splitY - cropBottom),
      -w / 2, -h / 2 + (h * splitY) - bounceY - 1, w / 2, h * (1 - splitY - cropBottom)
    );
    ctx.drawImage(
      img, img.width * 0.5, img.height * splitY, img.width * 0.5, img.height * (1 - splitY - cropBottom),
      0, -h / 2 + (h * splitY) - bounceY - 1, w / 2, h * (1 - splitY - cropBottom)
    );

    if (this.health < this.maxHealth) {
      const barW = 36;
      const ratio = this.health / this.maxHealth;
      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      ctx.fillRect(-barW / 2, -34, barW, 5);
      ctx.fillStyle = ratio > 0.35 ? '#6ecf4a' : '#e05555';
      ctx.fillRect(-barW / 2, -34, barW * ratio, 5);
    }

    ctx.restore();
  }
}
