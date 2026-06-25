export const TILE_SIZE = 64;

const TILE = {
  GRASS: 0,
  GRASS_DARK: 1,
  DIRT: 2,
  STONE: 3,
  WATER: 4,
  TREE: 5,
  FLOWER: 6,
  SAND: 7,
  BUSH: 8
};

const PALETTE = {
  grass: ['#6fbf5a', '#5aad4f', '#78c96a', '#4f9a45'],
  grassDark: ['#4a8f42', '#3f8040', '#367038'],
  dirt: ['#a88442', '#9a7332', '#b8893f', '#7d5c28'],
  stone: ['#8a8a96', '#6e6e7a', '#5e5e6a', '#a8a8b4'],
  water: ['#4a90d9', '#3d7ec8', '#2f6aab', '#6ab0f0'],
  sand: ['#d4b86a', '#c4a456', '#b89348'],
  treeTrunk: ['#5c3a1e', '#6b4423', '#4a2e15'],
  treeLeaves: ['#2f7a32', '#3d9a42', '#256825', '#52b858', '#1e5a20'],
  flower: ['#e85d8a', '#f0c040', '#c77dff', '#ff8c55']
};

function hashNoise(x, y) {
  return Math.abs(Math.sin(x * 12.9898 + y * 78.233) * 43758.5453) % 1;
}

function pick(arr, x, y) {
  return arr[Math.floor(hashNoise(x, y) * arr.length) % arr.length];
}

export default class World {
  constructor(cols, rows) {
    this.cols = cols;
    this.rows = rows;
    this.tiles = new Array(cols * rows).fill(TILE.GRASS);
    this.generate();
  }

  static fromCanvas(width, height) {
    const cols = Math.max(32, Math.ceil(width / TILE_SIZE) + 18);
    const rows = Math.max(26, Math.ceil(height / TILE_SIZE) + 14);
    return new World(cols, rows);
  }

  index(col, row) {
    return row * this.cols + col;
  }

  getTile(col, row) {
    if (col < 0 || row < 0 || col >= this.cols || row >= this.rows) {
      return TILE.STONE;
    }
    return this.tiles[this.index(col, row)];
  }

  setTile(col, row, tile) {
    if (col < 0 || row < 0 || col >= this.cols || row >= this.rows) {
      return;
    }
    this.tiles[this.index(col, row)] = tile;
  }

  generate() {
    for (let row = 0; row < this.rows; row += 1) {
      for (let col = 0; col < this.cols; col += 1) {
        const edge = col <= 1 || row <= 1 || col >= this.cols - 2 || row >= this.rows - 2;
        if (edge) {
          this.setTile(col, row, TILE.STONE);
          continue;
        }

        const noise = hashNoise(col * 1.7, row * 1.3);
        if (noise > 0.92) {
          this.setTile(col, row, TILE.FLOWER);
        } else if (noise > 0.84) {
          this.setTile(col, row, TILE.GRASS_DARK);
        } else if (noise > 0.78) {
          this.setTile(col, row, TILE.BUSH);
        } else {
          this.setTile(col, row, TILE.GRASS);
        }
      }
    }

    const midRow = Math.floor(this.rows / 2);
    const midCol = Math.floor(this.cols / 2);

    for (let col = 3; col < this.cols - 3; col += 1) {
      this.setTile(col, midRow, TILE.DIRT);
      if (col % 4 === 0) {
        this.setTile(col, midRow - 1, TILE.DIRT);
        this.setTile(col, midRow + 1, TILE.DIRT);
      }
    }
    for (let row = 3; row < this.rows - 3; row += 1) {
      this.setTile(midCol, row, TILE.DIRT);
      if (row % 4 === 0) {
        this.setTile(midCol - 1, row, TILE.DIRT);
        this.setTile(midCol + 1, row, TILE.DIRT);
      }
    }

    const ponds = [
      [Math.floor(this.cols * 0.22), Math.floor(this.rows * 0.2), 2],
      [Math.floor(this.cols * 0.75), Math.floor(this.rows * 0.32), 2],
      [Math.floor(this.cols * 0.55), Math.floor(this.rows * 0.72), 3],
      [Math.floor(this.cols * 0.15), Math.floor(this.rows * 0.65), 2]
    ];

    ponds.forEach(([centerCol, centerRow, radius]) => {
      for (let dy = -radius; dy <= radius; dy += 1) {
        for (let dx = -radius; dx <= radius; dx += 1) {
          if (dx * dx + dy * dy <= radius * radius + 0.5) {
            const col = centerCol + dx;
            const row = centerRow + dy;
            this.setTile(col, row, TILE.WATER);
            if (dx * dx + dy * dy >= radius * radius - 1) {
              this.setTile(col, row, TILE.SAND);
            }
          }
        }
      }
    });

    for (let cluster = 0; cluster < 6; cluster += 1) {
      const baseCol = 4 + Math.floor(hashNoise(cluster, 1) * (this.cols - 8));
      const baseRow = 4 + Math.floor(hashNoise(cluster, 2) * (this.rows - 8));
      for (let i = 0; i < 8; i += 1) {
        const col = baseCol + Math.floor(hashNoise(cluster, i) * 5) - 2;
        const row = baseRow + Math.floor(hashNoise(i, cluster) * 5) - 2;
        const tile = this.getTile(col, row);
        if (tile !== TILE.WATER && tile !== TILE.STONE && tile !== TILE.SAND) {
          this.setTile(col, row, TILE.TREE);
        }
      }
    }

    const corners = [
      [5, 5], [this.cols - 6, 5], [5, this.rows - 6], [this.cols - 6, this.rows - 6],
      [8, midRow + 5], [this.cols - 9, midRow - 4], [midCol - 6, 6], [midCol + 5, this.rows - 7]
    ];
    corners.forEach(([col, row]) => {
      if (this.isWalkable(col, row)) {
        this.setTile(col, row, TILE.TREE);
      }
    });
  }

  isWalkable(col, row) {
    const tile = this.getTile(col, row);
    return tile !== TILE.STONE && tile !== TILE.WATER && tile !== TILE.TREE;
  }

  tileCenter(col, row) {
    return {
      x: col * TILE_SIZE + TILE_SIZE / 2,
      y: row * TILE_SIZE + TILE_SIZE / 2
    };
  }

  widthPx() {
    return this.cols * TILE_SIZE;
  }

  heightPx() {
    return this.rows * TILE_SIZE;
  }

  clampCamera(cameraX, cameraY, viewWidth, viewHeight) {
    const maxX = Math.max(0, this.widthPx() - viewWidth);
    const maxY = Math.max(0, this.heightPx() - viewHeight);
    return {
      x: Math.max(0, Math.min(maxX, cameraX)),
      y: Math.max(0, Math.min(maxY, cameraY))
    };
  }

  drawGrassBase(ctx, px, py, col, row) {
    const img = getGrassTileImage(col, row);
    if (img && img.complete && img.width > 0) {
      ctx.drawImage(img, px, py, TILE_SIZE, TILE_SIZE);
    } else {
      // Fallback mientras carga
      ctx.fillStyle = '#5bc44a';
      ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
    }
  }

  drawTile(ctx, tile, px, py, col, row) {
    const unit = TILE_SIZE / 8;

    switch (tile) {
      case TILE.GRASS:
        this.drawGrassBase(ctx, px, py, col, row);
        break;
      case TILE.GRASS_DARK:
        this.drawGrassBase(ctx, px, py, col, row);
        break;
      case TILE.BUSH:
        this.drawGrassBase(ctx, px, py, col, row);
        ctx.fillStyle = '#3a8a3a';
        ctx.fillRect(px + unit * 2, py + unit * 4, unit * 4, unit * 2);
        ctx.fillStyle = '#52a852';
        ctx.fillRect(px + unit * 3, py + unit * 3, unit * 2, unit * 2);
        break;
      case TILE.DIRT:
        ctx.fillStyle = pick(PALETTE.dirt, col, row);
        ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
        ctx.fillStyle = pick(PALETTE.dirt, col + 2, row + 1);
        ctx.fillRect(px + unit, py + unit, unit * 6, unit);
        ctx.fillRect(px + unit * 2, py + unit * 4, unit * 4, unit * 2);
        ctx.fillStyle = 'rgba(0,0,0,0.06)';
        ctx.fillRect(px + unit * 3, py + unit * 5, unit * 2, unit);
        break;
      case TILE.STONE:
        ctx.fillStyle = pick(PALETTE.stone, col, row);
        ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
        ctx.fillStyle = pick(PALETTE.stone, col + 1, row);
        for (let r = 0; r < 4; r += 1) {
          for (let c = 0; c < 4; c += 1) {
            const offset = (r + c) % 2 === 0 ? 0 : unit * 0.3;
            ctx.fillRect(px + c * unit * 2 + offset, py + r * unit * 2, unit * 1.7, unit * 1.7);
          }
        }
        ctx.strokeStyle = 'rgba(255,255,255,0.08)';
        ctx.strokeRect(px + 2, py + 2, TILE_SIZE - 4, TILE_SIZE - 4);
        break;
      case TILE.SAND:
        ctx.fillStyle = pick(PALETTE.sand, col, row);
        ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
        ctx.fillStyle = pick(PALETTE.dirt, col, row);
        for (let i = 0; i < 6; i += 1) {
          ctx.fillRect(px + unit * (0.5 + i), py + unit * (2 + (i % 3)), unit * 0.6, unit * 0.4);
        }
        break;
      case TILE.WATER:
        ctx.fillStyle = pick(PALETTE.water, col, row);
        ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
        ctx.fillStyle = 'rgba(255,255,255,0.18)';
        ctx.fillRect(px + unit * 2, py + unit * 2, unit * 4, unit);
        ctx.fillRect(px + unit, py + unit * 5, unit * 3, unit * 0.8);
        ctx.fillStyle = pick(PALETTE.water, col + 3, row + 2);
        ctx.fillRect(px + unit * 4, py + unit * 4, unit * 2, unit);
        break;
      case TILE.TREE:
        this.drawGrassBase(ctx, px, py, col, row);
        ctx.fillStyle = 'rgba(0,0,0,0.15)';
        ctx.beginPath();
        ctx.ellipse(px + TILE_SIZE / 2, py + TILE_SIZE - 6, 18, 7, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = pick(PALETTE.treeTrunk, col, row);
        ctx.fillRect(px + unit * 3.2, py + unit * 4.5, unit * 1.6, unit * 3.2);
        ctx.fillStyle = pick(PALETTE.treeTrunk, col + 1, row);
        ctx.fillRect(px + unit * 3.5, py + unit * 4.8, unit, unit * 2.5);
        ctx.fillStyle = pick(PALETTE.treeLeaves, col, row);
        ctx.beginPath();
        ctx.arc(px + TILE_SIZE / 2, py + unit * 3.2, unit * 3.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = pick(PALETTE.treeLeaves, col + 2, row);
        ctx.beginPath();
        ctx.arc(px + unit * 2.8, py + unit * 2.8, unit * 2.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(px + unit * 5.2, py + unit * 2.8, unit * 2.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = pick(PALETTE.treeLeaves, col + 1, row + 1);
        ctx.beginPath();
        ctx.arc(px + TILE_SIZE / 2, py + unit * 2, unit * 2, 0, Math.PI * 2);
        ctx.fill();
        break;
      case TILE.FLOWER:
        this.drawGrassBase(ctx, px, py, col, row);
        ctx.fillStyle = pick(PALETTE.flower, col, row);
        ctx.fillRect(px + unit * 2.5, py + unit * 3, unit, unit);
        ctx.fillRect(px + unit * 4.5, py + unit * 4, unit, unit);
        ctx.fillStyle = '#f5f0a0';
        ctx.fillRect(px + unit * 2.7, py + unit * 3.2, unit * 0.5, unit * 0.5);
        break;
      default:
        ctx.fillStyle = '#4f9a45';
        ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
    }
  }

  draw(ctx, cameraX, cameraY, viewWidth, viewHeight) {
    const startCol = Math.max(0, Math.floor(cameraX / TILE_SIZE));
    const startRow = Math.max(0, Math.floor(cameraY / TILE_SIZE));
    const endCol = Math.min(this.cols, Math.ceil((cameraX + viewWidth) / TILE_SIZE) + 1);
    const endRow = Math.min(this.rows, Math.ceil((cameraY + viewHeight) / TILE_SIZE) + 1);

    for (let row = startRow; row < endRow; row += 1) {
      for (let col = startCol; col < endCol; col += 1) {
        const px = col * TILE_SIZE;
        const py = row * TILE_SIZE;
        this.drawTile(ctx, this.getTile(col, row), px, py, col, row);
      }
    }
  }
}

const GRASS_TILE_IMAGES = [];
const GRASS_TILE_PATHS = [
  './assets/grass-1.png',
  './assets/grass-2.png',
  './assets/grass-3.png',
  './assets/grass-4.png',
  './assets/grass-5.png'
];

GRASS_TILE_PATHS.forEach((path) => {
  const img = new Image();
  img.src = path;
  GRASS_TILE_IMAGES.push(img);
});

function getGrassTileImage(col, row) {
  if (GRASS_TILE_IMAGES.length === 0) return null;
  // Hash determinístico por tile para que no cambie en cada frame
  const hash = Math.abs(Math.sin(col * 73.1 + row * 179.3 + col * row * 0.7) * 10000) % 1;
  const index = Math.floor(hash * GRASS_TILE_IMAGES.length);
  return GRASS_TILE_IMAGES[index];
}
