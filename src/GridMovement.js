import { TILE_SIZE } from './World.js';

const DIRECTIONS = [
  { col: 0, row: -1, name: 'up' },
  { col: 0, row: 1, name: 'down' },
  { col: -1, row: 0, name: 'left' },
  { col: 1, row: 0, name: 'right' }
];

function tileKey(col, row) {
  return `${col},${row}`;
}

export function findNextStep(fromCol, fromRow, toCol, toRow, world, blockedTiles) {
  if (fromCol === toCol && fromRow === toRow) {
    return null;
  }

  const visited = new Set([tileKey(fromCol, fromRow)]);
  const queue = [{ col: fromCol, row: fromRow, firstStep: null }];

  while (queue.length > 0) {
    const node = queue.shift();

    if (node.col === toCol && node.row === toRow) {
      return node.firstStep;
    }

    for (const dir of DIRECTIONS) {
      const nextCol = node.col + dir.col;
      const nextRow = node.row + dir.row;
      const key = tileKey(nextCol, nextRow);

      if (visited.has(key)) {
        continue;
      }

      if (!world.isWalkable(nextCol, nextRow)) {
        continue;
      }

      const isGoal = nextCol === toCol && nextRow === toRow;
      if (!isGoal && blockedTiles.has(key)) {
        continue;
      }

      visited.add(key);
      queue.push({
        col: nextCol,
        row: nextRow,
        firstStep: node.firstStep || dir.name
      });
    }
  }

  return null;
}

export function isAdjacent(colA, rowA, colB, rowB) {
  return Math.abs(colA - colB) + Math.abs(rowA - rowB) === 1;
}

export { DIRECTIONS, TILE_SIZE };
