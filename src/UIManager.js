export default class UIManager {
  constructor() {
    this.levelText = document.getElementById('level-text');
    this.scoreText = document.getElementById('score-text');
    this.coinsText = document.getElementById('coins-text');
    this.healthBar = document.getElementById('health-bar');
    this.currentHealthText = document.getElementById('current-health');
    this.gameOverPanel = document.getElementById('game-over-panel');
    this.gameOverText = document.getElementById('game-over-text');
  }

  update(player, levelManager, score) {
    this.levelText.textContent = levelManager.level;
    this.scoreText.textContent = score.toString().padStart(2, '0');
    this.coinsText.textContent = player.coins;
    this.healthBar.style.width = `${Math.min(100, Math.max(0, (player.health / player.maxHealth) * 100))}%`;
    this.currentHealthText.textContent = Math.ceil(player.health);
  }

  showGameOver(show, message = '') {
    if (!this.gameOverPanel) {
      return;
    }

    if (show) {
      this.gameOverPanel.classList.add('active');
      this.gameOverPanel.classList.remove('hidden');
      if (this.gameOverText) {
        this.gameOverText.textContent = message;
      }
    } else {
      this.gameOverPanel.classList.remove('active');
      this.gameOverPanel.classList.add('hidden');
    }
  }
}
