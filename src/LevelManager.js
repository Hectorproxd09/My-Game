import Enemy from './Enemy.js';

export default class LevelManager {
  constructor() {
    this.level = 1;
    this.enemiesKilledInWave = 0;
    this.enemiesSpawnedInWave = 0;
    this.totalWaveEnemies = 0;
    this.waveCleared = false;
    this.waveActive = false;
  }

  reset() {
    this.level = 1;
    this.startWave();
  }

  startWave() {
    this.totalWaveEnemies = 5 + 3 * this.level;
    this.enemiesKilledInWave = 0;
    this.enemiesSpawnedInWave = 0;
    this.waveCleared = false;
    this.waveActive = true;
  }

  canSpawnEnemy(currentEnemyCount) {
    const maxActive = Math.min(7, 4 + Math.floor(this.level / 2));
    return this.waveActive && 
           this.enemiesSpawnedInWave < this.totalWaveEnemies && 
           currentEnemyCount < maxActive;
  }

  registerEnemySpawn() {
    this.enemiesSpawnedInWave += 1;
  }

  registerEnemyDeath() {
    this.enemiesKilledInWave += 1;
  }

  update(delta, onRoundEnd) {
    if (!this.waveActive || this.waveCleared) {
      return;
    }

    if (this.enemiesKilledInWave >= this.totalWaveEnemies) {
      this.waveCleared = true;
      this.waveActive = false;
      onRoundEnd?.();
    }
  }

  spawnEnemy(world) {
    for (let attempt = 0; attempt < 30; attempt += 1) {
      const edge = Math.floor(Math.random() * 4);
      let col = 0;
      let row = 0;

      switch (edge) {
        case 0:
          col = 2;
          row = 2 + Math.floor(Math.random() * (world.rows - 4));
          break;
        case 1:
          col = world.cols - 3;
          row = 2 + Math.floor(Math.random() * (world.rows - 4));
          break;
        case 2:
          col = 2 + Math.floor(Math.random() * (world.cols - 4));
          row = 2;
          break;
        default:
          col = 2 + Math.floor(Math.random() * (world.cols - 4));
          row = world.rows - 3;
          break;
      }

      if (!world.isWalkable(col, row)) {
        continue;
      }

      // Proporción de lanceros escala con el nivel (máximo 60%)
      const lanceChance = Math.min(0.6, 0.15 + (this.level * 0.05));
      const type = Math.random() < lanceChance ? 'lance' : 'dagger';
      return new Enemy({ col, row, type });
    }

    return new Enemy({ col: 2, row: 2, type: 'dagger' });
  }

  getEnemiesProgress() {
    return `${this.enemiesKilledInWave}/${this.totalWaveEnemies}`;
  }
}
